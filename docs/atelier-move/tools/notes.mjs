// Writes docs/atelier-move/pictures/notes.md from measures.json: node docs/atelier-move/tools/notes.mjs (shoot.mjs runs it at its end)
// The figures are copied from measures.json (made by shoot.mjs); the bold-test sentences below are written by eye on the pictures.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(ROOT, 'docs', 'atelier-move', 'pictures');
const M = JSON.parse(fs.readFileSync(path.join(OUT, 'measures.json'), 'utf8'));
const PAGES = [
  ['start', 'Start: no recipe'], ['picked', 'Recipe picked, found by a search across jobs (A2), a stat out of range (A6)'], ['picked-crafter', 'Same, the phone\'s Crafter part'], ['solving', 'Solving'],
  ['solved', 'Solved, reached'], ['solved-open', 'Solved, a macro row opened (phone)'], ['short', 'Short of the target, "Try food and medicine" (Q1 A)'], ['stale', 'Out of date, still copyable (Q4 A)'],
  ['expert-guide', 'Expert recipe, guide verdict, food check by itself'], ['expert-macro', 'Expert recipe, macro verdict, "Food fixes it"'], ['guide', 'The guide on its first step'],
  ['missions', 'Stellar missions'], ['cosmic', 'Cosmic mission solved'], ['custom', 'Custom recipe'], ['saved', 'Saved macros and history, one row opened'], ['sheets', 'Atelier settings sheet'], ['paste', 'Paste a config sheet'],
];
const BOLD = {
  start: 'bold: a 96 px recipe count, an inverted slab with a hatched "No recipe" block, three numbered 2 px chapter rules.',
  picked: 'bold: the 96 px quality to reach, hatched "Not solved" beside two ink blocks, an amber HQ note and a red field note; it does not read as a plain form.',
  'picked-crafter': 'bold: the answer band stays on top of the Crafter part, with the Solve bar fixed above the bottom bar.',
  solving: 'bold: a blue "Solving" block in the slab and a Cancel in place of the seal.',
  solved: 'bold: "T3" at 96 px, green Done and Quality blocks, the woven rotation and two macro cards with their text in view.',
  'solved-open': 'bold: green and ink blocks over two macro rows with a primary Copy each; one row opened shows its text.',
  short: 'bold: an amber 41% quality block and an amber note with one primary, "Try food and medicine".',
  stale: 'bold: a leading amber "Old" block over amber figures and a note with "Solve again"; the cards are dashed and still copyable.',
  'expert-guide': 'bold: amber "Guide" block, a note that says use the guide, and the macro marked not recommended.',
  'expert-macro': 'bold: amber "Macro" block, an amber verdict and a green "Food fixes it" note over the rotation and cards.',
  guide: 'bold: the first action in 30 px italic with its icon, the framed call and the condition buttons; the slab above is the same band.',
  missions: 'bold: same band and chapters; mission heads carry class and planet.',
  cosmic: 'bold: "T3" Cosmic tier at 96 px, green blocks and a tier note.',
  custom: 'bold: 96 px quality to reach over five number fields; still tame in the middle: a form (it is a create screen, F1 purpose fields).',
  saved: 'bold: the ledger of saved and past solves, one row opened with its Remove confirm in the error role.',
  sheets: 'still tame: a sheet is a column of fields; its heads are chapters and its one primary is "Close".',
  paste: 'still tame: a sheet with one text box and two buttons.',
};
const out = [];
out.push('# Atelier move mock-up pictures: notes (work item T1, 2026-12-06)');
out.push('');
out.push('Made with `node docs/atelier-move/tools/capture.mjs` (once; it runs the built Atelier and writes `docs/atelier-move/data/figures.json` and the action icons), then `node docs/atelier-move/tools/make-mock.mjs`, then `node docs/atelier-move/tools/shoot.mjs` (which writes these pictures, `measures.json` and this file). The pages are `docs/atelier-move/mock/*.html`; they load the built site\'s `fonts.css`, `shared.css`, `one-look.css` and `look.js`, the approved look-B layout of `docs/bourse/mock/bourse-mock.css` and `atelier-mock.css`. Every page says **Mock-up** in the header (computer) and in its foot. Recipe names, numbers, rotations, macro text, the simulated rates and the guide\'s first step come from the built Atelier run with its default stats; what a player types (a food, a CP of 650620, a CP of 560) is marked as typed.');
out.push('');
out.push('**Pictures.** 1440 x 1000 in Crystarium Dawnglass light; 360 x 800 and 390 x 844 in Azure Dragoon dark; start, picked, solved and guide also at 768 x 1024 and 1024 x 768 in light. 701 and 1100 (light) and 768 and 1024 (dark) are measured only. A picture of a page with a focus is taken scrolled to it (the result, the guide or the ledger); figures are measured before the scroll. Pages with a result also have a `-full.png` at 1440. Contact sheets: `overview-1440.png`, `overview-360.png`, `overview-390.png`, `overview-701-1100.png`.');
out.push('');
out.push('**How measured.** C6, C7, C8, T7 and K9 come from the look-B meter of checks C197 to C202, read out of `tracker/command-center/check.js` at run time (not changed; the checks themselves were not run on these pages). P3a is the meter run a second time with the recipe lines as the rows (Recipe part). The other figures are read off the page by `shoot.mjs`.');
out.push('');
const tag = (k) => k.replace(/-(crystarium-dawnglass|azure-dragoon)-(light|dark)$/, '');
for (const w of [1440, 390, 360]) {
  out.push('## ' + w + ' px' + (w === 1440 ? ' (Crystarium Dawnglass light)' : ' (Azure Dragoon dark)'));
  out.push('');
  out.push('| Picture | C6 chapters, shortest head, violations | C8 huge figure, gap, smallest block, violations | K9 violations | band blocks (state roles) | A1 most primaries in one note/card/row; seals | ' + (w === 1440 ? 'tallest card, text visible | recipe row from header |' : 'bars at the bottom | first recipe row from header (P3a, limit 273) | first macro row from header, Copy in view, under a bar | seal bar |'));
  out.push('| --- | --- | --- | --- | --- | --- | ' + (w === 1440 ? '--- | --- |' : '--- | --- | --- | --- |'));
  for (const [k, title] of PAGES) {
    const key = Object.keys(M).find((x) => x.startsWith(k + '-' + w + '-')); const m = M[key]; if (!m) continue; const mt = m.meter;
    const roles = m.blockRoles.map((r, i) => m.blockWords[i].split(' ')[0] + ' ' + r.replace(/ol-r-/g, '')).join('; ');
    const base = '| ' + title + ' (`' + key + '.png`) | ' + m.chapters + ', ' + m.chapMin + ' px, ' + mt.C6.violations + ' | ' + m.hugeSize + ' px, ' + m.bandGap + ' px, ' + m.blockMinHeight + ' px, ' + mt.C8.violations + ' | ' + mt.K9.violations + ' | ' + roles + ' | ' + m.primaryMax + '; ' + m.sealsOnScreen + ' |';
    if (w === 1440) out.push(base + ' ' + (m.cardTallest ? m.cardTallest + ' px, ' + m.cardTextVisible : '-') + ' | ' + (m.firstRecipeRow != null ? m.firstRecipeRow + ' px' : '-') + ' |');
    else out.push(base + ' ' + m.bars + ' px | ' + (m.p3aApplies ? m.firstRecipeRow + ' px, ' + m.recipeRowsInView + ' in view, ' + mt.P3a.violations + ' violation' : 'n/a (no recipe lines)') + ' | ' + (m.firstMacroRowFromHeader != null ? m.firstMacroRowFromHeader + ' px, ' + m.firstCopyInViewport + ', ' + m.firstCopyUnderBar : '-') + ' | ' + (m.sealRect && m.solveBar ? 'top ' + m.solveBar.top + ', seal ' + m.sealH + ' px, in view ' + m.sealInViewport : '-') + ' |');
  }
  out.push('');
}
out.push('## 701 to 1100 px (D10)');
out.push('');
out.push('| Measure | page | width | theme | sideways scroll | header overlap | header outside window | header height | jobs on one line (height, width) | band height |');
out.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const [k, m] of Object.entries(M)) { const mm = /^(.+)-(701|768|900|1024|1100)-(crystarium-dawnglass|azure-dragoon)-(light|dark)$/.exec(k); if (!mm) continue; out.push('| `' + k + '` | ' + mm[1] + ' | ' + mm[2] + ' | ' + mm[4] + ' | ' + m.sideways + ' | ' + (m.headerOverlap.length || 'none') + ' | ' + (m.headerOutside.length || 'none') + ' | ' + m.headerHeight + ' px | ' + (m.jobsHeight != null ? m.jobsHeight + ' px, ' + m.jobsWidth + ' px' : '-') + ' | ' + m.bandHeight + ' px |'); }
out.push('');
out.push('## Measured at a glance');
out.push('');
const all = Object.entries(M);
const v = (s) => all.reduce((a, [, m]) => a + m.meter[s].violations, 0);
out.push('- Meter over all ' + all.length + ' measured screens: C6 ' + v('C6') + ' violations, C7 ' + v('C7') + ', T7 ' + v('T7') + ', K9 ' + v('K9') + ', C8 ' + v('C8') + '.');
out.push('- No sideways scroll anywhere: ' + (all.every(([, m]) => !m.sideways) ? 'true' : 'FALSE') + '. No page errors: ' + (all.every(([, m]) => !m.errors) ? 'true' : 'FALSE') + '. No monospace text without a digit: ' + (all.every(([, m]) => !m.monoWithoutDigit.length) ? 'true' : 'FALSE') + '. No header overlap: ' + (all.every(([, m]) => !m.headerOverlap.length && !m.headerOutside.length) ? 'true' : 'FALSE') + '. At most one primary per note, card, row and sheet: ' + (all.every(([, m]) => m.primaryMax <= 1) ? 'true' : 'FALSE') + '. Tap sizes below the limit: ' + (all.flatMap(([, m]) => m.tapBelow).length ? all.filter(([, m]) => m.tapBelow.length).map(([k, m]) => k + ' ' + m.tapBelow.join(',')).join('; ') : 'none') + '.');
const st = M[Object.keys(M).find((x) => x.startsWith('start-360-'))];
out.push('- Text under 11 px: only the shared header\'s kicker "Eveniunt" on the phone (8 px, drawn by the shared stylesheet): ' + all.filter(([, m]) => m.under11px.length).length + ' screens list it.');
out.push('');
out.push('## Findings the owner needs');
out.push('');
out.push('- **P3a not met on the phone\'s Recipe part.** The first recipe line starts ' + st.firstRecipeRow + ' px under the header at 360 (limit 273); the search box alone starts ' + st.searchTop + ' px under it. The answer band is ' + st.bandHeight + ' px high on the phone (shared part), then the 44 px chapter head: even with only the head and the search box before the first line it cannot start before about ' + (st.searchTop + 56 + 12) + ' px. With a Solve bar and the bottom bar, the `picked` screen starts it at ' + M[Object.keys(M).find((x) => x.startsWith('picked-360-'))].firstRecipeRow + ' px.');
out.push('- **The shared header overflows from 701 to about 876 px** on every page that uses it (the Lists mock-ups too): the menu button, the wordmark and seven page links need about 876 px, and 1190 px with the smallest tool slot. These pages draw a wrapped header from 701 to 1240 px (tool slot on its own row, page links on their own row below 960 px), marked in `atelier-mock.css` as proposed for `one-look.css`. Without that change the Atelier scrolls sideways at 701 to 875 px.');
out.push('- **Two limits cannot be met by a result with two macro cards:** P3a\'s "three rows in view" has no meaning on the Macro part (two cards at most here); the first-card limit of A7 is measured instead (first macro row, Copy in view, not under a bar).');
out.push('- **Bars on the phone:** the bottom bar is 56 px and the Solve bar about 66 px: ' + M[Object.keys(M).find((x) => x.startsWith('solving-360-'))].bars + ' px together (Q3 A said about 100).');
out.push('');
out.push('## Bold test (design rules section 12, step 6), one sentence per page');
out.push('');
for (const [k, t] of PAGES) out.push('- `' + k + '`: ' + BOLD[k]);
out.push('');
fs.writeFileSync(path.join(OUT, 'notes.md'), out.join('\n') + '\n');
console.log('notes written');
