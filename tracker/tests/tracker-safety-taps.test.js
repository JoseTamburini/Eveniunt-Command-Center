'use strict';
// TR-D3: real taps and keys in the built single file; after each one the stored save holds the change.
// (Not covered here, found while writing it: the base build loses the focus of a level field being typed in when another
// window's save arrives. That belongs to the look build, which must fix it; see docs/tracker-move/build-plan-1.md.)
// Run: cd tracker && node tests/tracker-safety-taps.test.js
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
  await page.evaluate(() => { window.__tracker.ST.settings.links = false; }); // so a tick means exactly one tick
  return { ctx, page, errors };
}
const go = (page, sid) => page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
// the Tracker's section of the stored save, after the page has had time to write it
async function stored(page) {
  await page.waitForTimeout(900);
  return page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('eveniunt-command-center', 1);
    r.onsuccess = () => { const q = r.result.transaction('save').objectStore('save').get('main'); q.onsuccess = () => res(q.result.modules.tracker); };
  }));
}
const count = (o, c) => Object.keys((o && o[c]) || {}).length;

const wholeSave = (page) => page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('eveniunt-command-center', 1);
  r.onsuccess = () => {
    const q = r.result.transaction('save').objectStore('save');
    const a = q.get('main'), b = q.get('main-rev');
    b.onsuccess = () => res(JSON.stringify({ rev: b.result, doc: a.result }));
  };
}));

for (const width of [1440, 360]) {
  test('TR-D3 at ' + width + ': tick, clear, does-not-apply (right click and press-and-hold), and the save holds each', async () => {
    const { ctx, page, errors } = await openTracker(width);
    await go(page, 'mounts');
    const row = page.locator('.er:not(.x)').first();
    const box = row.locator('.tk[data-c="c1"]');
    const key = await row.getAttribute('data-k');
    await box.click();
    let s = await stored(page);
    assert.deepEqual(Object.keys(s.ticks.c1), [key], 'the tick is saved');
    assert.equal(count(s.ticks, 'c2'), 0, 'the other character is untouched');
    await box.click();
    s = await stored(page);
    assert.equal(count(s.ticks, 'c1'), 0, 'a second click clears it');
    await box.click({ button: 'right' });
    s = await stored(page);
    assert.deepEqual(Object.keys(s.excl.c1), [key], 'right click saves does not apply');
    assert.equal(count(s.ticks, 'c1'), 0);
    await box.click({ button: 'right' });
    s = await stored(page);
    assert.equal(count(s.excl, 'c1'), 0, 'a second right click clears it');
    await box.dispatchEvent('pointerdown', { pointerType: 'touch', bubbles: true });
    await page.waitForTimeout(700);
    await box.dispatchEvent('pointerup', { pointerType: 'touch', bubbles: true });
    await box.click();
    s = await stored(page);
    assert.deepEqual(Object.keys(s.excl.c1), [key], 'press and hold saves does not apply');
    assert.equal(count(s.ticks, 'c1'), 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('TR-D3 at ' + width + ': a group tick, its clearing and Undo through the status line, and a typed level then Tab, are saved', async () => {
    const { ctx, page, errors } = await openTracker(width);
    await go(page, 'emotes');
    const g = page.locator('.lgroup').first();
    const n = await g.locator('.er:not(.x)').count();
    assert.ok(n >= 2, 'the group has rows');
    await g.locator('.gh .c[data-gc="c1"]').click();
    let s = await stored(page);
    assert.equal(count(s.ticks, 'c1'), n, 'the group tick is saved');
    assert.equal(count(s.ticks, 'c2'), 0);
    await g.locator('.gh .c[data-gc="c1"]').click();
    s = await stored(page);
    assert.equal(count(s.ticks, 'c1'), 0, 'clearing the group is saved');
    await page.waitForSelector('#toast .toast-btn');
    await page.click('#toast .toast-btn');
    s = await stored(page);
    assert.equal(count(s.ticks, 'c1'), n, 'Undo puts the ticks back, and the save holds them');
    await go(page, 'levels');
    const lv = page.locator('.lvl[data-c="c1"]').first();
    await lv.click();
    await lv.fill('100');
    await page.keyboard.press('Tab');
    s = await stored(page);
    assert.deepEqual(Object.values(s.vals.c1), [100], 'the typed level is saved when Tab leaves the field');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('TR-D3 at ' + width + ': one Live tick is kept on this device and does not write the save', async () => {
    const { ctx, page, errors } = await openTracker(width);
    await page.evaluate(() => window.__tracker.setView('dailies'));
    const cell = page.locator('[data-dl$="|mini-cactpot"]').first();
    await cell.waitFor();
    await page.waitForTimeout(600);
    const before = await wholeSave(page);
    assert.equal(await page.evaluate(() => localStorage.getItem('eveniunt-tracker-dailies')), null, 'nothing kept yet');
    await cell.click();
    await page.waitForTimeout(900);
    assert.match(await cell.textContent(), /1\/3/);
    const kept = await page.evaluate(() => localStorage.getItem('eveniunt-tracker-dailies'));
    assert.ok(kept && Object.keys(JSON.parse(kept)).length > 0, 'the device record of dailies holds the tick');
    assert.equal(await wholeSave(page), before, 'the save is identical');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
