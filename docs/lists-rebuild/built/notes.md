# Built Lists screens against the approved mock-ups, fifth comparison (after batch G, 2026-12-02)

Pictures are of the rebuilt site (branch claude/lists-rebuild after batch F) served with `node tracker/command-center/serve.js`, real game data (7.57h1), Chromium, deviceScaleFactor 1, viewport only: 1440 x 1000 in Crystarium Dawnglass light and 360 x 800 in Azure Dragoon dark. Same state and script as before (rows opened by clicking their top-left corner): one list "Smithing, levels 50 to 70", character 1, the mock-up's 46 wanted items (generator `docs/lists-rebuild/tools/make-mock.mjs`) with its typed "have" amounts. Prices come from a stand-in for Universalis (not the market); the clock is the real one. A picture of an opened row, a picker or an edit is taken after scrolling that row into view. The row is opened through its one `[data-act=row]` button. The 22 pictures were re-shot after batch G with the same script; differences are listed below.

Marks: **I** = intended (an owner ruling or spec line is named); **V**, **W** = the second and third comparisons' unintended lists, answered below as resolved or not; **X** = unintended and still there after E1 and E2. The first comparison's U1 to U15 are answered in "Old U items". I looked at every one of the 22 pairs, including wanted-pick, get-reduction-360, get-timed-360 and get-fish-1440, which the second comparison skipped. All 22 pictures were re-shot and each shows the screen its name says (get-reduction-360 shows Sungilt Aethersand opened on To get). In get-open-360, get-timed-360 and get-fish-360 the bottom bar cuts the end of the opened row (the buttons); the shot is not scrolled further.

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
- **I22** Owner decision (fold and short lists): after three names a list says "and N more" (the mock-up lists all five Reduce names) in get-reduction.
- **I23** Owner ruling (the orchestrator's, batch F): the "More for this item" link stays in every opened row and under the recipe picker (extra controls stay reachable). It costs no height where the row has buttons: from 701 px it stands on the buttons' line (after "Hide position" or "N more spots"); on a phone it is last and one 40 px line (get-timed, get-fish, get-open, get-reduction; craft-pick and wanted-pick keep it on a line of its own because those rows have no buttons).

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

## Answers to V1 to V20 (the V items not listed here were resolved in the third comparison)

- **V10** resolved: the alarm is a switch and the repeated node line is gone (get-timed, get-fish, both widths).
- **V11** resolved for the state of the grid (closed in get-open, open in get-timed and get-fish at 1440); its place in the row is X3.
- **V18** partly: the opened merchant row has no grid block unless asked (resolved); "2 purchases" still stands where the mock-up says "50 more sellers" (X5); "Made from" is absent because the data has none for this item (I2).
- **V20** partly: Price, Used in and Made from are not under the picker, and no stepper stands under it now; "More for this item" still does (X7).

## The third comparison's W1 to W20

- **W1** resolved: the band's three blocks run to the band's right edge (lists-1440).
- **W2** resolved: the card name is in the serif face; the card is about 56 px high (mock-up 53 px) with a long leader.
- **W3** resolved: the name is whole, the state block is about 60 px wide; one word of the facts ("Dec") wraps, see X14.
- **W4** resolved: the count block ends at 1418, as drawn.
- **W5** resolved: the add box's name field is about 145 px.
- **W6** resolved: the rail's labels are condensed on one line.
- **W7** resolved: the timed line has the seal-coloured left edge.
- **W8** resolved: the leader stops about 18 px before "HAVE".
- **W9** resolved: no job icon in gather rows' facts.
- **W10** resolved: no stray "·" at the start of the facts line at 360.
- **W11** not resolved at 1440 in get-timed and get-fish (X3); in get-open the grid is now closed as drawn.
- **W12** resolved: the node line is gone.
- **W13** resolved at 360 (no "Cheaper" paragraph, one "and 5 more"); not at 1440, where "Cheaper" and "Position" lines remain (X4).
- **W14** resolved: "Planned as" is there, the order on a phone is Planned as, Reduce, Or trade, Used in, Price, buttons; "Trade instead" is in the picture. What is left is X6.
- **W15** resolved: facts say "makes N" only where more than one is made.
- **W16** resolved: "Reduction or a scrip trade, not crafted".
- **W17** partly: no stepper under the picker now; "More for this item" remains (X7).
- **W18** resolved: the phone's state blocks are about 47 px high (mock-up 50 px).
- **W19** resolved: the band starts at 108 px at 1440.
- **W20** resolved: closed timed rows say "opens in N min".

## The fourth comparison's X1 to X14, answered after batch F

- **X1** resolved except a residue of wording: the band's title block is as wide as its words and the figure's column follows it (the block centre is 767 px in To get against the mock-up's 739, 660 on Your lists against 655; craft and wanted 806 and 823 against about 760: the mock-up's italic lines are longer than "46 wanted items . Character c1"). The italic line is short; the prices region and the data version are in its title and the data version is a line of List settings.
- **X2** resolved: no progress line, no tint on a part-held row (check C230, LV2 reworded).
- **X3** resolved at 1440: the timed row is 210 px (mock-up 212), the fish row 200 px (207); left column Opens, Alarm, Used in, Price, Voyage (Fish, Hookset, Bait, Used in, Price for a fish), right column the grid with the spot and the aetheryte beside it and the buttons under those words; the grid's note is in the fold. The two columns are equal when a grid is drawn (the mock-up's are 1.25 to 1) so the buttons and the quiet links fit one line, so the grid stands about 64 px further left than the mock-up's. A phone: 409 to 460 px (was 432 to 449 plus the tall price lines), same order as drawn, under the 560 px rule.
- **X4** resolved: no "Cheaper" or "Position" line in the row; both are lines of the fold ("More for this item"). The merchant row is 185 px (mock-up 218; the mock-up draws more lines for its example item).
- **X5** resolved: "817 gil, just now" / "N min ago" (the figure bold); "Price details" (before tax, region, cheapest world, fetch time) is a line of the fold on every opened row, craft rows too; the Buy line has no "N purchases".
- **X6** the "and N more" part is now intended (I22); the other part (at 1440 Price stands in the right column above the buttons, not in the list) was not in batch F and stands as Y4.
- **X7** now intended (I23); on the button line from 701 px, one 40 px line on a phone.
- **X8** resolved: Hookset before Bait.
- **X9** resolved: a phone's timed line names one site and "+N" on one line (47 px, mock-up about 52).
- **X10** resolved: the blurb stands in the heading's column beside the numeral (To get 58 px, mock-up 59). It is Lists' own element (the shared one hides its line on a phone, M6).
- **X11** resolved: closed craft and wanted rows are 64 px on a phone (all wanted rows; every craft row but one whose facts run to three lines, 77 px). The mock-up's own rows measure 64 px when measured in its page (one 78 px); the 55 to 62 px read from its picture was not what its page gives.
- **X12** resolved: no job icon on the recipe picker's options.
- **X13** resolved: no instruction under the character on Your lists on a phone.
- **X14** resolved: "made 2 Dec" never wraps.
- The phone's bottom padding is 144 px against the 64 px bottom bar; the buttons of the last opened row scroll clear (C230).

## The fifth comparison's Y1 to Y4, answered after batch G (all four resolved)

- **Y1** resolved: a phone's band has no italic line (lists-360 and every phone picture with a band); its title attribute, the game data line and the name in List settings stay, and the combined view's links stay. First rows moved up; P3a, P3b, P3c hold.
- **Y2** resolved: at 1440 the opened row's content starts at the name column (as the mock-up's drawer) and the columns are 1.25 to 1 again; the grid is at 881 px (mock-up 880), the timed row 210 px (mock-up 215 measured in its page), the fish row 200 (208). The "More for this item" link wraps under the buttons in the timed row (they fill the line) and stands beside them in the fish row.
- **Y3** resolved: from 701 px the picker's quiet link ends its note line; ingredients 14 px, option rows and the picker's bottom margin tighter. craft-pick 236 px (mock-up 234), wanted-pick 265 px (mock-up 266). A phone keeps the link on a line of its own.
- **Y4** resolved: at 1440 a reduction row's Price is the last labelled line of the left column (the row is 221 px, mock-up 249).

## Z1, found by the orchestrator viewing the composites after batch G (resolved in batch H)

- **Z1** resolved: on a phone the band's list name ("Smithing, levels 50 to 70" wraps to two lines at 360 px) was cut by the state blocks (wanted-360, craft-360, get-open-360, wanted-pick-360). The name now wraps to at most two lines and the band grows by that line (option 1; no smaller name, no ellipsis for names that fit two lines). A name longer than two lines (the field takes 60 characters) ends in an ellipsis and its whole text is in the title attribute and in List settings. Measured at 360 px with the real seed: first row 261 px (To get with the timed line, limit 330), 185 (To craft) and 181 (Wanted) under the masthead, limit 273 (P3a); at 320 px 267, 185 and 207. A wide face at 320 px can push the seed name past two lines; it then ends in the same ellipsis. Check C233 measures the text of the name in every band at 320, 360, 412 and 700 px in four face sets.

## Z2, found by the orchestrator viewing get-reduction-360 after batch H (resolved in batch I)

- **Z2** resolved in batch I, but it caused Z3: on a phone an opened row's label "PLANNED AS" (and "MADE FROM" on a craft row) ran into its value, being one line in a 74 px column. The label is now a float of the column's width less a 6 px gap (68 px on a phone, 110 px from 701 px), so a label longer than its column wraps onto a second line inside it and the line grows by that line; no word is broken. The tallest opened phone row at 360 px (every row of To get, To craft and Wanted, real faces) went from 468 px to 479 px (P2b aim 560). Check C234 opens every row of the three tabs at 320, 360, 412, 768 and 1440 px in the four face sets and tests every label against all other text and controls; seen failing on the earlier style.

## Z3, found by the orchestrator viewing get-reduction-360 after batch I (resolved in batch J)

- **Z3** resolved: batch I made the label a float with the value flowing beside it, so a value that wrapped ("plan cannot count how many.", "scrip exchange, Ul'dah - Steps of Thal") ran back under the label column, to the row's left edge; the drawn mock-up keeps every line of a value in the value column (a hanging indent). The line now has the column as left padding (74 px on a phone, 116 px from 701 px, the widths before batch I) and the label is a float with a negative left margin that puts it in that padding (68 px, 110 px, less a 6 px gap), wrapping there; the line's block (flow-root) is as tall as its label when the label is taller. The tallest opened phone row at 360 px (every row of To get, To craft and Wanted, real faces) is 468 px (batch I: 479 px, before: 468 px; P2b aim 560). Check C234 now also tests that every line of a value and every control in a labelled line starts right of the label column and that the line holds its label; seen failing with batch I's float (padding removed, 6 px margin) restored. Re-shot: get-reduction-360 only (the other drawer pictures show no wrapped value or differ only in the clock); the orchestrator will view it.
- **C232 on the hosted runner** (the Wanted recipe picker row measured 294 px against 266 at 1,440 px): reproduced here with the system faces (no web fonts 295, a wider face 294 px). The built row is not taller than the mock-up's in the same face: the mock-up's own row, rendered live in the same browser and faces, is 310 and 305 px there (266 and 266 with the web faces and with the tall Thai face; To craft 236 against 234). The check now compares the built picker rows with the mock-up's own rendered in each of the four face sets (not taller by more than 8 px; in the two system faces up to 16 px shorter) instead of the fixed 234 and 266 px. The layout is unchanged.

No other new difference (Z list): none.

## Pictures

lists, get, get-edit, get-open, get-timed, get-reduction, get-fish, craft, craft-pick, wanted and wanted-pick, each at 1440 and 360 (22 pictures, all re-shot after batch F and viewed beside their mock-ups). Differences by picture, besides I1 to I23:

- After batch G the builder of that batch viewed 5 of the composites and the orchestrator viewed the other 17; none showed a difference besides I1 to I23, but the orchestrator's view found Z1 in four 360 pictures (see above).
- Batch H re-shot all 11 pictures at 360 (lists, get, get-edit, get-open, get-timed, get-reduction, get-fish, craft, craft-pick, wanted, wanted-pick; the 1440 pictures are unchanged and were not re-shot into the repository) and rebuilt their composites in the session's scratch folder. The builder of batch H did not view them; the orchestrator will view them.
- Batch I re-shot get-reduction-360 only (the one picture whose drawer changed; the other pictures differ from the committed ones only by the clock and the stand-in prices, and the 1440 pictures are unchanged) and rebuilt its composite in the session's scratch folder. The builder of batch I viewed a crop of the new picture and a before and after of get-open-360, not the composite; the orchestrator will view the re-shot picture.
