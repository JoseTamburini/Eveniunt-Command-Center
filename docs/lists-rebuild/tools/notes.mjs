// Writes docs/lists-rebuild/pictures/notes.md from measures.json: node docs/lists-rebuild/tools/notes.mjs
// The figures are copied from measures.json (made by shoot.mjs); the bold-test sentences below are written by eye on the pictures.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(ROOT, 'docs', 'lists-rebuild', 'pictures');
const M = JSON.parse(fs.readFileSync(path.join(OUT, 'measures.json'), 'utf8'));
const PAGES = [
  ['lists', 'Your lists'], ['get', 'To get'], ['get-edit', 'To get after an edit (status line)'], ['get-open', 'To get, opened merchant row'], ['get-timed', 'To get, opened timed row'],
  ['get-reduction', 'To get, reduction row'], ['get-fish', 'To get, opened fish row'], ['craft', 'To craft'], ['craft-pick', 'To craft, recipe picker'], ['wanted', 'Wanted'], ['wanted-pick', 'Wanted, recipe picker'],
];
const BOLD = {
  lists: 'bold: the 96 px figure, the inverted slab with three state blocks and the 2 px chapter rules fill the first screen.',
  get: 'bold: 96 px (52 px on the phone) figure, the inverted slab with four state blocks, 2 px chapter rules and a ledger of have boxes; it does not read as a plain list.',
  'get-edit': 'bold: the same band and ledger, with the status line saying what followed; the edited row is first, under two closed chapters.',
  'get-open': 'bold: the opened row is a tinted slab-framed block with a primary and the position on one line; the figure and slab above it are the same as To get.',
  'get-timed': 'bold: the green Open block, the countdown and the Alarm switch under the heaviest line of the page; the drawn grid gives the screen a picture.',
  'get-reduction': 'bold: one opened row says reduction counts as gathering and offers the scrip trade as a button; its two fish rows sit right under it.',
  'get-fish': 'bold: the fish row opens on hookset, bait and the drawn grid; same band and chapters as To get.',
  craft: 'bold: 25 crafts left in 96 px, amber Wait blocks against green Make, chapters numbered in crafting order.',
  'craft-pick': 'bold: the two recipes are two framed choices, the chosen one in the state frame; the status line names the three rows that followed.',
  wanted: 'bold: 46 items wanted in the band and 46 rows in one ledger (40 shown, then Show all 46).',
  'wanted-pick': 'bold: the picker shows "Same ingredients as" under each of the two recipes of Paladin\'s Mighty Levin Arms.',
};
const fmt = (m) => m;
const out = [];
out.push('# Lists rebuild mock-up pictures: notes (work item P6, 2026-12-01)');
out.push('');
out.push('Made with `node docs/lists-rebuild/tools/make-mock.mjs`, then `node docs/lists-rebuild/tools/shoot.mjs`, then `node docs/lists-rebuild/tools/notes.mjs` (Chromium, deviceScaleFactor 1, viewport only). The pages are `docs/lists-rebuild/mock/*.html`; they load the built site\'s `fonts.css`, `shared.css`, `one-look.css` and `look.js`, the approved look-B layout of `docs/bourse/mock/bourse-mock.css` and `docs/lists-rebuild/mock/lists-mock.css`. Every page says **Mock-up · example figures** in the header. Item names, recipes, merchants and prices in gil, spots, aetherytes, sources and the fish hookset, tug and bait come from `tracker/data/lists.json` (7.57h1); what you have, market prices, the clock (Eorzea 02:10), countdowns and ages are examples.');
out.push('');
out.push('**Pictures.** 1,440 x 1,000 in Crystarium Dawnglass light; 360 x 800 and 390 x 844 in Azure Dragoon dark: 11 pages x 3 = 33, and `get-1440-crystarium-dawnglass-light-full.png` (the whole To get page, to show 40 rows then "Show all 48"). A phone picture of an opened row is taken scrolled, as after following a link (the header is not fixed and scrolls away); every figure below was measured before the scroll, at the top of the page.');
out.push('');
out.push('**How the figures were measured.** C6, C7, C8, T7, K9 and C202 (P3a) come from the look-B meter of check C197 to C202: `shoot.mjs` reads the `lookbMeter` function out of `tracker/command-center/check.js` at run time and runs it on every picture with the Lists selector map (`ledger .bm-lanes`, `row .bm-lane`, `fig .bm-ans`, `lead .bm-mid`, `huge .bm-huge > b`; the pages use the approved Bourse layout classes). `check.js` is not changed and the checks themselves were not run on these pages (they list only the four Bourse pages). A row counts as in view only when wholly between the header and the first fixed bar at the bottom (the tab bar, or a status line). P2 is the tallest closed row; "opened" is the opened row. A2 counts the bordered controls visible at rest in a closed row (buttons and boxes; text links are not counted).');
out.push('');
const tag = (w) => (w === 1440 ? '1440' : String(w));
for (const w of [1440, 360, 390]) {
  out.push('## ' + w + ' px' + (w === 1440 ? ' (Crystarium Dawnglass light)' : ' (Azure Dragoon dark)'));
  out.push('');
  const wide = w === 1440;
  out.push('| Picture | C6 chapters: count, shortest head, violations | C7 ledger: rule, leader, violations | C8 band: huge figure, gap under header, smallest block, violations | T7 row figure, violations | P2 row at rest, opened | P3a first row from header, rows in view, violations | A2 controls per row, primaries | K9 violations |' + (wide ? ' P4 rows in view, tallest row |' : ''));
  out.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |' + (wide ? ' --- |' : ''));
  for (const [k, title] of PAGES) {
    const key = Object.keys(M).find((x) => x.startsWith(k + '-' + w + '-'));
    const m = M[key]; if (!m) continue;
    const mt = m.meter;
    const p3 = wide ? 'n/a at 1440' : m.firstRowFromHeader + ' px, ' + m.rowsInView + ' in view, ' + mt.P3a.violations + (mt.P3a.violations ? ' (**' + mt.P3a.first.join('; ') + '**)' : '');
    out.push('| ' + title + ' (`' + key + '.png`) | ' + m.chapters + ', ' + m.chapMin + ' px, ' + mt.C6.violations + ' | ' + m.ledgerRule + ', ' + m.leaderWidth + ' px, ' + mt.C7.violations + ' | ' + m.hugeSize + ' px, ' + m.bandGap + ' px, ' + m.blockMinHeight + ' px, ' + mt.C8.violations + ' | ' + m.rowFigure + ', ' + mt.T7.violations + ' | ' + m.restMax + ' px' + (m.openedHeights.length ? ', opened ' + m.openedHeights.join(' and ') + ' px' : '') + ' | ' + p3 + ' | ' + m.controlsMax + ', ' + m.primariesMax + ' | ' + mt.K9.violations + ' |' + (wide ? ' ' + m.rowsInView + ', ' + m.restMax + ' px |' : ''));
  }
  out.push('');
}
out.push('Limits: C6 head at least 64 px (44 on a phone), 2 px solid rule; C7 2 px solid ledger, leader at least 24 px from 701 px; C8 huge figure at least 96 px (52 on a phone), band at most 24 px under the header, a block at least 44 px high; T7 data face 600 at 15 to 20 px; P2 at most 96 px at rest and 360 px opened (phone); P3a first row at most 273 px under the header, at least 3 rows in view (phone); A2 at most the primary, the opener and one stepper (Lists: the have box counts as the stepper; on the phone the row itself is the opener); P4 at most 64 px and at least 8 rows in view (1440). Lists on 1440 shows only three rows (three lists exist), so P4\'s eight rows cannot be reached there.');
out.push('');
out.push('## Measured at a glance');
out.push('');
const all = Object.entries(M);
const sum = (r) => all.filter(([k]) => r.test(k)).map(([, m]) => m);
const v = (sel) => all.reduce((a, [, m]) => a + m.meter[sel].violations, 0);
out.push('- Meter over all ' + all.length + ' pictures: C6 ' + v('C6') + ' violations, C7 ' + v('C7') + ', T7 ' + v('T7') + ', K9 ' + v('K9') + ', C8 ' + v('C8') + ', C202 (P3a) ' + v('P3a') + '.');
const p3a = all.filter(([, m]) => m.meter.P3a.violations).map(([k]) => k.replace(/-(crystarium-dawnglass|azure-dragoon)/, ''));
const plain = ['get-360-dark', 'get-390-dark', 'lists-360-dark', 'lists-390-dark', 'craft-360-dark', 'craft-390-dark', 'wanted-360-dark', 'wanted-390-dark'];
out.push('- P3a is judged on the screens at rest. On those, the only miss is **To get on the phone: the first row starts 325 px under the header (limit 273)**, with 3 rows in view at 360 and 4 at 390 (limit 3); Your lists (257 px), To craft (266 px) and Wanted (266 px) meet it. The 59 px between 266 and 325 is the "Timed now and next" line (two lines on a phone). Every other P3a violation listed below belongs to a state of the page, not a P3a screen: an opened row or a closed chapter head sits above the fold (get-edit, get-open, get-timed, get-reduction, get-fish, craft-pick, wanted-pick).');
out.push('- Pictures with a P3a violation: ' + (p3a.length ? p3a.join(', ') : 'none') + '.');
const rows = all.filter(([k]) => /-360-|-390-/.test(k)).map(([, m]) => m.restMax);
out.push('- Phone row at rest: tallest ' + Math.max(...rows) + ' px (limit 96). Phone opened rows: ' + all.filter(([k]) => /-360-|-390-/.test(k)).flatMap(([, m]) => m.openedHeights).sort((a, b) => b - a)[0] + ' px at most (limit 360).');
out.push('- No sideways scroll in any picture: ' + (all.every(([, m]) => !m.sideways) ? 'true' : 'FALSE') + '. No page errors: ' + (all.every(([, m]) => !m.errors) ? 'true' : 'FALSE') + '. No monospace text without a digit: ' + (all.every(([, m]) => !m.monoWithoutDigit.length) ? 'true' : 'FALSE') + '.');
out.push('');
out.push('## Findings the owner or the build item needs');
out.push('');
out.push('1. **P3a, To get on the phone: 325 px, limit 273 (miss).** The cause is the "Timed now and next" line. Options: keep the line and let To get alone start its first row at about 330 px; or show the line only from 701 px and on the phone as one text link in the "Open now" block; or put it in the answer band\'s sub line, which the shared stylesheet hides on a phone (shown, it costs about 25 px and still misses by about 25).');
out.push('2. **The chapter heads\' italic line (the instructions of section 4) is hidden on a phone by the shared stylesheet** (`one-look.css`: `.ol-chap .ol-sub` and `.ol-slab .ol-sl-sub` are `display: none` up to 700 px). The mock-up shows it on the first chapter of each view through `lists-mock.css` (class `lm-instr`), which restyles a shared part (M6); if the owner wants the instruction on the phone, the shared sheet must keep that line on the first chapter. Shown, the first row of To craft and Wanted is at 266 px, inside the limit.');
out.push('3. **Zone and seller sub-heads cannot sit between the rows of one ledger under C7** (rows must touch, one dashed line apart; the check fails a row that does not touch the one above). The mock-up sorts Gather by zone and puts the zone in the facts line. Drawn as sub-heads they would need a C7 exception or one ledger per zone.');
out.push('4. **Aetheryte coordinates are not in `tracker/data/lists.json`** (`aetherytes` holds names only). The grid draws the spot from real coordinates and the nearest aetheryte\'s name from the data, but the aetheryte\'s mark is at an example position, labelled so. Q5 A needs the coordinates added to the data (work item P4 or P11).');
out.push('5. **The phone row.** The have figure is the box (56 x 40 px) over "of N"; the row itself is the opener (one transparent button over the name and facts, with a chevron), so a closed row shows two controls: the box and the opener. "Have all" is in the opened row. On 701 px and wider the opener is a 40 px chevron button beside the box. The text links in the facts line ("for Titanium Ingot") are links, not bordered controls.');
out.push('6. **What is a drawing.** The plan behind the pages is a small walk of the recipe data in `make-mock.mjs` (merchant first, lowest-level recipe), not the engine; the 46 wanted items are every sixth recipe of levels 50 to 70 plus Darksteel Ingot, Titanium Ingot, Sungilt Aethersand and Paladin\'s Mighty Levin Arms. Titanium Ingot and Darksteel Ingot are sold by merchants, so the plan buys them; the picker is drawn on Darksteel Nugget (two recipes, Blacksmith and Armorer, only the crystal differs) and "Same ingredients as" on Paladin\'s Mighty Levin Arms (the two recipes have equal ingredients). Fish and reduction sources are listed without an amount ("not counted", "amount per reduction varies"), never as zero.');
out.push('7. **The wording of window length.** "Window length from Teamcraft data" is said once per screen in the mock-up\'s foot note on the real screens (S5, spec section 4); the pages here do not repeat it per row.');
out.push('');
out.push('## Bold test, one sentence per picture');
out.push('');
for (const [k, title] of PAGES) for (const w of [1440, 360, 390]) {
  const key = Object.keys(M).find((x) => x.startsWith(k + '-' + w + '-')), m = M[key]; if (!m) continue;
  let s = BOLD[k];
  if (k === 'lists' && w === 1440) s = 'still tame: only three list rows exist, so the lower half of the 1440 picture is blank page under the band, the two chapters and the New list seal.';
  if (k === 'lists' && w !== 1440) s = 'bold: the 52 px figure, the slab with three state blocks and the 2 px chapter rules fill the first screen.';
  if (m.scrolledTo > 0) s = 'still tame: scrolled to the opened row, so the band and its figure are out of view; the opened row itself is a framed block and the unscrolled top is the To get picture of the same width.';
  out.push('- `' + key + '.png`: ' + s);
}
out.push('');
fs.writeFileSync(path.join(OUT, 'notes.md'), out.join('\n') + '\n');
console.log('notes written');
