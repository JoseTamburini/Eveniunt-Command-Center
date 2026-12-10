# Atelier: how the shared settings are written with two pages open

Status: design for the fix of review findings T1 and T2. The design comes from the reviewer's diagnosis (Opus, 2026-12-08; same-family, not independent). The architect tier was unavailable. Background and rulings: `docs/atelier-review-adjudication.md`, rounds 1 to 3.

## Why this spec exists

Three independent review rounds each found a fault in how the Atelier (`crafting/atelier/src/atelier.js`) writes and reconciles its section of the one save (`tracker/src/core/save.js`) when two pages are open: R1/R3, S2, and T1/T2. Each local patch opened a new hole, because each patch worked at the level of the focused field while the problem is the merge unit and the write order.

**Hard constraints.**
- `save.js` stays byte-identical, because it is embedded in the Tracker, the Command Center and the Atelier.
- No save field is added, removed or reinterpreted.
- A merge never deletes data without the player's choice.

**Behaviours kept.**
- A1: text being typed is never replaced.
- R1: a change to a solve input from anywhere marks the shown result out of date and names it, and a solve in flight finishes out of date.
- S2: a field that is merely focused, with no edit, takes the incoming value, keeps focus and writes nothing back.
- R3: the shown text, the state, the solver input and the copied macro always agree.

## 1. Root cause

- **The merge unit is too coarse.** `save.js` merges a section in units two levels deep (save.js:219-235). For the Atelier, a whole profile `chars.cN` is one unit, and so is `unassigned.stats`. When both sides changed a unit, the local copy wins (save.js:289-298, used by `writeSection` at 576-581).

  The reviewer ran this against the real `CC.mergeModules`. With base CP 620 / Control 4800, this page at CP 620 / Control 4000, and storage at CP 500 / Control 4800, the merge gives 620 / 4000. The CP edit is lost.
- **The write sends the whole section.** `writeShared` (atelier.js:152) sends all of `sectionFromS()`, so two pages editing different stats always clash on one unit.
- **T1 worked before only by accident.** Before the S2 fix, a reload wrote the focused field's text back whether or not it was edited. That repaired the lost edit, and it was also the S2 bug. With that write-back gone, the unit-level loss shows. From the code (not run), an edit is also lost once its box has lost focus, on any head.
- **T2 is an unordered write path.** Several triggers can each start a write, and nothing guards against two in flight: the 300 ms timer (:148), `visibilitychange` (:189), `pagehide` (:190) and the first move (:145).
  - Each write freezes `{rev, base}` at its start. `CC.transact` awaits `openDb` before opening its transaction (save.js:413-415), so two writes can run in either order.
  - A late, older write then wins under the local-wins rule.
  - `pending = {}` at :152 drops protection before the write is confirmed.
  - After a write, :155 updates `SH.section` and `SH.base` but never re-applies them to the page, and the page receives no message about its own write (save.js:681-683). So shown and stored values can differ.
  - Same flaw, second hole (from the code): another page's change merged in by this page's write never reaches the screen, and `markStale` is never checked.

## 2. Design

### (a) The unit of change: this page's genuine edits, field by field

- **`SH.seen`** is the result of `sectionFromS()` taken right after every `applySection` (load, reload, confirmed write), so defaults match on both sides.
- **This page's edits** are `diff(SH.seen, sectionFromS())`, compared value by value at these paths:
  - `chars.<k>.stats.jN.<stat>`, and `food`, `potion`, `cosmicTool` per profile, with the same paths for `unassigned`;
  - `saved.<id>`, the whole macro;
  - `prefs.macro.<f>`, `prefs.solver.<f>`, `prefs.savedCfg.<f>`;
  - `prefs.guideMs`, `prefs.condModel` and `prefs.mmSecPerStep`, each as one value;
  - `prefs.target` as one value, since `kind` and `value` go together.
- **The merge runs inside the transaction.** It starts from the stored section and sets only the edited paths. A path changed elsewhere and not here is kept.
- **Conflict:** the same path edited on both sides with different values. The later write wins, which matches the save's local-wins rule; no new field is needed. The other page then takes that value unless it holds a newer unsaved edit (A1), so both pages end on the newest typed value.
- **Deletions.** A macro removed here is removed from storage only if the stored copy still equals `seen`. If it changed elsewhere, it is kept. A macro removed elsewhere is never written back by a page that only held it.
- **Giving a character the unassigned stats (`askOwner`).** `chars[cid]` becomes the stored `unassigned` with this page's field edits applied, then `unassigned` becomes null. An edit made elsewhere is not dropped.
- **The unassigned stats given away on another page while this page has an unsaved edit to them** (review rounds 4 to 6). The saved data does not record which character received them, so this page does not guess. It keeps a whole unassigned profile, made from what it last saw plus its edits, and asks the owner again straight away. This holds in the write and on reload. The characters keep their own values.
- **Answering after such a kept profile** (review round 7). This page remembers the profile it started from, in memory and on this device, never in the shared save. When the owner gives the kept profile to a character that already has stats in the save, that character keeps its own values. Only the values that differ from the remembered copy are applied. A character without stats takes the whole kept profile. The remembered copy is dropped once the stats are given to a character or are gone from the save. An answer on another device copies the whole profile (a known limit). The same holds on this device after a reload where the browser refuses to store the copy, such as a private window: the copy lived only in memory, so the answer copies the whole profile (review round 8, Y1; a known limit).

### (b) Write order: one write in flight

- **One at a time.** `SH.flight` holds the write in flight. Asking for a write while one runs sets `SH.again`, and when the first settles, one new write is computed from the newest state.
- **What a write carries.** Each write is frozen at its start as `{seq, patch}`. The patch is the diff above plus every path of an unconfirmed earlier write, at its current value.
- **Guard inside the transaction.** If `seq` is older than the last seq this page stored, the write returns null and changes nothing. That makes a `pagehide` flush safe even while another write is in flight.
- **On success:** reconcile, as in (c).
- **On refusal** (`checkDoc` throws: a newer app version's save, or one it cannot read): set `SH.problem` and stop writing. Keep what the page shows and its pending edits, and say "Not saved".
- **On any other failure:** keep `SH.seen` and every pending edit, show one message, and retry on the next change or when the page is hidden. There is no timer loop.

### (c) The life of a pending edit, and one reconcile function

- **Pending:** set on `input` (field key to its text).
- **Protected:** while the write that carries it is in flight.
- **Cleared:** on confirm, and only if the field's text still equals the text that was sent.

`reconcile(stored, confirmedFlight)` does all reconciling, for reloads and confirmed writes alike:
1. Work out the unsaved edits: the diff, minus confirmed paths whose value has not changed since they were sent.
2. Remember `reqSig()`.
3. Run `applySection(stored)`, then take `SH.seen`.
4. Re-apply the unsaved edits to `S`.
5. For each pending field whose valid text differs from `S`, run `applyTyped` or `applyMacroField`.
6. If `reqSig()` changed, run `markStale` (R1).
7. Redraw under `keepFocus` with the pending rule.
8. If edits remain, run `scheduleShared`.

What a reload does to a field in each state:

| State | Result |
| --- | --- |
| Idle | Takes the incoming value. |
| Focused, untouched | Takes the incoming value, keeps focus, writes nothing (S2). |
| Typed, unsaved | Keeps its text, and `S` follows the text (A1, R3). |
| In flight | Same as typed, until its write is confirmed. |

**Timing.** A reload that arrives during a write runs after the write settles (`reloadLater`, as Lists does). A reload whose read started before the latest confirm is discarded and run again. The `SH.timer` skip at :165 and :168 is removed.

### (d) save.js calls (save.js unchanged)

- **Reloads:** `CC.read` and `CC.checkDoc` (save.js:206-216).
- **Writes:** `CC.transact(fn)` (save.js:403-455).
  - `fn` runs synchronously inside the read-write transaction (:418-427), and a throw cancels the write and reaches the caller (:403-405).
  - The write sends its message to the other pages (:432 for IndexedDB, :446 for localStorage).
- **Inside `fn`,** repeat what `writeSection` does for a plain module (:647-650):
  - `checkDoc` or `emptyDoc`;
  - the field merge from (a);
  - `doc.modules.atelier = CC.checkModules({atelier: m}).atelier` (save.js:193-200; `checkAtelier` at 69-75);
  - `doc.moved.atelier`;
  - `doc.updated = Date.now()`.

  Keep `{section, doc}` from the closure.
- **Do not use `writeSection` for these writes.** Its merge is per unit with local winning, it takes no callback inside the transaction, and `known.expect` is checked only for Lists (save.js:556-562, :631).

## 3. Limits

- **Drift risk.** Keeping `save.js` unchanged means the Atelier repeats `writeSection`'s plain-module tail. If that tail ever changes, the copy can drift; a unit test guards it (W2).
- **Cross-device sync is not affected.** The cloud and cross-device merge stays per unit and asks the owner on a clash, as its rule says.
- **Same-field conflicts.** With no field timestamps, the later write wins, not the later keystroke.
- **Closing the page.** An edit made in the last moment before closing is saved best effort, as today.

## 4. Work items (builder)

- **W1. Write model.** Files: `crafting/atelier/src/atelier.js` only, outside the build markers.
  - Steps: implement (a) to (d).
  - Remove the patch-level code the model replaces: the `pending = {}` at write start, the `ed` gate as written, and the `SH.timer` skip.
  - Acceptance: every existing Atelier test and check passes; `save.js` is unchanged.
- **W2. Drift guard.** A unit test showing that, when nothing else wrote, the transaction path produces exactly the doc `writeSection` produces for the same section.
- **W3. Two-page checks,** a new check C244 or an extension of C239. Each is shown failing at `6533675`.
  - **T1:** CP 500 on page A and Control 4000 on page B, typed together, 10 times. Both values are in storage and on both pages. Repeat for `unassigned` and for a character profile.
  - **T2:** hold A's first write at the save boundary (wrap `CC.transact` through a page route), then type 650; B saves 100; A still shows 650. Type 700 and release the held write. The shown, stored and reloaded values are all 700, and A's field, state, solve request and copied macro agree.
  - **Merged-in change:** B's change merged in by A's write reaches A's screen and marks A's result out of date when it is a solve input.
  - **Kept:** C239 S2 (a) to (d), with `s2bOk` now checking stored and reloaded values; R1 (a shown result and a solve in flight, CP named); R3.
  - **Standalone:** the T1 and T2 pairs on the standalone Atelier.
- **Tests that stay as they are:** AT-F2, AT-F3, AT-F4, AT-A5, AT-A5b, AT-A6, AT-R3, AT-R4, C238.
