// Pictures and measures of the Tracker mock-ups (work item T1): node docs/tracker-move/tools/shoot.mjs   (ONLY=section,overview shoots some pages)
// Serves the repository on 127.0.0.1:8443 and writes docs/tracker-move/pictures/<page>-<width>-<theme>-<mode>.png and measures.json.
// C6, C7, T7, K9, C8 and P3a come from the look-B meter of checks C197 to C202, read out of tracker/command-center/check.js at run time (check.js is not changed).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright'));
const OUT = path.join(ROOT, 'docs', 'tracker-move', 'pictures');
const D = [1440, 1000, 'default', 'light'], P = [360, 800, 'azure-dragoon', 'dark'], M = [1024, 800, 'default', 'light'];
const SHOTS = {
  overview: [D, P, M], section: [D, P, M], 'section-open': [D, P], 'section-8': [D, P],
  'section-8-mid': [[720, 900, 'default', 'light'], M], 'section-8-phone': [P, [390, 844, 'azure-dragoon', 'dark']],
  levels: [D, P], search: [D, P], options: [D, P], 'phone-index': [D, P, M],
  empty: [D, P], setup: [D, P], settings: [D, P], 'settings-file': [D, P], conflict: [D, P],
};
const TR_MAP = { ledger: '.tr-ledger', row: '.tr-row', fig: '.tr-fig', lead: '.tr-lead', huge: '.tr-huge > b' };

const src = fs.readFileSync(path.join(ROOT, 'tracker', 'command-center', 'check.js'), 'utf8');
const a = src.indexOf('const lookbMeter = '), b = src.indexOf('\n    let lookbRun = null;');
if (a < 0 || b < 0) throw new Error('lookbMeter not found in check.js');
const meter = new Function('return ' + src.slice(a + 'const lookbMeter = '.length, b).trim().replace(/;$/, ''))();

function measure() {
  const W = innerWidth, de = document.documentElement, R = (el) => el.getBoundingClientRect();
  const vis = (el) => { const r = R(el), c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; };
  const hdr = document.querySelector('.ol-hdr'), hb = hdr ? R(hdr).bottom : 0;
  const rows = [...document.querySelectorAll('.tr-row')].filter(vis);
  const rest = rows.filter((r) => !r.classList.contains('tr-opened')), opened = rows.filter((r) => r.classList.contains('tr-opened'));
  let bottom = innerHeight;
  for (const el of document.querySelectorAll('body *')) {
    const c = getComputedStyle(el);
    if (c.position === 'fixed' && c.display !== 'none' && !el.closest('.tr-sheet') && !el.classList.contains('tr-scrim')) { const t = R(el).top; if (t > innerHeight / 2 && t < bottom) bottom = t; }
  }
  const inView = rows.filter((r) => R(r).top >= hb - 0.5 && R(r).bottom <= bottom + 0.5).length;
  const CTL = 'button, a[href], input, select, textarea, [role=button], summary, .ol-chk';
  const isCtl = (x) => vis(x) && !(x.matches('input[type=checkbox]') && x.closest('label'));
  const a2 = rest.map((r) => { const c = [...r.querySelectorAll(CTL)].filter((x) => isCtl(x) && !x.closest('.tr-more')); const t = c.filter((x) => x.closest('.tr-ticks')).length; return c.length - t + (t ? 1 : 0) + (r.matches('a[href]') ? 1 : 0); });
  const a6 = [...document.querySelectorAll(CTL)].filter(isCtl).filter((x) => { const q = R(x); return W <= 700 ? q.height < 39.5 : q.width < 35.5 || q.height < 35.5; })
    .map((x) => (x.getAttribute('aria-label') || x.textContent || x.tagName).trim().slice(0, 30) + ' ' + Math.round(R(x).width) + 'x' + Math.round(R(x).height));
  const band = document.querySelector('.ol-slab'), bar = document.querySelector('#charbar');
  let strip = null;
  if (band && bar) {
    const bb = R(band), cells = [...bar.querySelectorAll('button')];
    const pcts = [...bar.querySelectorAll('.tr-who-pct')].map((e) => e.textContent.trim());
    const cols = [...document.querySelectorAll('.tr-colhead .ol-fig')].slice(0, pcts.length).map((e) => e.textContent.trim());
    const clipped = [...bar.querySelectorAll('.tr-who-pct')].filter((e) => { const c = e.closest('button'); if (!c) return false; const x = R(e), y = R(c); return x.left < y.left - 0.5 || x.right > y.right + 0.5; }).length;
    strip = { height: Math.round(R(bar).height), cells: cells.length, cellMinHeight: cells.length ? Math.round(Math.min(...cells.map((c) => R(c).height))) : null, cellWidths: cells.map((c) => Math.round(R(c).width)),
      allInsideBand: cells.every((c) => R(c).left >= bb.left - 0.5 && R(c).right <= bb.right + 0.5), scrollsInside: bar.scrollWidth > bar.clientWidth + 1, pctClipped: clipped, pcts,
      matchesColumnHeads: cols.length === pcts.length ? cols.join() === pcts.join() : null };
  }
  const sheet = document.querySelector('.tr-sheet'), main = sheet && sheet.querySelector('.ol-btn-p');
  const empty = document.querySelector('.tr-empty'), deco = empty && empty.querySelector('.tr-deco');
  const ticks = [...document.querySelectorAll('.tr-ticks')].filter(vis)[0];
  const hg = document.querySelector('.tr-huge > b'), on = document.querySelector('#charbar [aria-pressed="true"] .tr-who-pct');
  return {
    width: W, sideways: de.scrollWidth > de.clientWidth, scrollWidth: de.scrollWidth, headerBottom: Math.round(hb),
    bandTop: band ? Math.round(R(band).top - hb) : null, bandHeight: band ? Math.round(R(band).height) : null,
    firstRowFromHeader: rows[0] ? Math.round(R(rows[0]).top - hb) : null, rowsInView: inView,
    rowMax: rest.length ? Math.round(Math.max(...rest.map((r) => R(r).height))) : null, openedHeights: opened.map((r) => Math.round(R(r).height)),
    a2Max: a2.length ? Math.max(...a2) : 0, a6Count: a6.length, a6Failures: a6.slice(0, 12), strip,
    hugeText: hg ? hg.textContent.trim() : null, pressedPct: on ? on.textContent.trim() : null,
    tickWidths: ticks ? [...ticks.querySelectorAll('.tr-tick')].filter(vis).map((t) => Math.round(R(t).width)) : [],
    sheet: sheet ? { primaries: sheet.querySelectorAll('.ol-btn-p').length, mainAction: main ? Math.round(R(main).width) + 'x' + Math.round(R(main).height) : null, sheetWidth: Math.round(R(sheet).width), hasClose: !!sheet.querySelector('.tr-close') } : null,
    e1: empty ? { headline: !!empty.querySelector('.tr-empty-h'), steps: empty.querySelectorAll('.tr-steps li').length, primaries: empty.querySelectorAll('.ol-btn-p').length, decoHidden: !!deco && deco.getAttribute('aria-hidden') === 'true', decoHasDigit: !!deco && /\d/.test(deco.textContent) } : null,
  };
}

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const PORT = 8443, BASE = 'http://127.0.0.1:' + PORT + '/';
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(PORT, '127.0.0.1');
const browser = await chromium.launch();
const measures = {};

async function shot(name, [w, h, theme, mode]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: mode });
  if (theme !== 'default') await ctx.addInitScript(() => { try { localStorage.setItem('eveniunt-tracker-ui', JSON.stringify({ theme: 'dark', look: { shared: { theme: 'azure-dragoon' } } })); } catch (e) { /* none */ } });
  const page = await ctx.newPage(), errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) outside.push(u); });
  await page.goto(BASE + 'docs/tracker-move/mockups/' + name + '.html');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const V = await page.evaluate(meter, TR_MAP);
  const m = await page.evaluate(measure);
  m.meter = Object.fromEntries(Object.entries(V).map(([k, v]) => [k, { violations: v.length, first: v.slice(0, 3) }]));
  m.errors = errors; m.outside = outside;
  const key = name + '-' + w + '-' + theme + '-' + mode;
  measures[key] = m;
  await page.screenshot({ path: path.join(OUT, key + '.png') });
  console.log('shot ' + key);
  await ctx.close();
}

try {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(SHOTS);
  for (const n of only) for (const s of SHOTS[n]) await shot(n, s);
} finally { await browser.close(); server.close(); }
const f = path.join(OUT, 'measures.json');
const prev = process.env.ONLY && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
const all = { ...prev, ...measures }, sorted = Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]]));
fs.writeFileSync(f, JSON.stringify(sorted, null, 1) + '\n');
const vals = Object.values(measures);
console.log('shoot: ' + vals.length + ' pictures, ' + vals.filter((m) => m.errors.length).length + ' with errors, ' + vals.filter((m) => m.outside.length).length + ' with outside requests, ' + vals.filter((m) => m.sideways).length + ' with sideways scroll');
