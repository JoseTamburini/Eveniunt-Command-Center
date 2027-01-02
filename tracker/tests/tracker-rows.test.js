'use strict';
// The rows of a list (look B): one state colour per row (done when every character it applies to has it, missing
// otherwise, not counted grey and hatched), the reason written on a row that is not counted, drawn ticks, no pill.
// Real clicks and keys in the built single file. Run: cd tracker && node tests/tracker-rows.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, chars) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 } });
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
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const list = async (page, sid) => {
  await page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
  await page.waitForSelector('#ledger .er');
  await page.waitForTimeout(400);
};
const ROLES = ['ol-r-slab', 'ol-r-out', 'ol-r-locked'];
const role = (page, k) => page.evaluate(([key, all]) => {
  const r = document.querySelector('#page .er[data-k="' + key + '"]');
  return all.filter((x) => r.classList.contains(x)).join();
}, [k, ROLES]);
const tick = (page, k, c) => page.locator('#page .er[data-k="' + k + '"] .tk[data-c="' + c + '"]').click();

test('every row has one state: missing until every character has it, then done, and back', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await list(page, 'mounts');
  const bad = await page.evaluate((all) => [...document.querySelectorAll('#ledger .er')].filter((r) => !r.classList.contains('tr-row') || all.filter((x) => r.classList.contains(x)).length !== 1).length, ROLES);
  assert.equal(bad, 0);
  assert.equal(await page.locator('#ledger.tr-ledger').count(), 1);
  const k = await page.locator('#ledger .er:not(.x)').first().getAttribute('data-k');
  assert.equal(await role(page, k), 'ol-r-out');
  await tick(page, k, 'c1');
  assert.equal(await role(page, k), 'ol-r-out', 'one of two is still missing');
  await tick(page, k, 'c2');
  assert.equal(await role(page, k), 'ol-r-slab');
  await tick(page, k, 'c2');
  assert.equal(await role(page, k), 'ol-r-out');
  const edge = await page.locator('#ledger .er[data-k="' + k + '"]').evaluate((e) => [getComputedStyle(e).backgroundImage, getComputedStyle(e).backgroundSize]);
  assert.ok(edge[0].includes('gradient') && edge[1].startsWith('4px'), 'a 4 px edge: ' + edge);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a row that is not counted is grey and hatched, says why, has no pill, and can be counted from the opened row', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width, 2);
    await list(page, 'mounts');
    assert.equal(await page.locator('#page .pill').count(), 0);
    const row = page.locator('#ledger .er.x').first();
    const k = await row.getAttribute('data-k');
    assert.equal(await role(page, k), 'ol-r-locked');
    assert.ok(await row.evaluate((e) => e.classList.contains('ol-hatch')));
    const why = page.locator('#ledger .er[data-k="' + k + '"] .tr-why');
    assert.ok(await why.isVisible(), 'the reason is shown at ' + width);
    assert.ok((await why.textContent()).startsWith('Not counted'), await why.textContent());
    await page.locator('#ledger .er[data-k="' + k + '"] .c0').click();
    await page.locator('.det[data-det="' + k + '"] [data-x]').click();
    await page.waitForTimeout(300);
    assert.equal(await role(page, k), 'ol-r-out');
    assert.equal(await page.locator('#ledger .er[data-k="' + k + '"] .tr-why').count(), 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a tick is drawn: a square box, filled with the ink when done, in a button at least 40 px high', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  await list(page, 'mounts');
  const k = await page.locator('#ledger .er:not(.x)').first().getAttribute('data-k');
  const look = () => page.locator('#ledger .er[data-k="' + k + '"] .tk').evaluate((b) => {
    const i = b.querySelector('i'), s = getComputedStyle(i), m = getComputedStyle(i, '::before');
    return { h: b.getBoundingClientRect().height, w: i.getBoundingClientRect().width, radius: s.borderTopLeftRadius, fill: s.backgroundColor, content: m.content, ink: getComputedStyle(b.closest('.er').querySelector('.nm')).color };
  });
  let m = await look();
  assert.ok(m.h >= 40 && m.w === 20 && m.radius === '0px', JSON.stringify(m));
  await tick(page, k, 'c1');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(300);
  m = await look();
  assert.equal(m.fill, m.ink, JSON.stringify(m));
  assert.equal(m.content, '""', 'a drawn mark, not a character');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('rows are 44 to 64 px on a computer with eight or more in view, and at least 48 px on a phone', async () => {
  for (const [width, min, max] of [[1440, 44, 64], [360, 48, 120]]) {
    const { ctx, page, errors } = await open(width, width === 360 ? 8 : 2);
    await list(page, 'mounts');
    const h = await page.evaluate(() => [...document.querySelectorAll('#ledger .er')].map((r) => Math.round(r.getBoundingClientRect().height)));
    assert.ok(Math.min(...h) >= min && Math.max(...h) <= max, width + ': ' + Math.min(...h) + ' to ' + Math.max(...h));
    await page.evaluate(() => window.scrollTo(0, document.querySelector('#ledger .er').getBoundingClientRect().top + window.scrollY - 120));
    await page.waitForTimeout(300);
    if (width === 1440) assert.ok(await page.evaluate(() => [...document.querySelectorAll('#ledger .er')].filter((r) => { const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= window.innerHeight; }).length) >= 8);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a level row becomes done when the level reaches the cap, without a redraw of the list', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  await list(page, 'levels');
  const field = page.locator('#ledger .er .lvl').first();
  const k = await field.getAttribute('data-k');
  assert.equal(await role(page, k), 'ol-r-out');
  await field.click();
  await page.keyboard.type('100');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  assert.equal(await role(page, k), 'ol-r-slab');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('rows found by the search have a state too', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page .gh');
  await page.waitForTimeout(600);
  await page.locator('#page .gh .c0').first().click();
  await page.waitForSelector('#page .er');
  const m = await page.evaluate((all) => [...document.querySelectorAll('#page .er')].map((r) => all.filter((x) => r.classList.contains(x)).length), ROLES);
  assert.ok(m.length > 0 && m.every((n) => n === 1), m.join());
  assert.deepEqual(errors, []);
  await ctx.close();
});
