'use strict';
// Names that can be read (look B): a list's title is whole on a phone, a row has its facts under its name, and on a
// phone every chapter says whose figures it shows. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-names.test.js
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
  await page.waitForTimeout(6500);
  return { ctx, page, errors };
}
async function show(page, sid) {
  await page.evaluate((s) => window.__tracker.setView('sec', s), sid);
  await page.waitForSelector('#ledger .gh');
  await page.waitForTimeout(300);
}
const openFirst = async (page) => { await page.locator('#ledger .gh .c0').first().click(); await page.waitForSelector('#ledger .er'); await page.waitForTimeout(300); };
const names = (page) => page.evaluate(() => [...document.querySelectorAll('#page .ol-chap .tr-colname')].filter((n) => n.getBoundingClientRect().width > 0).map((n) => n.textContent));

test('on a phone every list title is whole', async () => {
  const { ctx, page, errors } = await open(360, 2);
  const bad = await page.evaluate(() => {
    const t = window.__tracker, out = [];
    for (const s of t.IDX.sections) {
      t.setView('sec', s.id);
      const h = document.querySelector('#band h1'), c = getComputedStyle(h);
      if (h.scrollWidth > h.clientWidth + 1 || c.textOverflow === 'ellipsis' || c.whiteSpace === 'nowrap' || document.documentElement.scrollWidth > innerWidth) out.push(h.textContent);
    }
    return out;
  });
  assert.deepEqual(bad, []);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a row has its patch under its name, on a computer and on a phone', async () => {
  for (const [width, high] of [[1440, 46], [360, 52]]) {
    const { ctx, page, errors } = await open(width, 2);
    await show(page, 'mounts');
    await openFirst(page);
    const m = await page.evaluate(() => [...document.querySelectorAll('#ledger .er')].slice(0, 12).map((r) => {
      const n = r.querySelector('.tr-name').getBoundingClientRect(), f = r.querySelector('.tr-facts'), q = f && f.getBoundingClientRect();
      return { text: f ? f.textContent : '', under: !!q && q.width > 0 && q.top >= n.bottom - 1 && Math.abs(q.left - n.left) < 1, h: Math.round(r.getBoundingClientRect().height) };
    }));
    assert.ok(m.every((x) => x.under && /^Patch /.test(x.text) && x.h <= high), width + ' ' + JSON.stringify(m.find((x) => !(x.under && /^Patch /.test(x.text) && x.h <= high))));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone each chapter says whose figures it shows, and follows the choice of character', async () => {
  const { ctx, page, errors } = await open(360, 2);
  await show(page, 'mounts');
  const chapters = await page.locator('#ledger .gh').count();
  assert.deepEqual(await names(page), Array(chapters).fill('Character 1'));
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(500);
  assert.deepEqual(await names(page), Array(chapters).fill('Character 2'));
  const fits = await page.evaluate(() => [...document.querySelectorAll('#ledger .gh')].every((g) => { const n = g.querySelector('.tr-colname').getBoundingClientRect(), c = [...g.querySelectorAll('.c')].find((x) => x.getBoundingClientRect().width > 0).getBoundingClientRect(), t = g.querySelector('.t').getBoundingClientRect(); return n.right <= c.left + 1 && t.right <= n.left + 1 && t.width >= 60; }));
  assert.ok(fits && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'title, name and count side by side');
  await page.evaluate(() => { const t = window.__tracker; t.ST.chars[0].name = 'Tamsin Reed'; t.ST.chars[1].name = 'Joss Marlowe'; t.setView('sec', 'mounts'); });
  await page.waitForSelector('#ledger .gh');
  assert.deepEqual(await names(page), Array(chapters).fill('Joss'), 'the first name is enough when no other character shares it');
  assert.deepEqual(errors, []);
  await ctx.close();
  for (const [width, chars] of [[1440, 2], [360, 1]]) { // nothing is added on a computer, or for a single character
    const other = await open(width, chars);
    assert.deepEqual(await names(other.page), []);
    await show(other.page, 'mounts');
    assert.deepEqual(await names(other.page), []);
    assert.equal(await other.page.locator('#ledger .gh .ch-name .t').first().isVisible(), true);
    await other.ctx.close();
  }
});

test('the Overview and the search page say it too', async () => {
  const { ctx, page, errors } = await open(360, 2);
  const menus = await page.locator('.ov-table .ov-chap').count();
  assert.deepEqual(await names(page), Array(menus).fill('Character 1'));
  await page.click('[data-bar="search"]');
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page h1:has-text("chocobo")');
  await page.waitForTimeout(500);
  const found = await names(page);
  assert.ok(found.length > 3 && found.every((n) => n === 'Character 1'), JSON.stringify(found));
  assert.deepEqual(errors, []);
  await ctx.close();
});
