'use strict';
// The search page (look B): a chapter per list found, the first three open and the rest closed, each opening and closing
// on its own; Done and Missing in the band; a dashed line when nothing is found. Real keys in the built single file.
// Run: cd tracker && node tests/tracker-search.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
async function search(page, word) {
  if (!(await page.locator('#q').isVisible())) await page.click('[data-bar="search"]');
  await page.fill('#q', word);
  await page.waitForSelector('#page h1:has-text("' + word + '")');
  await page.waitForTimeout(500);
}
const state = (page) => page.evaluate(() => [...document.querySelectorAll('#ledger .lgroup')].map((g) => ({
  open: g.querySelector('[data-fold]').getAttribute('aria-expanded') === 'true', rows: g.querySelectorAll('.er').length })));
const title = (page, i) => page.locator('#ledger .lgroup [data-fold]').nth(i);

test('the first three lists found are open, the rest closed', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await search(page, 'chocobo');
    const s = await state(page);
    assert.ok(s.length > 3, 'more than three lists: ' + s.length);
    assert.deepEqual(s.map((g) => g.open), s.map((g, i) => i < 3));
    assert.ok(s.every((g) => (g.open ? g.rows > 0 : g.rows === 0)), JSON.stringify(s));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a title opens a closed list and closes an open one, by click and by Enter, and keeps the focus', async () => {
  const { ctx, page, errors } = await open(1440);
  await search(page, 'chocobo');
  await title(page, 3).click();
  await title(page, 0).click();
  let s = await state(page);
  assert.deepEqual(s.slice(0, 4).map((g) => g.open), [false, true, true, true]);
  assert.ok(s[3].rows > 0 && s[0].rows === 0);
  await title(page, 0).focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  s = await state(page);
  assert.equal(s[0].open, true);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-fold')), await title(page, 0).getAttribute('data-fold'));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.equal((await state(page))[0].open, false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a new search starts again with its first three open', async () => {
  const { ctx, page, errors } = await open(1440);
  await search(page, 'chocobo');
  await title(page, 0).click();
  await title(page, 3).click();
  await search(page, 'dragon');
  const s = await state(page);
  assert.deepEqual(s.map((g) => g.open), s.map((g, i) => i < 3));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the band shows the number of matches with Done and Missing only, and follows a tick', async () => {
  const { ctx, page, errors } = await open(1440);
  await search(page, 'chocobo');
  const blocks = () => page.evaluate(() => [...document.querySelectorAll('#band .ol-sb')].map((b) => [b.querySelector('i').textContent, Number(b.querySelector('b').textContent.replace(/[^0-9]/g, ''))]));
  const before = await blocks();
  assert.deepEqual(before.map((b) => b[0]), ['Done', 'Missing']);
  assert.ok(Number((await page.locator('#band .tr-huge b').textContent()).replace(/[^0-9]/g, '')) >= before[1][1]);
  await page.locator('#ledger .er:not(.x) .tk[data-c="c1"]').first().click();
  await page.waitForTimeout(400);
  assert.ok((await blocks())[0][1] >= before[0][1] + 1);
  await page.evaluate(() => window.__tracker.setView('sec', 'mounts'));
  await page.waitForSelector('#ledger .gh');
  assert.equal(await page.locator('#band .ol-sb').count(), 3, 'a list still has Not counted');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('when nothing is found, one dashed line says what to do', async () => {
  const { ctx, page, errors } = await open(360);
  await search(page, 'zzzqqq');
  const line = page.locator('#ledger .empty');
  assert.equal(await line.textContent(), 'No entry has that name. Try fewer letters or another spelling.');
  const m = await line.evaluate((e) => ({ h: e.getBoundingClientRect().height, style: getComputedStyle(e).borderTopStyle }));
  assert.ok(m.h >= 48 && m.style === 'dashed', JSON.stringify(m));
  assert.equal(await page.locator('#ledger .lgroup').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});
