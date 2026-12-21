# Outside review of the Tracker move, part 2a (navigation and the focus fix): prompt for Codex or ChatGPT

Prepared 2026-12-21 at the owner's request (an outside review, as for the Atelier). To be filed through the assignment
bus in the private Continuity repository (one assignment per reviewer); this file is the prompt body. The repository is
public. Review a fixed commit, not the moving branch tip: use the head named below.

## What to review

Repository `JoseTamburini/Eveniunt-Command-Center`, draft pull request 27, branch `claude/tracker-build-2`.
Base: `main` at `7790d5505e95f8aa860a7b6ef819f4324974d3a9`. Head to review: `bb829b565094837888cf3de15d56405bb6cbe156`
(14 files outside `docs/`, about 944 lines added, 119 removed).

Read first: `CLAUDE.md`, `docs/STATE.md`, `docs/tracker-move/build-plan-2.md` (sections 3, 4, 7 and 9 especially). The
approved spec and mock-ups are on branch `claude/tracker-look-b` (draft pull request 23, documents only):
`docs/tracker-move-spec.md` items T3 (navigation) and D9 (the status line), and `docs/one-look/mock/tracker.html`.

What changed, in the Tracker only (`tracker/src/app/ui.js`, `tracker.css`, `tracker.html`, rebuilt copies
`tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`):

1. **The level-field focus fix.** A level field or the find box keeps its cursor and typed text when another window
   saves, a cloud sync finishes or the screen changes size (helper `keepTyping(redraw)` around the automatic redraws).
2. **One breakpoint, 700/701 px, and the side menu as a rail** from 701 px (sticky, index lines with a percent each).
3. **A bottom bar and an Index sheet up to 700 px** (buttons `data-bar` home, index, live, search; `#tr-scrim`,
   `#tr-sheet`). The header Index button, `data-act="drawer"` and `body.drawer` were removed.
4. **The status line** (`#toast`) restyled; its timings are unchanged (2.6 s; 8 s with Undo).
5. **Tick columns never narrower than 36 px** (`colWidth()`).
6. **Tests and a check:** `tracker/tests/tracker-safety-focus`, `-rail`, `-status`, `-columns`, `-safety-view` (extended
   to the rail, bar and sheet), and check C245 in `tracker/command-center/check.js`.

Not in this pull request (part 2b, later): the header band and character strip, chapters, list rows, toolbar, search
page, opened row and windows. The top of the page is still the old header on purpose.

## What to check

- **The save is never touched by looking around.** `tracker/src/core/` must be unchanged (`save.js` is embedded in the
  Tracker, the Command Center and the Atelier). Can opening or closing the rail, the bar, the Index sheet or the search
  box write the save or the device record? (`tracker-safety-view.test.js` claims not; does the test really fail on a
  broken copy?)
- **The focus fix.** Can a redraw still move the cursor, drop typed text, or steal focus, in any of the five redraw
  sites or any other path (storage event from another tab, cloud sync, resize across 700/701)? Number fields and text
  fields behave differently for the caret; check both.
- **Navigation correctness.** Every view reachable from the rail (701 px and wider) and from the bar and sheet (700 px
  and narrower): the 17 live views, every section, search. Sheet state is in memory only: does it survive or misbehave
  across a resize, a view change, Escape, an outside tap, a redraw, browser Back? Keyboard and screen-reader use:
  focus trap or return, `hidden` handling, labels, tap targets of 40 px or more on a phone.
- **Anything removed that something still needs.** Hooks other code or tests rely on (`#toast`, `.toast-btn`,
  `.nav-menu > h3`, `.nav-folder > summary .nm`, `.nav-link .nm`, `#side [data-live-view]`, `data-act="sec"`, `.lr`,
  `.er`, `.tk`, `.lvl`, `.lgroup`, `.gh`, `#find`, `#q`, `window.__tracker`) and the service worker's cache list in
  `tracker/site/sw.js`.
- **Layout.** Sweep widths 320 to 1440 (especially 700, 701, 711, 768) with 1, 2 and 8 characters: horizontal scroll,
  overlap with the bottom bar or the status line, the 36 px column minimum (the plan records one finding: at 701 to 711
  px with 8 characters the name column is about 109 px, not the 120 px the spec says), level fields `.lvl` (26x30 px at
  701 px with 8 characters: known, handled by a later job), safe-area insets, a long character name, a second system font.
- **Tests and the check.** Would each new test and each result of C245 fail without its change? Are any assertions
  vacuous, order-dependent or tied to one machine's fonts (C245 failed once for wrapping with long names and once for a
  copy-altered regular expression; both fixed in the job files)? The test named "hosted site: cloud sync signs in once
  (gate 1E)" is known to be flaky and must not be edited.
- **Built copies.** `npm run build` must leave the working tree unchanged on a second run; the built files must match
  their sources.
- **Repository rules** (`CLAUDE.md`): no personal data, keys or private paths in any committed file; no model names in
  repository files.

## How to run it

```bash
npm ci && npx playwright install --with-deps chromium
npm run build          # twice: the second run must change nothing
npm run test:unit
npm run test:browser   # about 15 minutes
(cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js)   # one check, about a minute
```

Running `npm run check` in full takes about 40 minutes; it and `test:browser` rewrite tracked pictures. Restore them
with `git checkout -- <path>` and do not commit them. A run of `CHECK_ONLY` writes
`tracker/command-center/evidence/checks-only.json`: delete it.

## What to return

A verdict (pass or fail), then findings ranked blocking, serious, ordinary, each with the file and line, what fails, how
you reproduced it, and the fix in one sentence. Say what you ran and what you could not check (browsers other than
Chromium, a real phone, assistive technology). Do not include personal data.
