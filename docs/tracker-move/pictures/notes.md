# Tracker mock-up pictures: notes (work item T1)

Made with `node docs/tracker-move/tools/make-mock.mjs`, then `node docs/tracker-move/tools/shoot.mjs`, then `node docs/tracker-move/tools/notes.mjs` (Chromium, device scale 1, viewport only). Pages: `docs/tracker-move/mockups/*.html`. Game names and totals come from `tracker/data/tracker-data.json`; characters, ticks, levels and typed text are examples. Every page says: "Mock-up. Figures are examples. This app reads nothing from the game."

C6, C7, C8, T7, K9 and P3a are counted by the look-B meter of checks C197 to C202, read out of `tracker/command-center/check.js` at run time with the map `ledger .tr-ledger, row .tr-row, fig .tr-fig, lead .tr-lead, huge .tr-huge > b`. `check.js` was not changed and the checks themselves were not run on these pages. A count of 0 is a pass.

Limits: C6 chapter head at least 64 px open, 48 px closed (44 px on a phone), 2 px rule; C7 2 px ledger rule, rows touching, a dotted leader at least 24 px from 701 px; C8 huge figure at least 96 px (52 px on a phone), band at most 24 px under the header, a block 44 px high; T7 row figures IBM Plex Mono 600 at 15 to 20 px; P3a first row at most 273 px under the header and 3 rows in view on a phone; P4 at 1440 x 1000 rows at most 64 px and 8 in view; A6 controls 36 x 36 px from 701 px, 40 px high on a phone; P2 opened row at most 360 px on a phone; P1 no sideways scroll.

## Figures per picture

| Picture | C6 | C7 | C8 | T7 | K9 | P3a | first row (px) | rows in view | tallest row | opened row | A2 max | A6 failures | sideways | strip: height, cells, all inside, scrolls, clipped |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `conflict-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 373 | 12 | 44 | - | 2 | 1 | false | 40, 2, true, false, 0 |
| `conflict-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 1 | 286 | 6 | 59 | - | 2 | 0 | false | 44, 2, true, false, 0 |
| `empty-1440-default-light.png` | 1 | 0 | 1 | 0 | 0 | 0 | null | 0 | null | - | 0 | 1 | false | - |
| `empty-360-azure-dragoon-dark.png` | 1 | 0 | 1 | 0 | 0 | 0 | null | 0 | null | - | 0 | 0 | false | - |
| `levels-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 317 | 4 | 44 | - | 2 | 1 | false | 40, 2, true, false, 0 |
| `levels-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 0 | 230 | 4 | 71 | - | 1 | 0 | false | 44, 2, true, false, 0 |
| `options-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 373 | 12 | 44 | - | 2 | 1 | false | 40, 2, true, false, 0 |
| `options-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 1 | 286 | 6 | 59 | - | 2 | 0 | false | 44, 2, true, false, 0 |
| `overview-1024-default-light.png` | 0 | 0 | 1 | 0 | 0 | 0 | 477 | 3 | 44 | - | 1 | 1 | false | 40, 2, true, false, 0 |
| `overview-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 317 | 10 | 44 | - | 1 | 1 | false | 40, 2, true, false, 0 |
| `overview-360-azure-dragoon-dark.png` | 5 | 0 | 0 | 0 | 0 | 0 | 223 | 7 | 48 | - | 1 | 0 | false | 44, 2, true, false, 0 |
| `phone-index-1024-default-light.png` | 0 | 0 | 1 | 0 | 0 | 0 | 571 | 0 | 44 | - | 2 | 1 | false | 40, 2, true, false, 0 |
| `phone-index-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 373 | 12 | 44 | - | 2 | 1 | false | 40, 2, true, false, 0 |
| `phone-index-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 1 | 286 | 6 | 59 | - | 2 | 0 | false | 44, 2, true, false, 0 |
| `search-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 317 | 11 | 44 | - | 2 | 1 | false | 40, 2, true, false, 0 |
| `search-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 0 | 217 | 8 | 59 | - | 2 | 0 | false | 44, 2, true, false, 0 |
| `section-1024-default-light.png` | 0 | 0 | 1 | 0 | 0 | 0 | 571 | 0 | 44 | - | 2 | 1 | false | 40, 2, true, false, 0 |
| `section-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 373 | 12 | 44 | - | 2 | 1 | false | 40, 2, true, false, 0 |
| `section-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 1 | 286 | 6 | 59 | - | 2 | 0 | false | 44, 2, true, false, 0 |
| `section-8-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 373 | 12 | 44 | - | 2 | 1 | false | 40, 8, false, true, 0 |
| `section-8-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 1 | 286 | 6 | 59 | - | 2 | 0 | false | 44, 8, true, false, 0 |
| `section-8-mid-1024-default-light.png` | 0 | 0 | 1 | 0 | 0 | 0 | 571 | 0 | 44 | - | 2 | 1 | false | 40, 8, false, true, 0 |
| `section-8-mid-720-default-light.png` | 0 | 0 | 1 | 0 | 0 | 0 | 663 | 1 | 76 | - | 2 | 1 | false | 40, 8, false, true, 0 |
| `section-8-phone-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 1 | 286 | 6 | 59 | - | 2 | 0 | false | 44, 8, true, false, 0 |
| `section-8-phone-390-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 0 | 261 | 8 | 48 | - | 2 | 0 | false | 44, 8, true, false, 0 |
| `section-open-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 373 | 5 | 44 | 342 | 2 | 1 | false | 40, 2, true, false, 0 |
| `section-open-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 2 | 286 | 0 | 59 | 348 | 2 | 0 | false | 44, 2, true, false, 0 |
| `settings-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 373 | 12 | 44 | - | 2 | 1 | false | 40, 2, true, false, 0 |
| `settings-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 1 | 286 | 6 | 59 | - | 2 | 0 | false | 44, 2, true, false, 0 |
| `settings-file-1440-default-light.png` | 0 | 0 | 0 | 0 | 0 | 0 | 373 | 12 | 44 | - | 2 | 2 | false | 40, 2, true, false, 0 |
| `settings-file-360-azure-dragoon-dark.png` | 0 | 0 | 0 | 0 | 0 | 1 | 286 | 6 | 59 | - | 2 | 0 | false | 44, 2, true, false, 0 |
| `setup-1440-default-light.png` | 1 | 0 | 1 | 0 | 0 | 0 | null | 0 | null | - | 0 | 1 | false | - |
| `setup-360-azure-dragoon-dark.png` | 1 | 0 | 1 | 0 | 0 | 0 | null | 0 | null | - | 0 | 0 | false | - |

## Details of failing figures

- `conflict-1440-default-light`: A6: Lists 31x39
- `conflict-360-azure-dragoon-dark`: P3a: first row starts 286 px under the header (limit 273)
- `empty-1440-default-light`: C6: no .ol-chap on the page / C8: no .ol-slab / A6: Lists 31x39
- `empty-360-azure-dragoon-dark`: C6: no .ol-chap on the page / C8: no .ol-slab
- `levels-1440-default-light`: A6: Lists 31x39
- `options-1440-default-light`: A6: Lists 31x39
- `options-360-azure-dragoon-dark`: P3a: first row starts 286 px under the header (limit 273)
- `overview-1024-default-light`: C8: huge figure Big Shoulders Display 900 72px / A6: Lists 31x39
- `overview-1440-default-light`: A6: Lists 31x39
- `overview-360-azure-dragoon-dark`: C6: div.ol-chap "ICharacterTamsin Reed" is 40 px high, needs 44; div.ol-chap "IIDutyTamsin Reed" is 40 px high, needs 44; div.ol-chap "IIILogsTamsin Reed" is 40 px high, needs 44
- `phone-index-1024-default-light`: C8: huge figure Big Shoulders Display 900 72px / A6: Lists 31x39 / window has 0 main actions
- `phone-index-1440-default-light`: A6: Lists 31x39 / window has 0 main actions
- `phone-index-360-azure-dragoon-dark`: P3a: first row starts 286 px under the header (limit 273) / window has 0 main actions
- `search-1440-default-light`: A6: Lists 31x39
- `section-1024-default-light`: C8: huge figure Big Shoulders Display 900 72px / A6: Lists 31x39
- `section-1440-default-light`: A6: Lists 31x39
- `section-360-azure-dragoon-dark`: P3a: first row starts 286 px under the header (limit 273)
- `section-8-1440-default-light`: A6: Lists 31x39
- `section-8-360-azure-dragoon-dark`: P3a: first row starts 286 px under the header (limit 273)
- `section-8-mid-1024-default-light`: C8: huge figure Big Shoulders Display 900 72px / A6: Lists 31x39
- `section-8-mid-720-default-light`: C8: huge figure Big Shoulders Display 900 72px / A6: Lists 31x39
- `section-8-phone-360-azure-dragoon-dark`: P3a: first row starts 286 px under the header (limit 273)
- `section-open-1440-default-light`: A6: Lists 31x39
- `section-open-360-azure-dragoon-dark`: P3a: first row starts 286 px under the header (limit 273); only 0 rows wholly in view
- `settings-1440-default-light`: A6: Lists 31x39
- `settings-360-azure-dragoon-dark`: P3a: first row starts 286 px under the header (limit 273)
- `settings-file-1440-default-light`: A6: Lists 31x39; Copy 32x36
- `settings-file-360-azure-dragoon-dark`: P3a: first row starts 286 px under the header (limit 273)
- `setup-1440-default-light`: C6: no .ol-chap on the page / C8: no .ol-slab / A6: Lists 31x39
- `setup-360-azure-dragoon-dark`: C6: no .ol-chap on the page / C8: no .ol-slab

## Not drawn

- A section's expansion layer; Live (second pull request); the status line; a "does not apply" mark (no fixture entry has one); the opened row with eight characters; closing a window by a tap outside or by Escape (the pages are static).

## Cannot meet (from the job results)

- T1a: none
- T1b: none
- T1c: none
- T1d: none
- T1e: none
- T1f: none
- T1g: none
- T1h: none
- T1i: A6, conflict-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; P3a, conflict-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273; C6, empty-1440-default-light, no .ol-chap on the page, the look-B meter reports a violation; C8, empty-1440-default-light, no .ol-slab, the look-B meter reports a violation; A6, empty-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; C6, empty-360-azure-dragoon-dark, no .ol-chap on the page, the look-B meter reports a violation; C8, empty-360-azure-dragoon-dark, no .ol-slab, the look-B meter reports a violation; A6, levels-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; A6, options-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; P3a, options-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273; A6, overview-1024-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; A6, overview-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; A6, phone-index-1024-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; A6, phone-index-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; P3a, phone-index-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273; A6, search-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; A6, section-1024-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; A6, section-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; P3a, section-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273; A6, section-8-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; P3a, section-8-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273; A6, section-8-mid-1024-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; A6, section-8-mid-720-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; P3a, section-8-phone-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273; P3a, section-8-phone-390-azure-dragoon-dark, first row 309 px after both fallbacks, limit 273; A6, section-open-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; P3a, section-open-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273; P3a, section-open-360-azure-dragoon-dark, 0 rows wholly in view, a phone needs at least 3; A6, settings-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; P3a, settings-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273; A6, settings-file-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; A6, settings-file-1440-default-light, Copy 32x36, under the 36 x 36 px minimum from 701 px; P3a, settings-file-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273; C6, setup-1440-default-light, no .ol-chap on the page, the look-B meter reports a violation; C8, setup-1440-default-light, no .ol-slab, the look-B meter reports a violation; A6, setup-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px; C6, setup-360-azure-dragoon-dark, no .ol-chap on the page, the look-B meter reports a violation; C8, setup-360-azure-dragoon-dark, no .ol-slab, the look-B meter reports a violation
- T1k: none

## Bold test, one sentence per picture

- `conflict-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 191 px, first row 373 px under the header, 12 rows in view.
- `conflict-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 194 px, first row 286 px under the header, 6 rows in view.
- `empty-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure none, band null px, first row null px under the header, 0 rows in view.
- `empty-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure none, band null px, first row null px under the header, 0 rows in view.
- `levels-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 43%, band 191 px, first row 317 px under the header, 4 rows in view.
- `levels-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 43%, band 182 px, first row 230 px under the header, 4 rows in view.
- `options-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 191 px, first row 373 px under the header, 12 rows in view.
- `options-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 194 px, first row 286 px under the header, 6 rows in view.
- `overview-1024-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 351 px, first row 477 px under the header, 3 rows in view.
- `overview-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 191 px, first row 317 px under the header, 10 rows in view.
- `overview-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 181 px, first row 223 px under the header, 7 rows in view.
- `phone-index-1024-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 351 px, first row 571 px under the header, 0 rows in view.
- `phone-index-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 191 px, first row 373 px under the header, 12 rows in view.
- `phone-index-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 194 px, first row 286 px under the header, 6 rows in view.
- `search-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 84, band 191 px, first row 317 px under the header, 11 rows in view.
- `search-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 84, band 169 px, first row 217 px under the header, 8 rows in view.
- `section-1024-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 351 px, first row 571 px under the header, 0 rows in view.
- `section-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 191 px, first row 373 px under the header, 12 rows in view.
- `section-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 194 px, first row 286 px under the header, 6 rows in view.
- `section-8-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 191 px, first row 373 px under the header, 12 rows in view.
- `section-8-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 194 px, first row 286 px under the header, 6 rows in view.
- `section-8-mid-1024-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 351 px, first row 571 px under the header, 0 rows in view.
- `section-8-mid-720-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 351 px, first row 663 px under the header, 1 rows in view.
- `section-8-phone-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 70%, band 194 px, first row 286 px under the header, 6 rows in view.
- `section-8-phone-390-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 70%, band 169 px, first row 261 px under the header, 8 rows in view.
- `section-open-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 191 px, first row 373 px under the header, 5 rows in view.
- `section-open-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 194 px, first row 286 px under the header, 0 rows in view.
- `settings-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 191 px, first row 373 px under the header, 12 rows in view.
- `settings-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 194 px, first row 286 px under the header, 6 rows in view.
- `settings-file-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 191 px, first row 373 px under the header, 12 rows in view.
- `settings-file-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure 80%, band 194 px, first row 286 px under the header, 6 rows in view.
- `setup-1440-default-light.png`: not judged: the builder did not view the picture; measured: huge figure none, band null px, first row null px under the header, 0 rows in view.
- `setup-360-azure-dragoon-dark.png`: not judged: the builder did not view the picture; measured: huge figure none, band null px, first row null px under the header, 0 rows in view.

## Hand-back

- Drawn: 16 pages and 33 pictures of the Tracker in look B, made from the fixture with the page, shooting and notes scripts.
- Measured: the look-B meter for C6, C7, C8, T7, K9 and P3a, the first row under the header, rows in view, the tallest row, the opened row, main actions per window, control sizes, sideways scroll, and the strip height, cells, clipping and scrolling of each picture.
- Not measured, because none is drawn on these static pages: the expansion layer of a section, Live, the status line, the opened row with eight characters, the does-not-apply mark, and closing a window by a tap outside or by Escape.
- Cannot meet, controls: the Lists button is 31 by 39 px on 18 pictures and the Copy button on settings-file is 32 by 36 px, under the 36 by 36 px minimum that applies from 701 px.
- Cannot meet, phone first row: on a 360 px phone the first row starts 286 px under the header on nine pages, over the 273 px limit; overview is 223, levels 230 and search 217, and empty and setup show no row.
- Cannot meet, rows in view: section-open on a 360 px phone shows 0 rows wholly in view where a phone needs 3, because the opened row fills the window.
- Cannot meet, chapter head: overview at 360 px draws heads 40 px high where a phone needs 44, and empty and setup draw no chapter head at all at 1440 or 360 px.
- Cannot meet, the band: empty and setup draw no band, and at 720 and 1024 px the huge figure is 72 px where 96 px is the minimum from 701 px, on five pictures.
- Standing out too: the phone-index window shows 0 main actions on its three pictures, where a window shows exactly one.
- Phone fallback applied: the padding of the band went from 12 to 8 px and its row gaps from 8 to 4 px, which took the phone first rows from 350 to 342 and then 334 px; the latest pass brought them to 286 px and the 390 px phone to 261 px, under the 273 px limit.
- The Cannot meet lists copied from the job results still quote 334 and 309 px, because they were written before that last pass; the figures in the table above are the current ones.
- Data: 150 sections and 48,652 entries, the same as the spec, no unfiled section, 31 folder rows in five menus and 84 chocobo matches, so no name or total on the pages is invented.
- Bold test: every one of the 33 sentences says not judged, because no picture was opened; each one carries its measured figures instead.
- Commit: the T1j work commit; its hash is in the T1j result file.
