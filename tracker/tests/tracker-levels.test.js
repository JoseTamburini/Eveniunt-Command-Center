'use strict';
// Level rows (look B): the level is an underlined field with the figures font, after a dotted leader on a computer and
// under the name on a phone; the row is done when every character is at the cap. Real keys in the built single file.
// Run: cd tracker && node tests/tracker-levels.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, chars) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', String(chars));
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  await page.evaluate(() => { window.__tracker.setView('sec', 'levels'); window.__tracker.openAll(); });
  await page.waitForSelector('#ledger .er .lvl');
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('#ledger .er')].filter((r) => r.querySelector('.lvl')).map((r) => {
  const box = (e) => e.getBoundingClientRect(), lead = r.querySelector('.tr-lead'), name = r.querySelector('.nm');
  const fields = [...r.querySelectorAll('.lvl')].filter((f) => box(f).width > 0);
  const f = fields[0], s = getComputedStyle(f);
  const text = document.createRange(); text.selectNodeContents(name);
  const gap = lead && getComputedStyle(lead).display !== 'none' ? Math.round(box(lead).left - text.getBoundingClientRect().right) : 0;
  const own = !!lead && getComputedStyle(lead).display !== 'none' && box(lead).top >= box(name).bottom - 1;
  return { gap, own, rowH: Math.round(box(r).height), n: fields.length, lead: lead && getComputedStyle(lead).display !== 'none' ? Math.round(box(lead).width) : 0,
    under: box(f).top >= box(name).bottom - 1, w: Math.round(box(f).width), h: Math.round(box(f).height), align: s.textAlign,
    bottom: s.borderBottomWidth, side: s.borderLeftWidth, radius: s.borderTopLeftRadius, font: s.fontFamily };
}));
const fits = (page) => page.evaluate(() => [...document.querySelectorAll('#ledger .er .lvl')].filter((f) => f.getBoundingClientRect().width > 0).every((f) => {
  const s = getComputedStyle(f), c = document.createElement('canvas').getContext('2d');
  c.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
  return c.measureText('9999').width <= f.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
}));

test('on a computer a level is an underlined figure after a dotted leader, and four digits fit', async () => {
  for (const [width, chars] of [[1440, 2], [701, 8]]) {
    const { ctx, page, errors } = await open(width, chars);
    const all = await rows(page);
    assert.ok(all.length >= 30);
    for (const r of all) {
      assert.equal(r.n, chars);
      assert.equal(r.bottom, '2px');
      assert.equal(r.side, '0px');
      assert.equal(r.radius, '0px');
      assert.equal(r.align, 'right');
      assert.ok(r.h >= 36 && r.w >= 34, r.w + ' x ' + r.h);
    }
    if (width === 1440) assert.ok(all.every((r) => r.lead > 40 && r.gap <= 12), 'leaders run from the name: ' + JSON.stringify(all[0]));
    assert.ok(all.every((r) => !r.own), 'a leader never takes its own line');
    assert.ok(await fits(page), 'four digits fit at ' + width);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone the level is under the name, wider, without a leader', async () => {
  const { ctx, page, errors } = await open(360, 2);
  for (const r of await rows(page)) {
    assert.ok(r.under, JSON.stringify(r));
    assert.ok(r.n === 1 && r.w >= 64 && r.h >= 40 && r.align === 'left' && r.lead === 0 && r.rowH <= 80, JSON.stringify(r));
  }
  assert.ok(await fits(page));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a level at the cap is set in heavier ink, not in the accent, and the row is done when every character has it', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  const row = page.locator('#ledger .er').filter({ has: page.locator('.lvl') }).first();
  const k = await row.getAttribute('data-k');
  const field = (c) => page.locator('#ledger .er[data-k="' + k + '"] .lvl[data-c="' + c + '"]');
  const look = () => field('c1').evaluate((f) => { const s = getComputedStyle(f); return { weight: s.fontWeight, line: s.borderBottomColor, color: s.color, ink: getComputedStyle(f.closest('.er').querySelector('.nm')).color }; });
  const before = await look();
  await field('c1').click();
  assert.equal(await field('c1').evaluate((f) => getComputedStyle(f).outlineWidth), '2px', 'the focused field is outlined');
  await page.keyboard.type('100');
  await page.keyboard.press('Enter');
  await page.locator('#band h1').click();
  await page.waitForTimeout(400);
  const after = await look();
  assert.ok(Number(after.weight) >= 800 && Number(before.weight) < 800, before.weight + ' ' + after.weight);
  assert.equal(after.line, after.ink, 'no accent line on a finished level');
  assert.equal(after.color, after.ink);
  assert.ok(await page.locator('#ledger .er[data-k="' + k + '"].ol-r-out').count(), 'one of two is still missing');
  await field('c2').click();
  await page.keyboard.type('100');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  assert.ok(await page.locator('#ledger .er[data-k="' + k + '"].ol-r-slab').count());
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('only level rows have a leader', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  assert.ok(await page.locator('#ledger .er .tr-lead').count() >= 30);
  await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  await page.waitForSelector('#ledger .er .tk');
  assert.equal(await page.locator('#ledger .er .tr-lead').count(), 0);
  assert.equal(await page.locator('#ledger .er.tr-has-fig').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone the find box label of a long list name is not cut off', async () => {
  const { ctx, page, errors } = await open(360, 2);
  const m = await page.evaluate(() => { const f = document.querySelector('#find'), c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(f).font; return { fits: c.measureText(f.placeholder).width <= f.clientWidth, label: f.getAttribute('aria-label') }; });
  assert.ok(m.fits, 'fits');
  assert.equal(m.label, 'Find in Classes and Jobs');
  assert.deepEqual(errors, []);
  await ctx.close();
});
