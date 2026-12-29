'use strict';
// The toolbar over a list (look B): a find box, All / Missing / Done, and one "List options" button that holds Open all,
// Close all, Show not counted and Mark "does not apply". Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-tools.test.js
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
  await page.evaluate(() => window.__tracker.setView('sec', 'mounts'));
  await page.waitForSelector('#ledger .gh');
  return { ctx, page, errors };
}
const panel = (page) => page.locator('.tr-optpanel');
const btn = (page) => page.locator('.tr-optbtn');
const expanded = (page) => btn(page).getAttribute('aria-expanded');
const state = (page) => page.locator('#band .ol-sl-sub').textContent();
const focused = (page) => page.evaluate(() => document.activeElement.className);

test('at rest the toolbar is one row: a find box named after the list, All / Missing / Done, List options', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    assert.equal(await page.locator('#find').getAttribute('placeholder'), 'Find in Mounts');
    assert.equal(await page.locator('.bar .ol-seg [data-filter]').count(), 3);
    assert.equal(await expanded(page), 'false');
    assert.equal((await btn(page).getAttribute('aria-label')), 'List options');
    assert.ok(!(await panel(page).isVisible()));
    for (const s of ['[data-openall="1"]', '[data-openall="0"]', '[data-showx]', '[data-mode]']) assert.ok(!(await page.locator(s).isVisible()), s);
    const h = await page.locator('.bar').evaluate((e) => e.getBoundingClientRect().height);
    assert.ok(h <= 64, width + ': ' + h);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    const small = await page.evaluate(() => [...document.querySelectorAll('.bar button, .bar input')].filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 36 || b.getBoundingClientRect().width < 36)).map((b) => b.outerHTML.slice(0, 60)));
    assert.deepEqual(small, []);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('List options opens a panel inside the screen with the four choices and the help sentence', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await btn(page).click();
    assert.equal(await expanded(page), 'true');
    for (const s of ['[data-openall="1"]', '[data-openall="0"]', '[data-showx]', '[data-mode]']) assert.ok(await panel(page).locator(s).isVisible(), s);
    assert.ok((await panel(page).textContent()).includes('Right-click (or press and hold): does not apply.'));
    const b = await panel(page).boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= width, JSON.stringify(b));
    assert.equal(await panel(page).locator('[data-showx]').getAttribute('aria-pressed'), 'true');
    await btn(page).click();
    assert.ok(!(await panel(page).isVisible()));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a choice does its work, closes the panel and leaves the focus on List options', async () => {
  const { ctx, page, errors } = await open(1440);
  const groups = await page.locator('.lgroup').count();
  await btn(page).click();
  await page.click('[data-openall="1"]');
  assert.equal(await page.locator('.lgroup.folded').count(), 0);
  assert.equal(await expanded(page), 'false');
  assert.ok((await focused(page)).includes('tr-optbtn'), await focused(page));
  const notCounted = await page.locator('.er.x').count();
  assert.ok(notCounted > 0);
  await btn(page).click();
  await page.click('[data-showx]');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.er.x').count(), 0);
  assert.ok((await state(page)).includes('Not counted hidden.'));
  assert.ok(!(await panel(page).isVisible()));
  assert.ok((await focused(page)).includes('tr-optbtn'), await focused(page));
  await btn(page).click();
  assert.equal(await panel(page).locator('[data-showx]').getAttribute('aria-pressed'), 'false');
  await page.click('[data-openall="0"]');
  assert.equal(await page.locator('.lgroup.folded').count(), await page.locator('.lgroup').count());
  assert.ok(groups > 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Escape and a click elsewhere close the panel, and so does leaving the list', async () => {
  const { ctx, page, errors } = await open(1440);
  await btn(page).click();
  await page.keyboard.press('Escape');
  assert.ok(!(await panel(page).isVisible()));
  assert.ok((await focused(page)).includes('tr-optbtn'), await focused(page));
  await btn(page).click();
  await page.locator('#band h1').click();
  assert.ok(!(await panel(page).isVisible()));
  assert.equal(await expanded(page), 'false');
  await btn(page).click();
  await page.evaluate(() => window.__tracker.setView('sec', 'minions'));
  await page.waitForSelector('#ledger .gh');
  assert.ok(!(await panel(page).isVisible()));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('while marking does not apply, the toolbar keeps saying so with the panel closed', async () => {
  const { ctx, page, errors } = await open(360);
  assert.equal(await page.locator('.bar .mode-note').count(), 0);
  await btn(page).click();
  await page.click('[data-mode="na"]');
  assert.ok(!(await panel(page).isVisible()));
  assert.ok(await page.locator('.bar .mode-note').isVisible());
  assert.ok((await state(page)).includes('Marking'));
  await btn(page).click();
  await page.click('[data-mode="tick"]');
  assert.equal(await page.locator('.bar .mode-note').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('All / Missing / Done shows which one is chosen', async () => {
  const { ctx, page, errors } = await open(1440);
  const pressed = () => page.evaluate(() => [...document.querySelectorAll('.bar .ol-seg button')].map((b) => b.getAttribute('aria-pressed')).join());
  assert.equal(await pressed(), 'true,false,false');
  await page.click('[data-filter="done"]');
  assert.equal(await pressed(), 'false,false,true');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.er').count(), 0);
  await page.click('[data-filter="all"]');
  assert.equal(await pressed(), 'true,false,false');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone, choosing another character deep in a list keeps the same row in the same place', async () => {
  for (const at of [3000, 6000]) {
    const { ctx, page, errors } = await open(360);
    await page.evaluate(() => window.__tracker.openAll());
    await page.waitForTimeout(400);
    await page.evaluate((y) => window.scrollTo(0, y), at);
    await page.waitForTimeout(500);
    const first = () => page.evaluate(() => { const r = [...document.querySelectorAll('#ledger .er')].find((e) => e.getBoundingClientRect().top >= 120); return { k: r.dataset.k, top: Math.round(r.getBoundingClientRect().top) }; });
    const a = await first();
    await page.click('#charbar button[data-solo="c2"]');
    await page.waitForTimeout(600);
    const top = await page.evaluate((k) => Math.round(document.querySelector('#ledger .er[data-k="' + k + '"]').getBoundingClientRect().top), a.k);
    assert.ok(Math.abs(top - a.top) <= 2, at + ': the row moved from ' + a.top + ' to ' + top);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone the toolbar stays in reach below the strip while scrolling', async () => {
  const { ctx, page, errors } = await open(360);
  await page.evaluate(() => window.__tracker.openAll());
  await page.waitForTimeout(400);
  await page.evaluate(() => window.scrollTo(0, 2500));
  await page.waitForTimeout(600);
  const seen = await page.evaluate(() => ['#find', '.tr-optbtn'].map((s) => {
    const e = document.querySelector(s), r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return s + ':' + (e === hit || e.contains(hit));
  }));
  assert.deepEqual(seen, ['#find:true', '.tr-optbtn:true']);
  const fits = await page.evaluate(() => { const f = document.querySelector('#find'), c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(f).font; return c.measureText(f.placeholder).width <= f.clientWidth; });
  assert.ok(fits, 'the label of the find box is not cut off');
  await page.click('.tr-optbtn');
  assert.ok(await page.locator('.tr-optpanel [data-mode]').isVisible());
  await page.click('.tr-optpanel [data-mode]');
  assert.ok(await page.locator('.bar .mode-note').isVisible());
  assert.deepEqual(errors, []);
  await ctx.close();
});
