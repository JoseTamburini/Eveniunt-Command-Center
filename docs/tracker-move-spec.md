# The Tracker move: look B (spec)

Written 2026-12-10 for one pull request on branch `claude/tracker-look-b` (one look, step 7 in the owner's order: Lists,
Atelier, Tracker, Home and Settings, Submersibles). This is a plan only. Nothing was built or run.

**Read:** `CLAUDE.md`, `docs/STATE.md` (Recently shipped, item 0 and the one-look history), `docs/design-rules.md` (all),
`docs/atelier-move-spec.md` (all), `docs/lists-rebuild-spec.md` sections 9 to 12, `docs/lists-rebuild/pictures/notes.md`,
`docs/lists-rebuild/built/notes.md` (lines 1 to 80), `docs/one-look/v3/README.md`, `docs/one-look/v3/mock/lists-B.html`,
`tracker/src/app/tracker.html`, `ui.js` (lines 1 to 120, 170 to 330, 440 to 947 and 1125 to 1354), `live.js` (the view
list, `liveHead`, `renderNow`, `renderBigFish` head, `renderNotify`), `one-look.css` (all), `tracker.css` (by its
breakpoints and the row, tick, pill, group-head, toast and character-bar rules), `tracker/src/core/save.js` (1 to 68 and
190 to 216), `tracker/src/core/model.js` (`newState`), `check.js` 9100 to 9400 and a search for every check id,
`tracker/tests/ui.test.js` (test names; lines 272 to 317), the counts in `tracker/data/tracker-data-report.json` and the
heads of the `mounts` and `levels` sections in `tracker/data/tracker-data.json`.
**Not read:** `atelier-B.html` and `bourse-B.html` beyond their file names; `ui.js` 330 to 440 and 947 to 1125 (online
refresh, import, the information tip); `live.js` beyond the parts named; `tracker.css` line by line; `lists.css`,
`atelier.css` (whose rails and bottom bars are the pattern named in D7); `docs/model-tiers.md`; the Tracker's
`storage.js`, `merge.js`, `codec.js`, `cloud.js`.
**Not verified by me:** the branch and its base commit (no git command was available); the totals of 150 sections and
48,652 entries; the group sizes of Minions and of Classes and Jobs beyond the Tank group (the Minions total, 587, and the
Mounts total, 369, match the data report, and so does the sum of the brief's group sizes); that `tracker/site/index.html`
is the page the hosted `/tracker/` serves (check.js 5610 reads `tracker/site`); every figure in pixels below except the
ones read from the style sheets.

Corrections to the orchestrator's brief: `save.js` does not check the Tracker's section. It keeps it as stored
(`checkDoc`, line 213), and the Tracker checks its own fields in `tracker/src/core/model.js` (the fields are `ticks`,
`vals`, `excl`, `avail`, `settings` and `sync`). `one-look.css` has no rail, bottom bar, ledger row, status line or
empty state, so Lists and the Atelier each draw their own (D7). There is no shared shell to change. The next free check
id is **C245**: the highest one in `check.js` is C244, and no C245 to C299 appears anywhere except inside a data file.

## 1. Goal and constraints

- **Goal:** the Tracker's screens follow look B (`docs/design-rules.md`: C6, C7, C8, T7, K9, P3a, M1, M5, M6, A1, A2,
  A6, A7, F1, S1, S2, E1). They are measured by checks C197 to C202 once added to `LOOKB_MOVED`, and by new Tracker
  checks. **What the Tracker does does not change.**
- **No save change.** `tracker/src/core/save.js` and the Tracker's core (`model.js`, `storage.js`, `merge.js`,
  `codec.js`, `cloud.js`, `links.js`, `importer.js`, `ffxivcollect.js`) are not edited (section 5). Any item that finds
  it needs one stops and escalates.
- The app is offline-first, public, and published on GitHub Pages from `main`. The single offline file
  `tracker/dist/eveniunt-tracker.html` keeps working from `file://` with no outside request. The app never reads or
  automates the game and never invents game data. A count the app does not have reads as unknown (S5).
- **Kept by earlier owner rules:** up to eight characters side by side on a computer; one character at a time on a phone,
  picked from a bar of names (2026-11-10); lists open with their groups closed; a tap outside closes a window, except the
  rescue of unreadable data; links only ever add ticks, with Undo; the "Make a list from what is missing" link
  (TL-1 to TL-5); the 21 themes and the Appearance settings; the header's tool slot (search, clock, sync state, "Tracker
  settings"); the five menus in the game's order.
- **Hooks that tests and checks read stay**, unless the item that changes one changes its test in the same commit:
  `window.__tracker`, `#q`, `#page`, `#side`, `#dlg`, `#toast`, `#tip`, `#clock`, `#sync-state`, `#find`, `#ledger`,
  `#lh`, `#charbar`, `button[data-solo]`, `.lr`, `.lh`, `.er`, `.er.x`, `.c`, `.c0`, `.tk`, `.tk.on`, `.tk.na`, `.lvl`,
  `.det`, `.lgroup`, `.lgroup.folded`, `.gh`, `.gx`, `.pill`, `.nav-link`, `.nav-folder`, `.home`, `.side`, `.ov-table`,
  `.fr`, `.toast-btn`, `.empty-start`, `#start-setup`, `#go`, `#nchars`, and every `data-*` hook in `ui.js` and
  `live.js` (`data-act`, `data-k`, `data-c`, `data-open`, `data-fold`, `data-xfold`, `data-gc`, `data-gk`,
  `data-filter`, `data-openall`, `data-showx`, `data-mode`, `data-x`, `data-xauto`, `data-tab`, `data-close`,
  `data-mklist`, `data-live`, `data-live-view`, `data-notify`, `data-watch`, `data-handover`). The 76 matches of these
  class hooks in `ui.test.js` are the reason D6 exists.

## 2. Decisions (rejected alternatives after "Not:")

- **D1 Safety tests first, on today's markup; the look after, behind the mock-up gate.** The move rewrites the markup
  that about 30 tests read. Not: restyling first (nothing would guard the ticking while the markup changes).
- **D2 No save edit; the gate item checks the core files are byte-identical to the base.** Not: storing any new view
  state in the shared save.
- **D3 The device preference record `eveniunt-tracker-ui` keeps its keys** (`theme`, `look`, `ui.view`, `sec`,
  `filter`, `folded`, `open`, `mode`, `showX`, `live`, `solo`). Whether a sheet or the Index is open is kept in memory
  only. Not: new stored keys (an older tab would drop them).
- **D4 One breakpoint, 700/701 px.** From 701 px the side menu is the rail (M1). Up to 700 px it is the Index sheet,
  as Q5 decides. Today the drawer runs up to 860 px. Not: keeping 860 (as the Atelier found, between 701 and 860 px the
  header would be the computer's and the body the phone's).
- **D5 A character column is never narrower than 36 px (A6), at any width.** When the columns would be narrower, the
  page shows one character at a time with the bar of names (rule P5, the owner's phone choice applied wherever columns
  would collide). Today a column can shrink to 26 px with numbers for names. Not: keeping 26 px columns (A6 fails at
  701 to 1,100 px with eight characters).
- **D6 Shared parts only from `one-look.css` (M6); the Tracker's own layout classes start with `tr-`** (none exist
  today). They are added beside the hooks of section 1, which stay. Not: renaming the hooks.
- **D7 The rail, the bottom bar and the Index sheet are the Tracker's own layout**, as Lists and the Atelier built
  theirs. Not: a shared rail in `one-look.css` (it touches every page and the drift check C196 for no gain in this move).
- **D8 The list toolbar:** the find box is the purpose field (F1). All, Missing and Done form a segmented control at
  rest (A5). Open all, Close all, "Show not counted" and Mark "does not apply" go into one "List options" control (F1,
  A2). When a choice changes what is shown (not-counted entries hidden, the "does not apply" mode on, a filter), it is
  readable in the state line of the band (F6). The mode's help sentence is said once, in List options (W2). Not: every
  control at rest (as today).
- **D9 The toast becomes the status line** (S1, S2): `role="status"`, one line, an accent edge, and Undo as a text link
  inside it. It sits above the bottom bar on a phone. The timings stay (2.6 s, and 8 s with Undo). Not: the bordered
  Undo button.
- **D10 Drawn stroked icons replace `✓ ▾ ★ ☆ × ⤓`** (M5), with words beside any icon that navigates. The tick keeps
  `aria-pressed`. Not: Unicode symbols.
- **D11 The no-characters page becomes the full empty state** (E1) with its two actions. Its headline is not a
  section `h2` outside a chapter (the C6 meter counts every `h2` in `main`). Not: a lone section.
- **D12 The header stays as built in step 2**, except the "Index" button if Q5 moves the Index to the bottom bar.
  Not: moving search into the page.
- **D13 No new public claim.** The page description ("up to eight characters side by side") and the About text stay,
  unless the owner chooses Q1 B. Not: adding any sentence about the move to the page.
- **D14 Rules first, owner second:** where a rule gives the answer (A5, F1, F6, S1, M5, E1, A7), this spec applies it.
  Where the Tracker cannot meet a rule (A2, C7, K9 for rows with several characters, C8 on Live), the question goes to
  the owner (section 9). Not: asking about everything; not: deciding a departure.

## 3. The Tracker today

One page. `render()` (ui.js 502) draws the side menu, then one view, into `#page`. Ticks update rows in place
(`refreshAfter`, 630).

| Screen or state | Where | Notes |
| --- | --- | --- |
| Header tools: Index (up to 860 px), "Search everything", Eorzea clock (opens Weather), sync state, "Tracker settings" | `tracker.html` 13 to 19 | shared header since step 2 |
| Side menu: Overview, Live (5 folders, 17 views), 5 menus, then folders, then sections with a percentage | `renderSide` 173 | sticky column; a drawer up to 860 px (`tracker.css` 149 to 154) |
| Overview: folder by character, with meters, the "Everything" row and achievement points | `renderHome` 543 | `p-head` with an `h2` |
| Section: kicker, title, note, "N entries · M not counted" | `renderSection` 571 | |
| Toolbar: find, All / Missing / Done chips, Open all, Close all, Show not counted, Mark "does not apply" and its help line | `toolbarHtml` 561 | all at rest |
| Ledger: header row of columns with each character's percentage; expansion heads (fold); group heads (fold; each character's `d/n` count ticks or clears the whole group, with a confirm above 25 and Undo) | `renderLedger` 588; `expansionHtml` 583; `groupHtml` 477 | groups closed on entry (`OPENG`) |
| Entry row: name, twin hint, patch, a pill for "not counted", one tick box per character | `rowHtml` 272 | click: done; right click or a 550 ms press: does not apply; a click on a marked box clears it |
| Opened row: how to obtain, steps, facts, "Ticking it also ticks", "Does not apply to", Status with "Mark unobtainable" or "Count it anyway", market line, watch star | `detailHtml` 220 | |
| Level sections: a number field per character (0 to 9999) | `rowHtml` 276 | updates in place, keeps focus |
| Hover tip (pointer) and name tap (touch) | `showTip` 427 | |
| "Make a list from what is missing" (open crafting-log group, hosted only) | `groupHtml` 484 | a link, never a save write |
| Global search: groups by list, first 60 per list | `renderSearch` 611 | |
| Phone: one character, bar of names | `applySolo` 519 | up to 700 px with 2 or more characters |
| No characters; setup dialog | `noCharsPage` 818; `setupDialog` 836 | |
| Settings: Characters, Counting, Import and backup, Online refresh, Cloud sync, Appearance, About | `openSettings` 868 | one dialog, tabs |
| Fill in links, online-refresh questions, "Your devices disagree", unreadable save, move problem | 924; 1114; 1133; 1294; 1303 | the rescue cannot be closed |
| Toast, toast with Undo | `toast` 45; `toastAction` 46 | |
| Hand-over notice | `handover` 1326 | under the header |
| Live: 17 views, each with `liveHead` and its own layout, selects and checkboxes at rest | `live.js`; `LIVE_RENDER` 837 | Weather is a Live view |

**Already look B:** the header, the wordmark, the themes. **Not yet:** no answer band (C8); `p-head` and `h2` instead
of chapters (C6); rows in a grid with no ledger rule or leaders (C7); the tick in the accent with a Unicode check (K9,
M5); pills with a 999 px radius and boxes with a 4 to 6 px radius (M2); group-head counts 28 px high (A6); columns down
to 26 px (A6); every option at rest (F1); toast with a bordered button (S1); a drawer up to 860 px and no bottom bar (M1);
Live selects at rest (F1).

## 4. The target in look B

The Tracker's one idea (C1): **a ledger of everything a player can complete, read across their characters.**

**Answer band** (shared `ol-slab`, every screen; the figure as Q2 decides). Kicker: the menu and folder ("Character ·
Collections"). Name: the section ("Mounts"). The huge figure and blocks come from Q2. The state line holds what D8
lists.

**Chapters.** Overview: one chapter per menu (I Character … V Social), each a ledger with one row per folder. Section:
the groups as Q4 decides. Every `h2` in `main` is an `ol-chap` (C6).

**Rows** (Q1 decides the matrix). At rest: the name in the body face, the patch and any twin hint as facts, the
"not counted" word in the row's state (no pill). Then the row's control(s), and from 701 px a dotted leader before a
figure where the row has one (level rows, overview rows). On a phone the figure sits under the name. Opened (C3): today's
details in the shared note and button forms; Status as one quiet button; "Mark unobtainable" never at rest beside a
primary (A3).

**Navigation.** From 701 px the rail is today's side menu: Overview, Live, the 5 menus with their folders, and the
percentage at the right of each line as an index line (`ol-ix`). The phone layout follows Q5.

**Sheets.** Settings (per Q7), setup, conflict, fill links, online questions: shared fields and buttons, one primary,
each closed by its button, a tap outside and Escape (A7), except the rescue of unreadable data. **Notices:** the status
line (D9). **Empty states:** E1 for no characters; E2 for "Nothing to show" and "No entry has that name".

| Width | Layout |
| --- | --- |
| 1101 px and up (drawn at 1440) | rail at the left; band; chapters; up to 8 columns of at least 36 px; rows at most 64 px, 8 in view (P4) |
| 701 to 1100 px | rail; header as C240; one character at a time when columns would fall under 36 px (D5); no sideways scroll |
| up to 700 px (drawn at 360) | band with blocks (C8); bar of names; one column; Index per Q5; status line above the bottom bar; content ends above the bars (P8); P3a: first row at most 273 px under the header, 3 rows in view |

**Purpose fields at rest (F1):** "Search everything", the find box, the level fields, and the setup and Settings
fields inside their sheets. On Notifications (if Live is in scope), the whole page is a settings page by purpose.
**May need the owner (not asked now):** today the phone stacks the header (two rows), the bar of names, the band and the
first row. If T1 measures the first row more than 273 px under the header, the measured figure goes to the owner before
T4 starts, with every option.

## 5. Data safety

- **The shared save:** the Tracker's section `modules.tracker` (characters, `ticks`, `vals`, `excl`, `avail`,
  `settings` including `gameOrder`, `sync`) and `chars`. The app tag `eveniunt-completionist-tracker` stays readable
  (`codec.js`, `cloud.js`). **This move adds, removes, renames and reinterprets nothing.** `save.js` is embedded in the
  Tracker, the Command Center and the Atelier. It is not edited, so no other build changes because of it.
- **The writes stay the same:** the same actions write, at the same moments (`save()` 655: a tick, a clear, a "does not
  apply" mark, a value on `change`, an availability choice, a group tick, Undo, Settings). Opening, folding,
  filtering, navigating and switching the character write nothing to the shared save. They write only the device record
  (D3).
- **Tests kept, unchanged in what they assert** (`ui.test.js`): "ticking, the X availability switch both ways…",
  "left click marks done, right click…", "group header ticks a whole group…", "clearing a whole group…", "links: …",
  "desktop-app import…", "transfer code round trip…", "saved data that cannot be read…", "two windows of the tracker…",
  "two windows ticking within the same moment…", "catch-up…", "gate 1C…", "red team…", "first run: a tap outside…",
  TL-1 to TL-5. Only their selectors may change, in the commit that changes the markup.
- **Tests added in T2** (each seen failing on a broken copy made by a test-only switch):
  - **TR-D1:** a save written by the base build (a fixture holding ticks, exclusions, values, availability choices,
    every setting and two characters) loads in the new build with every field equal, and one tick round-trips.
  - **TR-D2:** opening, folding, filtering, Open all, List options, rail and Index navigation and the character bar
    leave the shared save's revision unchanged. The device record keeps exactly D3's keys.
  - **TR-D3:** at 360 and 1440, real taps and clicks: a tick, a clear, a press-and-hold "does not apply", a group tick
    with Undo through the status line, and a level typed then Tab. The save holds each one, and the level field keeps its
    focus and text while another window's save arrives.
- **Left alone:** the open side question in `docs/STATE.md` (a sync with no characters may replace unsynced changes of
  other modules) is not touched by this move.

## 6. Mock-ups for the owner (the gate before T3)

`docs/tracker-move/tools/make-mock.mjs` writes `docs/tracker-move/mockups/`, `shoot.mjs` writes
`docs/tracker-move/pictures/` and `measures.json`, and `notes.mjs` writes `pictures/notes.md`, as the Lists move did.
These are static pages with no behaviour. They load the built site's `fonts.css`, `shared.css`, `one-look.css` and
`look.js`, and the Tracker's own mock style sheet. Names and totals come from `tracker/data/tracker-data.json`. Ticks and
values are examples. Each page's foot says "Mock-up. Figures are examples. This app reads nothing from the game." The
measures use `lookbMeter`, read out of `check.js` at run time with the Tracker map (section 7, T7). Each page is shot at
1440 × 1000 in the default theme, light, and at 360 × 800 in Azure Dragoon, dark. The section, overview and phone-index
pages are also shot at 1024, light. Beside each: the C6, C7, C8, T7, K9, P1, P3a, P4, A2 and A6 figures, and one
bold-test sentence.

Fixture: two characters, Tamsin Reed and Joss Marlowe, as in `check.js`. The 8-character pages use six more invented
names. Sections and groups: Mounts (A Realm Reborn 36, Heavensward 46, Stormblood 62, Shadowbringers 61, Endwalker 73,
Dawntrail 91; 369 in all), Minions (587), Classes and Jobs (Tank, Healer, Melee DPS, Physical Ranged DPS, Magical Ranged
DPS, Limited Jobs, Disciples of the Hand, Disciples of the Land; level cap 100), Aetherytes, Emotes, Relic Weapons.

| Page | Its one idea (C1) and what shows first |
| --- | --- |
| `overview` | completion by folder: the band, the five menu chapters, folder rows with a figure per character |
| `section` | Mounts: groups closed with their counts, one group open, an expansion layer as Q4 draws it (Q4 a and b) |
| `section-open` | the same with one opened row (how to obtain, links, Status) and one "not counted" row |
| `section-8` | Mounts with eight characters at 1440 and at 1024 (D5), with Q1's forms side by side (`section-8-a`, `-b`) |
| `levels` | Classes and Jobs: number fields per character, figures in the data face |
| `search` | "Search everything" results for one word, grouped by list |
| `options` | List options open, "does not apply" mode on, its state in the band |
| `phone-index` | the Index on a phone, both Q5 forms (`phone-index-a`, `-b`) |
| `empty` | no characters (E1) |
| `setup` | the setup sheet |
| `settings` | Settings, Characters tab (Q7 A) |
| `conflict` | "Your devices disagree" |
| `live-now`, `live-bigfish` | Up Now and Big Fish, showing how the other 15 views follow (only if Q6 is not C) |

## 7. Work items, in order

Every item runs on `claude/tracker-look-b`. Each touches only the files named, plus the built copies that
`npm run build` rewrites, committed with their source. Never merge or push to `main`. Report what ran and what did not.
**Acceptance for every builder item, unless it says otherwise:** `npm run build` twice (the second changes nothing),
`npm run test:unit`, `npm run test:browser`, and `CHECK_ONLY=<the ids named> npm run check`. A new test is first shown
failing on a broken copy. Check ids start at C245, and the builder confirms each one is free. Sizes: S up to 150
changed lines, M up to 500, L more.

**T0. Baseline and facts (clerk; S).** Files: none. Steps: `npm ci`, `npx playwright install chromium`,
`npm run build`, `npm run test:unit`, `npm run test:browser`. From the committed evidence, note C196 to C202 and C240.
From the built data, record the number of sections and entries, the group count per section (the largest), and the
groups of Minions and of Classes and Jobs with their sizes. On the built Tracker with two and with eight characters at
360 × 800 and 390 × 844, record the header's bottom, the bar of names' height and the first entry row's top on Mounts.
At 1024 with eight characters, record the column width. Acceptance: `git status` clean; the facts in the hand-back.
Escalate if: a suite fails before any change; the build changes a file; C245 is taken.

**T1. Mock-ups (builder; M). Gate: T3 to T6 do not start before the owner approves them and answers Q1 to Q5 (and Q6
for Live).** Files: `docs/tracker-move/` only. Steps: section 6. Acceptance: `node docs/tracker-move/tools/make-mock.mjs`
twice gives no diff; `shoot.mjs` exits 0 with no page error and no sideways scroll at 360; `git status` shows only
`docs/tracker-move/`. Escalate if: a screen cannot meet a rule (name the rule and the measure, for example P3a); a
name or total is not in the data.

**T2. Safety tests on today's markup (builder; M).** Files: `tracker/tests/ui.test.js`, a fixture file under
`tracker/tests/`. Steps: section 5, TR-D1 to TR-D3. They pass on the base build and fail on their broken copies.
Acceptance: the three pass; every existing test passes unchanged. Escalate if: a test needs a hook that is not in
section 1's list; any write happens on a view-only action today (that is a finding, not something to fix here).

**T3. Shell: rail, phone navigation, breakpoint, status line, icons (builder; M). After T1's approval; Q5.** Files:
`tracker/src/app/ui.js` (`renderSide`, `applySolo`, `colWidth`, `toast`, `toastAction`, the drawer handlers),
`tracker.css`, `tracker.html`, `ui.test.js` (selectors only). Steps: D4, D5, D7, D9, D10, and Q5 as answered.
Acceptance: TR-D1 to TR-D3 and the phone tests pass; new check C245 part 1 (status line form S1 and place S2, no
Unicode icon, rail from 701 and the phone navigation closable three ways, columns at least 36 px at 701, 768, 900, 1024
and 1100 with 1, 2 and 8 characters, no sideways scroll at 360). Escalate if: the shared stylesheet must change;
`#charbar` behaviour must change beyond D5.

**T4. Overview, section ledger, levels, search, List options (builder; L). After T3; Q1 to Q4 and Q8.** Files:
`ui.js` (`renderHome`, `renderSection`, `toolbarHtml`, `renderLedger`, `expansionHtml`, `groupHtml`, `rowHtml`,
`detailHtml`, `renderSearch`, `refreshAfter`), `tracker.css`, `ui.test.js` (selectors only), `check.js` (`LOOKB_MOVED`).
Steps: section 4; D6, D8, D11. In `check.js`: `LB_TRACKER = ROOT6 + 'tracker/site/index.html'`, `TR_MAP = { ledger:
'.tr-ledger', row: '.tr-row', fig: '.tr-fig', lead: '.tr-lead', huge: '.tr-huge > b' }`. The screens
`tracker-overview`, `tracker-section` (Mounts, one group open), `tracker-levels`, `tracker-search` and `tracker-empty`
each have a setup that writes two characters to the shared save and opens the screen. Acceptance: C197 to C202 pass
with the Tracker screens counted. New check C246: A1 and A2 counts per row as Q1 rules; T2 and F4 (the data face holds
digits only); A6 tap sizes at 360 (ticks, group counts, rail lines); F1 (at rest, only the purpose fields of section 4);
P4 at 1440; the opened row at most 360 px on a phone (P2). Escalate if: a look-B check must lose an assertion; `refreshAfter`
can no longer update a row in place.

**T5. Sheets and the empty state (builder; M). After T4; Q7.** Files: `ui.js` (`noCharsPage`, `setupDialog`,
`openSettings` and its tabs' markup, `conflictDialog`, `fillLinksDialog`, `askOnline`, `loadProblemDialog`,
`moveProblemDialog`, `handover`), `tracker.css`, `ui.test.js` (selectors only). Steps: section 4, Sheets. Acceptance:
C246 extended (every sheet closes by button, outside tap and Escape, except the rescue; one primary per sheet; a phone
sheet's main action 48 px and full width). Escalate if: the rescue window would become closable; a settings field
changes what it saves.

**T6. Live (builder; L). Only if Q6 is A; after T5.** Files: `tracker/src/app/live.js`, `tracker.css`, `ui.test.js`
(selectors only), `check.js` (`tracker-live-now`, `tracker-live-bigfish` in `LOOKB_MOVED`). Steps: `liveHead` becomes
the band and chapter; each view's selects and checkboxes go into one "View options" control (F1), with their values
in the state line (F6); Notifications keeps its fields (a settings page by purpose). The timers, data and notification
logic are unchanged. Acceptance: the three Live tests pass; C197 to C202 pass on the two Live screens; C246 covers
them. Escalate if: a Live view has no figure for a band (name it; S5 forbids inventing one).

**T7. Built screens beside the mock-ups (builder; S).** Files: `docs/tracker-move/built/` (pictures and a `notes.md`
that lists every difference), `check.js` (C247: the evidence pictures regenerate). Steps: every suite, the full
`npm run check`, one bold-test sentence per picture, and a check that the core files of section 1 are byte-identical
to the base. Acceptance: all suites pass; the differences are listed, none explained away. Escalate if: a difference
is not intended.

**T8. Built copies and leftovers (clerk; S).** Files: none. Steps: `npm run build` twice, then `git status`; search the
diff for personal names, addresses, private paths, keys and tokens. Acceptance: clean. Escalate if: anything is found.

The independent review (another model family, by the owner's choice), the records in `docs/STATE.md` and the ship
decision belong to the orchestrator and the owner.

## 8. Risks, out of scope, and the first thing to verify

- **First: T0's phone figures.** The header on a phone already takes two rows (56 px plus a 48 px tool row, from
  `one-look.css`), and the bar of names comes under it. The band with its blocks may push the first row past 273 px.
  T1 measures this before any owner ruling is asked.
- **The matrix is the hard part.** Up to 8 tick boxes in one row meet A2 only with Q1's ruling. K9's check wants one
  state role on every row, so a row with several characters needs Q3's rule.
- C7's check fails a row that does not touch the one above, so group heads cannot sit between rows of one ledger
  (Lists finding 3). Q4 answers this.
- Long sections (achievement folders, crafting logs) have many groups. Closed chapters numbered past XL read poorly. T0
  counts them, and the mock-ups show the worst case.
- D5 changes what a computer between 701 and about 1,100 px shows with many characters (one at a time, where today it
  shows narrow numbered columns). The 1440 test of eight columns is unaffected.
- `refreshAfter` replaces a row's markup in place. If the ledger's markup changes, a tick can leave the leader, the row
  state or the group count stale. TR-D3 and C246 read them after a tick.
- Reviews by Claude tiers of this work are same-family, not independent.
- **Cannot be tested here:** Firefox, Safari, a real phone, a long press on a real touch screen, a real two-device sync.
- **Out of scope:** what the Tracker counts and how, the data and its refresh, the links engine, the online refresh,
  cloud sync, import, the save, the header, moving app-wide settings out of the Tracker unless Q7 B, the 21 themes,
  the service worker and install path, Home, Settings and Submersibles.

## 9. Owner questions (not decided here)

**Block the build: Q1 to Q5** (all of T3 and T4). **Q6** blocks T6 and sets the pull request's size. **Q7** blocks
T5 only. **Q8** is needed before T4 ends. The mock-ups draw Q1, Q4 and Q5 both ways, so they can be answered from
pictures.

**Q1. The character columns in a row.** The rule allows a row at rest only one main button, its opener and one
stepper. A Tracker row has a tick box for each character (up to 8).
- A. Keep every character's tick box on the row on a computer (one on a phone), as one group that counts as the row's
  control. The rule gets a written exception for Tracker rows only. What happens: the side-by-side view you chose stays.
  Cost: one line in the house rules and a check that counts the group as one. Risk: a row with eight boxes stays busy.
  Fairly sure.
- B. One character at a time at every width, chosen in the band. The other characters show as a small "3 of 8" figure
  with a leader. Every rule holds as written. Cost: the page description "up to eight characters side by side" must
  change. Risk: comparing characters takes a tap. Fairly sure.
- C. Keep things as they are: the matrix keeps its own look inside the new chapters, and the section screens are left
  out of the look-B checks. Cost: none. Risk: the main screen still looks like the old Tracker.
- Recommendation: A.

**Q2. The answer band: its one big figure and its blocks.**
- A. The percentage complete for the characters shown (all of them on a computer, the chosen one on a phone), with
  three blocks: Done, Missing and Not counted. What happens: the band answers "how far am I". Cost: none beyond the plan.
  Risk: on a computer, a combined figure across characters hides who is behind (the columns still show it). Fairly sure.
- B. The number still missing, as the big figure, with the same blocks. It says what is left to do. Risk: large numbers
  on the overview (tens of thousands) read as a wall.
- C. The chosen character's figure at every width, with a character menu in the band. Risk: it goes with Q1 B, and
  with Q1 A it disagrees with the columns.
- D. Keep things as they are: no band. Cost: none. Risk: the Tracker screens cannot pass the band check; the app's
  modules differ.
- Recommendation: A.

**Q3. The colours of a row and of a tick.** The house rule gives each row one state colour. A row has several
characters.
- A. A row is "done" (ink) when every character it applies to has it, "missing" (blue, "next") otherwise, and "not
  counted" (grey, the locked colour) when it is time-limited, unobtainable or unknown. A ticked box is filled in ink, the
  "done" colour. The accent is kept for the one main action. Cost: none beyond the plan. Risk: ticks look less lively.
  Fairly sure.
- B. As A, but ticked boxes stay in the theme's accent, as today. Risk: hundreds of accent boxes compete with the one
  main action (rule A1 reserves the accent).
- C. Keep things as they are: rows have no state colour; the tick is in the accent. Risk: the row check fails on every
  Tracker screen.
- Recommendation: A.

**Q4. Groups inside a section** (Mounts by expansion, quests by zone).
- A. Each group is a closed chapter with its counts at the right, opening to one ledger. An expansion layer becomes a
  small heading between chapters. What happens: it reads like today's closed groups, in the new look. Cost: long
  sections get many numbered chapters. Risk: numerals past XL; T0 counts the worst case. Fairly sure.
- B. One chapter per section, with group heads drawn inside its ledger as sub-heads. Closest to today. Cost: a written
  exception to the one-ledger rule, and a change to its check. Risk: the rule's check is weakened for every module.
- C. Keep things as they are: group heads as today inside the new chapter. Risk: the ledger check fails.
- Recommendation: A.

**Q5. The phone's way round 150 sections.**
- A. A bar at the bottom: Overview, Index, Live, Search. Index opens a sheet with the menus, folders and sections, and
  the percentages. The header's "Index" button goes. Cost: about 56 px at the bottom of the screen. Risk: the first-row
  limit gets tighter (measured in T1). Fairly sure.
- B. Keep the "Index" button in the header, opening the same sheet from the top; no bottom bar. More room. Risk: it
  departs from the rule that a module's views are in a bottom bar on a phone, so it needs a written exception.
- C. Keep things as they are: the slide-in drawer up to 860 px. Risk: the rail and the drawer overlap in the middle
  widths, and the rule is not met.
- Recommendation: A.

**Q6. The 17 Live views.**
- A. In this pull request, after the lists. Cost: about one more large item; a longer review. Risk: a bigger change to
  check at once.
- B. In a second pull request straight after this one. Until then they keep their look inside the new header and
  rail. Cost: a short time with two looks in one module. Risk: little; each review is smaller.
- C. Keep things as they are: Live keeps its look until a later decision.
- Recommendation: B.

**Q7. Tracker settings.** Appearance, Cloud sync and Import and backup are app-wide, but they sit inside the Tracker's
settings (rule F2). The Atelier kept its Appearance for now.
- A. Restyle the dialog with shared parts only, with the same tabs and contents. The move to the main Settings happens
  with the Home and Settings move. Cost: small. Risk: the departure stays for one more step. Fairly sure.
- B. Move the app-wide parts to the main Settings now. Cost: one more item in other pages. Risk: a larger pull request
  that touches Settings and sync wording.
- C. Keep things as they are: the dialog keeps today's look. Risk: one window in the old look.
- Recommendation: A.

**Q8. "Does not apply" on a touch screen.** Today: press and hold a box, or turn on the "does not apply" mode.
- A. Keep both. The mode moves into List options, and the opened row also lists "Does not apply to" with one quiet
  button per character. Cost: small. Risk: little. Fairly sure.
- B. Keep things as they are: press and hold, and the mode, as now (the mode in List options per D8).
- C. Drop press and hold and keep the mode and the opened row. Risk: players used to press and hold lose it.
- Recommendation: A.

**First item to run:** T0, with T1 beside it. T2 may start once T0 is clean.
