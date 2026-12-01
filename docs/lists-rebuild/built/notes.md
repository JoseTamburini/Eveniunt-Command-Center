# Built Lists screens against the approved mock-ups, second comparison (work item P13, 2026-12-01)

Pictures are of the rebuilt site (branch claude/lists-rebuild at d491eec) served with `node tracker/command-center/serve.js`, real game data (7.57h1), Chromium, deviceScaleFactor 1, viewport only: 1440 x 1000 in Crystarium Dawnglass light and 360 x 800 in Azure Dragoon dark. Same state as before: one list "Smithing, levels 50 to 70", character 1, the mock-up's 46 wanted items (generator `docs/lists-rebuild/tools/make-mock.mjs`) with its typed "have" amounts. Prices come from a stand-in for Universalis (not the market); the clock is the real one. A picture of an opened row, a picker or an edit is taken after scrolling that row into view. The row is opened through its one `[data-act=row]` button. Nothing was fixed; unintended differences are only listed.

Marks: **I** = intended (an owner ruling or spec line is named); **V** = unintended (no ruling or spec line makes it so). Each V has one number, used in every picture it appears in. The first comparison's U1 to U15 are answered in "Old U items". Total now: 20 unintended differences (V1 to V20), all visual or small. I looked at every pair except wanted-pick, get-reduction-360, get-timed-360 and get-fish-1440, which were not opened beside their mock-up pictures.

## Intended differences (all pictures unless stated)

- **I1** The mock-up's "MOCK-UP . EXAMPLE FIGURES" label and foot note are not in the app (mock-up only).
- **I2** State, not design: the mock-up drew a hand-made plan for two characters and three lists; the app plans from the real engine for one list and one character ("Character c1"). So row counts (81 rows left, not 94; 22 crafts rows, not 25), chapter contents, which rows exist (no Clear Glass Lens, no Shovelnose Catfish row), row order and the mock-up's wording "example character" differ. The mock-up's get-open and get-fish rows are replaced by Adamantite Nugget (merchant) and Yugr'am Salmon (fish).
- **I3** Times, countdowns, prices and ages are examples in the mock-up ("Eorzea 02:10 (example clock)", "EXAMPLE" tag, "open now, closes in 5 min"); the app shows the real clock and stand-in prices.
- **I4** Section 12 "Wording": "Gather" for an always-up node, "Open" for a timed node open now; the fading "Undo" line.
- **I5** Section 12, opened Lists row on a phone raised to 600 px: the "More for this item" fold, and Used in / Made from / desynth showing 3 names then "and N more" (get-open-360, get-fish-360).
- **I6** Phone exceptions P3b (330 px, with the timed line) and P3c (313 px, only while the patch notice shows; none shows here).
- **I7** Section 12 and Q2 spec: every section is open by default in the app (the mock-up closed some only to bring a row into view); the picker scrolls on a phone.
- **I8** "Window length from Teamcraft data" is said once per screen in the foot note, below the viewport.
- **I9** Owner ruling Q1: the list's name is the List settings control, with a small gear after it, at every width (the mock-up draws no control).
- **I10** Owner ruling Q2: the job and level are words at rest ("Blacksmith 50") and a small job icon stands beside those words, on To craft and Wanted rows (and the chapter heads' icon follows from the same ruling). The mock-up draws words only.
- **I11** Owner ruling Q4: minus and plus stand beside the single have box at rest on rows from 701 px (1440 pictures); the phone shows the box only. "Have all" is in the opened row, not on the closed row.
- **I12** Owner ruling Q6: band and rail count rows as drawn; unit totals (383 to get, 49 to craft) are on each view's tab line and in List settings, not in these pictures. The summed "to earn" figure is gone.
- **I13** Owner ruling Q3: the "Trades need ..." line appears only on "Trade for a currency" and "Currencies to earn" heads; none is in the pictures.
- **I14** Owner ruling Q5: Your lists rows say "made 1 Dec" (from the save) where the mock-up says "last opened today".
- **I15** Owner ruling U2: no "Bourse" link in the header navigation.
- **I16** Spec D7: "From the crafting log" and "Manage lists" are text links beside the "New list" seal (Combined view, In combined view and Remove list are in the Manage lists sheet). The mock-up draws none of these links.
- **I17** Spec D8: the status line names only the rows whose figures really changed, so it says "Changed what you have of Darksteel Ore." and not the mock-up's drawn "3 rows followed: ...".
- **I18** Spec D9: the opened-row and chapter words for which the mock-up draws none (Book hatched block, "Not counted") follow the spec's wording.

## Old U items

- U1 add-an-item box: resolved (header, every width, list open only).
- U2 no "Bourse" link: now intended (I15).
- U3 state block with a figure: resolved (one word per block); the type face of the word is V1.
- U4 row controls: resolved on phone; on 1440 the minus/plus are intended (I11); chevron styling is V2, box alignment V3.
- U5 facts line: resolved (same words as the mock-up); weight of the figures is V4.
- U6 stray circle: resolved (none in any picture).
- U7 answer band: resolved at 1440 (kicker, full name, line, state blocks); the phone band is not (V5, V6).
- U8 rail and bottom bar: resolved (words, row counts); inactive icon colour is V15.
- U9 chapter heads and column width: resolved (no "(gil)", no "Trades need" in the first head, content column to about 1416 px).
- U10 opened row: mostly resolved (two columns, same labels); remaining details V9, V10, V11, V18.
- U11 status line: now intended (I17); its position is a fixed bar as in the mock-up.
- U12 To craft: mostly resolved (state blocks, words, no Made button); V13, V14, V19, V20 remain.
- U13 Wanted: mostly resolved (words, no pills, no Mark done button); V16 remains.
- U14 Your lists: mostly resolved (word, items wanted, Open, seal, band); V17 remains, I16 intended.
- U15 phone band: not resolved (V5, V6).

## Unintended differences (numbered once)

- **V1** The state-block word is set in a wide bold sans face; the mock-up uses its condensed display face. At 1440 "GATHER" and "TO DO" fill the block and touch its left edge (get-1440, get-edit-1440, get-reduction-1440, wanted-1440). "GOING" on Your lists is condensed as drawn.
- **V2** The row's opener: the app draws a bare ">" (closed) or "v" (open) with no box; the mock-up draws a bordered 40 px box with "v" closed and "^" open. On a phone the app puts ">" left of the have box; the mock-up puts a small "v" at the end of the name area.
- **V3** The have group at 1440 is not aligned from row to row (the box moves 10 px with the width of "of N", e.g. "of 18" against "of 9"), and the "HAVE" label touches the box; the mock-up's boxes line up in one column.
- **V4** In facts lines the app sets prices, coordinates and levels in the normal weight (and, for gather rows, adds a job icon); the mock-up sets them bold in the mono face ("26,611 gil each", "27.6, 19.9").
- **V5** On a phone the band's italic line stops after "prices: North America ." (game data is cut off), and the list name is smaller and tighter than the mock-up's.
- **V6** The phone band: the mock-up stacks name, figure, label, then the state blocks across the full width; the app puts the figure at the left and squeezes the blocks to its right, so "OPEN NOW", "NO WAY" and "CAN MAKE NOW" wrap onto two lines (every phone picture with a band; Your lists too).
- **V7** The timed line's names ("Darksteel Ore") are underlined links in the mock-up; in the app they are bold and not underlined (get-1440, get-360).
- **V8** Row height at 1440 is about 57 px; the mock-up's is about 52 px, so fewer rows fit in the picture.
- **V9** The opened row's actions: "Have all" is a small green (blue on later rows) outlined button and "Show position" a pink text link; the mock-up draws "Have all" as the primary seal-red button and "Show position" / "Hide position" as a bordered button (get-open-1440, get-timed-1440, get-reduction-1440).
- **V10** Alarm in the opened row is a tick box in the app; the mock-up draws a switch. The app also repeats the node line for the second node ("Lv. 60 . No map position in the game data") that the mock-up does not have (get-timed-1440).
- **V11** The mock-up draws the position grid open in get-timed and get-fish with a "Hide position" button; the app opens with the grid closed ("Show position") on all rows. Possibly a state choice, not checked in the code.
- **V12** The opened reduction row (Sungilt Aethersand) says "Planned as gathering..." twice (under the name and as the first line) and its Reduce names are bold text, not links; the mock-up says it once and underlines the names (get-reduction-1440).
- **V13** To craft rows have no have box and no "of N" (only the dotted leader and ">"); the mock-up draws a have box, "of N" and the chevron box on every craft row (craft-1440, craft-360).
- **V14** To craft chapter heads carry a job icon and a three-letter code (GSM, CRP, ALC, BSM) before the title; the mock-up has the title only (craft-1440, craft-360, craft-pick-360).
- **V15** The inactive rail and bottom-bar icons are tinted (pink "To get" on To craft and Wanted, blue "To craft" on To get); the mock-up draws them all in the muted ink.
- **V16** Wanted: a ready row (Wind-up Qiqirn) has an outlined "READY" block and its row is not muted; the mock-up draws a filled slate block and a muted row (wanted-1440). The "Mark done" link is there as drawn.
- **V17** Your lists: the "Open" button is blue outline in the app, seal-red in the mock-up; on a phone the row has ">" where the mock-up has "v" (lists-1440, lists-360).
- **V18** The opened merchant row at 1440 has no "Made from" for Adamantite Nugget (the real data has no recipe for it) and the app adds a "Position" line to the right column that the mock-up shows only with its grid; the mock-up's "Used in / Made from / Buy" left column has "Buy" with "2 purchases" where the mock-up says "50 more sellers". Data and wording, small (get-open-1440).
- **V19** After editing Darksteel Ore the mock-up marks the followed rows with an "UPDATED" tag (Darksteel Nugget in craft-pick, Darksteel Ingot on the phone); no "updated" tag shows in the app's craft-pick pictures.
- **V20** The recipe picker's opened row has more under it in the app ("Crafted by Blacksmith, level 50.", "1 star.", Price, Used in, Made from, the sentence "need 64, have 36, to get"); the mock-up shows the picker and its note only (craft-pick-1440, craft-pick-360). The picker itself (two recipes, same words) matches.

## Pictures

lists, get, get-edit, get-open, get-timed, get-reduction, get-fish, craft, craft-pick, wanted and wanted-pick, each at 1440 and 360. Differences by picture, besides I1 to I18:

- lists-1440, lists-360: V5 (360), V6 (360), V17.
- get-1440, get-360: V1, V2, V3, V4, V6 (360), V7, V8, V15.
- get-edit: V1, V2, V3, V4, V19 (not visible in these pictures).
- get-open: V1, V2, V3, V9, V18.
- get-timed: V1, V2, V3, V9, V10, V11.
- get-reduction: V1, V9, V12.
- get-fish: V2, V4, V11 (360).
- craft: V1, V6 (360), V13, V14, V15.
- craft-pick: V13, V14, V19, V20.
- wanted: V1, V6 (360), V15, V16. Not checked: "Show all 46" after 40 rows is below the viewport.
- wanted-pick: V1, V2, V16, V20. Not re-viewed in detail beside its mock-up picture.
