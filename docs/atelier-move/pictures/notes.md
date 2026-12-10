# Atelier move mock-up pictures: notes (work item T1, 2026-12-06)

Made with `node docs/atelier-move/tools/capture.mjs` (once; it runs the built Atelier and writes `docs/atelier-move/data/figures.json` and the action icons), then `node docs/atelier-move/tools/make-mock.mjs`, then `node docs/atelier-move/tools/shoot.mjs` (which writes these pictures, `measures.json` and this file). The pages are `docs/atelier-move/mock/*.html`; they load the built site's `fonts.css`, `shared.css`, `one-look.css` and `look.js`, the approved look-B layout of `docs/bourse/mock/bourse-mock.css` and `atelier-mock.css`. Every page says **Mock-up** in the header (computer) and in its foot. Recipe names, numbers, rotations, macro text, the simulated rates and the guide's first step come from the built Atelier run with its default stats; what a player types (a food, a CP of 650620, a CP of 560) is marked as typed.

**Pictures.** 1440 x 1000 in Crystarium Dawnglass light; 360 x 800 and 390 x 844 in Azure Dragoon dark; start, picked, solved and guide also at 768 x 1024 and 1024 x 768 in light. 701 and 1100 (light) and 768 and 1024 (dark) are measured only. A picture of a page with a focus is taken scrolled to it (the result, the guide or the ledger); figures are measured before the scroll. Pages with a result also have a `-full.png` at 1440. Contact sheets: `overview-1440.png`, `overview-360.png`, `overview-390.png`, `overview-701-1100.png`.

**How measured.** C6, C7, C8, T7 and K9 come from the look-B meter of checks C197 to C202, read out of `tracker/command-center/check.js` at run time (not changed; the checks themselves were not run on these pages). P3a is the meter run a second time with the recipe lines as the rows (Recipe part). The other figures are read off the page by `shoot.mjs`.

## 1440 px (Crystarium Dawnglass light)

| Picture | C6 chapters, shortest head, violations | C8 huge figure, gap, smallest block, violations | K9 violations | band blocks (state roles) | A1 most primaries in one note/card/row; seals | tallest card, text visible | recipe row from header |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Start: no recipe (`start-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | No locked+hatch | 0; 1 | - | 417 px |
| Recipe picked, found by a search across jobs (A2), a stat out of range (A6) (`picked-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | Not locked+hatch; 80Durability slab; 620CP slab | 1; 1 | - | 417 px |
| Solving (`solving-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 149 px, 0 | 0 | Solving11.3 out; 50Durability slab; 600CP slab | 0; 0 | - | 432 px |
| Solved, reached (`solved-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 1CP slab | 1; 1 | 408 px, true | 417 px |
| Short of the target, "Try food and medicine" (Q1 A) (`short-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | DoneProgress back; 41%Quality idle; 0Durability slab; 1CP slab | 1; 1 | 408 px, true | 417 px |
| Out of date, still copyable (Q4 A) (`stale-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | OldOut idle; DoneProgress idle; 100%Quality idle; 0Durability slab; 1CP slab | 1; 1 | 404 px, true | 417 px |
| Expert recipe, guide verdict, food check by itself (`expert-guide-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 149 px, 0 | 0 | DoneProgress back; 70%Quality idle; 0Durability slab; 2CP slab | 1; 1 | 408 px, true | 432 px |
| Expert recipe, macro verdict, "Food fixes it" (`expert-macro-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 149 px, 0 | 0 | DoneProgress back; 83%Quality idle; 0Durability slab; 0CP slab | 1; 1 | 408 px, true | 432 px |
| The guide on its first step (`guide-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 149 px, 0 | 0 | DoneProgress back; 70%Quality idle; 0Durability slab; 2CP slab | 1; 1 | 408 px, true | 432 px |
| Stellar missions (`missions-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | No locked+hatch | 0; 1 | - | 455 px |
| Cosmic mission solved (`cosmic-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 180CP slab | 1; 1 | 351 px, true | 433 px |
| Custom recipe (`custom-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | Not locked+hatch; 80Durability slab; 620CP slab | 0; 1 | - | - |
| Saved macros and history, one row opened (`saved-1440-crystarium-dawnglass-light.png`) | 3, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 1CP slab | 1; 1 | 408 px, true | 417 px |
| Atelier settings sheet (`sheets-1440-crystarium-dawnglass-light.png`) | 4, 64 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | No locked+hatch | 1; 1 | - | 417 px |
| Paste a config sheet (`paste-1440-crystarium-dawnglass-light.png`) | 2, 66 px, 0 | 96 px, 16 px, 134 px, 0 | 0 | No locked+hatch | 1; 1 | - | 417 px |

## 390 px (Azure Dragoon dark)

| Picture | C6 chapters, shortest head, violations | C8 huge figure, gap, smallest block, violations | K9 violations | band blocks (state roles) | A1 most primaries in one note/card/row; seals | bars at the bottom | first recipe row from header (P3a, limit 273) | first macro row from header, Copy in view, under a bar | seal bar |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Start: no recipe (`start-390-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 58 px, 0 | 0 | No locked+hatch | 0; 0 | 56 px | 450 px, 5 in view, 1 violation | - | - |
| Recipe picked, found by a search across jobs (A2), a stat out of range (A6) (`picked-390-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 88 px, 0 | 0 | Not locked+hatch; 80Durability slab; 620CP slab | 1; 1 | 165 px | 480 px, 1 in view, 2 violation | - | top 722, seal 48 px, in view true |
| Same, the phone's Crafter part (`picked-crafter-390-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 88 px, 0 | 0 | Not locked+hatch; 80Durability slab; 620CP slab | 0; 1 | 165 px | n/a (no recipe lines) | - | top 722, seal 48 px, in view true |
| Solving (`solving-390-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | Solving11.3 out; 50Durability slab; 600CP slab | 0; 0 | 122 px | n/a (no recipe lines) | - | - |
| Solved, reached (`solved-390-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 263 px, true, false | - |
| Solved, a macro row opened (phone) (`solved-open-390-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 263 px, true, false | - |
| Short of the target, "Try food and medicine" (Q1 A) (`short-390-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 41%Quality idle; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 476 px, true, false | - |
| Out of date, still copyable (Q4 A) (`stale-390-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 66 px, 0 | 0 | OldOut idle; DoneProgress idle; 100%Quality idle; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 488 px, true, false | - |
| Expert recipe, guide verdict, food check by itself (`expert-guide-390-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 70%Quality idle; 0Durability slab; 2CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 534 px, true, false | - |
| Expert recipe, macro verdict, "Food fixes it" (`expert-macro-390-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 83%Quality idle; 0Durability slab; 0CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 478 px, true, false | - |
| The guide on its first step (`guide-390-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 70%Quality idle; 0Durability slab; 2CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 1621 px, false, true | - |
| Stellar missions (`missions-390-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 58 px, 0 | 0 | No locked+hatch | 0; 0 | 56 px | 492 px, 2 in view, 2 violation | - | - |
| Cosmic mission solved (`cosmic-390-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 180CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 387 px, true, false | - |
| Custom recipe (`custom-390-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 88 px, 0 | 0 | Not locked+hatch; 80Durability slab; 620CP slab | 0; 1 | 122 px | null px, null in view, 2 violation | - | top 722, seal 48 px, in view true |
| Saved macros and history, one row opened (`saved-390-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 263 px, true, false | - |
| Atelier settings sheet (`sheets-390-azure-dragoon-dark.png`) | 3, 44 px, 0 | 52 px, 2 px, 58 px, 0 | 0 | No locked+hatch | 1; 0 | 56 px | 450 px, 5 in view, 1 violation | - | - |
| Paste a config sheet (`paste-390-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 58 px, 0 | 0 | No locked+hatch | 1; 0 | 56 px | 450 px, 5 in view, 1 violation | - | - |

## 360 px (Azure Dragoon dark)

| Picture | C6 chapters, shortest head, violations | C8 huge figure, gap, smallest block, violations | K9 violations | band blocks (state roles) | A1 most primaries in one note/card/row; seals | bars at the bottom | first recipe row from header (P3a, limit 273) | first macro row from header, Copy in view, under a bar | seal bar |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Start: no recipe (`start-360-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 58 px, 0 | 0 | No locked+hatch | 0; 0 | 56 px | 450 px, 4 in view, 1 violation | - | - |
| Recipe picked, found by a search across jobs (A2), a stat out of range (A6) (`picked-360-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 88 px, 0 | 0 | Not locked+hatch; 80Durability slab; 620CP slab | 1; 1 | 165 px | 504 px, 0 in view, 2 violation | - | top 678, seal 48 px, in view true |
| Same, the phone's Crafter part (`picked-crafter-360-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 88 px, 0 | 0 | Not locked+hatch; 80Durability slab; 620CP slab | 0; 1 | 165 px | n/a (no recipe lines) | - | top 678, seal 48 px, in view true |
| Solving (`solving-360-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | Solving11.3 out; 50Durability slab; 600CP slab | 0; 0 | 122 px | n/a (no recipe lines) | - | - |
| Solved, reached (`solved-360-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 288 px, true, false | - |
| Solved, a macro row opened (phone) (`solved-open-360-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 288 px, true, false | - |
| Short of the target, "Try food and medicine" (Q1 A) (`short-360-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 41%Quality idle; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 476 px, true, false | - |
| Out of date, still copyable (Q4 A) (`stale-360-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 66 px, 0 | 0 | OldOut idle; DoneProgress idle; 100%Quality idle; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 512 px, true, false | - |
| Expert recipe, guide verdict, food check by itself (`expert-guide-360-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 70%Quality idle; 0Durability slab; 2CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 559 px, true, false | - |
| Expert recipe, macro verdict, "Food fixes it" (`expert-macro-360-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 83%Quality idle; 0Durability slab; 0CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 503 px, true, false | - |
| The guide on its first step (`guide-360-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 70%Quality idle; 0Durability slab; 2CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 1645 px, false, true | - |
| Stellar missions (`missions-360-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 58 px, 0 | 0 | No locked+hatch | 0; 0 | 56 px | 492 px, 2 in view, 2 violation | - | - |
| Cosmic mission solved (`cosmic-360-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 180CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 401 px, true, false | - |
| Custom recipe (`custom-360-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 88 px, 0 | 0 | Not locked+hatch; 80Durability slab; 620CP slab | 0; 1 | 122 px | null px, null in view, 2 violation | - | top 678, seal 48 px, in view true |
| Saved macros and history, one row opened (`saved-360-azure-dragoon-dark.png`) | 1, 50 px, 0 | 52 px, 2 px, 54 px, 0 | 0 | DoneProgress back; 100%Quality back; 0Durability slab; 1CP slab | 1; 0 | 56 px | n/a (no recipe lines) | 288 px, true, false | - |
| Atelier settings sheet (`sheets-360-azure-dragoon-dark.png`) | 3, 44 px, 0 | 52 px, 2 px, 58 px, 0 | 0 | No locked+hatch | 1; 0 | 56 px | 450 px, 4 in view, 1 violation | - | - |
| Paste a config sheet (`paste-360-azure-dragoon-dark.png`) | 1, 44 px, 0 | 52 px, 2 px, 58 px, 0 | 0 | No locked+hatch | 1; 0 | 56 px | 450 px, 4 in view, 1 violation | - | - |

## 701 to 1100 px (D10)

| Measure | page | width | theme | sideways scroll | header overlap | header outside window | header height | jobs on one line (height, width) | band height |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `start-768-crystarium-dawnglass-light` | start | 768 | light | false | none | none | 200 px | 40 px, 425 px | 223 px |
| `start-1024-crystarium-dawnglass-light` | start | 1024 | light | false | none | none | 160 px | 40 px, 425 px | 223 px |
| `picked-768-crystarium-dawnglass-light` | picked | 768 | light | false | none | none | 200 px | 40 px, 425 px | 337 px |
| `picked-1024-crystarium-dawnglass-light` | picked | 1024 | light | false | none | none | 160 px | 40 px, 425 px | 233 px |
| `solved-768-crystarium-dawnglass-light` | solved | 768 | light | false | none | none | 200 px | 40 px, 425 px | 233 px |
| `solved-1024-crystarium-dawnglass-light` | solved | 1024 | light | false | none | none | 160 px | 40 px, 425 px | 233 px |
| `guide-768-crystarium-dawnglass-light` | guide | 768 | light | false | none | none | 200 px | 40 px, 425 px | 374 px |
| `guide-1024-crystarium-dawnglass-light` | guide | 1024 | light | false | none | none | 160 px | 40 px, 425 px | 337 px |
| `start-701-crystarium-dawnglass-light` | start | 701 | light | false | none | none | 200 px | 40 px, 425 px | 223 px |
| `start-1100-crystarium-dawnglass-light` | start | 1100 | light | false | none | none | 160 px | 40 px, 425 px | 223 px |
| `picked-701-crystarium-dawnglass-light` | picked | 701 | light | false | none | none | 200 px | 40 px, 425 px | 337 px |
| `picked-1100-crystarium-dawnglass-light` | picked | 1100 | light | false | none | none | 160 px | 40 px, 425 px | 233 px |
| `solved-701-crystarium-dawnglass-light` | solved | 701 | light | false | none | none | 200 px | 40 px, 425 px | 337 px |
| `solved-1100-crystarium-dawnglass-light` | solved | 1100 | light | false | none | none | 160 px | 40 px, 425 px | 233 px |
| `guide-701-crystarium-dawnglass-light` | guide | 701 | light | false | none | none | 200 px | 40 px, 425 px | 374 px |
| `guide-1100-crystarium-dawnglass-light` | guide | 1100 | light | false | none | none | 160 px | 40 px, 425 px | 233 px |
| `start-768-azure-dragoon-dark` | start | 768 | dark | false | none | none | 200 px | 40 px, 425 px | 223 px |
| `start-1024-azure-dragoon-dark` | start | 1024 | dark | false | none | none | 160 px | 40 px, 425 px | 223 px |
| `solved-768-azure-dragoon-dark` | solved | 768 | dark | false | none | none | 200 px | 40 px, 425 px | 233 px |
| `solved-1024-azure-dragoon-dark` | solved | 1024 | dark | false | none | none | 160 px | 40 px, 425 px | 233 px |

## Measured at a glance

- Meter over all 69 measured screens: C6 0 violations, C7 0, T7 0, K9 0, C8 0.
- No sideways scroll anywhere: true. No page errors: true. No monospace text without a digit: true. No header overlap: true. At most one primary per note, card, row and sheet: true. Tap sizes below the limit: none.
- Text under 11 px: only the shared header's kicker "Eveniunt" on the phone (8 px, drawn by the shared stylesheet): 34 screens list it.

## Findings the owner needs

- **P3a not met on the phone's Recipe part.** The first recipe line starts 450 px under the header at 360 (limit 273); the search box alone starts 247 px under it. The answer band is 189 px high on the phone (shared part), then the 44 px chapter head: even with only the head and the search box before the first line it cannot start before about 315 px. With a Solve bar and the bottom bar, the `picked` screen starts it at 504 px.
- **The shared header overflows from 701 to about 876 px** on every page that uses it (the Lists mock-ups too): the menu button, the wordmark and seven page links need about 876 px, and 1190 px with the smallest tool slot. These pages draw a wrapped header from 701 to 1240 px (tool slot on its own row, page links on their own row below 960 px), marked in `atelier-mock.css` as proposed for `one-look.css`. Without that change the Atelier scrolls sideways at 701 to 875 px.
- **Two limits cannot be met by a result with two macro cards:** P3a's "three rows in view" has no meaning on the Macro part (two cards at most here); the first-card limit of A7 is measured instead (first macro row, Copy in view, not under a bar).
- **Bars on the phone:** the bottom bar is 56 px and the Solve bar about 66 px: 122 px together (Q3 A said about 100).

## Bold test (design rules section 12, step 6), one sentence per page

- `start`: bold: a 96 px recipe count, an inverted slab with a hatched "No recipe" block, three numbered 2 px chapter rules.
- `picked`: bold: the 96 px quality to reach, hatched "Not solved" beside two ink blocks, an amber HQ note and a red field note; it does not read as a plain form.
- `picked-crafter`: bold: the answer band stays on top of the Crafter part, with the Solve bar fixed above the bottom bar.
- `solving`: bold: a blue "Solving" block in the slab and a Cancel in place of the seal.
- `solved`: bold: "T3" at 96 px, green Done and Quality blocks, the woven rotation and two macro cards with their text in view.
- `solved-open`: bold: green and ink blocks over two macro rows with a primary Copy each; one row opened shows its text.
- `short`: bold: an amber 41% quality block and an amber note with one primary, "Try food and medicine".
- `stale`: bold: a leading amber "Old" block over amber figures and a note with "Solve again"; the cards are dashed and still copyable.
- `expert-guide`: bold: amber "Guide" block, a note that says use the guide, and the macro marked not recommended.
- `expert-macro`: bold: amber "Macro" block, an amber verdict and a green "Food fixes it" note over the rotation and cards.
- `guide`: bold: the first action in 30 px italic with its icon, the framed call and the condition buttons; the slab above is the same band.
- `missions`: bold: same band and chapters; mission heads carry class and planet.
- `cosmic`: bold: "T3" Cosmic tier at 96 px, green blocks and a tier note.
- `custom`: bold: 96 px quality to reach over five number fields; still tame in the middle: a form (it is a create screen, F1 purpose fields).
- `saved`: bold: the ledger of saved and past solves, one row opened with its Remove confirm in the error role.
- `sheets`: still tame: a sheet is a column of fields; its heads are chapters and its one primary is "Close".
- `paste`: still tame: a sheet with one text box and two buttons.

