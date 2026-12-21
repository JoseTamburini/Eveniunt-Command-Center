# Tracker move into look B: build plan, part 2 of 4 (the new look)

Written 2026-12-17. A plan only: this document changes no module source, test, built copy or `save.js`. Branch
`claude/tracker-build-2`, from `main` at `7790d55` (part 1's squash merge). Read it before any code job starts.

## 1. Where things stand

- **Part 1 is shipped and live.** Pull request 26 was squash-merged as `7790d55` on 2026-12-16. The website published
  from it, and the live Tracker page is byte for byte the built `tracker/site/index.html` (hash compared 2026-12-17). The
  post-merge `Checks` run on `main` finished green (read 2026-12-17 01:49 UTC; every step passed). One unrelated note: an automatic scheduled redeploy of the older commit failed at the
  Pages service step at 00:21 UTC; the deploy of `7790d55` at 00:34 UTC succeeded.
- **Part 2 is this plan:** spec items T3 (navigation), T4 (the list screens) and T5 (windows and the empty page) of
  `docs/tracker-move-spec.md`, plus the level-field focus fix the owner chose to do here (section 4). The spec and the
  approved mock-ups are on the branch of draft pull request 23 (documents only; not merged and not touched here).
- **The safety net of part 1 stays green the whole time:** `tracker-safety*.test.js` (TR-D1 to TR-D3) and
  `tracker-gameorder*.test.js`. Part 2 touches no core file at all (`git diff main -- tracker/src/core/` stays empty), so
  `save.js` stays byte-identical and the Atelier is not rebuilt.

## 2. Decision for the owner first: how big should this pull request be?

**What I found.** Part 2 is not too big for small jobs: it breaks into **30 jobs**, each at most about 5 files or 300
changed lines (section 5). It is big as one review: the navigation, the band and strip, the list rows and the windows
all change. Part 1's reason for splitting (hard to review, hard to undo) applies here too. The one natural seam is
between the navigation and the list screens. The first stage (the focus fix) is the same under every option.

- **A. Keep things as they are: one pull request for all of part 2.** What happens: about 30 jobs, one review, one
  `ship`; nothing half-finished ever reaches the website. Cost: the longest wait; the largest single review. Risk left: a
  late problem holds back the real bug fix too. Confidence: fairly sure it can be built this way.
- **B. Two pull requests: 2a = the focus fix and the navigation (jobs 1 to 8); 2b = the list screens and the windows
  (jobs 9 to 30).** What happens: the real fault and the new side menu and bottom bar reach the website first; the
  screens follow on a green base. Cost: one more full `Checks` run on GitHub, one more review and one more decision from
  you. Risk left: for a few days the Tracker is half in look B (header, menu and bottom bar new;
  list pages still old), as it was after the shared header step in November. Confidence: fairly sure.
- **C. Only split the focus fix off, shipped alone (jobs 1 and 2); everything else stays together (jobs 3 to 30).**
  What happens: the fault is fixed on the website first, at the smallest possible risk. Cost: one more cycle, as in B.
  Risk left: the second pull request is still very large. Confidence: sure about the first half, fairly sure about the
  second.
- **Owner's decision (2026-12-17): B, two pull requests.** This branch and draft pull request 27 are **2a** (jobs 1 to
  8). **2b** (jobs 9 to 30) starts on a new branch from `main` after 2a ships.
- **Recommendation (given before the decision): B.** It isolates the part that is mostly wiring (menus, sheets, routing, Live still reachable) from the
  part that is mostly redrawing (rows, strip, figures that must update in place), so each review has one kind of risk.
  Checkpoints with pictures for you stay in every option (section 11).

## 3. Scope

- **In:** the focus fix; T3 (one breakpoint, side rail, bottom bar and Index sheet, status line, column widths, drawn
  icons); T4 (band, strip, chapters per group, rows, "List options", Overview, levels, search, the opened row with a
  button per character); T5 (empty page, setup window, Tracker settings window, the other windows); the new checks C245
  and C246; look-B checks C197 to C202 extended to four Tracker screens.
- **Out:** Live's look (second pull request after the move), the settings move (part 3: Appearance, Cloud sync and backup
  loading), pictures of the built screens (part 4), anything in the core, the data, the header beyond its "Index" button.
- **Files that may change:** `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `tracker/src/app/tracker.html`,
  `tracker/tests/ui.test.js` (selectors only, listed per job), new test files, `package.json` (test lists),
  `tracker/command-center/check.js`, the built copies `npm run build` rewrites (`tracker/dist`, `tracker/site`,
  `tracker/command-center/site`), `docs/`.
- **Must not change:** `save.js`, every `tracker/src/core/` file, `one-look.css` (a job that needs it stops and escalates),
  `.claude/`, `.github/`, `CLAUDE.md`, the Atelier, Submersibles, Lists.

## 4. The focus fix (owner's choice: do it here)

**What is wrong.** When the Tracker redraws its page without you asking, the field you are typing in is thrown away and
rebuilt, and the cursor leaves it. The redraws nobody asked for are five (read in `ui.js`): another window's save, a save
combined with another window's, the end of a cloud sync, the screen crossing the 700 px line, and any window resize.
**Measured this session** (headless Chromium, the built single file): after another window saved, the active element was
the page body at 1440 and at 360 px; a height-only resize (what an on-screen keyboard can cause on some phones) did the
same at 1200 px. The event log also shows Chromium firing "change" on the removed field, so it saves the digits you had
typed as it throws the field away: on Chromium only the focus is visibly lost. Other browsers probably lose the typed
digits as well (inferred; not tested here). The find box sits in the same redraw (read in the code; not measured).

**The fix (job 2).** One small helper in `ui.js`, used by those five redraws. It notes which level field or find box holds
the cursor and its text, lets the page redraw, then puts the same text into the new field and gives it the cursor. A
number field cannot restore a cursor position in any browser, so the cursor goes to the end of the text. Redraws you
cause (opening a list, tapping a button) are unchanged. It writes nothing and changes no saved field.

**The test first (job 1), as in part 1.** In window one, type 9 in a level field; in window two, change a different
level. After window one has taken that in, the test requires: (1) the other level shows in window one (so the page did
refresh; "skip the redraw" would not pass); (2) the cursor is still in the same field; (3) typing 5 gives 95; (4) Tab
saves 95. The same for the find box: typing continues in it and the list filters by the whole text. Both at 1440 and
360. It is shown failing on today's code first and is added to `npm run test:browser` together with the fix, as the
game-order tests were. It keeps guarding every later job.

## 5. Order of jobs (one small Vibe job each, one at a time)

Each job is a file `docs/tracker-move/vibe-jobs/B2-NN-*.md` in the 15-section format of `docs/vibe-brief-standard.md`
(base commit, allowed and forbidden paths, exact steps with exact expected output, a result file, re-run rule). Each
carries the exact markup and CSS it needs, copied from the approved mock-ups, so Vibe never opens the other branch or a
picture. **I write each job from the head the previous job left, and rehearse it literally in a scratch copy before it
is sent.** Later rows are sketches; the count may change by a few as rehearsals show more. Size: S up to 150 changed
lines, M up to 300.

| # | Stage and deliverable | Main files | Size |
| --- | --- | --- | --- |
| **Stage 1: the focus fix, own commits (the same under A, B and C)** | | | |
| 01 | Tests first: the level field and the find box keep cursor and text when another window saves; seen failing | new test file | S |
| 02 | The fix (the helper); both tests pass; added to `test:browser` | `ui.js`, `package.json`, built | S |
| **Stage 2: navigation (spec T3 without the strip)** | | | |
| 03 | One breakpoint at 700/701; from 701 the side menu is the rail in look-B lines; up to 700 the old drawer stays for now | `tracker.css`, `ui.js` | M |
| 04 | Bottom bar (Overview, Index, Live, Search) and the Index sheet up to 700; the header's Index button and the drawer go; the sheet closes by button, outside tap and Escape | `ui.js`, `tracker.css`, `tracker.html`, `ui.test.js` (one line) | M |
| 05 | The status line replaces the toast (one line, Undo as a text link, above the bottom bar); timings unchanged | `ui.js`, `tracker.css` | S |
| 06 | Tick columns never under 36 px; name column 120 px below about 1,100 px | `ui.js` | S |
| 07 | TR-D2 extended: rail, bottom bar and Index sheet leave the save and the device record untouched (seen failing on a broken copy) | `tracker-safety-view.test.js` | S |
| 08 | Check **C245**, navigation part: status line, rail from 701, bar up to 700, sheet closable three ways, tick columns at six widths with 1, 2 and 8 characters, no sideways scroll, every Live view reachable | `check.js` | M |
| **Stage 3: the band and the strip** | | | |
| 09 | The band on section screens: kicker, name, big percent, three blocks, state line | `ui.js`, `tracker.css` | M |
| 10 | The strip: every character's name and percent in the band, always in view; one tap chooses the character; from 701 the columns stay and the chosen one is marked; up to 700 equal cells | `ui.js`, `tracker.css` | M |
| 11 | The band and strip on Overview, search and levels | `ui.js` | S |
| 12 | Figures stay right after a tick (band, strip, column heads update in place); TR-D2 extended to the strip; test that only the ticked character's cell moves | `ui.js`, tests | M |
| 13 | **C245** extended, strip part: all cells in view at 360 and 390 with eight characters, at most 44 px high, nothing clipped, each percent equal to its column head | `check.js` | M |
| **Stage 4: the lists in look B** | | | |
| 14 | Chapters per group (closed heads with the counts at the right); expansion headings as a quiet line | `ui.js`, `tracker.css` | M |
| 15 | Rows at 1440: name, facts, tick group, drawn ticks, three row states | `ui.js`, `tracker.css` | M |
| 16 | Rows on a phone: one tick box, the opener; the "Not counted" pill's job moves to the opened row | `ui.js`, `tracker.css`, `ui.test.js` (one line) | M |
| 17 | Toolbar: find box, All / Missing / Done, one "List options" control (Open all, Close all, Show not counted, Mark "does not apply"), the changed view said in the band | `ui.js`, `tracker.css`, tests (selectors) | M |
| 18 | Overview rows (folders with leaders and one figure per character) | `ui.js`, `tracker.css` | S |
| 19 | Level rows (fields with leaders; a row is done when every character is at the cap) | `ui.js`, `tracker.css` | S |
| 20 | The search page (a chapter per list, the band counts matches) | `ui.js` | S |
| 21 | The opened row: Status, each character's state in words, "Does not apply to" with one button per character (the same call as press and hold, with Undo); two new tests | `ui.js`, `tracker.css`, `ui.test.js` | M |
| 22 | In-place updates for the new rows and chapters (row state, counts, leaders) | `ui.js` | M |
| **Stage 5: the look-B checks** | | | |
| 23 | The four Tracker screens added to the look-B checks C197 to C202 (1440 and 360, two themes) | `check.js` | M |
| 24 | Check **C246**, rows part: one main action and an opener per row, tap sizes, fields at rest, 8 rows in view at 1440 | `check.js` | M |
| 25 | **C246**, agreement part: band, strip and column head equal after a toggle and after a tick; opened row at most 360 px on a phone | `check.js` | M |
| **Stage 6: windows and the empty page (spec T5)** | | | |
| 26 | The empty page (no characters) and the setup window in shared parts | `ui.js`, `tracker.css` | M |
| 27 | The Tracker settings window in shared parts (same tabs, same contents; nothing moves yet) | `ui.js`, `tracker.css` | M |
| 28 | The other windows (conflict, fill links, online questions, unreadable save, move problem, hand-over); the rescue stays impossible to close | `ui.js`, `tracker.css` | M |
| 29 | **C246** extended: every window closes three ways except the rescue; one main action; phone main action 48 px and full width; the empty page measured | `check.js` | M |
| **Stage 7: hand-back** | | | |
| 30 | Build twice, all suites, full check, a search of the diff for private data, notes | none (records) | S |

Under B: 2a is jobs 1 to 8 and 2b is jobs 9 to 30. Under C: jobs 1 and 2 are their own pull request.

## 6. Tests and checks added

- **Seen failing first, as in part 1:** the focus tests (job 1, on today's code); TR-D2's extension (job 7 and job 12, on a
  broken copy); C245, C246 and the Tracker screens in C197 to C202 (each rule on a deliberately broken copy, as the
  existing look-B checks do); the opened-row tests (job 21).
- **C245** (navigation and strip) and **C246** (rows, agreement, windows): ids confirmed free in `check.js`; C247 and C248
  stay reserved for parts 4 and 3. Several jobs add clauses to the same check, so each job re-runs only its own check with
  `CHECK_ONLY=<id>`.
- **Existing tests keep every assertion.** Only selectors may change, in the job that changes the markup, and I diff each
  such change against the previous head to confirm. The old class names stay (new classes are added beside them), so about
  100 selector lines in `ui.test.js` keep working; only one drawer line and a few List-options clicks need an edit.
- **Existing Command Center checks barely depend on the Tracker's list markup:** `check.js` uses none of `.er`, `.tk` or
  `data-solo`; its only dependency is `.ov-table`, the "page is ready" marker (12 uses), which stays on the Overview.

## 7. Where this plan adds to or differs from the spec (my assumptions; tell me if you disagree)

1. **The strip is built with the band (stage 3), not with the navigation.** The spec lists it under T3, but it sits inside
   the band, which T4 builds. Effect: C245's strip clauses arrive in job 13.
2. **Bottom bar:** "Live" opens the Index sheet at its Live part (all 17 views reachable); "Search" moves the cursor to the
   header's search box. The spec names the four items but not these behaviours.
3. **Expansion headings** (44 of 150 sections have them) were never drawn in the mock-ups. I keep them as one quiet fold
   line above their groups, and show a picture at checkpoint 3; you can veto it.
4. **Roman numerals on long lists.** 34 sections have more than 20 groups, 20 have more than 40, the largest has 121
   (Goldsmith). Chapters follow your Q4 A ruling; I show one picture of the longest at checkpoint 3 and bring options only
   if it reads badly.
5. **Overview on a phone:** the approved picture draws chapter heads under the rule's 44 px (its notes say 36 px in one
   place and 40 px in another, and list it as a rule it could not meet). The build uses 44 px; the rule wins over the picture.
6. **The "Not counted" pill goes** (the spec says the row's state shows it); its function ("count it anyway") lives in the
   opened row's Status button. One test line selects the pill and is updated.
7. **The find box is covered by the focus fix too** (same redraw, same helper, one extra selector). Easy to drop.
8. **A6 (tap size) checks exclude the shared header's "Lists" link** (31 by 39 px), whose own small pull request you
   approved for after the move. Everything else is measured, header excepted.
9. **Phone band:** built in the mock-up's final style. The spec's paper estimate of 272 px proved about 60 px too low
   when measured (334 px even after its two fallbacks); a further pass (band padding 8 px, gaps 4 px, a shorter tool row,
   chapter head and blocks) reached 258 px against the 273 px limit, and that is the style the build copies.

## 8. Risks and what stops the work

- **Figures going stale after a tick** (band, strip, column heads, chapter counts, row state). The most likely source of
  subtle bugs; guarded by jobs 12 and 22 and C246, each reading them after a toggle and a tick.
- **The strip at 360 px with eight characters:** about 39 px a cell, names cut to about four letters. Measured on the
  static mock-ups (inside the band, nothing clipped at 360 and 390), arithmetic only on the real page until job 13.
- **Phone first row at most 273 px:** 258 px in the mock-up (2 and 8 characters, after its last tightening pass; 334 px
  before it), 245 px at 390. The margin is 15 px. If the built page passes 273, the work stops and the figure comes to
  you with every option.
- **Live inside the new shell:** Live is not restyled, but the rail and bottom bar must not cover or break its 17 views.
  Its existing tests run unchanged after every shell job. Live shares old classes (`p-head`, `bar`, `btn`) with the old
  list screens, so those old rules stay in `tracker.css`.
- **A 1,366-line `ui.js` with very long lines:** edits are exact replacements with unique anchors, each rehearsed. A
  rehearsal that does not match the file stops that job.
- **Selector drift:** a test quietly changed to pass. Controlled by diffing every touched test line.
- **Long branch:** no other Tracker work is planned; the small "Lists" link fix would touch only shared files and built
  copies, which a rebuild resolves.
- **Stops and comes to you:** any rule a screen cannot meet (named, with its figure); `one-look.css` or any core file
  needing a change; a look-B check that would have to lose an assertion; `refreshAfter` unable to update a row, band or
  strip in place; the rescue window becoming closable.
- **Reviews by a Claude agent are same-family, never called independent.** Whether an independent review runs before
  `ship` is your decision when the pull request is ready.

## 9. Acceptance for the pull request (or each of 2a and 2b under B)

`npm run build` twice (the second changes nothing); `npm run test:unit` and `npm run test:browser` pass; part 1's safety
tests unchanged and green; `git diff main -- tracker/src/core/` empty and `save.js` byte-identical; C245, C246 and C197 to
C202 (with the Tracker screens) pass and fail their broken copies; the full `npm run check` passes (C26b, real push
delivery, cannot run from a session); the `Checks` workflow is green at the latest commit; no personal names, addresses,
private paths, keys or tokens in the diff. Then a draft pull request, your independent-review decision and your `ship`.

## 10. What can and cannot be tested here

- **Can:** everything inside a browser page in headless Chromium: layout at 360, 390, 701, 720, 768, 900, 1024, 1100 and
  1440 px in light, dark and Azure Dragoon; tap and field sizes; focus, Tab, Enter, Space, Escape; two windows of one
  browser; writes to the saved data; screenshots. About 15 minutes for `npm run test:browser`, about 40 for the full
  `npm run check`; I run them detached and read them in one turn.
- **Cannot:** Firefox; Safari and the iPhone keyboard (the real reason a phone keeps typing in the field after the fix);
  a real touch screen and real press-and-hold; a real two-device sync; a real push; screen readers; speed on a slow phone
  with 150 lists and 48,652 entries. Every hand-back says so.

## 11. Who does what, and when you are asked

- Vibe builds; you paste the standard prompt and tell me "`<job>` is done". I verify each result before writing the next:
  head commit subject, only allowed paths changed, code byte-identical to the job, acceptance commands re-run by me,
  screenshots looked at. A job that fails twice goes to the planner agent. Claude reviewers are read-only and same-family.
- **You are asked:** now (section 2, and any objection to section 7); at **checkpoint 1** after job 8 (rail at 1440 and
  720 px, bottom bar and Index sheet at 360, status line); at **checkpoint 2** after job 13 (band and strip, two and eight
  characters); at **checkpoint 3** after job 22 (the four screens beside the approved pictures, one long list, one
  expansion list); at **checkpoint 4** after job 29 (the windows); then the review decision and `ship`.
- No background work runs: no timers, watchers or pull-request subscriptions. Long runs finish inside one turn or are
  detached and read at the start of the next.

## 12. Facts checked for this plan

- `main` is `7790d55`; deploy of `7790d55` succeeded; the live Tracker page hash equals `tracker/site/index.html`.
- `check.js` has no C245 to C248 and has C196 to C202, C240, C243, C244. `ui.js` has 1,366 lines, `tracker.css` 352,
  `ui.test.js` 1,046.
- The drawer is used by exactly one test line (`ui.test.js` 310). `check.js` has no `.er`, `.tk` or `data-solo` selector.
- Data: 150 sections; 44 with an expansion layer; 34 with more than 20 groups, 20 with more than 40, largest 121; levels
  in three sections (`levels` 9 groups, `trust`, `deliveries`).
- The focus loss reproduced at 1440 and 360 with event logging (section 4). A first probe was invalid (opening the second
  window blurred the field before the save arrived) and was redone with the second window opened first.
- Mock-up figures quoted come from `docs/tracker-move/pictures/notes.md` on the look-B branch, read this session.
- **Not yet checked:** `npm ci` and the suites on this machine for part 2; the exact anchors in `ui.js` for jobs 3 to 30
  (each is read and rehearsed when its job is written).
