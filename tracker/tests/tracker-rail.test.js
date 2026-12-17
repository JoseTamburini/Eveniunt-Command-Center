'use strict';
// Navigation shell: from 701 px the side menu is the rail (always in view, a line per folder and section with its percent);
// up to 700 px it is the slide-in menu that the Index button opens and Escape closes. Real clicks in the built single file.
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
  await page.evaluate(() => document.querySelectorAll('#side .nav-folder').forEach((d) => { d.open = true; }));
  return { ctx, page, errors };
}
const side = (page) => page.evaluate(() => { const r = document.querySelector('#side').getBoundingClientRect(); return { left: r.left, right: r.right, pos: getComputedStyle(document.querySelector('#side')).position, menu: getComputedStyle(document.querySelector('.menu-btn')).display, wide: document.documentElement.scrollWidth - window.innerWidth }; });

for (const width of [1440, 860, 701]) {
  test('rail at ' + width + ': the side menu stays in view as index lines with a percent each', async () => {
    const { ctx, page, errors } = await open(width);
    const s = await side(page);
    assert.equal(s.menu, 'none', 'no Index button');
    assert.equal(s.pos, 'sticky', 'the menu is part of the page, not a slide-in');
    assert.ok(s.left >= 0 && s.right <= width, 'the menu is inside the window');
    assert.ok(s.wide <= 0, 'no sideways scroll');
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
  test('slide-in menu at ' + width + ': the Index button opens it, Escape closes it', async () => {
    const { ctx, page, errors } = await open(width);
    let s = await side(page);
    assert.notEqual(s.menu, 'none', 'the Index button is there');
    assert.equal(s.pos, 'fixed');
    assert.ok(s.right <= 0, 'closed: the menu is out of view');
    await page.click('.menu-btn');
    await page.waitForTimeout(400);
    s = await side(page);
    assert.ok(s.left >= 0 && s.right > 0, 'open: the menu is in view');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    s = await side(page);
    assert.ok(s.right <= 0, 'Escape closes it');
    assert.ok(s.wide <= 0, 'no sideways scroll');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
