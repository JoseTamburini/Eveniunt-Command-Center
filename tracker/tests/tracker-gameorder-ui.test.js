'use strict';
// TR-G3: "Keep the game's order" stays on after a reload and after another window's save arrives (real clicks, built
// single file). Run: cd tracker && node tests/tracker-gameorder-ui.test.js
// Before the fix these fail: the switch is thrown away when the saved data is checked.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');
const NAMES = ['Alba Eveniunt', 'Brio Eveniunt'];

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function openTracker(width) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  for (let i = 0; i < 2; i++) await page.fill(`[data-name="${i}"]`, NAMES[i]);
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  return { ctx, page, errors };
}
const gameOrder = (page) => page.evaluate(() => window.__tracker.ST.settings.gameOrder);
// Settings -> Counting -> the "Keep the game's order" switch, clicked as a person does
async function switchOn(page) {
  await page.click('[data-act=settings]');
  await page.click('[data-tab="count"]');
  await page.locator('label.switch:has(input[data-count="gameOrder"])').click();
  await page.waitForTimeout(900);
}

for (const width of [1440, 360]) {
  test('TR-G3 at ' + width + ': the switch stays on after a reload', async () => {
    const { ctx, page, errors } = await openTracker(width);
    await switchOn(page);
    assert.strictEqual(await gameOrder(page), true, 'on at once');
    await page.reload();
    await page.waitForSelector('.page');
    assert.strictEqual(await gameOrder(page), true, 'still on after a reload');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('TR-G3 the switch stays on in both windows when the other window saves a tick', async () => {
  const { ctx, page, errors } = await openTracker(1440);
  await switchOn(page);
  const other = await ctx.newPage();
  other.on('dialog', (d) => d.accept());
  await other.goto(URL);
  await other.waitForSelector('.page');
  assert.strictEqual(await gameOrder(other), true, 'the second window opens with it on');
  await other.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  const key = await other.locator('.er:not(.x)').first().getAttribute('data-k');
  await other.locator('.er:not(.x)').first().locator('.tk[data-c="c1"]').click();
  await page.waitForFunction((k) => !!window.__tracker.ST.ticks.c1[k], key, { timeout: 5000 });
  assert.strictEqual(await gameOrder(page), true, 'still on in the first window after the other window saved');
  assert.strictEqual(await gameOrder(other), true, 'still on in the window that saved');
  await page.waitForTimeout(900);
  await page.reload();
  await page.waitForSelector('.page');
  assert.strictEqual(await gameOrder(page), true, 'and after a reload of the first window');
  assert.deepEqual(errors, []);
  await ctx.close();
});
