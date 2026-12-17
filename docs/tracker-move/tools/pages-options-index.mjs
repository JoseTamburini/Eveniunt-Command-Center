// The List options mock-up (decision D8) and the phone Index sheet (owner ruling Q5 A). sheet() is reused by the setup, settings and conflict pages.
import { MENUS } from './fixture.mjs';
import { esc, folderPct, namesFor } from './parts.mjs';
import { sectionBody } from './pages-section.mjs';

const names = namesFor(2), pressed = 0;
export function sheet(id, title, inner, main) {
  return '<div class="tr-scrim" aria-hidden="true"></div><div class="tr-sheet" role="dialog" aria-modal="true" aria-labelledby="' + id + '"><div class="tr-sheet-head"><h2 class="tr-sheet-t" id="' + id + '">' + esc(title) + '</h2>' +
    '<button type="button" class="' + (main ? 'ol-btn-p' : 'ol-btn-2') + ' tr-close">Close</button></div><div class="tr-sheet-body">' + inner + '</div></div>';
}
const PANEL = '<div class="tr-optpanel" role="group" aria-label="List options"><div class="tr-optrow"><button type="button" class="ol-btn-q">Open all</button><button type="button" class="ol-btn-q">Close all</button></div>' +
  '<label class="ol-chk"><input type="checkbox" checked> Show not counted</label><label class="ol-chk"><input type="checkbox" checked> Mark “does not apply”</label>' +
  '<p class="tr-facts">Clicking a box now marks that entry as not applying to that character. Click “Mark does not apply” again to go back to ticking.</p></div>';
const indexInner = MENUS.map((m) => '<h3 class="tr-ix-h">' + esc(m.t) + '</h3>' + m.folders.map((f) => '<a class="ol-ix" href="#"><span class="ol-name">' + esc(f.t) + '</span><span class="ol-lead"></span><span class="ol-val">' + folderPct(f, pressed) + '%</span></a>').join('')).join('');
export const PAGES = [
  { file: 'options.html', name: 'options', title: 'Mounts, List options', chars: 2, pressed, huge: 'pct', current: 'Collections', nav: '', body: sectionBody({ names, pressed, panel: PANEL, state: "Marking 'does not apply' · Not counted shown" }) },
  { file: 'phone-index.html', name: 'phone-index', title: 'Index', chars: 2, pressed, huge: 'pct', current: 'Collections', nav: 'index', body: sectionBody({ names, pressed }), sheet: sheet('tr-ix-t', 'Index', indexInner, true) },
];
