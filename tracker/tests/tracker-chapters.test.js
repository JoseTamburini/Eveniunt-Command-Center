'use strict';
// The groups of a list as numbered chapters (look B): a Roman numeral, a serif title in a heading, the counts at the right
// under their column heads, closed chapters lower than open ones; expansion headings are a quiet line. Real clicks and
// keys in the built single file. Run: cd tracker && node tests/tracker-chapters.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, chars) {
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
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const list = async (page, sid) => {
  await page.evaluate((s) => window.__tracker.setView('sec', s), sid);
  await page.waitForSelector('#ledger .gh');
  await page.waitForTimeout(400);
};
const chapters = (page) => page.evaluate(() => {
  const lh = [...document.querySelectorAll('#lh .c')].filter((c) => c.getBoundingClientRect().width > 0).map((c) => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; });
  return [...document.querySelectorAll('#ledger .lgroup')].map((g) => {
    const h = g.querySelector('.gh'), box = h.getBoundingClientRect(), num = h.querySelector('.ol-num'), t = h.querySelector('h2 .t');
    const counts = [...h.querySelectorAll(':scope > .c')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => c.getBoundingClientRect());
    const n = num && num.getBoundingClientRect(), title = t && t.getBoundingClientRect();
    return {
      chapter: h.classList.contains('ol-chap'), closed: h.classList.contains('ol-closed'), folded: g.classList.contains('folded'), num: num ? num.textContent.trim() : '',
      title: t ? t.textContent : '', serif: t ? getComputedStyle(t).fontFamily : '', height: box.height, texts: [...h.querySelectorAll(':scope > .c')].map((c) => c.textContent),
      aligned: (innerWidth <= 700 && !lh.length) || counts.length === lh.length && counts.every((r, i) => Math.abs(r.left + r.width / 2 - lh[i]) <= 1),
      tall: counts.every((r) => r.height >= 40), shown: counts.length,
      numIn: !!n && n.left >= box.left - 0.5 && n.right <= box.right + 0.5,
      clear: !!title && !!counts.length && (title.right <= counts[0].left + 0.5 || title.bottom <= counts[0].top + 0.5) && title.width >= 40 && title.height <= 48
    };
  });
});
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

test('on a computer each group is a numbered chapter with its counts under the column heads', async () => {
  for (const n of [2, 8]) {
    const { ctx, page, errors } = await open(1440, n);
    await list(page, 'mounts');
    const c = await chapters(page);
    assert.ok(c.length > 3);
    assert.ok(c.every((x) => x.chapter && x.closed && x.folded), 'every group is a closed chapter');
    assert.deepEqual(c.map((x) => x.num), ROMAN.slice(0, c.length));
    assert.ok(c.every((x) => x.title && /Fraunces|serif/i.test(x.serif)), 'a serif title in a heading: ' + c[0].serif);
    assert.ok(c.every((x) => x.aligned && x.tall && x.shown === n), 'counts under the column heads, 40 px high: ' + JSON.stringify(c[0]));
    assert.ok(c.every((x) => x.texts.every((v) => new RegExp('^(–|✓|[0-9]+/[0-9]+|[0-9]+)$').test(v))), c[0].texts.join());
    assert.ok(c.every((x) => x.height >= 48 && x.height <= 66), 'closed height ' + c[0].height);
    await page.locator('#ledger .gh .c0').first().click();
    await page.waitForTimeout(300);
    const after = await chapters(page);
    assert.ok(!after[0].closed && !after[0].folded && after[0].height >= 64, 'the open chapter is taller: ' + after[0].height);
    assert.ok(after[1].closed);
    assert.equal(await page.locator('#ledger .gh .c0').first().getAttribute('aria-expanded'), 'true');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone a chapter head is at least 44 px, shows the chosen character only and fits the screen', async () => {
  const { ctx, page, errors } = await open(360, 8);
  await list(page, 'mounts');
  const c = await chapters(page);
  assert.ok(c.every((x) => x.chapter && x.shown === 1 && x.aligned && x.tall), JSON.stringify(c[0]));
  assert.ok(c.every((x) => x.height >= 44 && x.height <= 62), 'height ' + c.map((x) => Math.round(x.height)).join());
  assert.ok(c.every((x) => x.numIn && x.clear), JSON.stringify(c[0]));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the longest list keeps every numeral and title in view, on a phone and at 701 px', async () => {
  for (const [width, n] of [[360, 2], [701, 8]]) {
    const { ctx, page, errors } = await open(width, n);
    await list(page, 'craft-goldsmith');
    const c = await chapters(page);
    assert.equal(c[c.length - 1].num, 'CXXI');
    const bad = c.filter((x) => !x.numIn || !x.clear);
    assert.deepEqual(bad.slice(0, 2), [], 'at ' + width);
    assert.ok(c.every((x) => x.aligned && x.height <= 112), 'at ' + width + ' counts stay under the column heads: ' + Math.max(...c.map((x) => x.height)));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a filter keeps each chapter number, and Enter on a title opens the chapter', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await list(page, 'mounts');
  await page.locator('#ledger .gh .c[data-gc="c1"]').first().click();
  await page.waitForTimeout(400);
  await page.locator('#ledger .gh .c[data-gc="c2"]').first().click();
  await page.waitForTimeout(400);
  await page.click('[data-filter="missing"]');
  await page.waitForTimeout(400);
  const c = await chapters(page);
  assert.equal(c[0].num, 'II', 'the finished first group is hidden and the next one keeps its number');
  await page.locator('#ledger .gh .c0').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.equal((await chapters(page))[0].folded, false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an expansion heading is a quiet line, lower than a chapter head', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  await list(page, 'ach-battle');
  const m = await page.evaluate(() => {
    const x = document.querySelector('#ledger .gx'), t = x.querySelector('.t');
    return { height: x.getBoundingClientRect().height, size: parseFloat(getComputedStyle(t).fontSize), back: getComputedStyle(x).backgroundColor, chapter: x.classList.contains('ol-chap') };
  });
  assert.ok(m.height >= 36 && m.height <= 44 && m.size <= 13 && !m.chapter, JSON.stringify(m));
  assert.equal(m.back, 'rgba(0, 0, 0, 0)');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on the search page each list found is a chapter with its own number', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page .gh');
  await page.waitForTimeout(600);
  const c = await chapters(page);
  assert.ok(c.length > 2);
  assert.deepEqual(c.slice(0, 3).map((x) => [x.chapter, x.num]), [[true, 'I'], [true, 'II'], [true, 'III']]);
  assert.deepEqual(errors, []);
  await ctx.close();
});
