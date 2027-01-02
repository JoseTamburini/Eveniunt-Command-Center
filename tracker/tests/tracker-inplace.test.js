'use strict';
// What is on screen stays right after a change, without redrawing the list (look B): level rows and their opened row,
// the keyboard focus, chapter and expansion counts, and the Overview after an Undo. Real clicks and keys.
// Run: cd tracker && node tests/tracker-inplace.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(sid) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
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
  await page.waitForTimeout(6500);
  if (sid) await show(page, sid);
  return { ctx, page, errors };
}
async function show(page, sid) {
  await page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
  await page.waitForSelector('#ledger .er');
  await page.waitForTimeout(400);
}
const firstKey = (page) => page.locator('#ledger .er:not(.x)').first().getAttribute('data-k');
const openRow = async (page, k) => { await page.locator('#ledger .er[data-k="' + k + '"] .c0').click(); await page.waitForSelector('.det[data-det="' + k + '"]'); };
const rowState = (page, k) => page.evaluate((key) => {
  const r = document.querySelector('#ledger .er[data-k="' + key + '"]'), d = r.nextElementSibling;
  return { x: r.classList.contains('x'), why: !!r.querySelector('.tr-why'), status: /Not counted: you marked it/.test(d.textContent), button: d.querySelector('[data-x]').textContent, back: !!d.querySelector('[data-xauto]') };
}, k);
const focused = (page) => page.evaluate(() => { const a = document.activeElement; return [a.tagName, a.getAttribute('data-k') || a.getAttribute('data-x') || a.getAttribute('data-xauto'), a.getAttribute('data-c'), a.hasAttribute('data-x')]; });

test('a level row and its opened row say the new status at once, and back again', async () => {
  const { ctx, page, errors } = await open('levels');
  const k = await firstKey(page);
  await openRow(page, k);
  const before = await rowState(page, k);
  await page.locator('.det[data-det="' + k + '"] [data-x]').click();
  await page.waitForTimeout(300);
  assert.deepEqual(await rowState(page, k), { x: true, why: true, status: true, button: 'Count it anyway', back: true });
  assert.equal(await page.locator('#ledger .er[data-k="' + k + '"] .lvl').count(), 2, 'the fields are still there');
  await page.locator('.det[data-det="' + k + '"] [data-xauto]').click();
  await page.waitForTimeout(300);
  assert.deepEqual(await rowState(page, k), before);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the keyboard stays on the box or button that was pressed', async () => {
  const { ctx, page, errors } = await open('mounts');
  const k = await firstKey(page);
  const box = page.locator('#ledger .er[data-k="' + k + '"] .tk[data-c="c2"]');
  await box.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  assert.equal(await box.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await focused(page), ['BUTTON', k, 'c2', false]);
  await openRow(page, k);
  await page.locator('.det[data-det="' + k + '"] [data-x]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.deepEqual(await focused(page), ['BUTTON', k, null, true]);
  await page.locator('.det[data-det="' + k + '"] [data-xauto]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.deepEqual(await focused(page), ['BUTTON', k, null, true], 'the button that went away hands over to the status button');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a chapter count and its description follow a tick', async () => {
  const { ctx, page, errors } = await open('mounts');
  const cell = page.locator('#ledger .gh [data-gc="c1"]').first();
  const total = (await cell.textContent()).split('/')[1];
  await page.locator('#ledger .lgroup').first().locator('.er:not(.x) .tk[data-c="c1"]').first().click();
  await page.waitForTimeout(300);
  assert.equal(await cell.textContent(), '1/' + total);
  assert.ok((await cell.getAttribute('title')).includes(': 1 of ' + total + '.'), await cell.getAttribute('title'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an expansion heading follows a tick', async () => {
  const { ctx, page, errors } = await open();
  const sid = await page.evaluate(() => window.__tracker.IDX.sections.find((s) => s.groups.filter((g) => g.xp && g.xp === s.groups[0].xp).length > 1).id);
  await show(page, sid);
  const cell = page.locator('#ledger .gx .c').first();
  const before = await cell.textContent();
  assert.ok(before.startsWith('0/'), before);
  await page.locator('#ledger .gx + .lgroup .er:not(.x) .tk[data-c="c1"]').first().click();
  await page.waitForTimeout(300);
  const after = await cell.textContent();
  assert.ok(Number(after.split('/')[0]) >= 1 && after.split('/')[1] === before.split('/')[1], before + ' -> ' + after);
  assert.ok((await cell.getAttribute('title')).includes(': ' + after.split('/')[0] + ' of '), await cell.getAttribute('title'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Undo pressed on the Overview updates the Overview', async () => {
  const { ctx, page, errors } = await open('mounts');
  const head = page.locator('#ledger .gh [data-gc="c2"]').first();
  const count = () => page.evaluate(() => Object.keys(window.__tracker.ST.ticks.c2).length);
  await head.click();
  await page.waitForTimeout(300);
  const ticks = await count();
  await head.click();
  await page.waitForTimeout(300);
  assert.match(await page.textContent('#toast'), /ticks cleared/);
  await page.evaluate(() => window.__tracker.setView('home'));
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(400);
  const figures = () => page.evaluate(() => [...document.querySelectorAll('.ov-table .ov-ledger .c')].map((c) => c.textContent).join(' '));
  const cleared = await figures();
  await page.click('#toast .toast-btn');
  await page.waitForTimeout(500);
  assert.ok((await count()) >= 20 && ticks >= 20, 'the ticks are back');
  assert.notEqual(await figures(), cleared);
  assert.deepEqual(errors, []);
  await ctx.close();
});
