# Tracker move into look B: build plan, pull request 1 of 4

Status: split into four pull requests confirmed by the owner (2026-12-15). Written 2026-12-15. A plan only: no
module source, built copy or `save.js` is touched by this document.

## 1. What the owner asked for

"Start with the build plan for the first pull request." The mock-ups are approved (pull request 23, documents only).
The spec (`docs/tracker-move-spec.md`, section 7) lists the build as items T0 and T2 to T8, written as one pull request.

## 2. Proposed split into four pull requests (owner decides)

| Pull request | Items | What changes for the player | Risk |
| --- | --- | --- | --- |
| **1. Facts, safety net, game-order fix** (this plan) | T0, T2, T2b | One thing: "Keep the game's order" stops resetting (today it is dropped on every load and never syncs). Nothing else changes. | Low. Touches two core lines, each with tests seen failing first. |
| 2. The new look | T3, T4, T5 | The Tracker's screens move into look B as approved. | Medium: large, but all tests of pull request 1 already guard it. |
| 3. Settings move | T5b | Appearance, Cloud sync and backup move to the main Settings; the published Tracker loses them. | Highest: loading a backup writes the whole save from a second page. Its own pull request so it can be reviewed alone. |
| 4. Evidence and clean-up | T7, T8 | Nothing; pictures of the built screens beside the mock-ups, a clean built copy. | Low. |

Why split: the spec says one pull request, but one pull request with all of it would change the screens, the shared save
path and two modules' settings at once, which is hard to review and hard to undo. Pull request 1 can ship alone, is
small, and gives every later pull request a test net. **This departs from the approved spec's wording (not from any
ruling); it needs the owner's yes.** Alternative: keep one pull request and run the same work in the same order; nothing
else changes, only the size of the review.

## 3. Pull request 1: scope

- Branch `claude/tracker-build-1`, from `main` (`a83d484`). Independent of pull request 23 (documents only).
- **In:** T0 (facts, read-only, recorded in a document); T2 (tests TR-D1 to TR-D3 on today's markup); T2b (tests TR-G1 to
  TR-G4 first, then the two-line fix in `model.js` line 101 and `merge.js` line 10).
- **Out:** every screen, style and markup change; `save.js`; anything in the shared header; the settings move.
- **Files that may change:** `tracker/src/core/model.js` (one line), `tracker/src/core/merge.js` (one line),
  `tracker/tests/core.test.js`, `tracker/tests/ui.test.js`, one fixture under `tracker/tests/fixtures/`, the built copies
  that `npm run build` rewrites (every build that embeds `model.js` or `merge.js`), `docs/tracker-move/build-1-facts.md`
  (new), `docs/STATE.md`. **`tracker/src/core/save.js` stays byte-identical.**

## 4. Jobs (one deliverable each, for the Vibe builder; one at a time)

Each job is a file `docs/tracker-move/vibe-jobs/B1x-*.md` with the 15 sections of `docs/vibe-brief-standard.md`, and
Vibe writes `B1x-*.result.md`. I verify each result before writing the next job (head commit, changed paths, tests re-run).

| Job | Deliverable | Notes |
| --- | --- | --- |
| **B1a** | `docs/tracker-move/build-1-facts.md`: T0's list (suites pass on the base; build changes nothing; checks C196 to C202 and C240 recorded; C245 to C248 free; the data counts; facts (a) to (g) by reading only). | Reading and running only; no source change. The phone measurements of T0 are already done by the mock-up work and are skipped. Stops if a suite fails on the base or a build changes a file. |
| **B1b** | TR-D1 (fixture save written by the base build, loads equal, one tick round-trips) with its fixture. | Broken-copy proof by a test-only switch, as the spec says. |
| **B1c** | TR-D2 (view-only actions leave the save's revision unchanged and the device record's keys as D3 lists them). | Browser test. |
| **B1d** | TR-D3 (real taps at 360 and 1440: tick, clear, press-and-hold, group tick with Undo, a level typed then Tab, one Live tick; the level field keeps focus while another window's save arrives). | The hardest test; if Vibe stops twice, I hand it to the Opus planner for a worked skeleton. |
| **B1e** | TR-G1 and TR-G2 in `core.test.js` (and the base copy of line 101 for TR-G4). Shown failing, output recorded. | Test only. Vibe gets the exact test code in the brief. |
| **B1f** | TR-G3 in `ui.test.js`: the switch stays on after a reload and after another window's save. Shown failing. | Browser test; the brief copies the pattern of an existing "two windows" test. |
| **B1g** | The fix: `gameOrder: s.gameOrder === true` in `model.js` and `'gameOrder'` in `merge.js`; `npm run build` twice; TR-G1 to TR-G4 pass; every rebuilt copy committed. | Two lines. Fails the job if any other core line or `save.js` changes. |
| **B1h** | Hand-back: full `npm run build` twice (second changes nothing), `npm run test:unit`, `npm run test:browser`, a search of the diff for personal names, addresses, private paths and tokens. | The browser checks (`npm run check`, about 10 minutes) run once at the end. |

Order: B1a to B1h as listed, which is the spec's order (T2, then T2b). The D tests are written against today's code, so
they also prove the fix changes nothing else. Each test job is first shown failing (the G tests on the base, the D tests
on a broken copy), as the spec requires.

## 4b. Who does what (owner's rules)

Vibe builds. I write the jobs, verify, and keep the records. The Opus planner is used only if a job fails twice. A Sonnet
review of the finished pull request is read-only and same-family, so not independent; the owner's choice of an
independent reviewer applies before shipping.

## 5. Risks and what stops the work

- **Core exception.** Pull request 1 changes core: two lines, no `save.js`. Stop if any other core line must change, if a
  build that embeds the old `model.js` cannot be rebuilt, or if TR-G2 shows the merge needs more than the list entry.
- **Older tabs.** A Tracker tab open from before the fix drops `gameOrder` once when it saves; the player sees the switch
  off once, nothing else is lost (TR-G4 proves it). Sync copies written by older builds have no `gameOrder`; the merge keeps
  the newer side.
- **Tests written by a weaker builder.** A test that always passes proves nothing, so every new test is shown failing
  first and its failing output is copied into the result. I re-run it myself on the base and on the fix.
- **Not testable here:** Firefox, Safari, a real phone, a real two-device sync.
- **Public repository:** no personal names, addresses, private paths or tokens in tests or fixtures.

## 6. Acceptance for the pull request

`npm run build` twice (second changes nothing); `npm run test:unit`; `npm run test:browser`; `npm run check` green;
`git diff main -- tracker/src/core/` shows only the two lines; `save.js` byte-identical; `Checks` workflow green at the
latest commit. Then a draft pull request, the independent-review decision, and the owner's `ship`.

## 7. Decision and facts so far

**Decision (owner, 2026-12-15):** split into four pull requests.

**Facts from job B1a** (`docs/tracker-move/build-1-facts.md`, read by the orchestrator):
- `npm run build` changes no tracked file; the unit and browser tests ran to the end with no failure. `npm run test:browser`
  rewrites a tracked picture, `crafting/tests/screenshots/phone-crafting.png`; it must not be committed (restore it after a run).
- C196 to C202 and C240 exist; C245 to C248 are free.
- 150 sections, 48,652 entries; the largest section has 121 groups (Goldsmith); Mounts has 6 groups and no `xp`.
- (a) The Tracker runs `migrateAliases` on boot (`ui.js` 1312), so the settings move (pull request 3) may go ahead.
- (b) A readable flag already exists: `HOSTED = /^https?:/.test(location.protocol)` (`ui.js` 19), false for the single file
  opened from disk. Pull request 3 needs no build-script change unless the owner wants the single file served over http.
- (g) Cloud sync cannot start from a file: `cloud.js` 26 returns no config unless the protocol is http or https and `ui.js`
  uses `HOSTED`. Question 13 is therefore not needed.
- (c) The built files that embed `model.js` and `merge.js`: `tracker/site/index.html`, `tracker/dist/eveniunt-tracker.html`,
  `tracker/command-center/site/core/model.js` and `merge.js`. All four must be rebuilt in the fix (B1g).

## 8. Finding while writing B1d (2026-12-16)

- The base build loses the focus of a level field that is being typed in when another window's save arrives (probe: field
  focused with "9" typed, a tick made in a second window, one second later the focus is gone, at 1440 and at 360). The
  spec's TR-D3 asks that the field keeps focus and text. Today's code cannot pass that, so it is not part of B1d (which
  must pass on the base) and not part of this pull request, whose only visible change is the game order.
- It stays a requirement of the look build (pull request 2): the test is written there, seen failing first, and the
  refresh code that causes it is changed there.
- Live ticks (the dailies page) are kept in the device's storage (`eveniunt-tracker-dailies`), not in the save; B1d tests exactly that.

## 9. Decisions and observations (2026-12-16)

- Owner decision on the level-field focus finding: fix it in the look pull request (pull request 2), not here.
- B1d's builder saw the browser test "hosted site: cloud sync signs in once ... (gate 1E)" fail once during a full run and
  pass on every re-run (it passed three times alone for the orchestrator). It looks intermittent under load and is not
  related to this change; if it fails again in a later job, re-run once and report it, do not edit it.
- B1e adds the game-order unit tests but does not add them to `npm run test:unit`: they fail on today's code on purpose.
  B1g adds them to `package.json` together with the fix.

## 10. Finding from the full check run after B1g (2026-12-16)

- `npm run check` (243 pass, 1 skipped, 8 fail) failed only in checks C30, C31, C32, C34, C35, C37, C38 and C40. Cause: after
  the fix a checked Tracker state always holds `gameOrder` (false by default), so when the main Settings rewrites the shared
  save the Tracker's part gains that default key; those checks say "the whole stored record is as before plus the new name".
  A missing key and a `false` one are the same for the player, so B1h changes the checks' comparison, not the code.
- The full check run takes about 40 minutes on this machine (not 10). It rewrites tracked pictures under
  `tracker/command-center/evidence/` and creates untracked ones under `docs/lists-redesign/build/`; neither is committed.
