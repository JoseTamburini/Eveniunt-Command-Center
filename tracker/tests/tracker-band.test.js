'use strict';
// The band over a list (look B): where the list is, how far the chosen character is (the same figure as the head of that
// character's column), three blocks (Done, Missing, Not counted) and what the view shows. It follows every change.
// Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-band.test.js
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
  await page.fill('[data-name="0"]', 'Alba Eveniunt');
  await page.fill('[data-name="1"]', 'Brio Eveniunt');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  await page.waitForSelector('#page .er');
  await page.waitForTimeout(300);
  return { ctx, page, errors };
}
const band = (page) => page.evaluate(() => {
  const b = document.querySelector('#page .tr-band');
  if (!b) return null;
  const blocks = {};
  b.querySelectorAll('.ol-sb').forEach((s) => { blocks[s.querySelector('i').textContent] = Number(s.querySelector('b').textContent.replace(/[^0-9]/g, '')); });
  const heads = [...document.querySelectorAll('#lh .c')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => c.querySelector('.pc').textContent);
  const r = b.getBoundingClientRect();
  return {
    kick: b.querySelector('.ol-kick').textContent, name: b.querySelector('h1').textContent, huge: b.querySelector('.tr-huge b').textContent,
    who: b.querySelector('.tr-huge small').textContent, state: b.querySelector('.ol-sl-sub').textContent, blocks, heads,
    height: r.height, inside: r.left >= 0 && r.right <= window.innerWidth, wide: document.documentElement.scrollWidth - window.innerWidth,
    old: document.querySelectorAll('#page .p-head').length
  };
});
const total = (b) => b.blocks.Done + b.blocks.Missing + b.blocks['Not counted'];
const boxes = (page, c) => page.locator('#page .er .tk[data-c="' + c + '"]:not(.on):not(.na)');

test('the band names the list and shows the first character, with the figure of that column', async () => {
  const { ctx, page, errors } = await open(1440);
  const b = await band(page);
  assert.ok(b, 'there is a band');
  assert.equal(b.old, 0, 'the old heading is gone');
  assert.equal(b.name, 'Mounts');
  assert.ok(b.kick.includes('Collections'), b.kick);
  assert.equal(b.who, 'Alba Eveniunt, complete');
  assert.equal(b.huge, b.heads[0]);
  assert.equal(b.state, 'Showing all entries.');
  assert.deepEqual(Object.keys(b.blocks), ['Done', 'Missing', 'Not counted']);
  assert.equal(b.blocks.Done, 0);
  assert.ok(b.blocks.Missing > 100, 'missing ' + b.blocks.Missing);
  assert.ok(b.inside && b.wide <= 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a tick moves one entry from Missing to Done and the figure stays equal to the column head', async () => {
  const { ctx, page, errors } = await open(1440);
  const before = await band(page);
  for (let i = 0; i < 4; i++) await boxes(page, 'c1').first().click();
  await page.waitForTimeout(300);
  const after = await band(page);
  assert.equal(after.blocks.Done, before.blocks.Done + 4);
  assert.equal(after.blocks.Missing, before.blocks.Missing - 4);
  assert.equal(total(after), total(before));
  assert.equal(after.huge, after.heads[0]);
  assert.notEqual(after.huge, before.huge);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an entry marked as not applying leaves Missing for Not counted, for that character only', async () => {
  const { ctx, page, errors } = await open(1440);
  const before = await band(page);
  await boxes(page, 'c1').first().click({ button: 'right' });
  await page.waitForTimeout(300);
  const after = await band(page);
  assert.equal(after.blocks.Missing, before.blocks.Missing - 1);
  assert.equal(after.blocks['Not counted'], before.blocks['Not counted'] + 1);
  assert.equal(total(after), total(before));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the state line says what the view shows', async () => {
  const { ctx, page, errors } = await open(1440);
  await page.click('[data-filter="missing"]');
  await page.waitForTimeout(200);
  assert.equal((await band(page)).state, 'Showing missing entries.');
  await page.click('.tr-optbtn'); await page.click('[data-showx]');
  await page.waitForTimeout(200);
  assert.equal((await band(page)).state, 'Showing missing entries. Not counted hidden.');
  await page.click('.tr-optbtn'); await page.click('[data-mode]');
  await page.waitForTimeout(200);
  assert.equal((await band(page)).state, 'Showing missing entries. Not counted hidden. Marking “does not apply”.');
  await page.click('[data-filter="all"]');
  await page.fill('#find', 'gwiber');
  await page.waitForTimeout(500);
  assert.equal((await band(page)).state, 'Showing all entries. Not counted hidden. Marking “does not apply”. Finding “gwiber”.');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone the band follows the character chosen in the bar and stays inside the screen', async () => {
  const { ctx, page, errors } = await open(360);
  await boxes(page, 'c1').first().click();
  await page.waitForTimeout(300);
  let b = await band(page);
  assert.equal(b.who, 'Alba Eveniunt, complete');
  assert.equal(b.blocks.Done, 1);
  await page.click('#charbar button:has-text("Brio Eveniunt")');
  await page.waitForTimeout(500);
  b = await band(page);
  assert.equal(b.who, 'Brio Eveniunt, complete');
  assert.equal(b.blocks.Done, 0);
  assert.equal(b.huge, b.heads[0]);
  assert.ok(b.inside && b.wide <= 0, 'no sideways scroll');
  assert.ok(b.height <= 140, 'band height ' + b.height);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the band also tops a list of levels', async () => {
  const { ctx, page, errors } = await open(860);
  await page.evaluate(() => { window.__tracker.setView('sec', 'levels'); window.__tracker.openAll(); });
  await page.waitForTimeout(400);
  const b = await band(page);
  assert.ok(b && b.huge.endsWith('%') && b.inside && b.wide <= 0);
  assert.equal(b.old, 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});
