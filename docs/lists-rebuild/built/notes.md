# Built Lists screens against the approved mock-ups, third comparison (after batches D1 and D2, 2026-12-01)

Pictures are of the rebuilt site (branch claude/lists-rebuild at dd8b3d3) served with `node tracker/command-center/serve.js`, real game data (7.57h1), Chromium, deviceScaleFactor 1, viewport only: 1440 x 1000 in Crystarium Dawnglass light and 360 x 800 in Azure Dragoon dark. Same state as before: one list "Smithing, levels 50 to 70", character 1, the mock-up's 46 wanted items (generator `docs/lists-rebuild/tools/make-mock.mjs`) with its typed "have" amounts. Prices come from a stand-in for Universalis (not the market); the clock is the real one. A picture of an opened row, a picker or an edit is taken after scrolling that row into view. The row is opened through its one `[data-act=row]` button. Nothing was fixed in this step; differences are only listed. Marks: **I** = intended, **V** = the second comparison's unintended list, **W** = unintended and still there.

Marks: **I** = intended (an owner ruling or spec line is named); **V** = unintended (no ruling or spec line makes it so). Each V has one number, used in every picture it appears in. The first comparison's U1 to U15 are answered in "Old U items". The second comparison's 20 unintended differences (V1 to V20) are answered below as resolved or not; what is still different now is listed as W1 to W20. I looked at every one of the 22 pairs, including wanted-pick, get-reduction-360, get-timed-360 and get-fish-1440, which the second comparison skipped. The get-reduction picture at 360 px was first taken on the Wanted tab (the script's click landed on the row's "for the wanted item" link); the shooting script now clicks the row's top left corner, as the checks do, and both get-reduction and get-fish were taken again.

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
- **I19** Rule over mock-up (D1/D2): one filled primary per screen, so Your lists "Open" is a seal-coloured outline, not the mock-up's filled button (lists-1440, lists-360). The one filled primary is "New list"; in an opened row it is "Have all".
- **I20** Rule over mock-up (D1/D2, P3a, P3b, P3c): the phone band keeps the figure beside the list name, not stacked under it as the mock-up draws, so the first row stays within 273, 330 or 313 px under the header (every phone picture with a band).
- **I21** Rule over mock-up (D1/D2): the mock-up's shorter alarm wording is not used; the alarm keeps its caveat ("this device only, while Lists is open"), in the opened row at 1440 and in the fold on a phone (get-timed).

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

## The second comparison's V1 to V20

- **V1** resolved: the state word is the condensed display face in every picture (GATHER, TO DO, BUY, WAIT).
- **V2** resolved: a bordered 40 px opener, down closed and up open, from 701 px; on a phone the small chevron at the end of the name.
- **V3** resolved: the have boxes stand in one column and the label has room before its box. (The leader dots now touch the label, W8.)
- **V4** resolved for the figures (prices, coordinates, levels are bold data figures); the job icon in gather rows stays (W9).
- **V5** resolved: the phone's italic line runs to the end ("game data 7.57h1"). The name wraps to two lines because the figure stands beside it (I20).
- **V6** resolved: the blocks run across the phone band's whole width and no word wraps. The figure beside the name is I20; the blocks are lower than the mock-up's (W18).
- **V7** resolved: the timed line's names are underlined links.
- **V8** resolved: a row at 1440 is about 53 px (the mock-up's 52 px).
- **V9** resolved: "Have all" is the filled seal button, "Show position" and "Hide position" are bordered buttons.
- **V10** partly: the alarm is a switch (resolved); the repeated node line stays (W12).
- **V11** partly: the grid is open as drawn at 1440 in get-timed and get-fish; it is also open in get-open, where the mock-up draws it closed (W11).
- **V12** resolved: "Planned as gathering" is said once. The names to reduce are plain bold text, not links, because this list has no row for them (I2).
- **V13** resolved: every craft row has the have box and "of N".
- **V14** resolved: the chapter heads are the job's name only.
- **V15** resolved: the inactive rail and bottom-bar icons are in the muted ink.
- **V16** resolved: a ready Wanted row is a filled slate block and muted.
- **V17** resolved as ruled: "Open" is in the seal colour and not filled (I19); on a phone the chevron stands between name and figure.
- **V18** not resolved: no "Made from" (data), "2 purchases" where the mock-up says "50 more sellers", and the position block is there because the grid is open (W11).
- **V19** resolved in behaviour (D1: rows whose figures changed carry "updated"); not visible in the pictures, because typing 13 Darksteel Ore changes no figure of a craft row here.
- **V20** partly: Price, Used in and Made from no longer sit under the picker; "More for this item" and, on a phone, a minus-and-plus stepper do (W17).

## Unintended differences still there (W)

- **W1** lists-1440: the band's three blocks end about 215 px short of the band's right edge; the mock-up's run to it.
- **W2** lists-1440, lists-360: the list name on a card is bold sans; the mock-up sets it in the serif face. At 1440 the card is about 76 px high (mock-up 53 px) and its dotted leader is about 30 px long, not the long leader to the figure.
- **W3** lists-360: the card's state block is about 95 px wide (mock-up 55 px), so the name is cut ("Smithing, levels 50 t..."), the facts take three lines and the card is about 86 px high (mock-up 53 px).
- **W4** 1440, every picture with a count block ("41 LEFT", "5 LEFT", "1 LIST"): the block ends about 10 px past the ledger's right edge (1428 against 1418).
- **W5** 1440, every picture: the add box's name field is about 420 px wide (mock-up 145 px), so the amount box and "Add" stand further right.
- **W6** 1440, every picture: the rail's labels are a wide sans ("YOUR LISTS" on two lines); the mock-up's are condensed on one line.
- **W7** get-1440, get-360 and every picture with the timed line: the mock-up's seal-coloured left edge on the "Timed now and next" line is not drawn.
- **W8** 1440, every To get, To craft and Wanted row: the dotted leader runs up to the "HAVE" label; the mock-up leaves about 18 px.
- **W9** 1440, gather rows: a job icon stands before "Miner 50", "Botanist 50", "Fisher 25" in the facts; the mock-up has none.
- **W10** 360, gather and fish rows (get-edit, get-timed, get-reduction, get-fish): the facts line begins with a stray "·" where the job words are hidden.
- **W11** 1440, opened rows (get-open, get-timed, get-fish): the grid is open and the buttons sit at the bottom, so the row is 330 to 375 px high with a 100 to 220 px empty gap (mock-up 195 to 215 px, with the buttons beside the grid; in get-open the grid is closed).
- **W12** get-timed, get-fish, 1440 and 360: the opened row carries a node line ("MIN Lv. 50 Unspoiled Mineral Deposit ...", "FSH Lv. 25 Verdant Drop ...") that repeats the position the grid and spot line give; the mock-up has none.
- **W13** get-open-360: the opened merchant row is longer than the mock-up's, with a "Cheaper" paragraph, and the Desynth line reads "Adamantite Revolver and 5 more" and then a second "and 1 more" link.
- **W14** get-reduction: the opened row has no "Planned as" label and its Reduce text is long (positions, "always up"); on a phone the order is Price, Reduce, a minus-and-plus stepper and "Have all", and "Trade instead" is not in the picture (the row runs under the bottom bar).
- **W15** craft-1440, craft-360, craft-pick: every craft row's facts say "N crafts · makes N" (even "1 craft · makes 1"); the mock-up says only "makes N" where more than one is made.
- **W16** wanted-1440, wanted-360, wanted-pick: Sungilt Aethersand says "Not crafted"; the mock-up says "Reduction or a scrip trade, not crafted".
- **W17** wanted-pick, craft-pick: under the picker the opened row has "More for this item", and on a phone (wanted-pick-360) a minus-and-plus stepper; the mock-up shows the picker and its note only.
- **W18** 360, every picture with a band: the state blocks are about 41 px high (mock-up 50 px).
- **W20** 360, closed timed rows (get-edit, get-timed, get-reduction, get-fish): the facts say "opens 13:00, in 37 min" with the Eorzea clock time, the mock-up says "opens in 32 min" (check C220 holds the clock-time wording; it is not changed here).
- **W19** 1440, every picture with a band: the band starts at 97 px, the mock-up's at 108 px, so the gap under the header is about 8 px instead of 19 px.

## Pictures

lists, get, get-edit, get-open, get-timed, get-reduction, get-fish, craft, craft-pick, wanted and wanted-pick, each at 1440 and 360 (22 pictures). Differences by picture, besides I1 to I21:

- lists-1440: W1, W2, W4, W5, W6. lists-360: W2, W3.
- get-1440, get-360: W4, W5, W6, W7, W8, W9 (1440), W18 (360), W19 (1440).
- get-edit: W4, W7, W8, W9 (1440), W10 and W20 (360).
- get-open: W6, W11 (1440), W13 (360).
- get-timed: W9 (1440), W10 and W20 (360), W11 (1440), W12.
- get-reduction: W9 (1440), W10 and W20 (360), W14.
- get-fish: W9 (1440), W10 (360), W11 (1440), W12.
- craft: W4, W15, W18 (360). craft-pick: W15, W17.
- wanted: W4, W16, W18 (360). wanted-pick: W16, W17.
