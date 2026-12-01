// Writes the Lists mock-up pages (work item P6 of docs/lists-rebuild-spec.md) into docs/lists-rebuild/mock/: node docs/lists-rebuild/tools/make-mock.mjs
// Static pages, no behaviour, look B (Atelier-led). They load the built site's fonts.css, shared.css, one-look.css and look.js (so every theme of the app
// applies), the Bourse look-B layout (docs/bourse/mock/bourse-mock.css, the approved pages' own layout classes) and docs/lists-rebuild/mock/lists-mock.css.
// Names, recipes, merchants, spots, aetherytes, sources and fish facts are read from tracker/data/lists.json (7.57h1). Everything the player would type
// (what they have), every market price, clock time and countdown is an example, computed here once so the pages agree; the header of every page says so.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(ROOT, 'docs', 'lists-rebuild', 'mock');
const SITE = '../../../tracker/command-center/site/';
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'tracker', 'data', 'lists.json'), 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const gil = (n) => Number(n).toLocaleString('en-US');
const fig = (n) => '<span class="ol-fig">' + n + '</span>';
const figs = (t) => String(t).replace(/(\d[\d,.:]*)/g, (m) => fig(m)); // digits of a sentence in the data face (T2); the sentence stays in the body face
const nm = (i) => D.items[i][0];

// ------------------------------------------------------------------------------------------------- game data helpers
const JOBS = ['Carpenter', 'Blacksmith', 'Armorer', 'Goldsmith', 'Leatherworker', 'Weaver', 'Alchemist', 'Culinarian'];
const ABBR = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL'];
const GJOBS = ['Miner', 'Botanist', 'Fisher'];
const rec = {}; // item -> [[recipeId, recipe]] by level, then id (the default recipe first)
for (const [rid, r] of Object.entries(D.recipes)) (rec[r[0]] ||= []).push([+rid, r]);
for (const k in rec) rec[k].sort((a, b) => a[1][3] - b[1][3] || a[0] - b[0]);
const isCrystal = (i) => i >= 2 && i <= 19;
// Way, in the app's default order (merchant first); the page's own plan is the engine's, this is a drawing of it
const reduces = (i) => !!(D.sources[i] && D.sources[i].reduce && D.sources[i].reduce.length); // Q6 A: reduction is planned as gathering, the scrip trade one tap away
const wayOf = (i) => isCrystal(i) ? 'crystal' : D.sellers[i] ? 'merchant' : rec[i] ? 'craft' : D.gather[i] ? 'gather' : reduces(i) ? 'gather' : D.trades[i] ? 'trade' : 'other';
const spotOf = (i) => (D.gather[i] || []).find((s) => s[3]); // the first spot that has a place
const HOOK = { 0: 'Normal hookset', 1: 'Powerful hookset', 2: 'Precision hookset' }; // tracker/data/SOURCES.md, "fish": the meaning Teamcraft's own code gives its codes
const TUG = { 0: 'medium tug', 1: 'big tug', 2: 'light tug' };

// the example clock: Eorzea 02:10, one Eorzean minute = 2.9166 real seconds (1 real minute = 20.57 Eorzean minutes)
const ET_NOW = 2 * 60 + 10, ET_PER_MIN = 24 * 60 / 70;
const etClock = (m) => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
function windowOf(spot) { // { open, mins (real minutes to change), text }
  const hrs = spot[7], dur = spot[8]; if (!hrs || !dur) return null;
  let best = null;
  for (const h of hrs) for (const day of [-1, 0, 1]) {
    const s = h * 60 + day * 1440, e = s + dur;
    if (ET_NOW >= s && ET_NOW < e) return { open: true, mins: Math.max(1, Math.round((e - ET_NOW) / ET_PER_MIN)), clock: etClock(e) };
    if (s > ET_NOW && (!best || s < best.s)) best = { s };
  }
  return { open: false, mins: Math.max(1, Math.round((best.s - ET_NOW) / ET_PER_MIN)), clock: etClock(best.s) };
}

// ------------------------------------------------------------------------------------------------- the example list and its plan
const BIG = [[36122, 1], [5060, 6], [12525, 6], [44035, 30]]; // Paladin's Mighty Levin Arms, Darksteel Ingot, Titanium Ingot, Sungilt Aethersand
const pool = Object.keys(rec).map(Number).filter((i) => i < 36000 && D.items[i] && rec[i][0][1][3] >= 50 && rec[i][0][1][3] <= 70 && !rec[i][0][1][4] && !/Cosmic/.test(nm(i)) && !BIG.some((b) => b[0] === i) && ![5061, 12524].includes(i));
const step = Math.floor(pool.length / 42);
const WANTED = BIG.concat(pool.filter((_, k) => k % step === 0).slice(0, 42).map((i) => [i, 2])); // 45 wanted items: Wanted shows 40 then "Show all 45"
const need = {}, crafts = {}, feeds = {}, madeOf = {}, depth = {};
function go(i, n, from, d) {
  need[i] = (need[i] || 0) + n; depth[i] = Math.max(depth[i] || 0, d);
  if (from) { (feeds[i] ||= {})[from.item] = (feeds[i][from.item] || 0) + from.n; }
  if (wayOf(i) === 'craft') {
    const r = rec[i][0][1], k = Math.ceil(n / r[1]); crafts[i] = (crafts[i] || 0) + k;
    madeOf[i] = r[5].map(([a, b]) => [a, b]);
    for (const [a, b] of r[5]) go(a, b * k, { item: i, n: b * k }, d + 1);
  }
}
WANTED.forEach(([i, n]) => go(i, n, { item: 'W' + i, n }, 0));
const REDUCE = [43714, 43731]; // reduction sources of Sungilt Aethersand: how many to gather is not known (amount per reduction varies)
REDUCE.forEach((f) => { need[f] = 0; depth[f] = 1; (feeds[f] ||= {})[44035] = 0; });
const ids = Object.keys(need).map(Number);

// what the player has typed: examples. A few are fixed for the story, the rest follow a fixed pattern
const HAVE_FIX = { 5121: 12, 12539: 8, 12524: 2, 8: 36, 43714: 0, 43731: 0 };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const have = {};
for (const i of ids.filter((x) => !REDUCE.includes(x))) { const r = rnd(); have[i] = HAVE_FIX[i] != null ? HAVE_FIX[i] : r < 0.14 ? need[i] : r < 0.32 ? Math.floor(need[i] / 2) : 0; }
REDUCE.forEach((f) => { have[f] = 0; });
const done = (i) => REDUCE.includes(i) ? false : have[i] >= need[i];
const priceEx = (i) => 40 + (i * 37 % 1700); // an example market price per unit, labelled as one everywhere it is shown
const ageEx = ['9 min', '14 min', '22 min', '40 min', '1 h'];

// ------------------------------------------------------------------------------------------------- pieces
const ICONS = {
  menu: '<path d="M9 6 3 12l6 6"/><rect x="12" y="5" width="4" height="4"/><rect x="17" y="5" width="4" height="4"/><rect x="12" y="11" width="4" height="4"/><rect x="17" y="11" width="4" height="4"/>',
  lists: '<path d="M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10"/>',
  get: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  craft: '<path d="m14 5 5 5-9 9-5-5z"/><path d="m12 7 5 5M4 20l3-3"/>',
  wanted: '<path d="M5 5h14v14H5z"/><path d="m8 12 3 3 5-6"/>',
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  bell: '<path d="M6 17h12l-1.5-2V10a4.5 4.5 0 0 0-9 0v5z"/><path d="M10 20h4"/>',
};
const icon = (k, cls = 'bm-ic') => '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>';
const sb = (cls, b, i, w) => '<span class="ol-sb ' + cls + '"><b' + (w ? ' class="ol-w"' : '') + '>' + b + '</b>' + (i ? '<i>' + i + '</i>' : '') + '</span>';
const chap = (num, h, sub, sum, closed, instr) => '<div class="ol-chap' + (closed ? ' ol-closed' : '') + (instr ? ' lm-instr' : '') + '"><span class="ol-num">' + (closed ? '<svg class="ol-chev" viewBox="0 0 24 24" aria-hidden="true">' + ICONS.chev + '</svg> ' : '') + num + '</span><div><h2>' + h + '</h2><p class="ol-sub">' + sub + '</p></div><div class="ol-sum">' + sum + '</div></div>';
const huge = (n, label) => '<div class="bm-huge"><b>' + n + '</b><small>' + label + '</small></div>';
const slab = (kick, h1, sub, n, label, blocks) => '<div class="ol-slab"><div class="ol-sl-id"><span class="ol-kick">' + kick + '</span><h1>' + h1 + '</h1><span class="ol-sl-sub">' + sub + '</span></div>' + huge(n, label) + '<div class="ol-sl-ans ol-blocks">' + blocks + '</div></div>';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const MOCK_LBL = 'Mock-up · example figures';

function header(withAdd) {
  const nav = [['Home'], ['Tracker'], ['Atelier'], ['Submersibles'], ['Lists', 1], ['Bourse'], ['Settings']].map(([n, on]) => '<a href="#"' + (on ? ' aria-current="page"' : '') + '>' + n + '</a>').join('');
  const add = withAdd ? '<div class="lm-add"><div class="ol-fld"><label class="ol-lbl" for="lm-add-q">Add an item</label><input id="lm-add-q" type="text" placeholder="Name of an item" autocomplete="off"></div>' +
    '<div class="ol-fld lm-amt"><label class="ol-lbl" for="lm-add-n">Amount to add</label><input id="lm-add-n" class="ol-fig" type="text" inputmode="numeric" value="1"></div><button class="ol-btn-2" type="button">Add</button></div>' : '';
  return '<header class="ol-hdr" data-ol-hdr><div class="ol-hdr-in"><a class="ol-menu" href="#"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.menu + '</svg><span>Main menu</span></a>' +
    '<a class="ol-mark" href="lists.html" aria-label="Eveniunt Lists"><span class="ol-mk-top">Eveniunt</span><span class="ol-mk-word">Lists</span><span class="ol-mk-gauge" aria-hidden="true"><i></i><i></i><i></i></span></a>' +
    '<div class="ol-tools">' + add + '<span class="ol-lbl bm-mock">' + MOCK_LBL + '</span></div><nav class="ol-nav" aria-label="Command Center">' + nav + '</nav></div></header>';
}
function rail(here, c) {
  const L = [['lists', 'Your lists', 'lists'], ['get', 'To get', 'get'], ['craft', 'To craft', 'craft'], ['wanted', 'Wanted', 'wanted']];
  return '<nav class="bm-rail lm-rail" aria-label="Lists views">' + L.map(([k, n, ic]) => '<a href="' + (k === 'lists' ? 'lists' : k) + '.html"' + (k === here ? ' aria-current="page"' : '') + '>' + icon(ic) + '<span>' + n + '</span>' + (c && c[k] != null ? '<small>' + c[k] + '</small>' : '') + '</a>').join('') + '</nav>';
}
const FOOT = '<p class="bm-foot"><b>Mock-up.</b> Item names, recipes, merchants, spots, aetherytes, sources and fish facts come from the game data (7.57h1). What you have, market prices, clock times, countdowns and ages are examples. Prices on the real screens come from Universalis, a community site that collects what players\' game clients report. You type what you have. This app never reads the game.</p>';
function page(file, title, body, opts = {}) {
  const html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + ' · Lists mock-up</title>\n' +
    '<link rel="stylesheet" href="' + SITE + 'fonts.css">\n<link rel="stylesheet" href="' + SITE + 'shared.css">\n<link rel="stylesheet" href="' + SITE + 'one-look.css">\n<link rel="stylesheet" href="../../bourse/mock/bourse-mock.css">\n<link rel="stylesheet" href="lists-mock.css">\n' +
    '<script>try { var t = (JSON.parse(localStorage.getItem(\'eveniunt-tracker-ui\') || \'{}\') || {}).theme; if (t === \'light\' || t === \'dark\') document.documentElement.setAttribute(\'data-theme\', t); } catch (e) { /* none */ }</script>\n' +
    '</head>\n<body class="bm bm-book lm ol-page' + (opts.cls ? ' ' + opts.cls : '') + '">\n<script src="' + SITE + 'look.js"></script>\n' + header(!opts.noAdd) + '\n' + body + '\n' + FOOT + (opts.after || '') + '\n</body>\n</html>\n';
  fs.writeFileSync(path.join(OUT, file), html);
}

// ------------------------------------------------------------------------------------------------- the row
// o: { role, word, solid, muted, name, tag, facts, have, need, open: drawer html, id }
const chev = '<button class="ol-btn-2 bm-more lm-open-btn" type="button" aria-label="Open this row" aria-expanded="false">' + icon('chev') + '</button>';
const chevUp = '<button class="ol-btn-2 bm-more lm-open-btn lm-is-open" type="button" aria-label="Close this row" aria-expanded="true">' + icon('chev') + '</button>';
function row(o) {
  const haveBox = '<label class="lm-have"><span class="lm-lab">Have</span><input class="ol-fig" type="text" inputmode="numeric" value="' + o.have + '" aria-label="What you have of ' + esc(o.name) + '"></label>';
  const ans = o.ans != null ? '<span class="bm-ans lm-fig">' + o.ans + '</span>' : '<span class="bm-ans lm-fig">' + haveBox + '<span class="lm-of">of ' + fig(o.need) + '</span></span>';
  return '<div class="bm-lane lm-row ' + o.role + (o.solid ? ' bm-solid' : '') + (o.muted ? ' bm-muted' : '') + (o.open ? ' lm-opened' : '') + '" id="' + (o.id || '') + '">' + sb(o.role, o.word, '', 1) +
    '<div class="bm-who"><span class="bm-nm">' + esc(o.name) + (o.tag ? '<em>' + o.tag + '</em>' : '') + (o.nameAfter || '') + '</span><span class="bm-facts">' + o.facts + '</span>' + (o.noOpen ? '' : '<button class="lm-open-row" type="button" aria-label="' + (o.open ? 'Close' : 'Open') + ' ' + esc(o.name) + '" aria-expanded="' + (o.open ? 'true' : 'false') + '">' + icon('chev', 'lm-chev-m') + '</button>') + '</div>' +
    '<div class="bm-mid"></div>' + ans + '<div class="bm-acts">' + (o.open ? chevUp : chev) + '</div>' + (o.open ? '<div class="lm-drawer">' + o.open + '</div>' : '') + '</div>';
}
const showAll = (n) => '<div class="lm-showall"><button class="ol-btn-2" type="button">Show all ' + n + '</button><span class="bm-hint">40 of ' + n + ' shown. Closing a section is remembered for this list on this device.</span></div>';
const ledger = (rows, total) => '<div class="bm-lanes">' + rows.slice(0, 40).join('') + '</div>' + (total > 40 ? showAll(total) : '');

// ------------------------------------------------------------------------------------------------- To get rows
const forLink = (i) => {
  const f = feeds[i] || {}, ks = Object.keys(f).filter((k) => !String(k).startsWith('W'));
  if (ks.length === 1) return '<a class="lm-for" href="#">for ' + esc(nm(ks[0])) + '</a>';
  if (ks.length > 1) return '<a class="lm-for" href="#">for ' + ks.length + ' crafts</a>';
  const w = Object.keys(f).filter((k) => String(k).startsWith('W'));
  return w.length ? '<a class="lm-for" href="#">for the wanted item</a>' : '';
};
const spotLine = (i, short) => { // "Miner 55 · Coerthas Central Highlands 27.6, 19.9"
  const s = spotOf(i); if (!s) return '';
  return '<span class="lm-x">' + GJOBS[s[0]] + ' ' + s[2] + ' · </span>' + s[3] + ' ' + s[4] + ', ' + s[5];
};
function getRow(i, opts = {}) {
  const w = wayOf(i), n = need[i], dn = done(i), f = [];
  let role, word, solid = false, win = null;
  const s = spotOf(i);
  if (reduces(i) && !s) f.push('Reduction of fish and items you gather · amount per reduction varies');
  if (w === 'gather' || w === 'crystal') { if (s) f.push(spotLine(i)); win = s && windowOf(s); if (win) f.push(win.open ? 'open now, closes in ' + win.mins + ' min' : 'opens in ' + win.mins + ' min'); }
  if (w === 'merchant') { const [npc, p] = D.sellers[i][0]; const N = D.npcs[npc]; f.push('<span class="lm-x">' + esc(N[0]) + ', </span>' + esc(N[1]) + ' · ' + gil(p) + ' gil<span class="lm-x"> each</span>'); }
  if (w === 'trade') { const t = D.trades[i][0], cur = t[1].map(([c, a]) => a + ' ' + nm(c)).join(' + '); f.push(cur + ' each'); }
  if (w === 'other') f.push('No way to get this is known');
  const link = forLink(i); if (link) f.push(link);
  if (dn) { role = 'ol-r-slab'; word = 'Done'; }
  else if (w === 'other') { role = 'ol-r-locked ol-hatch'; word = 'None'; }
  else if (win && !win.open) { role = 'ol-r-out'; word = 'Later'; }
  else if (win && win.open) { role = 'ol-r-back'; word = 'Open'; solid = true; }
  else if (w === 'merchant' || w === 'trade') { role = 'ol-r-back'; word = w === 'trade' ? 'Trade' : 'Buy'; }
  else { role = 'ol-r-back'; word = 'Now'; }
  const upd = '';
  const red = REDUCE.includes(i);
  return row({ role, word, solid, muted: dn, name: nm(i), nameAfter: opts.updated ? '<b class="lm-upd">updated</b>' : '', have: have[i], need: n, ans: red ? '<span class="bm-ans-in"><label class="lm-have"><span class="lm-lab">Have</span><input class="ol-fig" type="text" inputmode="numeric" value="0" aria-label="What you have of ' + esc(nm(i)) + '"></label><span class="lm-of">not counted</span></span>' : null, facts: figs(f.join(' · ')).replace(/<span class="ol-fig">([^<]*)<\/span>([^<]*)<a/g, '<span class="ol-fig">$1</span>$2<a') + upd, id: 'r' + i, open: opts.open });
}
const getRows = {}; for (const i of ids) { const w = wayOf(i); (getRows[w] ||= []).push(i); }
const orderGet = (a) => a.slice().sort((x, y) => (done(x) - done(y)) || nm(x).localeCompare(nm(y)));
const zoneKey = (i) => { const s = spotOf(i); return s ? s[3] + String(s[4]).padStart(5, '0') : 'zzz'; };
const sections = [
  ['merchant', 'Buy from a merchant', 'Gil, the cheapest seller first; the merchant and where is on the row.', orderGet(getRows.merchant || [])],
  ['crystal', 'Crystals', 'Shards, crystals and clusters from any open node of the right kind.', orderGet(getRows.crystal || [])],
  ['gather', 'Gather', 'Grouped by zone, so one trip does several.', (getRows.gather || []).slice().sort((x, y) => done(x) - done(y) || zoneKey(x).localeCompare(zoneKey(y)))],
  ['trade', 'Trade for a currency', 'Paid in another item, not gil.', orderGet(getRows.trade || [])],
  ['other', 'No way known', 'The data has no way to get these; type what you have.', orderGet(getRows.other || [])],
];
const left = ids.filter((i) => !done(i) && wayOf(i) !== 'craft');
const cntGet = { open: 0, later: 0, done: 0 };
for (const i of ids) { if (wayOf(i) === 'craft') continue; const s = spotOf(i), win = s && windowOf(s); if (done(i)) cntGet.done++; else if (win && !win.open) cntGet.later++; else cntGet.open++; }
const craftIds = ids.filter((i) => wayOf(i) === 'craft');
const wantedLeft = WANTED.filter(([i, n]) => have[i] < n).length;
const NAVC = { lists: 3, get: left.length, craft: craftIds.filter((i) => !done(i)).length, wanted: WANTED.length };
const LIST_NAME = 'Smithing, levels 50 to 70';

// the timed line: open now (by closing), then next (by opening)
const timed = ids.map((i) => { const s = spotOf(i); const win = s && windowOf(s); return win && !done(i) && wayOf(i) !== 'craft' ? { i, win, s } : null; }).filter(Boolean)
  .filter((t, k, a) => a.findIndex((x) => x.i === t.i) === k).sort((a, b) => (b.win.open - a.win.open) || a.win.mins - b.win.mins);
const timedLine = () => '<p class="lm-timed"><span class="lm-timed-lab">Timed now and next</span><span class="lm-timed-txt">' + timed.slice(0, 3).map((t, k) =>
  '<span class="lm-t' + (k ? ' lm-t-more' : '') + '"><a href="#r' + t.i + '">' + esc(nm(t.i)) + '</a> ' + (t.win.open ? 'open, closes in ' + fig(t.win.mins) + ' min' : 'opens in ' + fig(t.win.mins) + ' min') + '</span>').join('<span class="lm-t-more"> · </span>') + '<span class="lm-t-n"> · ' + fig('+' + (Math.min(3, timed.length) - 1)) + '</span></span><span class="lm-timed-clk">Eorzea ' + fig(etClock(ET_NOW)) + ' (example clock)</span></p>';

function bandGet() {
  return slab('Still to get:', LIST_NAME, 'Smithing and gathering for 45 wanted items · example character', left.length, 'rows left to get',
    sb('ol-r-back', cntGet.open, 'Open now') + sb('ol-r-out', cntGet.later, 'Later') + sb('ol-r-slab ol-outline', cntGet.done, 'Done') + sb('ol-r-locked ol-hatch', (getRows.other || []).length, 'No way'));
}
function getBody(opened, extra = {}) { // opened: { id: drawer html }; extra.closed: the keys of chapters the player closed (remembered per list)
  let out = '<div class="bm-layout">' + rail('get', NAVC) + '<main class="bm-main">' + bandGet() + (extra.noTimed ? '' : timedLine());
  sections.forEach(([k, h, sub, list0], k2) => {
    let list = list0.slice();
    if (!list.length) return;
    const n = list.length, nOpen = list.filter((i) => !done(i)).length;
    const pins = (extra.pin || []).filter((x) => list.includes(x));
    if (pins.length) list = pins.concat(list.filter((x) => !pins.includes(x)));
    const first = k2 === 0 ? 'Type what you have on a row; everything that needs it follows.' : sub;
    const closed = extra.closed && extra.closed.includes(k);
    out += '<section class="ol-chap-wrap" data-sec="' + k + '">' + chap(ROMAN[k2], h, first, sb(nOpen ? 'ol-r-back ol-sm' : 'ol-r-slab ol-sm', nOpen, 'Left') + '', closed, k2 === 0) + (closed ? '' :
      ledger(list.map((i) => getRow(i, { open: opened && opened[i], updated: extra.updated && extra.updated.includes(i) })), n)) + '</section>';
  });
  return out + '</main></div>';
}

// ------------------------------------------------------------------------------------------------- the opened row
const dl = (rows) => '<dl class="lm-dl">' + rows.filter(Boolean).map(([t, d]) => '<div><dt>' + t + '</dt><dd>' + d + '</dd></div>').join('') + '</dl>';
const linkRow = (i, n, st) => '<a href="#r' + i + '">' + esc(nm(i)) + '</a> ' + figs('need ' + n + ', have ' + (have[i] != null ? have[i] : 0)) + ' <span class="lm-st">' + st + '</span>';
function usedIn(i) {
  const f = feeds[i] || {};
  return Object.keys(f).map((k) => String(k).startsWith('W') ? '<a href="wanted.html">' + esc(nm(k.slice(1))) + '</a> (wanted) ' + figs('needs ' + f[k]) : '<a href="craft.html#r' + k + '">' + esc(nm(k)) + '</a> (craft) ' + figs('needs ' + f[k]) + '<span class="lm-x">' + figs(', makes ' + (crafts[k] || 0) + ' craft' + (crafts[k] === 1 ? '' : 's')) + '</span>').join(', ') || 'Nothing else on this list';
}
function madeFrom(i) {
  if (madeOf[i]) return madeOf[i].map(([a, b]) => '<a href="#r' + a + '">' + esc(nm(a)) + '</a> ' + figs('×' + b)).join(', ');
  const r = rec[i]; if (r) { return r[0][1][5].map(([a, b]) => '<a href="#r' + a + '">' + esc(nm(a)) + '</a> ' + figs('×' + b)).join(', ') + ' <span class="lm-st lm-x">if you craft it instead</span>'; }
  if (D.trades[i]) return D.trades[i][0][1].map(([c, a]) => '<a href="#">' + esc(nm(c)) + '</a> ' + figs('×' + a)).join(', ') + ' <span class="lm-st">each</span>';
  return 'No recipe';
}
const srcWords = (i) => { // every source the data has, in words with their kind; at most three names of a kind are written, the rest counted ("and N more")
  const s = D.sources[i] || {}, rows = [], names = (a) => a.slice(0, 3).map((x) => esc(typeof x === 'number' ? nm(x) : x)).join(', ');
  const more = (k) => { const n = ((s[k] || []).length > 3 ? s[k].length - 3 : 0) + ((s.more && s.more[k]) || 0); return n ? ' and ' + n + ' more' : ''; };
  if (s.reduce) rows.push(['Reduction', 'Aetherial reduction of ' + names(s.reduce) + more('reduce') + '; amount per reduction varies']);
  if (s.drop) rows.push(['Drop', s.drop.slice(0, 3).map(([m, z]) => esc(m) + (z ? ' (' + esc(z) + ')' : '')).join(', ') + more('drop')]);
  if (s.venture) rows.push(['Venture', esc(s.venture.join(', ')) + more('venture')]);
  if (s.desynth && (s.desynth.length || (s.more && s.more.desynth))) rows.push(['Desynth', (s.desynth.length ? 'desynthesising ' + names(s.desynth) : 'desynthesising') + more('desynth')]);
  if (s.duty) rows.push(['Duty', names(s.duty) + more('duty')]);
  if (s.fate) rows.push(['FATE', s.fate.map((f) => esc(f[0]) + (f[1] ? ' (' + esc(f[1]) + ')' : '')).join(', ')]);
  if (s.voyage) rows.push(['Voyage', '<span class="lm-x">submarine or airship </span>voyages; amount varies']);
  return rows;
};
const price = (i, tight) => dl([['Market price', figs(gil(priceEx(i)) + ' gil each, ' + ageEx[i % ageEx.length] + ' ago') + ' <span class="lm-ex">example</span>' + (tight ? '' : ' <span class="lm-st">Universalis, not game data</span>')]]);
// "Show position": a small drawn grid of the zone with the spot and the nearest aetheryte. The grid is 1 to 42 (the game's map scale); the aetheryte's position is
// NOT in the game data file yet, so its mark here is drawn at an example position (work item P4 or P11 must add coordinates).
function grid(x, y, zone, aeName, ax, ay) {
  const S = 132, u = (v) => 8 + (v / 42) * (S - 16);
  let g = '<svg class="lm-grid" viewBox="0 0 ' + S + ' ' + S + '" role="img" aria-label="' + esc(zone) + ': the spot at ' + x + ', ' + y + ' and the aetheryte ' + esc(aeName) + '">';
  g += '<rect class="gb" x="8" y="8" width="' + (S - 16) + '" height="' + (S - 16) + '"/>';
  for (const t of [10, 20, 30, 40]) g += '<line class="gl" x1="' + u(t) + '" x2="' + u(t) + '" y1="8" y2="' + (S - 8) + '"/><line class="gl" y1="' + u(t) + '" y2="' + u(t) + '" x1="8" x2="' + (S - 8) + '"/>';
  g += '<line class="gd" x1="' + u(ax) + '" y1="' + u(ay) + '" x2="' + u(x) + '" y2="' + u(y) + '"/>';
  g += '<circle class="ga" cx="' + u(ax) + '" cy="' + u(ay) + '" r="6"/><circle class="ga2" cx="' + u(ax) + '" cy="' + u(ay) + '" r="2.5"/>';
  g += '<rect class="gs" x="' + (u(x) - 6) + '" y="' + (u(y) - 6) + '" width="12" height="12" transform="rotate(45 ' + u(x) + ' ' + u(y) + ')"/>';
  return g + '</svg>';
}
const posBlock = (x, y, zone, aeName, ax, ay, act) => '<div class="lm-pos">' + grid(x, y, zone, aeName, ax, ay) + '<div class="lm-pos-txt"><div><b class="lm-pos-k">Spot</b> ' + figs(x + ', ' + y) + ' in ' + esc(zone) + '<br><b class="lm-pos-k lm-pos-a">Aetheryte</b> ' + esc(aeName) + ' <span class="lm-ex">position drawn as an example</span></div>' + (act || '') + '</div></div>';
const actions = (primary, pos) => '<div class="lm-acts"><button class="ol-btn-p" type="button">' + primary + '</button><button class="ol-btn-2" type="button">' + (pos || 'Show position') + '</button></div>';

// ------------------------------------------------------------------------------------------------- the pages
const EXAMPLE_STATUS = (what, followed) => '<div class="bm-status" role="status">' + what + ' ' + figs(followed.length + ' rows followed: ') + followed.join(', ') + '. <a href="#">Undo</a></div>';

// ---- Your lists
const LISTS = [
  { n: LIST_NAME, c: 'Main character', w: WANTED.length, left: left.length, role: 'ol-r-out', word: 'Going', sub: 'to get' },
  { n: 'Skysteel Ingot stock', c: 'Main character', w: 1, p: [[28906, 12]], role: 'ol-r-back', word: 'Ready', sub: 'to get' },
  { n: 'Carnage Sword, one', c: 'Crafting alt', w: 1, p: [[1611, 1]], role: 'ol-r-slab', word: 'Done', sub: 'to get' },
];
function smallPlan(W) { const nd = {}; const g = (i, n) => { nd[i] = (nd[i] || 0) + n; if (wayOf(i) === 'craft') { const r = rec[i][0][1], k = Math.ceil(n / r[1]); for (const [a, b] of r[5]) g(a, b * k); } }; W.forEach(([i, n]) => g(i, n)); return nd; }
LISTS[1].left = Object.keys(smallPlan(LISTS[1].p)).filter((i) => wayOf(+i) !== 'craft').length; LISTS[1].left = LISTS[1].left; LISTS[2].left = 0;
const char1 = LISTS.filter((l) => l.c === 'Main character'), char2 = LISTS.filter((l) => l.c === 'Crafting alt');
const listRow = (l) => '<div class="bm-lane lm-row ' + l.role + (l.role === 'ol-r-slab' ? ' bm-muted' : '') + '">' + sb(l.role, l.word, '', 1) + '<div class="bm-who"><span class="bm-nm">' + esc(l.n) + '</span><span class="bm-facts">' + figs(l.w + ' item' + (l.w === 1 ? '' : 's') + ' wanted · ' + (l.w > 1 ? 'last opened today' : 'last opened 3 days ago')) + '</span><button class="lm-open-row" type="button" aria-label="Open ' + esc(l.n) + '">' + icon('chev', 'lm-chev-m') + '</button></div><div class="bm-mid"></div>' +
  '<span class="bm-ans lm-fig"><span class="ol-fig">' + l.left + '</span><small>' + l.sub + '</small></span><div class="bm-acts"><button class="ol-btn-p" type="button">Open</button></div></div>';
page('lists.html', 'Your lists',
  '<div class="bm-layout lm-norail"><main class="bm-main">' +
  slab('Left on every list:', 'Your lists', 'Two characters · three lists · ' + fig(0) + ' removed', LISTS.reduce((a, l) => a + l.left, 0), 'rows left to get', sb('ol-r-back', 1, 'Ready') + sb('ol-r-out', 1, 'Going') + sb('ol-r-slab ol-outline', 1, 'Done')) +
  '<section class="ol-chap-wrap">' + chap('I', 'Main character', 'Lists open on To get, with everything open.', sb('ol-r-out ol-sm', 2, 'Lists')) + '<div class="bm-lanes">' + char1.map(listRow).join('') + '</div></section>' +
  '<section class="ol-chap-wrap">' + chap('II', 'Crafting alt', 'A list that is done stays until you remove it.', sb('ol-r-slab ol-sm ol-outline', 1, 'Done')) + '<div class="bm-lanes">' + char2.map(listRow).join('') + '</div></section>' +
  '<div class="bm-bar"><span class="bm-hint">Character names are the player\'s own; these two are examples.</span><button class="ol-seal bm-desk" type="button">New list</button></div></main></div>' +
  '<div class="bm-act"><button class="ol-seal" type="button">New list</button></div>', { noAdd: 1 });

// ---- To get
page('get.html', 'To get', getBody());

// ---- To get after an edit: the status line says what followed (typed 12 on Darksteel Ore)
page('get-edit.html', 'To get after an edit', getBody(null, { closed: ['merchant', 'crystal'], pin: [5121] }), { after: EXAMPLE_STATUS('Changed what you have of Darksteel Ore.', ['Darksteel Nugget', 'Darksteel Ingot', 'Darksteel Ingot (wanted)']) });

// ---- an opened merchant row: links both ways, every source, the price, the seller's position (closed)
{
  const cand = sections[0][3].filter((x) => rec[x] && !done(x) && Object.keys(feeds[x] || {}).length), i = cand.slice().sort((x, y) => srcWords(y).length - srcWords(x).length || cand.indexOf(x) - cand.indexOf(y))[0], npc = D.sellers[i][0][0], N = D.npcs[npc], sw = srcWords(i);
  const used = Object.keys(feeds[i] || {});
  const drawer = '<div class="lm-cols"><div>' + dl([['Used in', usedIn(i)], ['Made from', madeFrom(i)], ['Buy', '<span class="lm-x">' + esc(N[0]) + ', </span>' + esc(N[1]) + ' ' + figs(N[2] + ', ' + N[3]) + ' · ' + figs(gil(D.sellers[i][0][1])) + ' gil each' + (D.sellers[i].length > 1 ? ' · ' + figs(D.sellers[i].length - 1) + ' more<span class="lm-x"> seller' + (D.sellers[i].length > 2 ? 's' : '') + '</span>' : '')]]) + '</div><div>' +
    dl([['Price', figs(gil(priceEx(i)) + ' gil each, ' + ageEx[1] + ' ago') + ' <span class="lm-ex">example</span>'], ...sw.slice(0, 5)]) + actions('Have all') + '</div></div>';
  page('get-open.html', 'To get, an opened row', getBody({ [i]: drawer }, { pin: [i] }));
  globalThis.OPEN_MERCHANT = i;
}

// ---- an opened timed row with the countdown, the Alarm switch and the position grid: Darksteel Ore
{
  const i = 5121, s = spotOf(i), w = windowOf(s), ae = D.aetherytes[s[6]];
  const drawer = '<div class="lm-cols"><div>' + dl([['Opens', (w.open ? 'Open now, closes in about ' + figs(w.mins) + ' min (' + figs(w.clock) + ' Eorzea)' : 'Opens in ' + figs(w.mins) + ' min (' + figs(w.clock) + ' Eorzea)')],
    ['Alarm', '<label class="lm-switch"><input type="checkbox" checked> <span class="lm-sw" aria-hidden="true"></span><span>Tone and flash when it opens</span></label>'],
    ['Used in', usedIn(i)], ['Price', figs(gil(priceEx(i)) + ' gil, ' + ageEx[2] + ' ago') + ' <span class="lm-ex">example</span>'], ['Voyage', 'voyages; amount varies']]) + '</div><div>' +
    posBlock(s[4], s[5], s[3], ae, 18.6, 24.4, actions('Have all', 'Hide position')) + '</div></div>';
  page('get-timed.html', 'To get, a timed row', getBody({ [i]: drawer }, { closed: ['merchant', 'crystal'] }));
}

// ---- reduction planned as gathering (Q6 A) and a fish: Sungilt Aethersand, its Shovelnose Catfish
{
  const i = 44035, fishId = 43714, fs_ = D.fish[fishId], spot = (D.gather[fishId])[0], t = D.trades[i][0], cur = D.items[t[1][0][0]][0], seller = D.npcs[t[4]], ae = D.aetherytes[spot[6]];
  const d1 = dl([['Planned as', 'Gathering: you gather what is reduced. Amount per reduction varies, so the plan cannot count how many.'], ['Reduce', D.sources[i].reduce.slice(0, 5).map((k) => '<a href="#r' + k + '">' + esc(nm(k)) + '</a>').join(', ')],
    ['Or trade', '<a href="#">' + figs(t[1][0][1] + ' ' + esc(cur)) + ' each</a> at ' + esc(seller[0]) + ', ' + esc(seller[1])], ['Used in', usedIn(i)], ['Price', figs(gil(priceEx(i)) + ' gil each, ' + ageEx[3] + ' ago') + ' <span class="lm-ex">example</span>']]) +
    '<div class="lm-acts"><button class="ol-btn-p" type="button">Have all</button><button class="ol-btn-2" type="button">Trade instead</button></div>';
  const d2 = '<div class="lm-cols"><div>' + dl([['Fish', GJOBS[2] + ' ' + spot[2] + ', ' + esc(spot[11]) + ' in ' + esc(spot[3])], ['Hookset', (HOOK[fs_.hook[0][0]] || 'Hookset') + ', ' + (TUG[fs_.hook[0][1]] || 'tug')],
    ['Bait', esc(D.baitNames[fs_.bait[0]] || 'bait')], ['Used in', '<a href="#r' + i + '">Sungilt Aethersand</a> by reduction'], ['Price', figs(gil(priceEx(fishId)) + ' gil each, ' + ageEx[0] + ' ago') + ' <span class="lm-ex">example</span>']]) + '</div><div>' +
    posBlock(spot[4], spot[5], spot[3], ae, 31.2, 36.0, actions('Have all', 'Hide position')) + '</div></div>';
  const common = { closed: ['merchant', 'crystal'], pin: [i, 43714, 43731] };
  page('get-reduction.html', 'To get, reduction', getBody({ [i]: d1 }, common));
  page('get-fish.html', 'To get, a fish', getBody({ [fishId]: d2 }, common));
}

// ---- To craft
const craftRow = (i, o = {}) => {
  const r = rec[i][0][1], k = crafts[i], mats = madeOf[i], ready = mats.filter(([a, b]) => have[a] >= b * k).length, multi = rec[i].length > 1;
  const role = done(i) ? 'ol-r-slab' : ready === mats.length ? 'ol-r-back' : 'ol-r-idle', word = done(i) ? 'Done' : ready === mats.length ? 'Make' : 'Wait';
  const f = figs(JOBS[r[2]] + ' ' + r[3] + ' · ' + (r[1] > 1 ? 'makes ' + r[1] + ' · ' : '')) + '<a class="lm-for" href="#">' + figs(ready + ' of ' + mats.length + ' materials ready') + '</a>' + (multi ? ' · <a class="lm-rc" href="#r' + i + '-pick">' + rec[i].length + ' recipes</a>' : '');
  return row({ nameAfter: o.updated ? '<b class="lm-upd">updated</b>' : '', role, word, solid: role === 'ol-r-back', muted: done(i), name: nm(i), have: have[i], need: need[i], facts: f, id: 'r' + i, open: o.open });
};
const pickerFor = (i, chosen, pre) => {
  const rs = rec[i], key = (r) => JSON.stringify(r[1][5].map(([a, b]) => [a, b]).sort());
  return '<div class="lm-pick" id="' + (pre || 'r') + i + '-pick" role="radiogroup" aria-label="Recipe for ' + esc(nm(i)) + '"><h3 class="lm-h3">' + rs.length + ' recipes. You choose; until you do, the lowest level is used.</h3>' +
    rs.map(([rid, r], k) => { const same = rs.filter((x, k2) => k2 !== k && key(rs[k2]) === key(rs[k])).map(([, r2]) => JOBS[r2[2]] + ' level ' + r2[3]); const on = k === chosen;
      return '<label class="lm-rc-opt' + (on ? ' lm-on' : '') + '"><input type="radio" name="rc' + i + '"' + (on ? ' checked' : '') + '><span class="lm-rc-who"><b>' + JOBS[r[2]] + '</b> ' + figs('level ' + r[3]) + (k === 0 ? ' <span class="lm-st">default</span>' : '') + '</span><span class="lm-rc-ing">' + r[5].map(([a, b]) => esc(nm(a)) + ' ' + figs('×' + b)).join(', ') + '</span>' +
        (same.length ? '<span class="lm-rc-same">Same ingredients as ' + same.join(', ') + '</span>' : '') + '</label>'; }).join('') + '<p class="bm-hint lm-pick-hint">The choice is kept for this item on every list, and the whole list updates at once.</p></div>';
};
const craftOrder = craftIds.slice().sort((a, b) => depth[b] - depth[a] || nm(a).localeCompare(nm(b)));
const byJob = {}; craftOrder.forEach((i) => (byJob[rec[i][0][1][2]] ||= []).push(i));
const jobList = Object.keys(byJob).map(Number).sort((a, b) => Math.max(...byJob[b].map((i) => depth[i])) - Math.max(...byJob[a].map((i) => depth[i])) || byJob[b].length - byJob[a].length || a - b);
const readyN = craftIds.filter((i) => !done(i) && madeOf[i].every(([a, b]) => have[a] >= b * crafts[i])).length, doneN = craftIds.filter(done).length;
function craftBody(opened, upd, pinFirst) {
  let out = '<div class="bm-layout">' + rail('craft', NAVC) + '<main class="bm-main">' +
    slab('Still to craft:', LIST_NAME, 'In crafting order: materials first · example character', craftIds.length - doneN, 'crafts left', sb('ol-r-back', readyN, 'Can make now') + sb('ol-r-idle', craftIds.length - doneN - readyN, 'Waiting') + sb('ol-r-slab ol-outline', doneN, 'Done'));
  const target = pinFirst && jobList.find((j) => byJob[j].includes(pinFirst));
  jobList.forEach((j, k) => {
    const list = byJob[j].slice().sort((a, b) => (b === pinFirst) - (a === pinFirst)), lf = list.filter((i) => !done(i)).length;
    const closed = target != null && jobList.indexOf(j) < jobList.indexOf(target);
    out += '<section class="ol-chap-wrap">' + chap(ROMAN[k], JOBS[j], k === 0 ? 'In order: each craft comes after the crafts that make its materials.' : (list.length + ' crafts for the ' + JOBS[j].toLowerCase() + ', after what they need.'), sb(lf ? 'ol-r-idle ol-sm' : 'ol-r-slab ol-sm', lf, 'Left'), closed, k === 0) + (closed ? '' : ledger(list.map((i) => craftRow(i, { open: opened && opened[i], updated: upd && upd.includes(i) })), list.length)) + '</section>';
  });
  return out + '</main></div>';
}
page('craft.html', 'To craft', craftBody(null, null, null));
{ // the picker: Darksteel Nugget, which really has two recipes (Blacksmith and Armorer, the crystal differs); status after typing Darksteel Ore
  const i = 5061;
  page('craft-pick.html', 'To craft, the recipe picker', craftBody({ [i]: pickerFor(i, 0) }, [5061, 5060], i), { after: EXAMPLE_STATUS('Changed what you have of Darksteel Ore.', ['Darksteel Nugget', 'Darksteel Ingot', 'Darksteel Ingot (wanted)']) });
}

// ---- Wanted: Paladin's Mighty Levin Arms has two recipes with the same ingredients
{
  const i = 36122;
  const wrow = (id, n, o = {}) => {
    const r = rec[id] ? rec[id][0][1] : null, has = have[id] != null ? have[id] : 0, ready = has >= n, multi = rec[id] && rec[id].length > 1;
    const role = ready ? 'ol-r-slab' : 'ol-r-out', word = ready ? 'Ready' : 'To do';
    return row({ role, word, muted: ready, name: nm(id), have: has, need: n, id: 'w' + id, open: o.open,
      facts: (r ? figs(JOBS[r[2]] + ' ' + r[3]) + (multi ? ' · ' : '') : 'Reduction or a scrip trade, not crafted') + (multi ? '<a class="lm-rc" href="#w' + id + '-pick">' + rec[id].length + ' recipes</a>' : '') + (ready ? ' · <a class="lm-for" href="#">Mark done</a>' : '') });
  };
  const rows = WANTED.map(([id, n]) => ({ id, n }));
  const total = rows.length, readyW = rows.filter((r) => (have[r.id] || 0) >= r.n).length;
  for (const [file, pick] of [['wanted.html', 0], ['wanted-pick.html', 1]]) {
  const html = rows.map((r) => wrow(r.id, r.n, { open: pick && r.id === i ? pickerFor(i, 0, 'w') : null }));
  page(file, pick ? 'Wanted, the recipe picker' : 'Wanted',
    '<div class="bm-layout">' + rail('wanted', { ...NAVC, wanted: total }) + '<main class="bm-main">' +
    slab('Wanted on this list:', LIST_NAME, 'What this list is for · example character', total, 'items wanted', sb('ol-r-slab ol-outline', readyW, 'Ready') + sb('ol-r-out', total - readyW, 'To do') + sb('ol-r-slab ol-outline', 0, 'Done')) +
    '<section class="ol-chap-wrap">' + chap('I', 'Wanted', 'What this list is for. Add items above; mark one done when you hold it.', sb('ol-r-out ol-sm', total - readyW, 'To do'), false, true) + ledger(html, total) + '</section></main></div>');
  }
}
console.log('pages written to ' + OUT);
console.log(JSON.stringify({ wanted: WANTED.length, plan: ids.length, left: left.length, merchant: (getRows.merchant || []).length, crystal: (getRows.crystal || []).length, gather: (getRows.gather || []).length, trade: (getRows.trade || []).length, other: (getRows.other || []).length, crafts: craftIds.length, timed: timed.slice(0, 4).map((t) => nm(t.i) + ' ' + JSON.stringify(t.win)), jobs: jobList.map((j) => JOBS[j] + ' ' + byJob[j].length) }));
