'use strict';
// Outside review of part 2a, findings O3 and O4. (O3) Owner's decision 2026-12-22: the rail keeps its full width from 701 px;
// with eight characters and tick columns of at least 36 px the name column is narrow there (about 109 px at 701 px), accepted
// as an exception, and never under 100 px. (O4) The status line may wrap to two lines on a phone with a realistic character
// name, but never clips its text, never overflows, and Undo is at least 40 x 40 px.
// Real clicks in the built single file. Run: cd tracker && node tests/tracker-review-layout.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, n, name) {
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
  for (let i = 0; i < n; i++) await page.fill('[data-name="' + i + '"]', name + ' ' + (i + 1));
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}

for (const width of [701, 768, 860]) {
  test('rail at ' + width + ': full width, and the name column keeps at least 100 px with eight characters', async () => {
    const { ctx, page, errors } = await open(width, 8, 'Character Number');
    await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
    await page.waitForSelector('.er .tk');
    const m = await page.evaluate(() => {
      const row = document.querySelector('.er'), side = document.querySelector('#side').getBoundingClientRect();
      const ticks = [...row.querySelectorAll('.tk')].map((t) => t.getBoundingClientRect().width);
      const clipped = [...document.querySelectorAll('#side .ol-ix')].filter((n) => n.scrollWidth > n.clientWidth + 1).length;
      return { rail: Math.round(side.width), name: Math.round(row.firstElementChild.getBoundingClientRect().width), tick: Math.min(...ticks), wide: document.documentElement.scrollWidth - window.innerWidth, clipped };
    });
    assert.ok(m.rail >= 224 && m.rail <= 240, 'the rail keeps its full width: ' + m.rail);
    assert.ok(m.name >= 100, 'the name column keeps at least 100 px: ' + m.name);
    assert.ok(m.tick >= 36, 'tick boxes stay at least 36 px: ' + m.tick);
    assert.ok(m.wide <= 0, 'no sideways scroll');
    assert.equal(m.clipped, 0, 'no rail line is clipped');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

for (const width of [861, 1440]) {
  test('rail at ' + width + ': unchanged at 232 px', async () => {
    const { ctx, page, errors } = await open(width, 2, 'Alba');
    const w = await page.evaluate(() => Math.round(document.querySelector('#side').getBoundingClientRect().width));
    assert.ok(w >= 224 && w <= 240, 'the rail keeps its width: ' + w);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

for (const width of [320, 360, 390]) {
  test('status line at ' + width + ': a long character name may wrap to two lines, nothing is clipped, Undo is at least 40 x 40', async () => {
    const { ctx, page, errors } = await open(width, 2, 'Character Number');
    await page.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'orchestrion'); });
    await page.waitForSelector('.gh .c[data-gc="c1"]');
    await page.locator('.gh .c[data-gc="c1"]').first().click();
    await page.locator('.gh .c[data-gc="c1"]').first().click();
    await page.waitForSelector('#toast .toast-btn');
    const m = await page.evaluate(() => {
      const t = document.querySelector('#toast'), b = t.querySelector('.toast-btn'), tr = t.getBoundingClientRect(), br = b.getBoundingClientRect(), bar = document.querySelector('#bottombar').getBoundingClientRect();
      return { h: Math.round(tr.height), w: Math.round(tr.width), vw: window.innerWidth, bottom: tr.bottom, barTop: bar.top, bw: br.width, bh: br.height, clipped: t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1, text: t.textContent };
    });
    assert.ok(m.h >= 40 && m.h <= 100, 'one or two lines, not a tall box: ' + m.h);
    assert.ok(m.w <= m.vw - 20, 'inside the window');
    assert.equal(m.clipped, false, 'the text is not clipped');
    assert.ok(m.bw >= 40 && m.bh >= 40, 'Undo is at least 40 x 40: ' + m.bw + ' x ' + m.bh);
    assert.ok(m.bottom <= m.barTop + 0.5, 'above the bottom bar');
    assert.ok(m.text.includes('Character Number 1'), 'it names the character in full');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
