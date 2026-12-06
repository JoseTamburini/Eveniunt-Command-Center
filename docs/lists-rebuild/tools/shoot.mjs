// Pictures and measures of the Lists mock-ups: node docs/lists-rebuild/tools/shoot.mjs   (then node docs/lists-rebuild/tools/notes.mjs for notes.md)
// Serves the repository on 127.0.0.1, sets the stored appearance choice the way the app stores it, and writes into docs/lists-rebuild/pictures/:
// <page>-<1440|360|390>-<theme>-<mode>.png (deviceScaleFactor 1, viewport only) and measures.json. 1440 x 1000 is Crystarium Dawnglass light; 360 x 800 and
// 390 x 844 are Azure Dragoon dark. Each picture is measured by the look-B meter of check C197 to C202 (its source is read from
// tracker/command-center/check.js at run time, so the figures are the check's own, and check.js is not changed) and by the Lists figures below
// (P2, P3a, P4, A2, T7 as read off the page). Needs the built site (npm run build) and Playwright's Chromium.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'node_modules', 'playwright'))); } catch (e) { ({ chromium } = require('playwright')); }
const OUT = path.join(ROOT, 'docs', 'lists-rebuild', 'pictures');
export const PAGES = ['lists', 'get', 'get-edit', 'get-open', 'get-timed', 'get-reduction', 'get-fish', 'craft', 'craft-pick', 'wanted', 'wanted-pick'];
export const SHOTS = [[1440, 1000, 'crystarium-dawnglass', 'light'], [360, 800, 'azure-dragoon', 'dark'], [390, 844, 'azure-dragoon', 'dark']];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const MAP = { ledger: '.bm-lanes', row: '.bm-lane', fig: '.bm-ans', lead: '.bm-mid', huge: '.bm-huge > b' };

// the meter of checks C197 to C202, read out of check.js
const src = fs.readFileSync(path.join(ROOT, 'tracker', 'command-center', 'check.js'), 'utf8');
const a = src.indexOf('const lookbMeter = '), b = src.indexOf('\n    let lookbRun = null;');
if (a < 0 || b < 0) throw new Error('lookbMeter not found in check.js');
const meterSrc = src.slice(a + 'const lookbMeter = '.length, b).trim().replace(/;$/, '');
const meter = new Function('return ' + meterSrc)();

fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(8438, '127.0.0.1');
const BASE = 'http://127.0.0.1:8438/';
const browser = await chromium.launch();
const measures = {};

async function shot(name, w, h, theme, mode) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: mode });
  await ctx.addInitScript((x) => { try { localStorage.setItem('eveniunt-tracker-ui', JSON.stringify({ theme: x[0], look: { shared: { theme: x[1] } } })); } catch (e) { /* none */ } }, [mode, theme]);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE + 'docs/lists-rebuild/mock/' + name + '.html');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const V = await page.evaluate(meter, MAP);
  const m = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth, hd = document.querySelector('.ol-hdr').getBoundingClientRect(), vis = (el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed';
    const all = [...document.querySelectorAll('.bm-lane')].filter(vis), rest = all.filter((r) => !r.classList.contains('lm-opened')), opened = all.filter((r) => r.classList.contains('lm-opened'));
    const H = (r) => Math.round(r.getBoundingClientRect().height);
    let bottom = innerHeight;
    document.querySelectorAll('*').forEach((el) => { const cs = getComputedStyle(el); if (cs.position !== 'fixed' || cs.display === 'none') return; const bb = el.getBoundingClientRect(); if (bb.top > innerHeight / 2 && bb.top < bottom) bottom = bb.top; });
    const inView = all.filter((r) => { const bb = r.getBoundingClientRect(); return bb.top >= hd.bottom - 0.5 && bb.bottom <= bottom + 0.5; });
    const inViewRest = inView.filter((r) => !r.classList.contains('lm-opened')).length;
    // A2: bordered controls visible per row at rest (buttons, inputs, selects; the text links in the facts are not bordered controls), and primaries
    const ctl = (r) => [...r.querySelectorAll('button, input, select')].filter((x) => !x.closest('.lm-drawer') && getComputedStyle(x).display !== 'none' && x.getBoundingClientRect().width > 0);
    const acts = rest.map((r) => ctl(r).length), prim = rest.map((r) => ctl(r).filter((x) => x.classList.contains('ol-btn-p')).length);
    const tap = rest.flatMap((r) => ctl(r)).map((x) => Math.round(Math.min(x.getBoundingClientRect().width, x.getBoundingClientRect().height)));
    const clipped = [...document.querySelectorAll('.bm-nm, .bm-facts')].filter((el) => el.offsetParent && !el.closest('.lm-drawer') && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)).map((el) => (el.classList.contains('bm-nm') ? 'name: ' : 'facts: ') + el.textContent.trim().slice(0, 36));
    const hugeEl = document.querySelector('.bm-huge > b'), slabEl = document.querySelector('.ol-slab');
    let big = { size: 0, text: '' };
    document.querySelectorAll('body *').forEach((el) => { if (!el.offsetParent || el.closest('.ol-hdr')) return; const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(''); if (!own) return; const bb = el.getBoundingClientRect(); if (bb.top > innerHeight || bb.bottom < 0) return; const s = parseFloat(getComputedStyle(el).fontSize); if (s > big.size) big = { size: s, text: own.slice(0, 30) }; });
    const monoBad = [...document.querySelectorAll('body *')].filter((el) => el.offsetParent && /Plex Mono/.test(getComputedStyle(el).fontFamily) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() && !/\d/.test(n.textContent))).map((el) => el.textContent.trim().slice(0, 30));
    const tooSmall = [...document.querySelectorAll('body *')].filter((el) => el.offsetParent && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 11).map((el) => el.textContent.trim().slice(0, 24));
    const figRow = rest[0] && rest[0].querySelector('.bm-ans .ol-fig'), fs_ = figRow ? getComputedStyle(figRow) : null;
    const hdrBottom = Math.round(hd.bottom), hh = Math.round(hd.height);
    const chaps = [...document.querySelectorAll('.ol-chap')].filter((c) => c.offsetParent), chapH = chaps.map((c) => Math.round(c.getBoundingClientRect().height));
    const led = document.querySelector('.bm-lanes'), ledCs = led ? getComputedStyle(led) : null, lead = document.querySelector('.bm-lane .bm-mid');
    const slabEl2 = document.querySelector('.ol-slab'), blockH = [...document.querySelectorAll('.ol-slab .ol-sb')].filter((x) => x.offsetParent).map((x) => Math.round(x.getBoundingClientRect().height));
    return {
      sideways: document.documentElement.scrollWidth > vw, headerBottom: hdrBottom, headerHeight: hh,
      rowsAtRest: rest.length, restMax: rest.length ? Math.max(...rest.map(H)) : null, restMin: rest.length ? Math.min(...rest.map(H)) : null,
      openedHeights: opened.map(H), rowsInView: inView.length, rowsInViewRest: inViewRest, visibleBottom: Math.round(bottom),
      firstRowFromHeader: all[0] ? Math.round(all[0].getBoundingClientRect().top - hd.bottom) : null, firstRowTop: all[0] ? Math.round(all[0].getBoundingClientRect().top) : null,
      controlsMax: acts.length ? Math.max(...acts) : 0, controlsMin: acts.length ? Math.min(...acts) : 0, primariesMax: prim.length ? Math.max(...prim) : 0, tapMin: tap.length ? Math.min(...tap) : null,
      namesFactsClipped: clipped.slice(0, 4), largest: big, hugeSize: hugeEl ? parseFloat(getComputedStyle(hugeEl).fontSize) : null, hugeText: hugeEl ? hugeEl.textContent : null,
      slabInView: !!slabEl && slabEl.getBoundingClientRect().top < innerHeight, monoWithoutDigit: monoBad.slice(0, 4), under11px: tooSmall.slice(0, 4),
      chapters: chaps.length, chapMin: chapH.length ? Math.min(...chapH) : null, ledgerRule: ledCs ? ledCs.borderTopWidth + ' ' + ledCs.borderTopStyle : null, leaderWidth: lead ? Math.round(lead.getBoundingClientRect().width) : null,
      bandGap: slabEl2 ? Math.round(slabEl2.getBoundingClientRect().top - hd.bottom) : null, blockMinHeight: blockH.length ? Math.min(...blockH) : null,
      rowFigure: fs_ ? fs_.fontFamily.split(',')[0].replace(/["']/g, '') + ' ' + fs_.fontWeight + ' ' + fs_.fontSize : null,
    };
  });
  m.meter = Object.fromEntries(Object.entries(V).map(([k, v]) => [k, { violations: v.length, first: v.slice(0, 3) }]));
  if (errors.length) m.errors = errors;
  const key = name + '-' + w + '-' + theme + '-' + mode;
  measures[key] = m;
  // a phone picture of an opened row is taken as the player sees it after following a link: scrolled so the opened row's top is near the top of the window
  // (the header is not fixed, so it scrolls away; every figure above was measured before the scroll)
  m.scrolledTo = 0;
  if (w < 701 && m.openedHeights.length) m.scrolledTo = await page.evaluate(() => { const r = document.querySelector('.lm-opened'); const y = Math.max(0, Math.round(r.getBoundingClientRect().top + scrollY - 70)); scrollTo(0, y); return y; });
  await page.screenshot({ path: path.join(OUT, key + '.png') });
  if (w === 1440 && process.env.FULL) await page.screenshot({ path: path.join(OUT, key + '-full.png'), fullPage: true });
  await ctx.close();
}

try {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : PAGES;
  for (const n of only) for (const [w, h, theme, mode] of SHOTS) await shot(n, w, h, theme, mode);
} finally { await browser.close(); server.close(); }
const f = path.join(OUT, 'measures.json');
const prev = fs.existsSync(f) && process.env.ONLY ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
fs.writeFileSync(f, JSON.stringify({ ...prev, ...measures }, null, 1) + '\n');
console.log('pictures in ' + OUT);
