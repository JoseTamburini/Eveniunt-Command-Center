# The Tracker move: look B (spec)

Written 2026-12-10, revised the same day after a review (same-family, not independent), revised again the same day
after the owner's rulings on section 9 (message of 2026-12-10), and once more after the owner's second rulings (Q2
amended with an all-characters strip, Q11 A, Q12 A). For one pull request on branch `claude/tracker-look-b`
(one look, step 7 in the owner's order: Lists, Atelier, Tracker, Home and Settings, Submersibles), followed by a second
pull request for Live (Q6 B). This is a plan only. Nothing was built or run.

**Read (first round):** `CLAUDE.md`, `docs/STATE.md`, `docs/design-rules.md`, `docs/atelier-move-spec.md`,
`docs/lists-rebuild-spec.md` sections 9 to 12, the Lists picture notes, `docs/one-look/v3/`, `tracker.html`, most of
`ui.js`, parts of `live.js`, `one-look.css`, `tracker.css` by its breakpoints, `save.js` (1 to 68, 190 to 216),
`model.js` (`newState`), `check.js` 9100 to 9400, `ui.test.js` test names, the data report.
**Read again (review round):** `model.js` 70 to 130 (`validateState`), `storage.js` 1 to 70, `merge.js` (its
settings list), `check.js` 9107 to 9340 (`lookbMeter`, the maps, the screens), `ui.js` 8 to 37, 69 to 125, 519 to 545,
818 to 867, the `data-*` and `settings` uses, `live.js` 6, 35 to 38, 107 to 136, 884 to 901, `tracker.css` (its
radii, breakpoints and grids), `tracker.html`, the built `one-look.css` 74 to 174, `docs/lists-rebuild/tools/shoot.mjs`
(how it reads the meter), and the heads of the `mounts` and `levels` sections in `tracker/data/tracker-data.json`.
**Read for the rulings round:** `docs/atelier-move-spec.md` section 10 (the rulings style), `model.js` 95 to 114,
`merge.js` 1 to 27, `ui.js` 518 to 534 (`soloId`, `applySolo`), 868 to 1067 (`openSettings`, the Counting, Import and
backup tabs, `adoptLoaded`, `deskImport`), 1155 to 1184 (`cloudTab`, `syncCloud`), the `openSettings(` and `#settings`
uses; `tracker/command-center/src/settings.js` by search (its header comment 5 to 9, the Cloud sync card 75 to 76, the
Backups card 87 to 89, Appearance 99 to 101, `makeCode` 154 to 159, `onClick` 260 to 267); the list of `tracker/tests/`.
**Second rulings round:** nothing new was read; only this file was edited. Every new pixel figure below is arithmetic.
**Not verified:** the branch and base commit (no git command was run); the totals of 150 sections and 48,652 entries;
group sizes beyond Mounts; every pixel figure not read from a style sheet (the column widths, the phone band budget and
the strip's cell widths in section 6 are arithmetic, not measurements; T0 and T1 measure them); the band's inner width
at 360 (main and band paddings assumed 12 px each); the wording of the conflict dialog and the Live data files' field
names; **whether the Tracker runs `migrateAliases` when it loads a save** (T0 checks; it decides T5b); **whether the
single-file build can tell it has no Command Center beside it** (T0 checks; Q11 A needs it); **whether cloud sign-in
works at all from the single file** (T0 checks; it decides whether Q13 is asked); how a closed group head shows its
counts on a phone today; which builds embed `model.js` and `merge.js` besides the Tracker (`npm run build` shows it);
what `core.test.js` covers; that the main Settings has a working sign-out (read from its header comment only).

Corrections to the orchestrator's brief: `save.js` keeps the Tracker's section as stored (`checkDoc`, line 213); the
Tracker checks its own fields in `model.js` `validateState`. `one-look.css` has no rail, bottom bar or empty state, so
Lists and the Atelier each draw their own (D7). The next free check id is **C245** (`check.js` has C244 and no C245 to
C249; re-confirmed in the review round, not again now).

## 1. Goal and constraints

- **Goal:** the Tracker's list screens follow look B (`docs/design-rules.md`: C6, C7, C8, T7, K9, P1, P3a, P4, M1, M5,
  M6, A1, A2, A6, A7, F1, S1, S2, E1), measured by checks C197 to C202 once the screens are added to `LOOKB_MOVED`, and
  by new Tracker checks. **What the Tracker does does not change**, except where an owner ruling says so: the band's
  character toggle, which is also the all-characters strip (Q2 as amended), the "Does not apply to" buttons (Q8 A), the
  app-wide settings moving to the main Settings on the published site (Q7 B, Q11 A, Q12 A), and the "Keep the game's
  order" fix (Q10 B).
- **No save change.** `tracker/src/core/save.js` and the Tracker's core (`model.js`, `storage.js`, `merge.js`,
  `codec.js`, `cloud.js`, `links.js`, `importer.js`, `ffxivcollect.js`) are not edited in this move. **One written
  exception (Q10 B):** `model.js` keeps `gameOrder` in `validateState` and `merge.js` adds it to its settings list
  (item T2b, its own commits). Nothing else in the core changes; `save.js` stays byte-identical. Any other item that
  needs a core file stops and escalates.
- Offline-first, public, published on GitHub Pages from `main`. `tracker/dist/eveniunt-tracker.html` keeps working from
  `file://` with no outside request. The app never reads or automates the game and never invents game data; a count it
  does not have reads as unknown (S5).
- **Kept by earlier owner rules:** up to eight characters side by side on a computer; one at a time on a phone, picked
  from a bar of names (2026-11-10; the bar is now the band's strip, at the top of the band, Q2); lists open with groups
  closed; a tap outside closes a window, except the rescue of unreadable data; links only add ticks, with Undo; "Make a
  list from what is missing" (TL-1 to TL-5); the 21 themes and Appearance settings (their place moves on the site, Q7 B,
  Q11 A); the header's tool slot (search, clock, sync state, "Tracker settings"); the five menus (Character, Duty, Logs,
  Travel, Social) in the game's order.
- **Hooks that tests and checks read stay**, unless the item that changes one changes its test in the same commit.
  Ids and objects: `window.__tracker`, `#q`, `#page`, `#side`, `#dlg`, `#toast`, `#tip`, `#clock`, `#sync-state`,
  `#find`, `#ledger`, `#lh`, `#charbar`, `#start-setup`, `#go`, `#nchars`, `#load-backup`. Classes: `.lr`, `.lh`,
  `.er`, `.er.x`, `.c`, `.c0`, `.nm`, `.tk`, `.tk.on`, `.tk.na`, `.lvl`, `.det`, `.lgroup`, `.lgroup.folded`, `.gh`,
  `.gx`, `.pill`, `.nav-link`, `.nav-folder`, `.home`, `.side`, `.ov-table`, `.fr`, `.toast-btn`, `.empty-start`,
  `.dlg-x`, `.lv-star`, `.lv-tick`. **Every `data-*` attribute written by `ui.js` or `live.js` at the base commit**
  (found by searching both files for `data-[a-z-]+`): in `ui.js` `act`, `key`, `id`, `live-view`, `det`, `x`, `xauto`,
  `k`, `c`, `open`, `mklist`, `g`, `fold`, `gc`, `gk`, `solo`, `filter`, `openall`, `showx`, `mode`, `xfold`, `close`,
  `name`, `cls`, `gcs`, `tab`, `tab-go`, `cname`, `lode`, `ccls`, `cgc`, `count`, `file`, `im`, `all`, `pick`, `v`,
  `handover`, `handover-ok`, `install`, `cc-back`; in `live.js` `live`, `live-view`, `et`, `lt`, `at`, `k`, `watch`,
  `ltick`, `live-zone`, `live-el`, `notify`, `notify-perm`, `notify-test`, `notify-gate`, `dl`, `isle`, `isle-pop`,
  `isle-sup`, `isle-reset`, `hpt`, `hpt-clear`, `hex`, `hmaint`, `hkill`, `hkill-at`, `hkill-clear`, `hmap`, `hboss`,
  `hboss-clear`, `hworld`, `mb`, `mbadd`, `mb-done`, `mbrefresh`, `mbq`, `mbrow`, `mbqty`, `mbdel`. More than 100 lines of
  `ui.test.js` select the class hooks; that is why D6 adds classes instead of renaming. The ids `#save-backup`,
  `#load-file`, `#make-code`, `#code`, `#copy-code`, `#read-code`, `#sync-now`, `#sync-in`, `#sync-out` leave the
  published Tracker with their tabs (T5b), and their tests move with them in the same commit; per Q11 A the single-file
  build keeps `#save-backup`, `#load-file`, `#make-code`, `#code`, `#copy-code` and `#read-code`, and its tests keep them.

## 2. Decisions (rejected alternatives after "Not:")

- **D1 Safety tests first, on today's markup; the look after, behind the mock-up gate.** Not: restyling first.
- **D2 No save edit; T7 checks the core files are byte-identical to the base, except the two Q10 lines** in `model.js`
  and `merge.js` (and their comments). Not: storing new view state in the save.
- **D3 The device record `eveniunt-tracker-ui` keeps its keys** (`theme`, `look`, `ui.view`, `sec`, `filter`, `folded`,
  `open`, `mode`, `showX`, `live`, `solo`). Sheet and Index state stay in memory. Not: new stored keys (an older tab drops them).
- **D4 One breakpoint, 700/701 px.** From 701 px the side menu is the rail (M1); up to 700 px the bottom bar and the
  Index sheet (Q5 A). Today the drawer runs up to 860 px (`tracker.css` 149). Not: keeping 860.
- **D5 A tick column is never narrower than 36 px (A6); per Q9 A the name column narrows from 170 to 120 px below about
  1,100 px** so eight columns stay at least 36 px from 701 px. `colWidth` (ui.js 537) loses its 26 px floor. Not: one
  character at a time at middle widths (Q9 B), or the 26 px floor.
- **D6 Shared parts only from `one-look.css` (M6); the Tracker's own layout classes start with `tr-`** (none exist; `tm-`
  is taken by Live's timer rows, `tracker.css` 271). Added beside the hooks of section 1. Not: renaming hooks.
- **D7 The rail, the bottom bar and the Index sheet are the Tracker's own layout**, as Lists and the Atelier did. Not: a
  shared rail in `one-look.css` (touches every page and drift check C196).
- **D8 The list toolbar:** the find box is the purpose field (F1); All, Missing, Done are an `ol-seg` (A5); Open all,
  Close all, "Show not counted" and Mark "does not apply" go into one "List options" control (F1, A2); a changed view is
  written in the band's state line (F6); the mode's help sentence is said once, in List options (W2). Not: every control at rest.
- **D9 The toast becomes the status line** (S1, S2): one line, an accent edge, Undo as a text link (`ol-btn-q`), above
  the bottom bar on a phone. Timings stay (2.6 s; 8 s with Undo). Not: the bordered Undo button.
- **D10 Drawn stroked icons replace `✓ ▾ ★ ☆ × ⤓ ⌂`** (M5), with words beside any icon that navigates. Not: Unicode symbols.
- **D11 The no-characters page becomes the full empty state** (E1), checked by C246, not by C197 to C202; it has no band
  and no strip. Not: a lone section, or a band with an invented figure.
- **D12 The header stays as built in step 2, minus its "Index" button** (Q5 A: Index moves to the bottom bar). Not:
  moving search into the page.
- **D13 No new public claim.** The page description ("up to eight characters side by side") and About stay (Q1 A, Q9 A
  keep them true). The settings wording that changes (T5b) only says where a setting now lives. Not: a sentence about the move.
- **D14 Rules first, owner second** (section 9 holds the rulings). Not: deciding a departure.
- **D15 The character toggle and the all-characters strip are one control (Q2 as amended):** the existing bar of names
  (`#charbar`, `data-solo` buttons), moved to the top of the band and shown at every width; **each button shows the
  character's name and that character's percent for the screen**, so every character's figure is in view at all times
  and one tap on it chooses that character. It writes only the existing `ui.solo` key. On a phone the same tap also picks
  the one column shown (as today); on a computer it picks only the band's character (huge figure, blocks, state line) and
  marks that character's column head; every column stays. Not: a separate strip beside the toggle (a second row, about
  44 px more on a phone, over P3a); a menu (a tap more, and hides the others); a new stored key.
- **D19 The strip's two forms.** From 701 px: one line per button, name then percent, 40 px high; if the names are wider
  than the band it scrolls inside itself (the columns below still show every character). Up to 700 px: **one equal cell
  per character, all in view with no scrolling** (eight at 360 = about 39 px each, arithmetic), the name shortened with
  an ellipsis over the percent, 40 px high; the shown column's head carries the full name. Not: a scrolling row on a
  phone (characters leave view, against "at all times"); initials only (two characters can share them).
- **D20 Other characters on a phone, per row and per group.** A phone row keeps one tick box (eight 40 px boxes and a
  name do not fit 360 px). Opening a row (its existing opener) lists every character's state in words ("Done",
  "Missing", "Does not apply") beside that character's "Does not apply to" button (Q8 A); it adds no write. A closed
  group head on a phone shows the shown character's `d/n`; another character's is one tap away on the strip. Not: eight
  boxes per phone row; eight `d/n` figures per phone group head (320 px of 40 px figures plus the numeral and title).
- **D16 The `gameOrder` fix goes in first and alone** (T2b, before any look commit), so the reviewer can read the data
  change apart from the look. Not: mixing it into a look commit.
- **D17 Q7 B moves only what the main Settings can already do or needs no Tracker data, and only on the published site
  (Q11 A, Q12 A):** the Appearance and Cloud sync tabs leave the published Tracker (the main Settings already has the full
  Appearance panel and Cloud sync, settings.js 75 and 99 to 101); loading a backup file and loading a transfer code join
  the main Settings' Backups card (saving both is already there, settings.js 87 to 89). The desktop-app import (it needs
  `IDX`, `MAP`, `LX` in `deskImport`), the move record and "Erase everything" stay in the Tracker, in a tab named
  "Desktop-app import" (Q12 A). **The single-file build keeps its Appearance and Import and backup tabs as today**
  (Q11 A), told apart by the build difference T0 (b) finds. Not: moving the desktop-app import (the main Settings would
  have to load 48,652 entries); removing the tabs from the single file (Q11 B).
- **D18 Live keeps its look inside the new header, rail and bottom bar in this pull request (Q6 B)**; it is reachable,
  works and keeps its tests, and is not in `LOOKB_MOVED`. Its move is the second pull request. Not: Live in this pull request.

## 3. The Tracker today

One page. `render()` (ui.js 502) draws the side menu, then one view, into `#page`. Ticks update rows in place
(`refreshAfter`, 630).

| Screen or state | Where | Notes |
| --- | --- | --- |
| Header tools: Index (up to 860 px), "Search everything", clock (opens Weather), sync state, "Tracker settings" | `tracker.html` 13 to 19 | shared header since step 2 |
| Side menu: Overview, Live (5 folders, 17 views), 5 menus, folders, sections with a percentage | `renderSide` 173 | 232 px sticky column; a drawer up to 860 px |
| Overview: folder by character, with meters, "Everything" row, achievement points | `renderHome` 543 | `p-head` with an `h2` |
| Section: kicker, title, note, "N entries · M not counted" | `renderSection` 571 | |
| Toolbar: find, All / Missing / Done, Open all, Close all, Show not counted, Mark "does not apply" and help | `toolbarHtml` 561 | all at rest |
| Ledger: column heads with each character's percentage; expansion heads; group heads whose `d/n` count ticks or clears the group (confirm above 25, Undo) | `renderLedger` 588; `groupHtml` 477 | groups closed (`OPENG`) |
| Entry row: name, twin hint, patch, "not counted" pill, one tick box per character | `rowHtml` 272 | click: done; right click or 550 ms press: does not apply |
| Opened row: how to obtain, steps, facts, "Ticking it also ticks", "Does not apply to" (text only, ui.js 265), Status, market line, watch star | `detailHtml` 220 | |
| Level sections: a number field per character (0 to 9999) | `rowHtml` 276 | updates in place, keeps focus |
| Global search: by list, first 60 per list | `renderSearch` 611 | |
| Phone: one character, bar of names (`#charbar`, `ui.solo`) | `applySolo` 519 | up to 700 px with 2 or more characters |
| No characters; setup dialog | `noCharsPage` 818; `setupDialog` 836 | "Load a backup or import saves instead" opens Import and backup (856) |
| Settings: Characters, Counting, Import and backup, Online refresh, Cloud sync, Appearance, About | `openSettings` 868 | one dialog, tabs; `#settings` in the address opens Import and backup (1284) |
| Fill links, online questions, "Your devices disagree", unreadable save, move problem | 924; 1114; 1133; 1294; 1303 | the rescue cannot be closed |
| Toast, toast with Undo | `toast` 45; `toastAction` 46 | `role="status"` already |
| Live: 17 views, `liveHead` and own layouts, selects at rest | `live.js`; `LIVE_RENDER` 837 | Weather is a Live view |

The main Settings (`tracker/command-center/src/settings.js`) already has Cloud sync (sign in, sync now), Backups
(save a backup file, make a transfer code, and a link "Open the Tracker's Settings" for loading) and the full
Appearance panel. Its wording sends players to the Tracker's Settings to load a backup or a code (lines 88, 159).

**Already look B:** the header, wordmark, themes. **Not yet:** no band (C8); `p-head`/`h2` instead of chapters (C6);
grid rows with no ledger rule or leaders (C7); accent tick with a Unicode check (K9, M5); corners of 3 to 12 px and
999 px pills (M2); group-head counts 28 px high (A6); columns down to 26 px (A6); every option at rest (F1); toast with
a bordered button (S1); drawer to 860 px, no bottom bar (M1).

## 4. The target in look B

One idea (C1): **a ledger of everything a player can complete, read across their characters.**

- **Band** (`ol-slab`, every list screen: Overview, sections, levels, search): at its top the **strip** (D15, D19): one
  button per character with its name and its percent for this screen, always in view on a phone, the pressed one
  chosen (with one character, its name and percent as plain text, no button); kicker = menu and folder; name =
  section; **huge figure = the percent complete of the chosen character** (search: the number of matching entries);
  blocks Done, Missing, Not counted for that character; state line per D8. There is no figure that merges characters;
  every character's own figure is in the strip. **Chapters:** Overview one per menu; a section one per group (Q4 A), each
  closed head with its `d/n` counts at the right (every character's on a computer, the shown character's on a phone,
  D20); every `h2` in `main` is in an `ol-chap` (C6).
- **Rows** (Q1 A): name in the body face; patch and twin hint as facts; "not counted" as the row's state (no pill); every
  character's tick box on a computer, one on a phone, counted as one group (written exception to A2, checked as one);
  from 701 px a dotted leader before a figure where the row has one (level and overview rows); on a phone the figure
  under the name. **Row state (Q3 A):** done (ink) when every character it applies to has it, missing (blue) otherwise,
  not counted (grey, hatched) when time-limited, unobtainable or unknown; a level row is done when every character is at
  the cap. A ticked box is filled in ink; the accent stays for the one main action. **Opened (Q8 A):** today's details in
  shared forms; Status one quiet button; "Does not apply to" gains one quiet button per character, each beside that
  character's state in words (D20); press and hold and the mode stay (the mode inside List options).
- **Navigation:** from 701 px the rail (today's menu, percentages as `ol-ix` lines). Up to 700 px a bottom bar
  (Overview, Index, Live, Search); Index opens a sheet with menus, folders, lists and percents (Q5 A).
- **Sheets** (A7): shared fields and buttons, one primary, closed by button, outside tap and Escape, except the rescue.
  **Tracker settings on the published site** (Q7 B, Q12 A) keeps Characters, Counting, Desktop-app import (with the move
  record and "Erase everything"), Online refresh, About, and one line with a link: "Appearance, cloud sync and backups are
  in the Command Center's Settings." **In the single-file build** (Q11 A) it keeps Appearance and Import and backup as
  today (in shared parts), with no link to a main Settings; Cloud sync leaves it too unless Q13 says otherwise.
  **Notices:** the status line (D9). **Empty:** E1 for no characters; E2 for "Nothing to show" and "No entry has that name".
- **Live (Q6 B):** today's Live views inside the new header, rail and bottom bar; no band, no strip, in this pull request.
- **Widths:** 1101 px and up (drawn at 1440): rail, band, chapters, up to 8 columns of at least 36 px, rows at most 64 px,
  8 in view (P4). 701 to 1100 px: rail, name column 120 to 170 px, 8 columns of at least 36 px, no sideways scroll
  (Q9 A). Up to 700 px (drawn at 360): band with the strip and blocks, one column, status line above the bottom bar,
  first row at most 273 px under the header and 3 rows in view (P3a). If T1 measures more than 273 px, the builder first
  applies section 6's two fallbacks (no rule changes); if still over, the figure goes to the owner before T3, with every option.
- **Purpose fields at rest (F1):** "Search everything", the find box, level fields, fields inside sheets.

## 5. Data safety

- **The shared save:** `chars`, and the Tracker's section `modules.tracker` = `ticks`, `excl`, `vals`, `avail`,
  `settings`. `validateState` (model.js 101) keeps five settings today: `countLimited`, `countGone`, `countUnknown`,
  `links`, `gold`; after T2b also `gameOrder`. This device's sync bookkeeping (`fc`, `drive`, `backupAt`) is in
  `device.tracker.sync` (storage.js 35). The app tag stays readable. **This move adds no field, removes nothing, renames
  nothing and reinterprets nothing**; `gameOrder` is already written by the switch (ui.js 917, 949) and now stops being
  dropped. `save.js` is not edited (its `checkDoc` already keeps the section as stored), so no build changes because of it.
- **Finding F1, fixed in this move (Q10 B):** the "Keep the game's order" switch writes `settings.gameOrder`, but
  `validateState` drops it on every load (model.js 101) and `merge.js` 10 leaves it out, so it resets on reload or when
  another window's save arrives, and never syncs. Fix: `gameOrder: s.gameOrder === true` in model.js 101, and
  `'gameOrder'` in merge.js 10. **Older tabs:** a Tracker (or any build embedding the old `model.js`) still open from
  before the fix drops `gameOrder` again when it saves; the player sees the switch off once, nothing else is lost. A
  cloud copy written by an older build has no `gameOrder` key; the three-way merge then reads the newer side's value as a
  one-side change and keeps it.
- **The writes stay the same, at the same moments:** a tick, a clear, a "does not apply" mark (now also from the opened
  row's buttons, Q8 A, through the same `ET` call as press and hold), a value on `change`, an availability choice, a
  group tick, Undo, a Settings change (`save()` 655 and ui.js 949), and the tick on a Live view (`data-ltick`, live.js
  896). Opening, folding, filtering, navigating, the strip and the bar of names write only the device record (D3). The
  strip's percents and the opened row's state words are read from the state already held; they write nothing.
- **Writes that change place (Q7 B, published site only):** loading a backup file and loading a transfer code move from
  the published Tracker (`adoptLoaded`, ui.js 1016) to the main Settings; the single-file build keeps them where they are
  (Q11 A). The loaded copy must be written exactly as `adoptLoaded` does: the cloud base is forgotten while the file id
  is kept (`drive.base = null`), `backupAt` is kept, a module section the file carries replaces this device's and one it
  lacks stays, the move record (`moved`) stays, and the player confirms the replacement first. `adoptLoaded` also runs
  `migrateAliases(IDX, ST)`, which needs the Tracker's data: T0 checks that the Tracker runs it on every load; if it does
  not, T5b stops and escalates (no core change to make it so).
- **Tests kept, unchanged in what they assert** (`ui.test.js`): "ticking, the X availability switch both ways…", "left
  click marks done, right click…", "group header ticks a whole group…", "clearing a whole group…", "links: …",
  "desktop-app import…", "transfer code round trip…" (kept on the single-file build, and copied to the main Settings in
  T5b, same assertions), "saved data that cannot be read…", "two windows of the tracker…", "two windows ticking within
  the same moment…", "catch-up…", "gate 1C…", "red team…", "first run: a tap outside…", TL-1 to TL-5. Only selectors and
  the page they open may change, in the commit that changes the markup.
- **Tests added in T2** (each seen failing on a broken copy made by a test-only switch):
  - **TR-D1:** a fixture save written by the base build (two characters; ticks, exclusions, values, availability
    choices; the five kept settings each set away from its default; a `device.tracker.sync` with a `backupAt`) loads in
    the new build with every one of those fields equal, and one tick round-trips.
  - **TR-D2:** opening, folding, filtering, Open all, List options, rail, bottom bar and Index navigation, the strip and
    the bar of names leave the save's revision unchanged; the device record keeps exactly D3's keys.
  - **TR-D3:** at 360 and 1440, real taps: a tick, a clear, a press-and-hold "does not apply", a group tick with Undo
    through the status line, a level typed then Tab, and one Live tick. The save holds each; the level field keeps focus
    and text while another window's save arrives.
- **Tests added in T2b (Q10 B),** seen failing on the base code first (the fault is real, no broken copy needed):
  **TR-G1** `validateState` keeps `gameOrder: true` and reads a missing one as `false`; **TR-G2** the merge takes a
  one-side `gameOrder` change, makes a conflict when both sides changed it differently, and keeps the newer side's value
  against a copy with no `gameOrder` key (an older build's); **TR-G3** (`ui.test.js`) the switch stays on after a reload
  and after another window's save arrives; **TR-G4** compatibility: a save with `gameOrder: true` passed through the
  base build's `validateState` (kept in the test as a copy of today's line 101) keeps every other field equal, so an
  older tab costs only that one switch.
- **Tests added in T5b (Q7 B, Q11 A, Q12 A):** **TR-S1** loading a backup file in the main Settings, then opening the
  Tracker, gives every field equal to loading the same file in the base Tracker (TR-D1's fixture), with `drive.fileId`
  kept, `drive.base` null, `backupAt` kept, an absent module section kept and `moved` kept; **TR-S2** a transfer code made
  in the Tracker's old place (base build) loads in the main Settings with every field equal; **TR-S3** cancelling either
  confirmation writes nothing (revision unchanged); **TR-S4** a theme chosen in the main Settings shows in an open
  Tracker tab and the published Tracker writes no `theme` itself any more; **TR-S5** the Tracker still syncs by itself
  when signed in (the automatic sync is not part of the move), and its sync-state words point to the Command Center's
  Settings; **TR-S6** the single-file build still shows Appearance and Import and backup, saves and loads a backup file
  and a code as today (same assertions as the kept tests), and shows no link to a main Settings; the published Tracker
  shows neither tab.
- **Left alone:** the open question in `docs/STATE.md` (a sync with no characters may replace unsynced changes of
  other modules).

## 6. Mock-ups for the owner (the gate before T3)

Written for a builder who has seen nothing else. Model to copy: `docs/lists-rebuild/tools/` (`make-mock.mjs`,
`shoot.mjs`, `notes.mjs`). **Only the chosen options are drawn** (Q1 A, Q2 as amended, Q3 A, Q4 A, Q5 A, Q7 B, Q8 A,
Q9 A, Q11 A, Q12 A). The pictures are for the owner to approve the look; they no longer choose between options.

**Files.** `docs/tracker-move/tools/make-mock.mjs` writes `docs/tracker-move/mockups/<page>.html` and the style sheet
**`docs/tracker-move/mockups/tracker-mock.css`**; every class it defines starts with **`tr-`**. `shoot.mjs` writes
`docs/tracker-move/pictures/<page>-<width>-<theme>-<mode>.png` and `pictures/measures.json`; `notes.mjs` writes
`pictures/notes.md` (one line per picture: the figures and one bold-test sentence: what a player sees first). Pages are
static (no script but `look.js`), and load, by relative path, `tracker/command-center/site/fonts.css`, `shared.css`,
`one-look.css`, `look.js`, then `tracker-mock.css`. No outside request.

**Every page has:** the header copied as-is from `tracker/site/index.html` (the element with class `ol-hdr`), with its
"Index" button removed (Q5 A); `<main>`; the foot "Mock-up. Figures are examples. This app reads nothing from the game."
Shared parts only from `one-look.css`: `ol-slab` (band; inner `ol-kick`, `h1`, `ol-sl-ans ol-blocks`), `ol-sb` with one
role class (`ol-r-slab` Done, `ol-r-out` Missing, `ol-r-locked ol-hatch` Not counted; `<b>` number, `<i>` word; `ol-sm`
= 44 px on a phone), `ol-chap-wrap` > `ol-chap` (`ol-num` Roman numeral, `h2`, `ol-sum` with `ol-fig` figures,
`ol-closed` when closed, `ol-chev`), `ol-ix` (`ol-name`, `ol-lead`, `ol-val`), `ol-fld`, `ol-chk`, `ol-seg`, `ol-btn-p`,
`ol-btn-2`, `ol-btn-q`, `ol-fig`. Tracker classes (`tr-`): `tr-rail`, `tr-ledger` (2 px solid outer rule), `tr-row`
(rows touch; 1 px dashed top rule from the second row; no side borders; exactly one `ol-r-*` role class per Q3 A),
`tr-name`, `tr-facts`, `tr-ticks` (the tick group), `tr-tick` (a 40 × 40 px button with `aria-pressed`, drawing a
20 px square: empty = 2 px `--ink-3` outline; ticked = `--ink` fill with a stroked check in `--paper`; "does not apply"
= a 12 × 2 px dash), `tr-fig` (IBM Plex Mono 600, 17 px; holds `ol-fig` per character), `tr-lead` (at least 24 px
wide, `background: var(--leader)`), `tr-huge` (`<b>` inside: Big Shoulders Display 900, 96 px from 701 px, 52 px at
360), `tr-who` (the strip, below), `tr-who-name` and `tr-who-pct` (its two parts), `tr-colhead-on` (the chosen
character's column head), `tr-states` (the opened row's per-character states, D20), `tr-bottombar`, `tr-sheet`,
`tr-status`, `tr-empty`. Corners 0 everywhere (M2). Icons are inline stroked SVG.

**The strip (`tr-who`, Q2 as amended, D15, D19), on every page with a band.** The first thing inside `ol-slab`, above
the kicker, with `id="charbar"` and `aria-label="Characters"`: one button per character, each `data-solo="<id>"` with
`aria-pressed`, holding `tr-who-name` (the name, body face) and `tr-who-pct` (`ol-fig`, IBM Plex Mono 600: that
character's percent for this screen, computed from the fixture; on search, the percent done of the matching entries).
Each button's `aria-label` is "<full name>, <n> percent". Pressed: the name in `--ink` 600 with a 3 px `--ink` underline
under the whole button; others `--ink-2` 400, no border (no accent: it is a choice, not the main action). With one
character: its name and percent as plain text, no button, same height.
- **From 701 px:** one line per button, name 15 px then percent 15 px, 8 px apart; 40 px high (above A6's 36 px),
  padding 0 12 px. The row never wraps: when the buttons are wider than the band it scrolls sideways **inside itself**
  (`overflow-x: auto`), the pressed one scrolled into view; the page never scrolls sideways (P1). Every column below
  stays and the pressed character's column head is marked (`tr-colhead-on`: 2 px `--ink` underline,
  `aria-current="true"`), so the band, the strip and the columns agree.
- **Up to 700 px:** a grid of equal cells, `grid-template-columns: repeat(n, 1fr)`, no gap, **every cell in view with
  no scrolling**. Each cell is two lines: the name 12 px (line 14 px), one line, ellipsis; under it the percent 15 px
  (line 18 px), 13 px when there are six or more characters; padding 4 px; 40 px high. At 360 with eight characters each
  cell is about 39 px wide (band inner width about 312 px, assuming 12 px main and band paddings; arithmetic), enough
  for "100%" at 13 px (four Plex Mono figures, about 31 px) with the name cut to about four letters. The same tap picks
  the one column shown, whose head carries the full name; there is no separate bar under the band.
- Keyboard: each cell is a button in tab order (Enter or Space). Draw the first character pressed on every page.

**Phone band at 360 (within P3a, estimates for T1 to measure):** padding 12 px; `tr-who` row 44 px (40 px cells and
4 px under the underline: the same height as the name-only toggle of the first ruling, so the strip costs nothing extra);
8 px; one row of 52 px holding `tr-huge` at the left and, at its right, the kicker (12 px) over the name (`h1`, 22 px,
one line, ellipsis); 8 px; blocks 44 px; padding 12 px = **about 180 px**. Then the toolbar (find field 40 px and 8 px)
and chapter I's open head (44 px): the first row would start **about 272 px** under the header, 1 px inside 273. **By
arithmetic no exception to P3a is needed**, but the margin is too thin to trust. T1 measures it with two and with eight
characters. If over 273 px, the builder applies, in order and re-measuring after each: (1) band padding 12 to 8 px
(saves 8 px); (2) the two 8 px gaps inside the band to 4 px (saves 8 px). Neither changes a rule. If still over, the
figure goes to the owner before T3 with every option, including an exception.

**Meter map (used by `shoot.mjs` and by `check.js` in T4): `TR_MAP = { ledger: '.tr-ledger', row: '.tr-row', fig:
'.tr-fig', lead: '.tr-lead', huge: '.tr-huge > b' }`.**

**Sizes.** 1440: rail 232 px plus 32 px gap; band top at most 24 px under the header, at least 120 px high, `tr-who`
row 40 px at its top; open chapter head 64 px, closed 48 px; entry row 44 px; name column at least 260 px; tick column
48 px. 720 and 1024: name column 120 px (720) to 170 px (1024 and up, if the columns allow), every tick column at least
36 px. 360: header as copied; band as above; chapter heads 44 px; entry row 48 px with one `tr-tick`; bottom bar 56 px,
fixed, four items (Overview, Index, Live, Search) 40 px high each with icon and word; the page ends above it.

**Fixture.** Names and totals from `tracker/data/tracker-data.json` (`sections[]` with `id`, `t` title, `area`, `g[]`
groups with `t` and `e[]` entries; entry `n` name, `p` patch, `src[]` how to obtain; level entries have `val` and
`max`). Menus and folders: copy the `TREE` list from `tracker/src/app/ui.js` lines 69 to 103 (five menus; a folder lists
section ids or an id prefix); a folder's total is the entry count of its sections. Characters: Tamsin Reed and Joss
Marlowe; the eight-character pages add Aubrey Vance, Corin Hale, Mira Solace, Edda Thorn, Kael Brightwater, Nell Ashdown
(invented). Example completion per character, in that order: 80, 45, 70, 30, 95, 10, 60, 50 percent. Entry `j`
(0-based, in data order within its section) is ticked for character `i` when `(j * 7 + i * 3) % 100 < pct[i]`. Levels:
character `i`, entry `j`: 100 if `(i + j) % 3 == 0`, else `100 - ((j * 13 + i * 29) % 60)`. "Not counted": the third
entry of each open group, drawn as marked unobtainable by the player (a player choice, not a game fact). Overview
folder figures: the same rule over each folder's entries. Band and strip figures are computed from these examples,
never typed.

**How each measure is taken** (all in `shoot.mjs`, per picture, into `measures.json`):
- **C6, C7, C8, T7, K9, P3a:** `lookbMeter` from `tracker/command-center/check.js`, read at run time as Lists does
  (`shoot.mjs` lines 25 to 27: the text between `const lookbMeter = ` and `\n    let lookbRun = null;`, trailing `;`
  removed), run in the page with `TR_MAP`. Record each rule's violation list; zero = pass.
- **P1:** at 360, `document.documentElement.scrollWidth <= innerWidth`, with eight characters in `tr-who`.
- **Strip (Q2):** per picture, `tr-who`'s height (at most 44 px at 360, 40 px from 701); every button at least 40 px
  high and its width; **at 360, every cell's box wholly inside the band and `scrollWidth == clientWidth` (nothing hidden)
  with two and with eight characters**; whether `tr-who-pct` is clipped (`scrollWidth > clientWidth`) in any cell; from
  701, whether the strip scrolls inside itself while the page does not; each cell's percent against the figure the
  fixture gives; the band's height; the first row's top at 360 (two and eight characters).
- **P4:** at 1440 × 1000, every visible `.tr-row` at most 64 px high, and at least 8 `.tr-row` wholly between the
  header's bottom and 1000 px.
- **A2:** per visible `.tr-row` at 1440 and 360, count visible `button, a[href], input, select, [role=button]` at rest
  (outside an opened area `.tr-more`), counting a whole `.tr-ticks` group as one; record both counts. Pass (Q1 A): at
  most the tick group, one opener, one stepper; at most 2 bordered buttons side by side.
- **A6:** every visible `button, a[href], input, select, summary, [role=button]`: bounding box at least 36 × 36 px at
  1440, 1024 and 720, at least 40 px high at 360; a phone sheet's main action 48 px high and full width. List each
  failure with its text and size. Also each tick column's width at 720 and 1024 with eight characters.
- **P2 (section-open only):** at 360, the opened row at most 360 px high.

**Shots.** Every page at 1440 × 1000, default theme (no stored theme), light; and at 360 × 800, Azure Dragoon dark
(localStorage `eveniunt-tracker-ui` = `{"theme":"dark","look":{"shared":{"theme":"azure-dragoon"}}}`, as `check.js`
line 9183). `overview`, `section` and `phone-index` also at 1024 × 800 light; `section-8-mid` at 720 × 900 and
1024 × 800 light; `section-8-phone` at 360 × 800 and 390 × 844 only.

**Pages** (one block each):
- **`overview`** — band: strip, kicker "Tracker", name "Overview", huge = the pressed character's percent over all
  counted entries, blocks Done / Missing / Not counted for that character; five chapters I Character, II Duty, III
  Logs, IV Travel, V Social, all open; each a `tr-ledger` with one `tr-row` per folder: folder name, `tr-lead`, `tr-fig`
  with one `ol-fig` percent per character (the pressed character's under `tr-colhead-on`). Row role: `ol-r-slab` if every
  character is at 100, else `ol-r-out`. Measures: all but P2.
- **`section`** — Mounts. Band: strip, kicker "Character · Collections", name "Mounts", huge and blocks for the pressed
  character. Toolbar under the band: find field (`ol-fld`, 40 px, "Find in Mounts"), `ol-seg` All / Missing / Done (All
  pressed), `ol-btn-2` "List options". Six chapters, I to VI, one per group (A Realm Reborn … Dawntrail); each closed
  head's `ol-sum` holds one `ol-fig` button "d/n" per character from 701 px, the pressed character's only at 360 (D20)
  (40 × 40 at least). Chapter I open: name, facts (patch), `tr-ticks`. No expansion layer is drawn (say so in
  `notes.md`). Measures: all but P2.
- **`section-open`** — as `section`; the first row of chapter I opened (`.tr-more`): "How to obtain" (its `src` lines),
  patch, "Status" as one `ol-btn-q`, and `tr-states`: one line per character, its name, its state in words ("Done",
  "Missing", "Does not apply") from the fixture, and its "Does not apply to" `ol-btn-q` (Q8 A, D20). The third row drawn
  not counted (`ol-r-locked`, words "Not counted: you marked it unobtainable"). Measures: all, and P2 (at 360 with two
  characters; also record the opened row's height with eight).
- **`section-8`** — Mounts, eight characters, at 1440: eight `tr-tick` per row; the strip holds eight names and percents
  (it fits at 1440 or scrolls inside itself). Measures: all but P2.
- **`section-8-mid`** — the same at 720 and 1024 (Q9 A): name column 120 px at 720, eight columns of at least 36 px,
  long names wrapping to two lines; the strip scrolls inside itself if needed. Measures: A6, A2, the strip, the column
  widths, the tallest row.
- **`section-8-phone`** — Mounts, eight characters, at 360 and 390: the strip as eight equal cells, all in view, the
  third character (Aubrey Vance) pressed to show a column other than the first; one tick column whose head reads
  "Aubrey Vance"; chapter I open. Measures: P1, P3a, the strip, A6, A2.
- **`levels`** — Classes and Jobs. Chapters one per group (Tank … Disciples of the Land), chapter I open. Row: job name,
  `tr-lead`, `tr-fig` with one level field per character (`ol-fld`, input `ol-fig` 17 px, 40 px high, digits only). Row
  `ol-r-slab` when every character is at `max`, else `ol-r-out`. Band: strip (each percent = jobs at the cap); huge = the
  pressed character's percent of jobs at the cap.
- **`search`** — band: strip (each percent = done among the matching entries), kicker "Search everything", name the word
  `chocobo` in quotes, huge = number of entries whose name contains it (case-insensitive, computed from the data), blocks
  Done / Missing for the pressed character. One chapter per section with results, in data order, the first three open,
  at most 60 rows each.
- **`options`** — `section` with "List options" opened as a small panel under its button: Open all, Close all
  (`ol-btn-q`), "Show not counted" (`ol-chk`, on), Mark "does not apply" (`ol-chk`, on) with its one help sentence. The
  band's state line reads "Marking 'does not apply' · Not counted shown".
- **`phone-index`** — 360 and 1024 shots: a `tr-sheet` from the bottom bar's "Index": the five menus as small headings
  (`h3`, not `h2`), each folder an `ol-ix` (40 px high) with its percent for the pressed character, a "Close" button 40 px.
- **`empty`** — E1, no characters, no band, no strip. `tr-empty`: kicker "Tracker", display headline "No characters
  yet" (not an `h2`), one sentence, three numbered steps (Add your characters; choose what counts; tick what you have),
  one `ol-btn-p` "Set up characters", one `ol-btn-q` "Open the Command Center's Settings", a decoration panel with
  `aria-hidden="true"` that shows no figure. Measures: P1, A6 and an E1 list. Not measured by `lookbMeter`.
- **`setup`** — `tr-sheet` over `empty`: title "Welcome to the Eveniunt Tracker", "How many characters" (`ol-fld`
  select, 2), two character rows (name, starting class, Grand Company as `ol-fld`), one `ol-btn-p` "Start tracking", one
  `ol-btn-q` "Load a backup or import saves instead", a "Close" button. Measures: P1, A6.
- **`settings`** — Q7 B, Q12 A, the published site. `tr-sheet` "Tracker settings": tabs as `ol-seg` (Characters,
  Counting, Desktop-app import, Online refresh, About; Characters pressed), the two characters' rows (name, Lodestone
  number, starting class, Grand Company), the line "Appearance, cloud sync and backups are in the Command Center's
  Settings." with an `ol-btn-q` link, one `ol-btn-p` "Done". Measures: P1, A6.
- **`settings-file`** — Q11 A, the single-file build. The same sheet with the tabs Characters, Counting, Import and
  backup, Online refresh, Appearance, About (Import and backup pressed: save and load a backup file, make and read a
  transfer code, the desktop-app import, the move record, "Erase everything", in shared parts); no link line. Measures:
  P1, A6.
- **`conflict`** — `tr-sheet` "Your devices disagree": copy its wording from `conflictDialog` in `ui.js` (around line
  1133); three example differences, each a choice between "This device" and "The other device" (`ol-seg`), and the
  "all from one side" choice. It closes three ways. Measures: P1, A6.

Live is not drawn in this pull request (Q6 B); its mock-ups belong to the second pull request.

## 7. Work items, in order

Every item runs on `claude/tracker-look-b`, touches only the files named plus the built copies `npm run build` rewrites
(committed with their source), never merges or pushes to `main`, and reports what ran and what did not. **Acceptance for
every builder item, unless it says otherwise:** `npm run build` twice (the second changes nothing), `npm run test:unit`,
`npm run test:browser`, `CHECK_ONLY=<ids> npm run check`. A new test is first shown failing. Check ids start at C245
and are confirmed free. Sizes: S up to 150 changed lines, M up to 500, L more.

**T0. Baseline and facts (clerk; S).** Files: none. Steps: `npm ci`, `npx playwright install chromium`, `npm run build`,
`npm run test:unit`, `npm run test:browser`. Note C196 to C202 and C240 from the committed evidence; confirm C245 to
C248 free. From the built data: sections, entries, groups per section (largest), groups of Minions and of Classes and
Jobs with sizes, whether Mounts groups carry `xp`. On the built Tracker with two and eight characters at 360 × 800 and
390 × 844: header bottom, bar-of-names height, `main`'s left and right padding, first row top on Mounts (one group
open), and how many `d/n` figures a closed group head shows. At 720, 861, 1024 and 1100 with eight characters: the page
width and the column width. **Also report, by reading only:** (a) whether the Tracker runs `ET.migrateAliases` on every
load (search `ui.js` and its boot); (b) whether the single-file build differs from the site build in any flag the page
can read (search `tracker/build*` and `ui.js` for `HOSTED` and the dist name), and if none, the build script and line
where one would go; (c) which built files embed `model.js` and `merge.js`; (d) which tests in `core.test.js` cover
`validateState` and the merge; (e) which `check.js` checks open the main Settings or the Tracker's Settings tabs, and
which `ui.test.js` tests select the ids that leave in T5b and on which build they run; (f) every page or test that links
to `tracker/#settings`; (g) whether cloud sign-in can work from the single file (its return address in `cloud.js` or
`ui.js`, and any `file:` guard). Acceptance: `git status` clean; the facts in the hand-back. Escalate if: a suite fails
before any change; the build changes a file; any of C245 to C248 is taken.

**T1. Mock-ups (builder, not necessarily Claude; M). Gate: T3 to T6 wait for the owner's approval of the pictures.**
Files: `docs/tracker-move/` only. Steps: section 6. Acceptance: `node docs/tracker-move/tools/make-mock.mjs` twice gives
no diff; `node docs/tracker-move/tools/shoot.mjs` exits 0 with no page error; `measures.json` holds every measure of
section 6 for every picture, including the strip's; `git status` shows only `docs/tracker-move/`. Escalate if: a screen
cannot meet a rule (name the rule and its figure, for example the first row at 290 px after both fallbacks); the strip
passes 44 px at 360, hides a cell, clips a percent or makes the page scroll sideways; a name or total is not in the
data; a shared class named in section 6 is missing from `one-look.css`.

**T2. Safety tests on today's markup (builder; M).** Files: `tracker/tests/ui.test.js`, one fixture under
`tracker/tests/`. Steps: section 5, TR-D1 to TR-D3 (TR-D2's strip part is written against today's `#charbar` at 360,
and extended in T3). Acceptance: the three pass on the base build and fail on their broken copies; every existing test
passes unchanged. Escalate if: a test needs a hook not in section 1; a view-only action writes today (a finding, not a fix).

**T2b. The "Keep the game's order" fix (builder; S). The one core exception (Q10 B). After T2, before T3, in its own
commits.** Files: `tracker/src/core/model.js` (line 101 only), `tracker/src/core/merge.js` (line 10 only),
`tracker/tests/core.test.js` (or the file T0 names for the merge tests), `tracker/tests/ui.test.js`, and the built copies
`npm run build` rewrites. Steps: (1) write TR-G1 to TR-G4 (section 5) and run them on the unchanged code: TR-G1, TR-G2
and TR-G3 fail, TR-G4 passes; record the failing output in the hand-back. (2) Add `gameOrder: s.gameOrder === true` to
the settings object in `validateState`, and `'gameOrder'` to `SETTINGS` in `merge.js`. (3) Rebuild; all four pass.
Acceptance: the suites above; `git diff <base> -- tracker/src/core/` shows only those two lines; `save.js` byte-identical
to the base; every rebuilt copy committed. Escalate if: any other core line must change; `save.js` must change; a build
that embeds the old `model.js` cannot be rebuilt in this pull request; TR-G2 shows the merge needs more than the list entry.

**T3. Shell: rail, bottom bar, Index sheet, breakpoint, columns, strip, status line, icons (builder; M).
After T1's approval.** Files: `tracker/src/app/ui.js` (`renderSide`, `applySolo`, `soloId`, `colWidth`, `toast`,
`toastAction`, the drawer handlers, and the `#charbar` markup), `tracker.css`, `tracker.html` (the header's Index button
goes), `ui.test.js` (selectors only, and TR-D2 extended to the strip at 1440). Steps: D4, D5, D7, D9, D10, D12, D15,
D19. The strip: `#charbar` moves into the band's top and shows at every width, each button with the name and the
character's percent for the screen (the same figure the column head shows; no new counting code if the column-head
figure can be reused, else escalate); at 701 px and up `applySolo` no longer hides columns, it only marks
`tr-colhead-on`; up to 700 px it keeps today's one-column behaviour and draws the equal-cell grid. Live views stay as
they are inside the new shell (D18). Acceptance: TR-D1 to TR-D3 and the phone tests pass; the Live tests pass
unchanged; new check **C245**: status line form and place, no Unicode icon, rail from 701, bottom bar up to 700 with its
four items, Index sheet closable three ways, every tick column at least 36 px at 701, 720, 768, 900, 1024, 1100 with 1,
2 and 8 characters, no sideways scroll at 360 and 701, the strip present on every list screen at 360 and 1440, 40 px
buttons, at most 44 px high at 360, **every cell in view with nothing scrolled or clipped at 360 and 390 with eight
characters**, scrolling inside itself from 701 when too wide, each cell's percent equal to its column head's, a tap on
any cell choosing that character (and, up to 700 px, its column) in one tap, its choice writing only `ui.solo`, and
every Live view reachable from the rail and the bottom bar. Escalate if: `one-look.css` must change; the strip needs a
new stored key or a new counting function; the first row passes 273 px at 360 in the built page after section 6's
fallbacks.

**T4. Overview, section ledger, levels, search, List options (builder; L). After T3.** Files: `ui.js` (`renderHome`,
`renderSection`, `toolbarHtml`, `renderLedger`, `expansionHtml`, `groupHtml`, `rowHtml`, `detailHtml`, `renderSearch`,
`refreshAfter`), `tracker.css`, `ui.test.js` (selectors only, plus one test for Q8 A's buttons: each marks only its
character, through the same call as press and hold, with Undo; and one for D20: the opened row's state words match each
character's tick, and change after a tick in another character's column), `check.js`. Steps: section 4; D6, D8, D20;
band and strip figures for every character. In `check.js`: `LB_TRACKER = ROOT6 + 'tracker/site/index.html'`, `TR_MAP`
as in section 6, and in `LOOKB_MOVED` the screens `tracker-overview`, `tracker-section`, `tracker-levels`,
`tracker-search`. Each setup writes two characters to the shared save (as `lbSeed` does) and opens its screen;
`tracker-section` opens Mounts with its **first group (A Realm Reborn) open**; `tracker-levels` opens its first group.
**The empty page and Live are not in `LOOKB_MOVED`.** Acceptance: C197 to C202 pass with the Tracker screens. New check
**C246**: A1 and A2 counts per row (the tick group counted as one, Q1 A); T2 and F4; A6 at 360 (ticks, group counts,
rail lines, strip cells); F1; P4 at 1440; an opened row at most 360 px on a phone with two characters (P2); the band's
huge figure equals the pressed cell's percent and the pressed character's column-head percent, and every strip cell
equals its column head, after a toggle and after a tick (the tick's character's cell moves, the others do not).
Escalate if: a look-B check must lose an assertion; `refreshAfter` can no longer update a row, its role, its group
count, the band or the strip in place; the opened row passes 360 px at 360 with two characters.

**T5. Sheets and the empty state (builder; M). After T4.** Files: `ui.js` (`noCharsPage`, `setupDialog`, `openSettings`
and its remaining tabs' markup, `conflictDialog`, `fillLinksDialog`, `askOnline`, `loadProblemDialog`,
`moveProblemDialog`, `handover`), `tracker.css`, `ui.test.js` (selectors only), `check.js`. Steps: section 4, D11.
Acceptance: C246 extended: every sheet closes by button, outside tap and Escape, except the rescue; one primary per
sheet; a phone sheet's main action 48 px and full width; **E1 on the no-characters page**, measured with no characters.
Escalate if: the rescue window would become closable; a settings field changes what it saves.

**T5b. App-wide settings to the main Settings, published site only (builder; M). After T5; Q7 B, Q11 A, Q12 A, D17;
T0's facts (a), (b), (e), (f), (g) first. This pulls part of the Home and Settings step forward and changes sync and
backup wording on two pages.** Files: `tracker/src/app/ui.js` (`openSettings` tab list per build: on the site,
`dataTab`/`bindData` minus backup and code, renamed "Desktop-app import" and keeping the desktop-app import, the move
record and "Erase everything", `cloudTab`/`bindCloud` and the Appearance tab removed; in the single file, the
Appearance and Import and backup tabs as today; `cloudIdle` and `setSyncState` words "Settings → Cloud sync" changed
to name the Command Center's Settings on the site; the `#settings` handler at 1284; `#load-backup` at 856 sending to
`../#settings` for a backup on the site and keeping the desktop-app import in the Tracker), the build script and line
T0 (b) names **only if no readable flag exists** (one flag, no other change), `tracker/command-center/src/settings.js`
(Backups card: "Load a backup file" and a transfer-code box with "Load this code", each confirming first and writing as
section 5 says; the link "Open the Tracker's Settings" and the sentences at 88 and 159 reworded),
`tracker/src/app/tracker.html` if a link changes, `tracker/tests/ui.test.js` (the "transfer code round trip" test kept on
the single file and copied to the main Settings, same assertions; TR-S1 to TR-S6), `tracker/command-center/check.js`
(new check **C248**: the main Settings loads a backup and a code; the published Tracker's settings show no Appearance,
Cloud sync or backup controls; every link to them lands on the main Settings). Acceptance: the suites; TR-S1 to TR-S6
seen failing first on the base (TR-S6's single-file half passes on the base and must still pass); `CHECK_ONLY=C245,C246,C248`
plus every check T0 listed in (e). Escalate if: the Tracker does not run `migrateAliases` on load (T0 a); the flag needs
more than one build line or touches another module's build; T0 (g) finds cloud sync works from the single file and Q13
is unanswered; loading in the main Settings needs a core change; a Command Center check of the Settings page must lose
an assertion; the cloud sign-in's return address would change.

**T6. Live: the second pull request (Q6 B). Not in this pull request.** After this one ships, a short spec and
mock-ups of its own (`live-now`, `live-bigfish`, as drawn before), then: `liveHead` becomes band and chapter (with the
strip only where a view has a per-character figure; S5 forbids inventing one); selects into one "View options" (F1),
values in the state line (F6); `check.js` adds `tracker-live-now`, `tracker-live-bigfish` to `LOOKB_MOVED`. Timers,
data, notifications and the Live tick write unchanged.

**T7. Built screens beside the mock-ups (builder; S).** Files: `docs/tracker-move/built/` (pictures, `notes.md` listing
every difference), `check.js` (**C247**: the evidence pictures regenerate). Steps: every suite, the full `npm run check`,
one bold-test sentence per picture, and a byte comparison of section 1's core files with the base, `model.js` and
`merge.js` differing only by T2b's two lines. Acceptance: all pass; differences listed, none explained away. Escalate
if: a difference is not intended.

**T8. Built copies and leftovers (clerk; S).** Files: none. Steps: `npm run build` twice, `git status`, search the diff
for personal names, addresses, private paths, keys and tokens. Acceptance: clean. Escalate if: anything is found.

The independent review (another model family, by the owner's choice), `docs/STATE.md` and the ship decision belong to
the orchestrator and the owner. The reviewer reads T2b's commits apart from the look commits.

## 8. Risks, out of scope, and the first thing to verify

- **First: T0's facts (a), (b) and (g), then T1's phone figures with eight characters.** If the Tracker does not run
  `migrateAliases` on load, a backup loaded in the main Settings may hold old keys until something else migrates them;
  T5b stops. If the single-file build cannot tell it is alone, Q11 A needs a one-line build flag. If cloud sync works
  from the single file, Q13 must be answered before T5b. The phone band estimate is about 272 px against a 273 px limit,
  with two fallbacks worth 16 px.
- **New with the rulings:**
  - **The strip (Q2 as amended)** puts 44 px at the top of every band and replaces the separate bar of names on a phone,
    so the net height is about the same as before; the compressed band (figure beside the name) is new and unmeasured.
    At 360 with eight characters each cell is about 39 px wide: names shrink to about four letters and two characters
    with the same first letters look alike (the full name is in the column head and the button's label); "100%" fits
    only at 13 px, by arithmetic. The strip's percents must update in place after every tick (`refreshAfter`), or one
    cell goes stale while the others are right. On a computer the strip repeats the column heads' percents; they must
    agree (C246). `applySolo` changes meaning from 701 px (marks, no longer hides); a test that assumes `#charbar` is
    empty on a computer will need its selector changed.
  - **D20 on a phone:** another character's tick on a given row is seen by opening the row or by one tap on the strip;
    group heads show only the shown character's `d/n`. Today's phone group head was not read; if it shows every
    character today, D20 removes figures from it.
  - **Q7 B with Q11 A and Q12 A** makes this pull request touch the main Settings (`settings.js`), its checks, the sync
    and backup wording on two pages, and possibly one build line, ahead of the Home and Settings step, whose spec must
    then start from the moved controls. Loading a backup or a code now writes the whole save from a second page: the
    riskiest write in the app, guarded by TR-S1 to TR-S3. The Tracker's settings now differ by build: two versions of
    the window to test (TR-S6). The desktop-app import stays in the Tracker, so importing lives in two places.
  - **Q10 B** breaks the "no core change" promise once and mixes a data fix into a look review; mitigated by its own
    commits first (D16), and by TR-G4 showing an older tab costs only that one switch. Every build that embeds
    `model.js` must be rebuilt in this pull request, or an old copy keeps dropping the setting.
  - **Q6 B** leaves Live in the old look inside the new shell until the second pull request: two looks in one module
    for a short time.
- **The matrix:** eight tick boxes per row meet A2 only through Q1 A's counted group.
- C7 fails a row that does not touch the one above; Q4 A keeps group heads out of the ledgers.
- Long sections (achievements, crafting logs) have many groups; numerals past XL read poorly. T0 counts the worst case.
- Q9 A narrows the name column to 120 px between 701 and about 1,100 px: long names wrap and rows grow (P4 at 1440 only).
- `refreshAfter` replaces a row in place; a new ledger can leave the leader, row role, group count, band figure or strip
  stale. TR-D3 and C246 read them after a tick.
- Reviews by Claude tiers are same-family, not independent. **Not testable here:** Firefox, Safari, a real phone, a real
  long press, a real two-device sync, a real Microsoft sign-in.
- **Out of scope:** what the Tracker counts, the data and its refresh, links, online refresh, the cloud sync code, the
  desktop-app importer's logic, the save format, the header beyond its Index button, the main Settings' look (only its
  Backups card gains two controls), the themes, the service worker, Home, Submersibles, the Atelier's own Appearance, Live's look.

## 9. Owner questions

**Owner's rulings (2026-12-10): Q1 A, Q2 A for the chosen character (amended: every character's figure in view at all
times), Q3 A, Q4 A, Q5 A, Q6 B, Q7 B, Q8 A, Q9 A, Q10 B; second rulings the same day: Q11 A, Q12 A.** In plain words:
every character's box stays on a row on a computer (one on a phone), counted as one group; the band's big figure is the
percent complete of **one chosen character**, which the owner can change at any time with the toggle at the top of the
band at every width (the owner's words: "A for the chosen character (make it a toggle at the top at all times)"), and
**every character's percent is always shown in that same toggle, each one a button that chooses that character**; on a
computer every character's column stays, on a phone every character is one tap away and all are in view at once (D15,
D19, D20; by arithmetic this fits the phone's first-row limit with no exception, measured in the mock-ups); a row is
done in ink, missing in blue, not counted in grey, and a ticked box is ink; each group is its own closed chapter; a
bottom bar on the phone with Index in it, the header's Index button goes; Live keeps its look inside the new header and
menu now and moves in a second pull request right after; Appearance, Cloud sync and backup loading move to the main
Settings in this move, on the published site only; the single-file Tracker keeps its Appearance and Import and backup
tabs (Q11 A); the backup file and transfer code move, while the desktop-app import, the move record and "Erase
everything" stay in the Tracker (Q12 A); "Does not apply to" gains a button per character and press and hold and the
mode stay; eight characters stay side by side from 701 px with a narrower name column; the "Keep the game's order"
fault is fixed inside this move. Questions 1 to 12 are answered; their text stays below as asked. **Still open:** Q13,
asked only if T0 (g) finds that cloud sync works from the single file; it blocks T5b only.

**Q13. Cloud sync in the single-file Tracker (asked only if T0 finds it works there today).** Your Q11 ruling keeps
Appearance and Import and backup in the single file; it did not name Cloud sync, which Q7 moves to the main Settings,
and the single file has no main Settings beside it.
- A. Keep the Cloud sync tab in the single file too, as today; only the published site sends players to the main
  Settings. What happens: nothing is lost for file users. Cost: one more tab in the per-build list and its test. Risk
  left: a third tab to keep in step with the main Settings. Confidence: fairly sure.
- B. Remove it from the single file. Cost: smallest. Risk left: a file user who synced there can no longer sign in or
  sync from that copy; the automatic sync of an already signed-in copy is not part of this move and is not verified
  either way. Confidence: moderately sure.
- C. Keep things as they are everywhere: the Cloud sync tab stays in every Tracker build, the published one too. Cost:
  small. Risk left: cloud sync in two places on the site, which Q7 B meant to end. Confidence: sure.
- Recommendation: A.

**Q11. The single-file Tracker** (`eveniunt-tracker.html`, used from a computer's files, with no Command Center beside
it). **Answered: A.** After the move it would have nowhere to change its look or load a backup.
- A. The single-file copy keeps its Appearance and Import and backup tabs; only the published site sends players to the
  main Settings. What happens: nothing is lost for file users. Cost: the Tracker shows those tabs in one build and not the
  other (a flag, found in T0). Risk left: two versions of the window to test. Confidence: fairly sure.
- B. Remove them everywhere. Cost: smallest. Risk left: a file user can no longer load a backup or a code, or change the
  theme, in that copy. Confidence: sure.
- C. Keep things as they are: the tabs stay in the Tracker everywhere, and the main Settings also gains the loading
  controls. Cost: small. Risk left: the same settings in two places, which Q7 B meant to end. Confidence: sure.
- Recommendation: A.

**Q12. What stays in the Tracker's settings from "Import and backup". Answered: A.** The desktop-app import needs the
Tracker's lists; the "save from before the move" choices and "Erase everything on this device" are about the Tracker's data.
- A. Backup file and transfer code move; the desktop-app import, the move record and "Erase everything" stay in the
  Tracker under "Desktop-app import" (renamed "Your data" if you prefer). What happens: the main Settings holds what
  works for every module. Cost: as planned. Risk left: importing lives in two places. Confidence: fairly sure.
- B. Move "Erase everything" to the main Settings too. Cost: its wording must then say which modules it erases (not
  verified today). Risk left: a wider erase button on a page about every module. Confidence: moderately sure.
- C. Keep things as they are for this tab: the whole tab stays in the Tracker; only Appearance and Cloud sync leave.
  Cost: least. Risk left: backups stay split across two pages, as today. Confidence: sure.
- Recommendation: A.

**Q1. The character columns in a row. Answered: A.** The house rules allow a row at rest one main button, an opener and
one counter. A Tracker row has a tick box per character (up to 8).
- A. Keep every character's box on the row on a computer (one on a phone), counted as one group. What happens: the
  side-by-side view you chose stays. Cost: one written exception for Tracker rows, and a check that counts the group as
  one. Risk left: a row with eight boxes stays busy. Confidence: fairly sure.
- B. One character at a time at every width, chosen in the band; the others show as a small "3 of 8" figure. What
  happens: every rule holds as written. Cost: the page description "up to eight characters side by side" must change.
  Risk left: comparing characters takes a tap. Confidence: fairly sure.
- C. Keep things as they are: the boxes keep today's look inside the new chapters, and the list screens stay out of the
  look checks. Cost: none now. Risk left: the main screen still looks like the old Tracker. Confidence: sure.
- Recommendation: A.

**Q2. The band at the top: its big figure and its blocks. Answered: A, for the chosen character, with a toggle at the
top at all times; amended in the second rulings: every character's figure can be checked at all times (the strip, D15
and D19).**
- A. The percent complete for the characters shown, with three blocks: Done, Missing, Not counted. What happens: the band
  answers "how far am I". Cost: none beyond the plan. Risk left: on a computer one figure across characters hides who is
  behind (the columns still show it). Confidence: fairly sure.
- B. The number still missing as the big figure, same blocks. What happens: it says what is left. Cost: none beyond the
  plan. Risk left: on the overview the number runs to tens of thousands and reads as a wall. Confidence: fairly sure.
- C. The chosen character's figure at every width, with a character menu in the band. What happens: one person's
  progress. Cost: a character menu in every band. Risk left: it only fits one character at a time (question 1 B); beside
  eight columns it disagrees with them. Confidence: moderately sure.
- D. Keep things as they are: no band. Cost: none. Risk left: the Tracker cannot pass the band check, and the modules
  look different. Confidence: sure.
- Recommendation: A.

**Q3. The colours of a row and of a tick. Answered: A.** The house rules give each row one state colour; a row has
several characters.
- A. A row is "done" (ink) when every character it applies to has it, "missing" (blue) otherwise, and "not counted"
  (grey, hatched) when it is time-limited, unobtainable or unknown. A level row is done when every character is at the
  level cap, missing otherwise. A ticked box is filled in ink; the accent stays for the one main action. Cost: none beyond
  the plan. Risk left: ticks look less lively. Confidence: fairly sure.
- B. As A, but ticked boxes stay in the theme's accent, as today. Cost: one written exception. Risk left: hundreds of
  accent boxes compete with the one main action, which the colour rules reserve the accent for. Confidence: fairly sure.
- C. Keep things as they are: rows have no state colour; the tick is in the accent. Cost: none. Risk left: the row-colour
  check fails on every Tracker screen. Confidence: sure.
- Recommendation: A.

**Q4. Groups inside a list** (Mounts by expansion, quests by zone). **Answered: A.**
- A. Each group is a closed chapter with its counts at the right, opening to its own ledger. What happens: it reads
  like today's closed groups, in the new look. Cost: long lists get many numbered chapters. Risk left: Roman numerals
  past 40 on the longest lists (counted in the first step). Confidence: fairly sure.
- B. One chapter per list, with group headings inside its single ledger. What happens: closest to today. Cost: a written
  exception to "one ledger per section", and a weaker check of it. Risk left: the weaker check applies to every module.
  Confidence: fairly sure.
- C. Keep things as they are: today's group heads inside the new chapter. Cost: none. Risk left: the ledger check fails
  on every list. Confidence: sure.
- Recommendation: A.

**Q5. Getting round 150 lists on a phone. Answered: A.**
- A. A bar at the bottom: Overview, Index, Live, Search. Index opens a sheet with menus, folders, lists and percents;
  the header's "Index" button goes. Cost: about 56 px at the bottom of the screen. Risk left: less room above the first
  row (measured in the mock-ups). Confidence: fairly sure.
- B. Keep "Index" in the header, opening the same sheet; no bottom bar. What happens: more room. Cost: a written
  exception to "a module's views are in a bottom bar on a phone". Risk left: the phone differs from Lists and the
  Atelier. Confidence: fairly sure.
- C. Keep things as they are: the slide-in drawer up to 860 px. Cost: none. Risk left: between 701 and 860 px the header
  is the computer's and the body the phone's; the rule is not met. Confidence: sure.
- Recommendation: A.

**Q6. The 17 Live views. Answered: B.**
- A. In this pull request, after the lists. Cost: one more large step and a longer review. Risk left: a bigger change to
  check at once. Confidence: fairly sure.
- B. In a second pull request straight after this one; until then they keep their look inside the new header and menu.
  Cost: a short time with two looks in one module. Risk left: little; each review is smaller. Confidence: fairly sure.
- C. Keep things as they are: Live keeps its look until a later decision. Cost: none. Risk left: two looks in the
  Tracker with no end date. Confidence: sure.
- Recommendation: B.

**Q7. Tracker settings. Answered: B.** Appearance, Cloud sync and Import and backup are app-wide but sit inside the
Tracker's settings. The Atelier kept its Appearance for now.
- A. Restyle the window with shared parts, same tabs and contents; the move to the main Settings comes with the Home and
  Settings step. Cost: small. Risk left: the misplacement stays one more step. Confidence: fairly sure.
- B. Move the app-wide parts to the main Settings now. Cost: one more step in other pages. Risk left: a larger pull
  request touching Settings and sync wording. Confidence: moderately sure.
- C. Keep things as they are: the window keeps today's look. Cost: none. Risk left: one window in the old look.
  Confidence: sure.
- Recommendation: A.

**Q8. "Does not apply" on a touch screen. Answered: A.** Today: press and hold a box, or turn on the "does not apply" mode.
- A. Keep both; the mode moves into List options; and the opened row's "Does not apply to" line, text only today,
  gains one quiet button per character. What happens: a third way to mark, visible on touch. Cost: small. Risk left:
  this is a behaviour change (new buttons). Confidence: fairly sure.
- B. Keep things as they are: press and hold and the mode, the mode moved into List options. Cost: none. Risk left: on
  touch the mark stays hard to find. Confidence: sure.
- C. Drop press and hold, keep the mode and add the buttons of A. Cost: small. Risk left: players used to press and hold
  lose it. Confidence: fairly sure.
- Recommendation: A.

**Q9. Eight characters on a computer between 701 and about 1,100 px wide. Answered: A.** With the new side menu from
701 px, eight tick columns would be about 33 px wide at 701 px (estimate from today's sizes), under the 36 px minimum for
a tap. You chose "up to eight characters side by side on a computer".
- A. Keep eight side by side from 701 px: the name column narrows from 170 to 120 px below about 1,100 px, so every
  column stays at least 36 px. What happens: your rule holds at every computer width. Cost: small (the column
  calculation and a check). Risk left: long names wrap to two lines at the narrowest widths and those rows get taller.
  Confidence: fairly sure (arithmetic, measured in the first step).
- B. Show one character at a time, with the bar of names, wherever columns would fall under 36 px. What happens: about
  701 to 730 px with eight characters (estimate). Cost: small. Risk left: goes against your rule at those widths;
  comparing takes a tap. Confidence: fairly sure.
- C. Keep the slide-in drawer up to 860 px, so the columns keep today's room. Cost: small. Risk left: the middle widths
  keep the phone's navigation under the computer's header; the side-menu rule is not met. Confidence: fairly sure.
- D. Keep things as they are: columns may shrink below 36 px (down to 26 px). Cost: none. Risk left: tick boxes under the
  tap minimum at those widths; the tap-size check fails there. Confidence: sure.
- Recommendation: A.

**Q10. A fault found while planning: "Keep the game's order" forgets itself. Answered: B.** The switch in Tracker
settings is saved, but the Tracker throws it away the next time it loads (a reload, or another window's save arriving),
and it never reaches your other devices.
- A. Fix it in its own small pull request, before or after this move: the Tracker keeps the setting when it loads and
  merges it between devices, with a test. Not the shared save format. Cost: about two lines and a test; one more review
  and ship. Risk left: a Tracker tab still open from before the fix drops it again when it saves (as today, once).
  Confidence: fairly sure.
- B. Fix it inside this move. Cost: the same lines, but this move's "no core change" promise gets one exception and the
  review mixes looks with data. Risk left: a harder review. Confidence: fairly sure.
- C. Make it a setting of this device only (not synced). Cost: small. Risk left: a different device keeps a different
  order; an older tab may drop it. Confidence: moderately sure.
- D. Keep things as they are. Cost: none. Risk left: anyone who turns it on finds it off again after a reload.
  Confidence: sure.
- Recommendation: A.

**First item to run:** T0 (with its reading facts a to g), with T1 beside it. T2 may start once T0 is clean; T2b
follows T2.
