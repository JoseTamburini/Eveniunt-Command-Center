// The levels mock-up (Classes and Jobs, a level field per character) and the search mock-up ("chocobo").
import { SEC, entries, groupEntries, counts, level, rowState, search, roman } from './fixture.mjs';
import { ROLE, band, blocks, chapter, colheads, entryRow, esc, groupSum, ledger, namesFor, num, pctsFor, shownName } from './parts.mjs';

const names = namesFor(2), pressed = 0;

// ---- levels
const LV = SEC.get('levels'), lvAll = entries(LV), lvP = pctsFor(names, lvAll), lvC = counts(pressed, lvAll);
function levelRow(x) {
  return '<div class="tr-row tr-has-fig ' + ROLE[rowState(x, names.length)] + '"><span class="tr-name">' + esc(x.e.n) + '</span><span class="tr-lead"></span><span class="tr-fig">' +
    names.map((nm, i) => '<span class="ol-fld tr-lvl' + (i === pressed ? ' tr-shown' : '') + '"><input class="ol-fig" type="text" inputmode="numeric" maxlength="4" value="' + level(i, x) + '" aria-label="' + esc(nm + ': ' + x.e.n + ', level') + '"></span>').join('') + '</span></div>';
}
const levelsBody = band({ kick: 'Character · Classes and Jobs', name: LV.t, huge: lvP[pressed] + '%', hugeLabel: names[pressed] + ', jobs at the level cap', names, pcts: lvP, pressed, blocksHtml: blocks(lvC, false), state: LV.note || '' }) +
  LV.g.map((g, gi) => {
    const list = groupEntries(LV, gi);
    return gi === 0
      ? chapter({ num: roman(1), title: g.t, sum: shownName(names, pressed) + groupSum(names, list, pressed), body: colheads(names, lvP, pressed) + ledger(list.map(levelRow)) })
      : chapter({ num: roman(gi + 1), title: g.t, sum: groupSum(names, list, pressed), closed: true });
  }).join('');

// ---- search
const WORD = 'chocobo', res = search(WORD), hits = res.flatMap((r) => r.list), sP = pctsFor(names, hits), sC = counts(pressed, hits);
const searchBody = band({ kick: 'Search everything', name: '"' + WORD + '"', huge: num(hits.length), hugeLabel: 'entries match', names, pcts: sP, pressed, blocksHtml: blocks(sC, false), state: 'Every list, searched by name.' }) +
  res.map((r, ri) => (ri < 3
    ? chapter({ num: roman(ri + 1), title: r.sec.t, sum: shownName(names, pressed) + groupSum(names, r.list, pressed), body: colheads(names, pctsFor(names, r.list), pressed) + ledger(r.list.slice(0, 60).map((x) => entryRow(x, names, pressed))) })
    : chapter({ num: roman(ri + 1), title: r.sec.t, sum: groupSum(names, r.list, pressed), closed: true }))).join('');

export const PAGES = [
  { file: 'levels.html', name: 'levels', title: 'Classes and Jobs', chars: 2, pressed, huge: 'pct', current: 'Classes and Jobs', nav: '', body: levelsBody },
  { file: 'search.html', name: 'search', title: 'Search everything', chars: 2, pressed, huge: 'count', current: 'search', nav: 'search', body: searchBody },
];
