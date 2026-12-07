# Built Atelier screens against the approved mock-ups (work item T8, 2026-12-07)

**How the pictures were made.** `node docs/atelier-move/tools/shoot-built.mjs` starts the hosted site with `tracker/command-center/serve.js` (the Atelier's own `atelier/` copy, no service worker) and drives it in Chromium with real clicks and keys: the stored appearance choice is set the way the app stores it; the one-time "New home" notice is closed with its button; the page is walked through the screens in the order a player would reach them (search across jobs, pick a recipe, choose a food, type CP 650620, solve, Save, type CP 560, the Nachos recipe, the expert Goldsmith bench at two stat sets, the guide, a long solve, a Cosmic mission, the Stellar missions and Custom modes, the two sheets). Chromium, deviceScaleFactor 1, viewport only, no `-full` variants: 1440 x 1000 in Crystarium Dawnglass light, 360 x 800 and 390 x 844 in Azure Dragoon dark. The 49 pictures here were shot with the real solver (about 2 minutes); the script reads nothing but the page.

**Stand-ins, only where the mock-ups used them.** The recipes and stats are fixed to the mock-ups' (`docs/atelier-move/data/figures.json`, written by `capture.mjs`): the Culinarian's Rarefied Tacos de Carne Asada (4,900 / 4,800 / 620), Nachos, the expert Grade 3 Artisanal Skybuilders' Goldsmithing Bench at 3,300 / 3,400 / 540, then 3,600 / 3,500 / 580, then 4,200 / 4,000 / 600 for the long solve, and the Cosmic mission Habitat Insulation. The text typed is the mock-up's too ("Rarefied Tacos", CP 650620, CP 560). No figure is typed by hand; every number on a built picture is the app's own. Check C243 (`tracker/command-center/check.js`) runs the same script into a scratch folder with `STANDIN=1`: each solve is then answered with the rotation `figures.json` recorded for that recipe and Craftsmanship (the food-and-medicine searches find nothing), so the check stays under about 3 minutes; the pictures committed here were not made that way. Each picture is shot only after a DOM marker (the screen's own state and words, not pixels) says the app shows the screen its name says; a screen whose marker fails is not shot and the run fails.

**Shooter, not app.** On a computer the script scrolls to the result (chapter III, the guide, the saved list) as the mock-ups did; on a phone it does nothing of the kind: the app's own landing (P3e) decides where the page stops. A page without a focus is shot from the top. A toast from the last click is waited out, except on the picked pictures, where the mock-up draws one too.

**Found while shooting and fixed.** The first built picture of Stellar missions had every mission's head line covering the recipe under it (`crafting/atelier/src/atelier.css`: the padding rule that clears the head was written for `.log-h` only). One line added for `.mission-h`; the built copies were rebuilt. The pictures below are of the fixed page.

**Marks.** **I** = intended, with the owner ruling or spec line; **X** = not intended, nothing explained away. I looked at every one of the 49 pairs (the mock-up beside the built picture).

## Intended differences

- **I1** Mock-up only: the "MOCK-UP . EXAMPLE FIGURES" label in the header, the foot note, and the "Bourse" link in the header (owner ruling U2 of the Lists move: no Bourse link). The foot of the built page is the app's "Powered by Raphael ..." line.
- **I2** State, not design: figures come from this run, not the mock-ups' run. Solve seconds differ (30.3 s against 31.8 s and so on), the guide's sim counts and elapsed times differ a little, history and saved lists hold what this walk made (1 saved, 1 to 7 past solves) where the mock-up drew 7 past solves, and the solving screen is caught at a different second.
- **I2b** Mock-up Custom phone page draws the fixed Solve bar over the last field; so does the app (owner ruling Q3 A).
- **I3** Phone, before a recipe is picked: the band is one short line (title and count) and the list starts high (owner ruling 3, 2026-12-06; design rules P3d).
- **I4** Phone result screens: the app scrolls the first macro card, the guide step or the first saved row into view itself, so the band and the head of the work are on screen above it and the notes sit where the app puts them (owner ruling 2026-12-07, design rules P3e; spec section 10). The mock-up's phone pictures were scrolled by hand to the notes.
- **I5** Owner design rule (`crafting/atelier/README.md`, "Design rules set by the owner"): Appearance follows ChatGPT's Appearance settings, so the settings sheet is the shared appearance panel (mode tiles, theme tools, accent, background, foreground, Advanced) titled "Settings", and the Workbook part below it; the mock-up drew plain selects titled "Atelier settings" (sheets, 1440 and phone).

## Not intended (X), still there

- **X1** The label above the search box reads "SEARCH" in the app; the mock-up says "SEARCH RECIPES" (start, picked, solving, missions).
- **X2** Cosmic tool is ticked in the app by default; the mock-ups draw it unticked (start, custom, picked, missions, picked-crafter).
- **X3** Before a recipe is picked the Target quality line reads "100% quality . 0" in the app; the mock-up says "Pick a recipe first".
- **X4** In the list the picked recipe is not marked as selected, and the search results have no "All jobs" head with a count; the mock-up draws both (picked, solving).
- **X5** Stellar missions: the app lists 198 missions with "Active job only" ticked (a Carpenter's); the mock-up shows all 1,584 with it unticked. The head line of each mission is "[class box] CRP . Name" cut with an ellipsis, where the mock-up writes "Class D . CRP . Name" in full on up to two lines.
- **X6** The search count says "1 recipes found" and "4 recipes found in all jobs"; the mock-up says "1 found in all jobs" (plural slip).
- **X7** The band shows CP with the food added (750) where the mock-up shows 620 (picked, picked-crafter).
- **X8** The app keeps the focus ring on the Job level field after the CP field is left with Tab (picked at 1440); the mock-up has none. The HQ box and the "HQ materials / Custom" switch in the recipe card are also drawn differently (a switch the mock-up leaves out).
- **X9** Solving shows "0 nodes visited" at 1.9 s in the fixed bar on a phone; the mock-up draws a count that has risen.
- **X10** The out-of-date note says "The macro and the figures are for the earlier settings. You can still copy the macro." and does not name the changed field; the mock-up adds "(CP 620); the fields now say CP 560" (stale, desktop). **X10b** the same on the phone.
- **X11** The macro text on the phone: the mock-up folds a long note to three lines with "Show all"; the app shows the whole note (every phone picture with a note).
- **X12** At 1440 the rotation strip's thread labels are cut ("GREAT STRID", "TRAINED PERI") and the strip runs past the box at step 18 of 20; the mock-up wraps the labels and shows 19 steps (solved, short, stale, expert-guide, expert-macro, cosmic).
- **X13** The mock-up has no "Save this macro" button; the app has one under Macro options, and a "Saved macros & solve history" button that opens the list where the mock-up draws an open heading (solved, saved, stale, short, cosmic).
- **X15** The paste sheet is titled "Paste config here to load"; the mock-up says "Paste a config".
- **X16** See X5 for missions; at 360 and 390 the band says 198 recipes listed where the mock-up says 1,588.
- **X17** Custom: the field is labelled "Level"; the mock-up says "Your level".
- **X18** Beside the Food field the app has a "Clear" link; the mock-up draws none.
- **X19** The phone's Solving picture shows Cancel in the fixed bar next to a node count and seconds; the mock-up shows a full-width Cancel button.
- **X20** The Remove confirmation inside the opened saved row has a pink tint in the app; the mock-up draws it plain.
- **X22** The verdict words differ: guide verdict "The macro reaches 15,656 in 1% of simulated crafts; live guide: at least ~2%. The guide reacts to every condition; the macro falls short with no lucky conditions." against the mock-up's "... in 1% of 3,000 simulated crafts ... The macro below is not recommended."; macro verdict loses "Run the macro. The guide is there if you want it."; the food button says "Apply loadout" where the mock-up says "Apply food and medicine".
- **X23** The guide's first condition button (Normal) is not marked as chosen in the app; the mock-up draws it filled. The line under the guide in the work reads "Checked the best food and medicine: ..." where the mock-up says "The guide is open above ...".
- **X24** Cosmic: the app has no "Cosmic tier 3 of 3 reached" note with the three tiers (3,890, 6,480, 9,080) in the work; the tier is only the band's "T3" and its "Cosmic tier 3 of 3" line.

## Pictures

Each line: the picture, its bold-test sentence (what stands out first at a glance), and every difference from its mock-up.


### Start: no recipe

- `start-1440-crystarium-dawnglass-light.png`: **The dark band with the 1,588 recipes figure and the hatched "No recipe" block stands out first, then the crafting-log list under it.** Differences: I1, I2, X1, X2, X3.
- `start-360-azure-dragoon-dark.png`: **The one-line band (title, 1,588, "No recipe") stands out first, with the Search field and the list right under it.** Differences: I1, I3, X1, X2, X3.
- `start-390-azure-dragoon-dark.png`: **The one-line band (title, 1,588, "No recipe") stands out first, with the Search field and the list right under it.** Differences: I1, I3, X1, X2, X3.

### Atelier settings sheet

- `sheets-1440-crystarium-dawnglass-light.png`: **The sheet's large "Settings" title and the Mode tiles stand out first.** Differences: I1, I5.
- `sheets-360-azure-dragoon-dark.png`: **The large "Settings" title and the Mode tiles stand out first.** Differences: I5.
- `sheets-390-azure-dragoon-dark.png`: **The large "Settings" title and the Mode tiles stand out first.** Differences: I5.

### Paste a config sheet

- `paste-1440-crystarium-dawnglass-light.png`: **The big "Paste config here to load" title and the framed text box stand out first.** Differences: I1, X15.
- `paste-360-azure-dragoon-dark.png`: **The big title and the framed text box stand out first.** Differences: X15.
- `paste-390-azure-dragoon-dark.png`: **The big title and the framed text box stand out first.** Differences: X15.

### Stellar missions

- `missions-1440-crystarium-dawnglass-light.png`: **The dark band reading "Stellar missions" with 198 stands out first, then the boxed class letters in the list.** Differences: I1, X1, X2, X5, X16.
- `missions-360-azure-dragoon-dark.png`: **The one-line band "Stellar missions 198" stands out first, then the boxed class letters.** Differences: I3, X1, X5, X16.
- `missions-390-azure-dragoon-dark.png`: **The one-line band "Stellar missions 198" stands out first, then the boxed class letters.** Differences: I3, X1, X5, X16.

### Custom recipe

- `custom-1440-crystarium-dawnglass-light.png`: **The band's 12,000 "quality to reach" and the hatched "Not solved" block stand out first.** Differences: I1, X2, X17.
- `custom-360-azure-dragoon-dark.png`: **The band's 12,000 and the "Not solved" block stand out first, with the Solve bar at the bottom.** Differences: I2b, X2, X17.
- `custom-390-azure-dragoon-dark.png`: **The band's 12,000 and the "Not solved" block stand out first, with the Solve bar at the bottom.** Differences: I2b, X2, X17.

### Recipe picked, found by a search across jobs

- `picked-1440-crystarium-dawnglass-light.png`: **The band's 12,000 with "Not solved" stands out first; the pink out-of-range note under CP is the next thing the eye finds.** Differences: I1, I2, X1, X2, X4, X6, X7, X8, X18.
- `picked-360-azure-dragoon-dark.png`: **The band's 12,000 stands out first, with the fixed Solve bar below the list.** Differences: I2, X1, X4, X6, X7, X18.
- `picked-390-azure-dragoon-dark.png`: **The band's 12,000 stands out first, with the fixed Solve bar below the list.** Differences: I2, X1, X4, X6, X7, X18.

### Same, the phone's Crafter part

- `picked-crafter-360-azure-dragoon-dark.png`: **The red "CP is at most 2000" note under the CP field stands out first, then the fixed Solve bar.** Differences: X2, X7, X8, X18.
- `picked-crafter-390-azure-dragoon-dark.png`: **The red "CP is at most 2000" note under the CP field stands out first, then the fixed Solve bar.** Differences: X2, X7, X8, X18.

### Solving

- `solving-1440-crystarium-dawnglass-light.png`: **The blue "Solving" block in the band stands out first, then the 15,656 figure.** Differences: I1, I2, X1, X4, X6, X9, X19.
- `solving-360-azure-dragoon-dark.png`: **The blue "Solving" block in the band stands out first; the fixed bar now holds Cancel with the node count.** Differences: I2, X1, X9, X19.
- `solving-390-azure-dragoon-dark.png`: **The blue "Solving" block in the band stands out first; the fixed bar now holds Cancel with the node count.** Differences: I2, X1, X9, X19.

### Solved, reached

- `solved-1440-crystarium-dawnglass-light.png`: **The green "Reached" tag at the head of the work and the two Copy buttons stand out first.** Differences: I1, I2, X10, X11, X12.
- `solved-360-azure-dragoon-dark.png`: **The big "T3" in the band and the green "Reached" tag stand out first, with the Copy buttons on the first card in view.** Differences: I2, I4, X11.
- `solved-390-azure-dragoon-dark.png`: **The big "T3" in the band and the green "Reached" tag stand out first, with the Copy buttons on the first card in view.** Differences: I2, I4, X11.

### Solved, a macro row opened (phone)

- `solved-open-360-azure-dragoon-dark.png`: **The opened card's monospace macro text stands out first, with its Copy button above it.** Differences: I2, I4, X11.
- `solved-open-390-azure-dragoon-dark.png`: **The opened card's monospace macro text stands out first, with its Copy button above it.** Differences: I2, I4, X11.

### Saved macros and history, one row opened

- `saved-1440-crystarium-dawnglass-light.png`: **The dark "Saved" tab on the opened row and its pink Load button stand out first.** Differences: I1, I2, X11, X13, X20.
- `saved-360-azure-dragoon-dark.png`: **The dark "Saved" tab on the opened row and its Load button stand out first.** Differences: I2, I4, X13, X20.
- `saved-390-azure-dragoon-dark.png`: **The dark "Saved" tab on the opened row and its Load button stand out first.** Differences: I2, I4, X13, X20.

### Out of date, still copyable

- `stale-1440-crystarium-dawnglass-light.png`: **The amber "Out of date" note with its "Solve again" button stands out first.** Differences: I1, I2, X10, X11.
- `stale-360-azure-dragoon-dark.png`: **The amber "Out of date" note with its "Solve again" button stands out first.** Differences: I4, X10b.
- `stale-390-azure-dragoon-dark.png`: **The amber "Out of date" note with its "Solve again" button stands out first.** Differences: I4, X10b.

### Short of the target, "Try food and medicine"

- `short-1440-crystarium-dawnglass-light.png`: **The amber "Short of the target" note with its "Try food and medicine" button stands out first.** Differences: I1, I2, X10, X12.
- `short-360-azure-dragoon-dark.png`: **The amber "Short of the target" note and its "Try food and medicine" button stand out first.** Differences: I2, I4, X10b.
- `short-390-azure-dragoon-dark.png`: **The amber "Short of the target" note and its "Try food and medicine" button stand out first.** Differences: I2, I4, X10b.

### Expert recipe, guide verdict, food check by itself

- `expert-guide-1440-crystarium-dawnglass-light.png`: **The amber "Use the step-by-step guide" note with its pink "Start guide" button stands out first.** Differences: I1, I2, X12, X22.
- `expert-guide-360-azure-dragoon-dark.png`: **The "Use the step-by-step guide" note stands out first, with "Start guide".** Differences: I2, I4, X10b, X22.
- `expert-guide-390-azure-dragoon-dark.png`: **The "Use the step-by-step guide" note stands out first, with "Start guide".** Differences: I2, I4, X10b, X22.

### The guide on its first step

- `guide-1440-crystarium-dawnglass-light.png`: **The large italic "Reflect" in the amber "Do this next" box stands out first.** Differences: I1, I2, X23, X22.
- `guide-360-azure-dragoon-dark.png`: **The large italic "Reflect" in the amber "Do this next" box stands out first.** Differences: I4, X23.
- `guide-390-azure-dragoon-dark.png`: **The large italic "Reflect" in the amber "Do this next" box stands out first.** Differences: I4, X23.

### Expert recipe, macro verdict, "Food fixes it"

- `expert-macro-1440-crystarium-dawnglass-light.png`: **The two stacked notes, the amber "Best option here" and the green "Food fixes it", stand out first.** Differences: I1, I2, X12, X22.
- `expert-macro-360-azure-dragoon-dark.png`: **The amber "Best option here" note and the green "Food fixes it" note stand out first.** Differences: I2, I4, X10b, X22.
- `expert-macro-390-azure-dragoon-dark.png`: **The amber "Best option here" note and the green "Food fixes it" note stand out first.** Differences: I2, I4, X10b, X22.

### Cosmic mission solved

- `cosmic-1440-crystarium-dawnglass-light.png`: **The green "Reached" tag and the single Copy card stand out first.** Differences: I1, I2, X10, X12, X24.
- `cosmic-360-azure-dragoon-dark.png`: **The big "T3" in the band and the green "Reached" tag stand out first.** Differences: I2, I4, X24.
- `cosmic-390-azure-dragoon-dark.png`: **The big "T3" in the band and the green "Reached" tag stand out first.** Differences: I2, I4, X24.
