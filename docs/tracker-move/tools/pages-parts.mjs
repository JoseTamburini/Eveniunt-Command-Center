// The sample page of the shared parts: Mounts, two characters, chapter I open with its first six rows, chapter II closed.
import { SEC, entries, groupEntries, counts, roman } from './fixture.mjs';
import { band, blocks, chapter, colheads, entryRow, groupSum, ledger, namesFor, pctsFor, shownName } from './parts.mjs';

const sec = SEC.get('mounts'), names = namesFor(2), pressed = 0, all = entries(sec), pcts = pctsFor(names, all), c = counts(pressed, all);
const g0 = groupEntries(sec, 0), g1 = groupEntries(sec, 1);
const body = band({ kick: 'Character · Collections', name: sec.t, huge: pcts[pressed] + '%', hugeLabel: names[pressed] + ', complete', names, pcts, pressed, blocksHtml: blocks(c), state: 'Showing all entries.' }) +
  chapter({ num: roman(1), title: sec.g[0].t, sum: shownName(names, pressed) + groupSum(names, g0, pressed), body: colheads(names, pcts, pressed) + ledger(g0.slice(0, 6).map((x) => entryRow(x, names, pressed))) }) +
  chapter({ num: roman(2), title: sec.g[1].t, sum: groupSum(names, g1, pressed), closed: true });
export const PAGES = [{ file: 'parts.html', name: 'parts', title: 'Shared parts', chars: 2, pressed, huge: 'pct', current: 'Collections', nav: '', body }];
