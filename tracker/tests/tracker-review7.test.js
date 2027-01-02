'use strict';
// Seventh outside review of part 2a: after an answer the keyboard goes back to the very control it was on (Enter on a
// group count must never tick another group), or to something harmless on screen; and a level typed over and then
// redrawn still withdraws the question about the earlier value. Real keys and clicks in the built single file.
// Run: cd tracker && node tests/tracker-review7.test.js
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

const groupKeys = (page, g) => page.evaluate((id) => [...document.querySelectorAll('.lgroup[data-g="' + id + '"] .er')].map((r) => r.dataset.k), g);
const focused = (page) => page.evaluate(() => {
  const a = document.activeElement, r = a.getBoundingClientRect();
  return { gc: a.dataset.gc || '', gk: a.dataset.gk || '', changes: a.matches('[data-gc], .tk'), inView: a !== document.body && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight };
});

// under Missing, character two types 100 in a row of the given group while the other window saves 78 there; this window
// then puts the keyboard on character one's count of that group, which brings up the question
async function onCount(group, finishOthers) {
  const x = await open(800, 900, true);
  await show(x.page, 'levels');
  await show(x.other, 'levels');
  await x.page.bringToFront();
  const all = await groupKeys(x.page, group);
  const k = all[0];
  if (finishOthers) for (const other of all.slice(1)) for (const c of ['c1', 'c2']) await field(x.page, other, c).fill('100');
  await field(x.page, k, 'c1').fill('100');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(1500);
  await x.page.click('[data-filter="missing"]');
  await x.page.waitForTimeout(400);
  await field(x.page, k, 'c2').click();
  await selectAndType(x.page, '100');
  await otherSaves(x.other, x.page, k, 'c2', '78');
  await x.page.bringToFront();
  await x.page.locator('[data-gk="' + group + '"][data-gc="c1"]').click({ button: 'right' });
  await asked(x.page);
  return Object.assign(x, { k, all });
}

for (const [name, button] of [['the typed value', '#lvl-mine'], ['the saved value', keep]]) {
  test('a group count keeps the keyboard after an answer with ' + name + ': Enter ticks that group only', async () => {
    const x = await onCount('levels#6', false);
    await x.page.click(button);
    await x.page.waitForTimeout(700);
    const at = await focused(x.page);
    assert.deepEqual([at.gc, at.gk, at.inView], ['c1', 'levels#6', true]);
    const before = await ticks(x.page);
    await x.page.keyboard.press('Enter');
    await x.page.waitForTimeout(700);
    const added = (await ticks(x.page)).filter((t) => !before.includes(t) && t.startsWith('levels:'));
    assert.ok(added.length > 0 && added.every((t) => x.all.includes(t)), 'ticked: ' + added.join(' '));
    assert.deepEqual(x.errors, []);
    await x.ctx.close();
  });
}

test('when the whole group leaves, the keyboard goes to something on screen that changes nothing', async () => {
  const x = await onCount('levels#6', true);
  await x.page.click('#lvl-mine');
  await x.page.waitForTimeout(700);
  assert.equal(await x.page.locator('[data-gk="levels#6"]').count(), 0, 'the group has left');
  const at = await focused(x.page);
  assert.deepEqual([at.changes, at.inView], [false, true]);
  const before = await ticks(x.page);
  await x.page.keyboard.press('Enter');
  await x.page.waitForTimeout(700);
  assert.deepEqual(await ticks(x.page), before);
  assert.deepEqual(x.errors, []);
  await x.ctx.close();
});

// the question is waiting because another field is being typed in; the player types the saved value over the first one
async function typedOver() {
  const x = await race();
  await field(x.page, x.k2, 'c1').click();
  await x.page.keyboard.type('7');
  await x.page.waitForTimeout(1500);
  await startTyping(x.page, x.k, 'c1', '6');
  await x.page.waitForTimeout(500);
  await x.page.keyboard.type('0');
  return x;
}

const redraws = [
  ['the window is resized', async (x) => { await x.page.setViewportSize({ width: 800, height: 850 }); }],
  ['the other window saves', async (x) => { await field(x.other, x.k2, 'c2').fill('12'); await x.other.keyboard.press('Tab'); await x.page.waitForTimeout(900); await x.page.bringToFront(); }]
];
for (const [name, redraw] of redraws) {
  test('typed over, then ' + name + ' before the field is left: the old question stays withdrawn', async () => {
    const x = await typedOver();
    await redraw(x);
    await x.page.waitForTimeout(900);
    assert.equal(await dialogs(x.page), 0, 'nothing opens over the field');
    await x.page.keyboard.press('Tab');
    await x.page.waitForTimeout(1500);
    assert.equal(await dialogs(x.page), 0, 'no question about the value that was typed over');
    assert.equal(await reloaded(x.page, x.k, 'c1'), 60);
    assert.equal(await saved(x.page, x.k2, 'c1'), 7);
    assert.deepEqual(x.errors, []);
    await x.ctx.close();
  });
}

test('a value put back and redrawn still holds back a question for another field while the cursor is in it', async () => {
  const x = await race();
  await field(x.page, x.k2, 'c1').click();
  await x.page.keyboard.type('7');
  await x.page.keyboard.press('Backspace');
  await x.page.setViewportSize({ width: 800, height: 850 });
  await x.page.waitForTimeout(1500);
  assert.equal(await dialogs(x.page), 0, 'no question while the cursor is in a level being typed in');
  await x.page.keyboard.type('5');
  await x.page.keyboard.press('Tab');
  await asked(x.page);
  assert.equal(await saved(x.page, x.k2, 'c1'), 5);
  await x.page.click(keep);
  await x.page.waitForTimeout(400);
  assert.equal(await reloaded(x.page, x.k, 'c1'), 60);
  assert.deepEqual(x.errors, []);
  await x.ctx.close();
});
