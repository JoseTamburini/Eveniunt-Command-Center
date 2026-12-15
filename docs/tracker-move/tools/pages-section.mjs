// The section mock-ups: Mounts with two characters (section) and with its first row opened (section-open).
// sectionBody() is reused by the eight-character pages, List options, the Index sheet, Settings and the conflict sheet.
import { SEC, entries, groupEntries, counts, done, roman } from './fixture.mjs';
import { band, blocks, chapter, colheads, entryRow, esc, fig, groupSum, icon, ledger, namesFor, pctsFor, shownName } from './parts.mjs';

export const MOUNTS = SEC.get('mounts');
export function toolbar(sec, panel) {
  return '<div class="tr-tools"><div class="ol-fld tr-find"><label class="tr-sr" for="tr-find">Find in ' + esc(sec.t) + '</label><input id="tr-find" type="search" placeholder="Find in ' + esc(sec.t) + '" autocomplete="off"></div>' +
    '<div class="ol-seg" role="group" aria-label="Show"><button type="button" aria-pressed="true">All</button><button type="button" aria-pressed="false">Missing</button><button type="button" aria-pressed="false">Done</button></div>' +
    '<button type="button" class="ol-btn-2 tr-optbtn" aria-expanded="' + (panel ? 'true' : 'false') + '" aria-label="List options">' + icon('options') + '<span class="tr-optword">List options</span></button>' + (panel || '') + '</div>';
}
export function opened(x, names) {
  const how = (x.e.src || []).map((s) => '<li>' + esc(s) + '</li>').join('');
  const states = names.map((nm, i) => '<li><span class="tr-st-n">' + esc(nm) + '</span><span class="tr-st-w">' + (done(i, x) ? 'Done' : 'Missing') + '</span><button type="button" class="ol-btn-q" aria-label="' + esc('Does not apply to ' + nm) + '">Does not apply</button></li>').join('');
  return (how ? '<h3 class="tr-more-h">How to obtain</h3><ul class="tr-src">' + how + '</ul>' : '') + (x.e.p ? '<p class="tr-facts">Patch ' + fig(x.e.p) + '</p>' : '') +
    '<p><button type="button" class="ol-btn-q">Status</button></p><h3 class="tr-more-h">Characters</h3><ul class="tr-states">' + states + '</ul>';
}
// o: { names, pressed, openFirst, state, panel }
export function sectionBody(o) {
  const sec = MOUNTS, all = entries(sec), pcts = pctsFor(o.names, all), c = counts(o.pressed, all);
  const chaps = sec.g.map((g, gi) => {
    const list = groupEntries(sec, gi), sum = (gi === 0 ? shownName(o.names, o.pressed) : '') + groupSum(o.names, list, o.pressed);
    if (gi > 0) return chapter({ num: roman(gi + 1), title: g.t, sum, closed: true });
    const rows = list.map((x, k) => entryRow(x, o.names, o.pressed, o.openFirst && k === 0 ? opened(x, o.names) : ''));
    return chapter({ num: roman(1), title: g.t, sum, body: colheads(o.names, pcts, o.pressed) + ledger(rows) });
  }).join('');
  return band({ kick: 'Character · Collections', name: sec.t, huge: pcts[o.pressed] + '%', hugeLabel: o.names[o.pressed] + ', complete', names: o.names, pcts, pressed: o.pressed, blocksHtml: blocks(c), state: o.state || 'Showing all entries.' }) +
    toolbar(sec, o.panel || '') + chaps;
}
const names = namesFor(2);
export const PAGES = [
  { file: 'section.html', name: 'section', title: 'Mounts', chars: 2, pressed: 0, huge: 'pct', current: 'Collections', nav: '', body: sectionBody({ names, pressed: 0 }) },
  { file: 'section-open.html', name: 'section-open', title: 'Mounts, a row opened', chars: 2, pressed: 0, huge: 'pct', current: 'Collections', nav: '', body: sectionBody({ names, pressed: 0, openFirst: true }) },
];
