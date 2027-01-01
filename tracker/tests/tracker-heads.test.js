'use strict';
// The column head inside each chapter (look B, as approved): every open chapter says which column is whose, it stays in
// view while the chapter is read, and a phone shows none. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-heads.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, sid) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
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
  if (sid) {
    await page.evaluate((s) => window.__tracker.setView('sec', s), sid);
    await page.waitForSelector('#ledger .gh');
    await page.waitForTimeout(400);
  }
  return { ctx, page, errors };
}
const fold = async (page, i) => { await page.locator('#ledger .gh [data-fold]').nth(i).click(); await page.waitForTimeout(400); };
// each chapter: open or closed, how many column heads it holds, and whether the head sits between it and its first row
const chapters = (page) => page.evaluate(() => [...document.querySelectorAll('#ledger .lgroup')].map((g) => {
  const h = g.querySelector('.lh'), r = g.querySelector('.er');
  return { open: !g.classList.contains('folded'), heads: g.querySelectorAll('.lh').length, placed: !!h && !!r && !!(g.querySelector('.gh').compareDocumentPosition(h) & 4) && !!(h.compareDocumentPosition(r) & 4) };
}));
const seen = (page) => page.evaluate(() => [...document.querySelectorAll('#page .lh')].filter((h) => h.getBoundingClientRect().height > 0).length);

test('each open chapter has its own column head above its rows; a closed one has none', async () => {
  const { ctx, page, errors } = await open(1440, 'mounts');
  await fold(page, 0);
  await fold(page, 2);
  const c = await chapters(page);
  assert.ok(c.every((x) => (x.open ? x.heads === 1 && x.placed : x.heads === 0)), JSON.stringify(c.slice(0, 4)));
  assert.equal(await seen(page), 2);
  assert.deepEqual(await page.$$eval('#ledger .lh .c0', (a) => a.map((e) => e.textContent)), ['Entry', 'Entry']);
  assert.equal(await page.locator('#ledger > .lh').count(), 0, 'nothing left at the top');
  const off = await page.evaluate(() => [...document.querySelectorAll('#ledger .lgroup:not(.folded)')].map((g) => {
    const mid = (e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; };
    const a = [...g.querySelectorAll('.lh .c')].map(mid), b = [...g.querySelectorAll('.gh > .c')].map(mid);
    return Math.max(...a.map((x, i) => Math.abs(x - b[i])));
  }));
  assert.ok(off.every((x) => x <= 1), 'names over their counts: ' + off);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with every chapter closed, one head stays at the top, and moves in when one is opened', async () => {
  const { ctx, page, errors } = await open(1440, 'mounts');
  assert.equal(await page.locator('#ledger > .lh').count(), 1);
  assert.equal(await seen(page), 1);
  await fold(page, 1);
  assert.equal(await page.locator('#ledger > .lh').count(), 0);
  assert.equal((await chapters(page))[1].heads, 1);
  await fold(page, 1);
  assert.equal(await page.locator('#ledger > .lh').count(), 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the head stays under the toolbar while its chapter is read, and follows a tick', async () => {
  const { ctx, page, errors } = await open(1440, 'mounts');
  await fold(page, 0);
  await fold(page, 1);
  await page.locator('#ledger .lgroup').nth(1).locator('.er').nth(20).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(600);
  const at = await page.evaluate(() => {
    const bar = document.querySelector('.bar.tr-tools').getBoundingClientRect().bottom;
    const h = document.querySelectorAll('#ledger .lgroup')[1].querySelector('.lh').getBoundingClientRect();
    return { gap: Math.round(h.top - bar), top: Math.round(h.top) };
  });
  assert.ok(Math.abs(at.gap) <= 2, JSON.stringify(at));
  const percent = () => page.$$eval('#ledger .lh', (a) => a.map((h) => h.querySelector('.c .pc').textContent));
  const before = await percent();
  await page.locator('#ledger .lgroup').nth(1).locator('.gh [data-gc="c1"]').evaluate((b) => b.click());
  await page.waitForTimeout(500);
  const after = await percent();
  assert.equal(after.length, 2);
  assert.ok(after.every((p) => p !== before[0] && p === after[0]), before + ' -> ' + after);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the Overview and the search page have a head in each chapter', async () => {
  const { ctx, page, errors } = await open(1440);
  const o = await page.evaluate(() => [...document.querySelectorAll('.ov-table .ov-chap')].map((s) => [s.querySelectorAll('.lh').length, (s.querySelector('.lh .c0') || {}).textContent]));
  assert.ok(o.length >= 3 && o.every((x) => x[0] === 1 && x[1] === 'Entry'), JSON.stringify(o));
  assert.equal(await page.locator('.ov-table > .lh').count(), 0);
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page h1:has-text("chocobo")');
  await page.waitForTimeout(500);
  const c = await chapters(page);
  assert.ok(c.length > 3 && c.every((x) => (x.open ? x.heads === 1 && x.placed : x.heads === 0)), JSON.stringify(c.slice(0, 5)));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a phone shows no column head: each chapter says the name itself', async () => {
  const { ctx, page, errors } = await open(360);
  assert.equal(await seen(page), 0);
  await page.evaluate(() => window.__tracker.setView('sec', 'mounts'));
  await page.waitForSelector('#ledger .gh');
  assert.equal(await seen(page), 0, 'with every chapter closed');
  await fold(page, 0);
  assert.equal(await seen(page), 0);
  assert.ok(await page.locator('#ledger .gh .tr-colname').first().isVisible());
  await page.evaluate(() => { const t = window.__tracker; t.ST.chars[0].name = 'Tamsin Reed'; t.ST.chars[1].name = 'Joss Marlowe'; t.setView('sec', 'mounts'); });
  await page.waitForSelector('#ledger .gh');
  await page.waitForTimeout(400);
  const head = await page.evaluate(() => { const g = document.querySelector('#ledger .gh'), n = g.querySelector('.tr-colname'), t = g.querySelector('.t'); return { name: n.textContent, cut: n.scrollWidth > n.clientWidth, lines: Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)), title: t.textContent }; });
  assert.deepEqual(head, { name: 'Tamsin', cut: false, lines: 1, title: 'A Realm Reborn' });
  await page.click('[data-bar="search"]');
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page h1:has-text("chocobo")');
  await page.waitForTimeout(500);
  assert.equal(await seen(page), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});
