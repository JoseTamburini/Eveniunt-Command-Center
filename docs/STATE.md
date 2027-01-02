# Where the Command Center stands

Last updated: 2026-12-22.

## Recently shipped

- **Tracker move, part 1 of 4: safety tests and the "Keep the game's order" fix** (owner's `ship` 2026-12-16; pull
  request 26, squash merge `7790d55`; the website published from it and the live Tracker page is byte for byte the
  built `tracker/site/index.html`, read 2026-12-17). The Tracker's move into look B is split into four pull
  requests (decision of 2026-12-15); the approved mock-ups and the spec are on the branch of pull request 23 (documents
  only, not merged). This part changes one thing a player sees: the setting "Keep the game's order" (Settings, Counting)
  no longer switches itself off at the next start, because the saved setting `gameOrder` is now kept when a save is
  checked (`tracker/src/core/model.js`) and merged between devices (`tracker/src/core/merge.js`); the Tracker single
  file, the Tracker site and the Command Center site were rebuilt; `save.js` and the Atelier are unchanged. A new Tracker
  state lists `gameOrder: false`, and the first write by the main Settings adds that default key to a stored Tracker
  section (nothing is dropped; an older tab that saves afterwards drops only that switch, test TR-G4). New tests: a
  save written by the old build loads with every field equal (TR-D1), view-only actions never write the save (TR-D2),
  real taps and keys are saved at 360 and 1440 px (TR-D3), the game-order setting is kept, merged and survives a reload
  and another window's save (TR-G1 to TR-G4, seen failing on the old code first). Eight Command Center checks (C30,
  C31, C32, C34, C35, C37, C38, C40) now treat a missing and a `false` `gameOrder` as equal. Built by Mistral Vibe from
  briefs in `docs/tracker-move/vibe-jobs/` (jobs B1a to B1i); verified by the orchestrator. Full `npm run check` 251 of
  251 (C26b not run: push service unreachable from the session); unit and browser tests pass; build stable. Reviewed
  once by a Claude reviewer agent (same family, not independent): no blocking or serious finding, its two minor notes
  fixed. Not tested: Firefox, Safari, a real phone, a real two-device sync. Found, not fixed here: a level field being
  typed in loses its focus when another window's save arrives; the owner chose to fix it in part 2. Next: part 2, the new
  look (spec items T3 to T5) in `docs/tracker-move-spec.md` on the branch of pull request 23; then settings move (part 3)
  and evidence and clean-up (part 4); the shared header's "Lists" link size is fixed separately, afterwards.
  **Part 2 started 2026-12-17** on branch `claude/tracker-build-2`: the plan is `docs/tracker-move/build-plan-2.md`
  (30 small jobs, the level-field focus fix first). Owner's decision 2026-12-17: two pull requests; 2a = the focus fix
  and the navigation (jobs 1 to 8, this branch, draft pull request 27), 2b = the screens and windows (jobs 9 to 30), on a
  new branch after 2a ships. The post-merge `Checks` run on `main` (`7790d55`) finished green.
  Progress on 2a (each job rehearsed in a scratch copy, run by Mistral Vibe, then checked here): B2-01 and B2-02, the focus
  fix (tests first, seen failing; a level field or the find box keeps its cursor and text when another window saves, a cloud
  sync finishes or the screen changes size; commit `323ccc6`); B2-03, one breakpoint at 700/701 and the side menu as the rail
  from 701 px (commit `68efb73`). B2-04, the bottom bar and the Index sheet up to 700 px, with the header's Index button and the old slide-in menu removed (commit `626520d`); B2-05, the status line (commit `f009f39`); B2-06, tick columns never under 36 px, with the finding that at 701 to 711 px with 8 characters the name column is about 109 px, not 120 (commit `b924de1`); B2-07, TR-D2 extended to the rail, bottom bar, Index sheet and search box, with the broken-copy proof (commit `0b0b2ed`); B2-08, check C245 (the navigation, 49 results, five seen failing on broken copies; commit `5b21020`, passed twice, C240 still passes), the last job of 2a. B2-08 took three runs: the first stopped because the status line wrapped to two lines with long character names (the check now uses short names for that measurement), the second because a copied patch changed a backslash sequence (the icon test is now built from character numbers). 2a is built. The outside review (Codex, 2026-12-21, on pull request 27) said hold for targeted fixes; the findings and rulings are in `docs/tracker-move/review-2a-adjudication.md`. Three fix jobs follow, in order: B2-F1 (focus and the Index sheet), B2-F2 (tests and check C245, seen failing), B2-F3 (status line and a narrower rail from 701 to 860 px), then a short second Codex round on the fixes, then the owner's `ship`. 2b (B2-09 to B2-30) starts from main after 2a ships.
  **2a fixes built and checked (2026-12-22):** B2-F1 (work commit `f7fe35b`), B2-F2 (`d2c9c67`) and B2-F3 (`9b4ad1d`). Checked for B2-F3: the job file's code applied to `74798c2` gives the committed sources byte for byte; the new tests fail 6 of 8 on the old build and pass 8 of 8; build stable; C245 passes; the ten Tracker browser test files pass 88 of 88; every unit file passes except one time limit in the Lists model test (22.2 and 21.4 s against 20 s on the checking machine, in a module this branch does not change). The full `npm run check` was not re-run in this check; GitHub `Checks` at `1a385e7` was still running when this was written. Correction to ruling O3: with eight characters the name column reaches 170 px only from 714 px wide; at 701 to 713 px it is 157 to 169 px (109 to 118 before the fix). Not tested: Firefox, Safari, a real phone, assistive technology. **Owner's decision (2026-12-22):** restore the full-width rail; the narrow name column with eight characters is an accepted exception. Job `docs/tracker-move/vibe-jobs/B2-F4-wide-rail.md`, rehearsed in a scratch copy (three rail tests fail before, 8 of 8 after, C245 passes, 88 of 88, build stable), was run by Vibe (work commit `0d27af0`) and checked: the job file's code gives the committed sources byte for byte; three rail tests fail on the old build; build stable; C245 passes; 88 of 88 browser tests; every unit file passes except the same Lists time limit (21.8 s against 20 s). Codex round 2 (2026-12-22): **hold 2a**. A level typed before a redraw is lost after reload (introduced by B2-F1, confirmed here; the live site is not affected), with one serious and four ordinary findings (`docs/tracker-move/review-2a-adjudication.md`, Round 2). GitHub `Checks` was green on `af0ccdb` despite the fault. Owner's ruling: fix all, then a third short review. Job `docs/tracker-move/vibe-jobs/B2-F5-review2.md` (rehearsed: the eight new tests fail before and pass after, C245 passes with 62 results, 96 of 96 browser tests) was run by Vibe (`07c7717`) and checked. Codex round 3: **hold 2a** (a put-back level could overwrite a newer one; two smaller findings; all reproduced). Owner's ruling: keep patching and ask which value to keep on a clash. Job `docs/tracker-move/vibe-jobs/B2-F6-review3.md` (rehearsed: the seven new tests fail before and pass after, C245 passes, 103 of 103 browser tests) was run by Vibe (`9a3b621`) and checked; `Checks` green at `ac873ce`. Codex round 4: **hold 2a** (the question could show an old value; two near-simultaneous saves were not asked; two smaller findings; all reproduced). Owner's ruling: fix all four. Job `docs/tracker-move/vibe-jobs/B2-F7-review4.md` (rehearsed: seven of eight new tests fail before, all pass after, C245 passes, 111 of 111 browser tests) was run by Vibe (`77e624a`) and checked; `Checks` green at `d2e5f2d`. Codex round 5: **hold 2a** (ticks could stay above the kept level; a row could stay hidden under Missing; both reproduced). Owner's ruling: fix both, keep the question, review again. Job `docs/tracker-move/vibe-jobs/B2-F8-review5.md` (rehearsed: eight of eleven new tests fail before, all pass after) was run by Vibe (`e3b5ca2`) and checked; `Checks` green at `0636aad`. Codex round 6: **hold 2a** (a completed row could stay under Missing; an outdated question; both reproduced, neither loses a value). Owner's ruling: fix both and review again. Job `docs/tracker-move/vibe-jobs/B2-F9-review6.md` (rehearsed: three of eight new tests fail before, all pass after, C245 passes, 130 of 130 browser tests) was run by Vibe (`86deb6c`) and checked; `Checks` green at `5b8d18d`. Codex round 7: **hold 2a** (Enter could tick the wrong group after an answer; an outdated question after a redraw; both reproduced). Owner's ruling: fix both and review again. Job `docs/tracker-move/vibe-jobs/B2-F10-review7.md` (rehearsed: five of six new tests fail before, all pass after, C245 passes, 136 of 136 browser tests) was run by Vibe (`e60766a`) and checked. Codex round 8: **pass**. `Checks` on `96bc5db` failed once on a timing flaw in one older test (see the round 8 record); ship only on a green run of the latest commit and the owner's `ship`. The owner chose to make the tests independent of speed first: job `docs/tracker-move/vibe-jobs/B2-F11-test-timing.md` (test files only) was run by Vibe (`273aa03`) and checked: 136 of 136 browser tests, also with a pause after each click; `Checks` green at `7fd9498`.
  **2a shipped 2026-12-25** (owner's `ship`; pull request 27, squash merge `2891c19`; the publish run succeeded and the live `/tracker/` page was byte for byte the merged build). Not tested: Safari, Firefox, a real phone, assistive technology, a real two-device sync. **Next:** a short check on a real phone, then 2b (jobs B2-09 to B2-30) on a new branch from `main`. The owner started 2b on 2026-12-26 (phone check of 2a not reported yet): branch `claude/tracker-build-2b`; job `docs/tracker-move/vibe-jobs/B2-09-band.md` (rehearsed: six new tests fail before and pass after, 142 of 142 browser tests, C245, unit tests) was run by Vibe (`03e1c2e`) and checked (142 of 142 browser tests, C245, unit tests). **Owner's decision (2026-12-27):** the strip stays pinned at the top on a phone (the approved design let it scroll away). Job `docs/tracker-move/vibe-jobs/B2-10-strip.md` (plan jobs 10 and 11; rehearsed: nine new tests fail before and pass after, 151 of 151 browser tests, C245, unit tests) was run by Vibe (`afb2849`) and checked (rebuilt byte for byte; 151 of 151 browser tests, C245, unit tests). Job `docs/tracker-move/vibe-jobs/B2-11-strip-checks.md` (plan jobs 12 and 13, and three corrections to B2-10: phone strip 44 px, not 48; percent at 13 px, not 11, with six or more; strip and column head show one figure; rehearsed: the new checks fail before and pass after, 155 of 155 browser tests, C245, unit tests) was run by Vibe (`6c73d7b`) and checked (rebuilt byte for byte; 155 of 155 browser tests, C245, unit tests). GitHub `Checks` passed on the B2-11 head (`e71c3be`, 2026-12-27), every step, the full Command Center checks included. **Checkpoint (band and strip), owner's decision (2026-12-27):** names that do not fit: on a computer the full names wrap onto further rows; on a phone, names that would read the same show the number 1 to 8, also in the column head. Job `docs/tracker-move/vibe-jobs/B2-12-strip-names.md` (rehearsed: four new tests and three C245 clauses fail before and pass after, 160 of 160 browser tests, C245, unit tests) was run by Vibe (`d95933d`) and checked (rebuilt byte for byte; 160 of 160 browser tests, C245, unit tests). Job `docs/tracker-move/vibe-jobs/B2-13-chapters.md` (plan job 14, numbered chapters; rehearsed: six new tests fail before and pass after, 166 of 166 browser tests, C245, unit tests) was run by Vibe (`8982c64`) and checked (rebuilt byte for byte; 166 of 166 browser tests, C245, unit tests; GitHub `Checks` passed on `c104222`). Job `docs/tracker-move/vibe-jobs/B2-14-rows.md` (plan jobs 15 and 16, the rows; rehearsed: six new tests fail before and pass after, 172 of 172 browser tests, C245, unit tests) was run by Vibe (`ce0f9b5`) and checked (rebuilt byte for byte; 172 of 172 browser tests, C245, unit tests; GitHub `Checks` passed on `1476ac5`). Job `docs/tracker-move/vibe-jobs/B2-15-toolbar.md` (plan job 17, the toolbar, with a fix for the page jumping on a phone when another character is chosen far down a list; rehearsed: eight new tests fail before and pass after, 180 of 180 browser tests, C245, unit tests) was run by Vibe (`82522f8`) on the third attempt (the first stopped on a wrong test count in the job, the second on a network error) and checked (rebuilt byte for byte; 180 of 180 browser tests, C245, unit tests; GitHub `Checks` passed on `f1bc370`). Job `docs/tracker-move/vibe-jobs/B2-16-overview.md` (plan job 18, the Overview rows; rehearsed: six new tests fail before and pass after, 186 of 186 browser tests, C245, unit tests) was run by Vibe (`6ff92ab`) and checked (rebuilt byte for byte; 186 of 186 browser tests, C245, unit tests; GitHub `Checks` passed on `a1cc56f`). Job `docs/tracker-move/vibe-jobs/B2-17-levels.md` (plan job 19, the level rows; rehearsed: five new tests fail before and pass after, 191 of 191 browser tests, C245, unit tests) was run by Vibe (`943bf2d`) and checked (rebuilt byte for byte; 191 of 191 browser tests, C245, unit tests). Job `docs/tracker-move/vibe-jobs/B2-18-search.md` (plan job 20, the search page; rehearsed: five new tests fail before and pass after, 196 of 196 browser tests, C245, unit tests) was run by Vibe (`7f7d7ed`) and checked (rebuilt byte for byte; 196 of 196 browser tests, C245, unit tests; GitHub `Checks` passed on `cb2b843`). Job `docs/tracker-move/vibe-jobs/B2-19-opened.md` (plan job 21, the opened row; rehearsed: five new tests fail before and pass after, 201 of 201 browser tests, C245, unit tests) was run by Vibe (`ba64710`) and checked (rebuilt byte for byte; 201 of 201 browser tests, C245, unit tests; GitHub `Checks` passed on `da82082`). Job `docs/tracker-move/vibe-jobs/B2-20-inplace.md` (plan job 22, live updating; rehearsed: five new tests fail before and pass after, 206 of 206 browser tests, C245, unit tests) was run by Vibe (`7d3d62c`) and checked (rebuilt byte for byte; 206 of 206 browser tests, C245, unit tests). GitHub `Checks` on `0a26696` failed: 251 of 252 Command Center checks passed, and C108 (Submersibles log) failed because of the date, not this work (it expects no year on a heading three days old, which is wrong on 1 to 3 January; it fails the same way on `main`); the owner has not yet decided what to do about it. Owner review: the owner chose to fix the cut-off phone titles and to match the approved pictures more closely (patch under the name, character name on phone chapter heads, a column head in each chapter). Job `docs/tracker-move/vibe-jobs/B2-21-names.md` (rehearsed: four new tests fail before and pass after, 210 of 210 browser tests, C245, unit tests) was run by Vibe (`7ef19bb`) and checked (rebuilt byte for byte; 210 of 210 browser tests, C245). Unit tests on the session machine: one timing check of the Lists model went over its 20 s limit (the same on untouched `main` there); GitHub's unit-test step passed on `5fc0728`. The owner asked for C108 to be fixed in this pull request. Job `docs/tracker-move/vibe-jobs/B2-22-year.md` (rehearsed: C108 fails on 1 January before and passes after) was run by Vibe (`d55462d`) and checked (same bytes; C108 passes). Job `docs/tracker-move/vibe-jobs/B2-23-heads.md` (a column head in each chapter; also fixes the chapter name that B2-21 left cut off on a phone; rehearsed: five new tests fail before and pass after, 215 of 215 browser tests, C245) was run by Vibe (`6450443`) and checked (rebuilt byte for byte; 215 of 215 browser tests, C245, unit tests; GitHub `Checks` passed on `a9af170`). The four Tracker screens failed the design checks; the owner chose to tighten the top of the phone screen. Job `docs/tracker-move/vibe-jobs/B2-24-lookb.md` (plan job 23; rehearsed: 2 of 6 checks pass before the screens change, 6 of 6 after, 215 of 215 browser tests, C245, unit tests) was run by Vibe (`55dfa4e`) and checked (rebuilt byte for byte; C197 to C202 and C245, 215 of 215 browser tests, unit tests; GitHub `Checks` passed on `ebb4be5`). Job `docs/tracker-move/vibe-jobs/B2-25-rows.md` (plan job 24, check C246 on the rows, with tap-size fixes; rehearsed: fails before the fixes and passes after; C197 to C202, C245, 215 of 215 browser tests, unit tests) was run by Vibe (`6692155`) and checked (rebuilt byte for byte; C197 to C202, C245 and C246, 215 of 215 browser tests, unit tests). Job `docs/tracker-move/vibe-jobs/B2-26-agree.md` (plan job 25, the figures agree; rehearsed: C246 passes and catches four spoiled copies) was run by Vibe (`6751e3f`) and checked (same bytes; C246 passes). Job `docs/tracker-move/vibe-jobs/B2-27-windows.md` (plan job 26, the empty page and the first-run window; rehearsed: two new tests fail before and pass after, 217 of 217 browser tests, C240, C245, C246, unit tests) was run by Vibe (`d2cd7b0`) and checked (rebuilt byte for byte; nine design and header checks, 217 of 217 browser tests, unit tests; GitHub `Checks` passed on `6897c65`). Job `docs/tracker-move/vibe-jobs/B2-28-settings.md` (plan job 27, the Tracker settings window; rehearsed: two new tests fail before and pass after, 219 of 219 browser tests, every Command Center check, unit tests) was run by Vibe (`b421b07`) and checked (rebuilt byte for byte; nine design and header checks, 219 of 219 browser tests, unit tests). Job `docs/tracker-move/vibe-jobs/B2-29-dialogs.md` (plan job 28, the other windows; also keeps the unreadable-data window open on a second Escape, which `main` does not; rehearsed: four new tests fail before and pass after, 223 of 223 browser tests, every Command Center check, unit tests) was run by Vibe (`37938a6`) and checked (rebuilt byte for byte; nine design and header checks, 223 of 223 browser tests, unit tests; GitHub `Checks` passed on `1efd909`). Job `docs/tracker-move/vibe-jobs/B2-30-windows.md` (plan job 29, the windows and the empty page in C246; rehearsed: passes and catches seven spoiled copies) is waiting for Vibe. After it: plan job 30 (final builds, suites, full check, private-data search), then the owner decides whether to ship.
- **The Atelier moved into look B, with usability fixes A1 to A7** (shipped 2026-12-10, owner's `ship`; pull request 19,
  squash merge `883243c` at head `e51c2a3`, every check green there; the website published from `883243c`, and the live
  `/atelier/` page is byte for byte the merged build). Built from 2026-12-06 to the approved mock-ups and the owner's
  rulings (spec `docs/atelier-move-spec.md`), with one designed write model for two pages of one save
  (`docs/atelier-save-model-spec.md`). Eight rounds of independent review: Codex for rounds 1 to 7, Mistral Vibe for
  round 8 by owner decision; every accepted finding fixed; rulings in `docs/atelier-review-adjudication.md`. Known
  limits, recorded in the save spec: after a rare two-device clash, answering "whose stats are these?" on another
  device, or after a reload in a private window, copies the whole kept set. Full `npm run check` 251 of 251 at `9971f90`
  (C26b not run: push service unreachable from the session); unit and browser tests pass; build stable; save.js
  unchanged. Next: open.
- **Lists rebuilt in look B, matched to the approved mock-ups** (shipped 2026-12-06, owner's `ship`; pull request 17,
  squash merge `6281cb1` at head `fd2cf2f`, every check green there; the website published from `6281cb1`). Built from
  2026-12-02. Three linked views opening on To get, every section open, the "More for this item" fold on every row,
  the recipe picker, the device-only Alarm, the zone grid, reduction planned as gathering with the trade one tap away,
  and the owner's rulings of 2026-12-01 (name with a gear for List settings; crafter in words plus a small icon; minus
  and plus on desktop rows only; the band counts rows, unit totals in the tabs; no summed "to earn"). Parity with
  Teamcraft: no open difference on our side (`tracker/tests/lists-parity.test.js`). Full `npm run check` 241 of 241 at
  `23e84df` (C26b not run: push service unreachable from the session); unit and browser tests pass; build stable;
  save.js unchanged. Comparison against the mock-ups: `docs/lists-rebuild/built/notes.md` (intended differences I1 to
  I23 with their ruling or rule; Y1 to Y4 and the faults Z1 to Z3 found since are resolved, checks C232 to C234).
  - **Where it stands (2026-12-02).** The owner's order: fix the four differences (done), then an independent review
    by Codex, then `ship`. The GitHub `Checks` result at `23e84df` was not yet read when the repositories moved to a
    new GitHub address (the session that built this could no longer use GitHub's interface; a new session started on
    the new address carries on). The review assignment for Codex is written and pushed in the private coordination
    repository (branch `assignments/ASG-20261202-lists-rebuild-review-codex-001`), pinned to `23e84df`; the commit
    after it adds only this note, so the review of `23e84df` covers the code.
  - **Checks at `115d393` was red (read 2026-12-02, new session).** One failure, C232, only on GitHub's runner: the
    live comparison of the recipe-picker row with the mock-up's own row (built 294 against mock-up 313 px; here 266
    against 266). First fix (`a8c3248`): wait for the fonts and record which faces drew both rows; the runner then
    showed the page's own faces loaded in both pages and the same 294 against 313, so loading was not the cause.
    Chromium reports every piece of text in the row drawn in the page's own faces here (no system fallback); same
    browser and faces, so the runner most likely rounds glyph widths differently (inferred, not reproducible here)
    and both notes wrap more there. Second fix: the live comparison keeps its upper bound (the built row never more
    than 8 px taller than the mock-up's: the fault was the link on a line of its own, which makes the row taller) and
    the faces-loaded requirement, and drops its lower bound (the built row no more than 8 to 16 px shorter), which
    the runner's wider text breaks because the two notes differ in words. This loosens a check added in this pull
    request; the structural assertions for that fault (the link ends the note's line, no separate quiet line) are
    unchanged and pass on the runner, each seen failing on a broken copy; the live upper bound itself was not seen
    failing on a broken copy. No page code changed. C232 passes here; the assignment is re-pinned to the new head.
  - **Checks green at `c4bab61`** (2026-12-03, 241 of 241, C26b not run); the Codex assignment was re-pinned there.
    Process note: the re-pin rewrote a package already pushed, which `standards/assignment-completion.md` in
    Continuity says cannot back a COMPLETE (the package must stay as first introduced); the result came back PARTIAL
    anyway, and later rounds use a new assignment ID instead of a re-pin.
  - **Codex review, round 1 (`ASG-20261202-lists-rebuild-review-codex-001`, returned 2026-12-03): FAIL, PARTIAL.**
    Results at `502c216` in the private coordination repository. Codex is of another family (OpenAI); it says its
    coverage was partial (questions 1, 2, 3, 5, 6 and 7 not completed: figures, layout sweep, picture-by-picture
    comparison, Teamcraft ledger, every action by keyboard and touch). Rulings:
    - **F1 MAJOR, accepted, fixed (`7ab5b24`).** The Alarm watched only the list on screen, against the owner's Q4 B
      ("while Lists is open") and the switch's own words; C216 had asserted the narrower behaviour (a builder's
      choice, never an owner ruling or a recorded intended difference). Now every alarmed item still wanted as a
      gathering line in any list is watched on every screen of Lists (each list's chosen spot); C216 asserts it on
      Your lists, with another list open, once across screens and never when off, each seen failing on a broken copy
      (a test-only switch, `state.watchOff`, keeps the watch set empty for the wait; the first broken copy, which
      emptied the set every 10 s, was timing-dependent and is replaced).
    - **F2 MINOR, accepted, fixed (`7ab5b24`).** C232's live picker comparison had lost its lower bound; it now also
      requires the built row at least 0.8 of the mock-up's and every recipe option, the note and the link inside an
      unclipped row; a squashed copy is seen failing.
    - **F3 MINOR, accepted, fixed.** Reproduced here with a tall fallback face (WenQuanYi Zen Hei): the phone's To
      craft row for Heartfelt Gift was cut by 1 px (65 against 64, Codex's figures). Cause: the facts line's job icon
      sat 1 px above its line, so the last line lay on the row's clipped bottom edge, where a tall face's text spills
      past its 14 px line. The diagnosis also found the "materials ready" link's underline on that row cut off with
      the real faces. Two phone rules: the icon aligned to its line, 2 px of room under facts that hold that link.
      That row is now 65 px with the real faces (C230 allows up to 65). C230 to C234 pass; C231 also passes with 30
      forced system-face combinations. Left: with IPAPGothic (baseline 12 px down) about 1 px of that underline is
      still cut on some rows, as before the change.
    - **Not a finding of this change:** `lists-model.test.js` (unchanged here) has a 20-second time limit that Codex's
      slower machine missed (20.0 and 22.8 s), which stops `npm run test:unit` before its later suites there.
  - **Checks green at `6d97e4e`** (2026-12-03); round 2 was dispatched there as a new assignment.
  - **Codex review, round 2 (`ASG-20261203-lists-rebuild-review-codex-002`, returned 2026-12-04): FAIL, PARTIAL.**
    Results at `7b9f204` in the private coordination repository. Confirmed: F1 fixed for Your lists and another
    list (alarm transitions sampled), F2's lower bound and squash control, F3's 1 px case. Coverage still partial on
    every item (sampled, not exhaustive). Rulings, all accepted:
    - **R2-1 MAJOR, fixed:** a double click on "Have all" added the shortfall twice (10 needed, 20 saved). The click
      now aims at what you had plus the shortfall; the queued write sets the stock to the larger of that and the
      current stock, so a second click changes nothing.
    - **R2-2 MAJOR, fixed:** a double click on a search result added the item twice and left the search filled; it
      now goes through the same guard as Add and clears the search after the write.
    - **R2-3 MAJOR, fixed on the owner's decision (2026-12-04: "fix it now"):** the planner could send a player to a
      merchant locked behind a quest (Sun Lemon: the Sahagin vendor, quest "Clutch and Kin"); Teamcraft complaint
      #2479, open since the spec. The game's GilShop sheet names each shop's unlock quest: the data now marks 343
      locked merchant offers (15 quests); a locked merchant ranks after every other way, the cheapest open seller is
      planned, and the row says "needs the quest …". Rank-only locks are not in the data. Aldgoat Horn, sold for gil
      only by a locked merchant, is now planned as a trade (ledger entry added, Teamcraft buys it).
    - **R2-8, R2-9, R2-10 MAJOR, fixed:** from 701 to 1100 px the header's add form overlapped the navigation (15 px
      of sideways scroll), a long list name was squeezed to one word a line with the big figure covered, and row facts
      ran under the stepper. In that width range only: the add form on its own row, the band stacked as on a phone
      (name up to 3 lines, figure clear, blocks underneath), facts kept in the name column. New check C235 at 701, 768,
      900, 1024 and 1100, light and dark.
    - **R2-13 MAJOR, fixed:** a Wanted row's "of N" showed the character-wide need (two lists wanting 5 and 2 both
      read "of 7"); it now shows the list's own share, the figure its To get row shows.
    - **R2-4 MINOR, fixed:** two nodes of one item opening in the same tick gave two tones; now one.
    - **R2-12 MINOR, fixed:** each stock box is named with its item (and quality), not only "I have".
    - **R2-5, R2-6, R2-7, R2-11 MINOR, fixed:** C232 and C223 check real visibility of each recipe option; C152
      asserts the remaining 5 again; C160 pairs each state block's role with its word; C172 rejects the other list's
      crafted bar at any progress. C231's broken copy no longer needs the Loma face (it failed on the reviewer's
      machine, which lacks it).
    - New check C236 (double clicks, the Wanted figure, stock-box names, one tone a tick, the locked merchant), each
      part seen failing on a broken copy. `save.js` and `store.js` remain identical to the base.
    - C213 adjusted (a consequence of R2-3): the re-planned seed now crafts Steel and Cobalt Ingot, which have two
      recipes; their opened phone rows show the recipe picker as drawn (craft-pick mock-up) with Made from behind
      "More for this item", which C213 had not foreseen. It now requires exactly that for a picker row and the old
      rule for every other row.
    - Process note: round 2's prompt pointed "round 1's results" at round 2's own directory (an identifier replaced
      everywhere); Codex found round 1's results on their own branch. Round 3's prompt names both earlier branches.
  - **Checks green at `430a8e9`** (2026-12-04); round 3 was dispatched there.
  - **Codex review, round 3 (`ASG-20261204-lists-rebuild-review-codex-003`, returned 2026-12-05): FAIL, PARTIAL.**
    Results at `391b410` in the private coordination repository. Confirmed: R2-1, 2, 3, 4, 13 and the check repairs;
    data safety complete against its case list; behaviour, checks, layout, mock-ups and parity still sampled. Rulings,
    all accepted:
    - **R3-2 MAJOR, fixed on the owner's decision (2026-12-05: "fix it before shipping"):** with Lists open in two
      tabs, a plus pressed in each could save 4 from 3 and an Undo in one tab could reverse the other tab's change;
      the same was true of today's live app (the write path is unchanged since the base). Every edit except a typed
      count now writes on condition that the values it changes are still as this tab saw them (the save's existing
      conditional write, LI5); plus, minus and Have all are worked out again on the newest copy when refused (three
      tries); any other stale edit is refused with the existing note and makes no Undo. A first design that rebased
      every edit on the newest copy let a stale tab remove an item another tab had changed (checks C149 and C175
      caught it) and was replaced before any commit. New check C237. `save.js` and `store.js` unchanged.
    - **R3-1 MAJOR, fixed:** from 701 to 1100 px a closed row with long facts grew to 556 px (an older, more specific
      rule beat the facts clamp); facts now take at most 2 lines and the name one; tallest closed row 55 to 56 px at
      701, 768, 900, 1024 and 1100 (C235 extended with long-fact rows).
    - **R3-3, R3-4, R3-5, R3-6 MINOR, fixed:** C231 detects an installed Loma by measuring (the browser's font check
      says yes for any name); recipe buttons are named with their item; Create, Add a step and three other create
      actions (from the crafting log, from a project, the restored card) are guarded against a double click; C194
      requires the trade's item and amount again.
  - **Owner decision (2026-12-05):** one more, focused Codex round on these fixes, then the Ship Request (the
    original request's three review rounds were used).
  - **Checks green at `0ee94e8`** (2026-12-05); round 4 was dispatched there.
  - **Codex review, round 4, focused (`ASG-20261205-lists-rebuild-review-codex-004`, returned 2026-12-05): FAIL,
    PARTIAL.** Results at `42369ff` in the private coordination repository. Confirmed: both tabs' plus and minus
    saved (5 and 1 from 3, ten races 5), a stale Undo refused, stale duplicates refused with the note and no Undo,
    stale removal of a changed item refused; tablet-width rows complete (every closed row within 64 px, no overlap,
    1440 and 360 unchanged in measured geometry); four of five create guards; recipe names. Rulings, all accepted:
    - **R4-2 MAJOR, fixed:** when the two-tab retry could not read the newest copy (an injected read failure), the
      plus was dropped with no note and the page kept the old figure, and edits queued behind it were lost too. That
      path now takes the existing refused-save recovery: the note "Not saved on this device", the saved copy shown,
      or, if the save cannot be read at all, the request to reload.
    - **R4-1 MINOR, fixed:** Create from the crafting log checked its double-click guard after queueing; now before.
    - **R4-3 MINOR, fixed:** C194 reads the Buy line of Coke's row alone and requires the chosen trade ("1 Ixali
      Oaknot for 2"); the reviewer's counterexample fails it.
    - Recorded, not asserted by the reviewer: in an unheld race a done toggle flipped back and a list removal went
      through after another tab changed its item; the event order was not established (the held-stale versions of
      both are refused).
  - **Checks green at `398a0f7`** (2026-12-05, 244 of 244, C26b not run). Ship Request sent; the owner chose one more
    focused Codex round instead (2026-12-06).
  - **Codex review, round 5, focused (`ASG-20261206-lists-rebuild-review-codex-005`, returned 2026-12-06): PASS,
    COMPLETE, no findings.** Results at `5af6216` in the private coordination repository. Scope: the three round-4
    fixes only. Codex reran round 4's reproductions and a nine-case matrix of injected read failures (plus, minus,
    Have all; once, always, with a queued edit): the player is told, the saved value is kept and shown, no Undo, no
    loss, doubling or reversal, and a later edit works once reads resume; the crafting-log Create makes one list on a
    mouse double click and a double Enter, and is released after a refused write; C194 fails three broken copies.
    The completion verifier (from Continuity's `main`) raised nothing for this assignment. The review covered only
    the round-4 fixes; earlier rounds' sampled areas stay as recorded above.
  - **Shipped.** Checks at `a839f98` failed once on C236 and C237 (a row detached by a redraw before the check scrolled
    to it; a check-timing fault, not a Lists fault); both now re-find the row after the page settles (`fd2cf2f`,
    passed five times in a row locally and once under load). Every check green at `fd2cf2f`; merged; published.
    Known limits shipped: merchants locked only by reputation rank are not in the data; two unasserted two-tab race
    outcomes (round 4); the lists-model unit test's 20-second limit is close on a busy machine.

- **One look, step 4: look B written into the house rules** (shipped 2026-11-30, owner's `ship`; pull request 14,
  squash merge `153e0db`). `docs/design-rules.md` carries look B, Atelier-led: C6 restated with its limits (book
  chapters, never a dark capital bar; the owner confirmed on 2026-11-28 that the round-three dark bars were withdrawn
  with look B), C7 one ledger per section with leaders, C8 the answer band and its blocks, T7 figures at reading size (a
  small display-face tag such as "HQ" allowed, as drawn on the approved Profit page), K9 Submersibles' state colours in
  every module, and the phone exception P3a (with the answer band's blocks: first row at most 273 px under the header,
  3 rows in view). Browser checks C197 to C202 measure the approved look-B pages (`docs/bourse/mock/`) at 1440 and 360 in
  two themes, and each fails a deliberately broken copy; a unit test in `tracker/tests/one-look.test.js` ties each rule
  to its check and the shared stylesheet to the limits. No module screen changed. Checks green at `c30deb4` before the
  merge (full check run included); the website published from `153e0db`. **Not tested:** Firefox, Safari, a real phone; not reviewed by a separate agent.

- **The Bourse plan (blueprint phase 4; shipped 2026-11-28, owner's `ship`; pull request 10, squash merge `b4a8490`).**
  Documents, static mock-ups and saved price-site replies with their test (`tracker/tests/bourse-replies.test.js`,
  12 of 12, in `test:unit`); no module code. Sixteen owner rounds (`docs/bourse-questions.md`), research
  (`docs/bourse-research.md`), look B for the Bourse (`docs/bourse-look-spec.md`, `docs/bourse/`, 44 pictures), and the
  build spec (`docs/bourse-spec.md`, 31 work items). Its save-and-sync part is **`docs/bourse-sync-design.md` version
  6**, written by ChatGPT at the owner's request: a history of edits with deletion records merged across devices, a
  capped change log (tracked data never trimmed), stock as own part plus receipts, conditional OneDrive writes, a guard
  copy against older app versions, and a one-time read of the old cloud file guarded by a free Cloudflare D1 record
  (owner setup steps in the design). Reviewed by five outside rounds on the earlier plan, twelve in-house checks and an
  outside review of the design (ChatGPT FAIL then fixed, Mistral PASS; rulings `docs/bourse-review-adjudication.md` to
  `-7.md`); the final version was fix-checked, not reviewed again. Checks green at `4d40d64` before the merge.
  **Not tested:** live D1, OneDrive's create and replace behaviour, drive-id formats, real sizes and phone speed (all
  gated before the version-rising release). **Scope:** the design rebuilds every module's save and sync, a larger build
  than the Bourse itself.
- **One look, step 2: the shared foundation** (shipped 2026-11-24, merged into `main` as `3f6c3fe`; this entry still read "waiting" until the Bourse plan noticed; pull request 8; spec `docs/one-look-foundation-spec.md`; mock-ups of
  step 1 in `docs/one-look/`). One header on all six pages (Home, Settings, Tracker, Atelier, Submersibles, Lists), built
  from one helper, with a tool slot that keeps the Tracker's search and clock and the Atelier's language menu; the
  module's own settings read "Tracker settings" and "Atelier settings", and the Tracker's own "Menu" reads "Index". One
  shared stylesheet (`tracker/src/app/one-look.css`, every class `ol-`) in the three builds, with the book-style section
  title, the Solve block, fields, buttons, the state block, the index line and the answer band for new modules. The
  Atelier now follows the app-wide theme choice (it read only its own stored choice; its own record is kept and used
  when no app-wide choice exists), and Electrope Skyline is defined once, in the Atelier's list of 21 themes. The drift
  check C196 and a unit test fail when a page's header, title, Solve block or fields differ or a module redefines a
  shared token; the design rules carry the owner's choices (M1, M6, C6, T1, T5, A1). The bodies of existing screens
  are unchanged and move later, one pull request each. Measured: full check 203 of 203 at `324f84c` (C26b not run);
  unit and browser tests and the hosted checks pass at `e14c747`. **Not tested:** Firefox, Safari, a real phone.
- **Lists, the crafting planner (blueprint phase 3; shipped 2026-11-24, owner's `ship`; pull request 7, merge `df139ee`).** The crafting planner that was taken back on
  2026-11-23 is rebuilt under the house style `docs/design-rules.md` (look spec `docs/lists-look-spec.md`; mock-ups
  `docs/lists-redesign/after/`; the screens as built, 1,440 px light and 360 px dark, are in
  `docs/lists-redesign/build/` and copied into the check's evidence as `lists-*.png`). Every crafter of an item is
  shown with its job icon, and gathering spots carry the game's node names and map coordinates. A red team and a
  pre-mortem (`docs/lists-redteam.md`) were fixed in steps R1 to R6: currencies to earn (tomestones, scrips and
  gemstones kept apart from the shopping totals), high quality (a per-material choice and one for every material),
  master books (the book name, stars and a "book not ticked" warning on a craft row), crystals in their own section,
  gathering grouped by zone with the spot chosen along the route, vendors grouped by city, "Copy name", submarine and
  airship parts as project lists with one step per phase, and patch safety (a written refresh checklist, a unit test
  that the game-data pins of Tracker, Atelier and Lists match, and the data version on the list head). An outside
  look and code review (ChatGPT and Mistral, sixth round, rulings in `docs/lists-code-review-adjudication.md`) was
  fixed in F1: prices by quality, phone rows with the node kind and area, spearfishing node names, sub-heads with room
  and unclipped focus rings (the hosted failure at `ec24562`), and the smaller wording and look items listed there,
  each pinned by a check seen failing without its fix (new checks C190 to C195). After the owner found the computer
  screens one colour per section (2026-11-24), look v2 (`docs/lists-look-v2.md`) put the section and job heads on the
  theme's dark bar with one small colour block, and gave each row its own state (can be done now, some in hand with a
  progress line, waiting, done); C160 now accepts every tone of the six roles, and the new check LV2 pins the row
  states. The owner chose to ship this look now and restyle Lists with the whole app afterwards (see Next). The first publish
  of the merge was refused by the Pages service ("Deployment failed, try again later"); one fresh run of the publish
  workflow on `main` succeeded the same morning. Measured
  at `f80b87e`: unit tests all passing, browser tests all passing, full check 202 of 202 (the real push delivery,
  C26b, cannot run from a session and was not run).
  **Not tested:** Firefox, Safari, a real phone, a real two-device sync, the live price service (Universalis).
  **Known limits:** vendors that need reputation still say "buy"; the master-book warning reads the Tracker's ticks and
  not its "does not apply" mark; a project list's stamp ("Submarine part") is matched by the list's name; the phases
  of a project are numbered because the game gives them no names; sync questions shown in the Tracker name Lists items
  by number, because the Tracker does not load the Lists data (to be fixed after shipping); the window length of a
  timed node keeps Teamcraft's minutes (labelled "Teamcraft" on the row); offers that differ only in a later currency
  share one saved choice; job icons are single-colour game shapes.
- **Submersibles: the pull request of 17 to 21 November** (shipped 2026-11-21, owner's `ship` after five outside review rounds; specs in `docs/submersibles-*.md`). Its parts:
  - **Submersibles step S6: gil advice from the player's own log** (built 2026-11-17). Earnings ranks routes by gil per
    hour once a route has 10 logged voyages; the Board then advises routes from the log, using the prices cached on the
    device; part advice in gil only for swaps that lower none of surveillance, retrieval and favor. "Send on this route"
    keeps the typed loot and discoveries and sends exactly the route it shows. Browser checks C78 to C81 and C83.
  - **Submersibles step S4: the sea map** (built 2026-11-17). The Map tab draws each of the seven seas from the sector
    positions in the data, and a route planner opens the send window with the planned route. The map saves nothing.
    Browser checks C82 and C84.
  - **Submersibles: Customizable Recommendations** (built 2026-11-17). A panel in Setup: a ranking of four priorities
    (default: Unlocking Routes, Leveling Submersible Rank, Gil Farming, Loot Farming), a fuel-efficiency switch with a
    tunable allowance (default 15%) and five loot pickers. The first priority that can be served leads; each lower one
    chooses only among routes within 5% of the best for those above. The settings live in a save section of their own;
    `save.js` is unchanged. How the defaults were chosen: `docs/submersibles-recommendations-tuning.md`. Browser checks
    C85 to C89.
  - **Submersibles: community drop rates** (built 2026-11-18). The data holds the community's voyage results for all 143
    sectors and each sector's surveillance, retrieval and favor thresholds (MIT-licensed source, pinned; see
    `tracker/data/SOURCES.md`). From them the app estimates merchant gil for any route and build. Gil Farming ranks the
    community gil routes a submarine can run by that estimate; a route with 10 logged voyages is ranked by the player's
    own log; a route found by the app leads when it is at least twice as good. At rank 145 Leveling is skipped. Loot
    Farming ranks by expected quantity per hour; part advice is valued by the estimate. Rates are shown on the Map, the
    send window and Earnings. This replaces S6's rules that the own log alone picks the gil route and that part advice
    refuses swaps lowering a stat. Browser checks C90 to C96, C98 and C99.
  - **Submersibles: the new look** (built 2026-11-18, revision 4 on 2026-11-19; `docs/submersibles-look-spec.md`). The
    whole module restyled to match the shell, Tracker and Atelier. Colour goes by role: 27 roles, listed for every
    theme in `docs/submersibles-colour-roles.md` (generated; a test fails when it is out of date). Roles with a meaning
    (rank, gil, loot, route, the statuses, the seven seas, the chart's markers) keep the same hue in every theme;
    page, panel, text and accent come from the theme. The Board is a fleet timeline on one shared time axis; the Log is
    a ledger by day; Earnings is a leaderboard on one scale; every screen that can be empty has an empty state in the
    theme's colours; the Map has a sea chain and a chart where no label meets a mark. A check fails if any colour on a
    pictured screen is outside the roles. Screenshots of every screen in three themes and at phone width:
    `tracker/command-center/evidence/look-*.png`. Browser checks C97, C103 to C112, C114, C115 and the evidence block
    L1.
  - **Submersibles: gaps against the original design** (built 2026-11-18; `docs/submersibles-design-gaps-spec.md`). The
    planner lists what a route can bring and says why a sector cannot be taken; every figure is labelled game data,
    calculated, learned or community estimate; alternatives say how they differ from the plan; part advice appears only
    when Gil Farming leads or a build is stuck; "Send all back" for the whole fleet; which free companies to show; a
    rank-up plan per submarine; earnings by submarine; the return sheet asks which sectors a voyage revealed, offering
    only the ones it could have. By the owner's decision the sea map stays read-only and there is no availability
    window. Discoveries can also be ticked in a list in Setup, where one press marks or clears a whole sea. Browser
    checks C100 to C102.
  - **Submersibles: fixes from two reviews** (built 2026-11-19). The market-price fetch no longer loops when the price
    service fails or leaves an item out: one automatic attempt per 15 minutes per price place and per device (the attempt record is kept in device
    storage next to the price cache, so a reload or a second tab honours it; Refresh ignores it), a plain message on
    failure that says whether the last known market prices or only merchant prices are shown, and a fetch time per item
    (C113, C117). The Setup form writes only what the player changed in it, on top
    of what is saved at that moment, so it no longer undoes a discovery, a slot, a rank or a voyage recorded since it
    was opened, and a free company removed elsewhere stays removed (C116, C120, C121). The Board's one-second tick no
    longer rebuilds advice (C118).
  - **Saves: a free company changed in two places at once is combined** (built 2026-11-19;
    `docs/submersibles-merge-spec.md`, with the owner's decisions). Discoveries recorded for one free company on two
    devices or in two tabs are combined and a sync never removes a sector; when both sides changed the slot count differently the higher is kept, and a count changed on one side only is taken as that side set it; a question is
    asked only when the name, the world or the linked character differ, and it says what differs. No stored field
    changed; a device still on the old version behaves as before. `save.js` and `merge.js` changed, so the Tracker, the
    Command Center and the Atelier were rebuilt. Browser checks C119 and C122.
  - **Submersibles: one rule set for stale writes and moved submarines** (built 2026-11-21;
    `docs/submersibles-integrity-spec-2.md`, with the owner's decisions: refuse a second save of a submarine changed in
    another tab, leave a moved submarine out of the sync's slot question, the proposed wording). The store refuses a
    stale write that would leave a submarine without its company, bring back a submarine or logged voyage removed
    elsewhere, undo a slot another page rearranged, or save a submarine over another tab's change to it, each with a
    plain "Not saved on this device: ..." line. A sync no longer asks about a submarine both devices hold in different
    slots and never removes it by a slot answer. The Setup form writes a submarine where another tab saved it and says
    so; a refused write's recovery cancels an edit scheduled during its re-read. A permanent randomized model test
    (`tracker/tests/subs-model.test.js`, in `npm run test:unit`) states the rules for both models. Unit tests SI-1 to
    SI-8, browser checks C134 to C140. `save.js` and `merge.js` changed; all three apps rebuilt.
    The page saves one write at a time; a follow-up save after a merged one is a stale write against what was sent, so the
    same rules check it, and a reload never replaces a change that is waiting for its save (unit tests in
    `tracker/tests/subs-page.test.js`, browser checks C143 and C144). A write in flight for 15 seconds shows "Still saving…".
  - **Fixes from two cross-family reviews** (built 2026-11-20; ChatGPT: fail, three serious findings; Mistral: pass,
    minor findings; `docs/submersibles-integrity-spec.md`, with the owner's decisions). A free company removed on
    purpose stays removed, also when the page had not heard of the removal (the store refuses the write); only a
    still-empty company that the automatic duplicate clean-up would remove again is saved back. A Setup form opened on
    an empty slot that was filled elsewhere uses the saved submarine and applies what was typed; the store refuses any
    write that would add a second submarine to a slot. A sync that finds three or more submarines in one slot asks one
    question for the slot; a save that already holds duplicates shows a notice on the Board with "Keep this one", and
    logged voyages stay in the history. `save.js` and `merge.js` changed; all three apps rebuilt. Also: a truthful
    price-failure message, the price attempt limit kept on the device, a plain reason when no priority can be served,
    larger phone tap circles on the chart, small text at 4.5:1 in every theme, less scrolling on the phone. Browser
    checks C123 to C127 and C132.
  - **Shared fixes** (built 2026-11-18 and 2026-11-19). Text on the accent colour now reaches 4.5:1 in all 21 themes,
    light and dark (Tracker, Atelier and Command Center rebuilt). The Atelier no longer reloads over a first-visit click
    on Command Center. A failing browser check no longer ends the whole check run, and `CHECK_ONLY=<ids> npm run check`
    runs single checks. The crafting solver's "next craft" button waits for a running solve; its resume test no longer
    depends on the test browser keeping storage across a reload.
- **Submersibles: rank, progress and voyage grade on return, with learning** (2026-11-15). On a submarine's return the
  player can note the voyage grade (C, B, A, S, SS) and type the rank and experience the game shows; the app learns the
  bonus per grade from exactly typed returns, and refuses entries the game cannot show. Browser checks C76 and C77.
- **Submersibles step S5: what came back, the voyage log and earnings** (2026-11-15).
- **Settings and Submersibles: cross-device integrity fix** (2026-11-15). A free company and its submarines are decided
  together; nothing is deleted across devices without the player's explicit choice.
- **Sub-agent tiers** (2026-11-17): Opus orchestrates and reviews, Fable plans (Opus on the pro plan), Sonnet builds, Haiku does routine work; `docs/model-tiers.md` (from the change decided 2027-01-01: Mistral Vibe Code builds and Opus plans).
- **This repository became the working home** (2026-11-17), with free automatic checks. The Atelier was rebuilt with the
  current shared save code (its copy predated the rank feature and dropped the new learning fields when it saved).

## Built, waiting for the owner's `ship`

Nothing waiting.

## Next

0a. **The Bourse: build (blueprint phase 4).** The plan shipped on 2026-11-28 (see Recently shipped; its records
   pull request 13 was merged as `7e54a38` and the website published from it). The build
   follows the owner's order: after item 0's one-look rules pull request and the module moves, starting with B28 (the
   baseline at the real start) and B29 (the old Tracker's "Erase everything" fix, released alone, 30 days before the
   save version rises). The save-and-sync work follows `docs/bourse-sync-design.md` section 4 (T01 to T47); the owner
   creates the D1 database when the build reaches it. Open side question for the owner: a probable fault in today's
   app (with no characters, a sync from Settings or Home may replace unsynced Lists, Atelier and Submersibles changes
   with the cloud's; mechanism confirmed in `settings.js` 294 and `merge.js` 38 to 40, not run), offered as its own fix.
   The earlier history of this item is in this file's history and in `docs/bourse-review-adjudication.md` to `-7.md`.

0. **Usability review (2026-11-30; `docs/usability-review-2026-11-30.md`, pull request 16).** The Atelier against Raphael
   and Lists against Teamcraft, hands-on. The Atelier's solver matches Raphael, but its form loses typed stats (A1, a
   macro for the wrong stats without warning); Lists opens closed, drops the cursor, hides prices and makes a wrong route
   claim. The owner: information wrong, parts not connected, expected Teamcraft-like usability. **Owner's decision:
   fold each module's fixes into its look move**, so the Lists move below is a usability rebuild (the review's last
   section lists what it must answer, including collecting the owner's examples of wrong information first), and the
   Atelier move carries A1 to A7; A1 stays live until then.
   **One look, step 6: move the Atelier into look B, with A1 to A7 (started 2026-12-06, owner's order; branch
   `claude/gracious-hopper-do20t5`).** First a spec (`docs/atelier-move-spec.md`) with the owner's questions, then
   mock-ups for the owner's approval, then the build, independent review and the Ship Request, as the Lists move did.
   Done so far (draft pull request 19): the owner answered the four questions (all A) and approved the mock-ups; A1 to
   A7 are fixed with tests; the Atelier is restyled into look B; the shared header now wraps its navigation from 701 to
   1,100 px on every page (C240); the phone has a bottom bar and a fixed Solve bar; two phone exceptions were ruled by
   the owner and written into the house rules: P3d (Recipe part, 330 px) and P3e (result screens land on the first
   card). T8 and T9 are done: README updated; 49 pictures of the built Atelier beside the mock-ups
   (`docs/atelier-move/built/`), every difference listed in its `notes.md`, the faults fixed over three batches (tests
   AT-G1 to AT-G12i), seven existing features the mock-ups leave out kept for the owner to confirm; C243 checks the
   pictures regenerate; the full check run passes 250 of 250 (C26b not run) and `Checks` is green at `581bee8`; built
   copies stable, no private data, `save.js` unchanged. Independent Codex review, round 1
   (ASG-20261207-atelier-move-review-codex-001, 2026-12-08): FAIL on three major findings, all accepted and fixed in
   `4a2223d` (another tab's save now marks the result out of date; a typed macro option is what the macro uses; an
   out-of-date result on a phone lands on the first card, or marks the Macro tab while a field still has focus); three
   minor ones fixed too; the `Checks` time limit raised from 60 to 90 minutes. Rulings in
   `docs/atelier-review-adjudication.md`. The full check run passes 250 of 250 again. The reviewer called its own
   coverage partial. The owner ruled (2026-12-08): keep all nine items the mock-ups leave out; a focused second Codex
   round first (ASG-20261208-atelier-move-review-codex-002), then the Ship Request. Round 2: FAIL on two major findings
   caused by round-1 fixes (a merely focused field overwrote another page's change; phone focus lost on a checkbox),
   both fixed in `ec9ef4e` (P3e gains one sentence); 250 of 250 checks and `Checks` green there. At the Ship Request the
   owner chose a short third round on those two fixes (ASG-20261208-atelier-move-review-codex-003), then the Ship Request
   again. Round 3: FAIL on two major findings about saving with two pages open (two pages editing different stats lost
   one edit; an older save arriving late replaced a newer edit). Because three rounds had found faults in the same place,
   the fix is one designed write model (`docs/atelier-save-model-spec.md`; written by the reviewer tier, as the architect
   tier needed credits): each page writes only its own edits field by field, one write at a time, and an edit stays
   protected until its write is confirmed. Built in `9baf3ae`: new check C244 (seen failing on the round-3 head), C239
   extended, unit test AT-W2 guarding the write against the shared save's own; `save.js` unchanged, no save field added.
   The full check run passes 251 of 251. One `Checks` run (`318f5f7`) hit its 90-minute limit with no log kept; each
   check block now fails under its own name after 25 minutes, and `Checks` is green at `f1f508b` (slowest block about 5
   minutes). At the Ship Request the owner chose a fourth, short Codex round on the new write model only
   (ASG-20261208-atelier-move-review-codex-004), then the Ship Request again. Round 4: FAIL on one major finding. An edit to
   the stats not yet given to a character, made while another page gave them to a character, brought back a partial
   unassigned set, and the character kept the older value. A minor finding also stood: C244 never pressed Copy. Both are
   fixed in `761a802`; C244 gains the cases, seen failing on the round-4 head. The full check run passes 251 of 251, and
   `Checks` is green there. At the Ship Request (2026-12-09) the owner chose a fifth, short Codex round on this fix only
   (ASG-20261209-atelier-move-review-codex-005, reviewing `b91d601`), then the Ship Request again. Round 5: FAIL on one
   major finding. The round-4 fix could send the edit to the wrong character, when two characters already held the same
   stats. Fixed in `a16a726`: the edit follows a character only if that character clearly received the stats; otherwise
   the stats stay unassigned and the owner is asked again. The full check run passes 251 of 251, and `Checks` is green at `23bbdb9`. At the Ship Request the owner chose a
   sixth, short Codex round on this fix (ASG-20261209-atelier-move-review-codex-006), then the Ship Request again. Round 6:
   FAIL on one major finding. Another case also sent the edit to the wrong character. Three rounds show that the save
   does not record which character received the stats, so the page no longer guesses. It keeps the edit on whole
   unassigned stats and asks the owner again straight away (`48485ec`; spec updated in `d0aa34a`). The full check run
   passes 251 of 251, and `Checks` is green at `e0d1f9e`. At the Ship Request the owner chose a seventh, short Codex round
   on this fix (ASG-20261209-atelier-move-review-codex-007). Round 7 failed on one finding, X1: answering the renewed
   question copied the whole kept profile over the chosen character and lost a value changed elsewhere. Fixed in `2a6f9c0`
   and `9971f90`: the page remembers the copy it kept from, on this device only, and the answer applies only what differs
   from it, so the character keeps its own values. Known limit: an answer given on another device copies the whole profile.
   The full check run passes 251 of 251, and `Checks` is green at `c9f816a`. At the Ship Request the owner chose an eighth,
   short Codex round on this fix (ASG-20261209-atelier-move-review-codex-008). It ended partial with no verdict: the
   reviewer's environment could not download the code. The owner chose to retry (ASG-20261209-atelier-move-review-codex-009);
   that also ended partial for the same reason. Second retry (ASG-20261209-atelier-move-review-codex-010): the changes travel
   as a patch on the assignment branch, checked against a list of file fingerprints. It ended partial too: the code
   was rebuilt and built, but no browser could start. **Owner override (2026-12-10):** this review goes to Mistral Vibe
   instead of Codex, for this review only (ASG-20261210-atelier-move-review-vibe-001). **Round 8 passed** (2026-12-10): X1
   is closed; one minor limit (Y1: a private window, answer after a reload, copies the whole profile) is recorded in the spec,
   and three notes need no change. Check evidence: the committed `tracker/command-center/evidence/checks.json` is older than
   C244 and is not refreshed by local runs (they restore it so screenshots stay out of commits); the evidence for C244 and the
   full suite is GitHub's `Checks` run on the pull request head (review Y2). The owner gave `ship` on 2026-12-10.
   **One look, step 5: move Lists into look B (shipped 2026-12-06, see Recently shipped).** The house rules for look B shipped on
   2026-11-30 (see Recently shipped). Next: Lists in its own pull request, then the Atelier, the Tracker, Home and
   Settings, and Submersibles (one pull request each; each adds its screens to checks C197 to C202), then the Bourse build
   (item 0a). Open for the Submersibles move: whether the Board's timeline lanes become ledgers (asked in its look spec).
   Earlier history of this item follows.
   **One look for the whole app: step 3, settle the one look (owner, 2026-11-25).** The owner sees every module still
   looking like a different app (the bodies never moved after the shared foundation). Decided: pause the Bourse; draw screens both ways for the owner to pick from (done: `docs/one-look/v3/`, four
   candidates); **the owner chose B, Atelier-led** (book chapters, one ledger per section, leaders, figures at reading size,
   Submersibles' state colours, the answer band's blocks shown on the phone); then redraw every screen in
   the chosen look, change the house rules to match (the owner has since chosen the answer band's blocks on the phone,
   which changes the 2026-11-23 phone limit; the round-three dark capital bars were withdrawn with look B, confirmed
   2026-11-28), and move each module in its own pull request.
   **2026-11-25, owner: the Bourse in look B is approved; next is a pull request that writes look B into the house
   rules with its checks, then one pull request per module (Lists, Atelier, Tracker, Home and Settings, Submersibles),
   the Bourse last; an outside review (ChatGPT and Mistral) of the Bourse plan and look comes before any build, prompt
   `docs/bourse-review-prompt.md`, filed 2026-11-25 in the private Continuity repository as
   `ASG-20261125-bourse-plan-review-chatgpt-001` and `ASG-20261125-bourse-plan-review-mistral-001` (candidate: pull
   request 10 at `0df8781`); returned 2026-11-25: ChatGPT FAIL (2 blockers, 14 major), Mistral PASS (minor only); every finding accepted
   (`docs/bourse-review-adjudication.md`); spec and look corrected; owner's sixth round recorded; work items B0 and B1
   (facts only) ran and are committed (B0 report `docs/bourse/b0-report.md`; B1 saved replies and test); the second
   outside review was filed 2026-11-25 as `ASG-20261125-bourse-plan-review-chatgpt-002` and
   `ASG-20261125-bourse-plan-review-mistral-002` (candidate: pull request 10 at `f6610c6`); returned 2026-11-26:
   ChatGPT FAIL again (1 blocker: the optional "also add to I have in Lists" setting can lose a purchase when two
   devices sync; 16 major), Mistral PASS (minor only); every finding accepted except one part of the tax finding,
   rejected on the 139 saved listings (`docs/bourse-review-adjudication-2.md`); look, examples and saved replies
   corrected (`25bd63f`); spec corrected by the planning agent (29 work items, new section 16, same-family and
   unreviewed). Owner, round seven (2026-11-26): build the rule that keeps the Lists count and the purchases together
   (question 14 (a)); run a third outside review round on the corrections (question 15 (a)), filed as
   `ASG-20261126-bourse-plan-review-chatgpt-003` and `ASG-20261126-bourse-plan-review-mistral-003`. The Bourse stays
   paused until the plan passes; the one-look rules pull request can go on meanwhile. Returned 2026-11-26: ChatGPT FAIL
   (3 blockers: an older Tracker's "Erase everything" wipes every module of a version-2 save, confirmed in
   `storage.js`; the credit rule's limits; the cloud overwrite's approval), Mistral PASS on two claims found wrong in
   the code (`docs/bourse-review-adjudication-3.md`). Owner, round eight: keep building the credit rule; the erase fix
   is the Bourse work's first step (B29, 30 days before the version rises); a fourth round with both reviewers. Look
   corrected (`27d2897`); spec corrected (31 work items, section 17, same-family and unreviewed); fourth round filed as
   `ASG-20261126-bourse-plan-review-chatgpt-004` and `ASG-20261126-bourse-plan-review-mistral-004`; returned 2026-11-26:
   ChatGPT FAIL (4 blockers, 9 major), Mistral PASS (`docs/bourse-review-adjudication-4.md`). Owner, round nine: fix
   everything with the scope unchanged; a fifth round with both reviewers. Look corrected (`fb378e4`); spec corrected
   (D64 to D70, section 18, same-family and unreviewed); fifth round filed as
   `ASG-20261126-bourse-plan-review-chatgpt-005` and `ASG-20261126-bourse-plan-review-mistral-005`; returned 2026-11-26:
   ChatGPT FAIL (2 blockers, both in the Lists credit setting; 8 major), Mistral PASS
   (`docs/bourse-review-adjudication-5.md`). Owner, round ten: keep the setting; a sixth round with both reviewers.
   Look corrected (`80ac214`); spec corrected (D71 to D79, section 19, same-family and unreviewed); the sixth round was
   prepared but not filed. Before it: seven in-house red teams (owner's prompt; owner rounds eleven and twelve: keep
   checking, then simplify the move to the new cloud file); serious faults 8, 7, 4, 3, 3, 3, 2. Owner, round thirteen
   (2026-11-27): ChatGPT redesigns the save-and-sync part, filed as `ASG-20261127-bourse-sync-design-chatgpt-001`; delivered 2026-11-27
   (`docs/bourse-sync-design.md`: a history of edits with deletion records); in-house red team: sound in principle,
   6 major at the edges (`docs/bourse-review-adjudication-6.md`). Owner, round fourteen: adopt it, ChatGPT revises
   (`ASG-20261127-bourse-sync-design-chatgpt-002`); low-storage browsers save locally only; the one-time read is
   guarded by a free Cloudflare D1 record on the sign-in helper (the owner creates the database once). Note: the design
   changes every module's save and sync, a larger build than the Bourse itself. Version 2 delivered 2026-11-27; its
   in-house check found 2 major, 7 minor (`docs/bourse/sync-design-redteam-2.md`); revision 3 filed as
   `ASG-20261127-bourse-sync-design-chatgpt-003`; delivered 2026-11-27 (smaller; E-2 to E-8 closed); its check found 2
   major, 8 minor (`docs/bourse/sync-design-redteam-3.md`). Owner, round fifteen: a capped change log plus dropping what
   every device has passed (tracked data never trimmed); the outside review goes to ChatGPT in a fresh chat and Mistral.
   Revision 4 filed as `ASG-20261127-bourse-sync-design-chatgpt-004`; delivered 2026-11-28 (capped change log); its check
   found 2 major, 4 minor (`docs/bourse/sync-design-redteam-4.md`); revision 5 filed as
   `ASG-20261128-bourse-sync-design-chatgpt-005`; delivered 2026-11-28; its check found 2 major, 5 minor
   (`docs/bourse/sync-design-redteam-5.md`). Owner, round sixteen: outside review now (ChatGPT in a fresh chat and
   Mistral, with H-1 to H-7 attached), then one final revision; filed as
   `ASG-20261128-bourse-sync-design-review-chatgpt-001` and `-mistral-001`; returned 2026-11-28: ChatGPT FAIL (approach
   sound; H-1 to H-7 confirmed; 9 new, 5 major), Mistral PASS (2 new, minor) (`docs/bourse-review-adjudication-7.md`).
   Final revision filed as `ASG-20261128-bourse-sync-design-chatgpt-006`; version 6 delivered and fix-checked 2026-11-28
   and merged into the plan (`docs/bourse-spec.md` section 20). **The Bourse plan is complete on paper.** Next, per the
   owner's order: the one-look rules pull request, the module moves, then the Bourse build (erase fix first), which
   now includes rebuilding every module's save and sync. Pull request 10 awaits the owner's `ship` as a documents-only
   change.**
   Earlier history of this item follows.
   **One look for the whole app** (owner, 2026-11-24: "this is ONE app so all the aesthetics of everything need to look
   cohesive"). An audit found four styles and four different page headers across Home, Tracker, Atelier,
   Submersibles, Lists and Settings, and the Atelier ignoring the chosen game theme. Step 1, mock-ups of the six
   screens in one shared style (`docs/one-look-spec.md`, `docs/one-look/`), is done and the owner chose, 2026-11-24:
   section titles in the Atelier's book style (Roman numeral, serif title, italic line) everywhere; every screen's main
   button as the Atelier's "Solve" block; Submersibles changes only its shared parts (header, company heads, fields,
   current tab), its lanes, state blocks and top summary stay. Next: plan the build (shared header, fields and buttons,
   the Atelier following the chosen theme, then one module per pull request, and a check that stops modules drifting),
   then the design-rules change these choices need. The owner sees this as "for now": once every module exists, one
   final pass makes sure the whole app fits together.
1. The owner's own checks, which no automated run covers: a real sync between two devices (one still on the version published before 2026-11-21), two tabs saving at the same moment, a pass on a phone, and a real push notification ("Send a test" in Settings).
2. Done 2026-11-18: the chart's orientation was compared with a game screenshot and matches; the built module was
   compared with the original design (kept outside this repository) and the gaps closed.
3. Not planned, by the owner's decision of 2026-11-19: combining a submarine's own record when it was renamed on one
   device and sent on the other (still asked between devices; the later save wins between tabs).

## Parked by the owner

- A new app icon.

## Known limits

- The "between half and four times the route's usual experience" refusal on return is a guard, not a measured game
  limit; if a real voyage falls outside it, widen it.
- The sea map is drawn by the app, not the game's pictures. Its orientation was checked against one game screenshot
  of the Deep-sea Site (the start, A and B).
- Gil and loot figures are estimates from community records. The records hold only the first item of a survey; the
  second is assumed to be drawn like the first, which is about 45% of a typical gil figure. Above a threshold, extra
  surveillance, retrieval or favor is counted as worth nothing (the community's reading, not confirmed).
- The only licensed list of community routes holds ten routes, six of them the OJ family; other seas rely on routes the
  app finds from the drop rates.
- A sync slot question whose answer keeps the side holding a submarine only one device has can remove a submarine both
  devices held in that same slot, as the question's text says (the earlier two-record policy, pinned by INT-C3).
- Page scheduling (the write timer, a write finishing while the player edits again) is covered by browser checks
  (C141 and C142), not by the model test.
- The default fuel allowance (15%) is the owner's choice; the tuning rule gives no single answer over the whole fleet.
- With the default ranking, a submarine below the top rank in a free company that has found everything is levelled
  before it farms gil, until the player moves Gil Farming up.
- A sync never removes a discovered sector (the owner's choice): a sector unticked on one device comes back if the
  other device changed the same free company before they met; the app says so and it can be unticked again.
- Reviews: several by Claude on Claude-built work (same-family), then five outside rounds: ChatGPT and Mistral on
  2026-11-20 (fail, pass), ChatGPT twice more (fail, fail), Mistral on 2026-11-21 (fail), and Mistral again on
  2026-11-21 (pass at commit `35e9ace`, with two notes; the one that mattered, a deferred reload on a blocked page, was
  fixed after that review and checked by tests only). Every serious finding was repaired and pinned by a test. Results:
  `.ai/assignments/ASG-2026112*-submersibles-pr2-*` in the private Continuity repository.
- A still-empty free company removed on purpose is treated like the automatic duplicate clean-up when another company
  of the same character would beat it in that clean-up (a non-empty one, or an empty one that sorts first): its old
  open Setup form can store it again, and a submarine added to it from a stale page is moved to that other company.
  Telling that apart from a clean-up would need a new stored marker. A company that would itself win the clean-up is
  never stored again, and a submarine added to it from a stale page is refused.
- The market-price attempt limit (one automatic attempt per 15 minutes) is per price place and per device for reloads
  and ordinary use of several tabs; two tabs that try at the same instant can each make one attempt.
- On a 360 px phone the closest sectors of two seas have tap circles of about 30 px.
- The crafting solver's resume test once found the test browser's storage empty after a reload; the cause was not
  found. The app saves on every step and the test now restores from what the page saved.
- Each recommendation control is stored on its own, so different controls changed in two tabs or on two devices are
  both kept. The same control changed in two tabs on one device takes the later change without asking, as every part
  of the save does.
- Not guarded by the new store rules (`docs/submersibles-integrity-spec-2.md` section 4): the Tracker's own save and the
  end of a Settings sync (refusing them would lose ticks), an old cached page (it writes by the old rules), and
  preferences or one logged voyage changed in two tabs (the later save wins). A save from an older build that already
  holds an orphan submarine (its company removed) can still have a plain Tracker save bring that removed company back
  through its unanswered question; nothing is deleted or orphaned and the Board and the next sync's question repair it
  (pinned by unit test SI-8; the randomized model's MT9 holds from a start with no orphan stored).
- No screen changes a saved submarine's slot, and only the duplicate clean-up changes its company, so the moved-submarine
  cases need a save changed outside the screens. After a sync two submarines can share a slot; the Board's "Keep this
  one" settles it and removes one.
- `check.js` check C26b (real push delivery) does not run in automated environments.
