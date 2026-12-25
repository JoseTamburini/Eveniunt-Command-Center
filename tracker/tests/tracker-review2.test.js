'use strict';
// Second outside review of part 2a: (1) a level typed before the screen redraws is saved when the field is left or on Enter,
// and only what was typed is ever saved that way; (2) focus in the phone's Index sheet stays on the same control after
// another window saves; (3) a redraw never stores a new one-character choice; (4) what is visible over the sheet is what a
// click reaches. Real keys and clicks in the built single file. Run: cd tracker && node tests/tracker-review2.test.js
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

const redraws = [
  ['the screen narrows past 700 px', { width: 700, height: 900 }],
  ['only the height of the screen changes', { width: 701, height: 800 }]
];
for (const [name, size] of redraws) {
  test('a typed level is saved by Tab and survives a reload after ' + name, async () => {
    const { ctx, page, errors } = await open(701, 900, false);
    await show(page, 'levels');
    const [k] = await keys(page);
    await field(page, k, 'c2').click();
    await page.keyboard.type('95');
    await page.setViewportSize(size);
    await page.waitForTimeout(900);
    assert.equal(await saved(page, k, 'c2'), undefined, 'the redraw itself saves nothing');
    await page.keyboard.press('Tab');
    assert.equal(await saved(page, k, 'c2'), 95, 'Tab saves it');
    assert.equal(await reloaded(page, k, 'c2'), 95, 'it is still there after a reload');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('an existing level edited while another window saves a different row is saved by Tab', async () => {
  const { ctx, page, other, errors } = await open(701, 900, true);
  await show(page, 'levels');
  const [k, k2] = await keys(page);
  await field(page, k, 'c2').fill('55');
  await page.keyboard.press('Tab');
  await field(page, k, 'c2').fill('');
  await field(page, k, 'c2').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('78');
  await page.waitForTimeout(600);
  await otherSaves(other, page, k2, 'c2', '12');
  await page.bringToFront();
  await page.keyboard.press('Tab');
  assert.equal(await saved(page, k, 'c2'), 78, 'the edit is saved');
  assert.equal(await reloaded(page, k, 'c2'), 78, 'it is still there after a reload');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Enter after a redraw saves the typed level', async () => {
  const { ctx, page, errors } = await open(701, 900, false);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c2').click();
  await page.keyboard.type('42');
  await page.setViewportSize({ width: 701, height: 800 });
  await page.waitForTimeout(900);
  await page.keyboard.press('Enter');
  assert.equal(await saved(page, k, 'c2'), 42);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a level field nobody typed in shows the newer value from another window and never writes the old one back', async () => {
  const { ctx, page, other, errors } = await open(701, 900, true);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c2').fill('10');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(900);
  await field(page, k, 'c2').click();
  await otherSaves(other, page, k, 'c2', '30');
  await page.bringToFront();
  assert.equal(await field(page, k, 'c2').inputValue(), '30', 'the field shows what is saved now');
  await page.keyboard.press('Tab');
  assert.equal(await saved(page, k, 'c2'), 30, 'leaving the field changes nothing');
  assert.equal(await reloaded(page, k, 'c2'), 30);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('focus in the Index sheet stays on the same folder when another window saves and a closed folder opens again', async () => {
  const { ctx, page, other, errors } = await open(360, 800, true);
  await show(page, 'mounts');
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  await page.locator('#tr-sheet details[open] > summary').filter({ hasText: 'Collections' }).click();
  await page.waitForTimeout(300);
  const name = () => page.evaluate(() => { const a = document.activeElement; return ((a.querySelector('.nm') || a).textContent || '').trim(); });
  for (let i = 0; i < 80; i++) { await page.keyboard.press('Tab'); if (/Gold Saucer/.test(await name())) break; }
  const before = await name();
  assert.match(before, /Gold Saucer/);
  await show(other, 'levels');
  await other.locator('.lvl').first().fill('50');
  await other.keyboard.press('Tab');
  await page.waitForTimeout(1800);
  assert.equal(await name(), before, 'the same control still has focus');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a redraw while typing shows the other character without storing that as the choice on this device', async () => {
  const { ctx, page, errors } = await open(701, 900, false);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c2').click();
  await page.keyboard.type('9');
  const stored = () => page.evaluate(() => Object.keys(localStorage).sort().map((n) => n + '=' + localStorage.getItem(n)).filter((s) => s.includes('"ui"')).join());
  await page.waitForTimeout(900);
  const before = await stored();
  await page.setViewportSize({ width: 700, height: 900 });
  await page.waitForTimeout(1500);
  assert.equal(await field(page, k, 'c2').isVisible(), true, 'the second character is shown');
  assert.equal(await stored(), before, 'the device record is unchanged');
  await page.click('#charbar button[data-solo="c2"]');
  assert.equal((await stored()).includes('"solo":"c2"'), true, 'a real choice is still stored');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with the Index sheet open, a click where Undo was reaches only what is visible there', async () => {
  const { ctx, page, errors } = await open(320, 700, false);
  await page.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'orchestrion'); });
  await page.waitForSelector('.gh .c[data-gc="c1"]');
  await page.locator('.gh .c[data-gc="c1"]').first().click();
  await page.locator('.gh .c[data-gc="c1"]').first().click();
  await page.waitForSelector('#toast .toast-btn');
  const box = await page.locator('#toast .toast-btn').boundingBox();
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  const top = await page.evaluate((b) => {
    const t = document.querySelector('#toast'), r = t.getBoundingClientRect(), was = t.inert;
    t.inert = false; // an inert layer is skipped by hit testing: lift it to read what is painted on top
    const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    const covered = [[r.left + 8, r.top + 8], [r.left + r.width / 2, r.top + r.height / 2]].every((p) => !!document.elementFromPoint(p[0], p[1]).closest('#tr-sheet, #tr-scrim'));
    t.inert = was;
    return { sheet: !!e.closest('#tr-sheet, #tr-scrim'), covered };
  }, box);
  assert.deepEqual(top, { sheet: true, covered: true }, 'the sheet is drawn over the status line');
  assert.deepEqual(errors, []);
  await ctx.close();
});
