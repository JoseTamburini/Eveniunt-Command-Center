// Opens mock-up pages headless and checks them: node docs/tracker-move/tools/verify.mjs <page> [<page> ...] [--widths=1440,360]
// <page> is a page name in docs/tracker-move/mockups/ (without .html) or a repository path ending in .html.
// Checks at each width: no page error, no console error, no request outside this server, no sideways scroll up to 700 px wide;
// on a Tracker mock-up page (body has data-page) also the foot text and the band: huge figure, strip buttons and percents.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright'));
const FOOT = 'Mock-up. Figures are examples. This app reads nothing from the game.';
const args = process.argv.slice(2);
const wArg = args.find((a) => a.startsWith('--widths='));
const WIDTHS = wArg ? wArg.slice('--widths='.length).split(',').map(Number) : [1440, 360];
const pages = args.filter((a) => !a.startsWith('--'));
if (!pages.length) { console.log('usage: node docs/tracker-move/tools/verify.mjs <page> [...] [--widths=1440,360]'); process.exit(2); }

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const PORT = 8442, BASE = 'http://127.0.0.1:' + PORT + '/';
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(PORT, '127.0.0.1');

function inPage(FOOT) {
  const out = [], de = document.documentElement, b = document.body;
  if (innerWidth <= 700 && de.scrollWidth > de.clientWidth) out.push('sideways scroll ' + de.scrollWidth + ' > ' + de.clientWidth);
  if (!b.dataset.page) return out; // not a Tracker mock-up page: only the general checks
  const foot = document.querySelector('.tr-foot');
  if (!foot || foot.textContent.trim() !== FOOT) out.push('foot text missing or different');
  const huge = b.dataset.huge || 'none', n = Number(b.dataset.chars || 0);
  if (huge === 'none') return out;
  const hb = document.querySelector('.tr-huge > b');
  if (!hb || !/\d/.test(hb.textContent)) out.push('no huge figure');
  const bar = document.querySelector('#charbar');
  if (!bar) { out.push('no #charbar strip'); return out; }
  const btns = [...bar.querySelectorAll('[data-solo]')];
  if (n >= 2 && btns.length !== n) out.push('strip has ' + btns.length + ' buttons, expected ' + n);
  const pcts = [...bar.querySelectorAll('.tr-who-pct')].map((e) => e.textContent.trim());
  if (pcts.length !== n) out.push('strip has ' + pcts.length + ' percents, expected ' + n);
  for (const t of pcts) if (!/^\d{1,3}%$/.test(t)) out.push('strip percent "' + t + '"');
  if (huge === 'pct') {
    const on = bar.querySelector('[aria-pressed="true"] .tr-who-pct') || bar.querySelector('.tr-who-pct');
    if (hb && on && hb.textContent.trim() !== on.textContent.trim()) out.push('huge figure ' + hb.textContent.trim() + ' differs from the pressed percent ' + on.textContent.trim());
  }
  if (innerWidth <= 700 && bar.scrollWidth > bar.clientWidth + 1) out.push('strip scrolls or hides a cell at ' + innerWidth + ' px');
  return out;
}

const browser = await chromium.launch();
let ok = 0, fail = 0;
try {
  for (const p of pages) {
    const rel = p.endsWith('.html') ? p : 'docs/tracker-move/mockups/' + p + '.html';
    if (!fs.existsSync(path.join(ROOT, rel))) { console.log('FAIL ' + p + ': file not found: ' + rel); fail++; continue; }
    for (const w of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w <= 700 ? 800 : 1000 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage(), bad = [];
      page.on('pageerror', (e) => bad.push('page error: ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') bad.push('console error: ' + m.text()); });
      page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) bad.push('outside request: ' + u); });
      await page.goto(BASE + rel);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(200);
      bad.push(...(await page.evaluate(inPage, FOOT)));
      if (bad.length) { fail++; console.log('FAIL ' + p + ' ' + w + ': ' + bad.join('; ')); } else { ok++; console.log('OK ' + p + ' ' + w); }
      await ctx.close();
    }
  }
} finally { await browser.close(); server.close(); }
console.log('verify: ' + ok + ' OK, ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
