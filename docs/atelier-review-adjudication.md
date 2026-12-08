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
