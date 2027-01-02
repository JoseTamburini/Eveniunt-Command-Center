'use strict';
// The page with no characters and the first-run window (look B). Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-windows.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width) {
  const ctx = await browser.newContext({ viewport: { width, height: width > 700 ? 900 : 800 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}
const small = (page, root, min) => page.evaluate(([r, m]) => [...document.querySelectorAll(r + ' button, ' + r + ' a[href], ' + r + ' input, ' + r + ' select')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height < m - 0.5; }).map((e) => (e.textContent || e.id).trim().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().height)), [root, min]);
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('the first-run window has labelled fields, one main action and a Close button, at tap size', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await page.selectOption('#nchars', '2');
    assert.equal(await page.locator('#dlg .tr-charrow').count(), 2);
    const unlabelled = await page.evaluate(() => [...document.querySelectorAll('#dlg input, #dlg select')].filter((e) => !(e.labels && e.labels.length && e.labels[0].textContent.trim())).map((e) => e.id || e.outerHTML.slice(0, 60)));
    assert.deepEqual(unlabelled, []);
    assert.deepEqual(await page.$$eval('#dlg .ol-btn-p', (a) => a.map((e) => e.textContent)), ['Start tracking']);
    assert.equal(await page.locator('#dlg [data-close]').textContent(), 'Close');
    assert.deepEqual(await small(page, '#dlg', width > 700 ? 36 : 40), []);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#dlg [data-close]')).borderTopWidth), '2px');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#dlg')).borderTopLeftRadius), '0px');
    if (width === 360) {
      const m = await page.evaluate(() => { const d = document.querySelector('#dlg').getBoundingClientRect(), b = document.querySelector('#go').getBoundingClientRect(); return { left: Math.round(d.left), w: Math.round(d.width), bottom: Math.round(innerHeight - d.bottom), h: Math.round(b.height), bw: Math.round(b.width) }; });
      assert.ok(m.left === 0 && m.w === 360 && m.bottom === 0 && m.h >= 48 && m.bw >= 320, 'a sheet from the bottom: ' + JSON.stringify(m));
    }
    assert.ok(await fits(page));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  // what was typed stays when the number of characters changes, and starts the Tracker
  const { ctx, page, errors } = await open(1440);
  await page.getByLabel('Character 1 name').fill('Alba');
  await page.getByLabel('Starting class').first().selectOption('cnj');
  await page.getByLabel('How many characters').selectOption('2');
  assert.equal(await page.getByLabel('Character 1 name').inputValue(), 'Alba');
  assert.equal(await page.getByLabel('Starting class').first().inputValue(), 'cnj');
  await page.getByLabel('Character 2 name').fill('Brio');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  assert.deepEqual(await page.evaluate(() => window.__tracker.ST.chars.map((c) => [c.name, c.cls || null])), [['Alba', 'cnj'], ['Brio', null]]);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with no characters the page is the full empty state, and the window closes three ways', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    for (const way of ['button', 'escape', 'outside']) {
      if (way === 'button') await page.click('#dlg [data-close]');
      else if (way === 'escape') await page.keyboard.press('Escape');
      else await page.mouse.click(4, 4);
      await page.waitForSelector('#start-setup');
      assert.equal(await page.locator('#dlg[open]').count(), 0, way);
      assert.equal(await page.locator('#page .tr-empty h1').textContent(), 'No characters yet');
      assert.equal(await page.locator('#page .tr-steps li').count(), 3);
      assert.deepEqual(await page.$$eval('#page .ol-btn-p', (a) => a.map((e) => e.id)), ['start-setup']);
      assert.equal(await page.locator('#page a.ol-btn-q').getAttribute('href'), '../#settings');
      assert.equal(await page.locator('#page .tr-deco[aria-hidden="true"] svg').count(), 1);
      assert.equal((await page.locator('#page .tr-deco').textContent()).trim(), '', 'the decoration says nothing');
      assert.equal(await page.locator('#page .tr-band, #page #charbar').count(), 0);
      assert.deepEqual(await small(page, '#page', width > 700 ? 36 : 40), []);
      if (width === 360) assert.ok(await page.evaluate(() => { const b = document.querySelector('#start-setup').getBoundingClientRect(); return b.height >= 48 && b.width >= 320; }), 'the main action is full width');
      assert.ok(await page.evaluate(() => document.querySelector('#page .tr-empty').getBoundingClientRect().left <= 40), 'the page takes the whole width');
      assert.ok(await fits(page));
      await page.click('#start-setup');
      await page.waitForSelector('#dlg[open] #nchars');
    }
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});
