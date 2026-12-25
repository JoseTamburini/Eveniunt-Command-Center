# Tracker move, part 2a: independent review, adjudication

The independent review was cross-family (OpenAI Codex) and its results were posted on pull request 27. Each finding is
recorded here with the orchestrator's check and the owner's ruling. Branch `claude/tracker-build-2`.

## Round 1 (2026-12-21; reviewed head `bb829b5`, base `7790d55`)

**Verdict: hold 2a for targeted fixes.** No core or shared-save change and no save write from ordinary navigation was
found. The reviewer loaded both committed single-file builds in Chromium and compared them. It names what it could not
check: browsers other than Chromium, a real phone, assistive technology.

**How each finding was checked here.** The orchestrator reproduced S1, S2, S4, O4 and O8 on the built file before ruling
(S1: after the resize the cursor is on the page body and the field is hidden; S4: the selection went from characters 1 to 3
to 5 to 5; S2: Undo is still clickable above the open sheet and is 34 px wide; O4: 79 px high and Undo 34 px wide with long
names at 320 px; O8: machine paths in six result files and a model name in the plan). O2, S3, O5, O6 and O7 are accepted
on the reviewer's evidence; each gets a test that is seen failing first.

| Finding | What it is | Ruling | Fix |
| --- | --- | --- | --- |
| S1 | Typing in the second character's level field at 701 px, then narrowing to 700 px, loses the cursor (the page shows one character on a phone) and a half-typed number is saved by the redraw. | **Accepted.** Pre-existing, in scope of the focus fix. | B2-F1: the redraw shows the character being typed in, and a redraw never saves by itself. |
| S2 | While the new Index sheet is open the status line's Undo, the bottom bar and the page stay reachable. | **Accepted.** The sheet claims to be a modal. | B2-F1: the page, bar, footer and status line are inert while it is open. |
| S3 | Tab inside the sheet stops on controls inside closed folders; another window's save drops the focus to the page. | **Accepted.** | B2-F1: Tab visits only shown controls; focus returns to the same control after a redraw. |
| S4 | A selection in the find box collapses to the end after a resize that changes only the height. | **Accepted.** New regression from the focus helper. | B2-F1: the selection and its direction are kept. |
| O1 | Typing in the header search box after a pause loses the next characters (debounce). | **Not part of 2a.** Pre-existing; tracked separately. | Later job (header search). |
| O2 | The sheet reopens scrolled where it was, with Close out of view. | **Accepted.** | B2-F1: the sheet opens at its top. |
| O3 | With eight characters at 701 to 720 px the name column is 109 to 120 px (173 to 176 px before 2a). | **Accepted as a fix; owner chose to try a narrower rail.** The 36 px ticks stay. | B2-F3: rail 200 px from 701 to 860 px; the name column keeps at least 170 px of the page. Fallback if it looks cramped: record the exception. |
| O4 | With a long name the status line is two lines; Undo is 34 px wide. | **Accepted; owner ruled: allow up to two lines.** An explicit exception to the spec's "one line" (D9). | B2-F3: Undo at least 40 x 40 px on a phone; the check allows two lines. |
| O5 | The navigation save test never taps the bottom bar's Search button. | **Accepted.** | B2-F2: the Search button is tapped in the guarded sequence; seen failing on a copy where it writes the save. |
| O6 | The find-box focus test still passes when filtering is switched off. | **Accepted.** | B2-F2: matching and non-matching words are asserted; seen failing on a copy with filtering off. |
| O7 | C245 misses hidden later Index lines, later percents, a dead Search button and later narrow ticks. | **Accepted.** Also: do not claim every result was independently seen failing. | B2-F2: all lines, all percents, every row of ticks, the Search button, the sheet's lines, a long name at 320 px, and five more broken-copy cases (59 results). |
| O8 | Machine paths in the result files B2-01, B2-02, B2-04, B2-05, B2-06, B2-07 and a model name in the plan. | **Accepted.** | Done by the orchestrator (commit `78811a1`): paths replaced by `<repository-root>` and `<home>`, "the planner agent". |

**Measured after B2-F3 (2026-12-22).** Ruling O3 says the name column keeps at least 170 px. It does from 714 px wide. At 701 to 713 px with eight characters it is 157 to 169 px, because the 36 px tick floor applies first (before the fix: 109 to 118 px). The new test asks for 150 px or more. Phone widths are unchanged.

**Owner's decision on O3 (2026-12-22).** After seeing both looks, the owner chose to restore the full-width rail. This replaces the O3 ruling in the table: the narrow name column with eight characters (109 to 123 px from 701 to 768 px) is an accepted exception, with a floor of 100 px in check C245 and in `tracker-review-layout`. The O4 fix stays. Job B2-F4.

**Deferred to 2b (reviewer agrees):** the character strip and its checks, list and toolbar presentation, level-row sizing
(the 26 x 30 px fields), the search page, opened rows and windows.

**Owner's rulings (2026-12-21).** Fix everything the review asked for (S1 to S4, O2 to O8), then a short second Codex
round on the fixes only. Allow the status line up to two lines with Undo at least 40 x 40 px. Try the narrower rail first.
Jobs may be bigger than before: three jobs (B2-F1 focus and sheet, B2-F2 tests and check, B2-F3 layout) instead of eight.

**Honest note on coverage.** C245 now has 59 results. Ten of them are broken-copy cases (a copy with one rule broken must
fail); the rest are plain measurements. Not every result has been seen failing on a broken copy.

## Round 2 (2026-12-22; reviewed head `178664b`, round 1 head `bb829b5`; fixes only)

**Verdict: hold 2a (fail).** Each behaviour finding was reproduced by the orchestrator on the built file before this was
written. GitHub `Checks` passed on `af0ccdb` (same code) although the blocking fault is present: no test or check covers it.

| Finding | Checked here | Proposed ruling |
| --- | --- | --- |
| Blocking: a level typed before a redraw is shown after Tab but not saved, and is gone after reload. | Reproduced: resize to 700, height-only resize, and another window's save. The round 1 build and `main` (the live site) save it. Introduced by B2-F1 (a redraw no longer saves, and the browser raises no change event for a value put back by script). | Accept; must be fixed before any `ship`. |
| Serious: after another window's save the sheet's focus can move to a different control. | Reproduced: from Gold Saucer to Adventurer Plate. | Accept. |
| Ordinary: the redraw stores a new one-character choice on the device. | Reproduced. | Accept. |
| Ordinary: a click on the visible Undo goes through to the sheet under it. | Reproduced: a folder opens. New with the inert status line of B2-F1. | Accept. |
| Ordinary: C245 cannot see a missing line or percent, and its text overstates what was seen failing. | By reading the code. | Accept. |
| Ordinary: machine paths in the B2-F1 result file. | Confirmed. | Accept. |

Findings S4, O2, O3, O4, O5 and O6 are reported fixed; S1, S3, O7 and O8 partly fixed. **Owner's ruling (2026-12-22):** fix all six, then a third short review
of those changes. Fixes: job B2-F5 (`vibe-jobs/B2-F5-review2.md`); the machine paths are already replaced. One visible
change follows from the Undo finding: while the sheet is open it is drawn over the status line.

## Round 3 (2026-12-22; reviewed head `ef9cf0a`, round 2 head `178664b`; fixes only)

**Verdict: hold 2a (fail).** All three findings were reproduced by the orchestrator on the built file.

| Finding | What happens | Ruling |
| --- | --- | --- |
| Blocking: a level typed and then put back overwrites a newer one from another window on Tab. | 55 put back over a saved 88. The live site keeps 88. | Accept. |
| Serious: a row that stops matching the filter while typed in loses the typing. | Reproduced; the live site keeps it. | Accept. |
| Ordinary: the focused control of the Index sheet can be below the visible sheet after a redraw. | Reproduced. | Accept. |

**Owner's ruling (2026-12-22):** keep patching the current design (nothing is saved until the field is left), and ask
which value to keep when both sides changed the same level. A simpler design (save at the redraw) was tried in a scratch
copy and set aside. Job B2-F6 (`vibe-jobs/B2-F6-review3.md`). The question's wording is new interface.

## Round 4 (2026-12-23; reviewed head `ac873ce`, round 3 head `ef9cf0a`; fixes only)

**Verdict: hold 2a (fail).** The three round 3 findings are fixed. All four new findings were reproduced by the
orchestrator on the built file.

| Finding | What happens | On `main`? | Ruling |
| --- | --- | --- | --- |
| A third value saved while the question is open (rated blocking). | The question keeps the old number; choosing the typed one replaces a value never shown. | No | Accept; serious but narrow. |
| Two windows save a level within a fraction of a second (rated blocking). | The later save wins without a question. | Yes | Accept. |
| Ordinary: a level typed back as "055" raises a question. | As described. | No | Accept. |
| Ordinary: a finished row stays under Missing. | As described. | No | Accept. |

**Owner's ruling (2026-12-23):** fix all four. The option offered said the second finding would likely need a change to
the shared saving code. It does not: the Tracker page looks at each save before it is written
(`ET.saveMerge` is wrapped in `tracker/src/app/ui.js`), so `tracker/src/core/` stays unchanged. Job B2-F7
(`vibe-jobs/B2-F7-review4.md`). The next review blocks only on faults worse than the live site; others are recorded.

## Round 5 (2026-12-23; reviewed head `d2e5f2d`, round 4 head `ac873ce`; fixes only)

**Verdict: hold 2a (fail) under the owner's rule** (fail only for a fault worse than the live site). The four round 4
findings are fixed. Both new findings were reproduced by the orchestrator on the built file and do not happen on `main`.

| Finding | What happens | Ruling |
| --- | --- | --- |
| Two values entered before a clash is noticed: ticks of the first stay although the level kept is lower. | Three achievements above the kept level. | Accept. |
| Choosing the typed level under Missing leaves its row hidden. | The row is gone until the filter is clicked again. | Accept. |
| Found by the orchestrator while fixing: the question can open while a level is being typed in. | The half-typed number is saved and the question offers the earlier value. The live site also loses the typing. | Fix in the same job. |

**Owner's ruling (2026-12-23):** fix the two findings, keep the question, review again. The alternative put to the owner
(save levels as the live site does and only put the cursor back, which removes the question) was not taken. Job B2-F8
(`vibe-jobs/B2-F8-review5.md`).

## Round 6 (2026-12-24; reviewed head `0636aad`, round 5 head `d2e5f2d`; fixes only)

**Verdict: hold 2a (fail) under the owner's rule.** The two round 5 findings are fixed and no saved level was lost.
Both new findings were reproduced by the orchestrator on the built file and do not happen on `main`.

| Finding | What happens | Ruling |
| --- | --- | --- |
| Choosing the typed level under Missing leaves a completed row on screen. | It stays until the filter is clicked again. | Accept. |
| Typing the saved value over a field still brings up the question about the earlier value. | An outdated question; keeping or closing it keeps the right value. | Accept. |
| Later: two values that end up equal keep the ticks of the values in between. | Same on `main`. | Not changed. |

**Owner's ruling (2026-12-24):** fix both and review again. Offered and not taken: ship as is and fix later (the
orchestrator's recommendation). Job B2-F9 (`vibe-jobs/B2-F9-review6.md`).

## Round 7 (2026-12-25; reviewed head `5b8d18d`, round 6 head `0636aad`; fixes only)

**Verdict: hold 2a (fail) under the owner's rule.** Both findings were reproduced by the orchestrator on the built file
and do not happen on `main`.

| Finding | What happens | Ruling |
| --- | --- | --- |
| Serious: after an answer the cursor could move to another group's count. | Enter ticked levels 1 to 4 instead of the group the player was on. Introduced by job B2-F9. | Accept. |
| Ordinary: typed over, then redrawn before leaving the field. | The question about the earlier value still appeared; saved values were right. | Accept. |

**Owner's ruling (2026-12-25):** fix both and review again under the same rule. Offered and not taken: hold 2a only for
serious faults. Job B2-F10 (`vibe-jobs/B2-F10-review7.md`).

## Round 8 (2026-12-25; reviewed head `96bc5db`, round 7 head `5b8d18d`; fixes only)

**Verdict: pass under the owner's rule.** Both round 7 findings are fixed; nothing worse than `main` was reproduced and
nothing was added under Later.

**B2-F10 checked by the orchestrator (`e60766a`).** The job file rebuilt the committed files byte for byte; five of
the six new tests fail on the old build and all pass after; two builds change nothing; C245, the unit tests and 136 of
136 Tracker browser tests pass. `tracker/src/core/` is unchanged.

**GitHub `Checks` on `96bc5db`: failed once.** One test, "a level entered again before the waiting question opens
settles it" (`tracker-review5.test.js`). Cause: the test assumes typing starts within 0.2 s of clicking the field. With
a half-second pause the question opens first; the same steps do the same on the round 6, 7 and 8 builds, so B2-F10 did
not cause it. Nothing is lost: the question is shown and answered. The test was not edited.

**Later (not blocking):** make that test independent of typing speed; decide whether a waiting question should also hold
back while the cursor is merely resting in a level.

**Owner's choice (2026-12-25):** make the tests independent of speed before shipping (not: ship once a run is green).
With a quarter-second pause after each click, four tests fail, all of the same shape (go back to a field while a
question is waiting, then type): one in `tracker-review5`, one in `tracker-review6`, two in `tracker-review7`. Job
B2-F11 (`vibe-jobs/B2-F11-test-timing.md`) changes only those three test files. Rehearsed: all 136 browser tests pass
with the pause, and the changed files still fail on the same older builds, on the same test numbers.

