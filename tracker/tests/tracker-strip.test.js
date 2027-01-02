'use strict';
// The strip of characters on top of the band (look B): every character's name and percent for the screen (the same figure
// as the column head), one tap or Enter chooses the character, and on a phone it stays at the top while the page scrolls.
// It is on the Overview, on lists and on the search page, not on Live. Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-strip.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

const NAMES = ['Alba Eveniunt', 'Brio Eveniunt', 'Cara Eveniunt', 'Dain Eveniunt', 'Edda Eveniunt', 'Faye Eveniunt', 'Gale Eveniunt', 'Hale Eveniunt'];
async function open(width, chars, names = NAMES) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', String(chars));
  if (names) for (let i = 0; i < chars; i++) await page.fill('[data-name="' + i + '"]', names[i]);
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const show = async (page, sid) => {
  await page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
  await page.waitForSelector('#page .er');
  await page.waitForTimeout(300);
};
const strip = (page) => page.evaluate(() => {
  const s = document.querySelector('#page #charbar'), band = document.querySelector('#page .tr-band');
  if (!s) return null;
  const box = s.getBoundingClientRect();
  const cells = [...s.querySelectorAll('button')].map((b) => {
    const r = b.getBoundingClientRect(), pc = b.querySelector('.tr-who-pct');
    return { id: b.dataset.solo, name: b.querySelector('.tr-who-name').textContent, pct: pc.textContent, pressed: b.getAttribute('aria-pressed') === 'true', label: b.getAttribute('aria-label'),
      height: r.height, inside: r.left >= box.left - 0.5 && r.right <= box.right + 0.5, clipped: pc.scrollWidth > pc.clientWidth + 1 };
  });
  const head = document.querySelector('#page .lr.lh');
  const heads = head ? [...head.querySelectorAll('.c')] : [];
  return {
    cells, heads: heads.map((c) => c.querySelector('.pc').textContent), marked: heads.map((c) => c.classList.contains('tr-colhead-on')),
    shownHeads: heads.filter((c) => getComputedStyle(c).display !== 'none').length,
    huge: band.querySelector('.tr-huge b').textContent, title: band.querySelector('h1').textContent, under: band.querySelector('.tr-huge small').textContent,
    height: box.height, top: box.top, overflow: s.scrollWidth - s.clientWidth, wide: document.documentElement.scrollWidth - window.innerWidth,
    old: document.querySelectorAll('.charbar, #page .p-head').length
  };
});
const chosen = (s) => s.cells.filter((c) => c.pressed).map((c) => c.id);
const saveText = (page) => page.evaluate(() => JSON.stringify(window.__tracker.ST));
const boxes = (page, c) => page.locator('#page .er .tk[data-c="' + c + '"]:not(.on):not(.na)');

test('on a computer every character has a name and percent above the band, and a click chooses whose figures it shows', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await show(page, 'mounts');
  for (let i = 0; i < 4; i++) await boxes(page, 'c2').first().click();
  await page.waitForTimeout(1200);
  let s = await strip(page);
  assert.deepEqual(s.cells.map((c) => c.name), NAMES.slice(0, 2));
  assert.deepEqual(s.cells.map((c) => c.pct), s.heads);
  assert.notEqual(s.cells[1].pct, s.cells[0].pct);
  assert.deepEqual(chosen(s), ['c1']);
  assert.ok(s.cells[1].label.startsWith('Brio Eveniunt, ') && s.cells[1].label.endsWith(' percent'), s.cells[1].label);
  assert.ok(s.cells.every((c) => c.height >= 36));
  assert.equal(s.old, 0, 'no separate bar and no old heading');
  const before = await saveText(page);
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(500);
  s = await strip(page);
  assert.deepEqual(chosen(s), ['c2']);
  assert.equal(s.huge, s.cells[1].pct);
  assert.equal(s.under, 'Brio Eveniunt, complete');
  assert.deepEqual(s.marked, [false, true], 'the chosen column head is marked');
  assert.equal(s.shownHeads, 2, 'both columns stay');
  assert.equal(await saveText(page), before, 'choosing writes nothing to the save');
  assert.equal(await page.evaluate(() => Object.values(localStorage).some((v) => v.includes('"solo":"c2"'))), true, 'the choice is kept on the device');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the keyboard chooses a character with Enter and stays on that button', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await show(page, 'mounts');
  await page.locator('#charbar button[data-solo="c2"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  assert.deepEqual(chosen(await strip(page)), ['c2']);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.solo || ''), 'c2');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a tick moves only that character in the strip, and the strip stays equal to the column heads', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await show(page, 'mounts');
  const before = await strip(page);
  for (let i = 0; i < 5; i++) await boxes(page, 'c2').first().click();
  await page.waitForTimeout(400);
  const after = await strip(page);
  assert.equal(after.cells[0].pct, before.cells[0].pct);
  assert.notEqual(after.cells[1].pct, before.cells[1].pct);
  assert.deepEqual(after.cells.map((c) => c.pct), after.heads);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the Overview has the strip and the band', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  const s = await strip(page);
  assert.equal(s.title, 'Overview');
  assert.equal(s.cells.length, 2);
  assert.equal(s.huge, s.cells[0].pct);
  assert.deepEqual(s.cells.map((c) => c.pct), s.heads);
  assert.equal(s.old, 0);
  assert.ok(await page.locator('#page .ov-table').count());
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the search page has them too, with the number of matches, and follows a tick', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page .gh');
  await page.waitForTimeout(600);
  await page.locator('#page .gh .c0').first().click();
  await page.waitForSelector('#page .er .tk');
  let s = await strip(page);
  assert.ok(s.title.includes('chocobo'), s.title);
  assert.equal(s.under, 'matching entries');
  assert.ok(Number(s.huge.replace(/[^0-9]/g, '')) > 20, s.huge);
  assert.deepEqual(s.cells.map((c) => c.pct), s.heads);
  const before = s;
  for (let i = 0; i < 3; i++) await boxes(page, 'c1').first().click();
  await page.waitForTimeout(400);
  s = await strip(page);
  assert.notEqual(s.cells[0].pct, before.cells[0].pct);
  assert.deepEqual(s.cells.map((c) => c.pct), s.heads);
  assert.equal(s.huge, before.huge);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone all eight cells are in view, the strip stays at the top while scrolling, and a tap keeps the place', async () => {
  const { ctx, page, errors } = await open(360, 8);
  await show(page, 'mounts');
  let s = await strip(page);
  assert.equal(s.cells.length, 8);
  assert.ok(s.cells.every((c) => c.inside && !c.clipped), 'every cell in view: ' + JSON.stringify(s.cells));
  assert.ok(s.overflow <= 0 && s.wide <= 0, 'nothing to scroll sideways');
  assert.ok(s.height <= 44, 'height ' + s.height);
  assert.ok(s.cells.every((c) => c.height >= 40));
  await page.evaluate(() => window.scrollTo(0, 3000));
  await page.waitForTimeout(300);
  s = await strip(page);
  assert.ok(Math.abs(s.top) <= 1, 'pinned at the top, at ' + s.top);
  const first = await page.evaluate(() => { const r = [...document.querySelectorAll('#ledger .er')].find((e) => e.getBoundingClientRect().top >= 120); return { k: r.dataset.k, top: r.getBoundingClientRect().top }; });
  await page.click('#charbar button[data-solo="c3"]');
  await page.waitForTimeout(500);
  s = await strip(page);
  assert.deepEqual(chosen(s), ['c3']);
  assert.equal(s.shownHeads, 1);
  const now = await page.evaluate((k) => document.querySelector('#ledger .er[data-k="' + k + '"]').getBoundingClientRect().top, first.k);
  assert.ok(Math.abs(now - first.top) <= 2, 'the page did not jump: ' + first.top + ' to ' + now);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a tap on a name while a level is being typed saves the level and chooses that character in one tap', async () => {
  const { ctx, page, errors } = await open(360, 2);
  await show(page, 'levels');
  const field = page.locator('#page .lvl[data-c="c1"]').first();
  const k = await field.getAttribute('data-k');
  await field.click();
  await page.keyboard.type('9');
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(700);
  assert.deepEqual(chosen(await strip(page)), ['c2']);
  assert.equal(await page.evaluate((key) => window.__tracker.ST.vals.c1[key], k), 9);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with eight characters each strip figure is the figure of its column head, on a computer and on a phone', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width, 8);
    await show(page, 'mounts');
    await page.locator('#page .gh .c[data-gc="c1"]').first().click();
    await page.waitForTimeout(600);
    const s = await strip(page);
    assert.ok(s.cells[0].pct !== '0%', 'something is ticked: ' + s.cells[0].pct);
    const heads = width > 700 ? s.heads : [s.heads[0]];
    assert.deepEqual(s.cells.slice(0, heads.length).map((c) => c.pct), heads, 'at ' + width);
    if (width <= 700) assert.equal(await page.locator('#charbar .tr-who-pct').first().evaluate((e) => getComputedStyle(e).fontSize), '13px');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

// Owner's choice (2026-12-27): on a computer the full names wrap onto further rows; on a phone, names that would be cut to
// the same letters give way to the character's number (1 to 8), in the strip and in the column head.
const names = (page) => page.locator('#charbar .tr-who-name').allTextContents();
const headName = (page) => page.evaluate(() => [...document.querySelectorAll('#page .lh .c')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => c.querySelector('.nm').textContent));

// a phone names its one column in the chapter heads
const chapName = (page) => page.evaluate(() => [...new Set([...document.querySelectorAll('#page .gh .tr-colname')].map((e) => e.textContent))]);

test('on a computer eight characters wrap onto more rows: every full name in view, nothing to scroll', async () => {
  for (const width of [1440, 900]) {
    const { ctx, page, errors } = await open(width, 8);
    await show(page, 'mounts');
    const m = await page.evaluate(() => {
      const s = document.querySelector('#charbar'), box = s.getBoundingClientRect();
      const r = [...s.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
      return { inside: r.filter((x) => x.left >= box.left - 0.5 && x.right <= box.right + 0.5 && x.top >= box.top - 0.5 && x.bottom <= box.bottom + 0.5).length, rows: new Set(r.map((x) => Math.round(x.top))).size, over: s.scrollWidth - s.clientWidth, wide: document.documentElement.scrollWidth - window.innerWidth };
    });
    assert.equal(m.inside, 8, 'all in view at ' + width + ': ' + JSON.stringify(m));
    assert.ok(m.over <= 0 && m.wide <= 0, 'nothing to scroll sideways: ' + JSON.stringify(m));
    assert.ok(width === 1440 ? m.rows === 2 : m.rows >= 2, 'rows at ' + width + ': ' + m.rows);
    assert.deepEqual(await names(page), NAMES);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone eight unnamed characters show their numbers, in the strip and in the chapter heads', async () => {
  const { ctx, page, errors } = await open(360, 8, null);
  await show(page, 'mounts');
  assert.deepEqual(await names(page), ['1', '2', '3', '4', '5', '6', '7', '8']);
  assert.deepEqual(await chapName(page), ['1']);
  await page.click('#charbar button[data-solo="c3"]');
  await page.waitForTimeout(500);
  assert.deepEqual(await chapName(page), ['3']);
  assert.ok((await page.locator('#charbar button[data-solo="c3"]').getAttribute('aria-label')).startsWith('Character 3, '), 'the full name is still said');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone only the names that would look the same become numbers', async () => {
  const list = ['Alba Eveniunt', 'Alba Otherworld'].concat(NAMES.slice(2));
  const { ctx, page, errors } = await open(360, 8, list);
  await show(page, 'mounts');
  assert.deepEqual(await names(page), ['1', '2'].concat(NAMES.slice(2)));
  assert.deepEqual(await chapName(page), ['1']);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone names that can be told apart stay as they are', async () => {
  for (const [chars, list, want] of [[8, NAMES, NAMES], [2, null, ['Character 1', 'Character 2']]]) {
    const { ctx, page, errors } = await open(360, chars, list);
    await show(page, 'mounts');
    assert.deepEqual(await names(page), want);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('when the screen gets wider the names come back, also on the Overview', async () => {
  const { ctx, page, errors } = await open(360, 5, null);
  assert.deepEqual(await names(page), ['1', '2', '3', '4', '5']);
  await page.setViewportSize({ width: 700, height: 800 });
  await page.waitForTimeout(700);
  assert.deepEqual(await names(page), [1, 2, 3, 4, 5].map((n) => 'Character ' + n));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with one character the strip is plain text', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  await show(page, 'mounts');
  assert.equal(await page.locator('#charbar button').count(), 0);
  const text = await page.locator('#charbar').textContent();
  assert.ok(text.includes('Alba Eveniunt') && text.includes('%'), text);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a Live page has no strip', async () => {
  const { ctx, page, errors } = await open(360, 2);
  await page.evaluate(() => window.__tracker.setView('weather'));
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#charbar').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});
