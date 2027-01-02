'use strict';
// Third outside review of part 2a: a level that was typed and put back never overwrites a newer one; when this window and
// another both changed the same level the player is asked which to keep; a row being typed in stays on screen although a
// filter no longer matches it; and the focused control in the phone's Index sheet is in view after a redraw.
// Real keys and clicks in the built single file. Run: cd tracker && node tests/tracker-review3.test.js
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

test('a level typed and then put back never overwrites the newer one from another window', async () => {
  const { ctx, page, errors, k } = await clash(['78', '55']);
  assert.equal(await field(page, k, 'c1').inputValue(), '88', 'the field shows what is saved now');
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('#dlg[open]').count(), 0, 'nothing to ask');
  assert.equal(await reloaded(page, k, 'c1'), 88);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the same after the redraw: put back to the old value, the newer one still stays', async () => {
  const { ctx, page, errors, k } = await clash(['78']);
  await selectAndType(page, '55');
  await page.keyboard.press('Tab');
  assert.equal(await field(page, k, 'c1').inputValue(), '88');
  assert.equal(await reloaded(page, k, 'c1'), 88);
  assert.deepEqual(errors, []);
  await ctx.close();
});

const answers = [
  ['keeping the saved value', async (page) => page.click('#dlg[open] [data-close].tr-keep'), 88],
  ['using the typed value', async (page) => page.click('#lvl-mine'), 78],
  ['closing the question', async (page) => page.keyboard.press('Escape'), 88]
];
for (const [name, answer, want] of answers) {
  test('both windows changed the level: the player is asked, and ' + name + ' gives ' + want, async () => {
    const { ctx, page, errors, k } = await clash(['78']);
    await page.keyboard.press('Tab');
    await page.waitForSelector('#dlg[open] #lvl-mine', { timeout: 4000 });
    assert.equal(await saved(page, k, 'c1'), 88, 'nothing is overwritten before the answer');
    const text = await page.locator('#dlg').textContent();
    assert.ok(text.includes('Alba') && text.includes('78') && text.includes('88'), 'it names the character and both values: ' + text);
    await answer(page);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#dlg[open]').count(), 0);
    assert.equal(await field(page, k, 'c1').inputValue(), String(want), 'the field shows the outcome');
    assert.equal(await reloaded(page, k, 'c1'), want);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('a row that stops matching the filter while it is typed in stays, and the typing can be finished', async () => {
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
  await otherSaves(other, page, k, 'c1', '100');
  await page.bringToFront();
  assert.equal(await field(page, k, 'c2').count(), 1, 'the row is still there');
  assert.equal(await saved(page, k, 'c2'), 100, 'nothing is saved yet');
  await page.keyboard.type('8');
  await page.keyboard.press('Tab');
  assert.equal(await reloaded(page, k, 'c2'), 78);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the focused folder in the Index sheet is in view after a redraw', async () => {
  const { ctx, page, other, errors } = await open(360, 800, true);
  await show(page, 'mounts');
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  await page.locator('#tr-sheet details[open] > summary').filter({ hasText: 'Collections' }).click();
  await page.waitForTimeout(300);
  for (let i = 0; i < 80; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement.tagName === 'SUMMARY' && document.activeElement.textContent.includes('Gold Saucer'))) break; }
  await show(other, 'levels');
  await other.locator('.lvl').first().fill('50');
  await other.keyboard.press('Tab');
  await page.waitForTimeout(1800);
  const at = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { name: document.activeElement.textContent.includes('Gold Saucer'), top: r.top >= 0, bottom: r.bottom <= innerHeight + 1 }; });
  assert.deepEqual(at, { name: true, top: true, bottom: true });
  assert.deepEqual(errors, []);
  await ctx.close();
});
