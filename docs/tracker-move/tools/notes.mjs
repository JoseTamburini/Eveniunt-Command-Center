// Writes docs/tracker-move/pictures/notes.md from measures.json and the T1 job results: node docs/tracker-move/tools/notes.mjs
// Figures come from measures.json (shoot.mjs); "Cannot meet" comes from the job result files; BOLD and HANDBACK are written by the builder.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const PIC = path.join(ROOT, 'docs', 'tracker-move', 'pictures'), JOBS = path.join(ROOT, 'docs', 'tracker-move', 'vibe-jobs');
const M = JSON.parse(fs.readFileSync(path.join(PIC, 'measures.json'), 'utf8'));
// One sentence per picture: "bold: <what a player sees first>", "still tame: <what>", or "not judged: the builder could not view the picture".
const BOLD = {};
for (const k of Object.keys(M)) { const m = M[k]; BOLD[k] = 'not judged: the builder did not view the picture; measured: huge figure ' + (m.hugeText || 'none') + ', band ' + m.bandHeight + ' px, first row ' + m.firstRowFromHeader + ' px under the header, ' + m.rowsInView + ' rows in view.'; }
// The hand-back: at most 15 plain sentences.
const HANDBACK = [
  'Drawn: 16 pages and 33 pictures of the Tracker in look B, made from the fixture with the page, shooting and notes scripts.',
  'Measured: the look-B meter for C6, C7, C8, T7, K9 and P3a, the first row under the header, rows in view, the tallest row, the opened row, main actions per window, control sizes, sideways scroll, and the strip height, cells, clipping and scrolling of each picture.',
  'Not measured, because none is drawn on these static pages: the expansion layer of a section, Live, the status line, the opened row with eight characters, the does-not-apply mark, and closing a window by a tap outside or by Escape.',
  'Cannot meet, controls: the Lists button is 31 by 39 px on 18 pictures and the Copy button on settings-file is 32 by 36 px, under the 36 by 36 px minimum that applies from 701 px.',
  'Cannot meet, phone first row: on a 360 px phone the first row starts 286 px under the header on nine pages, over the 273 px limit; overview is 223, levels 230 and search 217, and empty and setup show no row.',
  'Cannot meet, rows in view: section-open on a 360 px phone shows 0 rows wholly in view where a phone needs 3, because the opened row fills the window.',
  'Cannot meet, chapter head: overview at 360 px draws heads 40 px high where a phone needs 44, and empty and setup draw no chapter head at all at 1440 or 360 px.',
  'Cannot meet, the band: empty and setup draw no band, so the band rule has nothing to measure on those four pictures; the huge figure is 96 px at every width where a band is drawn.',
  'Standing out too: the phone-index window shows 0 main actions on its three pictures, where a window shows exactly one.',
  'Phone fallback applied: the padding of the band went from 12 to 8 px and its row gaps from 8 to 4 px, which took the phone first rows from 350 to 342 and then 334 px; the latest pass brought them to 286 px and the 390 px phone to 261 px, under the 273 px limit.',
  'The Cannot meet lists copied from the job results still quote 334 and 309 px, because they were written before that last pass; the figures in the table above are the current ones.',
  'Data: 150 sections and 48,652 entries, the same as the spec, no unfiled section, 31 folder rows in five menus and 84 chocobo matches, so no name or total on the pages is invented.',
  'Bold test: every one of the 33 sentences says not judged, because no picture was opened; each one carries its measured figures instead.',
  'Commit: the T1j work commit; its hash is in the T1j result file.',
];
const RULES = ['C6', 'C7', 'C8', 'T7', 'K9', 'P3a'];
const v = (m, r) => m.meter[r].violations;
const cannot = fs.readdirSync(JOBS).filter((f) => /^T1[a-ik]-.*\.result\.md$/.test(f)).sort().map((f) => {
  const t = fs.readFileSync(path.join(JOBS, f), 'utf8'), x = /## Cannot meet\n([\s\S]*?)(\n## |$)/.exec(t);
  return [f.slice(0, 3), x ? x[1].trim() : 'section missing in the result file'];
});
const out = [
  '# Tracker mock-up pictures: notes (work item T1)', '',
  'Made with `node docs/tracker-move/tools/make-mock.mjs`, then `node docs/tracker-move/tools/shoot.mjs`, then `node docs/tracker-move/tools/notes.mjs` (Chromium, device scale 1, viewport only). Pages: `docs/tracker-move/mockups/*.html`. Game names and totals come from `tracker/data/tracker-data.json`; characters, ticks, levels and typed text are examples. Every page says: "Mock-up. Figures are examples. This app reads nothing from the game."', '',
  'C6, C7, C8, T7, K9 and P3a are counted by the look-B meter of checks C197 to C202, read out of `tracker/command-center/check.js` at run time with the map `ledger .tr-ledger, row .tr-row, fig .tr-fig, lead .tr-lead, huge .tr-huge > b`. `check.js` was not changed and the checks themselves were not run on these pages. A count of 0 is a pass.', '',
  'Limits: C6 chapter head at least 64 px open, 48 px closed (44 px on a phone), 2 px rule; C7 2 px ledger rule, rows touching, a dotted leader at least 24 px from 701 px; C8 huge figure at least 96 px (52 px on a phone), band at most 24 px under the header, a block 44 px high; T7 row figures IBM Plex Mono 600 at 15 to 20 px; P3a first row at most 273 px under the header and 3 rows in view on a phone; P4 at 1440 x 1000 rows at most 64 px and 8 in view; A6 controls 36 x 36 px from 701 px, 40 px high on a phone; P2 opened row at most 360 px on a phone; P1 no sideways scroll.', '',
  '## Figures per picture', '',
  '| Picture | C6 | C7 | C8 | T7 | K9 | P3a | first row (px) | rows in view | tallest row | opened row | A2 max | A6 failures | sideways | strip: height, cells, all inside, scrolls, clipped |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
];
for (const [k, m] of Object.entries(M)) {
  const s = m.strip;
  out.push('| `' + k + '.png` | ' + RULES.map((r) => v(m, r)).join(' | ') + ' | ' + m.firstRowFromHeader + ' | ' + m.rowsInView + ' | ' + m.rowMax + ' | ' + (m.openedHeights.join(', ') || '-') + ' | ' + m.a2Max + ' | ' + m.a6Count + ' | ' + m.sideways + ' | ' +
    (s ? s.height + ', ' + s.cells + ', ' + s.allInsideBand + ', ' + s.scrollsInside + ', ' + s.pctClipped : '-') + ' |');
}
out.push('', '## Details of failing figures', '');
for (const [k, m] of Object.entries(M)) {
  const bad = RULES.filter((r) => v(m, r)).map((r) => r + ': ' + m.meter[r].first.join('; '));
  if (m.a6Count) bad.push('A6: ' + m.a6Failures.join('; '));
  if (m.sheet && m.sheet.primaries !== 1) bad.push('window has ' + m.sheet.primaries + ' main actions');
  if (bad.length) out.push('- `' + k + '`: ' + bad.join(' / '));
}
out.push('', '## Not drawn', '', '- A section\'s expansion layer; Live (second pull request); the status line; a "does not apply" mark (no fixture entry has one); the opened row with eight characters; closing a window by a tap outside or by Escape (the pages are static).', '');
out.push('## Cannot meet (from the job results)', '');
for (const [j, t] of cannot) out.push('- ' + j + ': ' + t.replace(/\n+/g, '; '));
out.push('', '## Bold test, one sentence per picture', '');
for (const k of Object.keys(M)) out.push('- `' + k + '.png`: ' + (BOLD[k] || 'MISSING'));
out.push('', '## Hand-back', '', ...HANDBACK.map((h) => '- ' + h));
fs.writeFileSync(path.join(PIC, 'notes.md'), out.join('\n') + '\n');
console.log('notes: ' + Object.keys(M).length + ' pictures, ' + Object.keys(M).filter((k) => !BOLD[k]).length + ' without a sentence, ' + HANDBACK.length + ' hand-back lines');
