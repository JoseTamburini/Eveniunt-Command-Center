'use strict';
// Fourth outside review of part 2a: the question about two levels never shows or applies an old number; two windows that
// save a level at almost the same moment are asked too; "055" counts as 55; and a row kept on screen only because it was
// being typed in leaves once the typing is finished. Real keys and clicks in the built single file.
// Run: cd tracker && node tests/tracker-review4.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

const ready = (p) => p.waitForFunction(() => window.__tracker && window.__tracker.ST, null, { timeout: 30000 });
const show = async (p, sid) => { await p.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid); await p.waitForTimeout(300); };

async function open(width, height, withOther) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.fill('[data-name="0"]', 'Alba');
  await page.fill('[data-name="1"]', 'Brio');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(900);
  let other = null;
  if (withOther) {
    other = await ctx.newPage();
    other.setDefaultTimeout(8000);
    other.on('pageerror', (e) => errors.push(e.message));
    other.on('dialog', (d) => d.accept());
    await other.goto(URL);
    await ready(other);
    await other.waitForTimeout(1500);
    await page.bringToFront();
  }
  return { ctx, page, other, errors };
}

const field = (p, k, c) => p.locator('.lvl[data-k="' + k + '"][data-c="' + c + '"]');
const saved = (p, k, c) => p.evaluate((a) => window.__tracker.ST.vals[a[1]][a[0]], [k, c]);
const keys = async (p) => [await p.locator('.lvl[data-c="c2"]').nth(0).getAttribute('data-k'), await p.locator('.lvl[data-c="c2"]').nth(1).getAttribute('data-k')];
async function reloaded(p, k, c) {
  await p.waitForTimeout(1500);
  await p.reload();
  await ready(p);
  await p.waitForTimeout(800);
  return saved(p, k, c);
}
// the other window saves a level in another row, or in the row given
async function otherSaves(other, page, k, c, value) {
  await show(other, 'levels');
  await field(other, k, c).fill(value);
  await other.keyboard.press('Tab');
  await page.waitForFunction((a) => String(window.__tracker.ST.vals[a[1]][a[0]]) === a[2], [k, c, value], { timeout: 8000 });
  await page.waitForTimeout(1200);
}

const selectAndType = async (page, text) => { await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(text); };

// this window holds the cursor in a level that was saved as 55; the other window then saves 88 in the same field
async function clash(typed) {
  const x = await open(800, 900, true);
  await show(x.page, 'levels');
  const [k] = await keys(x.page);
  await field(x.page, k, 'c1').fill('55');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(900);
  await field(x.page, k, 'c1').click();
  for (const t of typed) await selectAndType(x.page, t);
  await otherSaves(x.other, x.page, k, 'c1', '88');
  await x.page.bringToFront();
  return Object.assign(x, { k });
}

const asked = (page) => page.waitForSelector('#dlg[open] #lvl-mine', { timeout: 6000 });
const question = (page) => page.locator('#dlg').textContent();

// both windows changed the level and this one is now asking about 78 against 88
async function asking() {
  const x = await clash(['78']);
  await x.page.keyboard.press('Tab');
  await asked(x.page);
  return x;
}
async function third(x, value) {
  await otherSaves(x.other, x.page, x.k, 'c1', value);
  await x.page.bringToFront();
  await x.page.waitForTimeout(300);
}

for (const [name, button, want] of [['keeping', '#dlg[open] [data-close].tr-keep', 99], ['using the typed value', '#lvl-mine', 78]]) {
  test('a third value saved while the question is open is shown before anything is chosen: ' + name, async () => {
    const x = await asking();
    await third(x, '99');
    await asked(x.page);
    const text = await question(x.page);
    assert.ok(text.includes('99') && !text.includes('88'), 'the question shows the newest value: ' + text);
    assert.equal(await saved(x.page, x.k, 'c1'), 99);
    await x.page.click(button);
    await x.page.waitForTimeout(400);
    assert.equal(await x.page.locator('#dlg[open]').count(), 0);
    assert.equal(await reloaded(x.page, x.k, 'c1'), want);
    assert.deepEqual(x.errors, []);
    await x.ctx.close();
  });
}

test('the question goes away when the other window saves the very value that was typed', async () => {
  const x = await asking();
  await third(x, '78');
  assert.equal(await x.page.locator('#dlg[open]').count(), 0);
  assert.equal(await reloaded(x.page, x.k, 'c1'), 78);
  assert.deepEqual(x.errors, []);
  await x.ctx.close();
});

// the other window saves first and this one a moment later, before it has heard about it
for (const [name, button, want] of [['keeping the saved value', '#dlg[open] [data-close].tr-keep', 88], ['using the typed value', '#lvl-mine', 78]]) {
  test('two saves a moment apart ask too, and ' + name + ' gives ' + want, async () => {
    const { ctx, page, other, errors } = await open(800, 900, true);
    await show(page, 'levels');
    await show(other, 'levels');
    const [k] = await keys(page);
    await page.bringToFront();
    await field(page, k, 'c1').fill('55');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(1500);
    await field(page, k, 'c1').click();
    await selectAndType(page, '78');
    await field(other, k, 'c1').fill('88');
    await other.keyboard.press('Tab');
    await page.waitForTimeout(100);
    await page.bringToFront();
    await page.keyboard.press('Tab');
    await asked(page);
    const text = await question(page);
    assert.ok(text.includes('88') && text.includes('78'), text);
    assert.equal(await saved(page, k, 'c1'), 88, 'nothing is overwritten before the answer');
    await page.click(button);
    await page.waitForTimeout(400);
    assert.equal(await reloaded(page, k, 'c1'), want);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('two saves a moment apart in different fields ask nothing and keep both', async () => {
  const { ctx, page, other, errors } = await open(800, 900, true);
  await show(page, 'levels');
  await show(other, 'levels');
  const [k] = await keys(page);
  await page.bringToFront();
  await field(page, k, 'c1').click();
  await page.keyboard.type('78');
  await field(other, k, 'c2').fill('88');
  await other.keyboard.press('Tab');
  await page.waitForTimeout(100);
  await page.bringToFront();
  await page.keyboard.press('Tab');
  await page.waitForTimeout(2500);
  assert.equal(await page.locator('#dlg[open]').count(), 0);
  assert.equal(await reloaded(page, k, 'c1'), 78);
  assert.equal(await saved(page, k, 'c2'), 88);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('055 is 55: putting a level back that way asks nothing and keeps the newer one', async () => {
  const { ctx, page, errors, k } = await clash(['78', '055']);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#dlg[open]').count(), 0);
  assert.equal(await field(page, k, 'c1').inputValue(), '88');
  assert.equal(await reloaded(page, k, 'c1'), 88);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a row kept only because it was typed in leaves once the typing is finished', async () => {
  const { ctx, page, other, errors } = await open(800, 900, true);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c2').fill('100');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(900);
  await page.click('[data-filter="missing"]');
  await page.waitForTimeout(400);
  await field(page, k, 'c2').click();
  await selectAndType(page, '7');
  await selectAndType(page, '100');
  await otherSaves(other, page, k, 'c1', '100');
  await page.bringToFront();
  await page.keyboard.press('Tab');
  await page.waitForTimeout(600);
  assert.equal(await field(page, k, 'c1').count(), 0, 'both are done, so it is not under Missing');
  assert.notEqual(await page.evaluate(() => document.activeElement.tagName), 'BODY', 'the cursor moved on');
  assert.deepEqual(errors, []);
  await ctx.close();
});
