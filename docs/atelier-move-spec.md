# The Atelier move: look B and the usability fixes A1 to A7 (spec)

Written 2026-12-06 for one pull request on branch `claude/gracious-hopper-do20t5`. Plan only: nothing was built or run.

**Read:** `CLAUDE.md`, `docs/STATE.md`, `docs/design-rules.md`, `docs/usability-review-2026-11-30.md`,
`docs/one-look/v3/README.md`, `docs/one-look/v3/mock/atelier-B.html`, `docs/one-look-spec.md`,
`docs/lists-rebuild-spec.md`, `crafting/atelier/src/atelier.js` (all), `atelier.html`, `atelier.css` (lines 1 to 160; the
rest by its section heads and breakpoints), `crafting/atelier/tests/atelier.test.js` (all), `crafting/atelier/README.md`,
`crafting/atelier/tools/build.js`, `tracker/src/core/save.js` (the Atelier checker, 54 to 75),
`tracker/src/app/one-look.css` (160 to 219 and its class names), `tracker/command-center/build.js` (its Atelier lines),
`check.js` 9100 to 9149 and the ids C230 to C237, the head of `docs/lists-rebuild/tools/make-mock.mjs`.
**Not read:** the bodies of checks C196 to C202, `v3.css`, `bourse-mock.css`, `tracker/tools/one-look-header.js`,
`PLAN.md` beyond its headings, `atelier.css` 160 to 520 line by line, `build-site.js`, `settings.js`, `merge.js`.
**Not verified by me:** the branch and its base commit (no git command was available); which job crafts recipe 34415
(section 9); that C238 is the next free check id beyond the ids found in `check.js` (the last one found is C237).

## 1. Goal and constraints

- **Goal:** the Atelier's screens follow look B (`docs/design-rules.md`: C6, C7, C8, T7, K9, P3a, M6; checks C197 to
  C202), and the seven findings A1 to A7 of the usability review are fixed, each pinned by a test that fails without
  its fix.
- **The solver is not touched.** No change to the Raphael bridge, the workers' solve call, `baseReq`, `fullReq`,
  `solveKey`, `evaluate`, `macroMonteCarlo`, the guide engine or the macro text. The parity tests (tests 2 and 3 of
  `atelier.test.js`) pass unchanged. A4 changes which result is recommended, never a number.
- **No save change.** `tracker/src/core/save.js` is not edited (section 6). An item that finds it needs a save field
  stops and escalates.
- Offline-first, public, GitHub Pages. The single offline file (`dist/eveniunt-atelier.html`) keeps working from
  `file://` with no outside request. The app never reads or automates the game. No invented figure: a figure the app
  does not have reads as unknown (rule S5).
- **Kept by earlier owner rules** (`crafting/atelier/README.md`, "Design rules set by the owner"): the clustered
  recipe list with an empty search; the guide as a panel inside the workbook, never a separate page; the wordmark's
  gauge charging while a solve runs; the Appearance settings.
- **Two build markers stay:** `tracker/command-center/build.js` 36 to 40 cuts the appearance module out of
  `atelier.js` between `  // ── appearance (laid out like ChatGPT` and `  function renderHeader()` and expects 21
  themes. Those two lines and everything between them are not moved, renamed or split.
- Every hook a test or check reads stays, unless the item that changes it changes the test in the same commit:
  `window.__atelier`, `data-act`, `data-stat`, `data-flag`, `data-solver`, `data-custom`, `data-macro`, `data-fix`,
  `data-look`, `#q`, `#activejob`, `#results .item`, `.log-h`, `.mission-h`, `.rank`, `.zone`, `#spec`, `#hq-box`,
  `.hq-nudge`, `.hq-ok`, `#pane-recipe`, `#pane-crafter`, `#pane-rotation`, `#guide`, `.verdict.*`, `.ribbon-flag`,
  `.card`, `.col`, `.loom .tile`, `.chart-svg`, `.orb`, `#dlg`, `#toast`, `#locale`, `#crafter-char`,
  `a[data-cc-back]`, `[data-handover]`, `.mast-tools`.

## 2. Decisions (rejected alternatives after "Not:")

- **D1 Behaviour fixes first (A1 to A6), on today's markup; the look move after, behind the mock-up gate.** The fixes
  are small, need no pictures, and their tests then guard the restyle. Not: look first, as Lists did (A1 would wait on
  the owner's approval of pictures it does not depend on).
- **D2 A typed field is never rebuilt.** The crafter form is built once per job, character, language or recipe; a
  typed value updates the state on `input` and only the derived parts are refreshed in place. Not: full redraw plus
  restoring focus as the only means (Lists' D5; it still loses a click that lands during the rebuild, which is A1's
  second half).
- **D3 One safety net for every other redraw:** a helper `keepFocus(render)` wraps each pane render. If the focused
  element is inside the pane, the same field (found by its `data-*` key or id) gets back its typed text, the focus and
  the caret. Not: trusting that no redraw happens while typing (a save from another tab and a finishing solve both
  redraw).
- **D4 Number fields that feed a solve become text fields with a numeric keypad** (`inputmode="numeric"`). A number
  field cannot report its caret and hides what was typed when it is out of range. Not: keeping `type="number"`.
- **D5 An out-of-range value is said, not clamped, and blocks Solve.** The saved value stays the last valid one. Not:
  clamping with a notice (the solve would still run on a value the player did not type).
- **D6 A settings change marks the result out of date; it does not clear it.** The result is cleared only by a new
  recipe, a new mode, a new character, or the start of the next solve. Not: keeping it during the next solve (two
  results on screen; larger change).
- **D7 Any settings change, recipe change or new solve stops every solver job in flight**, not only the main solve.
  Not: letting the food-and-medicine solves finish in the background (the next solve waits behind them).
- **D8 The expert verdict comes from one pure function** `verdictKind(v, guideEst)` that compares the two rates. Not:
  wording fixes on the three banners (the contradiction is in the rule, not the words).
- **D9 A typed search looks in all jobs; the tick "Active job only" filters only the browsing list.** Picking a recipe
  of another job switches the job and says so. Not: unticking by default (the job-by-job crafting log is an owner
  rule); not: a question before switching (one more step on every pick).
- **D10 The Atelier's own breakpoint moves from 860 px to the shared 700/701 px**, with one intermediate layout for 701
  to 1100 px. Not: keeping 860 (between 701 and 860 the header is the computer's and the body the phone's).
- **D11 State blocks in the answer band take their colour from what happened** (reached: green; short of the target or
  out of date: amber; failed: red; solving: blue; not solved: hatched; neutral: ink), as rule K9 says. `atelier-B.html`
  drew quality blue and CP amber as kinds; that is not carried over. The gauges, the woven rotation and the graph keep
  the Atelier's four kind hues (progress, quality, durability, CP). Not: kind colours on blocks (C200 would fail).
- **D12 The header is not changed.** The language menu and "Atelier settings" stay in the tool slot as built in
  step 2. Not: moving Appearance out of the Atelier's settings (out of scope, section 9).
- **D13 No new public claim.** The README's text is updated to the new behaviour; "matches Raphael" is not added
  anywhere. Not: a parity line on the page.

## 3. The Atelier today

One page, three sections and a guide panel, drawn by four render functions into fixed containers
(`atelier.html` 17 to 30). Every change calls one or more of them; each replaces its whole container.

| Screen or state | Where | Notes |
| --- | --- | --- |
| Header, language menu, "Atelier settings" | `atelier.html` 13 to 16; `renderHeader` 1555 | shared header since step 2 |
| Phone tabs Recipe, Crafter, Macro | `atelier.html` 17 to 21; `setPane` 1254; `atelier.css` 81 to 91 | sticky at the top, up to 860 px |
| I Recipe: mode switch, search, "Active job only", count, list | `renderRecipe` 597; `renderResults` 665; `itemRow` 699 | list in crafting-log order with an empty search (`logList` 635) |
| Stellar missions | `renderResults` 671 to 682; planet menu 608 to 612 | by planet and class, class badges |
| Custom recipe | `customForm` 704 | five number fields, two ticks |
| Recipe card: numbers, requirement, conditions, HQ materials, "Copy item name" | `renderSpec` 713; `hqStatus` 748 | HQ steppers or a typed starting quality |
| II Crafter: character switcher, jobs, four stats, three ticks, cosmic tool, "Copy to all jobs", food, medicine, boosted stats | `renderCrafter` 761 to 779; `combo` 807; `switcherHtml` 198 | config copy and paste as two symbol buttons (765) |
| Solve block: target quality, three solver ticks, Steady Hand charges, warnings, HQ reminder, Solve or Cancel, "Skip to the guide" | `renderCrafter` 781 to 801 | `Ctrl+Enter` solves (1342) |
| Solving and its progress | `solveNow` 466; `updateSolveMeta` 496; `renderRotation` 834 | nodes and seconds every 100 ms |
| III Macro, empty | `emptyState` 848 | intro text and three tags |
| Result: verdict, HQ figure, four gauges, woven rotation, graph, macro options, macro cards | `resultView` 896; `verdictView` 853; `loomView` 942; `chartRow` 975; `macroView` 1000 | |
| Food and medicine check | `escalate` 552; `foodView` 882; `applyLoadout` 582 | up to two more full solves |
| Error result | `renderRotation` 839 to 842 | |
| Saved macros and solve history | `savedDrawer` 1030; `loadRotation` 1041 | history on this device |
| Expert guide | `openGuide` 1055; `renderGuide` 1117; `guideOrbs` 1150; `correctForm` 1175 | keys 1341 to 1356; redraw every second during Material Miracle (1357) |
| Atelier settings (Appearance, Workbook) | `settingsDialog` 1189; appearance 1365 to 1554 | |
| Paste a config, "Whose stats are these?" | `pasteDialog` 1214; `askOwner` 177 | |
| Notices | `toast` 245; `handover` 1605 | toast for 2.6 s; hand-over notice under the header |
| Layout | `atelier.css` 69 to 110 | two columns above 860 px, content up to 1760 px; container queries at 640, 980, 1500 |

**Already look B:** the shared header and wordmark; the 21 themes and the app-wide choice; the five faces; numbered
section heads with a serif title and an italic line (own classes, 1 px rule); recipe rows with dotted leaders;
underlined fields; the Solve block's shape.
**Not yet:** no answer band (C8); section heads are `.pane-head`, not the shared `ol-chap` (C6, M6); Solve is
`.shuttle`, not `ol-seal`; fields, ticks, buttons and the mode and job switches are the Atelier's own (M6); labels in
the serif face (F4); stat figures in the serif face (T7); symbols used as icons (`⧉ ⇩ ✕ ★ ✦ ⌄ ⤓ ↗ ↵`, rule M5);
shadows and a 2 px radius (M2); the toast is not the status line (S1); words in the data face (`.dim.mono`, T2); state
shown by the Atelier's own colours (K9); the 860 px breakpoint; the 1760 px width; no bottom bar on the phone (M1).

## 4. The target in look B

The Atelier's one idea (C1): **a workbook page that answers "what will this craft give me".** Three chapters as today.

**The answer band** (shared `ol-slab`, on every screen; its text by state):

| State | Kicker and name | Huge figure | Blocks |
| --- | --- | --- | --- |
| No recipe | "Atelier" · "Pick a recipe" | the number of recipes listed, "recipes" | hatched "No recipe" |
| Recipe picked, not solved | job, level · the recipe name | the target quality, "quality to reach" | hatched "Not solved"; ink "Durability N"; ink "CP N" |
| Solving | as above | as above | blue "Solving" with seconds |
| Solved | as above, "Solved in N s with these stats" | HQ percent, or the collectable or Cosmic tier, or "Fail" | progress, quality, durability left, CP left, coloured by D11 |
| Out of date (A5) | as solved | the old figure | amber "Out of date" first |
| Error | as picked | "None" | red, the error's words |

**Chapter I Recipe** ("What you will make"; state at the right: the count). Mode switch as the shared segmented
control; search (a purpose field, F1) with its label; "Active job only" and the planet menu on one line; the list as
index lines (`ol-ix`) under the existing sub-group heads, the chosen line marked. The recipe's numbers, HQ materials
(stepper per material, rule F5) and "Copy item name" in a ledger beside the list from 1101 px, under it below.
**Chapter II Crafter stats** ("Who is making it"; state: job and level). Character menu; jobs as the shared job
switch; the four stats as `ol-fld` with figures in the data face; ticks as `ol-chk`; food and medicine; the boosted
stats as one ledger line per stat with a leader. Then target quality and solver options, the warnings as notes (S3),
and the seal (the screen's one main action; Cancel takes its place while solving). "Copy config", "Paste config" and
"Copy to all jobs" become quiet buttons with words (W3, M5).
**Chapter III The work** ("How to make it"; state: the verdict's word as a small block). The verdict as a note with one
primary (A1, S4); the gauges; the macro cards; the woven rotation and graph; macro options folded behind one "Macro
options" control (F1) with their values in the head line (F6); saved macros and history as a ledger with "Load" as the
row's action and "Remove" in More with a confirm (A2, A3). How the cards and the rotation are arranged is Q2.
**The guide** stays a panel between chapters II and III, restyled with shared parts only; the current action is its
answer. **Sheets** (settings, paste, whose stats) use shared fields and buttons; every one closes by its button, a tap
outside and Escape (A7 of the rules). **Notices:** the toast becomes the status line (S1, S2), above the bottom bar
on a phone. **Empty state** of chapter III: the full empty state (E1) with the existing three steps.

**Widths.**

| Width | Layout |
| --- | --- |
| 1101 px and up (drawn at 1440) | content up to the shared `--content`; band across; I and II side by side; III full width, cards beside the rotation |
| 701 to 1100 px | band stacked as on a phone if its name wraps past two lines; I, II and III in one column, each chapter's body in two columns where it has 640 px; jobs on one line; tool slot never over the navigation |
| up to 700 px (drawn at 360) | the band with its blocks (C8); the three chapters as views in a bar fixed to the bottom (M1); search is the first field under chapter I's head; the seal in a fixed bar above the bottom bar on Recipe and Crafter once a recipe is picked (Q3); after a solve the Macro view opens with the first macro card in the first screen; content ends above the bars (P8); no sideways scroll (P1) |

Limits that apply: C6, C7, C8, T7, K9, A1, A2, A6, F1, F3, F4, S1, P1, P3a (first recipe row at most 273 px under the
header on Recipe), P4 and P2 for saved and history rows, M5. **Purpose fields at rest (F1):** search; the custom
recipe's fields; the four stats, food, medicine and target quality (the Crafter chapter is a form by purpose).
**May need the owner:** if the mock-ups measure the phone's first recipe row below 273 px, or eight job buttons do not
fit 336 px (the shared job switch is known to be tight at 360 px, `docs/one-look/v3/README.md`), the measured figure is
put to the owner before T7 starts. The shared stylesheet is changed only if a shared part is at fault, and then the
drift check C196 must pass on all six pages.

## 5. A1 to A7 and the focus rule

**The rule for every module:** a redraw never replaces the field that has focus. Here: D2 and D3.

| # | What the player sees | Code change | Fails without it |
| --- | --- | --- | --- |
| A1 | Click Craftsmanship, type, click Control, type, click CP, type, click Solve once: all three values are in the fields and in the solve. Tab works the same. | Split `renderCrafter` (761) into the form (built on job, character, language, recipe) and `refreshCrafter()` (boosted stats, requirement warning, HQ reminder, messages, the Solve block). The `input` event on `data-stat` writes the state and calls `refreshCrafter`; `change` only saves. `configChanged` (1259) no longer calls `renderCrafter`. The Solve block is its own container, replaced only when solving starts or ends. `keepFocus` around `renderRecipe`, `renderCrafter`, `renderRotation`, `renderGuide`. | AT-A1 in `atelier.test.js`: real `page.click` and `page.keyboard.type` into three stat fields in a row, one `page.click` on Solve; asserts the three state values, the three field values, and that the result's request carries them. Run at 1440 and at 360. Seen failing on the base build first. The helper `setStats` (33) keeps its synthetic form for the other tests. |
| Rule | The same holds in the Custom recipe form (1337), the macro options (1338), the target and starting-quality boxes (1330, 1335), the Steady Hand box, and the guide's "Correct state" form while the one-second redraw runs (1357). A save from another tab or a finishing solve never empties the field being typed in. | `keepFocus`; `data-custom` and `data-macro` take `input` for state and stop rebuilding their own form on `change` (an option that adds fields, such as "Override", rebuilds once and keeps focus). The one-second guide tick updates only the Material Miracle chip. | AT-F1: three Custom fields typed in a row with real keys, then Solve once. AT-F2: with the caret in Control and "48" typed, another page's save arrives (`CC.writeSection` from the test, then the change event): the field still reads "48" and has focus. AT-F3: typing into a stat field while a solve finishes keeps the text. C239 repeats A1 and F2 on the hosted site. |
| A2 | Typing in the search finds recipes of every job, with the job on each row and "found in all jobs" in the count. Picking a recipe of another job switches the Crafter chapter to that job and says "Switched to Blacksmith for this recipe". | `renderResults` (668): the job filter applies only when the search is empty. The `recipe` click (1266): if the recipe's job differs, set `S.job`, rebuild the crafter form, status line. `selectRecipe` (1232) stays as it is for the other callers. | AT-A2: job Carpenter, tick left on, type a Blacksmith recipe's name: its row is listed; click it: `S.job` is Blacksmith, the status line says so, the stats shown are Blacksmith's. |
| A3 | Below the target, the food-and-medicine check runs as Q1 is answered (recommended: by itself only on expert recipes; a button "Try food and medicine" otherwise). Changing anything stops it at once; the next Solve starts without waiting. A normal recipe never reads "reliable". | `showResult` (532) calls `escalate` only as Q1 allows; new action `try-food`. New `stopBackground()` (cancels when `solver.jobs` is not empty) called from `configChanged`, `selectRecipe`, the mode switch, `switchChar` and `solveNow` (475). `foodView` (892): on a normal recipe "the macro still falls short of the target". `__atelier.jobs()` returns the number of solver jobs in flight. | AT-A3: a normal recipe solved below its target: no second job starts (per Q1), the button starts it; a stat typed during it brings `jobs()` to 0 within one second; a Solve clicked then finishes in no more than its own solve time plus two seconds; the text has no "reliable". |
| A4 | One consistent verdict on an expert recipe. Guide estimate above the macro's rate: "Use the step-by-step guide", macro marked "not recommended". Otherwise: "The macro is your best option here", with both rates, the macro not marked, the guide offered as a quiet button. While the estimate is running: "Checking the guide", nothing marked. Both under 1%: "Out of reach" as today. | `verdictKind(v, guideEst)` returns `reliable`, `checking`, `guide`, `macro`, `none`; `verdictView` (853 to 876) and `rec` in `resultView` (899) read it. The guide's figure stays worded "at least" (it is a lower bound from a short simulation). | AT-A4: a table test of `__atelier.verdictKind` over (macro 21%, guide 4%) → `macro`; (0%, 40%) → `guide`; (0%, unknown) → `checking`; (0%, 0.5%) → `none`; (100%, any) → `reliable`. One screen test with a stubbed estimate: at `macro` no `.ribbon-flag` and no "Not recommended" text. The existing hard-expert test (119) is changed to wait for the estimate and assert the flag by the rule. |
| A5 | After a change the result stays, with "Settings changed since this solve. Solve again." above it, the band's first block "Out of date", and each macro card headed "For the earlier settings". Copying as Q4 is answered. A new recipe, mode or character clears it. | `configChanged` sets `S.result.stale = true` instead of clearing; `askOwner` (187) and `switchChar` (196) still clear; `solveNow` (478) clears as today. `resultView` and the band read `stale`. A stale result starts no guide estimate and no food check. | AT-A5: solve, type a stat: `.card` count unchanged, the note and the block are shown, `S.result.stale` is true; Solve again: the note is gone; pick another recipe: the result is gone. |
| A6 | CP typed as 650620: the field keeps "650620", a note under it says "CP is at most 2000", Solve is off with "Fix the marked field first". Nothing is clamped silently. Same for the other stats, the Custom recipe fields, the target, the starting quality and the Steady Hand box. An empty or non-number box says "Type a number from 1 to 2000". | New `readNumber(el, lo, hi)` returning the value or the message; `S.invalid` (a set of field keys, in memory only) checked by `refreshCrafter` and `solveNow` (both the button and `Ctrl+Enter`). The limits are today's (1331, 1337, 1330, 1335, 1336); `clampInt` stays for the macro options and settings. | AT-A6: type 650620 into CP: the field text, the note, Solve disabled, `S.stats` CP unchanged, `Ctrl+Enter` starts nothing; type 650: note gone, Solve works. |
| A7 | Phone: search is the first field; Solve is always in reach; after a solve the first macro card is on the first screen. | Section 4's phone layout; `showResult` (530) and `showGuidePanel` (1075) read the 700 px breakpoint; the hand-over notice (1620) moves under the first chapter's search on a phone. | C241 at 360 × 800 and 390 × 844: with the hand-over notice shown, the search's top is at most 273 px under the header and above the notice; the seal is inside the viewport on Recipe and Crafter at any scroll; after a solve the first `.card`'s top is inside the viewport without scrolling and its Copy button is not under a bar. |

## 6. Data safety

- **The shared save** (`modules.atelier`, checked by `checkAtelier`, `save.js` 69 to 75): `chars` (one crafter profile
  per character: `stats` for eight jobs, `food`, `potion`, `cosmicTool`), `unassigned`, `saved` (saved macros by id,
  up to 500), `prefs` (`macro`, `savedCfg`, `guideMs`, `condModel`, `mmSecPerStep`, `solver`, `target`). Written by
  `writeShared` (149) 300 ms after a change. **This move adds, removes and renames nothing there.**
- **`save.js` is embedded in the Tracker, the Command Center and the Atelier.** Any edit to it needs all three
  rebuilt, or an older copy strips the new fields when it writes. The aim is no edit at all; the gate item checks the
  file is byte-identical to the base.
- **On this device only** (`eveniunt-atelier-device-v2`, `persist` 58): language, layout, job, mode, the tick, planet,
  the recipe on screen, the custom recipe, the solve history, the character in use. The old key `eveniunt-atelier-v1`
  is read once and never written. New in-memory state (`stale`, `invalid`) is not stored.
- **History and stored results stay usable.** A history or saved entry is found again by `solveKey`, the JSON text of
  the request (460). `baseReq` and `fullReq` therefore keep their fields and their order. Test AT-D1: a device record
  holding a history entry written by the base build loads "from saved rotations" in the new build, and a saved macro
  from the shared save still loads.
- **Typing saves less often, not more:** `input` updates the state and schedules the shared write; the device record
  (which carries the whole history) is written on `change`, as today. An invalid value (A6) never reaches either.
- **Limits differ, on purpose left alone:** the page allows CP to 2000 and the stats to 9999; `save.js` accepts CP to
  9999 and stats to 99999 (58). A6 uses the page's limits.
- **S1 (a sync with no characters may replace unsynced Atelier changes with the cloud's):** not touched by this move
  (`settings.js`, `merge.js` are not edited) and not fixed by it. It stays the open side question in `docs/STATE.md`.

## 7. Mock-ups for the owner (the gate before T6)

A generator and a shooter as in the Lists move: `docs/atelier-move/tools/make-mock.mjs` writes
`docs/atelier-move/mock/`, `shoot.mjs` writes `docs/atelier-move/pictures/` and `measures.json`. Static pages, no
behaviour, loading the built site's `fonts.css`, `shared.css`, `one-look.css` and `look.js`. Names come from
`crafting/atelier/data/atelier-data.json`; every figure is copied from the built Atelier run locally with the default
stats (never typed by hand), and each page's foot says "Mock-up. Figures are examples. This app reads nothing from the
game."

| Page | Shows |
| --- | --- |
| `start` | no recipe: the band, chapter I with the crafting-log list, chapter II, the empty state of III |
| `picked` | a recipe with HQ materials, food chosen, the HQ reminder, an A6 note on one field |
| `solving` | the band and the Solve block while solving |
| `solved` | a normal recipe solved: band, cards, rotation, graph; Q2's forms side by side as `solved-a`, `solved-b`, `solved-c` |
| `stale` | the same result out of date (A5) |
| `expert-guide`, `expert-macro` | the two verdicts of A4, and the food check |
| `guide` | the guide panel on its first step |
| `missions`, `custom` | the two other modes of chapter I, with a search across jobs (A2) |
| `saved` | saved macros and history as a ledger, one row opened |
| `sheets` | Atelier settings, paste a config |

Pictures: every page at 1440 × 1000 in the default theme, light, and at 360 × 800 in Azure Dragoon, dark; `start`,
`solved` and `guide` also at 768 and 1024, light; the phone's three views and Q3's forms (`phone-a`, `phone-b`) at 360.
Beside each: the measured figures of C6, C7, C8, T7, P1, P3a, A6, the seal's and the first card's position on the
phone, and one bold-test sentence (design rules section 12, step 6). The owner approves from the pictures; a change is
drawn again.

## 8. Work items, in order

Every item: on `claude/gracious-hopper-do20t5`; only the files named plus the built copies `npm run build` rewrites,
committed with the source; never merge or push to `main`; report what ran and what did not. **Acceptance for every
builder item unless it says otherwise:** `npm run build` twice (the second changes nothing), `npm run test:unit`,
`npm run test:browser`, and `CHECK_ONLY=<the ids named> npm run check`. A new test is first shown failing on the base
build. Check ids are the next free ones after C237; the builder confirms they are free and reports the ids used. Sizes:
S up to 150 changed lines, M up to 500, L more.

**T0. Baseline and facts (clerk; S).** Files: none. Steps: `npm ci`, `npx playwright install chromium`, `npm run
build`, `npm run test:unit`, `npm run test:browser`; from `tracker/command-center/evidence/checks.json` note whether
C196 to C202 and C230 to C237 pass and the highest check id; with the built Atelier, record the job of recipes 34415,
35829 and 38200, and at 390 × 844 the top of the search box, of Solve and of the first macro card after a solve.
Acceptance: `git status` clean; the facts in the hand-back. Escalate if: a suite fails before any change; the build
changes a file; C238 is taken.

**T1. Mock-ups (builder; M). Gate: T6 and T7 do not start before the owner approves.** Files: `docs/atelier-move/`
only. Steps: section 7. Acceptance: `node docs/atelier-move/tools/make-mock.mjs` twice gives no diff; `node
docs/atelier-move/tools/shoot.mjs` exits 0 with no page error and no sideways scroll at 360; `npm run build` leaves
`git status` showing only `docs/atelier-move/`. Escalate if: a screen cannot meet a rule (name the rule and the
measure); a figure cannot be produced from the real app.

**T2. Typed fields keep their text (A1, the focus rule, A6) (builder; M).** Files: `crafting/atelier/src/atelier.js`,
`atelier.css` (the field note only), `tests/atelier.test.js`. Steps: section 5, rows A1, Rule and A6; D2 to D5.
Acceptance: AT-A1, AT-F1, AT-F2, AT-F3, AT-A6, AT-D1 pass; every existing test passes unchanged. Escalate if: a field
cannot be kept without touching `baseReq`; the shared-save reload must overwrite a typed value to stay correct (say
which case).

**T3. The result stays, the background stops (A5, A3) (builder; M). Needs Q1 and Q4.** Files: `atelier.js`,
`tests/atelier.test.js`. Steps: rows A5 and A3; D6, D7. Acceptance: AT-A5, AT-A3 pass; the hard-expert test still
finds its food check (expert recipes keep it under every Q1 answer but "button only", where the test clicks the
button). Escalate if: stopping the worker loses a main solve started in the same moment.

**T4. Search across jobs, one verdict (A2, A4) (builder; S to M).** Files: `atelier.js`, `tests/atelier.test.js`.
Steps: rows A2 and A4; D8, D9. For each existing test that sets stats on one job and picks a recipe, use T0's facts:
if the recipe belongs to another job, the test sets the stats on the recipe's job (same figures, same assertions).
Acceptance: AT-A2, AT-A4 pass; tests 2 and 3 unchanged. Escalate if: an existing assertion must be dropped rather
than moved to the rule's case.

**T5. Hosted checks for the behaviour (builder; S).** Files: `tracker/command-center/check.js`. Steps: C238 (A1 on the
hosted site at 1440 and 360: real clicks and keys, three fields, one Solve click); C239 (the focus rule: a save from
another tab and a finishing solve while typing). Each is shown failing on a broken copy (the old `change` handler put
back by a test-only switch). Acceptance: `CHECK_ONLY=C238,C239 npm run check`. Escalate if: the hosted page behaves
differently from the file build.

**T6. The Atelier into look B, behaviour unchanged (builder; L). After the owner's approval of T1.** Files:
`atelier.js` (markup in the render functions; nothing between the two build markers except class names),
`atelier.css`, `atelier.html`, `tests/atelier.test.js` (selectors only), `check.js` (`LOOKB_MOVED`: the screens
`atelier-start`, `atelier-solved`, `atelier-expert`, `atelier-guide`, `atelier-saved`, each with a setup that picks a
recipe and waits for the solve, and the Atelier's class map), `tracker/tests/one-look.test.js` if it lists moved
modules. Steps: section 4 as approved; shared parts from `one-look.css` only (M6); drawn stroked icons with words (M5);
the status line; no shadow, no radius. Acceptance: C196 to C202 pass with the Atelier screens counted; new check C240
(701, 768, 900, 1024 and 1100 px, light and dark: no sideways scroll, no overlap in the header, jobs on one line, no
clipped focus ring); new check C242 (the Atelier's own measures at 1440 and 360: the data face holds digits only,
labels in the body face, tap sizes, one primary per note and sheet, no configuring field outside the listed purpose
fields, every sheet closes three ways); every AT test passes. Escalate if: a look-B check must lose an assertion; the
shared stylesheet must change; `build.js`'s 21-theme guard fires.

**T7. The phone path (A7) (builder; M). After T6; Q3 answered.** Files: `atelier.js`, `atelier.css`, `atelier.html`,
`check.js`, `tests/atelier.test.js` (the phone test at 198 to 203). Steps: section 4's phone row; row A7. Acceptance:
C241 passes at 360 × 800 and 390 × 844, each part shown failing on a broken copy; C202 passes for the Atelier's
phone screens; AT-A1 at 360 still passes. Escalate if: the first recipe row cannot start within 273 px (give the
measure; the limit is the owner's).

**T8. The gate (builder; S).** Files: `crafting/atelier/README.md` (the "Use it" and "Expert recipes" text only),
`docs/atelier-move/built/` (the built screens shot beside the mock-ups, with `notes.md` listing every difference),
`check.js` (C243: the evidence pictures regenerate). Steps: every suite, the full `npm run check`; one bold-test
sentence per picture; confirm `save.js` is byte-identical to the base. Acceptance: all suites pass; the differences
are listed, none explained away. Escalate if: a difference is not intended.

**T9. Built copies and leftovers (clerk; S).** Files: none. Steps: `npm run build` twice, `git status`; search the
diff for personal names, addresses, private paths, keys and tokens. Acceptance: clean. Escalate if: anything is found.

Records in `docs/STATE.md`, any review and the ship decision are the orchestrator's and the owner's.

## 9. Risks, what is out of scope, and the first thing to verify

- **First: T0's job facts.** With A2, picking a recipe switches to its job. Three existing tests set stats on job 0
  and then pick recipe 34415; if that recipe belongs to another job, they would solve with that job's default stats.
  T4 moves the stats to the recipe's job; the solve request then equals today's.
- The look move rewrites the markup that about 20 tests and several checks read. D1 puts the behaviour tests in first
  so the restyle is guarded.
- Stopping background solves restarts the solver worker; on the hosted multi-core build the restart takes a moment.
  AT-A3 measures it.
- The guide's estimate is a lower bound from 1.2 s of simulation. A4 compares it with a measured rate, so near a tie
  the verdict can lean to the macro. The words say "at least".
- Text fields in place of number fields lose the browser's spin arrows; the phone still gets the number keypad.
- Eight job buttons at 360 px and the first row's 273 px are tight; the mock-ups measure both before any build.
- `keepFocus` restores what was typed over a value another tab just saved; the next keystroke then saves the typed
  one. This is the later-save-wins rule the save already has.
- Reviews by Claude tiers of this work are same-family, not independent.
- **Cannot be tested here:** Firefox, Safari, a real phone and its keyboard, pasting a macro in the game.
- **Out of scope:** the solver and its results; the guide's engine; macro text; new features (no ingredients, prices
  or links to Lists beyond the existing hand-over link); the header; moving Appearance out of the Atelier's settings
  (rule F2); the 21 themes; S1; `save.js`; the service worker and install path; the Cosmic guides; a data refresh.

## 10. Owner questions (not decided here)

**Owner's rulings (2026-12-06): Q1 A, Q2 A, Q3 A, Q4 A** (the recommendations): the food-and-medicine check runs by
itself on expert recipes only, with a "Try food and medicine" button elsewhere; macro cards with their text visible on
a computer, rows with Copy on a phone; the three parts in a bottom bar with a fixed Solve bar above it on a phone; an
out-of-date result stays on screen, marked, and can still be copied.

**Q1. The food-and-medicine check after a solve that falls short.** Today the app quietly runs up to two more full
solves (about 40 seconds) on every recipe.
- A. By itself only on expert recipes; on other recipes a button "Try food and medicine". What happens: normal solves
  are never slowed; the help is one press away. Cost: small. Risk: a player may not notice the button. Fairly sure.
- B. Always on a button, expert recipes included. Fastest everywhere. Cost: small. Risk: expert players lose the
  "Food fixes it" answer unless they press.
- C. By itself on expert recipes only, no button elsewhere. Cost: smallest. You give up the check on normal recipes.
- D. Keep things as they are: by itself on every recipe; only the stopping and the wrong wording are fixed. Cost:
  none. Risk left: a solve that falls short still keeps the machine busy for a while after.
- Recommendation: A.

**Q2. How the result is shown in "The work".** The chosen look drew one row per step; today there are macro cards, a
woven picture of the rotation and a graph. All three forms are drawn in the mock-ups.
- A. Macro cards with their text visible on a computer (beside the rotation picture and graph, as today), and on a
  phone as rows with "Copy" at rest and the text one tap away. Keeps what players copy in sight. Cost: none beyond
  this plan; it asks you to accept that a card is taller than the usual row limit. Risk: little. Fairly sure.
- B. Macro cards as closed rows at every width ("Card 1 of 2, 15 lines, 40 s, Copy"), text on opening. Tidiest and
  inside every limit. You give up seeing the macro without a tap.
- C. One row per step as drawn in the chosen look, with the cards under it; the woven picture goes. Closest to the
  drawing. Cost: one more item. Risk: 30 rows for a long macro; you lose the picture of which buffs are active.
- D. Keep things as they are: this part keeps today's look inside the new chapter head. Cost: none. Risk left: it
  reads as the old Atelier inside the new app.
- Recommendation: A.

**Q3. The phone.** Today the three parts are tabs at the top and Solve is far down the page.
- A. The three parts in a bar at the bottom, as in the other modules, and Solve in a fixed bar just above it once a
  recipe is picked. Solve is always one tap away. Cost: about 100 px of the screen for the two bars. Fairly sure.
- B. One long page with only the fixed Solve bar. More room. Risk: long scrolls between recipe, stats and result.
- C. Keep things as they are: tabs at the top, Solve in the page; only the search moves first and the result opens
  on the first card. Cost: least. Risk left: Solve still needs a scroll.
- Recommendation: A.

**Q4. A result that is out of date** (you changed a stat after solving).
- A. Keep it on screen, clearly marked, and still let it be copied, as Raphael does. Useful for comparing. Risk: a
  marked macro for the earlier stats can still be copied by mistake.
- B. Keep it on screen, marked, with copying off until you solve again. Safest. You give up copying a macro you know
  is still good.
- C. Keep things as they are: any change clears the result. Cost: none. You lose the reference while adjusting.
- Recommendation: A.

**Owner's rulings on the mock-ups (2026-12-06).** (1) The mock-ups in `docs/atelier-move/` are approved as the
target for T6 and T7. (2) The shared header overflows from 701 to about 1,070 px on the live Home (1,071 px wide) and
Submersibles (989 px) pages (measured on the built site; Lists fixed its own header, Settings fits): it is fixed
**inside this move**, in the shared header (`shell.css` / `one-look.css`), for every page: the navigation wraps onto its
own row from 701 to 1,100 px, with no sideways scroll on any page; the T6 escalation "the shared stylesheet must change"
is lifted for the header only, and C240 checks every page (Home, Tracker, Atelier, Lists, Submersibles, Settings), not
only the Atelier. (3) Phone Recipe part (P3a): before a recipe is picked, the band shrinks to one short line (title and
count) on a phone; the full band returns once a recipe is chosen; the first recipe then starts within 330 px of the
header, the owner's limit for this one screen (written into `docs/design-rules.md` as an exception to P3a by T7).

**Owner's ruling on the phone result screens (2026-12-07).** T7 escalated: with the notes above the cards (the verdict,
the guide estimate, the bench figures) the first macro card on the phone starts 303 to 2,949 px below the header, so
P3a (273 px, 3 rows) cannot hold on the work, the guide and saved. The owner chose "card in view on landing": the
notes stay, and when one of these screens opens, the page scrolls by itself so that the first macro card (on the
guide, the current step with its action; on saved, the first saved row) is wholly in view with its action, never under
the fixed bars, without moving focus. Written into `docs/design-rules.md` as P3e; C202 measures it on the four result
screens, and AT-A7b in the Atelier's tests.

**Owner's rulings after the first independent review (2026-12-08).** (1) The nine things the built Atelier keeps
that the mock-ups do not draw are kept: the Cosmic tool ticked by default, the mission list filtered to the active job,
CP shown with food, the "Save this macro" and saved-macros buttons, the Food "Clear" link, the node count while solving,
the HQ materials / typed starting-quality switch, the chart's step lines and the boxed Expert label. (2) Before the ship
decision, a focused second Codex round checks the round-1 fixes and the coverage round 1 left partial.

**First item to run:** T0, with T1 beside it. T2 may start once T0 is clean.
