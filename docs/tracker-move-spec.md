# The Tracker move: look B (spec)

Written 2026-12-10, revised the same day after a review (same-family, not independent), for one pull request on branch
`claude/tracker-look-b` (one look, step 7 in the owner's order: Lists, Atelier, Tracker, Home and Settings,
Submersibles). This is a plan only. Nothing was built or run.

**Read (first round):** `CLAUDE.md`, `docs/STATE.md`, `docs/design-rules.md`, `docs/atelier-move-spec.md`,
`docs/lists-rebuild-spec.md` sections 9 to 12, the Lists picture notes, `docs/one-look/v3/`, `tracker.html`, most of
`ui.js`, parts of `live.js`, `one-look.css`, `tracker.css` by its breakpoints, `save.js` (1 to 68, 190 to 216),
`model.js` (`newState`), `check.js` 9100 to 9400, `ui.test.js` test names, the data report.
**Read again for this revision:** `model.js` 70 to 130 (`validateState`), `storage.js` 1 to 70, `merge.js` (its
settings list), `check.js` 9107 to 9340 (`lookbMeter`, the maps, the screens), `ui.js` 8 to 37, 69 to 125, 519 to 545,
818 to 867, the `data-*` and `settings` uses, `live.js` 6, 35 to 38, 107 to 136, 884 to 901, `tracker.css` (its
radii, breakpoints and grids), `tracker.html`, the built `one-look.css` 74 to 174, `docs/lists-rebuild/tools/shoot.mjs`
(how it reads the meter), and the heads of the `mounts` and `levels` sections in `tracker/data/tracker-data.json`.
**Not verified:** the branch and base commit (no git command was run); the totals of 150 sections and 48,652 entries;
group sizes beyond Mounts; every pixel figure not read from a style sheet (the column widths in D5 and Q9 are
arithmetic from `tracker.css` and `colWidth`, not measurements; T0 measures them); the wording of the conflict dialog
and the Live data files' field names (the mock-up builder reads them).

Corrections to the orchestrator's brief: `save.js` keeps the Tracker's section as stored (`checkDoc`, line 213); the
Tracker checks its own fields in `model.js` `validateState`. `one-look.css` has no rail, bottom bar or empty state, so
Lists and the Atelier each draw their own (D7). The next free check id is **C245** (`check.js` has C244 and no C245 to
C249; re-confirmed).

## 1. Goal and constraints

- **Goal:** the Tracker's screens follow look B (`docs/design-rules.md`: C6, C7, C8, T7, K9, P1, P3a, P4, M1, M5, M6,
  A1, A2, A6, A7, F1, S1, S2, E1), measured by checks C197 to C202 once the screens are added to `LOOKB_MOVED`, and by
  new Tracker checks. **What the Tracker does does not change**, except where an owner answer says so (Q8 A, Q10).
- **No save change.** `tracker/src/core/save.js` and the Tracker's core (`model.js`, `storage.js`, `merge.js`,
  `codec.js`, `cloud.js`, `links.js`, `importer.js`, `ffxivcollect.js`) are not edited in this move. An item that needs
  one stops and escalates. (Q10 may add a separate small fix to `model.js` and `merge.js`; never `save.js`.)
- Offline-first, public, published on GitHub Pages from `main`. `tracker/dist/eveniunt-tracker.html` keeps working from
  `file://` with no outside request. The app never reads or automates the game and never invents game data; a count it
  does not have reads as unknown (S5).
- **Kept by earlier owner rules:** up to eight characters side by side on a computer; one at a time on a phone, picked
  from a bar of names (2026-11-10); lists open with groups closed; a tap outside closes a window, except the rescue of
  unreadable data; links only add ticks, with Undo; "Make a list from what is missing" (TL-1 to TL-5); the 21 themes and
  Appearance settings; the header's tool slot (search, clock, sync state, "Tracker settings"); the five menus
  (Character, Duty, Logs, Travel, Social) in the game's order.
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
  `ui.test.js` select the class hooks; that is why D6 adds classes instead of renaming.

## 2. Decisions (rejected alternatives after "Not:")

- **D1 Safety tests first, on today's markup; the look after, behind the mock-up gate.** Not: restyling first.
- **D2 No save edit; T7 checks the core files are byte-identical to the base.** Not: storing new view state in the save.
- **D3 The device record `eveniunt-tracker-ui` keeps its keys** (`theme`, `look`, `ui.view`, `sec`, `filter`, `folded`,
  `open`, `mode`, `showX`, `live`, `solo`). Sheet and Index state stay in memory. Not: new stored keys (an older tab drops them).
- **D4 One breakpoint, 700/701 px.** From 701 px the side menu is the rail (M1); up to 700 px it is the Index sheet (Q5).
  Today the drawer runs up to 860 px (`tracker.css` 149). Not: keeping 860 (computer header over a phone body, as the Atelier found).
- **D5 A tick column is never narrower than 36 px (A6).** How the columns keep 36 px from 701 px is Q9 (owner); the
  plan follows the answer. Facts: today `colWidth` (ui.js 537) floors a column at 26 px and uses a 170 px name column
  from 520 to 859 px. With the rail from 701 px (232 px menu plus a 32 px gap, `tracker.css` 16), eight columns would be
  about 33 px at 701 px (estimate; T0 measures). Not: keeping the 26 px floor.
- **D6 Shared parts only from `one-look.css` (M6); the Tracker's own layout classes start with `tr-`** (none exist; `tm-`
  is taken by Live's timer rows, `tracker.css` 271). Added beside the hooks of section 1. Not: renaming hooks.
- **D7 The rail, the bottom bar and the Index sheet are the Tracker's own layout**, as Lists and the Atelier did. Not: a
  shared rail in `one-look.css` (touches every page and drift check C196).
- **D8 The list toolbar:** the find box is the purpose field (F1); All, Missing, Done are an `ol-seg` (A5); Open all,
  Close all, "Show not counted" and Mark "does not apply" go into one "List options" control (F1, A2); a changed view
  (hidden not-counted entries, the mode on, a filter) is written in the band's state line (F6); the mode's help sentence
  is said once, in List options (W2). Not: every control at rest.
- **D9 The toast becomes the status line** (S1, S2): it already has `role="status"` (`tracker.html` 26); it gains one
  line, an accent edge, Undo as a text link (`ol-btn-q`), and sits above the bottom bar on a phone. Timings stay (2.6 s;
  8 s with Undo). Not: the bordered Undo button.
- **D10 Drawn stroked icons replace `✓ ▾ ★ ☆ × ⤓ ⌂`** (M5), with words beside any icon that navigates; the "⌂" in the
  no-characters sentence becomes the words "the Command Center's home". The tick keeps `aria-pressed`. Not: Unicode symbols.
- **D11 The no-characters page becomes the full empty state** (E1), checked by C246, not by C197 to C202 (it has no
  rows and no real figure; giving it one would invent data). Its headline is not an `h2`. Not: a lone section.
- **D12 The header stays as built in step 2**, except the "Index" button if Q5 A. Not: moving search into the page.
- **D13 No new public claim.** The page description ("up to eight characters side by side") and About stay, unless the
  owner chooses Q1 B or Q9 B. Not: a sentence about the move.
- **D14 Rules first, owner second:** where a rule gives the answer (A5, F1, F6, S1, M5, E1, A7) this spec applies it;
  where the Tracker cannot meet a rule, or a rule meets an owner rule (A2, A6 against "eight side by side", C7, K9, C8 on
  Live), the owner decides (section 9). Not: deciding a departure.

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
| Phone: one character, bar of names | `applySolo` 519 | up to 700 px with 2 or more characters |
| No characters; setup dialog | `noCharsPage` 818; `setupDialog` 836 | |
| Settings: Characters, Counting, Import and backup, Online refresh, Cloud sync, Appearance, About | `openSettings` 868 | one dialog, tabs |
| Fill links, online questions, "Your devices disagree", unreadable save, move problem | 924; 1114; 1133; 1294; 1303 | the rescue cannot be closed |
| Toast, toast with Undo | `toast` 45; `toastAction` 46 | `role="status"` already |
| Live: 17 views, `liveHead` and own layouts, selects at rest | `live.js`; `LIVE_RENDER` 837 | Weather is a Live view |

**Already look B:** the header, wordmark, themes. **Not yet:** no band (C8); `p-head`/`h2` instead of chapters (C6);
grid rows with no ledger rule or leaders (C7); accent tick with a Unicode check (K9, M5); corners of 3 to 12 px and
999 px pills (`tracker.css` 8, 46, 48, 84, 92, 122, 146 and others; M2); group-head counts 28 px high (A6); columns
down to 26 px (A6); every option at rest (F1); toast with a bordered button (S1); drawer to 860 px, no bottom bar (M1).

## 4. The target in look B

One idea (C1): **a ledger of everything a player can complete, read across their characters.**

- **Band** (`ol-slab`, every screen): kicker = menu and folder; name = section; huge figure and blocks per Q2; state
  line per D8. **Chapters:** Overview one per menu; Section per Q4; every `h2` in `main` is in an `ol-chap` (C6).
- **Rows** (Q1): name in the body face; patch and twin hint as facts; "not counted" as the row's state (no pill); the
  row's control(s); from 701 px a dotted leader before a figure where the row has one (level and overview rows); on a
  phone the figure under the name. Row state role per Q3. Opened: today's details in shared forms; Status one quiet
  button; "Mark unobtainable" never at rest beside a primary (A3).
- **Navigation:** from 701 px the rail (today's menu, percentages as `ol-ix` lines); phone per Q5.
- **Sheets** (A7): shared fields and buttons, one primary, closed by button, outside tap and Escape, except the rescue.
  **Notices:** the status line (D9). **Empty:** E1 for no characters; E2 for "Nothing to show" and "No entry has that name".
- **Widths:** 1101 px and up (drawn at 1440): rail, band, chapters, up to 8 columns of at least 36 px, rows at most 64 px,
  8 in view (P4). 701 to 1100 px: rail, columns per Q9, no sideways scroll. Up to 700 px (drawn at 360): band with
  blocks, bar of names, one column, Index per Q5, status line above the bottom bar, first row at most 273 px under the
  header and 3 rows in view (P3a). If T1 measures more than 273 px, the figure goes to the owner before T3, with every option.
- **Purpose fields at rest (F1):** "Search everything", the find box, level fields, fields inside sheets; Notifications
  is a settings page by purpose.

## 5. Data safety

- **The shared save:** `chars`, and the Tracker's section `modules.tracker` = `ticks`, `excl`, `vals`, `avail`,
  `settings`. `validateState` (model.js 101) keeps exactly five settings: `countLimited`, `countGone`, `countUnknown`,
  `links`, `gold`. This device's sync bookkeeping (`fc`, `drive`, `backupAt`) is in `device.tracker.sync`
  (storage.js 35), not in `modules.tracker`. The app tag stays readable. **This move adds, removes, renames and
  reinterprets nothing.** `save.js` is not edited, so no other build changes because of it.
- **Finding F1 (existing fault, not caused by this move):** the "Keep the game's order" switch writes
  `settings.gameOrder` (ui.js 917 and 949) and `save()` stores it, but `validateState` drops it on every load
  (model.js 101) and the merge list leaves it out (merge.js 10). The switch resets whenever the page reloads or another
  window's save arrives, and never syncs. Fixing it needs `model.js` and `merge.js` (not `save.js`): owner question Q10.
- **The writes stay the same, at the same moments:** a tick, a clear, a "does not apply" mark, a value on `change`, an
  availability choice, a group tick, Undo, a Settings change (`save()` 655 and ui.js 949), and the tick on a Live view
  (`data-ltick`, live.js 896). Opening, folding, filtering, navigating and switching character write only the device
  record (D3).
- **Tests kept, unchanged in what they assert** (`ui.test.js`): "ticking, the X availability switch both ways…", "left
  click marks done, right click…", "group header ticks a whole group…", "clearing a whole group…", "links: …",
  "desktop-app import…", "transfer code round trip…", "saved data that cannot be read…", "two windows of the tracker…",
  "two windows ticking within the same moment…", "catch-up…", "gate 1C…", "red team…", "first run: a tap outside…",
  TL-1 to TL-5. Only selectors may change, in the commit that changes the markup.
- **Tests added in T2** (each seen failing on a broken copy made by a test-only switch):
  - **TR-D1:** a fixture save written by the base build (two characters; ticks, exclusions, values, availability
    choices; the five kept settings each set away from its default; a `device.tracker.sync` with a `backupAt`) loads in
    the new build with every one of those fields equal, and one tick round-trips. The fixture holds no `gameOrder`
    (F1); if Q10 A or B is chosen, that fix adds its own test.
  - **TR-D2:** opening, folding, filtering, Open all, List options, rail and Index navigation and the character bar
    leave the save's revision unchanged; the device record keeps exactly D3's keys.
  - **TR-D3:** at 360 and 1440, real taps: a tick, a clear, a press-and-hold "does not apply", a group tick with Undo
    through the status line, a level typed then Tab, and one Live tick. The save holds each; the level field keeps focus
    and text while another window's save arrives.
- **Left alone:** the open question in `docs/STATE.md` (a sync with no characters may replace unsynced changes of
  other modules).

## 6. Mock-ups for the owner (the gate before T3)

Written for a builder who has seen nothing else. Model to copy: `docs/lists-rebuild/tools/` (`make-mock.mjs`,
`shoot.mjs`, `notes.mjs`).

**Files.** `docs/tracker-move/tools/make-mock.mjs` writes `docs/tracker-move/mockups/<page>.html` and the style sheet
**`docs/tracker-move/mockups/tracker-mock.css`**; every class it defines starts with **`tr-`**. `shoot.mjs` writes
`docs/tracker-move/pictures/<page>-<width>-<theme>-<mode>.png` and `pictures/measures.json`; `notes.mjs` writes
`pictures/notes.md` (one line per picture: the figures and one bold-test sentence: what a player sees first). Pages are
static (no script but `look.js`), and load, by relative path, `tracker/command-center/site/fonts.css`, `shared.css`,
`one-look.css`, `look.js`, then `tracker-mock.css`. No outside request.

**Every page has:** the header copied as-is from `tracker/site/index.html` (the element with class `ol-hdr`); `<main>`;
the foot "Mock-up. Figures are examples. This app reads nothing from the game." Shared parts only from `one-look.css`:
`ol-slab` (band; inner `ol-kick`, `h1`, `ol-sl-ans ol-blocks`), `ol-sb` with one role class (`ol-r-slab` Done,
`ol-r-out` Missing, `ol-r-locked ol-hatch` Not counted; `<b>` number, `<i>` word; `ol-sm` = 44 px on a phone),
`ol-chap-wrap` > `ol-chap` (`ol-num` Roman numeral, `h2`, `ol-sum` with `ol-fig` figures, `ol-closed` when closed,
`ol-chev`), `ol-subgroup`, `ol-ix` (`ol-name`, `ol-lead`, `ol-val`), `ol-fld`, `ol-chk`, `ol-seg`, `ol-btn-p`,
`ol-btn-2`, `ol-btn-q`, `ol-fig`. Tracker classes (`tr-`): `tr-rail`, `tr-ledger` (2 px solid outer rule), `tr-row`
(rows touch; 1 px dashed top rule from the second row; no side borders; exactly one `ol-r-*` role class per Q3),
`tr-name`, `tr-facts`, `tr-ticks` (the tick group), `tr-tick` (a 40 × 40 px button with `aria-pressed`, drawing a
20 px square: empty = 2 px `--ink-3` outline; ticked = `--ink` fill with a stroked check in `--paper`; "does not apply"
= a 12 × 2 px dash), `tr-fig` (IBM Plex Mono 600, 17 px; holds `ol-fig` per character), `tr-lead` (at least 24 px
wide, `background: var(--leader)`), `tr-huge` (`<b>` inside: Big Shoulders Display 900, 96 px from 701 px, 52 px at
360), `tr-bottombar`, `tr-sheet`, `tr-status`, `tr-empty`. Corners 0 everywhere (M2). Icons are inline stroked SVG.

**Meter map (used by `shoot.mjs` and by `check.js` in T4): `TR_MAP = { ledger: '.tr-ledger', row: '.tr-row', fig:
'.tr-fig', lead: '.tr-lead', huge: '.tr-huge > b' }`.**

**Sizes.** 1440: rail 232 px plus 32 px gap; band top at most 24 px under the header, at least 120 px high; open chapter
head 64 px, closed 48 px; entry row 44 px; name column at least 260 px; tick column 48 px. 1024: as 1440, tick column
from the Q9 drawing. 360: header as copied; bar of names (`tr-charbar`, buttons 40 px high, one row, scrolls sideways
inside itself); band with blocks 44 px; chapter heads 44 px; entry row 48 px with one `tr-tick`; bottom bar (Q5 A)
56 px, fixed, four items 40 px high each with icon and word; the page ends above it.

**Fixture.** Names and totals from `tracker/data/tracker-data.json` (`sections[]` with `id`, `t` title, `area`, `g[]`
groups with `t` and `e[]` entries; entry `n` name, `p` patch, `src[]` how to obtain; level entries have `val` and
`max`). Menus and folders: copy the `TREE` list from `tracker/src/app/ui.js` lines 69 to 103 (five menus; a folder lists
section ids or an id prefix); a folder's total is the entry count of its sections. Characters: Tamsin Reed and Joss
Marlowe; the eight-character pages add Aubrey Vance, Corin Hale, Mira Solace, Edda Thorn, Kael Brightwater, Nell Ashdown
(invented). Example completion per character, in that order: 80, 45, 70, 30, 95, 10, 60, 50 percent. Entry `j`
(0-based, in data order within its section) is ticked for character `i` when `(j * 7 + i * 3) % 100 < pct[i]`. Levels:
character `i`, entry `j`: 100 if `(i + j) % 3 == 0`, else `100 - ((j * 13 + i * 29) % 60)`. "Not counted": the third
entry of each open group, drawn as marked unobtainable by the player (a player choice, not a game fact). Overview
folder figures: the same rule over each folder's entries. Band figures are computed from these examples, never typed.

**How each measure is taken** (all in `shoot.mjs`, per picture, into `measures.json`):
- **C6, C7, C8, T7, K9, P3a:** `lookbMeter` from `tracker/command-center/check.js`, read at run time as Lists does
  (`shoot.mjs` lines 25 to 27: the text between `const lookbMeter = ` and `\n    let lookbRun = null;`, trailing `;`
  removed), run in the page with `TR_MAP`. Record each rule's violation list; zero = pass.
- **P1:** at 360, `document.documentElement.scrollWidth <= innerWidth`.
- **P4:** at 1440 × 1000, every visible `.tr-row` at most 64 px high, and at least 8 `.tr-row` wholly between the
  header's bottom and 1000 px.
- **A2:** per visible `.tr-row` at 1440 and 360, count visible `button, a[href], input, select, [role=button]` at rest
  (outside an opened area `.tr-more`), counting a whole `.tr-ticks` group as one; record both the raw and the grouped
  count. Pass per the option drawn: Q1 A, at most the tick group, one opener, one stepper; Q1 B, at most 3. Also count
  bordered buttons side by side (at most 2).
- **A6:** every visible `button, a[href], input, select, summary, [role=button]`: bounding box at least 36 × 36 px at
  1440 and 1024, at least 40 px high at 360; a phone sheet's main action 48 px high and full width. List each failure
  with its text and size.
- **P2 (section-open only):** at 360, the opened row at most 360 px high.

**Shots.** Every page at 1440 × 1000, default theme (no stored theme), light; and at 360 × 800, Azure Dragoon dark
(localStorage `eveniunt-tracker-ui` = `{"theme":"dark","look":{"shared":{"theme":"azure-dragoon"}}}`, as `check.js`
line 9183). `overview`, `section-a` and `phone-index-a` also at 1024 × 800 light; `section-8-q9a` and `section-8-q9b`
at 720 × 900 light.

**Pages** (one block each; "Draws" = the owner option shown):
- **`overview`** — Draws Q1 A, Q2 A. Parts: band (kicker "Tracker", name "Overview", huge = percent done over all
  entries for the characters shown, blocks Done / Missing / Not counted); five chapters I Character, II Duty, III Logs,
  IV Travel, V Social, all open; each a `tr-ledger` with one `tr-row` per folder: folder name, `tr-lead`, `tr-fig` with
  one `ol-fig` percent per character. Row role: `ol-r-slab` if every character is at 100, else `ol-r-out`. Measures:
  all of the list above except P2.
- **`section-a`** — Mounts, Q4 A, Q1 A, Q2 A, Q3 A. Band: kicker "Character · Collections", name "Mounts", huge = percent
  done for both characters, blocks from the example. Toolbar under the band: find field (`ol-fld`, 40 px, "Find in
  Mounts"), `ol-seg` All / Missing / Done (All pressed), `ol-btn-2` "List options". Six chapters, numerals I to VI, one
  per group (A Realm Reborn … Dawntrail); each closed head's `ol-sum` holds one `ol-fig` button "d/n" per character
  (40 × 40 at least). Chapter I open, showing its rows: name, facts (patch), `tr-ticks`. No expansion layer is drawn
  (note it in `notes.md`). Measures: all except P2.
- **`section-b`** — As `section-a`, but Q4 B: one chapter "I Mounts" whose single `tr-ledger` holds the six groups as
  `ol-subgroup` lines between rows, the first group's rows shown. C7 is expected to fail here; record the figure.
- **`section-open`** — As `section-a`, plus Q8 A. The first row of chapter I opened (`.tr-more` under it): "How to
  obtain" (its `src` lines), patch, "Status" as one `ol-btn-q`, "Does not apply to" with one `ol-btn-q` per character.
  The third row drawn not counted (`ol-r-locked`, words "Not counted: you marked it unobtainable"). Measures: all, and P2.
- **`section-8-a` / `section-8-b`** — Mounts, eight characters, at 1440. `-a`: Q1 A, eight `tr-tick` per row. `-b`:
  Q1 B, one tick for the character chosen in the band (a character menu `ol-btn-2` in the band), and a `tr-fig` "3 of 8"
  with `tr-lead`. Measures: all except P2.
- **`section-8-q9a` / `section-8-q9b`** — Mounts, eight characters, shot at 720 and 1024. `q9a`: Q9 A, name column
  120 px, eight columns of at least 36 px. `q9b`: Q9 B, one character at a time with the bar of names under the band.
  Measures: A6, A2, the column widths.
- **`levels`** — Classes and Jobs, Q1 A, Q3 A. Chapters one per group (Tank … Disciples of the Land), chapter I open. Row:
  job name, `tr-lead`, `tr-fig` with one level field per character (`ol-fld`, input `ol-fig` 17 px, 40 px high, digits
  only). Row `ol-r-slab` when every character is at `max`, else `ol-r-out`. Band huge = percent of job slots at cap.
- **`search`** — Band: kicker "Search everything", name the word `chocobo` in quotes, huge = number of entries whose name
  contains it (case-insensitive, computed from the data), blocks Done / Missing from the example. One chapter per
  section with results, in data order, the first three open, at most 60 rows each.
- **`options`** — `section-a` with "List options" opened as a small panel under its button: Open all, Close all
  (`ol-btn-q`), "Show not counted" (`ol-chk`, on), Mark "does not apply" (`ol-chk`, on) with its one help sentence. The
  band's state line reads "Marking 'does not apply' · Not counted shown".
- **`phone-index-a` / `phone-index-b`** — 360 and 1024 shots. `-a`: Q5 A, a `tr-sheet` from the bottom bar's "Index":
  the five menus as small headings (`h3`, not `h2`), each folder an `ol-ix` (40 px high) with its percent, a "Close"
  button 40 px. `-b`: Q5 B, the same sheet opened from the header's "Index" button, no bottom bar.
- **`empty`** — E1, no characters, no band. `tr-empty`: kicker "Tracker", display headline "No characters yet" (not an
  `h2`), one sentence, three numbered steps (Add your characters; choose what counts; tick what you have), one
  `ol-btn-p` "Set up characters", one `ol-btn-q` "Open the Command Center's Settings", a decoration panel with
  `aria-hidden="true"` that shows no figure. Measures: P1, A6 and an E1 list (each part present). Not measured by `lookbMeter`.
- **`setup`** — `tr-sheet` over `empty`: title "Welcome to the Eveniunt Tracker", "How many characters" (`ol-fld`
  select, 2), two character rows (name, starting class, Grand Company as `ol-fld`), one `ol-btn-p` "Start tracking", one
  `ol-btn-q` "Load a backup or import saves instead", a "Close" button. Measures: P1, A6.
- **`settings`** — Q7 A. `tr-sheet` "Tracker settings": tabs as `ol-seg` (Characters pressed), the two characters'
  rows (name, Lodestone number, starting class, Grand Company), one `ol-btn-p` "Done". Measures: P1, A6.
- **`conflict`** — `tr-sheet` "Your devices disagree": copy its wording from `conflictDialog` in `ui.js` (around line
  1133); three example differences, each a choice between "This device" and "The other device" (`ol-seg`), and the
  "all from one side" choice. It closes three ways. Measures: P1, A6.
- **`live-now` / `live-bigfish`** — drawn in T1 so Q6 can be answered. Band: kicker "Live", name "Up Now" or "Big
  Fish", huge = rows drawn; chapters "Open now" and "Within the hour" (Up Now, groups Fish, Spearfishing, Gathering,
  Vistas) or one chapter per expansion (Big Fish). Names from `tracker/data/big-fish.json` and `tracker/data/live.json`;
  times shown as examples. Each row: name, `tr-lead`, `tr-fig` time left, a "View options" `ol-btn-2` in the toolbar
  replacing the selects. Measures: all except P2.

## 7. Work items, in order

Every item runs on `claude/tracker-look-b`, touches only the files named plus the built copies `npm run build` rewrites
(committed with their source), never merges or pushes to `main`, and reports what ran and what did not. **Acceptance for
every builder item, unless it says otherwise:** `npm run build` twice (the second changes nothing), `npm run test:unit`,
`npm run test:browser`, `CHECK_ONLY=<ids> npm run check`. A new test is first shown failing on a broken copy. Check ids
start at C245 and are confirmed free. Sizes: S up to 150 changed lines, M up to 500, L more.

**T0. Baseline and facts (clerk; S).** Files: none. Steps: `npm ci`, `npx playwright install chromium`, `npm run build`,
`npm run test:unit`, `npm run test:browser`. Note C196 to C202 and C240 from the committed evidence. From the built
data: sections, entries, groups per section (largest), groups of Minions and of Classes and Jobs with sizes, whether
Mounts groups carry `xp`. On the built Tracker with two and eight characters at 360 × 800 and 390 × 844: header bottom,
bar-of-names height, first row top on Mounts (one group open). At 720, 861, 1024 and 1100 with eight characters: the
page width and the column width. Acceptance: `git status` clean; the facts in the hand-back. Escalate if: a suite fails
before any change; the build changes a file; C245 is taken.

**T1. Mock-ups (builder, not necessarily Claude; M). Gate: T3 to T6 wait for the owner's approval and answers to Q1 to
Q5 and Q9 (and Q6 for Live).** Files: `docs/tracker-move/` only. Steps: section 6. Acceptance: `node
docs/tracker-move/tools/make-mock.mjs` twice gives no diff; `node docs/tracker-move/tools/shoot.mjs` exits 0 with no
page error; `measures.json` holds every measure of section 6 for every picture; `git status` shows only
`docs/tracker-move/`. Escalate if: a screen cannot meet a rule (name the rule and its figure, for example the first row
at 290 px); a name or total is not in the data; a shared class named in section 6 is missing from `one-look.css`.

**T2. Safety tests on today's markup (builder; M).** Files: `tracker/tests/ui.test.js`, one fixture under
`tracker/tests/`. Steps: section 5, TR-D1 to TR-D3. Acceptance: the three pass on the base build and fail on their
broken copies; every existing test passes unchanged. Escalate if: a test needs a hook not in section 1; a view-only
action writes today (a finding, not a fix).

**T3. Shell: rail, phone navigation, breakpoint, columns, status line, icons (builder; M). After T1's approval; Q5, Q9.**
Files: `tracker/src/app/ui.js` (`renderSide`, `applySolo`, `colWidth`, `toast`, `toastAction`, the drawer handlers),
`tracker.css`, `tracker.html`, `ui.test.js` (selectors only). Steps: D4, D5 as Q9 answers, D7, D9, D10, Q5. Acceptance:
TR-D1 to TR-D3 and the phone tests pass; new check C245 (status line form and place, no Unicode icon, rail from 701,
phone navigation closable three ways, every tick column at least 36 px at 701, 720, 768, 900, 1024, 1100 with 1, 2 and 8
characters, the Q9 layout at those widths, no sideways scroll at 360). Escalate if: `one-look.css` must change;
`#charbar` behaviour must change beyond Q9.

**T4. Overview, section ledger, levels, search, List options (builder; L). After T3; Q1 to Q4, Q8.** Files: `ui.js`
(`renderHome`, `renderSection`, `toolbarHtml`, `renderLedger`, `expansionHtml`, `groupHtml`, `rowHtml`, `detailHtml`,
`renderSearch`, `refreshAfter`), `tracker.css`, `ui.test.js` (selectors only), `check.js`. Steps: section 4; D6, D8. In
`check.js`: `LB_TRACKER = ROOT6 + 'tracker/site/index.html'`, `TR_MAP` as in section 6, and in `LOOKB_MOVED` the
screens `tracker-overview`, `tracker-section`, `tracker-levels`, `tracker-search`. Each setup writes two characters to
the shared save (as `lbSeed` does) and opens its screen; `tracker-section` opens Mounts with its **first group (A Realm
Reborn) open**, so the phone has rows for P3a; `tracker-levels` opens its first group. **The empty page is not in
`LOOKB_MOVED`.** Acceptance: C197 to C202 pass with the Tracker screens. New check C246: A1 and A2 counts per row as Q1
rules; T2 and F4 (the data face holds digits only); A6 at 360 (ticks, group counts, rail lines); F1 (only section 4's
purpose fields at rest); P4 at 1440; an opened row at most 360 px on a phone (P2). Escalate if: a look-B check must
lose an assertion; `refreshAfter` can no longer update a row in place.

**T5. Sheets and the empty state (builder; M). After T4; Q7.** Files: `ui.js` (`noCharsPage`, `setupDialog`,
`openSettings` and its tabs' markup, `conflictDialog`, `fillLinksDialog`, `askOnline`, `loadProblemDialog`,
`moveProblemDialog`, `handover`), `tracker.css`, `ui.test.js` (selectors only), `check.js`. Steps: section 4, D11.
Acceptance: C246 extended: every sheet closes by button, outside tap and Escape, except the rescue; one primary per
sheet; a phone sheet's main action 48 px and full width; **E1 on the no-characters page** (kicker, display headline,
one sentence, at most three numbered steps, one primary, an `aria-hidden` decoration with no digits), measured with no
characters in the save. Escalate if: the rescue window would become closable; a settings field changes what it saves.

**T6. Live (builder; L). Only if Q6 is A; after T5.** Files: `tracker/src/app/live.js`, `tracker.css`, `ui.test.js`
(selectors only), `check.js` (`tracker-live-now`, `tracker-live-bigfish` in `LOOKB_MOVED`). Steps: `liveHead` becomes
band and chapter; each view's selects and checkboxes go into one "View options" control (F1), values in the state line
(F6); Notifications keeps its fields. Timers, data, notifications and the Live tick write unchanged. Acceptance: the
Live tests pass; C197 to C202 on the two Live screens; C246 covers them. Escalate if: a Live view has no real figure for
a band (S5 forbids inventing one).

**T7. Built screens beside the mock-ups (builder; S).** Files: `docs/tracker-move/built/` (pictures, `notes.md` listing
every difference), `check.js` (C247: the evidence pictures regenerate). Steps: every suite, the full `npm run check`,
one bold-test sentence per picture, and a byte comparison of section 1's core files with the base. Acceptance: all pass;
differences listed, none explained away. Escalate if: a difference is not intended.

**T8. Built copies and leftovers (clerk; S).** Files: none. Steps: `npm run build` twice, `git status`, search the diff
for personal names, addresses, private paths, keys and tokens. Acceptance: clean. Escalate if: anything is found.

The independent review (another model family, by the owner's choice), `docs/STATE.md` and the ship decision belong to
the orchestrator and the owner. If Q10 A is chosen, its fix is a separate branch and pull request, outside T0 to T8.

## 8. Risks, out of scope, and the first thing to verify

- **First: T0's phone figures.** The phone header takes two rows (56 px plus a 48 px tool row, `one-look.css`), then the
  bar of names, then the band with blocks: the first row may pass 273 px. T1 measures before any ruling is asked.
- **The matrix is the hard part.** Up to 8 tick boxes in a row meet A2 only with Q1's ruling; K9 wants one role per
  row, so Q3 decides the rule for several characters.
- C7 fails a row that does not touch the one above, so group heads cannot sit between rows of one ledger (Q4).
- Long sections (achievements, crafting logs) have many groups; numerals past XL read poorly. T0 counts the worst case.
- Q9 A narrows the name column to 120 px between 701 and about 1,100 px: long names wrap and rows grow.
- `refreshAfter` replaces a row in place; a new ledger can leave the leader, row role or group count stale. TR-D3 and
  C246 read them after a tick.
- F1 (`gameOrder`) stays broken unless the owner picks Q10 A or B.
- Reviews by Claude tiers are same-family, not independent. **Not testable here:** Firefox, Safari, a real phone, a real
  long press, a real two-device sync.
- **Out of scope:** what the Tracker counts, the data and its refresh, links, online refresh, cloud sync, import, the
  save, the header, moving app-wide settings unless Q7 B, the themes, the service worker, Home, Settings, Submersibles.

## 9. Owner questions (not decided here)

**Block the build:** questions 1 to 5 and 9 (the shell and the lists cannot start without them). Question 6 decides
whether Live is in this pull request. Question 7 is needed before the windows are restyled. Question 8 is needed before
the lists work ends. Question 10 blocks nothing in this move. The mock-ups draw questions 1, 4, 5 and 9 both ways, so
they can be answered from pictures.

**Q1. The character columns in a row.** The house rules allow a row at rest one main button, an opener and one counter.
A Tracker row has a tick box per character (up to 8).
- A. Keep every character's box on the row on a computer (one on a phone), counted as one group. What happens: the
  side-by-side view you chose stays. Cost: one written exception for Tracker rows, and a check that counts the group as
  one. Risk left: a row with eight boxes stays busy. Confidence: fairly sure.
- B. One character at a time at every width, chosen in the band; the others show as a small "3 of 8" figure. What
  happens: every rule holds as written. Cost: the page description "up to eight characters side by side" must change.
  Risk left: comparing characters takes a tap. Confidence: fairly sure.
- C. Keep things as they are: the boxes keep today's look inside the new chapters, and the list screens stay out of the
  look checks. Cost: none now. Risk left: the main screen still looks like the old Tracker. Confidence: sure.
- Recommendation: A.

**Q2. The band at the top: its big figure and its blocks.**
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

**Q3. The colours of a row and of a tick.** The house rules give each row one state colour; a row has several characters.
- A. A row is "done" (ink) when every character it applies to has it, "missing" (blue) otherwise, and "not counted"
  (grey, hatched) when it is time-limited, unobtainable or unknown. A level row is done when every character is at the
  level cap, missing otherwise. A ticked box is filled in ink; the accent stays for the one main action. Cost: none beyond
  the plan. Risk left: ticks look less lively. Confidence: fairly sure.
- B. As A, but ticked boxes stay in the theme's accent, as today. Cost: one written exception. Risk left: hundreds of
  accent boxes compete with the one main action, which the colour rules reserve the accent for. Confidence: fairly sure.
- C. Keep things as they are: rows have no state colour; the tick is in the accent. Cost: none. Risk left: the row-colour
  check fails on every Tracker screen. Confidence: sure.
- Recommendation: A.

**Q4. Groups inside a list** (Mounts by expansion, quests by zone).
- A. Each group is a closed chapter with its counts at the right, opening to its own ledger. What happens: it reads
  like today's closed groups, in the new look. Cost: long lists get many numbered chapters. Risk left: Roman numerals
  past 40 on the longest lists (counted in the first step). Confidence: fairly sure.
- B. One chapter per list, with group headings inside its single ledger. What happens: closest to today. Cost: a written
  exception to "one ledger per section", and a weaker check of it. Risk left: the weaker check applies to every module.
  Confidence: fairly sure.
- C. Keep things as they are: today's group heads inside the new chapter. Cost: none. Risk left: the ledger check fails
  on every list. Confidence: sure.
- Recommendation: A.

**Q5. Getting round 150 lists on a phone.**
- A. A bar at the bottom: Overview, Index, Live, Search. Index opens a sheet with menus, folders, lists and percents;
  the header's "Index" button goes. Cost: about 56 px at the bottom of the screen. Risk left: less room above the first
  row (measured in the mock-ups). Confidence: fairly sure.
- B. Keep "Index" in the header, opening the same sheet; no bottom bar. What happens: more room. Cost: a written
  exception to "a module's views are in a bottom bar on a phone". Risk left: the phone differs from Lists and the
  Atelier. Confidence: fairly sure.
- C. Keep things as they are: the slide-in drawer up to 860 px. Cost: none. Risk left: between 701 and 860 px the header
  is the computer's and the body the phone's; the rule is not met. Confidence: sure.
- Recommendation: A.

**Q6. The 17 Live views.**
- A. In this pull request, after the lists. Cost: one more large step and a longer review. Risk left: a bigger change to
  check at once. Confidence: fairly sure.
- B. In a second pull request straight after this one; until then they keep their look inside the new header and menu.
  Cost: a short time with two looks in one module. Risk left: little; each review is smaller. Confidence: fairly sure.
- C. Keep things as they are: Live keeps its look until a later decision. Cost: none. Risk left: two looks in the
  Tracker with no end date. Confidence: sure.
- Recommendation: B.

**Q7. Tracker settings.** Appearance, Cloud sync and Import and backup are app-wide but sit inside the Tracker's
settings. The Atelier kept its Appearance for now.
- A. Restyle the window with shared parts, same tabs and contents; the move to the main Settings comes with the Home and
  Settings step. Cost: small. Risk left: the misplacement stays one more step. Confidence: fairly sure.
- B. Move the app-wide parts to the main Settings now. Cost: one more step in other pages. Risk left: a larger pull
  request touching Settings and sync wording. Confidence: moderately sure.
- C. Keep things as they are: the window keeps today's look. Cost: none. Risk left: one window in the old look.
  Confidence: sure.
- Recommendation: A.

**Q8. "Does not apply" on a touch screen.** Today: press and hold a box, or turn on the "does not apply" mode.
- A. Keep both; the mode moves into List options; and the opened row's "Does not apply to" line, text only today,
  gains one quiet button per character. What happens: a third way to mark, visible on touch. Cost: small. Risk left:
  this is a behaviour change (new buttons). Confidence: fairly sure.
- B. Keep things as they are: press and hold and the mode, the mode moved into List options. Cost: none. Risk left: on
  touch the mark stays hard to find. Confidence: sure.
- C. Drop press and hold, keep the mode and add the buttons of A. Cost: small. Risk left: players used to press and hold
  lose it. Confidence: fairly sure.
- Recommendation: A.

**Q9. Eight characters on a computer between 701 and about 1,100 px wide.** With the new side menu from 701 px, eight
tick columns would be about 33 px wide at 701 px (estimate from today's sizes), under the 36 px minimum for a tap. You
chose "up to eight characters side by side on a computer".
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

**Q10. A fault found while planning: "Keep the game's order" forgets itself.** The switch in Tracker settings is saved,
but the Tracker throws it away the next time it loads (a reload, or another window's save arriving), and it never
reaches your other devices. This move does not cause or fix it.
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

**First item to run:** T0, with T1 beside it. T2 may start once T0 is clean.
