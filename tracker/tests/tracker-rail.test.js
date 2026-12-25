'use strict';
// Navigation shell. From 701 px the side menu is the rail (always in view, an index line per folder and section with its
// percent). Up to 700 px a bottom bar (Overview, Index, Live, Search) replaces it: Index and Live open a sheet that closes by
// its button, by a tap outside it and by Escape. There is no Index button in the header. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-rail.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.fill('[data-name="0"]', 'Alba Eveniunt');
  await page.fill('[data-name="1"]', 'Brio Eveniunt');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const shell = (page) => page.evaluate(() => {
  const side = document.querySelector('#side'), r = side.getBoundingClientRect(), b = document.querySelector('#bottombar');
  const br = b ? b.getBoundingClientRect() : null;
  return {
    sideDisplay: getComputedStyle(side).display, sidePos: getComputedStyle(side).position, left: r.left, right: r.right,
    menuButtons: document.querySelectorAll('.menu-btn, [data-act="drawer"]').length,
    wide: document.documentElement.scrollWidth - window.innerWidth,
    bar: b ? { display: getComputedStyle(b).display, gap: window.innerHeight - br.bottom, items: [...b.querySelectorAll('[data-bar]')].map((x) => ({ k: x.dataset.bar, t: x.textContent.trim(), h: x.getBoundingClientRect().height, cur: x.hasAttribute('aria-current') })) } : null,
  };
});
const sheetOpen = (page) => page.evaluate(() => { const s = document.querySelector('#tr-sheet'); return !!s && !s.hidden && getComputedStyle(s).display !== 'none'; });
const focusedBar = (page) => page.evaluate(() => document.activeElement.dataset.bar || '');
const openAll = (page) => page.evaluate(() => document.querySelectorAll('#tr-sheet details').forEach((d) => { d.open = true; }));

for (const width of [1440, 860, 701]) {
  test('rail at ' + width + ': the side menu stays in view as index lines with a percent each', async () => {
    const { ctx, page, errors } = await open(width);
    await page.evaluate(() => document.querySelectorAll('#side .nav-folder').forEach((d) => { d.open = true; }));
    const s = await shell(page);
    assert.equal(s.menuButtons, 0, 'no Index button in the header');
    assert.equal(s.sidePos, 'sticky', 'the menu is part of the page, not a slide-in');
    assert.ok(s.left >= 0 && s.right <= width, 'the menu is inside the window');
    assert.ok(s.wide <= 0, 'no sideways scroll');
    assert.equal(s.bar.display, 'none', 'no bottom bar');
    assert.ok(await page.locator('#side .nav-link.ol-ix').count() > 20, 'a section line is an index line');
    const pc = page.locator('#side .nav-link .pc').first();
    assert.ok(await pc.isVisible(), 'a section line shows its percent');
    assert.match(await pc.textContent(), /^\d+%$/);
    assert.ok(await page.locator('#side .nav-folder > summary .pc').first().isVisible(), 'a folder line shows its percent');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

for (const width of [700, 360]) {
  test('bottom bar at ' + width + ': four items at the bottom, no side menu, no header Index button', async () => {
    const { ctx, page, errors } = await open(width);
    const s = await shell(page);
    assert.equal(s.bar.display, 'grid');
    assert.deepEqual(s.bar.items.map((x) => [x.k, x.t]), [['home', 'Overview'], ['index', 'Index'], ['live', 'Live'], ['search', 'Search']]);
    assert.ok(s.bar.items.every((x) => x.h >= 40), 'every item is at least 40 px high');
    assert.ok(Math.abs(s.bar.gap) < 1, 'the bar sits at the bottom of the window');
    assert.deepEqual(s.bar.items.filter((x) => x.cur).map((x) => x.k), ['home'], 'the open place is marked');
    assert.equal(s.sideDisplay, 'none', 'the side menu is not shown');
    assert.equal(s.menuButtons, 0, 'no Index button in the header');
    assert.ok(s.wide <= 0, 'no sideways scroll');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('Index sheet at ' + width + ': opens from the bar, closes by its button, outside and Escape, and opens a list', async () => {
    const { ctx, page, errors } = await open(width);
    assert.equal(await sheetOpen(page), false);
    await page.click('[data-bar="index"]');
    assert.equal(await sheetOpen(page), true, 'the bar opens the sheet');
    assert.equal(await page.locator('#tr-ix-t').textContent(), 'Index');
    await openAll(page);
    assert.ok(await page.locator('#tr-sheet .nav-link').count() > 100, 'every list is in it');
    const pc = page.locator('#tr-sheet .nav-link .pc').first();
    assert.ok(await pc.isVisible() && /^\d+%$/.test(await pc.textContent()), 'a list line shows its percent');
    assert.ok((await page.locator('#tr-sheet .nav-link').first().boundingBox()).height >= 36, 'a list line is at least 36 px high');
    assert.equal(await page.evaluate(() => document.activeElement.className.includes('tr-close')), true, 'the cursor starts on Close');
    await page.click('#tr-sheet .tr-close');
    assert.equal(await sheetOpen(page), false, 'its button closes it');
    assert.equal(await focusedBar(page), 'index', 'the cursor returns to the Index item');
    await page.click('[data-bar="index"]');
    await page.keyboard.press('Escape');
    assert.equal(await sheetOpen(page), false, 'Escape closes it');
    assert.equal(await focusedBar(page), 'index');
    await page.click('[data-bar="index"]');
    await page.mouse.click(width / 2, 5);
    assert.equal(await sheetOpen(page), false, 'a tap outside closes it');
    assert.equal(await focusedBar(page), 'index');
    await page.click('[data-bar="index"]');
    await openAll(page);
    await page.locator('#tr-sheet .nav-link[data-act="sec"]').first().click();
    assert.equal(await sheetOpen(page), false, 'choosing a list closes the sheet');
    assert.match(await page.evaluate(() => location.hash), /^#\/s\//);
    assert.deepEqual((await shell(page)).bar.items.filter((x) => x.cur).map((x) => x.k), ['index']);
    assert.ok((await shell(page)).wide <= 0, 'no sideways scroll');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('Live, Overview and Search at ' + width + ': each bar item reaches its place', async () => {
    const { ctx, page, errors } = await open(width);
    await page.click('[data-bar="live"]');
    assert.equal(await sheetOpen(page), true);
    assert.equal(await page.locator('#tr-ix-t').textContent(), 'Live');
    await openAll(page);
    assert.ok(await page.locator('#tr-sheet [data-live-view]').count() >= 17, 'every Live view is in it');
    await page.locator('#tr-sheet [data-live-view]').first().click();
    assert.equal(await sheetOpen(page), false, 'choosing a view closes the sheet');
    assert.match(await page.evaluate(() => location.hash), /^#\/live\//);
    assert.deepEqual((await shell(page)).bar.items.filter((x) => x.cur).map((x) => x.k), ['live']);
    await page.click('[data-bar="home"]');
    await page.waitForSelector('.ov-table');
    assert.deepEqual((await shell(page)).bar.items.filter((x) => x.cur).map((x) => x.k), ['home']);
    await page.click('[data-bar="search"]');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'q', 'Search puts the cursor in the search box');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
