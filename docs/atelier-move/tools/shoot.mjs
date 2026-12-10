// Pictures and measures of the Atelier mock-ups: node docs/atelier-move/tools/shoot.mjs   (it ends by running tools/notes.mjs, which writes pictures/notes.md)
// Serves the repository on 127.0.0.1, sets the stored appearance choice the way the app stores it, and writes into docs/atelier-move/pictures/:
// <page>-<width>-<theme>-<mode>.png (deviceScaleFactor 1, viewport only) and measures.json. 1440 x 1000 is Crystarium Dawnglass light; 360 x 800 and 390 x 844 are Azure Dragoon
// dark; 768 x 1024 and 1024 x 768 (start, solved, guide, picked) are Crystarium Dawnglass light; 701 and 1100 are measured only. Each picture is measured by the look-B meter of
// checks C197 to C202 (its source is read from tracker/command-center/check.js at run time, so the figures are the check's own; check.js is not changed) and by the Atelier figures
// below. A picture whose page has a focus (data-focus) is taken scrolled to it, as a player scrolls to the result; every figure was measured before the scroll, at the top of the page.
// The exit code is not 0 when a page raised an error or scrolled sideways at 360. Needs the built site (npm run build) and Playwright's Chromium.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'node_modules', 'playwright'))); } catch (e) { ({ chromium } = require('playwright')); }
const OUT = path.join(ROOT, 'docs', 'atelier-move', 'pictures');
export const PAGES = ['start', 'picked', 'picked-crafter', 'solving', 'solved', 'solved-open', 'short', 'stale', 'expert-guide', 'expert-macro', 'guide', 'missions', 'cosmic', 'custom', 'saved', 'sheets', 'paste'];
const PHONE_ONLY = ['picked-crafter', 'solved-open'];
const SHOTS = [[1440, 1000, 'crystarium-dawnglass', 'light'], [360, 800, 'azure-dragoon', 'dark'], [390, 844, 'azure-dragoon', 'dark']];
const TABLET = [[768, 1024], [1024, 768]]; // pictures, light, default theme
const TABLET_PAGES = ['start', 'picked', 'solved', 'guide'];
const EDGE = [701, 1100]; // measured only
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const MAP = { ledger: '.bm-lanes', row: '.bm-lane', fig: '.bm-ans', lead: '.bm-mid', huge: '.bm-huge > b' };

const srcCheck = fs.readFileSync(path.join(ROOT, 'tracker', 'command-center', 'check.js'), 'utf8');
const a = srcCheck.indexOf('const lookbMeter = '), b = srcCheck.indexOf('\n    let lookbRun = null;');
if (a < 0 || b < 0) throw new Error('lookbMeter not found in check.js');
const meter = new Function('return ' + srcCheck.slice(a + 'const lookbMeter = '.length, b).trim().replace(/;$/, ''))();

fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(8439, '127.0.0.1');
const BASE = 'http://127.0.0.1:8439/';
const browser = await chromium.launch();
const measures = {};
let failed = 0;

// everything the Atelier's own limits need, read off the page as the player sees it
function measure() {
  const vw = document.documentElement.clientWidth, hd = document.querySelector('.ol-hdr').getBoundingClientRect(), view = document.body.dataset.view;
  const vis = (el) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility !== 'hidden'; };
  const R = (el) => { const b = el.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), h: Math.round(b.height), w: Math.round(b.width) }; };
  let barTop = innerHeight;
  const fixed = [...document.querySelectorAll('*')].filter((el) => getComputedStyle(el).position === 'fixed' && vis(el) && !el.closest('.am-sheetwrap') && !el.classList.contains('am-sheetwrap'));
  fixed.forEach((el) => { const t = el.getBoundingClientRect().top; if (t > innerHeight / 2 && t < barTop) barTop = t; });
  const hb = hd.bottom;
  const out = { sideways: document.documentElement.scrollWidth > vw, scrollWidth: document.documentElement.scrollWidth, headerBottom: Math.round(hb), headerHeight: Math.round(hd.height), view, barTop: Math.round(barTop), bars: Math.round(innerHeight - barTop) };
  // header: nothing overlaps (tool slot against navigation, mark, menu), jobs on one line
  // every leaf of the header against every other (menu, mark, each tool, each page link), and against the window
  const leaves = [...document.querySelectorAll('.ol-hdr .ol-menu, .ol-hdr .ol-mark, .ol-hdr .am-tools > *, .ol-hdr .ol-nav a')].filter(vis).map((e) => [(e.className || e.tagName).toString().slice(0, 18) + ' ' + (e.textContent || '').trim().slice(0, 12), e.getBoundingClientRect()]);
  const hit = (p, q) => p.left < q.right - 0.5 && q.left < p.right - 0.5 && p.top < q.bottom - 0.5 && q.top < p.bottom - 0.5;
  out.headerOverlap = [];
  for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) if (hit(leaves[i][1], leaves[j][1])) out.headerOverlap.push(leaves[i][0].trim() + ' x ' + leaves[j][0].trim());
  out.headerOutside = leaves.filter(([, r]) => r.right > vw + 0.5 || r.left < -0.5).map(([t]) => t.trim());
  const hdrKids = [...document.querySelectorAll('.ol-hdr-in > *')].filter(vis); out.headerRight = Math.round(Math.max(...hdrKids.map((e) => e.getBoundingClientRect().right)));
  const jobs = document.querySelector('.ol-jobs'); out.jobsHeight = jobs && vis(jobs) ? Math.round(jobs.getBoundingClientRect().height) : null; out.jobsWidth = jobs && vis(jobs) ? Math.round(jobs.getBoundingClientRect().width) : null;
  // rows: the first recipe line (P3a counts it for the recipe view), rows in view
  const ix = [...document.querySelectorAll('.am-list .ol-ix')].filter(vis);
  out.firstRecipeRow = ix[0] ? Math.round(ix[0].getBoundingClientRect().top - hb) : null;
  const inV = (els) => els.filter((e) => { const b = e.getBoundingClientRect(); return b.top >= hb - 0.5 && b.bottom <= barTop + 0.5; }).length;
  out.recipeRowsInView = ix.length ? inV(ix) : null;
  const sr = document.querySelector('#am-q'); out.searchTop = sr && vis(sr) ? Math.round(sr.closest('.ol-fld').getBoundingClientRect().top - hb) : null;
  // the seal and the Solve bar; the first macro row and its Copy
  const bar = document.querySelector('.am-solvebar'); out.solveBar = bar && vis(bar) ? R(bar) : null;
  const seal = [...document.querySelectorAll('.ol-seal')].filter(vis)[0]; out.sealRect = seal ? R(seal) : null; out.sealInViewport = seal ? (seal.getBoundingClientRect().bottom <= innerHeight && seal.getBoundingClientRect().top >= 0) : null; out.sealH = seal ? Math.round(seal.getBoundingClientRect().height) : null;
  const mr = [...document.querySelectorAll('.am-mrow')].filter(vis); out.firstMacroRow = mr[0] ? R(mr[0]) : null;
  out.firstMacroRowFromHeader = mr[0] ? Math.round(mr[0].getBoundingClientRect().top - hb) : null;
  const cp = mr[0] && mr[0].querySelector('.ol-btn-p, .ol-btn-2'); out.firstCopy = cp ? R(cp) : null; out.firstCopyUnderBar = cp ? cp.getBoundingClientRect().bottom > barTop + 0.5 : null; out.firstCopyInViewport = cp ? (cp.getBoundingClientRect().bottom <= barTop + 0.5 && cp.getBoundingClientRect().top >= 0) : null;
  out.macroRowMax = mr.length ? Math.max(...mr.filter((r) => !r.classList.contains('am-open')).map((r) => Math.round(r.getBoundingClientRect().height)), 0) : null;
  out.macroRowOpenMax = mr.filter((r) => r.classList.contains('am-open')).map((r) => Math.round(r.getBoundingClientRect().height));
  const cards = [...document.querySelectorAll('.am-card')].filter(vis); out.cardTallest = cards.length ? Math.max(...cards.map((c) => Math.round(c.getBoundingClientRect().height))) : null; out.cardTextVisible = cards.length ? cards.every((c) => { const p = c.querySelector('pre'); return p && p.getBoundingClientRect().height > 40; }) : null;
  const firstCard = cards[0]; out.firstCardTop = firstCard ? Math.round(firstCard.getBoundingClientRect().top - hb) : null;
  // rows of the saved ledger (look-B rows): at rest and opened
  const lanes = [...document.querySelectorAll('.bm-lane')].filter(vis);
  out.laneRestMax = lanes.length ? Math.max(...lanes.filter((l) => !l.classList.contains('am-opened')).map((l) => Math.round(l.getBoundingClientRect().height)), 0) : null; out.laneOpened = lanes.filter((l) => l.classList.contains('am-opened')).map((l) => Math.round(l.getBoundingClientRect().height));
  const ctl = (r) => [...r.querySelectorAll('button, input, select')].filter((x) => !x.closest('.am-drawer') && vis(x));
  out.laneControls = lanes.filter((l) => !l.classList.contains('am-opened')).map((l) => ctl(l).length); out.lanePrimaries = lanes.map((l) => ctl(l).filter((x) => x.classList.contains('ol-btn-p')).length);
  const f0 = document.querySelector('.bm-lane .bm-ans .ol-fig'); const fs0 = f0 ? getComputedStyle(f0) : null; out.rowFigure = fs0 ? fs0.fontFamily.split(',')[0].replace(/["']/g, '') + ' ' + fs0.fontWeight + ' ' + fs0.fontSize : null;
  // the answer band
  const slab = document.querySelector('.ol-slab'), hg = document.querySelector('.bm-huge > b');
  out.hugeSize = hg ? parseFloat(getComputedStyle(hg).fontSize) : null; out.hugeText = hg ? hg.textContent : null; out.bandGap = slab ? Math.round(slab.getBoundingClientRect().top - hb) : null; out.bandHeight = slab ? Math.round(slab.getBoundingClientRect().height) : null;
  const blocks = [...document.querySelectorAll('.ol-slab .ol-sb')].filter(vis); out.blockMinHeight = blocks.length ? Math.round(Math.min(...blocks.map((x) => x.getBoundingClientRect().height))) : null; out.blocks = blocks.length;
  out.blockWords = blocks.map((x) => x.textContent.replace(/\s+/g, ' ').trim());
  out.blockRoles = blocks.map((x) => (x.className.match(/ol-r-\w+/g) || []).join('+') + (x.classList.contains('ol-hatch') ? '+hatch' : ''));
  // chapters
  const chaps = [...document.querySelectorAll('.ol-chap')].filter(vis); out.chapters = chaps.length; out.chapMin = chaps.length ? Math.round(Math.min(...chaps.map((c) => c.getBoundingClientRect().height))) : null;
  // type and size
  const mono = [...document.querySelectorAll('body *')].filter((el) => vis(el) && /Plex Mono/.test(getComputedStyle(el).fontFamily) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() && !/\d/.test(n.textContent))).map((el) => el.textContent.trim().slice(0, 30));
  out.monoWithoutDigit = mono.slice(0, 4);
  const small = [...document.querySelectorAll('body *')].filter((el) => vis(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 11).map((el) => el.textContent.trim().slice(0, 24));
  out.under11px = small.slice(0, 4);
  // tap sizes of every visible control (A6: 36 px, 40 px up to 700 px)
  const want = vw <= 700 ? 40 : 36;
  const taps = [...document.querySelectorAll('button, select, input:not([type=checkbox]):not([type=radio]), textarea, .ol-nav a, .ol-menu, .ol-btn-q, .bm-rail a')].filter((x) => vis(x) && !x.closest('.am-sheetwrap') === !document.querySelector('.am-sheetwrap') || (vis(x) && document.querySelector('.am-sheetwrap')));
  const small2 = taps.filter((x) => { const b = x.getBoundingClientRect(); return Math.min(b.width, b.height) < want - 0.5 && !(x.matches('.ol-nav a')); }).map((x) => (x.textContent || x.getAttribute('aria-label') || x.id || x.tagName).trim().slice(0, 24) + ' ' + Math.round(x.getBoundingClientRect().width) + 'x' + Math.round(x.getBoundingClientRect().height));
  out.tapBelow = small2.slice(0, 6); out.tapWant = want;
  // primaries: at most one per note, card, row and sheet (A1)
  const prim = (sel) => [...document.querySelectorAll(sel)].filter(vis).map((e) => [...e.querySelectorAll('.ol-btn-p')].filter(vis).length);
  out.primaryMax = Math.max(0, ...prim('.am-note'), ...prim('.am-card'), ...prim('.am-mrow'), ...prim('.bm-lane'), ...prim('.bm-sheet'));
  out.sealsOnScreen = [...document.querySelectorAll('.ol-seal')].filter(vis).length;
  // the status line (S1): not a button, one line
  const stt = document.querySelector('.bm-status'); out.status = stt ? { tag: stt.tagName.toLowerCase(), role: stt.getAttribute('role'), h: Math.round(stt.getBoundingClientRect().height), text: stt.textContent.trim() } : null;
  // the field note of A6
  const fn = document.querySelector('.am-fnote'); out.fieldNote = fn ? fn.textContent.trim() : null; out.sealDisabled = !!document.querySelector('.ol-seal[disabled]');
  // bold test: the largest text in view
  let big = { size: 0, text: '' };
  document.querySelectorAll('body *').forEach((el) => { if (!vis(el) || el.closest('.ol-hdr')) return; const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(''); if (!own) return; const bb = el.getBoundingClientRect(); if (bb.top > innerHeight || bb.bottom < 0) return; const s = parseFloat(getComputedStyle(el).fontSize); if (s > big.size) big = { size: s, text: own.slice(0, 30) }; });
  out.largest = big; out.slabInView = !!slab && slab.getBoundingClientRect().top < innerHeight;
  return out;
}

async function shot(name, w, h, theme, mode, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: mode });
  await ctx.addInitScript((x) => { try { localStorage.setItem('eveniunt-tracker-ui', JSON.stringify({ theme: x[0], look: { shared: { theme: x[1] } } })); } catch (e) { /* none */ } }, [mode, theme]);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', (r) => errors.push('request failed ' + r.url()));
  await page.goto(BASE + 'docs/atelier-move/mock/' + name + '.html');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  const V = await page.evaluate(meter, MAP);
  const m = await page.evaluate(measure);
  // P3a is the meter's rule about the first row; the Atelier's rows are the recipe lines (Recipe part) and the macro rows (Macro part), so the meter is run again with those as the rows
  const view = m.view, rowSel = view === 'recipe' ? '.am-list .ol-ix' : null;
  if (rowSel) V.P3a = (await page.evaluate(meter, { ...MAP, row: rowSel })).P3a; else V.P3a = [];
  m.p3aApplies = !!rowSel && w <= 700;
  m.meter = Object.fromEntries(Object.entries(V).map(([k, v]) => [k, { violations: v.length, first: v.slice(0, 3) }]));
  if (errors.length) m.errors = errors;
  const key = name + '-' + w + '-' + theme + '-' + mode;
  measures[key] = m;
  if (m.sideways && w <= 360) { failed++; console.error('SIDEWAYS SCROLL at ' + w + ': ' + key + ' (scrollWidth ' + m.scrollWidth + ')'); }
  if (errors.length) { failed++; console.error('PAGE ERROR in ' + key + ': ' + errors.join(' | ')); }
  if (!o.measureOnly) {
    m.scrolledTo = await page.evaluate(() => { const f = document.body.dataset.focus; const el = f && document.querySelector(f); if (!el || getComputedStyle(el).display === 'none') return 0; const hd = document.querySelector('.ol-hdr').getBoundingClientRect(); const y = Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY - (innerWidth <= 700 ? 56 : 16))); scrollTo(0, y); return y; });
    await page.screenshot({ path: path.join(OUT, key + '.png') });
    if (w === 1440 && m.scrolledTo > 0) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(OUT, key + '-full.png'), fullPage: true }); }
  }
  await ctx.close();
}

try {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : PAGES;
  for (const nm of only) {
    for (const [w, h, theme, mode] of SHOTS) { if (PHONE_ONLY.includes(nm) && w > 700) continue; await shot(nm, w, h, theme, mode); }
    if (!PHONE_ONLY.includes(nm) && TABLET_PAGES.includes(nm)) for (const [w, h] of TABLET) await shot(nm, w, h, 'crystarium-dawnglass', 'light');
  }
  for (const nm of only) if (nm === 'start' || nm === 'solved' || nm === 'guide' || nm === 'picked') for (const w of EDGE) await shot(nm, w, 900, 'crystarium-dawnglass', 'light', { measureOnly: true });
  // dark at the tablet widths, measured only: the header and the bands must hold in both modes
  for (const nm of only) if (nm === 'start' || nm === 'solved') for (const w of [768, 1024]) await shot(nm, w, 900, 'azure-dragoon', 'dark', { measureOnly: true });

  // contact sheets: one picture per width the owner can look at
  const keys = Object.keys(measures);
  const groups = { 'overview-1440': keys.filter((k) => /-1440-/.test(k)), 'overview-360': keys.filter((k) => /-360-/.test(k)), 'overview-390': keys.filter((k) => /-390-/.test(k)), 'overview-701-1100': keys.filter((k) => /-(768|1024)-/.test(k) && fs.existsSync(path.join(OUT, k + '.png')) && /-light$/.test(k)) };
  for (const [gname, ks] of Object.entries(groups)) {
    if (!ks.length) continue;
    const phone = /360|390/.test(gname), th = gname === 'overview-701-1100' ? 330 : phone ? 170 : 340;
    const cells = ks.map((k) => '<figure><img src="' + k + '.png" style="width:' + th + 'px"><figcaption>' + k.replace(/-(crystarium-dawnglass|azure-dragoon)-(light|dark)$/, '') + '</figcaption></figure>').join('');
    fs.writeFileSync(path.join(OUT, '_contact.html'), '<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:#fff;font:600 13px system-ui;display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}figure{margin:0}img{display:block;border:1px solid #888}figcaption{padding:2px 0}</style>' + cells);
    const ctx = await browser.newContext({ viewport: { width: gname === 'overview-701-1100' ? 1100 : phone ? 1250 : 1480, height: 800 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.goto(BASE + 'docs/atelier-move/pictures/_contact.html');
    await p.waitForLoadState('load');
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, gname + '.png'), fullPage: true });
    await ctx.close();
  }
  fs.rmSync(path.join(OUT, '_contact.html'), { force: true });
} finally { await browser.close(); server.close(); }
const f = path.join(OUT, 'measures.json');
const prev = fs.existsSync(f) && process.env.ONLY ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
fs.writeFileSync(f, JSON.stringify({ ...prev, ...measures }, null, 1) + '\n');
console.log('pictures in ' + OUT);
const r = spawnSync(process.execPath, [path.join(ROOT, 'docs', 'atelier-move', 'tools', 'notes.mjs')], { stdio: 'inherit' });
if (r.status !== 0) failed++;
process.exit(failed ? 1 : 0);
