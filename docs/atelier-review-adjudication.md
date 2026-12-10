# Atelier move: independent review, adjudication

The independent review was cross-family (OpenAI Codex) and ran through the requester's assignment bus. Each round is recorded here with the requester's ruling on every finding. Pull request 19, branch `claude/gracious-hopper-do20t5`.

## Round 1 (2026-12-08; reviewed head `1abe3cb`)

**Verdict: FAIL**, on three major findings.

The reviewer marked its own coverage as partial. It ran:
- the build, the unit and browser suites and the full check run;
- layout sweeps at nine widths, with a second system font;
- a solver comparison of the base against the head on one recipe;
- its own reproductions of the findings.

It did not complete:
- a full reading of every file;
- a complete concurrency audit;
- a field-by-field A1 matrix;
- a check of every control by touch and keyboard;
- a solver comparison over many recipes.

What it read and ran is listed in its results.

| Finding | Severity | What it is | Ruling | Fix |
| --- | --- | --- | --- | --- |
| R1 | Major | Another tab saves a new stat while a result is shown, or while a solve runs. The page shows the new stat, but the result is not marked out of date, so an old macro stays copyable as if it matched. | **Accepted.** It breaks the owner's ruling Q4 (an out-of-date result is marked). | A reload that changes a solve input marks the result out of date and names what changed. A solve in flight finishes out of date. Background work is stopped. Tested in C239 with two pages of one save. |
| R2 | Minor | Two visible differences are missing from the comparison notes: the chart's vertical step lines and the boxed Expert label at 1440. | **Accepted.** The gate requires every difference to be listed. | Listed in `docs/atelier-move/built/notes.md`. Both are deliberate (a step grid, and the Expert box the list rows share), so they are kept for the owner to confirm. |
| R3 | Major | A focused macro-option field keeps the player's typed text while another page's save changes the same option. The field then shows one text and the copied macro carries the other. | **Accepted.** What the player sees and what they copy must agree. | The typed text wins (rule A1) and the state is set back to it before the macro is rebuilt. The same applies to every protected field. Tested in C239 and the Atelier tests. |
| R4 | Major | On a phone, a solve that finishes out of date (the player edited during the solve) stays on the Crafter part. It does not land on the first macro card. | **Accepted.** It breaks the owner's ruling P3e (the page lands on the first card after a solve). | The landing runs for an out-of-date result too. When a field in the Crafter part still has focus as the solve finishes, the page does not switch parts, because P3e says the landing never moves focus and a switch would hide the field mid-typing. Instead the bar's Macro tab is marked ("Macro, new result", with a dot), and opening it lands on the first card. Tested in AT-R4: (a) still typing, (b) not typing. |
| R5 | Minor | The README says "Active job only" limits a search, but a search looks in all jobs. It also names controls by old labels. | **Accepted.** | README corrected to the built behaviour and labels. |
| R6 | Minor | The pull request description still said "Draft, nothing changed yet". | **Accepted.** | Description rewritten on 2026-12-08. |

**Also found while ruling (not a reviewer finding).**
- **What happened:** the `Checks` run at `1abe3cb` was cancelled at its 60-minute limit. The two runs before it took 54 and 56 minutes, so a green run had become a matter of luck.
- **Fix:** the limit is raised to 90 minutes in `.github/workflows/checks.yml`. Nothing else in the workflow changes.

**Owner's rulings (2026-12-08).** Keep all nine items the mock-ups do not draw, including the two R2 details. Run a
focused second Codex round on the fixes and on the coverage round 1 left partial, before the ship decision.

## Round 2 (2026-12-08; reviewed head `433a735`)

**Verdict: FAIL**, on two major findings, both caused by round-1 fixes.

**Round-1 findings now closed:** R1, R2, R5 and R6. R3 and R4 are closed for their original cases, but their fixes caused S2 and S1.

**What the reviewer covered, and what it still calls partial.** It covered:
- base-against-head solver figures on five recipe kinds and two stat sets: identical actions, simulation and macro cards;
- two-page concurrency experiments: saved-macro additions and deletions were kept, and an edit of CP and Control at the same moment kept both;
- the build, the suites and the full check run.

It still calls these partial: the full typed-field matrix, reach and accessible names of every control, and rendered band and verdict figures.

| Finding | Severity | What it is | Ruling | Fix |
| --- | --- | --- | --- | --- |
| S1 | Major | On a phone, a solve finishing while a checkbox in the Crafter part has focus switches parts, and focus is lost. The R4 exception covered only text and number fields. | **Accepted.** P3e says the landing never moves focus. | The exception covers any focused control in the part that would be hidden: the page stays and marks the Macro tab. P3e is amended to say so in one sentence. AT-R4 (c). |
| S2 | Major | A field that is merely focused (no edit) wrote its old value back over another page's saved change. A focused, unedited macro intro did the same. | **Accepted.** It loses the other page's change without the player's choice (CLAUDE.md: never drop data a player has). | Typed text wins only while it is a genuine pending edit. A focused, untouched field takes the incoming value, keeps focus and writes nothing back. C239 (a) to (d). |
| S3 | Minor | The pull request's status paragraph was out of date. | **Accepted.** | Rewritten on 2026-12-08. |

**Observation, not a finding.**
- **What it found:** in a direct test of the shared save's own functions, a saved macro removed on one page reappeared when a stale copy wrote an edited version of it.
- **Why it is not a finding here:** the reviewer found no player path that edits an existing saved macro, and `save.js` is unchanged by this pull request.
- **What happens next:** it is noted for the owner as a possible separate check of the shared save, outside this move.

**Fixes for round 2 (`ec9ef4e`).** S1 and S2 are fixed as described in the table. The full check run passes 250 of 250, and `Checks` is green at `ec9ef4e`.

**Owner's ruling on the Ship Request (2026-12-08).** A short third Codex round first, on the S1 and S2 fixes only (ASG-20261208-atelier-move-review-codex-003, pinned to `ec9ef4e`). Then the Ship Request again.

## Round 3 (2026-12-08; reviewed head `ec9ef4e`)

**Verdict: FAIL**, on two major findings about saving with two pages open.

**Now closed:**
- S1: focus is kept for every control the reviewer tried, by touch and keyboard;
- the added P3e sentence, which the reviewer found fair;
- S2's original cases.

The changed tests were not found to hide a failure.

| Finding | Severity | What it is | Ruling | Fix |
| --- | --- | --- | --- | --- |
| T1 | Major | Two pages edit different stats (CP on one, Control on the other) at nearly the same moment; only one edit survives. The candidate before the S2 fix kept both. | **Accepted.** A player's change is lost without their choice. | See below. |
| T2 | Major | An older save that arrives late (forced by a delay in the reviewer's test) replaces a newer edit, so the shown and stored values differ. Older writes could overtake newer ones before this pull request too, but the S2 fix also dropped protection for a typed value whose save had started. | **Accepted.** | See below. |

**Why this is a design question, not a patch.** Three rounds in a row (R1/R3, S2, T1/T2) found faults in one place: how the Atelier writes and reconciles its shared section when two pages are open. Each local patch opened a new hole. So the fix is one designed write model, written by the architect in `docs/atelier-save-model-spec.md`. It covers:
- field-level changes merged per crafter;
- this page's writes serialized, so an older one can never land after a newer one;
- an edit protected until its write is confirmed.

It keeps `save.js` unchanged and adds no save field. A builder then implements it, with two-page checks for T1 and T2 shown failing on the current build.

**Fix for round 3 (`9baf3ae`).** The write model in `docs/atelier-save-model-spec.md` replaces the local patches:
- **T1:** each write carries only this page's genuine edits, compared field by field with what the page last saw stored, and merges them into the stored section inside the save's transaction. A change made on another page and not here is kept.
- **T2:** one write in flight per page, with a sequence number checked inside the transaction, so an older write is never stored after a newer one. An edit stays protected until its write is confirmed, and one reconcile step brings the shown value, the state, the solve request and the copied macro back into agreement, marking the result out of date when a solve input changed.
- **Found while building:** the function that builds the section returned live references, so macro and option edits would never have counted as edits. It now returns a copy.

**Evidence.**
- New check C244 runs the round-3 cases on the hosted and the standalone Atelier:
  - two pages changing different stats, 10 times each, on a character profile and on the unassigned stats;
  - a held, late write;
  - another page's change merged in by this page's write.
- At the round-3 head `6533675`, T1 failed 0 of 10 in each of the four cases, and the T2 and merged-in assertions failed. At `9baf3ae` every case passes, 10 of 10.
- C239's kept behaviours (A1, S2 (a) to (d), R1, R3) still pass, and S2 now also checks the stored and reloaded values.
- AT-W2 shows that, when nothing else wrote, the new write stores the same document as the shared save's own `writeSection`.
- `save.js` is unchanged.

**Limit that remains.** If both pages change the same stat, the later save wins, not necessarily the later keystroke; fixing that needs a field in the save. Same-family evidence only: the write model has not had an independent review.

**Checks.** The full check run passes 251 of 251. One `Checks` run (`318f5f7`) hit the workflow's 90-minute limit inside the check step and GitHub kept no log, so the stuck block is unknown; it did not recur. Each check block now fails under its own id after 25 minutes (`f1f508b`), and `Checks` is green there, with no block over about 5 minutes.

**Owner's ruling on the Ship Request (2026-12-08).** A fourth, short Codex round on the new write model only (ASG-20261208-atelier-move-review-codex-004), then the Ship Request again.

## Round 4 (2026-12-08; reviewed head `1e48aed`)

**Verdict: FAIL**, on one major finding. The reviewer marked its coverage partial: page closing was simulated with synthetic events, and it ran no full field-by-ordering matrix.

**Now closed:**
- **T1 and T2, for the round-3 traces:** different stats on two pages were both kept, and a held write ended at the later value.
- **Other cases the reviewer tried, all of which settled correctly:**
  - a failed write followed by a retry;
  - a held write with three more edits, a remote edit and a page hide;
  - food, medicine and macro options merged from two pages;
  - a saved macro changed on one page and removed on the other;
  - a profile shown for the first time.
- **Shared save:** `save.js` is unchanged, and the transaction matches what the shared save does for a plain module.
- **Changed tests:** the changed C239 assertion was not weakened, and C244 failed on the old build.

| Finding | Severity | What it is | Ruling | Fix |
| --- | --- | --- | --- | --- |
| U1 | Major | Page A has an unsaved edit to the stats not yet given to a character. Page B gives those stats to a character. A's late write then recreates a separate unassigned set holding its edit, and the character keeps the older value. The same can happen in the 300 ms before a save starts, through a reload. The recreated set would also hold only the edited fields. | **Accepted.** It undoes the owner's assignment in part and revives data, against the save rules. | Inside the transaction and on reload, an edit to the unassigned stats follows them to the one character they were given to. If that character cannot be identified unambiguously, the edit is kept on a full unassigned profile, and the owner is asked again. No edit is dropped. Tested in C244 on the hosted and standalone pages, with and without a held write. |
| U2 | Minor | C244 says the copied macro agrees, but it compares the macros on screen and never presses Copy. | **Accepted.** | C244 presses Copy on both pages and compares the copied text with the shown macro and the solve request. |

**Status:** both fixed in `761a802`.
- **U1:** an edit to the unassigned stats now follows them to the one character they were given to elsewhere, both in the write and on reload. If two or more characters could have received them, the edit stays on a whole unassigned profile and the owner is asked again.
- **U2:** C244 now presses the real Copy button.
- **C244 cases:** hold, pending save and two candidates, on the hosted page and the standalone file. All three failed on the pages of `1e48aed` and pass on the fix.
- **Results at `761a802`:** the full check run passes 251 of 251, and `Checks` is green. `save.js` is unchanged, and no save field was added.
- **One addition beyond the ruling:** when the page follows the character, it also clears its own copy of the unassigned stats, so that a later reload cannot route the old value back over the new one.
- **Review:** these fixes have not had an independent review.

**Note, not a finding.**
- **What the reviewer saw:** a save that never settles would leave the page waiting, so it stops saving.
- **Ruling:** no change. The reviewer found no natural case. Before this pull request, a stuck storage call already blocked every later save, because each save opens the same database first.

## Round 5 (2026-12-09; reviewed head `b91d601`)

**Verdict: FAIL**, on one major finding. The reviewer marked its coverage partial: page closing was simulated, and it ran no interactive checks of renaming, reordering or the renewed question.

**Now closed:**
- **U2:** C244 presses the real Copy button.
- **The U1 cases already tested:** a held write, the 300 ms save delay, a second queued edit with a page hide, and the standalone page.
- **The round-4 cases the reviewer re-ran:** all ended as before.
- **Shared save:** `save.js` is unchanged.

| Finding | Severity | What it is | Ruling | Fix |
| --- | --- | --- | --- | --- |
| V1 | Major | The U1 fix picks the receiving character as "the one character whose stats changed". A counterexample: two characters already hold copies of the unassigned stats, the stats are given to c1 (whose stats do not change), and c2 is edited at the same time. A's pending edit then lands on c2, and the page switches to c2. | **Accepted.** That case cannot be told apart from giving the stats to c2 and then editing them, so the ruling for round 4 applies: when unsure, keep the edit on a whole unassigned profile and ask again. | A character counts as the receiver only if its stats are new or changed **and** equal what this page last saw as the unassigned stats. Exactly one such character means the edit follows it. Otherwise the edit stays on a whole unassigned profile and the owner is asked again. This is safe, and it can ask more often than needed: for example when the stats were edited elsewhere before being given away. No save field is added. Tested in C244, through the write and through a reload, on the hosted page and the standalone file. |

**Status:** fixed in `a16a726`.
- **The fix:** a one-line change to `routeUnassigned`.
- **C244 gains the reviewer's case,** held and through a reload, on the hosted page and the standalone file. It failed on the pages of `761a802` and passes on the fix. The earlier U1 cases still pass.
- **Full check run at `a16a726`:** 251 of 251 pass. `save.js` is unchanged, and no save field was added.
- **Review:** this fix has not had an independent review.

## Round 6 (2026-12-09; reviewed head `23bbdb9`)

**Verdict: FAIL**, on one major finding. The reviewer marked its coverage partial: the standalone file could not be run in its environment.

**Now closed:**
- **V1:** the reviewer's own case is closed.
- **U1's held race and the queued edit with a page hide,** on the hosted page.

| Finding | Severity | What it is | Ruling | Fix |
| --- | --- | --- | --- | --- |
| W1 | Major | Another history fits the same snapshot. The stats are given to c1, which already held identical stats, while c2 is edited elsewhere until it equals the old unassigned stats. c2 is then the only changed match, so A's pending edit lands on c2. | **Accepted.** Three rounds show that the saved data does not record which character received the stats, so any rule that infers it can be fooled. | **No inference.** Whenever the unassigned stats disappear while this page has an unsaved edit to them, the page keeps the edit on a whole unassigned profile, made from what it last saw plus its edits, and asks the owner again straight away. This is the fallback already ruled in round 4, now used every time. No character receives an edit the owner did not choose, and no edit is lost. The other character keeps its own values. This also fixes what the reviewer observed: after an earlier "Not now", the renewed question did not appear until a reload. No save field is added. Tested in C244, through the write and through a reload, on the hosted page and the standalone file, including the reviewer's case and the answer given in the renewed question. |

**Status:** fixed in `48485ec`.
- **The change:** the guessing rule is gone. The page keeps the edit on a whole unassigned profile and asks again straight away.
- **C244:** the hold, race, two-candidate, V1 and W1 cases run held and through a reload, on the hosted page and the standalone file, and the renewed question is answered through the real button. W1 failed on the pages of `a16a726` and passes on the fix.
- **Full check run at `48485ec`:** 251 of 251 pass. `save.js` is unchanged, and no save field was added.
- **Review:** this change has not had an independent review.

## Round 7 (2026-12-09; reviewed head `e0d1f9e`)

**Verdict: FAIL**, on one major finding. The reviewer marked its coverage partial:
- the standalone file could not be opened in its environment;
- "Not now" was not exercised through a write and a reload.

**Now closed, on the hosted page:**
- **W1 and V1:** the reviewer's own cases.
- **Two pages with unsaved edits when the stats disappear:** both edits kept.
- **The renewed question:** it appears at once, also after an earlier "Not now", and it replaces a dialog already open.

| Finding | Severity | What it is | Ruling | Fix |
| --- | --- | --- | --- | --- |
| X1 | Major | Page A keeps the edit on a whole unassigned profile and asks again. Meanwhile the other page gave the stats to c1 and changed c1's Control to 4000. When the owner answers c1 on page A, the whole kept profile is copied over c1, so c1's Control 4000 is lost. | **Accepted.** The kept profile exists only to carry this page's edits. Its other values are a copy of stats that were already given away, so they must not overwrite the receiving character. | **The answer merges instead of copying.** When this page has kept a profile, it remembers the profile it started from. It holds that copy in memory and on this device, never in the shared save. When the owner answers with a character that already has stats in the save, that character keeps its own values, and only the values that differ from the remembered copy are applied: this page's edits, and any later edit to the kept profile from any page. A character without stats in the save takes the whole kept profile, as before. The remembered copy is dropped once the stats are given to a character or are gone from the save. No save field is added and no new screen. |

**Residual risk:**
- The fix works on the device whose page kept the profile. That includes answering later, after "Not now" or a reload.
- If the renewed question is answered on another device, that device does not have the remembered copy, so it copies the whole profile as before.
- Covering that case would need a field in the shared save, which changes every module, or a new screen. That is left to the owner.

**Status:** fixed in `2a6f9c0` and `9971f90`.
- **The change:** the answer merges onto the chosen character instead of copying the whole kept profile. A copy remembered at an earlier opening is dropped once the stats are gone.
- **C244:** new cases `x1hold` and `x1later` (answer at once; answer after "Not now" and a reload), on the hosted page and the standalone file. Each checks c1 at CP 500 and Control 4000, through the write and after a reload. On the pages of `48485ec`, exactly these eight end-state assertions failed; they pass on the fix.
- **Full check run at `9971f90`:** 251 of 251 pass, and the browser tests pass. `save.js` is unchanged, and no save field was added.
- **Review:** this change has not had an independent review.

## Round 8 (reviewing head `c9f816a`)

**Codex attempts, all partial with no verdict and no findings:**
- `codex-008` and `codex-009`: the reviewer's environment could not download the code.
- `codex-010`: the code was rebuilt from a patch and built, but no browser could start.

**Owner override, 2026-12-10:** the owner moved this review to Mistral Vibe (`ASG-20261210-atelier-move-review-vibe-001`). It replaces Codex as the cross-family reviewer for this review only, and was recorded here before the assignment was published.

**Mistral Vibe result (`ASG-20261210-atelier-move-review-vibe-001`, COMPLETE): PASS.** X1 is closed. The reviewer ran C239 and C244 (2 of 2), the round-7 reproduction and thirteen two-page orderings. C244 fails exactly its eight new assertions on the round-7 pages. It did not run the full suite (it read the green `Checks` run), and three older scripts did not complete.

| Finding | Severity | What it is | Ruling |
| --- | --- | --- | --- |
| Y1 | Minor | In a browser that refuses storage (a private window), an answer after a reload copies the whole kept profile and loses a value changed elsewhere on that character. | **Accepted as a known limit, no code change.** The loss is the size of the cross-device limit already accepted and needs a two-device race plus blocked storage. Recorded in the save spec, section 2a. |
| Y2 | Note | The committed check evidence file predates C244. | **Accepted, records only.** Local runs restore that file; STATE now names GitHub's `Checks` run as the evidence for C244 and the full suite. |
| Y3 | Note | The same field edited on both sides: the page's answer wins. | **Accepted as accurate; intended**, no change. |
| Y4 | Note | The remembered copy is one per browser profile, not per tab; no loss through a second tab. | **Accepted as accurate**, no change. |

**Status:** the owner gave `ship` on 2026-12-10.
