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

async function openTracker(width, url) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(url || URL);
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
    await page.click('.tr-optbtn'); await page.click('[data-openall="1"]');
    assert.equal(await page.locator('.lgroup.folded').count(), 0, 'Open all opened every group');
    await page.click('.tr-optbtn'); await page.click('[data-openall="0"]');
    await page.click('[data-filter="missing"]');
    await page.click('[data-filter="all"]');
    await page.click('.tr-optbtn'); await page.click('[data-showx="1"]');
    await page.click('.tr-optbtn'); await page.click('[data-showx="1"]');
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

// TR-D2 (navigation): moving round the Tracker with the rail (from 701 px) or with the bottom bar and the Index sheet (up to 700 px),
// finding with the search box, and opening and closing the sheet, only change what is shown: the stored save stays identical.
for (const width of [1440, 701, 360]) {
  test('TR-D2 navigation at ' + width + ': the rail, the bottom bar, the Index sheet and the search box leave the save unchanged', async () => {
    const { ctx, page, errors } = await openTracker(width);
    page.setDefaultTimeout(8000);
    const before = await readSave(page);
    const phone = width <= 700;
    const place = async (name) => {
      if (phone) { await page.click('[data-bar="' + name + '"]'); await page.waitForSelector('#tr-sheet:not([hidden])'); return '#tr-sheet'; }
      return '#side';
    };
    // a list from the Index (the rail, or the sheet)
    const idx = await place('index');
    await page.locator(idx + ' .nav-menu:not(.nav-live) .nav-folder > summary').first().click();
    await page.locator(idx + ' .nav-link[data-act="sec"]').first().click();
    await page.waitForSelector('.lgroup');
    assert.match(await page.evaluate(() => location.hash), /^#\/s\//, 'a list opened');
    // NAV-MARK
    // a Live view
    const live = await place('live');
    await page.locator(live + ' .nav-live .nav-folder > summary').first().click();
    await page.locator(live + ' [data-live-view]').first().click();
    await page.waitForTimeout(400);
    assert.match(await page.evaluate(() => location.hash), /^#\/live\//, 'a Live view opened');
    // the overview, and the search box
    if (phone) await page.click('[data-bar="home"]'); else await page.click('#side .home');
    await page.waitForSelector('.ov-table');
    await page.fill('#q', 'chocobo');
    await page.waitForFunction(() => document.querySelectorAll('.er').length > 0);
    await page.fill('#q', '');
    await page.waitForSelector('.ov-table');
    if (phone) {
      // the Search button of the bottom bar
      await page.click('[data-bar="search"]');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'q', 'the Search button puts the cursor in the search box');
    }
    if (phone) {
      // the sheet opened and closed three ways
      await page.click('[data-bar="index"]'); await page.click('#tr-sheet .tr-close');
      await page.click('[data-bar="index"]'); await page.keyboard.press('Escape');
      await page.click('[data-bar="live"]'); await page.mouse.click(width / 2, 5);
      assert.equal(await page.evaluate(() => document.querySelector('#tr-sheet').hidden), true, 'the sheet is closed');
    }
    await page.waitForTimeout(800);
    assert.equal(await readSave(page), before, 'the stored save is identical (same revision, same content)');
    const dev = await readDevice(page);
    assert.deepEqual(Object.keys(dev).filter((k) => !DEVICE_KEYS.includes(k)), [], 'no new key in the device record');
    assert.deepEqual(Object.keys(dev.ui).filter((k) => !UI_KEYS.includes(k)), [], 'no new key in its "ui" part');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

// TR-D2 (strip): choosing whose figures are shown only changes what is shown.
async function chooseInStrip(page) {
  await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  await page.waitForSelector('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(600);
  const before = await readSave(page);
  await page.click('#charbar button[data-solo="c2"]');
  await page.locator('#charbar button[data-solo="c1"]').focus();
  await page.keyboard.press('Enter');
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(800);
  return before;
}
for (const width of [1440, 360]) {
  test('TR-D2 strip at ' + width + ': choosing a character leaves the save unchanged', async () => {
    const { ctx, page, errors } = await openTracker(width);
    const before = await chooseInStrip(page);
    assert.equal(await readSave(page), before, 'the stored save is identical (same revision, same content)');
    const dev = await readDevice(page);
    assert.equal(dev.ui.solo, 'c2', 'the device record did keep the choice');
    assert.deepEqual(Object.keys(dev).filter((k) => !DEVICE_KEYS.includes(k)), [], 'no new key in the device record');
    assert.deepEqual(Object.keys(dev.ui).filter((k) => !UI_KEYS.includes(k)), [], 'no new key in its "ui" part');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
test('TR-D2 strip control: a copy whose strip writes the save is caught', async () => {
  const fs = require('fs'), os = require('os');
  const built = fs.readFileSync(path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html'), 'utf8');
  const good = 'UI.solo = b.dataset.solo; persist();';
  assert.equal(built.split(good).length, 2, 'the line to break is there once');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'strip-'));
  const file = path.join(dir, 'broken.html');
  fs.writeFileSync(file, built.replace(good, () => good + ' ST.settings.links = !ST.settings.links; save();'));
  const { ctx, page } = await openTracker(1440, 'file://' + file);
  const before = await chooseInStrip(page);
  assert.notEqual(await readSave(page), before);
  await ctx.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('TR-D2 control: a real tick does change the stored save (so the test above can fail)', async () => {
  const { ctx, page } = await openTracker(1440);
  await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  const before = await readSave(page);
  await page.locator('.lgroup .er .tk').first().click();
  await page.waitForTimeout(800);
  assert.notEqual(await readSave(page), before);
  await ctx.close();
});
