'use strict';
// Outside review of part 2a, fixes S1 to S4 and O2: a level field or the find box keeps its place across the 700/701 px
// breakpoint and a height-only resize, and the phone's Index sheet is a real modal (the page behind it cannot be reached,
// Tab stays on visible controls, focus survives a redraw, the sheet opens at its top). Real keys and clicks in the built
// single file. Run: cd tracker && node tests/tracker-sheet-focus.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');
const NAMES = ['Alba Eveniunt', 'Brio Eveniunt'];

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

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
  for (let i = 0; i < 2; i++) await page.fill(`[data-name="${i}"]`, NAMES[i]);
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(900);
  let other = null;
  if (withOther) {
    other = await ctx.newPage();
    other.on('pageerror', (e) => errors.push(e.message));
    other.on('dialog', (d) => d.accept());
    await other.goto(URL);
    await other.waitForSelector('.page');
    await other.evaluate(() => { window.__tracker.ST.settings.links = false; });
    await page.bringToFront();
  }
  return { ctx, page, other, errors };
}
const show = (p, sid) => p.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
const active = (page) => page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, id: a.id, cls: a.className, value: a.value === undefined ? null : a.value, shown: a.offsetParent !== null, c: a.dataset ? a.dataset.c || null : null, start: a.selectionStart, end: a.selectionEnd }; });

test('S1: the level field of the second character keeps the cursor when the screen narrows past 700 px', async () => {
  const { ctx, page, errors } = await open(701, 900, false);
  await show(page, 'levels');
  const mine = page.locator('.lvl[data-c="c2"]').first();
  const key = await mine.getAttribute('data-k');
  await mine.click();
  await page.keyboard.type('9');
  await page.setViewportSize({ width: 700, height: 900 });
  await page.waitForTimeout(800);
  const a = await active(page);
  assert.deepEqual([a.cls.split(' ').includes('lvl'), a.c, a.shown, a.value], [true, 'c2', true, '9'], 'the cursor is still in the level field of the second character, which is shown');
  assert.equal(await page.evaluate((k) => window.__tracker.ST.vals.c2[k] === undefined, key), true, 'a half-typed number is not saved by the redraw');
  await page.keyboard.type('5');
  assert.equal((await active(page)).value, '95', 'typing goes on in the same field');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate((k) => window.__tracker.ST.vals.c2[k], key), 95, 'Tab saves the whole typed number');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('S4: a selection in the find box survives a resize that changes only the height', async () => {
  const { ctx, page, errors } = await open(800, 900, false);
  await show(page, 'mounts');
  await page.click('#find');
  await page.keyboard.type('choco');
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('#find').setSelectionRange(1, 3));
  await page.setViewportSize({ width: 800, height: 700 });
  await page.waitForTimeout(800);
  const a = await active(page);
  assert.deepEqual([a.id, a.value, a.start, a.end], ['find', 'choco', 1, 3], 'the find box keeps its text and its selection');
  assert.deepEqual(errors, []);
  await ctx.close();
});

async function undoOutstanding(page) {
  await page.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'orchestrion'); });
  await page.waitForSelector('.gh .c[data-gc="c1"]');
  await page.locator('.gh .c[data-gc="c1"]').first().click();
  await page.locator('.gh .c[data-gc="c1"]').first().click();
  await page.waitForSelector('#toast .toast-btn');
}

test('S2: while the Index sheet is open the page behind it, the bottom bar and the status line cannot be reached', async () => {
  const { ctx, page, errors } = await open(360, 700, false);
  await undoOutstanding(page);
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  const behind = () => page.evaluate(() => ['header', '.shell', '.foot', '#bottombar', '#toast'].map((s) => document.querySelector(s).inert));
  assert.deepEqual(await behind(), [true, true, true, true, true], 'header, page, footer, bottom bar and status line are all inert while the sheet is open');
  assert.equal(await page.evaluate(() => { const u = document.querySelector('.toast-btn'); const r = u.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === u; }), false, 'a tap where Undo is does not reach Undo');
  await page.keyboard.press('Escape');
  assert.deepEqual(await behind(), [false, false, false, false, false], 'closing the sheet gives the page back');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('S3: Tab and Shift+Tab inside the sheet visit only controls that are shown, and keep going round', async () => {
  const { ctx, page, errors } = await open(360, 700, false);
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  const seen = [];
  for (let i = 0; i < 200; i++) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => { const a = document.activeElement, sh = document.querySelector('#tr-sheet'); const d = (a.tagName === 'SUMMARY' ? a.parentNode.parentNode : a.parentNode).closest('details:not([open])'); return { inside: sh.contains(a), shown: a.offsetParent !== null && !d, name: (a.textContent || '').trim().slice(0, 20) }; }));
    if (i > 0 && seen[i].name === 'Close') break;
  }
  assert.ok(seen.every((x) => x.inside), 'Tab never leaves the sheet');
  assert.ok(seen.every((x) => x.shown), 'Tab never lands on a control inside a closed folder: ' + JSON.stringify(seen.filter((x) => !x.shown).slice(0, 3)));
  const names = seen.map((x) => x.name);
  assert.ok(names.includes('Close'), 'the cycle comes round to Close again');
  await page.keyboard.press('Shift+Tab');
  const back = await page.evaluate(() => { const a = document.activeElement; const d = (a.tagName === 'SUMMARY' ? a.parentNode.parentNode : a.parentNode).closest('details:not([open])'); return a.offsetParent !== null && !d; });
  assert.equal(back, true, 'Shift+Tab also lands on a shown control');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('S3: focus on a folder in the sheet stays there when another window saves and the sheet is redrawn', async () => {
  const { ctx, page, other, errors } = await open(360, 700, true);
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const before = await page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, text: (a.textContent || '').trim().slice(0, 24) }; });
  assert.notEqual(before.tag, 'BODY');
  await show(other, 'mounts');
  await other.locator('.er:not(.x)').first().locator('.tk[data-c="c1"]').click();
  await page.waitForFunction(() => Object.keys(window.__tracker.ST.ticks.c1).length > 0, null, { timeout: 8000 });
  await page.waitForTimeout(1200);
  const after = await page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, text: (a.textContent || '').trim().slice(0, 24), inside: document.querySelector('#tr-sheet').contains(a) }; });
  assert.deepEqual([after.tag, after.text, after.inside], [before.tag, before.text, true], 'the same control in the sheet still has focus');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('O2: the sheet opens at its top with Close in view, even after it was scrolled and closed', async () => {
  const { ctx, page, errors } = await open(360, 600, false);
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  await page.evaluate(() => { document.querySelector('#tr-sheet').scrollTop = 900; });
  assert.ok(await page.evaluate(() => document.querySelector('#tr-sheet').scrollTop) > 100, 'the sheet scrolled');
  await page.keyboard.press('Escape');
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  const m = await page.evaluate(() => ({ top: document.querySelector('#tr-sheet').scrollTop, closeY: Math.round(document.querySelector('#tr-sheet .tr-close').getBoundingClientRect().top), focus: document.activeElement.className.includes('tr-close') }));
  assert.deepEqual([m.top, m.closeY >= 0, m.focus], [0, true, true], 'scrolled to the top, Close in view and focused');
  assert.deepEqual(errors, []);
  await ctx.close();
});
