// The Overview mock-up: two characters, one chapter per menu, one row per folder with each character's percent.
import { MENUS, allEntries, folderEntries, counts, roman } from './fixture.mjs';
import { band, blocks, chapter, colheads, esc, fig, ledger, namesFor, pctsFor, shownName } from './parts.mjs';

const names = namesFor(2), pressed = 0, all = allEntries(), pcts = pctsFor(names, all), c = counts(pressed, all);
function folderRow(f) {
  const list = folderEntries(f), ps = names.map((_, i) => counts(i, list).pct);
  const role = ps.every((p) => p === 100) ? 'ol-r-slab' : 'ol-r-out';
  return '<a class="tr-row tr-has-fig ' + role + '" href="#"><span class="tr-name">' + esc(f.t) + '</span><span class="tr-lead"></span><span class="tr-fig">' +
    ps.map((p, i) => fig(p + '%', i === pressed ? 'tr-shown' : '')).join('') + '</span></a>';
}
const body = band({ kick: 'Tracker', name: 'Overview', huge: pcts[pressed] + '%', hugeLabel: names[pressed] + ', complete', names, pcts, pressed, blocksHtml: blocks(c), state: 'Every list, by menu.' }) +
  MENUS.map((m, mi) => chapter({ num: roman(mi + 1), title: m.t, sum: shownName(names, pressed), body: colheads(names, pcts, pressed) + ledger(m.folders.map(folderRow)) })).join('');
export const PAGES = [{ file: 'overview.html', name: 'overview', title: 'Overview', chars: 2, pressed, huge: 'pct', current: 'overview', nav: 'overview', body }];
