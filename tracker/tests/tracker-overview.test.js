'use strict';
// The Overview (look B): the five menus as numbered chapters, one row per folder with a dotted leader and one percent
// per character, the same row states as in a list. Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-overview.test.js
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
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const folders = (page) => page.evaluate(() => [...document.querySelectorAll('.ov-table .fr[data-act="sec"]')].map((r) => {
  const box = (e) => e.getBoundingClientRect();
  const name = r.querySelector('.tr-name'), lead = r.querySelector('.tr-lead'), figs = [...r.querySelectorAll(':scope > .c')].filter((f) => box(f).width > 0);
  return { name: name && name.textContent, nameBottom: name && box(name).bottom, nameRight: name && box(name).right,
    lead: !!lead && box(lead).width > 10 && getComputedStyle(lead).display !== 'none',
    figs: figs.map((f) => f.textContent), figTop: box(figs[0]).top, figLeft: box(figs[0]).left, figRight: box(figs[figs.length - 1]).right,
    h: Math.round(box(r).height), roles: ['ol-r-slab', 'ol-r-out', 'ol-r-locked'].filter((x) => r.classList.contains(x)).join() };
}));

test('the five menus are numbered chapters, all open, and the Everything row and the meter bars are gone', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  const chapters = await page.evaluate(() => [...document.querySelectorAll('.ov-table .ol-chap')].map((c) => c.querySelector('.ol-num').textContent + ' ' + c.querySelector('h2').textContent));
  const menus = await page.evaluate(() => window.__tracker.MENUS.map((m) => m.t));
  assert.deepEqual(chapters, ['I', 'II', 'III', 'IV', 'V'].map((n, i) => n + ' ' + menus[i]));
  assert.equal(await page.locator('#page .meter').count(), 0);
  assert.equal(await page.locator('#page .tot-row').count(), 0);
  assert.equal(await page.locator('#page .ach-pts .c').count(), 2, 'achievement points are still shown');
  assert.ok((await page.locator('#page .ach-pts').textContent()).includes('Achievement points'));
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('main h2, #page h2')].filter((h) => !h.closest('.ol-chap')).length), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a computer a folder row is 44 to 64 px: its name, a dotted leader, one percent per character', async () => {
  for (const [width, chars] of [[1440, 2], [701, 8]]) {
    const { ctx, page, errors } = await open(width, chars);
    const rows = await folders(page);
    assert.ok(rows.length >= 15);
    for (const r of rows) {
      assert.ok(r.name && r.figs.length === chars && r.figs.every((f) => f.endsWith('%')), JSON.stringify(r));
      assert.ok(r.h >= 44 && r.h <= 64, r.name + ' ' + r.h);
      assert.ok(r.nameRight <= r.figLeft + 1, 'name clear of the figures: ' + r.name);
      assert.equal(r.roles, 'ol-r-out', r.name);
    }
    if (width === 1440) assert.ok(rows.every((r) => r.lead), 'leaders');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a folder that every character has finished is done, and only then', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  const tickFolder = (chars) => page.evaluate((cs) => {
    const t = window.__tracker, f = t.MENUS[t.MENUS.length - 1].folders[0];
    f.secs.forEach((id) => t.IDX.sections.find((s) => s.id === id).groups.forEach((g) => g.keys.forEach((k) => cs.forEach((c) => { t.ST.ticks[c][k] = 1; }))));
    t.setView('home');
    return f.t;
  }, chars);
  const name = await tickFolder(['c1']);
  await page.waitForTimeout(300);
  let row = (await folders(page)).find((r) => r.name === name);
  assert.equal(row.figs[0], '100%');
  assert.equal(row.roles, 'ol-r-out', 'one of two is still missing');
  await tickFolder(['c1', 'c2']);
  await page.waitForTimeout(300);
  row = (await folders(page)).find((r) => r.name === name);
  assert.equal(row.roles, 'ol-r-slab');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a folder row opens its list with a click and with Enter', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  assert.equal(await page.locator('.ov-table .fr.tr-row .tr-lead').count(), await page.locator('.ov-table .fr[data-act="sec"]').count());
  for (const how of ['click', 'Enter']) {
    const row = page.locator('.ov-table .fr[data-act="sec"]').nth(1);
    const id = await row.getAttribute('data-id');
    if (how === 'click') await row.click();
    else { await row.focus(); await page.keyboard.press('Enter'); }
    await page.waitForSelector('#ledger');
    assert.ok(page.url().includes(id), page.url() + ' ' + id);
    await page.evaluate(() => window.__tracker.setView('home'));
    await page.waitForSelector('.ov-table');
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone the percent is under the name, without a leader or a column head, and follows the chosen character', async () => {
  const { ctx, page, errors } = await open(360, 2);
  let rows = await folders(page);
  for (const r of rows) {
    assert.ok(r.name && r.figs.length === 1 && !r.lead, JSON.stringify(r));
    assert.ok(r.figTop >= r.nameBottom - 1, 'under the name: ' + r.name);
    assert.ok(r.h >= 48 && r.h <= 96, r.name + ' ' + r.h);
  }
  assert.equal(await page.locator('.ov-table .lh:visible').count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.evaluate(() => {
    const t = window.__tracker, f = t.MENUS[0].folders[0];
    f.secs.forEach((id) => t.IDX.sections.find((s) => s.id === id).groups.forEach((g) => g.keys.forEach((k) => { t.ST.ticks.c2[k] = 1; })));
  });
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(500);
  rows = await folders(page);
  assert.equal(rows[0].figs[0], '100%');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('eight finished figures in a narrow window do not touch, and the column head pins at the very top', async () => {
  const { ctx, page, errors } = await open(701, 8);
  await page.evaluate(() => {
    const t = window.__tracker, f = t.MENUS[0].folders[0];
    f.secs.forEach((id) => t.IDX.sections.find((s) => s.id === id).groups.forEach((g) => g.keys.forEach((k) => t.ST.chars.forEach((c) => { t.ST.ticks[c.id][k] = 1; }))));
    t.setView('home');
  });
  await page.waitForTimeout(300);
  const gaps = await page.evaluate(() => {
    const cells = [...document.querySelector('.ov-table .fr').querySelectorAll(':scope > .c')].map((c) => { const r = document.createRange(); r.selectNodeContents(c); const b = r.getBoundingClientRect(); return [b.left, b.right, c.textContent]; });
    return cells.slice(1).map((c, i) => [Math.round(c[0] - cells[i][1]), c[2]]);
  });
  assert.equal(gaps.length, 7);
  assert.ok(gaps.every((g) => g[0] >= 4 && g[1] === '100%'), JSON.stringify(gaps));
  await page.evaluate(() => window.scrollTo(0, document.querySelectorAll('.ov-table .ov-chap')[1].querySelectorAll('.tr-row')[4].getBoundingClientRect().top + window.scrollY));
  await page.waitForTimeout(400);
  const top = await page.evaluate(() => Math.round(document.querySelectorAll('.ov-table .ov-chap')[1].querySelector('.lh').getBoundingClientRect().top));
  assert.ok(Math.abs(top) <= 1, 'pinned at ' + top);
  assert.deepEqual(errors, []);
  await ctx.close();
});
