'use strict';
// The Tracker's other windows in the shared parts (look B): a square sheet, one main action, tap sizes. The window for
// saved data that cannot be read has no Close button and cannot be dismissed. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-dialogs.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const os = require('os');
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
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (/^(file|blob|data):/.test(u)) return r.continue();
    if (u.indexOf('https://ffxivcollect.com/api/characters/') === 0) {
      const body = u.endsWith('/mounts/owned') ? '[{"id":1}]' : u.endsWith('/owned') ? '[]' : '{}';
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body });
    }
    return r.abort();
  });
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(6500);
  return { ctx, page, errors };
}
const settings = async (page, tab) => { await page.click('[data-act="settings"]'); await page.click('#dlg [data-tab="' + tab + '"]'); await page.waitForTimeout(250); };
// what every window must be: a square sheet with its title, one main action, no old parts, controls at tap size
async function sheet(page, width, title, what) {
  await page.waitForSelector('#dlg[open] .tr-sheet-t:has-text("' + title + '")');
  await page.waitForTimeout(250);
  const m = await page.evaluate(([min]) => {
    const d = document.querySelector('#dlg');
    const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    return {
      radius: getComputedStyle(d).borderTopLeftRadius,
      primary: [...d.querySelectorAll('.ol-btn-p')].map((b) => b.textContent),
      old: d.querySelectorAll('.btn, .seg2, h3').length,
      small: [...d.querySelectorAll('button, a[href], select, input:not([type=checkbox])')].filter(seen).filter((e) => e.getBoundingClientRect().height < min - 0.5).map((e) => e.textContent.trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)),
      side: d.scrollWidth - d.clientWidth
    };
  }, [width > 700 ? 36 : 40]);
  assert.equal(m.radius, '0px', what);
  assert.equal(m.primary.length, 1, what + ': ' + m.primary.join());
  assert.equal(m.old, 0, what + ' old parts');
  assert.deepEqual(m.small, [], what + ' at ' + width);
  assert.ok(m.side <= 0, what + ' scrolls sideways by ' + m.side);
  return m.primary[0];
}
const closed = (page) => page.waitForFunction(() => !document.querySelector('#dlg').open);

test('fill in what the ticks prove', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await page.evaluate(() => { const t = window.__tracker; const k = [...t.IDX.byKey].find(([x, h]) => h.e.n === 'The Ultimate Weapon' && x.startsWith('quests-msq-'))[0]; t.ST.ticks.c1[k] = 1; t.render(); });
    await settings(page, 'count');
    await page.click('#fill-links');
    assert.equal(await sheet(page, width, 'Fill in what your ticks prove', 'fill'), 'Tick them');
    await page.click('#dlg [data-close]');
    await closed(page);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a desktop-app import and its report', async () => {
  const save = { version: '1.0.5', 'starting-class': '', custom: {}, 'bookmarked-groups': [], 'bookmarked-tasks': [], overall: { character: { 'mount-guide': { 1: 'Y' } }, travel: { porters: { 'la-noscea': { 0: 'Y' } } } } };
  const file = path.join(os.tmpdir(), 'Sheet Hero (World) - FFXIV Completionist.json');
  fs.writeFileSync(file, JSON.stringify(save));
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await settings(page, 'data');
    await page.setInputFiles('#desk-files', file);
    assert.equal(await sheet(page, width, 'Import desktop-app saves', 'import'), 'Import');
    const pressed = () => page.$$eval('#dlg [data-im][aria-pressed="true"]', (a) => a.map((e) => e.dataset.im));
    assert.deepEqual(await pressed(), ['add']);
    await page.click('#dlg [data-im="replace"]');
    assert.deepEqual(await pressed(), ['replace']);
    await page.click('#do-import');
    assert.equal(await sheet(page, width, 'Import finished', 'report'), 'Done');
    await page.click('#dlg [data-close]');
    await closed(page);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a disagreement with FFXIV Collect: choices as one control, Apply as the main action, and a Close button', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await page.evaluate(() => { const t = window.__tracker; t.ST.chars[0].lodestone = '12345678'; const k = t.IDX.sections.find((s) => s.id === 'mounts').groups[0].keys.find((x) => (t.IDX.byKey.get(x).e.fc || t.IDX.byKey.get(x).e.i) !== 1); t.ST.ticks.c1[k] = 1; t.render(); });
    await settings(page, 'online');
    await page.click('#fc-now');
    assert.equal(await sheet(page, width, 'Online and this device disagree', 'disagreement'), 'Apply');
    assert.ok(await page.locator('#dlg .ol-seg [data-pick]').count() >= 2);
    const first = page.locator('#dlg [data-pick][data-v="remote"]').first();
    await first.click();
    assert.equal(await first.getAttribute('aria-pressed'), 'true');
    await page.click('#dlg .tr-sheet-head [data-close]');
    await closed(page);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('saved data that cannot be read: the download is the main action and the window cannot be dismissed', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('eveniunt-command-center', 1); r.onsuccess = () => { const t = r.result.transaction('save', 'readwrite'); const s = t.objectStore('save'); const g = s.get('main'); g.onsuccess = () => { const d = g.result; d.modules.tracker.ticks = 'broken'; s.put(d, 'main'); }; t.oncomplete = res; }; }));
    await page.reload();
    await page.waitForSelector('#dl-bad', { timeout: 30000 });
    assert.equal(await sheet(page, width, 'Saved data could not be read', 'rescue'), 'Download the unreadable data');
    assert.equal(await page.locator('#dlg [data-close]').count(), 0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.mouse.click(4, 4);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#dlg[open] #dl-bad').count(), 1, 'still there');
    // going on to set up characters and closing that window brings the rescue back, not a blank page
    await page.click('#go-on');
    await page.waitForSelector('#dlg[open] #nchars');
    await page.click('#dlg [data-close]');
    await page.waitForSelector('#dlg[open] #dl-bad');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});
