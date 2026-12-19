'use strict';
// The status line (D9): the message that follows an action is one slim line with an accent edge; what it offers (Undo) is a
// text link, not a bordered button; on a phone it sits above the bottom bar. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-status.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

for (const width of [1440, 701, 360]) {
  test('status line at ' + width + ': one slim line with an accent edge and Undo as a text link', async () => {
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
    await page.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'orchestrion'); });
    await page.waitForSelector('.gh .c[data-gc="c1"]');
    await page.locator('.gh .c[data-gc="c1"]').first().click();
    await page.locator('.gh .c[data-gc="c1"]').first().click();
    await page.waitForSelector('#toast .toast-btn');
    const m = await page.evaluate(() => {
      const t = document.querySelector('#toast'), b = t.querySelector('.toast-btn'), tr = t.getBoundingClientRect(), br = b.getBoundingClientRect();
      const ts = getComputedStyle(t), bs = getComputedStyle(b), bar = document.querySelector('#bottombar');
      return {
        text: t.textContent, btn: b.textContent, h: tr.height, w: tr.width, vw: window.innerWidth, bottom: tr.bottom, vh: window.innerHeight,
        barTop: bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : null,
        edge: ts.borderLeftWidth, radius: ts.borderTopLeftRadius, italic: ts.fontStyle, shadow: ts.boxShadow,
        btnBorder: bs.borderTopWidth, btnBg: bs.backgroundColor, btnLine: bs.textDecorationLine, btnH: br.height, link: b.classList.contains('ol-btn-q'),
      };
    });
    assert.equal(m.btn, 'Undo');
    assert.equal(m.edge, '4px', 'an accent edge');
    assert.equal(m.radius, '0px', 'square, not a rounded pill');
    assert.equal(m.italic, 'normal');
    assert.equal(m.shadow, 'none');
    assert.ok(m.h >= 40 && m.h <= 64, 'one slim line, not a tall box: ' + m.h);
    assert.ok(m.w <= m.vw - 20, 'inside the window');
    assert.equal(m.btnBorder, '0px', 'Undo has no border');
    assert.equal(m.btnBg, 'rgba(0, 0, 0, 0)', 'Undo has no fill');
    assert.equal(m.btnLine, 'underline', 'Undo is a text link');
    assert.ok(m.link, 'it is the shared text link');
    assert.ok(m.btnH >= (width <= 700 ? 40 : 36), 'Undo is big enough to tap: ' + m.btnH);
    if (width <= 700) assert.ok(m.bottom <= m.barTop + 0.5, 'above the bottom bar');
    else assert.equal(m.barTop, null);
    await page.click('#toast .toast-btn');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
