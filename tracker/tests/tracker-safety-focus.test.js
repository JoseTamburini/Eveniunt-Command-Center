'use strict';
// TR-D3 (focus part): a field being typed in keeps its cursor and its text when the page redraws because another window
// saved. Real keys in the built single file, two windows of one browser. Run: cd tracker && node tests/tracker-safety-focus.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');
const NAMES = ['Alba Eveniunt', 'Brio Eveniunt'];

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

// two windows of one browser, both on the same saved data; the second is opened first so nothing opens while typing
async function openTwo(width) {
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
  await page.waitForTimeout(900);
  const other = await ctx.newPage();
  other.on('pageerror', (e) => errors.push(e.message));
  other.on('dialog', (d) => d.accept());
  await other.goto(URL);
  await other.waitForSelector('.page');
  await other.evaluate(() => { window.__tracker.ST.settings.links = false; });
  await page.bringToFront();
  return { ctx, page, other, errors };
}
const show = (p, sid) => p.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
const active = (page) => page.evaluate(() => { const a = document.activeElement; return { id: a.id, cls: a.className, k: a.dataset.k || null, c: a.dataset.c || null, value: a.value === undefined ? null : a.value }; });
async function stored(page) {
  await page.waitForTimeout(900);
  return page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('eveniunt-command-center', 1);
    r.onsuccess = () => { const q = r.result.transaction('save').objectStore('save').get('main'); q.onsuccess = () => res(q.result.modules.tracker); };
  }));
}

for (const width of [1440, 360]) {
  test('TR-D3 at ' + width + ': a level field being typed in keeps its cursor and text when another window saves', async () => {
    const { ctx, page, other, errors } = await openTwo(width);
    await show(page, 'levels');
    await show(other, 'levels');
    const mine = page.locator('.lvl[data-c="c1"]').first();
    const key = await mine.getAttribute('data-k');
    const theirs = other.locator('.lvl[data-c="c1"]').nth(1);
    const theirKey = await theirs.getAttribute('data-k');
    assert.notEqual(theirKey, key, 'the second window changes a different row');
    await mine.click();
    await page.keyboard.type('9');
    await theirs.click();
    await theirs.fill('55');
    await other.keyboard.press('Tab');
    await page.waitForFunction((k) => document.querySelector('.lvl[data-c="c1"][data-k="' + k + '"]').value === '55', theirKey, { timeout: 8000 });
    await page.waitForTimeout(1200);
    const a = await active(page);
    assert.deepEqual([a.cls.split(' ').includes('lvl'), a.k, a.c], [true, key, 'c1'], 'the cursor is still in the same level field');
    assert.equal(a.value, '9', 'its text is still what was typed');
    await page.keyboard.type('5');
    assert.equal((await active(page)).value, '95', 'typing goes on in the same field');
    await page.keyboard.press('Tab');
    const s = await stored(page);
    assert.equal(s.vals.c1[key], 95, 'Tab saves the whole typed number');
    assert.equal(s.vals.c1[theirKey], 55, 'the other window\'s level is kept');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('TR-D3 at ' + width + ': the find box keeps its cursor and text when another window saves', async () => {
    const { ctx, page, other, errors } = await openTwo(width);
    await show(page, 'mounts');
    const total = await page.locator('.er').count();
    await page.click('#find');
    await page.keyboard.type('cho');
    await page.waitForTimeout(500);
    await show(other, 'mounts');
    await other.locator('.er:not(.x)').first().locator('.tk[data-c="c1"]').click();
    await page.waitForFunction(() => Object.keys(window.__tracker.ST.ticks.c1).length > 0, null, { timeout: 8000 });
    await page.waitForTimeout(1200);
    const a = await active(page);
    assert.deepEqual([a.id, a.value], ['find', 'cho'], 'the cursor is still in the find box with its text');
    await page.keyboard.type('c');
    assert.equal((await active(page)).value, 'choc', 'typing goes on in the find box');
    await page.waitForTimeout(500);
    const rows = await page.locator('.er').allTextContents();
    assert.ok(rows.length > 0 && rows.length < total, 'the list is filtered by the whole text: ' + rows.length + ' of ' + total);
    assert.ok(rows.some((t) => t.toLowerCase().includes('choc')), 'a row with the typed text in its name is left');
    await page.fill('#find', 'zzzqqq');
    await page.waitForTimeout(500);
    assert.equal(await page.locator('.er').count(), 0, 'a word that matches nothing leaves no rows');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
