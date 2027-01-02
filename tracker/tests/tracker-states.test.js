'use strict';
// The opened row (look B): one line per character with its state in words and a "Does not apply" button, the same mark
// as press and hold, with Undo. Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-states.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, chars, sid) {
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
  await page.waitForTimeout(6500);
  await page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
  await page.waitForSelector('#ledger .er');
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}
const firstKey = (page) => page.locator('#ledger .er:not(.x)').first().getAttribute('data-k');
const openRow = async (page, k) => { await page.locator('#ledger .er[data-k="' + k + '"] .c0').click(); await page.waitForSelector('.det[data-det="' + k + '"] .tr-states'); };
const words = (page, k) => page.evaluate((key) => [...document.querySelectorAll('.det[data-det="' + key + '"] .tr-states li')].map((li) => li.querySelector('.tr-st-word').textContent), k);
const naBtn = (page, k, c) => page.locator('.det[data-det="' + k + '"] [data-na][data-c="' + c + '"]');
const marks = (page, k) => page.evaluate((key) => ({ ticks: ['c1', 'c2'].map((c) => !!window.__tracker.ST.ticks[c][key]), excl: ['c1', 'c2'].map((c) => !!window.__tracker.ST.excl[c][key]) }), k);
const box = (page, k, c) => page.locator('#ledger .er[data-k="' + k + '"] .tk[data-c="' + c + '"]');

test('the opened row says the state of each character in words, and follows a tick in another column', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width, 2, 'mounts');
    const k = await firstKey(page);
    await openRow(page, k);
    assert.deepEqual(await words(page, k), ['Missing', 'Missing']);
    assert.ok(!(await page.locator('.det[data-det="' + k + '"]').textContent()).includes('Does not apply to:'));
    if (width === 360) { await page.click('#charbar button[data-solo="c2"]'); await page.waitForTimeout(500); }
    await box(page, k, 'c2').click();
    await page.waitForTimeout(300);
    assert.deepEqual(await words(page, k), ['Missing', 'Done']);
    assert.equal(await naBtn(page, k, 'c2').count(), 0, 'a finished character has no button: nothing can hide its tick');
    assert.equal(await naBtn(page, k, 'c1').count(), 1);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('the button makes the same mark as press and hold, can be undone, and keeps the keyboard on it', async () => {
  const { ctx, page, errors } = await open(1440, 2, 'mounts');
  const k = await firstKey(page);
  await openRow(page, k);
  await naBtn(page, k, 'c1').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.deepEqual(await marks(page, k), { ticks: [false, false], excl: [true, false] });
  assert.deepEqual(await words(page, k), ['Does not apply: marked by you', 'Missing']);
  assert.ok((await box(page, k, 'c1').getAttribute('class')).includes('na'));
  assert.equal(await naBtn(page, k, 'c1').textContent(), 'Applies again');
  assert.ok(await naBtn(page, k, 'c1').evaluate((b) => document.activeElement === b), 'focus kept');
  await page.click('#toast .toast-btn');
  await page.waitForTimeout(300);
  assert.deepEqual(await marks(page, k), { ticks: [false, false], excl: [false, false] });
  assert.deepEqual(await words(page, k), ['Missing', 'Missing']);
  await box(page, k, 'c1').click({ button: 'right' });
  await page.waitForTimeout(300);
  assert.deepEqual((await words(page, k))[0], 'Does not apply: marked by you');
  await naBtn(page, k, 'c1').click();
  await page.waitForTimeout(300);
  assert.deepEqual(await marks(page, k), { ticks: [false, false], excl: [false, false] });
  await page.click('#toast .toast-btn');
  await page.waitForTimeout(300);
  assert.deepEqual((await marks(page, k)).excl, [true, false], 'Undo puts the mark back');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a level row says the level, follows what is typed, and can be marked too', async () => {
  const { ctx, page, errors } = await open(1440, 2, 'levels');
  const k = await page.locator('#ledger .er').first().getAttribute('data-k');
  await openRow(page, k);
  assert.deepEqual(await words(page, k), ['Missing', 'Missing']);
  const field = (c) => page.locator('#ledger .er[data-k="' + k + '"] .lvl[data-c="' + c + '"]');
  await field('c1').fill('87');
  await field('c1').press('Tab');
  await page.waitForTimeout(400);
  assert.deepEqual(await words(page, k), ['Missing, level 87', 'Missing']);
  assert.ok(await field('c2').evaluate((f) => document.activeElement === f), 'the cursor moved on to the next field');
  await field('c2').fill('100');
  await field('c2').press('Enter');
  await page.waitForTimeout(400);
  assert.deepEqual(await words(page, k), ['Missing, level 87', 'Done, level 100']);
  await naBtn(page, k, 'c1').click();
  await page.waitForTimeout(400);
  assert.equal((await words(page, k))[0], 'Does not apply: marked by you');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an entry closed to a character by the game has its reason and no button', async () => {
  const { ctx, page, errors } = await open(1440, 2, 'mounts');
  const hit = await page.evaluate(() => {
    const t = window.__tracker;
    for (const s of t.IDX.sections) for (const g of s.groups) for (const k of g.keys) {
      const e = t.IDX.byKey.get(k).e;
      if (e.city) { const other = ['lim', 'gri', 'uld'].find((c) => c !== e.city); return { sid: s.id, k, other }; }
    }
    return null;
  });
  assert.ok(hit, 'the data has an entry tied to a starting city');
  await page.evaluate((h) => { const t = window.__tracker; t.ST.chars[0].city = h.other; t.setView('sec', h.sid); t.openAll(); }, hit);
  await page.waitForSelector('#ledger .er[data-k="' + hit.k + '"]');
  await openRow(page, hit.k);
  assert.ok((await words(page, hit.k))[0].startsWith('Does not apply: another starting city'), (await words(page, hit.k))[0]);
  assert.equal(await naBtn(page, hit.k, 'c1').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the buttons of the opened row are links of a comfortable size, with eight characters on a phone too', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width, 8, 'mounts');
    const k = await firstKey(page);
    await openRow(page, k);
    assert.equal(await page.locator('.det[data-det="' + k + '"] .tr-states li').count(), 8);
    const bad = await page.evaluate(([key, min]) => [...document.querySelectorAll('.det[data-det="' + key + '"] button')].filter((b) => !b.classList.contains('ol-btn-q') || b.getBoundingClientRect().height < min).map((b) => b.textContent), [k, width === 360 ? 40 : 36]);
    assert.deepEqual(bad, []);
    if (width === 360) {
      const lines = await page.evaluate((key) => [...document.querySelectorAll('.det[data-det="' + key + '"] .tr-states li')].map((li) => { const r = li.getBoundingClientRect(), b = li.querySelector('button').getBoundingClientRect(), w = li.querySelector('.tr-st-word').getBoundingClientRect(); return { h: Math.round(r.height), beside: b.left >= w.left && b.top < w.bottom }; }), k);
      assert.ok(lines.every((l) => l.h <= 52 && l.beside), 'a button beside each state: ' + JSON.stringify(lines[0]));
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});
