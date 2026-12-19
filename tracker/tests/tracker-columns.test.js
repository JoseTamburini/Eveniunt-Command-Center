'use strict';
// A tick column is never narrower than 36 px from 701 px up, with 1, 2 or 8 characters, and nothing scrolls sideways; the name
// column takes what is left (it may narrow, but never below 100 px). Real windows of the built single file.
// Run: cd tracker && node tests/tracker-columns.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, n) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', String(n));
  for (let i = 0; i < n; i++) await page.fill('[data-name="' + i + '"]', 'Character Number ' + (i + 1));
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  return { ctx, page, errors };
}
// the narrowest tick column and tick box, the head cells, the name column and any sideways scroll, on the current list
const measure = (page) => page.evaluate(() => {
  const row = document.querySelector('.er'), w = (el) => el.getBoundingClientRect().width;
  const cols = [...row.querySelectorAll(':scope > .c')].map(w);
  const ticks = [...row.querySelectorAll('.tk')].map((t) => { const r = t.getBoundingClientRect(); return [r.width, r.height]; });
  const heads = [...document.querySelectorAll('#ledger .lh > .c')].map(w);
  return { cols: Math.min(...cols), n: cols.length, tickW: Math.min(...ticks.map((t) => t[0])), tickH: Math.min(...ticks.map((t) => t[1])), head: Math.min(...heads), name: w(row.firstElementChild), wide: document.documentElement.scrollWidth - window.innerWidth };
});
const overview = (page) => page.evaluate(() => { const cs = [...document.querySelectorAll('.ov-table .fr .c')].map((c) => c.getBoundingClientRect().width); return Math.min(...cs); });
const list = async (page) => { await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); }); await page.waitForSelector('.er .tk'); };

for (const width of [701, 720, 768, 900, 1024, 1100]) {
  test('columns at ' + width + ': every tick column is at least 36 px with 1, 2 and 8 characters', async () => {
    for (const n of [1, 2, 8]) {
      const { ctx, page, errors } = await open(width, n);
      const ov = await overview(page);
      await list(page);
      const m = await measure(page);
      const at = ' (' + n + ' characters)';
      assert.equal(m.n, n, 'one column per character' + at);
      assert.ok(ov >= 36, 'overview columns: ' + ov + at);
      assert.ok(m.cols >= 36, 'tick columns: ' + m.cols + at);
      assert.ok(m.tickW >= 36 && m.tickH >= 36, 'tick boxes ' + m.tickW + 'x' + m.tickH + at);
      assert.ok(m.head >= 36, 'column heads: ' + m.head + at);
      assert.ok(m.name >= 100, 'the name column keeps room: ' + m.name + at);
      assert.ok(m.wide <= 0, 'no sideways scroll' + at);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  });
}

test('columns after a resize: a window made narrower keeps every tick column at least 36 px', async () => {
  const { ctx, page, errors } = await open(1440, 8);
  await list(page);
  await page.setViewportSize({ width: 701, height: 900 });
  await page.waitForTimeout(700);
  const m = await measure(page);
  assert.ok(m.cols >= 36 && m.tickW >= 36 && m.head >= 36, 'columns ' + m.cols + ', ticks ' + m.tickW + ', heads ' + m.head);
  assert.ok(m.wide <= 0, 'no sideways scroll');
  assert.deepEqual(errors, []);
  await ctx.close();
});
