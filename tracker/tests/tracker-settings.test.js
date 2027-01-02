'use strict';
// The Tracker settings window in the shared parts (look B): the same tabs and contents, a square sheet, labelled
// fields, one main action a tab, tap sizes. Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-settings.test.js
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
  await page.selectOption('#nchars', '2');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(6500);
  await page.click('[data-act="settings"]');
  await page.waitForSelector('#dlg[open]');
  return { ctx, page, errors };
}
const TABS = ['chars', 'count', 'data', 'online', 'cloud', 'look', 'about'];

test('every tab is in the shared parts: tabs as one control, tap sizes, one main action, nothing sideways', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    assert.equal(await page.locator('#dlg .tr-sheet-t').textContent(), 'Tracker settings');
    assert.equal(await page.locator('#dlg .tr-sheet-head [data-close]').textContent(), 'Close');
    assert.equal(await page.locator('#dlg .ol-seg [data-tab]').count(), 7);
    for (const tab of TABS) {
      await page.click('#dlg [data-tab="' + tab + '"]');
      await page.waitForTimeout(250);
      const m = await page.evaluate(([min]) => {
        const d = document.querySelector('#dlg');
        const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0'; };
        return {
          pressed: [...d.querySelectorAll('[data-tab][aria-pressed="true"]')].map((b) => b.dataset.tab),
          focus: document.activeElement && document.activeElement.getAttribute('data-tab'),
          old: d.querySelectorAll('.btn:not(#s-appearance .btn), .set-nav').length, // the Appearance panel is the Atelier's shared module
          primary: d.querySelectorAll('.ol-btn-p').length,
          small: [...d.querySelectorAll('button, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color]):not([type=range]), select')].filter(seen).filter((e) => e.getBoundingClientRect().height < min - 0.5).map((e) => (e.textContent || e.id || e.className).trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)),
          side: d.scrollWidth - d.clientWidth
        };
      }, [width > 700 ? 36 : 40]);
      assert.deepEqual(m.pressed, [tab]);
      assert.equal(m.focus, tab, 'the cursor stays on the tab');
      assert.equal(m.old, 0, tab + ' old parts');
      assert.equal(m.primary, 1, tab + ' main actions');
      assert.deepEqual(m.small, [], tab + ' at ' + width);
      assert.ok(m.side <= 0, tab + ' scrolls sideways by ' + m.side);
    }
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('characters have labelled fields; Save characters keeps what was typed, Close leaves it', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    assert.equal(await page.locator('#dlg .tr-charrow').count(), 2);
    const unlabelled = await page.evaluate(() => [...document.querySelectorAll('#dlg .tr-charrow input, #dlg .tr-charrow select')].filter((e) => !(e.labels && e.labels.length)).length);
    assert.equal(unlabelled, 0);
    assert.equal(await page.locator('#dlg .ol-btn-p').textContent(), 'Save characters');
    const names = () => page.evaluate(() => window.__tracker.ST.chars.map((c) => c.name));
    await page.fill('#dlg [data-cname="c1"]', 'Not kept');
    await page.click('#dlg .tr-sheet-head [data-close]');
    assert.deepEqual(await names(), ['Character 1', 'Character 2']);
    await page.click('[data-act="settings"]');
    await page.fill('#dlg [data-cname="c1"]', 'Alba');
    await page.fill('#dlg [data-lode="c2"]', '12345678');
    await page.selectOption('#dlg [data-ccls="c1"]', 'cnj');
    await page.click('#dlg #save-chars');
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => window.__tracker.ST.chars.map((c) => [c.name, c.cls || null, c.lodestone || null])), [['Alba', 'cnj', null], ['Character 2', null, '12345678']]);
    await page.click('#dlg [data-tab="count"]');
    await page.click('#dlg .tr-done');
    assert.equal(await page.locator('#dlg[open]').count(), 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});
