// Shared parts of the Tracker mock-up pages (look B; work item T1 of docs/tracker-move-spec.md). Used by make-mock.mjs and every pages-*.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, MENUS, NAMES2, NAMES8, FOOT_TEXT, folderEntries, counts, done, rowState } from './fixture.mjs';

export const OUT = path.join(ROOT, 'docs', 'tracker-move', 'mockups');
const SITE = '../../../tracker/command-center/site/';
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fig = (x, cls = '') => '<span class="ol-fig' + (cls ? ' ' + cls : '') + '">' + esc(x) + '</span>';
export const num = (x) => Number(x).toLocaleString('en-US');
export const namesFor = (chars) => (chars === 8 ? NAMES8 : NAMES2.slice(0, chars));
export const pctsFor = (names, list) => names.map((_, i) => counts(i, list).pct);

const ICONS = {
  chev: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  overview: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  index: '<path d="M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10"/>',
  live: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 3"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  options: '<path d="M4 8h10M18 8h2M4 16h2M10 16h10"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/>',
};
export const icon = (k, cls = 'tr-ic') => '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>';

// The Tracker's header, copied from tracker/site/index.html lines 795 to 799, with the "Index" button removed (owner ruling Q5 A)
// and the example time 02:10 in the clock (the real clock is filled by a script).
export const HEADER = `<header class="ol-hdr" data-ol-hdr><div class="ol-hdr-in"><a class="ol-menu" href="#"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 3 12l6 6"/><rect x="12" y="5" width="4" height="4"/><rect x="17" y="5" width="4" height="4"/><rect x="12" y="11" width="4" height="4"/><rect x="17" y="11" width="4" height="4"/></svg><span>Main menu</span></a><a class="ol-mark" href="#/" data-act="home" aria-label="Eveniunt Tracker"><span class="ol-mk-top">Eveniunt</span><span class="ol-mk-word">Tracker</span><span class="ol-mk-gauge" aria-hidden="true"><i></i><i></i><i></i></span></a><div class="ol-tools mast-tools">
  <label class="search"><span class="sr">Search everything</span><input id="q" type="search" placeholder="Search everything…" autocomplete="off" spellcheck="false"></label>
  <button type="button" class="clock" id="clock" data-act="weather" title="Eorzea time and your local time. Click for the weather in every zone.">02:10</button>
  <span class="sync-state" id="sync-state" aria-live="polite"></span>
  <button class="btn sm ghost" data-act="settings" aria-label="Tracker settings">Tracker settings</button></div><nav class="ol-nav switcher" aria-label="Command Center"><a href="../" data-module="home">Home</a><a href="../tracker/" data-module="tracker" aria-current="page">Tracker</a><a href="../atelier/" data-module="atelier">Atelier</a><a href="../submersibles/" data-module="submersibles">Submersibles</a><a href="../lists/" data-module="lists">Lists</a><a href="../#settings" data-module="settings">Settings</a></nav></div></header>`;

// ---- the band and its strip (owner ruling Q2 as amended)
export function strip(names, pcts, pressed) {
  if (names.length === 1) return '<div class="tr-who tr-who-one" id="charbar" aria-label="Characters"><span class="tr-who-name">' + esc(names[0]) + '</span>' + fig(pcts[0] + '%', 'tr-who-pct') + '</div>';
  return '<div class="tr-who' + (names.length >= 6 ? ' tr-many' : '') + '" id="charbar" role="group" aria-label="Characters" style="--n:' + names.length + '">' +
    names.map((nm, i) => '<button type="button" data-solo="c' + i + '" aria-pressed="' + (i === pressed) + '" aria-label="' + esc(nm + ', ' + pcts[i] + ' percent') + '"><span class="tr-who-name">' + esc(nm) + '</span>' + fig(pcts[i] + '%', 'tr-who-pct') + '</button>').join('') + '</div>';
}
export const sb = (cls, b, i) => '<span class="ol-sb ' + cls + '"><b>' + b + '</b><i>' + i + '</i></span>';
export const blocks = (c, withLocked = true) => sb('ol-r-slab', num(c.done), 'Done') + sb('ol-r-out', num(c.missing), 'Missing') + (withLocked ? sb('ol-r-locked ol-hatch', num(c.notCounted), 'Not counted') : '');
// o: { kick, name, huge, hugeLabel, names, pcts, pressed, blocksHtml, state }
export function band(o) {
  return '<div class="ol-slab tr-band">' + strip(o.names, o.pcts, o.pressed) +
    '<div class="ol-sl-id"><span class="ol-kick">' + esc(o.kick) + '</span><h1>' + esc(o.name) + '</h1><span class="ol-sl-sub">' + esc(o.state) + '</span></div>' +
    '<div class="tr-huge"><b>' + esc(o.huge) + '</b><small>' + esc(o.hugeLabel) + '</small></div>' +
    '<div class="ol-sl-ans ol-blocks">' + o.blocksHtml + '</div></div>';
}

// ---- chapters, column heads, group counts
// o: { num, title, sum, closed, body }
export function chapter(o) {
  return '<section class="ol-chap-wrap"><div class="ol-chap' + (o.closed ? ' ol-closed' : '') + '"><span class="ol-num">' + (o.closed ? icon('chev', 'ol-chev') + ' ' : '') + o.num + '</span><div><h2>' + esc(o.title) + '</h2></div><div class="ol-sum">' + (o.sum || '') + '</div></div>' + (o.closed ? '' : o.body || '') + '</section>';
}
// up to 700 px the open chapter head carries the shown character's full name (the head of the one column shown)
export const shownName = (names, pressed) => '<span class="tr-colname">' + esc(names[pressed]) + '</span>';
export function groupSum(names, list, pressed) {
  return names.map((nm, i) => { const c = counts(i, list), t = c.done + c.missing; return '<button type="button" class="tr-gc ol-fig' + (i === pressed ? ' tr-shown' : '') + '" aria-label="' + esc(nm + ': ' + c.done + ' of ' + t + ' done') + '">' + c.done + '/' + t + '</button>'; }).join('');
}
export function colheads(names, pcts, pressed) {
  return '<div class="tr-cols"><span class="ol-lbl">Entry</span><div class="tr-colheads">' + names.map((nm, i) => '<span class="tr-colhead' + (i === pressed ? ' tr-colhead-on tr-shown' : '') + '"' + (i === pressed ? ' aria-current="true"' : '') + ' title="' + esc(nm) + '" aria-label="' + esc(nm + ', ' + pcts[i] + ' percent') + '">' + fig(pcts[i] + '%') + '</span>').join('') + '</div></div>';
}

// ---- rows
export function tick(state, i, name, entryName, shown) {
  const word = state === 'on' ? 'done' : state === 'na' ? 'does not apply' : 'missing';
  return '<button type="button" class="tr-tick' + (state === 'on' ? ' tr-on' : state === 'na' ? ' tr-na' : '') + (shown ? ' tr-shown' : '') + '" aria-pressed="' + (state === 'on') + '" aria-label="' + esc(name + ': ' + entryName + ', ' + word) + '"><i></i>' + (state === 'on' ? icon('check', 'tr-ck') : '') + '</button>';
}
export const ROLE = { done: 'ol-r-slab', missing: 'ol-r-out', locked: 'ol-r-locked' };
// x: an entry from fixture.entries(); opened: the html of the opened area, or ''
export function entryRow(x, names, pressed, opened = '') {
  const st = rowState(x, names.length);
  const facts = (x.e.p ? 'Patch ' + fig(x.e.p) : '') + (st === 'locked' ? (x.e.p ? ' · ' : '') + 'Not counted: you marked it unobtainable' : '');
  const ticks = names.map((nm, i) => tick(done(i, x) ? 'on' : 'off', i, nm, x.e.n, i === pressed)).join('');
  return '<div class="tr-row ' + ROLE[st] + (opened ? ' tr-opened' : '') + '"><button type="button" class="tr-open" aria-expanded="' + (opened ? 'true' : 'false') + '"><span class="tr-name">' + esc(x.e.n) + '</span><span class="tr-facts">' + facts + '</span></button>' +
    '<div class="tr-ticks" role="group" aria-label="' + esc(x.e.n + ': characters') + '">' + ticks + '</div>' + (opened ? '<div class="tr-more">' + opened + '</div>' : '') + '</div>';
}
export const ledger = (rows) => '<div class="tr-ledger">' + rows.join('') + '</div>';

// ---- navigation
const RAIL_PCT = new Map();
const folderPct = (f, i) => { const k = f.t + '|' + i; if (!RAIL_PCT.has(k)) RAIL_PCT.set(k, counts(i, folderEntries(f)).pct); return RAIL_PCT.get(k); };
export { folderPct };
// current: 'overview', 'search', or a folder title such as 'Collections'
export function rail(chars, pressed, current) {
  const line = (t, on, val, href) => '<a class="ol-ix' + (on ? ' ol-on' : '') + '" href="' + href + '"' + (on ? ' aria-current="page"' : '') + '><span class="ol-name">' + esc(t) + '</span>' + (val != null ? '<span class="ol-lead"></span><span class="ol-val">' + val + '%</span>' : '') + '</a>';
  let h = '<nav class="tr-rail" aria-label="Tracker menu">' + line('Overview', current === 'overview', null, 'overview.html') + line('Live', false, null, '#');
  for (const m of MENUS) {
    h += '<p class="tr-rail-h ol-kick">' + esc(m.t) + '</p>';
    for (const f of m.folders) h += line(f.t, current === f.t, chars ? folderPct(f, pressed) : null, '#');
  }
  return h + '</nav>';
}
export function bottombar(current) {
  const L = [['overview', 'Overview', 'overview.html'], ['index', 'Index', 'phone-index.html'], ['live', 'Live', '#'], ['search', 'Search', 'search.html']];
  return '<nav class="tr-bottombar" aria-label="Tracker views">' + L.map(([k, t, href]) => '<a href="' + href + '"' + (k === current ? ' aria-current="page"' : '') + '>' + icon(k) + '<span>' + t + '</span></a>').join('') + '</nav>';
}

// ---- the page
// p: { file, name, title, chars, pressed, huge, current, nav, body, sheet }
export function writePage(p) {
  const html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(p.title) + ' · Tracker mock-up</title>\n' +
    '<link rel="stylesheet" href="' + SITE + 'fonts.css">\n<link rel="stylesheet" href="' + SITE + 'shared.css">\n<link rel="stylesheet" href="' + SITE + 'one-look.css">\n<link rel="stylesheet" href="tracker-mock.css">\n' +
    '<script>try { var t = (JSON.parse(localStorage.getItem(\'eveniunt-tracker-ui\') || \'{}\') || {}).theme; if (t === \'light\' || t === \'dark\') document.documentElement.setAttribute(\'data-theme\', t); } catch (e) { /* none */ }</script>\n' +
    '</head>\n<body class="ol-page tr" data-page="' + p.name + '" data-chars="' + p.chars + '" data-huge="' + p.huge + '">\n<script src="' + SITE + 'look.js"></script>\n' +
    HEADER + '\n<div class="tr-shell">' + rail(p.chars, p.pressed || 0, p.current || '') + '<main class="tr-main" id="page">' + p.body + '</main></div>\n' +
    '<p class="tr-foot">' + FOOT_TEXT + '</p>\n' + bottombar(p.nav || '') + (p.sheet || '') + '\n</body>\n</html>\n';
  fs.writeFileSync(path.join(OUT, p.file), html);
}
