'use strict';
// Sixth outside review of part 2a: after either answer the row leaves or comes back as the filter says, whether or not it
// was kept on screen for the typing; and a question about a value the player has since typed over is withdrawn. Real keys
// and clicks in the built single file. Run: cd tracker && node tests/tracker-review6.test.js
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
// A waiting question is held back only while a level is being typed in. Going to a field and typing the first character
// there is therefore done in one step inside the page: between a click and the first key there is a moment in which the
// question may open over the field, and whether it does would depend on how fast the machine is.
const startTyping = (page, k, c, text) => page.evaluate((a) => {
  const n = document.querySelector('.lvl[data-k="' + a[0] + '"][data-c="' + a[1] + '"]');
  if (document.querySelector('#dlg[open]')) throw new Error('a question is already open');
  n.focus();
  if (document.activeElement !== n) throw new Error('the level did not take the cursor');
  n.value = a[2];
  n.dispatchEvent(new Event('input', { bubbles: true }));
}, [k, c, text]);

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
const dialogs = (page) => page.locator('#dlg[open]').count();
const ticks = (page) => page.evaluate(() => Object.keys(window.__tracker.ST.ticks.c1).sort());
const keep = '#dlg[open] [data-close].tr-keep';

// both windows hold 55; this one types 90, the other saves 60, and a moment later this one presses Enter
async function race() {
  const x = await open(800, 900, true);
  await show(x.page, 'levels');
  await show(x.other, 'levels');
  const [k, k2] = await keys(x.page);
  await x.page.bringToFront();
  await field(x.page, k, 'c1').fill('55');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(1500);
  await field(x.page, k, 'c1').click();
  await selectAndType(x.page, '90');
  await field(x.other, k, 'c1').fill('60');
  await x.other.keyboard.press('Tab');
  await x.page.waitForTimeout(100);
  await x.page.bringToFront();
  await x.page.keyboard.press('Enter');
  return Object.assign(x, { k, k2 });
}

const cursor = (page) => page.evaluate(() => { const a = document.activeElement; return a !== document.body && a.getClientRects().length > 0; });

// character one is done; character two is being typed in while the other window saves another number in the same field
async function filtered(filter, first, typed, theirs, early) {
  const x = await open(800, 900, true);
  await show(x.page, 'levels');
  await show(x.other, 'levels');
  const [k] = await keys(x.page);
  await x.page.bringToFront();
  await field(x.page, k, 'c1').fill('100');
  await x.page.keyboard.press('Tab');
  if (first) { await field(x.page, k, 'c2').fill(first); await x.page.keyboard.press('Tab'); }
  await x.page.waitForTimeout(1500);
  await x.page.click('[data-filter="' + filter + '"]');
  await x.page.waitForTimeout(400);
  await field(x.page, k, 'c2').click();
  await selectAndType(x.page, typed);
  if (early) { // the other window is heard about before the field is left
    await otherSaves(x.other, x.page, k, 'c2', theirs);
    await x.page.bringToFront();
  } else { // both save a moment apart
    await field(x.other, k, 'c2').fill(theirs);
    await x.other.keyboard.press('Tab');
    await x.page.waitForTimeout(100);
    await x.page.bringToFront();
  }
  await x.page.keyboard.press('Tab');
  await asked(x.page);
  return Object.assign(x, { k });
}

for (const [how, early] of [['heard about before leaving the field', true], ['saved a moment apart', false]]) {
  for (const [name, button, value, shown] of [['the typed 100', '#lvl-mine', 100, 0], ['the saved 78', keep, 78, 1]]) {
    test('under Missing, ' + how + ', answered with ' + name + ': the row is ' + (shown ? 'there' : 'gone'), async () => {
      const x = await filtered('missing', '', '100', '78', early);
      await x.page.click(button);
      await x.page.waitForTimeout(700);
      assert.equal(await field(x.page, x.k, 'c2').count(), shown);
      assert.equal(await saved(x.page, x.k, 'c2'), value);
      assert.equal(await cursor(x.page), true, 'the keyboard is on something visible');
      assert.deepEqual(x.errors, []);
      await x.ctx.close();
    });
  }
}

for (const [name, button, value] of [['the typed value', '#lvl-mine', 40], ['the saved value', keep, 60]]) {
  test('under Done, answered with ' + name + ': a row that is no longer done leaves', async () => {
    const x = await filtered('done', '100', '40', '60', false);
    await x.page.click(button);
    await x.page.waitForTimeout(700);
    assert.equal(await field(x.page, x.k, 'c2').count(), 0);
    assert.equal(await saved(x.page, x.k, 'c2'), value);
    assert.equal(await cursor(x.page), true);
    assert.deepEqual(x.errors, []);
    await x.ctx.close();
  });
}

// the question is waiting because another field is being typed in; the player goes back to the first field
async function waiting() {
  const x = await race();
  await field(x.page, x.k2, 'c1').click();
  await x.page.keyboard.type('7');
  await x.page.waitForTimeout(1500);
  return x;
}

test('typing the saved value over it withdraws the waiting question', async () => {
  const x = await waiting();
  await startTyping(x.page, x.k, 'c1', '6');
  await x.page.waitForTimeout(500);
  await x.page.keyboard.type('0');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(1500);
  assert.equal(await dialogs(x.page), 0, 'no question about the value that was typed over');
  assert.equal(await reloaded(x.page, x.k, 'c1'), 60);
  assert.equal(await saved(x.page, x.k2, 'c1'), 7);
  assert.deepEqual(x.errors, []);
  await x.ctx.close();
});

test('only putting the cursor in the field keeps the waiting question', async () => {
  const x = await waiting();
  await field(x.page, x.k, 'c1').click();
  await x.page.keyboard.press('Tab');
  await asked(x.page);
  const text = await question(x.page);
  assert.ok(text.includes('60') && text.includes('90'), text);
  await x.page.click(keep);
  await x.page.waitForTimeout(400);
  assert.equal(await reloaded(x.page, x.k, 'c1'), 60);
  assert.deepEqual(x.errors, []);
  await x.ctx.close();
});
