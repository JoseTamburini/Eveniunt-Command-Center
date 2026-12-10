# Built Atelier screens against the approved mock-ups (work item T8, 2026-12-07)

**How the pictures were made.** `node docs/atelier-move/tools/shoot-built.mjs` starts the hosted site with `tracker/command-center/serve.js` (the Atelier's own `atelier/` copy, no service worker) and drives it in Chromium with real clicks and keys: the stored appearance choice is set the way the app stores it; the one-time "New home" notice is closed with its button; the page is walked through the screens in the order a player would reach them (search across jobs, pick a recipe, choose a food, type CP 650620, solve, Save, type CP 560, the Nachos recipe, the expert Goldsmith bench at two stat sets, the guide, a long solve, a Cosmic mission, the Stellar missions and Custom modes, the two sheets). Chromium, deviceScaleFactor 1, viewport only, no `-full` variants: 1440 x 1000 in Crystarium Dawnglass light, 360 x 800 and 390 x 844 in Azure Dragoon dark. The 49 pictures here were shot with the real solver (about 2 minutes); the script reads nothing but the page. They were shot again after the fixes (the section "Resolved after the first comparison" below); the "Differences" under each picture list what is still different.

**Stand-ins, only where the mock-ups used them.** The recipes and stats are fixed to the mock-ups' (`docs/atelier-move/data/figures.json`, written by `capture.mjs`): the Culinarian's Rarefied Tacos de Carne Asada (4,900 / 4,800 / 620), Nachos, the expert Grade 3 Artisanal Skybuilders' Goldsmithing Bench at 3,300 / 3,400 / 540, then 3,600 / 3,500 / 580, then 4,200 / 4,000 / 600 for the long solve, and the Cosmic mission Habitat Insulation. The text typed is the mock-up's too ("Rarefied Tacos", CP 650620, CP 560). No figure is typed by hand; every number on a built picture is the app's own. Check C243 (`tracker/command-center/check.js`) runs the same script into a scratch folder with `STANDIN=1`: each solve is then answered with the rotation `figures.json` recorded for that recipe and Craftsmanship (the food-and-medicine searches find nothing), so the check stays under about 3 minutes; the pictures committed here were not made that way. Each picture is shot only after a DOM marker (the screen's own state and words, not pixels) says the app shows the screen its name says; a screen whose marker fails is not shot and the run fails.

**Shooter, not app.** On a computer the script scrolls to the result (chapter III, the guide, the saved list) as the mock-ups did; on a phone it does nothing of the kind: the app's own landing (P3e) decides where the page stops. A page without a focus is shot from the top. A toast from the last click is waited out, except on the picked pictures, where the mock-up draws one too.

**Found while shooting and fixed.** The first built picture of Stellar missions had every mission's head line covering the recipe under it (`crafting/atelier/src/atelier.css`: the padding rule that clears the head was written for `.log-h` only). One line added for `.mission-h`; the built copies were rebuilt. The pictures below are of the fixed page.

**Marks.** **I** = intended, with the owner ruling or spec line; **X** = not intended, nothing explained away. I opened every one of the 49 pairs with the Read tool, the mock-up picture and the built picture side by side: 49 of 49 (not a sample). The 1440 pictures of the expert guide and the guide, and all pictures of the guide, expert-macro and Cosmic screens, were opened from the final shoot; the others were opened from the shoot just before the last two one-line fixes (the single flag, "Pick a mission first"), which changed no other picture (only the missions 1440 picture, opened again afterwards).

## Intended differences

- **I1** Mock-up only: the "MOCK-UP . EXAMPLE FIGURES" label in the header, the foot note, and the "Bourse" link in the header (owner ruling U2 of the Lists move: no Bourse link). The foot of the built page is the app's "Powered by Raphael ..." line.
- **I2** State, not design: figures come from this run, not the mock-ups' run. Solve seconds differ (30.3 s against 31.8 s and so on), the guide's sim counts and elapsed times differ a little, history and saved lists hold what this walk made (1 saved, 1 to 7 past solves) where the mock-up drew 7 past solves, and the solving screen is caught at a different second.
- **I2b** Mock-up Custom phone page draws the fixed Solve bar over the last field; so does the app (owner ruling Q3 A).
- **I3** Phone, before a recipe is picked: the band is one short line (title and count) and the list starts high (owner ruling 3, 2026-12-06; design rules P3d).
- **I4** Phone result screens: the app scrolls the first macro card, the guide step or the first saved row into view itself, so the band and the head of the work are on screen above it and the notes sit where the app puts them (owner ruling 2026-12-07, design rules P3e; spec section 10). The mock-up's phone pictures were scrolled by hand to the notes.
- **I5** Owner design rule (`crafting/atelier/README.md`, "Design rules set by the owner"): Appearance follows ChatGPT's Appearance settings, so the settings sheet is the shared appearance panel (mode tiles, theme tools, accent, background, foreground, Advanced) titled "Settings", and the Workbook part below it; the mock-up drew plain selects titled "Atelier settings" (sheets, 1440 and phone).
- **I6** (was part of X8) The focus ring stays on the Job level field after the CP field is left with Tab (picked at 1440). It is correct keyboard behaviour and is kept; the mock-up draws none because it is a still picture.

## Resolved after the first comparison

Each fix has a test in `crafting/atelier/tests/atelier.test.js` (AT-G1 to AT-G11) that fails on the earlier build and passes now; the pictures above were shot again.

- **X1** The search label reads "Search recipes" (AT-G1).
- **X3** Before a recipe is picked, Target quality reads "Pick a recipe first" (AT-G1).
- **X4** The picked row carries `aria-current` and the selected look (it only got a half of that before, and only until the list was redrawn); a search across jobs has the "All jobs" head with its count (AT-G1).
- **X5** (head line only) A mission's head line reads "Class D · CRP · Name", sits in the flow and wraps; no ellipsis cuts the name at 1440 or at 360 (AT-G2). The counts with "Active job only" are X5/X16 below.
- **X6** "1 found in all jobs", "4 found in all jobs"; "1 recipe" and "N recipes", "1 mission recipe" and "N mission recipes" elsewhere (AT-G1, AT-G2).
- **X9** The fixed bar shows no node count until it is above 0; the seconds are always there (AT-G3).
- **X10 / X10b** The out-of-date note names what changed: "(CP 620); the fields now say CP 560". Every stat, setting, food, medicine, HQ material, target and solver option that differs is named, at most three, then "and N more" (twice, once in each list); put back, it falls back to the plain sentence (AT-G4).
- **X11** On a phone a note over 110 letters of text is folded to three lines with a "Show all" button (a real button, keyboard-reachable, `aria-expanded`); it is not drawn on a computer; the open state survives a redraw (AT-G5). AT-A7, AT-A7b and check C202 (the P3e landing) pass.
- **X12** At 1440 the thread labels wrap between words instead of being cut (the label column is 112 px, the thread rows 28 px, the columns 44 px as in the mock-up, so 19 steps show); the strip's box stays inside its column and scrolls inside, measured at 21, 34 and 60 steps (AT-G6).
- **X15** The paste sheet is titled "Paste a config" (AT-G1).
- **X17** The Custom field reads "Your level" (AT-G1).
- **X20** The Remove confirmation takes the mock-up's roles (`--g` border, `--w` fill) in the Atelier's own style sheet; no shared part was touched (AT-G10).
- **X22** Verdict wording as the mock-up writes it for the guide, macro, reliable and checking verdicts ("... quality in 1% of 3,000 simulated crafts"), "Start the guide", "Apply food and medicine" (AT-G7).
- **X23** The guide's current condition button is chosen (`aria-pressed` and the filled look); the line under the guide in the work reads "The guide is open above. Close it to come back here; reopening resumes it." while the guide is open (AT-G8).
- **X24** A Cosmic craft shows "Tier N of 3 reached" with the tier thresholds and their percentages (AT-G9).
- **N1** Phone notes take the mock-up's padding (`--s2` above, `--s3` at the sides, 4 px gap) and 17 px title, at 360 and 390 only; a computer keeps the desktop padding (AT-G11, a box measure).
- **N2** The "Not recommended . shown for comparison" flag is drawn once, above the macro column only (it was above both columns at 1440); the Undo key hint "U" stays where there is a keyboard (it is a real shortcut) and is hidden below 701 px (AT-G11; AT-A4 and the expert guide test now expect one flag). AT-G11 was seen failing on the earlier build (two flags where one was expected).
- **N3** The blocked-Solve note reads "Fix the marked field first." (AT-G11 and AT-A6).
- **N25** With Stellar missions open, Target quality reads "Pick a mission first" (AT-G11); missions 1440 shot again.

Also changed, because the fixes needed it: a row's click now goes through the group head that lies over its top margin (a one-result list had its only row covered); `docs/atelier-move/tools/shoot-built.mjs` clicks the Cosmic recipe plainly, since the mission head no longer covers the row.

## Resolved in the last picture batch

Each has a box or style measure in `crafting/atelier/tests/atelier.test.js` (AT-G12a to AT-G12i); every one of those tests was run against the previous build and failed there, except the N12 half of AT-G12h (see N12).

- **N18** Phone saved list: the tag is 42 px wide with its label at 15 px, so its slanted edge ends before the recipe name (checked by box and by a hit test on the name's first letters, at 320, 360 and 390); the lane clips what the slant would put left of the list box (AT-G12a).
- **N12** Phone Crafter part: the page was already reachable (scrolled to the foot, the third checkbox and the HQ block are above the Solve bar and the toast covers none of them); the picture only caught the transient toast. The shoot script now waits for the toast to clear on this picture, as C202 does, and scrolls the last checkbox wholly above the Solve bar. The picture then shows the blocked-Solve note in the bar, which the toast had hidden. AT-G12h measures the reach; it cannot fail on the previous build because the app did not change here.
- **N14** The strip's row label reads "Action" (English). **N16** "Elapsed time: 32.26 s" with the space (English; other languages keep the solver's own string) (AT-G12f).
- **N9** The Custom head says "Your own numbers" (English) (AT-G12e).
- **N11** The out-of-range note is bold in the body colour; it keeps `role="alert"`, sits inside the field's own label (how it is linked) and the field keeps `aria-invalid` and its red line (AT-G12d).
- **N7** Level numerals italic (in the data face, not the mock-up's serif, because rule T7 / check C199 requires a figure in IBM Plex Mono); rows 36 px on a computer (the first row of a group too); name 64 px from the row edge (as the mock-up; the row keeps no side frame, rule C7 / check C198, so the picked row's 3 px mark stays a background mark); group head text at the box edge; the Expert badge is the row's own part, right of the name (AT-G12b).
- **N10** The planet name in a mission head is upright, 14 px (AT-G12c). **N13** Conditions are right-aligned (AT-G12e).
- **N15** No dots on the graph; each step keeps its figures as a tooltip; the 100% / 50% / 0 labels stay, now at the left of their column as in the mock-up, all inside it and readable (AT-G12f).
- **N17** The macro options summary sits on its own line under the button (AT-G12f). **N19** The guide's condition buttons are the mock-up's width to the pixel (gap of 8 px between word and key) (AT-G12g). **N8** The paste box is 120 px high at 1440, 360 and 390 (AT-G12g).
- **N23** The current bottom tab has the 3 px accent line on its left edge (AT-G12h).
- **N20** On a phone the "Food fixes it" note follows the macro cards, then the macro options, then the rotation and graph; a computer keeps it above both columns. One note in the page, moved by order only (AT-G12i).

## Kept as they are (owner, 2026-12-08: keep all)

Nothing is removed in any of these; each is existing behaviour or a feature, left as built. On 2026-12-08 the owner ruled to keep all nine: the seven features listed here and the two R2 details (the chart's step lines and the boxed Expert label).

- **X2** The Cosmic tool is ticked by default in the app (existing behaviour: it is the setting that gives the Cosmic bonus); the mock-ups draw it unticked.
- **X5 / X16 (the counts)** With "Active job only" ticked the app lists 198 missions (a Carpenter's) and says 198 on the band, where the mock-up shows all 1,584 and 1,588 with it unticked: the tick is the app's own default filter.
- **X7** The band shows CP with the food added (750), because the solver is given that CP; the mock-up shows the typed 620.
- **X13** The app has a "Save this macro" button and a "Saved macros & solve history" button that opens the list: existing features the mock-up does not draw.
- **X18** The "Clear" link beside Food clears the choice in one step: an existing feature the mock-up does not draw.
- **X19** The phone's Solving bar shows the node count and seconds beside Cancel; the mock-up shows a full-width Cancel only. The count is existing information (it now appears only once it is above 0, X9).
- **X8** (the HQ part) The recipe card keeps its "HQ materials / Custom" switch, which the mock-up does not draw: it is how a player sets a plain starting quality instead of counting HQ materials (`crafting/atelier/PLAN.md`), so removing it would remove a feature.

## Differences seen after the fixes (none is intended; none is explained away)

- **N7** (left) On a phone the list rows stay 40 px, where the mock-up draws 36 px: a smaller touch target than the one the phone had (the phone's first row under a group head is also kept as it was, so as not to move the P3a / P3d row counts). The saved-list tag's label is 15 px on a phone (the mock-up's is 20 px) so that its slanted edge stays clear of the name (N18).
- **N4** The class letter in a mission's head line keeps its box ("Class [D]"): the class-order test and checks read that badge; the mock-up writes the letter plain (missions).
- **N5** Rotation strip: the thread rows are 28 px tall and the label column 112 px, where the mock-up's rows are 18 px and its column 92 px, so that two-word labels wrap whole (every 1440 picture with a strip).
- **N6** Words the mock-up does not draw: the "Show all" button reads "Show less" once opened; a Cosmic craft below the first tier says "No Cosmic tier reached"; the guide-recommended, out-of-reach and "Short of the target" notes keep their earlier wording (only the guide, macro, reliable and checking verdicts have a mock-up sentence).
- **N21** Expert-guide at 390: the folded note breaks one word earlier ("1% of" then "3,000 simulated ..."), so its three lines end at a different word.
- **X** (no number) Solved picture at 1440: the graph has a vertical line at each step, lined up with the columns of the rotation strip above it; the mock-up draws horizontal guides only. Not an owner ruling; it keeps the graph readable against the strip, so it is kept for the owner to confirm (marked X, not explained away). Source: the `vgrid` lines in `crafting/atelier/src/atelier.js` and `atelier.css`.
- **X** (no number) Solving picture at 1440: the "Expert" label in the recipe row is boxed (a 1 px frame, as in every list row); the mock-up writes it plain. Not an owner ruling; the same boxed label is used in the recipe list and is read by the existing row checks, so it is kept for the owner to confirm (marked X, not explained away). Source: `.am-xp` in `crafting/atelier/src/atelier.css`.

## Pictures

Each line: the picture, its bold-test sentence (what stands out first at a glance), and every difference from its mock-up.


### Start: no recipe

- `start-1440-crystarium-dawnglass-light.png`: **The dark band with the 1,588 recipes figure and the hatched "No recipe" block stands out first, then the crafting-log list under it.** Differences: I1, I2, X2.
- `start-360-azure-dragoon-dark.png`: **The one-line band (title, 1,588, "No recipe") stands out first, with the Search field and the list right under it.** Differences: I1, I3, X2.
- `start-390-azure-dragoon-dark.png`: **The one-line band (title, 1,588, "No recipe") stands out first, with the Search field and the list right under it.** Differences: I1, I3, X2.

### Atelier settings sheet

- `sheets-1440-crystarium-dawnglass-light.png`: **The sheet's large "Settings" title and the Mode tiles stand out first.** Differences: I1, I5.
- `sheets-360-azure-dragoon-dark.png`: **The large "Settings" title and the Mode tiles stand out first.** Differences: I5.
- `sheets-390-azure-dragoon-dark.png`: **The large "Settings" title and the Mode tiles stand out first.** Differences: I5.

### Paste a config sheet

- `paste-1440-crystarium-dawnglass-light.png`: **The big "Paste a config" title and the framed text box stand out first.** Differences: I1.
- `paste-360-azure-dragoon-dark.png`: **The big title and the framed text box stand out first.** Differences: none.
- `paste-390-azure-dragoon-dark.png`: **The big title and the framed text box stand out first.** Differences: none.

### Stellar missions

- `missions-1440-crystarium-dawnglass-light.png`: **The dark band reading "Stellar missions" with 198 stands out first, then the boxed class letters in the list.** Differences: I1, X2, X5, X16, N4.
- `missions-360-azure-dragoon-dark.png`: **The one-line band "Stellar missions 198" stands out first, then the boxed class letters.** Differences: I3, X5, X16, N4.
- `missions-390-azure-dragoon-dark.png`: **The one-line band "Stellar missions 198" stands out first, then the boxed class letters.** Differences: I3, X5, X16, N4.

### Custom recipe

- `custom-1440-crystarium-dawnglass-light.png`: **The band's 12,000 "quality to reach" and the hatched "Not solved" block stand out first.** Differences: I1, X2.
- `custom-360-azure-dragoon-dark.png`: **The band's 12,000 and the "Not solved" block stand out first, with the Solve bar at the bottom.** Differences: I2b, X2.
- `custom-390-azure-dragoon-dark.png`: **The band's 12,000 and the "Not solved" block stand out first, with the Solve bar at the bottom.** Differences: I2b, X2.

### Recipe picked, found by a search across jobs

- `picked-1440-crystarium-dawnglass-light.png`: **The band's 12,000 with "Not solved" stands out first; the red "CP is at most 2000" note under the CP field is the next thing the eye finds.** Differences: I1, I2, X2, X7, I6, X8, X18.
- `picked-360-azure-dragoon-dark.png`: **The band's 12,000 stands out first, with the fixed Solve bar below the list.** Differences: I2, X7, X18.
- `picked-390-azure-dragoon-dark.png`: **The band's 12,000 stands out first, with the fixed Solve bar below the list.** Differences: I2, X7, X18.

### Same, the phone's Crafter part

- `picked-crafter-360-azure-dragoon-dark.png`: **The red "CP is at most 2000" note under the CP field stands out first, then the fixed Solve bar.** Differences: X2, X7, X8, X18.
- `picked-crafter-390-azure-dragoon-dark.png`: **The red "CP is at most 2000" note under the CP field stands out first, then the fixed Solve bar.** Differences: X2, X7, X8, X18.

### Solving

- `solving-1440-crystarium-dawnglass-light.png`: **The blue "Solving" block in the band stands out first, then the 15,656 figure.** Differences: I1, I2, X19.
- `solving-360-azure-dragoon-dark.png`: **The blue "Solving" block in the band stands out first; the fixed bar now holds Cancel with the node count.** Differences: I2, X19.
- `solving-390-azure-dragoon-dark.png`: **The blue "Solving" block in the band stands out first; the fixed bar now holds Cancel with the node count.** Differences: I2, X19.

### Solved, reached

- `solved-1440-crystarium-dawnglass-light.png`: **The green "Reached" tag at the head of the work and the two Copy buttons stand out first.** Differences: I1, I2, X13, N5.
- `solved-360-azure-dragoon-dark.png`: **The big "T3" in the band and the green "Reached" tag stand out first, with the Copy buttons on the first card in view.** Differences: I2, I4, X13.
- `solved-390-azure-dragoon-dark.png`: **The big "T3" in the band and the green "Reached" tag stand out first, with the Copy buttons on the first card in view.** Differences: I2, I4, X13.

### Solved, a macro row opened (phone)

- `solved-open-360-azure-dragoon-dark.png`: **The opened card's monospace macro text stands out first, with its Copy button above it.** Differences: I2, I4, X13.
- `solved-open-390-azure-dragoon-dark.png`: **The opened card's monospace macro text stands out first, with its Copy button above it.** Differences: I2, I4, X13.

### Saved macros and history, one row opened

- `saved-1440-crystarium-dawnglass-light.png`: **The dark "Saved" tab on the opened row and its pink Load button stand out first.** Differences: I1, I2, X13, N5.
- `saved-360-azure-dragoon-dark.png`: **The dark "Saved" tab on the opened row and its Load button stand out first.** Differences: I2, I4, X13.
- `saved-390-azure-dragoon-dark.png`: **The dark "Saved" tab on the opened row and its Load button stand out first.** Differences: I2, I4, X13.

### Out of date, still copyable

- `stale-1440-crystarium-dawnglass-light.png`: **The amber "Out of date" note with its "Solve again" button stands out first.** Differences: I1, I2, X13, N5.
- `stale-360-azure-dragoon-dark.png`: **The amber "Out of date" note with its "Solve again" button stands out first.** Differences: I4, X13.
- `stale-390-azure-dragoon-dark.png`: **The amber "Out of date" note with its "Solve again" button stands out first.** Differences: I4, X13.

### Short of the target, "Try food and medicine"

- `short-1440-crystarium-dawnglass-light.png`: **The amber "Short of the target" note with its "Try food and medicine" button stands out first.** Differences: I1, I2, N5.
- `short-360-azure-dragoon-dark.png`: **The amber "Short of the target" note and its "Try food and medicine" button stand out first.** Differences: I2, I4.
- `short-390-azure-dragoon-dark.png`: **The amber "Short of the target" note and its "Try food and medicine" button stand out first.** Differences: I2, I4.

### Expert recipe, guide verdict, food check by itself

- `expert-guide-1440-crystarium-dawnglass-light.png`: **The amber "Use the step-by-step guide" note with its pink "Start guide" button stands out first.** Differences: I1, I2, N5.
- `expert-guide-360-azure-dragoon-dark.png`: **The "Use the step-by-step guide" note stands out first, with "Start guide".** Differences: I2, I4.
- `expert-guide-390-azure-dragoon-dark.png`: **The "Use the step-by-step guide" note stands out first, with "Start guide".** Differences: I2, I4, N21.

### The guide on its first step

- `guide-1440-crystarium-dawnglass-light.png`: **The large italic "Reflect" in the amber "Do this next" box stands out first.** Differences: I1, I2, N5.
- `guide-360-azure-dragoon-dark.png`: **The large italic "Reflect" in the amber "Do this next" box stands out first.** Differences: I4.
- `guide-390-azure-dragoon-dark.png`: **The large italic "Reflect" in the amber "Do this next" box stands out first.** Differences: I4.

### Expert recipe, macro verdict, "Food fixes it"

- `expert-macro-1440-crystarium-dawnglass-light.png`: **The two stacked notes, the amber "Best option here" and the green "Food fixes it", stand out first.** Differences: I1, I2, N5.
- `expert-macro-360-azure-dragoon-dark.png`: **The amber "Best option here" note and the green "Food fixes it" note stand out first.** Differences: I2, I4.
- `expert-macro-390-azure-dragoon-dark.png`: **The amber "Best option here" note and the green "Food fixes it" note stand out first.** Differences: I2, I4.

### Cosmic mission solved

- `cosmic-1440-crystarium-dawnglass-light.png`: **The green "Reached" tag and the single Copy card stand out first.** Differences: I1, I2, X13, N5.
- `cosmic-360-azure-dragoon-dark.png`: **The big "T3" in the band and the green "Reached" tag stand out first.** Differences: I2, I4, X13.
- `cosmic-390-azure-dragoon-dark.png`: **The big "T3" in the band and the green "Reached" tag stand out first.** Differences: I2, I4, X13.
