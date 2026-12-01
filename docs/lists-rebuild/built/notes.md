# Built Lists screens against the approved mock-ups (work item P13, 2026-12-01)

Pictures are of the built site served with `node tracker/command-center/serve.js`, real game data (7.57h1), Chromium, deviceScaleFactor 1, viewport only: 1440 x 1000 in Crystarium Dawnglass light and 360 x 800 in Azure Dragoon dark. Same state as the mock-ups as far as the real data allows: one list "Smithing, levels 50 to 70", character 1, the mock-up's 46 wanted items (the generator of `docs/lists-rebuild/tools/make-mock.mjs`), and its typed "have" amounts. The prices come from a stand-in for Universalis (not the market); the clock is the real one. A picture of an opened row, a picker or an edit is taken after scrolling that row into view, as in the mock-up pictures of phones. Nothing was fixed; unintended differences are only listed.

Marks: **I** = intended (the owner decision or spec line is named); **U** = unintended (no owner decision or spec line makes it so). Each U has one number, used in every picture it appears in. Total: 15 unintended differences (U1 to U15).

## Intended differences (all pictures unless stated)

- **I1** The mock-up's "MOCK-UP . EXAMPLE FIGURES" label and its foot note are not in the app (mock-up only).
- **I2** State, not design: the mock-up drew a hand-made plan for two characters and three lists; the app plans from the real engine for one list and one character ("Character c1"). So row counts (81 rows left, not 94), chapter contents (41 merchant rows, not 45), chapters V to VIII (market, currencies, other, left over), row order, and which rows exist (for example no Clear Glass Lens, no Shovelnose Catfish row: the engine plans Sungilt Aethersand as gathering, spec section 12 "Wording"/Q6 A) differ. The mock-up's get-open and get-fish rows were replaced by Adamantite Nugget (merchant) and Yugr'am Salmon (fish).
- **I3** Times, countdowns, prices and ages are examples in the mock-up ("Eorzea 02:10 (example clock)", "EXAMPLE" tag); the app shows the real clock and the stand-in prices.
- **I4** Section 12 "Wording" (P12): "Gather" for an always-up node, "Open" for a timed node open now; the fading "Undo" line (commit c1cd797).
- **I5** Spec section 12, "Opened Lists row on a phone raised to 600 px": the "More for this item" fold, and Used in / Made from / desynth showing 3 names then "and N more" (seen in get-open-360 and get-fish-360).
- **I6** Phone exceptions P3b (330 px, with the timed line) and P3c (313 px, only while the patch notice shows; no notice shows in these pictures, so P3c does not apply).
- **I7** Section 12 and Q2: every section opens by default in the app (the mock-up closed sections only to bring a row into view), and the picker scrolls on a phone ("picker scroll on phone").
- **I8** "Window length from Teamcraft data" is said once per screen in the foot note, below the viewport in every picture.

## Unintended differences (numbered once)

- **U1** The add-an-item box, amount and Add button: the mock-up has them in the header; the app has them in the answer band (desktop) and behind a "+" button / a field under the band (phone).
- **U2** The header navigation has no "Bourse" link in the app; the mock-up has it.
- **U3** A row's left block: the mock-up shows one word on the way ("BUY", "NOW", "OPEN", "LATER", "WAIT", "TO DO"); the app shows a large figure over a different word ("2 TO GET", "30 GATHER", "2 CRAFTS", "1 WANTED") and, on craft rows, striped blocks.
- **U4** Row controls: the mock-up has one have box, "of N" and one chevron button at rest (Have all inside the opened row); the app has minus and plus steppers and a "Have all" button on each closed row at 1440, a chevron beside the name, and no "of N" (on a phone, no "of N" under the box).
- **U5** The facts line: the mock-up reads "seller, place . price each . for X"; the app reads "need N, have M (N purchases) . Sold by seller in place for N gil each . for X" (longer, cut off with "..." at times), and its "for X" link is not underlined as in the mock-up on a phone.
- **U6** A small empty circle is drawn over the facts line next to the "for X" link on every row, at both widths (it overlaps text on a phone).
- **U7** The answer band: the mock-up shows rows left to get with Open now / Later / Done / No way blocks, the kicker "Still to get:" and an italic instruction line; the app shows "Character c1" as the kicker, no instruction line, a name cut off ("Smithing, le...", "Smithing, levels 50 t..."), and three totals (383 to get, 49 to craft, 1614 to earn) instead of the state blocks.
- **U8** The side rail (desktop) and bottom bar (phone): the mock-up says "Your lists / To get / To craft / Wanted" with row counts (94, 25, 46); the app says "Lists / To get / To craft / Wanted", counts units (383, 49), and the rail is narrower.
- **U9** Chapter heads: the app adds "(gil)" to "Buy from a merchant" and a "Trades need 14 Ixali Oaknot . 1,600 Skybuilders' Scrip" line; the content column is about 1240 px wide at 1440 (the mock-up's is about 1304 px).
- **U10** The opened row at 1440: the mock-up lays Used in / Made from / Buy at the left and Price / Desynth / Voyage at the right, with Have all and Show position as the only buttons; the app stacks labelled lines in one column and adds a "Get it by" drop-down, "Need it in high quality", "Craft it instead" / "Trade instead", "Order of ways", "Copy name".
- **U11** The status line after an edit does not say which rows followed ("3 rows followed: Darksteel Nugget, Darksteel Ingot, Darksteel Ingot (wanted)"); it is a dark bar over the rows, not a line under the band, and on a phone it covers part of the opened row (craft-pick-360).
- **U12** To craft: the app has no Can make now / Waiting / Done blocks and no Wait / Done words per row; it adds Master/Star/"Book not ticked" tags, job glyphs, "Made 1" / "Made all" buttons and "N recipes" links; the mock-up has neither.
- **U13** Wanted: the app has job glyphs, CRAFT / MERCHANT tags and a "Mark done" button on each row, a "46 ITEMS" badge, and no Ready / To do / Done blocks; the mock-up has "TO DO" / "READY" words, a "41 TO DO" badge and a "Mark done" link only on ready rows.
- **U14** Your lists: the app has "New list" and "From the crafting log" buttons above the list, a "Combined view" button, a "5 of 46 ready" figure, an "In combined view" tick box and a "..." button on the row, and no Open button; the mock-up has a Going / Ready / Done word, an Open button and a large "New list" seal below. The band says "1 list" with Ready / Going / Done; the mock-up says 95 rows left. The content column ends at about 1256 px at 1440 (the mock-up's at about 1416 px).
- **U15** On a phone the band is stacked differently: list name, "+" and List settings beside it, "Character totals" under the figures (the mock-up: add-an-item row above the band, the band, then the state blocks).

## Pictures

### lists-1440.png and lists-360.png
**Your lists shows the one list with its 383 still to get and its 5 of 46 ready, with New list and From the crafting log within reach.** Differences: I1, I2 (one list, one character), U14, U7 (kicker/band), U15 on the phone.

### get-1440.png and get-360.png
**To get opens on Buy from a merchant with every section open, the Timed now and next line above it and the first rows' Have boxes at 0.** Differences: I1, I2, I3, I7, I6; U1, U2 (1440), U3, U4, U5, U6, U7, U8, U9, U15 (360).

### get-edit-1440.png and get-edit-360.png
**Typing 13 in Darksteel Ore's have box shows "Changed what you have of Darksteel Ore." with Undo, in the same screen with no reload.** Differences: I2, I3, I4, I7 (sections open, not closed as drawn); U3, U4, U5, U6, U11. The picture is scrolled to the edited row.

### get-open-1440.png and get-open-360.png
**Opening Adamantite Nugget shows who sells it, the price, the cheaper way, what it desynthesises, what it is used in and where to go, inside the row.** Differences: I2 (a different merchant row), I3, I5 (3-name cap, "and 1 more", More for this item on the phone); U3, U4, U5, U6, U10, U15 (360).

### get-timed-1440.png and get-timed-360.png
**Opening Darksteel Ore shows its node, the minutes until it opens and an alarm tick, and its row stays among the gathering rows.** Differences: I2, I3 (the node is closed now: it says "opens 01:00 Eorzea time, in 38 min", the mock-up "open now, closes in 5 min"), I4, I5; U3, U4, U5, U6, U10.

### get-reduction-1440.png and get-reduction-360.png
**Sungilt Aethersand is planned as gathering and its opened row lists the fish and items to reduce, with the scrip trade one tap away ("Trade instead").** Differences: I2, I4; U3, U4, U5, U6, U10 (the app adds "Used in", "Or trade" and a "Trade instead" button; the mock-up has "Planned as", "Reduce" and Have all).

### get-fish-1440.png and get-fish-360.png
**Opening Yugr'am Salmon shows its bait, hookset, spots and the craft that needs it, in the same row.** Differences: I2 (Shovelnose Catfish is not a row in the real plan, so another fish row is shown), I5 ("3 more spots", "More for this item"); U3, U4, U5, U6, U10.

### craft-1440.png and craft-360.png
**To craft lists the crafts by crafter, in the order that each craft comes after the crafts that make its materials, with counts of crafts left.** Differences: I2 (Goldsmith first, 8 chapters, 49 crafts); U3, U6, U7, U8, U12, U15 (360).

### craft-pick-1440.png and craft-pick-360.png
**Darksteel Nugget shows "2 recipes", and opening it lists Blacksmith (default) and Armorer with their materials and the line that the choice is kept for this item on every list.** Differences: I2, I3, I7 (picker scroll on the phone); U3, U6, U11 (the Undo bar covers the picker's foot on the phone), U12; the picker itself matches the mock-up (same words, same two recipes).

### wanted-1440.png and wanted-360.png
**Wanted lists the 46 items this list is for, each with its amount and a way to mark it done.** Differences: I2; U3, U4, U6, U7, U8, U13, U15 (360). Not checked: "Show all 46" after 40 rows is below the viewport.

### wanted-pick-1440.png and wanted-pick-360.png
**Paladin's Mighty Levin Arms shows "2 recipes" and its picker lists Blacksmith and Armorer with "Same ingredients as" on both.** Differences: I2, I7; U3, U4, U6, U13, U15 (360); the picker itself matches the mock-up.
