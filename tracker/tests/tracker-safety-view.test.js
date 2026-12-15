'use strict';
// TR-D2: actions that only change what is shown must not write the save. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-safety-view.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');
const NAMES = ['Alba Eveniunt', 'Brio Eveniunt'];
const DEVICE_KEYS = ['theme', 'look', 'ui'];
const UI_KEYS = ['view', 'sec', 'filter', 'folded', 'open', 'mode', 'showX', 'live', 'solo'];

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
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
// the whole stored save (its revision stamp and its content) as one string
const readSave = (page) => page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('eveniunt-command-center', 1);
  r.onsuccess = () => {
    const q = r.result.transaction('save').objectStore('save');
    const a = q.get('main'), b = q.get('main-rev');
    b.onsuccess = () => res(JSON.stringify({ rev: b.result, doc: a.result }));
  };
}));
const readDevice = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('eveniunt-tracker-ui')));

for (const width of [1440, 360]) {
  test('TR-D2 at ' + width + ': opening, folding, filtering and finding leave the save unchanged; the device record keeps its keys', async () => {
    const { ctx, page, errors } = await openTracker(width);
    const before = await readSave(page);
    await page.evaluate(() => window.__tracker.setView('sec', 'mounts'));
    await page.locator('.lgroup .gh .c0').first().click();
    assert.ok(await page.locator('.er').count() > 0, 'a group opened');
    await page.click('[data-openall="1"]');
    assert.equal(await page.locator('.lgroup.folded').count(), 0, 'Open all opened every group');
    await page.click('[data-openall="0"]');
    await page.click('[data-filter="missing"]');
    await page.click('[data-filter="all"]');
    await page.click('[data-showx="1"]');
    await page.click('[data-showx="1"]');
    await page.fill('#find', 'chocobo');
    await page.waitForFunction(() => document.querySelectorAll('.er').length > 0);
    await page.fill('#find', '');
    await page.evaluate(() => window.__tracker.setView('sec', 'minions'));
    await page.waitForTimeout(800);
    assert.equal(await readSave(page), before, 'the stored save is identical (same revision, same content)');
    const dev = await readDevice(page);
    assert.deepEqual(Object.keys(dev).filter((k) => !DEVICE_KEYS.includes(k)), [], 'no new key in the device record');
    assert.deepEqual(Object.keys(dev.ui).filter((k) => !UI_KEYS.includes(k)), [], 'no new key in its "ui" part');
    assert.equal(dev.ui.sec, 'minions', 'the device record did keep where we are');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('TR-D2 control: a real tick does change the stored save (so the test above can fail)', async () => {
  const { ctx, page } = await openTracker(1440);
  await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  const before = await readSave(page);
  await page.locator('.lgroup .er .tk').first().click();
  await page.waitForTimeout(800);
  assert.notEqual(await readSave(page), before);
  await ctx.close();
});
