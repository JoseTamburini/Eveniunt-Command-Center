'use strict';
// Eveniunt Atelier end-to-end tests: the built single file in headless Chromium, opened from file://
// with every non-local request aborted. Run: node tools/build.js && node --test tests/atelier.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('playwright');
const A = path.join(__dirname, '..');
const URL = 'file://' + path.join(A, 'dist', 'eveniunt-atelier.html');
const FIX = require(path.join(__dirname, 'fixtures', 'raphael-cli.json'));

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(opts = {}) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1440, height: 1000 } }, opts.context || {}));
  if (opts.stored) await ctx.addInitScript(([k, v]) => { for (let i = 0; i < k.length; i++) if (v[i] !== null) localStorage.setItem(k[i], JSON.stringify(v[i])); }, [Object.keys(opts.stored), Object.values(opts.stored)]);
  if (opts.blockStorage) await ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
  if (opts.init) await ctx.addInitScript(opts.init);
  const page = await ctx.newPage();
  const errors = [], external = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await ctx.route('**/*', r => { const u = r.request().url(); if (/^(file|blob|data):/.test(u)) return r.continue(); external.push(u); return r.abort(); });
  if (opts.patch) await ctx.route(URL, r => { let body = require('fs').readFileSync(path.join(A, 'dist', 'eveniunt-atelier.html'), 'utf8'); for (const [from, to] of opts.patch) { assert.ok(body.includes(from), 'the patch target exists: ' + from); body = body.replace(from, () => to); } return r.fulfill({ status: 200, contentType: 'text/html', body }); }); // seen-failing runs: the built script with the old behaviour put back
  await page.goto(URL);
  await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier, null, { timeout: 30000 });
  return { ctx, page, errors, external };
}
async function setStats(page, job, st) {
  await page.click(`[data-act=job][data-v="${job}"]`);
  for (const [k, v] of Object.entries(st)) { await page.fill(`[data-stat=${k}]`, String(v)); await page.dispatchEvent(`[data-stat=${k}]`, 'change'); }
}
async function pickRecipe(page, query, id) {
  if (await page.isChecked('#activejob')) await page.uncheck('#activejob');
  await page.fill('#q', query);
  await page.waitForSelector(`[data-act=recipe][data-v="${id}"]`);
  await page.click(`[data-act=recipe][data-v="${id}"]`);
}
const solved = page => page.waitForFunction(() => window.__atelier.S.result && !window.__atelier.S.solving, null, { timeout: 300000 });
const result = page => page.evaluate(() => { const r = window.__atelier.S.result; return r && { error: r.error, actions: r.actions, v: r.v && { quality: r.v.quality, reliable: r.v.reliable, normalOk: r.v.normalOk, mc: r.v.mc, rs: r.v.rs }, esc: r.escalation, guideEst: r.guideEst, fromHistory: r.fromHistory }; });

test('opens offline: no external requests, no errors, engine + data embedded', async () => {
  const { ctx, page, errors, external } = await open();
  const info = await page.evaluate(() => ({ scripts: [...document.scripts].filter(s => s.src).length, links: document.querySelectorAll('link[href]').length,
    experts: window.__atelier.call('expert_recipe_count'), recipes: window.__atelier.call('search_recipes', '', 'en', -1, 100000).length }));
  assert.equal(info.scripts, 0); assert.equal(info.links, 0);
  // opened from disk there is no shell to go back to: no Command Center link and no hand-over notice (gate 1D)
  assert.equal(await page.$('a[data-cc-back]'), null); assert.equal(await page.$('[data-handover]'), null);
  assert.equal(info.experts, 544);
  assert.ok(info.recipes > 13000, `${info.recipes} recipes`);
  assert.deepEqual(errors, []); assert.deepEqual(external, []);
  await ctx.close();
});

test('solver parity: the embedded Raphael returns the native raphael-cli rotation, and the guide engine agrees on the numbers', async () => {
  const { ctx, page } = await open();
  for (const c of FIX.cases) {
    const out = await page.evaluate(({ c }) => {
      const B = window.__raphael;
      const req = JSON.stringify({ recipeId: c.recipeId, stats: { craftsmanship: c.stats[0], control: c.stats[1], cp: c.stats[2], level: 100, manipulation: true } });
      const r = JSON.parse(B.solve(req, () => {}, () => {}));
      const acts = JSON.parse(B.actions('en'));
      const sim = JSON.parse(B.simulate(req, Uint32Array.from(r.actions)));
      // replay with the guide engine under Normal conditions
      const rs = sim.settings, CS = window.CS;
      const st = { maxProgress: rs.maxProgress, maxQuality: rs.maxQuality, maxDurability: rs.maxDurability, maxCp: rs.maxCp, baseProgress: rs.baseProgress,
        baseQuality: rs.baseQuality, level: rs.jobLevel, specialist: false, manipulation: true, expert: false, condFlag: 15 };
      let s = CS.initialState(st);
      const map = { MasterMend: 'MastersMend', WasteNot2: 'WasteNotII' };
      for (const i of r.actions) { const k = acts[i].key; s = CS.apply(CS.A[map[k] || k], s, st, true); s.cond = 0; }
      return { keys: r.actions.map(i => acts[i].key), last: sim.steps[sim.steps.length - 1], eng: { progress: s.progress, quality: s.quality, durability: s.durability, cp: s.cp } };
    }, { c });
    assert.deepEqual(out.keys, c.actions, `recipe ${c.recipeId} rotation`);
    assert.equal(out.last.progress, c.progress); assert.equal(out.last.quality, c.quality);
    assert.deepEqual(out.eng, { progress: out.last.progress, quality: out.last.quality, durability: out.last.durability, cp: out.last.cp }, `guide engine vs Raphael, recipe ${c.recipeId}`);
  }
  await ctx.close();
});

test('macro text matches Raphael\'s own unit test (default settings, every action)', async () => {
  const { ctx, page } = await open();
  const cards = await page.evaluate(() => {
    const B = window.__raphael; const n = JSON.parse(B.actions('en')).length;
    return JSON.parse(B.macros('{}', Uint32Array.from(Array.from({ length: n }, (_, i) => i)), 'en'));
  });
  assert.equal(cards.length, 3);
  assert.deepEqual(cards.map(c => c.duration), [40, 44, 14]);
  assert.equal(cards[0].text.split('\n')[0], '/ac "Basic Synthesis" <wait.3>');
  assert.equal(cards[2].text, '/ac "Trained Perfection" <wait.3>\n/ac "Duty Action II" <wait.2>\n/ac "Rapid Synthesis" <wait.3>\n/ac "Hasty Touch" <wait.3>\n/ac "Hasty Touch" <wait.3>');
  const withAll = await page.evaluate(() => JSON.parse(window.__raphael.macros(JSON.stringify({ notificationEnabled: true, introEnabled: true, notificationSound: 7 }), Uint32Array.from([0, 1, 2]), 'en')));
  assert.equal(withAll[0].text, '/macrolock\n/ac "Basic Synthesis" <wait.3>\n/ac "Basic Touch" <wait.3>\n/ac "Master\'s Mend" <wait.3>\n/echo Macro finished (1/1) <se.7>');
  await ctx.close();
});

test('UI: level-80 expert at endgame stats -> reliable macro verdict, cards copyable', async () => {
  const { ctx, page, errors } = await open();
  await setStats(page, 0, { craftsmanship: 5800, control: 5600, cp: 750, level: 100 });
  await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
  await page.click('[data-act=solve]');
  await solved(page);
  const r = await result(page);
  assert.equal(r.v.reliable, true, JSON.stringify(r.v));
  assert.equal(r.v.mc.hits, r.v.mc.n);
  assert.ok(await page.locator('.verdict.reliable').isVisible());
  assert.equal(await page.locator('.ribbon-flag').count(), 0);
  assert.ok(await page.locator('.card').count() >= 1);
  assert.ok(await page.locator('.col').count() === r.actions.length, 'one loom column per action');
  // every action card shows the in-game icon of the selected crafter
  const icons = await page.evaluate(() => [...document.querySelectorAll('.loom .tile')].map(t => { const i = t.querySelector('img'); return i ? i.getAttribute('src') : null; }));
  assert.equal(icons.length, r.actions.length);
  assert.ok(icons.every(Boolean), 'icon on every action card');
  assert.ok(await page.locator('.chart-svg .l-qual').count() === 1 && (await page.locator('.chart-svg').boundingBox()).height >= 180, 'full-size step chart');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('UI: hard expert at mid stats -> guide banner, macro marked not recommended, food check finishes, guide works with keys and undo', async () => {
  const { ctx, page, errors } = await open();
  await setStats(page, 0, { craftsmanship: 2900, control: 2850, cp: 560, level: 80 });
  await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
  await page.click('[data-act=solve]');
  await solved(page);
  let r = await result(page);
  assert.equal(r.v.reliable, false);
  // D8: the flag follows the verdict rule, which needs the guide estimate
  await page.waitForFunction(() => window.__atelier.S.result.guideEst, null, { timeout: 60000 });
  const kind = await page.evaluate(() => window.__atelier.verdictKind(window.__atelier.S.result.v, window.__atelier.S.result.guideEst));
  if (kind === 'macro') {
    assert.ok(await page.locator('.verdict.macro').isVisible());
    assert.equal(await page.locator('.ribbon-flag').count(), 0, 'macro is the best option: nothing marked');
  } else {
    assert.ok(await page.locator('.verdict.guide, .verdict.pending').first().isVisible());
    assert.equal(await page.locator('.ribbon-flag').count(), 1, 'one flag, above the macro column only (N2)');
    assert.equal(await page.locator('.rot-main .ribbon-flag').count(), 0, 'none above the graph column');
    assert.ok(await page.locator('.rot-side .ribbon-flag').isVisible(), 'macro shown but flagged');
  }
  await page.waitForFunction(() => { const e = window.__atelier.S.result.escalation; return e && (e.done || e.found); }, null, { timeout: 300000 });
  r = await result(page);
  if (r.esc.found) {
    assert.ok(await page.locator('[data-act=apply-loadout]').isVisible());
    await page.click('[data-act=apply-loadout]');
    await solved(page);
    const after = await page.evaluate(() => window.__atelier.S.food);
    assert.ok(after && after.hq, 'loadout applied');
  }
  // guide
  await page.click('[data-act=guide] >> nth=0');
  await page.waitForFunction(() => window.__atelier.S.guide && !window.__atelier.S.guide.thinking && window.__atelier.S.guide.rec);
  const s0 = await page.evaluate(() => JSON.stringify(window.__atelier.S.guide.state));
  await page.keyboard.press('n');
  await page.waitForFunction(() => window.__atelier.S.guide.history.length === 1 && !window.__atelier.S.guide.thinking);
  await page.keyboard.press('u');
  await page.waitForFunction(() => window.__atelier.S.guide.history.length === 0 && !window.__atelier.S.guide.thinking);
  assert.equal(await page.evaluate(() => JSON.stringify(window.__atelier.S.guide.state)), s0);
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('UI: history persists across reload and loads instantly; RON config from Raphael pastes in; language switch localizes macros', async () => {
  const { ctx, page } = await open();
  await setStats(page, 7, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await pickRecipe(page, 'Rarefied Tacos de Carne Asada', 35829);
  await page.click('[data-act=solve]');
  await solved(page);
  const first = await result(page);
  assert.deepEqual(first.actions.length, FIX.cases[0].steps);
  await page.reload();
  await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier);
  assert.equal(await page.evaluate(() => window.__atelier.S.history.length), 1);
  await page.click('[data-act=solve]');
  await solved(page);
  const again = await result(page);
  assert.equal(again.fromHistory, true, 'identical parameters load from history');
  // Raphael RON config
  await page.click('[data-act=paste-cfg]');
  const ron = '(selected_job:3,crafter_stats:(' + Array.from({ length: 8 }, (_, i) => `(craftsmanship:${4000 + i},control:4100,cp:610,level:100,manipulation:true,heart_and_soul:true,quick_innovation:false)`).join(',') + '))';
  await page.fill('#cfgtext', ron);
  await page.click('dialog [data-d=load]');
  const st = await page.evaluate(() => ({ job: window.__atelier.S.job, s: window.__atelier.S.stats[3] }));
  assert.equal(st.job, 3); assert.equal(st.s.craftsmanship, 4003); assert.equal(st.s.heartAndSoul, true);
  // Japanese
  await page.selectOption('#locale', 'jp');
  await page.click('[data-act=job][data-v="7"]');
  await pickRecipe(page, 'タコス', 35829).catch(async () => { await page.fill('#q', ''); });
  const jp = await page.evaluate(() => JSON.parse(window.__raphael.macros('{}', Uint32Array.from([0, 1]), 'jp'))[0].text);
  assert.ok(!/Basic Synthesis/.test(jp) && /\/ac "/.test(jp), jp);
  await ctx.close();
});

test('UI: stellar missions and custom recipes; phone width has no sideways scroll; blocked storage still works', async () => {
  const { ctx, page, errors } = await open({ blockStorage: true });
  await page.click('[data-act=mode][data-v=missions]');
  await page.waitForSelector('.mission-h');
  assert.ok(await page.locator('.mission-h').count() > 0);
  await page.click('[data-act=mode][data-v=custom]');
  await page.fill('[data-custom=maxProgress]', '3000'); await page.dispatchEvent('[data-custom=maxProgress]', 'change');
  await page.fill('[data-custom=maxQuality]', '6000'); await page.dispatchEvent('[data-custom=maxQuality]', 'change');
  await page.click('[data-act=solve]');
  await solved(page);
  const r = await result(page);
  assert.ok(!r.error && r.actions.length > 0);
  assert.deepEqual(errors, []);
  await ctx.close();
  const m = await open({ context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
  assert.ok(await m.page.evaluate(() => document.documentElement.scrollWidth) <= 390);
  await m.page.click('[data-act=tab][data-pane=crafter]');
  assert.ok(await m.page.locator('#pane-crafter').isVisible());
  assert.ok(await m.page.evaluate(() => document.documentElement.scrollWidth) <= 390);
  await m.ctx.close();
});

test('AT-A7: phone: one-line band before a recipe is picked, Solve in a fixed bar above the bottom bar once one is, the page lands on the first macro card after a solve', async () => {
  for (const [w, h] of [[360, 800], [390, 844]]) {
    const { ctx, page, errors } = await open({ context: { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } });
    const geo = () => page.evaluate(() => {
      const hb = document.querySelector('.ol-hdr').getBoundingClientRect().bottom, r = (s) => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); };
      const bar = document.getElementById('solvebar'), tabs = r('.tabs'), b = r('[data-act=solve]');
      return { compact: document.getElementById('band').classList.contains('am-compact'), bandH: r('#band').height, first: (r('.am-list .item') || { top: 0 }).top - hb, barOn: getComputedStyle(bar).display !== 'none', barBottom: bar.getBoundingClientRect().bottom, tabsTop: tabs.top, solveTop: b && b.top, solveBottom: b && b.bottom, fixed: getComputedStyle(bar).position };
    });
    let g = await geo();
    assert.equal(g.compact, true, `${w}: the band is one line before a recipe is picked`); assert.ok(g.bandH <= 72, `band ${g.bandH}`);
    assert.ok(g.first <= 330, `${w}: the first recipe starts ${g.first} px under the header`);
    assert.equal(g.barOn, false, 'no Solve bar before a recipe is picked');
    assert.equal(await page.evaluate(() => document.querySelector('#pane-recipe input, #pane-recipe select, #pane-recipe button').id), 'q', 'search is the first field');
    await pickRecipe(page, 'Maple Lumber', 1008);
    g = await geo();
    assert.equal(g.compact, false, 'the full band returns once a recipe is picked'); assert.ok(g.bandH > 100);
    assert.equal(g.fixed, 'fixed'); assert.equal(g.barOn, true);
    assert.ok(g.solveTop >= 0 && g.solveBottom <= g.tabsTop && Math.abs(g.barBottom - g.tabsTop) <= 1, `Solve ${g.solveTop}-${g.solveBottom} sits just above the bottom bar at ${g.tabsTop}`);
    assert.equal(await page.locator('[data-act=solve]').count(), 1, 'one Solve button only');
    await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
    await page.addStyleTag({ content: '#pane-rotation .am-3 { padding-top: 1100px !important; }' }); // the card starts below the fold: the landing has to scroll
    await page.click('[data-act=solve]');
    await solved(page); await page.waitForTimeout(600);
    const land = await page.evaluate(() => { const c = document.querySelector('#pane-rotation .am-mrow').getBoundingClientRect(); return { pane: window.__atelier.S.pane, top: c.top, bottom: c.bottom, tabsTop: document.querySelector('.tabs').getBoundingClientRect().top, bar: getComputedStyle(document.getElementById('solvebar')).display }; });
    assert.equal(land.pane, 'rotation'); assert.ok(land.top >= 0 && land.bottom <= land.tabsTop, `the first macro card is in view (${land.top}-${land.bottom}, bar at ${land.tabsTop})`);
    assert.equal(land.bar, 'none', 'no Solve bar on the Macro part');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('AT-A7b: phone: the page lands on the first macro card when the work part opens from the bottom bar, on the guide step with its action, and on the first saved row (P3e)', async () => {
  const { ctx, page, errors } = await open({ context: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true } });
  const inView = (sel, act) => page.evaluate(([sel, act]) => {
    const hb = Math.max(0, document.querySelector('.ol-hdr').getBoundingClientRect().bottom), floors = [...document.querySelectorAll('.tabs, #solvebar')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.getBoundingClientRect().top);
    const floor = Math.min(...floors), t = document.querySelector(sel), a = document.querySelector(act), tr = t && t.getBoundingClientRect(), ar = a && a.getBoundingClientRect();
    return { ok: !!tr && !!ar && [tr, ar].every(r => r.width > 0 && r.top >= hb - 0.5 && r.bottom <= floor + 0.5), t: tr && [Math.round(tr.top), Math.round(tr.bottom)], a: ar && [Math.round(ar.top), Math.round(ar.bottom)], hb: Math.round(hb), floor: Math.round(floor), y: Math.round(scrollY) };
  }, [sel, act]);
  await pickRecipe(page, 'Maple Lumber', 1008);
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  // each target is pushed below the fold, so that the landing has to scroll
  await page.addStyleTag({ content: '#pane-rotation .am-3 { padding-top: 1100px !important; } #guide .am-guide-top { margin-bottom: 1100px !important; } .am-saved .am-hint { margin-bottom: 1100px !important; }' });
  await page.click('[data-act=solve]'); await solved(page); await page.waitForTimeout(500);
  const card = '#pane-rotation .am-mrow', copy = '#pane-rotation .am-mrow .copy';
  let g = await inView(card, copy); assert.ok(g.ok, 'after a solve ' + JSON.stringify(g));
  // the work part from the bottom bar
  await page.click('.tabs button[data-pane=recipe]'); await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('.tabs button[data-pane=rotation]'); await page.waitForTimeout(500);
  g = await inView(card, copy); assert.ok(g.ok && g.y > 500, 'the work part from the bottom bar ' + JSON.stringify(g));
  // the guide: at its start and at the next step; the page scrolls itself and the focus does not move
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => window.__atelier.openGuide());
  await page.waitForFunction(() => window.__atelier.S.guide && !window.__atelier.S.guide.thinking, null, { timeout: 30000 }); await page.waitForTimeout(500);
  const call = '#guide .am-call', orb = '#guide [data-act=g-cond]';
  g = await inView(call, orb); assert.ok(g.ok && g.y > 500, 'the guide step at its start ' + JSON.stringify(g));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator(orb).first().click(); // report the step done: the guide moves to the next one
  await page.waitForFunction(() => window.__atelier.S.guide && !window.__atelier.S.guide.thinking && window.__atelier.S.guide.history.length === 1, null, { timeout: 30000 }); await page.waitForTimeout(500);
  g = await inView(call, orb + ', #guide .am-call [data-act=g-restart]'); assert.ok(g.ok, 'the guide step after a step (a short recipe: the craft is complete, with its Next craft action) ' + JSON.stringify(g));
  const before = await page.evaluate(() => document.activeElement && document.activeElement.outerHTML.slice(0, 80));
  await page.evaluate(() => window.scrollTo(0, 0)); await page.evaluate(() => window.__atelier.renderRotation()); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.outerHTML.slice(0, 80)), before, 'a scroll does not move the focus');
  // the saved part
  await page.click('[data-act=g-close]');
  await page.evaluate(() => { document.querySelector('[data-act=save]').click(); });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => { const d = document.querySelector('.am-saved'); d.open = true; });
  await page.waitForSelector('.am-saved .am-lane', { state: 'visible' }); await page.waitForTimeout(500);
  g = await inView('.am-saved .am-lane', '.am-saved .am-lane [data-act^=load-]'); assert.ok(g.ok && g.y > 500, 'the first saved row ' + JSON.stringify(g));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('UI: full crafting-log lists for all 8 jobs, complete mission lists with class badges, per-job icons, HQ-material prompt', async () => {
  const { ctx, page, errors } = await open();
  for (let job = 0; job < 8; job++) {
    await page.click(`[data-act=job][data-v="${job}"]`);
    const want = await page.evaluate(j => window.__atelier.call('search_recipes', '', 'en', j, 1e6).length, job);
    const got = await page.locator('#results .item').count();
    assert.equal(got, want, `job ${job}: every recipe listed with no search`);
    const ids = await page.evaluate(() => [...document.querySelectorAll('#results .item')].map(b => +b.dataset.v));
    assert.equal(new Set(ids).size, ids.length, 'no duplicates');
    // the first page follows the game's crafting-log page order
    const log = await page.evaluate(j => { const d = JSON.parse(document.getElementById('atelier-data').textContent); return d.log.jobs[j][0][1]; }, job);
    const have = new Set(ids);
    assert.deepEqual(ids.slice(0, 5), log.filter(i => have.has(i)).slice(0, 5));
    assert.equal(await page.locator('#results .item .rank').count(), 198, 'all 198 Cosmic recipes of the job carry a class badge');
  }
  assert.match(await page.locator('#results .log-h').first().textContent(), /Lv 1–5/);
  // Stellar missions: complete, ordered by planet then class
  await page.click('[data-act=mode][data-v=missions]');
  await page.waitForSelector('.mission-h');
  assert.equal(await page.locator('#results .item').count(), 198);
  const ranks = await page.evaluate(() => [...document.querySelectorAll('#results .mission-h')].map(h => [h.querySelector('.zone').textContent, h.querySelector('.rank').textContent]));
  const order = ['D', 'C', 'B', 'A', 'EX', 'EX+', 'Master'];
  for (let i = 1; i < ranks.length; i++) if (ranks[i][0] === ranks[i - 1][0]) assert.ok(order.indexOf(ranks[i][1]) >= order.indexOf(ranks[i - 1][1]), 'class order within a planet');
  assert.equal(new Set(ranks.map(r => r[0])).size, 4, 'all four planets');
  // icons differ per job where the game's icons differ
  assert.notEqual(await page.evaluate(() => window.__atelier.iconUrl('Basic Synthesis', 0)), await page.evaluate(() => window.__atelier.iconUrl('Basic Synthesis', 6)));
  // HQ materials: loud prompt until set, then a confirmation
  await page.click('[data-act=mode][data-v=recipes]');
  const id = await page.evaluate(() => window.__atelier.call('search_recipes', 'Rarefied Tacos de Carne Asada', 'en', -1, 5)[0].id);
  await pickRecipe(page, 'Rarefied Tacos de Carne Asada', id);
  assert.ok(await page.locator('#hq-box.call').isVisible());
  assert.ok(await page.locator('.hq-nudge').isVisible(), 'prompt beside the Solve button');
  await page.click('.hq-nudge');
  await page.click('[data-act=hq-max]');
  assert.equal(await page.locator('#hq-box.call').count(), 0);
  assert.equal(await page.locator('.hq-nudge').count(), 0);
  assert.ok(await page.evaluate(() => window.__atelier.S.hqMat.some(x => x > 0)));
  assert.ok(await page.locator('#pane-crafter .hq-ok').isVisible());
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('UI: closing the guide returns to the workbook: slim banner, macro usable on request, reopening resumes', async () => {
  const { ctx, page, errors } = await open();
  await setStats(page, 0, { craftsmanship: 2900, control: 2850, cp: 560, level: 80 });
  await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
  await page.click('[data-act=solve]');
  await solved(page);
  await page.waitForFunction(() => window.__atelier.S.result.guideEst, null, { timeout: 60000 });
  await page.locator('.verdict [data-act=guide]').first().click();
  await page.waitForSelector('#guide:not(.hidden) .call');
  await page.waitForFunction(() => window.__atelier.S.guide && !window.__atelier.S.guide.thinking, null, { timeout: 20000 });
  await page.locator('#guide .orb').first().click();
  await page.waitForFunction(() => window.__atelier.S.guide && window.__atelier.S.guide.history.length === 1 && !window.__atelier.S.guide.thinking, null, { timeout: 20000 });
  await page.click('[data-act=g-close]');
  assert.ok(await page.evaluate(() => document.getElementById('guide').classList.contains('hidden')), 'guide closed');
  assert.equal(await page.locator('.verdict.guide').count(), 0, 'big banner gone after closing');
  assert.equal(await page.locator('.beacon').count(), 0);
  if (await page.locator('[data-act=use-macro]').count()) {
    await page.click('[data-act=use-macro]');
    assert.equal(await page.locator('.muted-wrap.not-rec').count(), 0, 'macro no longer greyed');
  }
  await page.locator('.verdict [data-act=guide]').first().click();
  await page.waitForSelector('#guide:not(.hidden)');
  assert.equal(await page.evaluate(() => window.__atelier.S.guide.history.length), 1, 'resumed where it stopped');
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(() => document.getElementById('guide').classList.contains('hidden')));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('UI: guide opens inside the workbook; accent and custom hex/RGB colours apply; dropdown lists follow the theme', async () => {
  const { ctx, page, errors } = await open({ context: { colorScheme: 'dark' } });
  await page.evaluate(() => { window.__atelier.S.mode = 'custom'; window.__atelier.S.custom.expert = true; });
  await page.click('[data-act=mode][data-v=custom]');
  await page.click('[data-act=guide]');
  await page.waitForSelector('#guide:not(.hidden)');
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('guide')).position), 'static', 'not a separate page');
  assert.ok(await page.evaluate(() => !!document.querySelector('.am-main > #guide')));
  assert.ok(await page.locator('#pane-recipe').isVisible(), 'the workbook stays visible');
  await page.click('[data-act=g-close]');
  const cssVar = n => page.evaluate(k => getComputedStyle(document.documentElement).getPropertyValue(k).trim(), n);
  await page.click('[data-act=settings]');
  assert.equal(await page.locator('.mode-tile').count(), 3, 'Mode: System, Light, Dark');
  await page.click('[data-look=toggle][data-v="shared:theme"]');
  // 21 since Electrope Skyline joined the Atelier's list (the app offers the same 21 everywhere); stronger than before: it is also checked by id
  assert.equal(await page.locator('[data-look=theme]').count(), 21, 'the 21 themes');
  assert.equal(await page.locator('[data-look=theme][data-v=electrope-skyline]').count(), 1, 'Electrope Skyline is offered once');
  // every theme must visibly tint the page: no background within 24 levels of pure white (light) or pure black (dark)
  const bgs = await page.evaluate(() => [...document.querySelectorAll('[data-look=theme]')].map(b => b.dataset.v));
  for (const id of bgs) {
    for (const mode of ['light', 'dark']) {
      await page.click('[data-look=mode][data-v=' + mode + ']');
      await page.click('[data-look=theme][data-v=' + id + ']');
      const hex = await cssVar('--paper'); const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
      const dist = mode === 'light' ? Math.max(...rgb.map(v => 255 - v)) : Math.max(...rgb);
      assert.ok(dist >= 24, id + ' ' + mode + ' background ' + hex + ' is too close to plain ' + (mode === 'light' ? 'white' : 'black'));
      await page.click('[data-look=toggle][data-v="shared:theme"]');
    }
  }
  await page.click('[data-look=mode][data-v=system]');
  await page.click('[data-look=theme][data-v=crystarium-dawnglass]');
  await page.click('[data-look=toggle][data-v="shared:theme"]');
  const names = (await page.locator('[data-look=theme]').allTextContents()).map(x => x.replace(/^Aa|✓$/g, ''));
  assert.deepEqual(names, names.slice().sort((x, y) => x.localeCompare(y, 'en', { sensitivity: 'base' })), 'alphabetical');
  assert.equal(await page.locator('[data-look=theme][data-v=chatgpt], [data-look=theme][data-v=dracula]').count(), 0, 'no ChatGPT or Codex themes');
  assert.equal(await cssVar('--paper'), '#0f2234', 'default theme: Crystarium Dawnglass (dark)');
  await page.click('[data-look=theme][data-v=abyssal-oath]');
  assert.equal(await cssVar('--paper'), '#1f0a10', 'Abyssal Oath dark');
  assert.equal(await cssVar('--lb-b'), '#ff3452', 'the wordmark follows the theme accent');
  assert.equal(await cssVar('--on-seal'), '#111111', 'Abyssal Oath dark: dark text on the accent (white is only 3.58:1)');
  await page.click('[data-look=toggle][data-v="shared:theme"]');
  await page.click('[data-look=theme][data-v=limsa-brineward]');
  assert.equal(await cssVar('--paper'), '#0f1b2b', 'Limsa Brineward dark background');
  await page.click('[data-look=mode][data-v=light]');
  assert.equal(await cssVar('--paper'), '#d8e0ec', 'Limsa Brineward light background');
  await page.click('[data-look=toggle][data-v="shared:accent"]');
  await page.click('[data-look=accent][data-v=custom]');
  await page.fill('[data-pick=accentHex] .hx', '#12b5a0'); await page.dispatchEvent('[data-pick=accentHex] .hx', 'input');
  assert.equal(await cssVar('--seal'), '#12b5a0');
  assert.equal(await page.inputValue('[data-pick=accentHex] [data-ch="1"]'), '181', 'RGB fields follow the hex');
  await page.fill('[data-pick=accentHex] [data-ch="0"]', '255'); await page.dispatchEvent('[data-pick=accentHex] [data-ch="0"]', 'input');
  assert.equal((await page.inputValue('[data-pick=accentHex] .hx')).toLowerCase(), '#ffb5a0', 'hex follows the RGB fields');
  await page.click('[data-look=toggle][data-v="shared:bg"]');
  await page.fill('[data-pick=bg] .hx', '#101820'); await page.dispatchEvent('[data-pick=bg] .hx', 'input');
  assert.equal(await cssVar('--paper'), '#101820', 'custom background');
  // Advanced
  await page.click('.look-adv > summary');
  await page.click('.look-adv .switch');
  assert.ok(await page.isChecked('[data-look=separate]'));
  assert.equal(await page.locator('.look-sub').count(), 2, 'separate light and dark blocks');
  await page.click('[data-look=set][data-k=motion][data-v=on]');
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-motion')), 'on');
  await page.fill('[data-lookn=codeFont]', '15'); await page.dispatchEvent('[data-lookn=codeFont]', 'change');
  assert.equal(await cssVar('--code-size'), '15px');
  const c = await page.evaluate(() => { const o = document.querySelector('#s-layout option'); const cs = getComputedStyle(o); return [cs.color, cs.backgroundColor]; });
  assert.notEqual(c[0], c[1], 'dropdown text and background differ');
  assert.deepEqual(errors, []);
  await ctx.close();
});

// Hosted, installable app (tools/build-site.js output served over plain HTTP like GitHub Pages: no special headers).
test('App: installable (manifest + service worker), becomes cross-origin isolated on its own, solves multi-core, works offline', async () => {
  const fs = require('fs'), http = require('http');
  const SITE = path.join(A, 'site');
  if (!fs.existsSync(path.join(SITE, 'sw.js'))) { assert.fail('run tools/build-site.js first'); }
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
  const server = http.createServer((req, res) => {
    let f = decodeURIComponent(req.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
    const p = path.join(SITE, f);
    if (!p.startsWith(SITE) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(url);
    // first visit installs the service worker, which reloads the page once into cross-origin isolation
    await page.waitForFunction(() => self.crossOriginIsolated === true && window.__atelier && !document.getElementById('boot'), null, { timeout: 60000 });
    const man = await page.evaluate(() => fetch('manifest.webmanifest').then((r) => r.json()));
    assert.equal(man.display, 'standalone'); assert.ok(man.icons.some((i) => i.sizes === '512x512'));
    await page.waitForFunction(() => window.__atelier.threads() > 1, null, { timeout: 30000 }).catch(() => {});
    await setStats(page, 0, { craftsmanship: 5800, control: 5600, cp: 750, level: 100 });
    const want = FIX.cases.find((c) => c.recipeId === 38200);
    const job = await page.evaluate(() => window.__atelier.call('recipe', 38200, 'en').job);
    await page.click(`[data-act=job][data-v="${job}"]`);
    for (const [k, v] of Object.entries({ craftsmanship: want.stats[0], control: want.stats[1], cp: want.stats[2] })) { await page.fill(`[data-stat=${k}]`, String(v)); await page.dispatchEvent(`[data-stat=${k}]`, 'change'); }
    await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
    await page.locator('[data-act=recipe][data-v="38200"]').first().click();
    const t0 = Date.now(); await page.click('[data-act=solve]'); await solved(page); const secs = (Date.now() - t0) / 1000;
    const r = await result(page);
    const threads = await page.evaluate(() => window.__atelier.threads());
    console.log(`# hosted solve of recipe 38200: ${secs.toFixed(1)} s on ${threads} threads; quality ${r.v.quality}, ${r.actions.length} steps (native CLI: ${want.quality}, ${want.steps} steps)`);
    assert.ok(threads > 1, 'multi-core solver active');
    assert.ok(!r.error && r.v.quality >= want.quality, 'same quality as the native solver');
    // offline: reload with the network cut
    await ctx.setOffline(true);
    await page.reload(); await page.waitForFunction(() => window.__atelier && !document.getElementById('boot'), null, { timeout: 30000 });
    assert.ok(await page.locator('#results .item').count() > 100, 'works offline');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); server.close(); }
});

test('gate 1C: today\'s stats move into the one save by copying; asked once whose they are; the switcher keeps each character\'s stats', async () => {
  const { ctx, page, errors } = await open();
  const OLD = { stats: [0, 1, 2, 3, 4, 5, 6, 7].map((j) => ({ level: 100, craftsmanship: 5555 + j, control: 5000, cp: 600, manipulation: true })), food: { id: 44091, hq: true }, potion: null, cosmicTool: false,
    saved: [{ id: 's1', name: 'Kept macro', actions: ['MuscleMemory'], job: 0 }], guideMs: 300, history: [], locale: 'en' };
  // the save as the Tracker leaves it: two characters, no Atelier section yet; plus the Atelier's key from before gate 1C
  await page.evaluate((old) => new Promise((res) => {
    localStorage.clear(); localStorage.setItem('eveniunt-atelier-v1', JSON.stringify(old));
    const del = indexedDB.deleteDatabase('eveniunt-command-center');
    del.onsuccess = () => { const r = indexedDB.open('eveniunt-command-center', 1); r.onupgradeneeded = () => r.result.createObjectStore('save'); r.onsuccess = () => {
      const t = r.result.transaction('save', 'readwrite');
      t.objectStore('save').put({ app: 'eveniunt-command-center', v: 1, updated: 1, chars: [{ id: 'c1', name: 'Alba' }, { id: 'c2', name: 'Brio' }], modules: { tracker: { ticks: { c1: { 'mounts:1': 1 }, c2: {} } } }, device: {}, moved: { tracker: { at: 1, from: 'indexeddb' } } }, 'main');
      t.objectStore('save').put('r1', 'main-rev'); t.oncomplete = () => { r.result.close(); res(); }; }; };
  }), OLD);
  const oldText = await page.evaluate(() => localStorage.getItem('eveniunt-atelier-v1'));
  await page.reload();
  await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier);
  await page.waitForSelector('#dlg[open]');
  assert.match(await page.textContent('#dlg'), /Whose crafter stats are these\?[\s\S]*Alba[\s\S]*Brio/);
  await page.click('[data-d="own:c1"]');
  const A = () => page.evaluate(() => ({ char: window.__atelier.S.char, cr: window.__atelier.S.stats.map((s) => s.craftsmanship), food: window.__atelier.S.food, saved: window.__atelier.S.saved.length }));
  let s = await A();
  assert.deepEqual([s.char, s.cr[0], s.cr[7], s.food && s.food.id, s.saved], ['c1', 5555, 5562, 44091, 1]);
  // Brio starts from the defaults; set one stat there
  await page.selectOption('#crafter-char', 'c2');
  s = await A(); assert.deepEqual([s.char, s.cr[0], s.food], ['c2', 4900, null]);
  await page.fill('[data-stat=craftsmanship]', '4321'); await page.dispatchEvent('[data-stat=craftsmanship]', 'change');
  await page.selectOption('#crafter-char', 'c1');
  assert.equal((await A()).cr[0], 5555, "Alba's stats come back");
  await page.selectOption('#crafter-char', 'c2');
  assert.equal((await A()).cr[0], 4321, "and Brio's");
  await page.evaluate(() => window.__atelier.flush());
  // after a reload: no question, both characters' stats kept, the old key untouched, the Tracker's section untouched
  await page.reload();
  await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier);
  assert.equal(await page.evaluate(() => document.querySelector('#dlg').open), false, 'asked only until answered');
  s = await A(); assert.deepEqual([s.char, s.cr[0], s.saved], ['c2', 4321, 1]);
  const doc = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('eveniunt-command-center'); r.onsuccess = () => { const g = r.result.transaction('save').objectStore('save').get('main'); g.onsuccess = () => { r.result.close(); res(g.result); }; }; }));
  assert.equal(doc.modules.atelier.chars.c1.stats.j0.craftsmanship, 5555);
  assert.equal(doc.modules.atelier.chars.c2.stats.j0.craftsmanship, 4321);
  assert.equal(doc.modules.atelier.unassigned, null);
  assert.equal(doc.modules.atelier.saved.s1.name, 'Kept macro');
  assert.equal(doc.modules.atelier.prefs.guideMs, 300);
  assert.deepEqual(doc.modules.tracker, { ticks: { c1: { 'mounts:1': 1 }, c2: {} } }, "the Tracker's section is left as it was");
  assert.equal(doc.moved.atelier.from, 'eveniunt-atelier-v1');
  assert.equal(await page.evaluate(() => localStorage.getItem('eveniunt-atelier-v1')), oldText, 'the old key is byte for byte the same');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('gate 1C: "Not now" asks again next time; with no characters the Atelier works as before, with one set', async () => {
  const { ctx, page, errors } = await open();
  assert.match(await page.textContent('#pane-crafter'), /Set up your characters in the Tracker/);
  await page.fill('[data-stat=control]', '4777'); await page.dispatchEvent('[data-stat=control]', 'change');
  await page.evaluate(() => window.__atelier.flush());
  // characters appear (set up in the Tracker): the question comes, "Not now" keeps the set, the next opening asks again
  await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('eveniunt-command-center'); r.onsuccess = () => { const t = r.result.transaction('save', 'readwrite'), s = t.objectStore('save'); const g = s.get('main'); g.onsuccess = () => { const d = g.result; d.chars = [{ id: 'c1', name: 'Alba' }]; s.put(d, 'main'); s.put('r9', 'main-rev'); }; t.oncomplete = () => { r.result.close(); res(); }; }; }));
  await page.reload(); await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier);
  await page.waitForSelector('#dlg[open]');
  await page.click('#dlg [data-d=close]');
  assert.equal(await page.evaluate(() => window.__atelier.S.stats[window.__atelier.S.job].control), 4777);
  await page.reload(); await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier);
  await page.waitForSelector('#dlg[open]');
  assert.match(await page.textContent('#dlg'), /Whose crafter stats/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('gate 1D, hosted site over HTTP: the first visit reloads once under the Atelier\'s own worker and ends isolated on more than one thread; the way back and the hand-over notice', async () => {
  const SITE = path.join(A, 'site');
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]).replace(/^\/atelier\//, '/');
    let f = path.join(SITE, u.endsWith('/') ? u + 'index.html' : u);
    if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }[path.extname(f)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r)); server.unref(); // a failed assertion must not keep the test process alive
  const base = `http://localhost:${server.address().port}/atelier/`, root = base.replace(/atelier\/$/, ''); // the site root, where the shell lives
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); const errors = [], navs = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs.push(f.url()); });
  await page.goto(base);
  // the server sends no isolation headers; the Atelier's worker adds them, and the page reloads itself once under it
  await page.waitForFunction(() => self.crossOriginIsolated === true, null, { timeout: 60000 });
  await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier, null, { timeout: 60000 });
  await page.waitForFunction(() => window.__atelier.threads() > 1, null, { timeout: 30000 });
  const st = await page.evaluate(() => ({ threads: window.__atelier.threads(), controller: navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL, mark: sessionStorage.getItem('atelier-coi-reload') }));
  assert.ok(st.threads > 1, st.threads + ' threads'); assert.equal(st.controller, base + 'sw.js', 'its own worker'); assert.equal(st.mark, '1');
  assert.equal(navs.length, 2, 'the arrival and one reload');
  // the way back and the one-time notice (not opened from the shell); "Got it" records it on the device
  assert.equal(await page.getAttribute('a[data-cc-back]', 'href'), root);
  assert.match(await page.textContent('[data-handover]'), /The Atelier is now part of the Eveniunt Command Center[\s\S]*same save/);
  await page.click('[data-handover-ok]');
  assert.equal(await page.$('[data-handover]'), null);
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('eveniunt-command-center-device')).handoverSeen > 0));
  await page.reload();
  await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier, null, { timeout: 60000 });
  assert.equal(await page.evaluate(() => self.crossOriginIsolated), true, 'still isolated');
  assert.equal(await page.$('[data-handover]'), null, 'seen once, not shown again');
  assert.equal(await page.getAttribute('a[data-cc-back]', 'href'), root, 'the way back stays');
  assert.deepEqual(errors, []);
  await ctx.close(); server.close();
});

test('gate 1D, hosted site: a click on the way back before the one-time first-visit reload is not cancelled by that reload (a stand-in worker, the controller change fired after the click)', async () => {
  const SITE = path.join(A, 'site');
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]).replace(/^\/atelier\//, '/');
    if (req.url.split('?')[0] === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<title>shell stand-in</title>'); }
    let f = path.join(SITE, u.endsWith('/') ? u + 'index.html' : u);
    if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }[path.extname(f)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r)); server.unref();
  const base = `http://localhost:${server.address().port}/atelier/`, root = base.replace(/atelier\/$/, '');
  for (const leave of ['click', 'none']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    // a stand-in for the worker API: registers at once, has no controller until the test gives it one, and fires controllerchange on demand
    await ctx.addInitScript(() => {
      const sw = new EventTarget(); sw.controller = null; sw.register = () => Promise.resolve({});
      Object.defineProperty(navigator, 'serviceWorker', { value: sw, configurable: true });
      window.__fireControllerChange = () => { sw.controller = { scriptURL: new URL('sw.js', location.href).href }; sw.dispatchEvent(new Event('controllerchange')); };
    });
    const page = await ctx.newPage(); const navs = [];
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs.push(f.url()); });
    await page.goto(base);
    await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier && document.querySelector('a[data-cc-back]'), null, { timeout: 60000 });
    if (leave === 'click') {
      // the click and the controller change land in the same moment: the navigation has begun, then the worker takes control
      await page.evaluate(() => { document.querySelector('a[data-cc-back]').addEventListener('click', (e) => e.preventDefault(), { once: true }); document.querySelector('a[data-cc-back]').click(); window.__fireControllerChange(); });
      assert.equal(await page.evaluate(() => sessionStorage.getItem('atelier-coi-reload')), null, 'no reload was spent');
    } else {
      await page.evaluate(() => window.__fireControllerChange());
      await page.waitForFunction(() => sessionStorage.getItem('atelier-coi-reload') === '1', null, { timeout: 10000 });
    }
    await ctx.close();
  }
  server.close();
});

test('W10: the hand-over link atelier/#recipe=<id> selects the recipe, removes the hash and saves nothing; an unknown id changes nothing', async () => {
  const { ctx, page, errors } = await open();
  const readDoc = () => page.evaluate(() => new Promise((res) => { const r = indexedDB.open('eveniunt-command-center'); r.onsuccess = () => { const g = r.result.transaction('save').objectStore('save').get('main'); g.onsuccess = () => { r.result.close(); res(JSON.stringify(g.result)); }; }; }));
  const state = () => page.evaluate(() => ({ job: window.__atelier.S.job, mode: window.__atelier.S.mode, id: window.__atelier.S.recipeId, hash: location.hash }));
  // the first visit has moved the Atelier's settings into the save (moved.atelier); that is the starting save of this test
  await page.evaluate(() => window.__atelier.flush());
  const seeded = await readDoc();
  assert.ok(JSON.parse(seeded).moved.atelier, 'the first-visit move is recorded');
  await page.evaluate(() => { location.hash = '#recipe=35829'; });
  await page.waitForFunction(() => window.__atelier.S.recipeId === 35829 && !location.hash);
  let s = await state(); assert.deepEqual([s.job, s.mode, s.id, s.hash], [7, 'recipes', 35829, '']);
  assert.match(await page.textContent("#spec"), /Rarefied Tacos/);
  await page.waitForTimeout(900);
  assert.equal(await readDoc(), seeded, 'the save is byte-identical after the link');
  // an unknown id: the Atelier's own message, nothing changed, hash removed
  await page.evaluate(() => { location.hash = '#recipe=987654321'; });
  await page.waitForFunction(() => !location.hash);
  assert.match(await page.textContent('#toast, .toast'), /Recipe: \?/);
  s = await state(); assert.deepEqual([s.job, s.mode, s.id], [7, 'recipes', 35829]);
  // a fresh load with the hash in the address
  await page.goto(URL + '#recipe=34415'); await page.reload();
  await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier && window.__atelier.S.recipeId === 34415 && !location.hash, null, { timeout: 30000 });
  s = await state(); assert.deepEqual([s.mode, s.id, s.hash], ['recipes', 34415, '']);
  await page.waitForTimeout(900);
  assert.equal(await readDoc(), seeded, 'the save is still byte-identical');
  assert.deepEqual(errors, []);
  await ctx.close();
});

// One look, step 2 (F1): the Atelier follows the app-wide appearance choice (eveniunt-tracker-ui), and keeps its own record as the fallback.
const UI_KEY = 'eveniunt-tracker-ui', DEV_KEY = 'eveniunt-atelier-device-v2';
const paperOf = page => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());
const sideOf = id => ({ shared: { theme: id } });

test('theme: the app-wide choice (dark, Azure Dragoon) paints the Atelier in Azure Dragoon dark', async () => {
  const { ctx, page, errors } = await open({ stored: { [UI_KEY]: { theme: 'dark', look: { shared: { theme: 'azure-dragoon' } } } } });
  assert.equal(await paperOf(page), '#0e2257');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('theme: the app-wide light mode wins over a dark device, with the Ul\'dah look', async () => {
  const { ctx, page } = await open({ context: { colorScheme: 'dark' }, stored: { [UI_KEY]: { theme: 'light', look: sideOf('uldah-sultanate-gilt') } } });
  assert.equal(await paperOf(page), '#efe0b0');
  await ctx.close();
});

test('theme: with no app-wide choice the Atelier\'s own record is used', async () => {
  const { ctx, page } = await open({ context: { colorScheme: 'dark' }, stored: { [DEV_KEY]: { theme: 'light', look: sideOf('uldah-sultanate-gilt') } } });
  assert.equal(await paperOf(page), '#efe0b0');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), UI_KEY), null, 'nothing is written to the app-wide key without a change');
  await ctx.close();
});

test('theme: when the app-wide choice owns the look, a language change leaves the Atelier\'s own look as it was', async () => {
  const own = { theme: 'light', look: sideOf('uldah-sultanate-gilt') };
  const { ctx, page } = await open({ stored: { [UI_KEY]: { theme: 'dark', look: sideOf('azure-dragoon') }, [DEV_KEY]: own } });
  await page.selectOption('#locale', 'de');
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k)).locale === 'de', DEV_KEY);
  const rec = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), DEV_KEY);
  assert.equal(JSON.stringify(rec.look), JSON.stringify(own.look), 'the look is byte for byte the same');
  assert.equal(rec.theme, 'light');
  assert.equal(await paperOf(page), '#0e2257', 'the page still follows the app-wide choice');
  await ctx.close();
});

test('theme: choosing a theme in the Atelier\'s Appearance writes the app-wide choice and keeps its other fields', async () => {
  const ui = { view: 'sec', sec: 'quests' };
  const { ctx, page } = await open({ stored: { [UI_KEY]: { theme: 'light', look: sideOf('doman-sakura'), ui } } });
  await page.click('[data-act=settings]');
  await page.click('[data-look=toggle][data-v="shared:theme"]');
  await page.click('[data-look=theme][data-v=azure-dragoon]');
  const rec = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), UI_KEY);
  assert.equal(rec.look.shared.theme, 'azure-dragoon');
  assert.deepEqual(rec.ui, ui, 'the Tracker\'s own field is kept');
  assert.equal(rec.theme, 'light');
  await ctx.close();
});

test('theme: Electrope Skyline dark paints the Atelier #070a20', async () => {
  const { ctx, page } = await open({ stored: { [UI_KEY]: { theme: 'dark', look: sideOf('electrope-skyline') } } });
  assert.equal(await paperOf(page), '#070a20');
  await ctx.close();
});

// ── typed fields keep their text (A1, the focus rule, A6) and old stored results still load (D1) ──
// A history entry and a saved macro exactly as the build before this change wrote them (recipe 35829, job 7, default stats).
const BASE_HIST = {"id":"hmxcdpj7e","key":"{\"stats\":{\"craftsmanship\":4900,\"control\":4800,\"cp\":620,\"level\":100,\"manipulation\":true,\"heartAndSoul\":false,\"quickInnovation\":false},\"food\":null,\"potion\":null,\"hqIngredients\":[0,0,0,0,0,0],\"adversarial\":false,\"backloadProgress\":false,\"mustReachTarget\":false,\"sshCharges\":0,\"recipeId\":35829,\"targetQuality\":12000}","name":"Rarefied Tacos de Carne Asada","req":{"stats":{"craftsmanship":4900,"control":4800,"cp":620,"level":100,"manipulation":true,"heartAndSoul":false,"quickInnovation":false},"food":null,"potion":null,"hqIngredients":[0,0,0,0,0,0],"adversarial":false,"backloadProgress":false,"mustReachTarget":false,"sshCharges":0,"recipeId":35829,"targetQuality":12000},"actions":[18,21,9,5,19,19,19,14,30,8,9,19,21,8,11,29,6,20,20,20,20],"recipeId":35829,"custom":null,"food":null,"potion":null,"job":7,"stats":{"level":100,"craftsmanship":4900,"control":4800,"cp":620,"manipulation":true,"heartAndSoul":false,"quickInnovation":false},"duration":32.32769999999995,"at":1796594047610};
const BASE_SAVED = {"id":"smxcdpj9r","key":"{\"stats\":{\"craftsmanship\":4900,\"control\":4800,\"cp\":620,\"level\":100,\"manipulation\":true,\"heartAndSoul\":false,\"quickInnovation\":false},\"food\":null,\"potion\":null,\"hqIngredients\":[0,0,0,0,0,0],\"adversarial\":false,\"backloadProgress\":false,\"mustReachTarget\":false,\"sshCharges\":0,\"recipeId\":35829,\"targetQuality\":12000}","name":"Rarefied Tacos de Carne Asada","req":{"stats":{"craftsmanship":4900,"control":4800,"cp":620,"level":100,"manipulation":true,"heartAndSoul":false,"quickInnovation":false},"food":null,"potion":null,"hqIngredients":[0,0,0,0,0,0],"adversarial":false,"backloadProgress":false,"mustReachTarget":false,"sshCharges":0,"recipeId":35829,"targetQuality":12000},"actions":[18,21,9,5,19,19,19,14,30,8,9,19,21,8,11,29,6,20,20,20,20],"recipeId":35829,"custom":null,"food":null,"potion":null,"job":7,"stats":{"level":100,"craftsmanship":4900,"control":4800,"cp":620,"manipulation":true,"heartAndSoul":false,"quickInnovation":false},"duration":32.32769999999995,"at":1796594047610};
async function typeInto(page, sel, text) {
  await page.click(sel); await page.keyboard.press('Control+A'); await page.keyboard.type(text, { delay: 15 });
}
// a small custom recipe, so the solves in these tests are quick
async function smallCustom(page, over) {
  await page.evaluate((o) => { Object.assign(window.__atelier.S.custom, { maxProgress: 3000, maxQuality: 6000 }, o); }, over || {});
  await page.click('[data-act=mode][data-v=custom]');
}
async function toPane(page, pane) { const tab = page.locator(`.tabs button[data-pane=${pane}]`); if (await tab.isVisible()) await tab.click(); }

for (const width of [1440, 360]) {
  test(`AT-A1 at ${width}: real clicks and keys into three stat fields in a row, then one Solve click, solve with all three values`, async () => {
    const { ctx, page, errors } = await open({ context: { viewport: { width, height: 900 } } });
    await smallCustom(page);
    await toPane(page, 'crafter');
    await typeInto(page, '[data-stat=craftsmanship]', '5000');
    await typeInto(page, '[data-stat=control]', '4900');
    await typeInto(page, '[data-stat=cp]', '650');
    const vals = await page.evaluate(() => ({ s: window.__atelier.S.stats[0], f: ['craftsmanship', 'control', 'cp'].map((k) => document.querySelector(`[data-stat=${k}]`).value) }));
    assert.deepEqual(vals.f, ['5000', '4900', '650']);
    assert.deepEqual([vals.s.craftsmanship, vals.s.control, vals.s.cp], [5000, 4900, 650]);
    await page.click('[data-act=solve]'); // one click: it must not be lost to a redraw
    await solved(page);
    const req = await page.evaluate(() => window.__atelier.S.result.req.stats);
    assert.deepEqual([req.craftsmanship, req.control, req.cp], [5000, 4900, 650]);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('AT-F1: three Custom recipe fields typed in a row with real keys, then Solve once', async () => {
  const { ctx, page } = await open();
  await page.click('[data-act=mode][data-v=custom]');
  await typeInto(page, '[data-custom=maxProgress]', '3100');
  await typeInto(page, '[data-custom=maxQuality]', '6100');
  await typeInto(page, '[data-custom=maxDurability]', '60');
  assert.deepEqual(await page.evaluate(() => ['maxProgress', 'maxQuality', 'maxDurability'].map((k) => document.querySelector(`[data-custom=${k}]`).value)), ['3100', '6100', '60']);
  await page.click('[data-act=solve]');
  await solved(page);
  const c = await page.evaluate(() => window.__atelier.S.result.req.custom);
  assert.deepEqual([c.maxProgress, c.maxQuality, c.maxDurability], [3100, 6100, 60]);
  await ctx.close();
});

test('AT-F2: a save from another page arriving while "48" is typed in Control leaves the text and the focus', async () => {
  const { ctx, page } = await open();
  await typeInto(page, '[data-stat=control]', '48');
  await page.waitForFunction(() => window.__atelier.SH.ready && !window.__atelier.SH.timer && window.__atelier.SH.section.chars !== undefined, null, { timeout: 10000 });
  await page.evaluate(async () => { // the other page: it changes a preference in the one save and announces it
    const A = window.__atelier, sec = JSON.parse(JSON.stringify(A.SH.section)); sec.prefs.guideMs = 321;
    await window.CC.writeSection('atelier', sec, { rev: A.SH.rev, base: A.SH.base });
    new BroadcastChannel('eveniunt-command-center').postMessage({ page: 'another-page', rev: 'x' });
  });
  await page.waitForFunction(() => window.__atelier.S.guideMs === 321, null, { timeout: 10000 });
  const now = await page.evaluate(() => ({ v: document.querySelector('[data-stat=control]').value, on: document.activeElement && document.activeElement.dataset.stat }));
  assert.deepEqual(now, { v: '48', on: 'control' });
  await page.keyboard.type('0');
  assert.equal(await page.inputValue('[data-stat=control]'), '480');
  await ctx.close();
});

test('AT-F3: text typed into a stat field survives a solve finishing', async () => {
  const { ctx, page } = await open();
  await setStats(page, 7, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await pickRecipe(page, 'Rarefied Tacos de Carne Asada', 35829);
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]');
  await typeInto(page, '[data-stat=control]', '49');
  assert.ok(await page.evaluate(() => !!window.__atelier.S.solving), 'the solve is still running while typing');
  await page.waitForFunction(() => !window.__atelier.S.solving, null, { timeout: 300000 });
  const now = await page.evaluate(() => ({ v: document.querySelector('[data-stat=control]').value, on: document.activeElement && document.activeElement.dataset.stat }));
  assert.deepEqual(now, { v: '49', on: 'control' });
  await page.keyboard.type('0');
  assert.equal(await page.inputValue('[data-stat=control]'), '490');
  await ctx.close();
});

test('AT-A6: an out-of-range number is said, not clamped; it blocks Solve and keeps the last valid value', async () => {
  const { ctx, page } = await open();
  await smallCustom(page);
  await page.click('[data-stat=cp]'); await page.fill('[data-stat=cp]', '650620'); // as pasted: typed key by key, the prefix 650 is itself a valid value
  const st = () => page.evaluate(() => ({ text: document.querySelector('[data-stat=cp]').value, note: document.querySelector('[data-stat=cp]').closest('label').querySelector('.field-note').textContent,
    off: document.querySelector('[data-act=solve]').disabled, cp: window.__atelier.S.stats[0].cp, solving: !!window.__atelier.S.solving, result: !!window.__atelier.S.result, bar: document.querySelector('#cf-solve').textContent }));
  let s = await st();
  assert.equal(s.text, '650620'); assert.equal(s.note, 'CP is at most 2000'); assert.equal(s.off, true); assert.equal(s.cp, 620);
  assert.match(s.bar, /Fix the marked field first\./);
  await page.keyboard.press('Control+Enter');
  await page.waitForTimeout(400);
  s = await st(); assert.equal(s.solving, false); assert.equal(s.result, false, 'Ctrl+Enter starts nothing');
  await typeInto(page, '[data-stat=cp]', 'abc');
  assert.match((await st()).note, /Type a number from 1 to 2000/);
  await typeInto(page, '[data-stat=cp]', '650');
  s = await st(); assert.equal(s.note, ''); assert.equal(s.off, false); assert.equal(s.cp, 650);
  await page.click('[data-act=solve]');
  await solved(page);
  assert.equal(await page.evaluate(() => window.__atelier.S.result.req.stats.cp), 650);
  await ctx.close();
});

test('AT-D1: a history entry and a saved macro written by the build before this change still load', async () => {
  const dev = { job: 7, mode: 'recipes', recipeId: 35829, history: [BASE_HIST] };
  let o = await open({ stored: { [DEV_KEY]: dev } });
  assert.equal(await o.page.evaluate(() => window.__atelier.S.history.length), 1);
  await o.page.click('[data-act=solve]');
  await solved(o.page);
  assert.equal((await result(o.page)).fromHistory, true, 'the stored entry is found again by its request');
  await o.ctx.close();
  o = await open({ stored: { [DEV_KEY]: { job: 7, mode: 'recipes', recipeId: 35829, history: [] }, 'eveniunt-atelier-v1': { saved: [BASE_SAVED], locale: 'en' } } });
  await o.page.click('summary:has-text("Saved macros")');
  await o.page.waitForSelector('[data-act=load-saved]', { state: 'visible' });
  await o.page.click('[data-act=load-saved]');
  await solved(o.page);
  const r = await result(o.page);
  assert.equal(r.fromHistory, true); assert.deepEqual(r.actions, BASE_SAVED.actions);
  await o.ctx.close();
});

test('AT-F4: a save from another page changes Control while a new value is typed in it: Solve uses the typed value and the field still shows it', async () => {
  const { ctx, page } = await open();
  await smallCustom(page);
  await typeInto(page, '[data-stat=control]', '4700');
  await page.evaluate(() => { const A = window.__atelier; clearTimeout(A.SH.timer); A.SH.timer = null; }); // S2: the typed text is a genuine pending edit (not yet saved) when the other page's save arrives; a saved or only focused field takes the incoming value (check C239)
  await page.evaluate(async () => { // the other page sets Control to a third value in the one save
    const A = window.__atelier, sec = JSON.parse(JSON.stringify(A.SH.section)); const prof = sec.unassigned || Object.values(sec.chars)[0];
    prof.stats.j0.control = 4600; sec.prefs.guideMs = 322;
    await window.CC.writeSection('atelier', sec, { rev: A.SH.rev, base: A.SH.base });
    new BroadcastChannel('eveniunt-command-center').postMessage({ page: 'another-page', rev: 'y' });
  });
  await page.waitForFunction(() => window.__atelier.S.guideMs === 322, null, { timeout: 10000 });
  assert.equal(await page.inputValue('[data-stat=control]'), '4700');
  await page.click('[data-act=solve]');
  await solved(page);
  assert.equal(await page.evaluate(() => window.__atelier.S.result.req.stats.control), 4700);
  assert.equal(await page.inputValue('[data-stat=control]'), '4700');
  await ctx.close();
});

// A normal recipe at stats too low for its full target: the best macro falls short (T3 tests)
async function solveShort(page) {
  await setStats(page, 7, { craftsmanship: 2500, control: 1800, cp: 300, level: 100 });
  await pickRecipe(page, 'Rarefied Tacos de Carne Asada', 35829);
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]');
  await solved(page);
}

test('AT-A5: a stat changed after a solve leaves the result on screen, marked out of date, copyable; a new recipe clears it', async () => {
  const { ctx, page } = await open();
  await setStats(page, 7, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await pickRecipe(page, 'Rarefied Tacos de Carne Asada', 35829);
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]');
  await solved(page);
  const cards = await page.locator('.card').count();
  assert.ok(cards >= 1);
  await page.fill('[data-stat=control]', '4700'); await page.dispatchEvent('[data-stat=control]', 'change');
  assert.equal(await page.locator('.card').count(), cards, 'the result stays');
  assert.ok(await page.locator('text=Settings changed since this solve. Solve again.').isVisible());
  assert.ok(await page.locator('.verdict.stale').isVisible());
  assert.equal(await page.evaluate(() => window.__atelier.S.result.stale), true);
  await page.evaluate(() => { window.__copied = null; navigator.clipboard.writeText = t => { window.__copied = t; return Promise.resolve(); }; });
  await page.click('[data-act=copy-macro] >> nth=0');
  assert.ok(await page.evaluate(() => window.__copied && window.__copied.length > 10), 'Copy still works');
  await page.click('[data-act=solve]');
  await page.waitForFunction(() => window.__atelier.S.solving);
  await solved(page);
  assert.equal(await page.locator('.verdict.stale').count(), 0, 'a new solve clears the note');
  await page.fill('[data-stat=control]', '4600'); await page.dispatchEvent('[data-stat=control]', 'change');
  assert.equal(await page.evaluate(() => window.__atelier.S.result.stale), true);
  await pickRecipe(page, 'Rarefied Tacos de Carne Asada', 35829);
  assert.equal(await page.evaluate(() => window.__atelier.S.result), null, 'a new recipe clears it');
  await ctx.close();
});

test('AT-A3: a normal recipe that falls short starts no background solve and offers the button; a change stops the check at once', async () => {
  const { ctx, page } = await open({ init: () => { window.__solverPosts = 0; const W = window.Worker; window.Worker = function (...a) { const w = new W(...a); const pm = w.postMessage.bind(w); w.postMessage = (...m) => { window.__solverPosts++; return pm(...m); }; return w; }; } });
  await solveShort(page);
  const r = await result(page);
  assert.equal(r.v.normalOk, false, 'the macro falls short');
  const posts0 = await page.evaluate(() => window.__solverPosts);
  assert.equal(await page.evaluate(() => !!window.__atelier.S.result.escalation), false, 'no background solve on a normal recipe that falls short');
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(() => window.__solverPosts), posts0, 'no background solve on a normal recipe that falls short (no solver messages)');
  assert.ok(await page.locator('[data-act=try-food]').isVisible());
  await page.click('[data-act=try-food]');
  assert.ok(await page.evaluate(() => window.__atelier.jobs()) >= 1 || await page.evaluate(() => !!window.__atelier.S.result.escalation), 'the check runs');
  await page.fill('[data-stat=control]', '1790'); await page.dispatchEvent('[data-stat=control]', 'change');
  await page.waitForFunction(() => window.__atelier.jobs() === 0, null, { timeout: 1000 });
  const t0 = Date.now();
  await page.click('[data-act=solve]');
  await page.waitForFunction(() => window.__atelier.S.solving);
  await solved(page);
  const text = await page.locator('#pane-rotation').innerText();
  assert.ok(!/reliable/i.test(text), 'no "reliable" on a normal recipe');
  assert.ok(Date.now() - t0 < 60000);
  await ctx.close();
});

test('AT-A5b: a stat changed while the main solve runs: the finished result arrives marked out of date', async () => {
  const { ctx, page } = await open();
  await setStats(page, 7, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await pickRecipe(page, 'Rarefied Tacos de Carne Asada', 35829);
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]');
  await page.waitForFunction(() => window.__atelier.S.solving);
  await page.fill('[data-stat=control]', '4700'); await page.dispatchEvent('[data-stat=control]', 'change');
  await page.waitForFunction(() => window.__atelier.S.result && !window.__atelier.S.solving, null, { timeout: 300000 });
  assert.equal(await page.evaluate(() => window.__atelier.S.result.stale), true);
  assert.ok(await page.locator('text=Settings changed since this solve. Solve again.').isVisible());
  assert.ok(await page.locator('.verdict.stale').isVisible());
  await ctx.close();
});

test('AT-A2: a typed search finds another job\'s recipe with the tick on; picking it switches the job, says so, and the solve uses that job\'s stats', async () => {
  const { ctx, page } = await open();
  const rec = await page.evaluate(() => { const r = window.__atelier.call('search_recipes', 'Rarefied Tacos de Carne Asada', 'en', -1, 5)[0]; return { id: r.id, job: r.job }; });
  const other = rec.job === 0 ? 1 : 0;
  await page.click(`[data-act=job][data-v="${other}"]`);
  await setStats(page, rec.job, { craftsmanship: 2500, control: 1800, cp: 300, level: 100 });
  await page.click(`[data-act=job][data-v="${other}"]`);
  assert.ok(await page.isChecked('#activejob'), 'tick is on by default');
  await page.fill('#q', 'Rarefied Tacos de Carne Asada');
  await page.waitForSelector(`[data-act=recipe][data-v="${rec.id}"]`);
  assert.match(await page.textContent('#results-count'), /found in all jobs/);
  await page.click(`[data-act=recipe][data-v="${rec.id}"]`);
  assert.equal(await page.evaluate(() => window.__atelier.S.job), rec.job);
  assert.match(await page.textContent('#toast'), /Switched to .+ for this recipe\./);
  assert.equal(await page.inputValue('[data-stat=craftsmanship]'), '2500', 'the stats shown are the recipe job\'s');
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]');
  await solved(page);
  assert.equal(await page.evaluate(() => window.__atelier.S.result.req.stats.craftsmanship), 2500);
  await ctx.close();
});

test('AT-A4: verdictKind decides, and the banner and the mark agree with it', async () => {
  const { ctx, page } = await open();
  const vk = (pm, g) => page.evaluate(([pm, g]) => window.__atelier.verdictKind({ reliable: pm === 1, mc: { hits: Math.round(pm * 1000), n: 1000 } }, g === undefined ? null : g === 'na' ? { pTarget: null } : { pTarget: g }), [pm, g]);
  assert.equal(await vk(0.21, 0.04), 'macro', 'macro better');
  assert.equal(await vk(0, 0.4), 'guide', 'guide better');
  assert.equal(await vk(0.2, 0.2), 'macro', 'equal: the macro');
  assert.equal(await vk(0, undefined), 'checking', 'estimate missing');
  assert.equal(await vk(0, 0.005), 'none');
  assert.equal(await vk(1, 0.5), 'reliable');
  // the screen: a hard expert recipe with stubbed estimates
  await setStats(page, 0, { craftsmanship: 2900, control: 2850, cp: 560, level: 80 });
  await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
  await page.click('[data-act=solve]');
  await solved(page);
  const show = async (g) => { await page.evaluate((g) => { const A = window.__atelier; A.S.result.guideEst = g; A.S.result.guideSeen = false; A.S.result.dismissed = false; A.renderRotation(); }, g); };
  // deterministic: pin the macro rate to 21% (the brief's figure) through the page's own state, whatever the real simulation gave
  await page.evaluate(() => { window.__atelier.S.result.v.mc = { hits: 210, n: 1000 }; });
  const macroPct = 21;
  await show({ pTarget: macroPct / 100 + 0.1 });
  assert.ok(await page.locator('.verdict.guide').isVisible());
  assert.equal(await page.locator('.ribbon-flag').count(), 1);
  assert.ok((await page.textContent('.verdict.guide')).includes(`${macroPct}%`));
  await show({ pTarget: 0 });
  {
    assert.ok(await page.locator('.verdict.macro').isVisible());
    assert.equal(await page.locator('.ribbon-flag').count(), 0);
    assert.equal(await page.locator('text=Not recommended').count(), 0);
    assert.ok((await page.textContent('.verdict.macro')).includes('best option'));
    assert.ok((await page.textContent('.verdict.macro')).includes(`${macroPct}%`));
  }
  await show(null);
  assert.ok(await page.locator('text=Checking the guide').isVisible());
  assert.equal(await page.locator('.ribbon-flag').count(), 0);
  await ctx.close();
});

// ── the first comparison with the approved mock-ups (docs/atelier-move/built/notes.md, "Resolved after the first comparison") ──
test('AT-G1: search label, target before a recipe, the picked row marked, the "All jobs" head, the grammatical count, paste sheet title, Custom "Your level" (X1, X3, X4, X6, X15, X17)', async () => {
  const { ctx, page, errors } = await open();
  assert.equal((await page.textContent('label[for=q]')).trim(), 'Search recipes');
  assert.deepEqual(await page.locator('#target option').allTextContents(), ['Pick a recipe first'], 'before a recipe is picked the target says so');
  await page.uncheck('#activejob');
  await page.fill('#q', 'Rarefied Tacos');
  await page.waitForFunction(() => /found in all jobs/.test(document.querySelector('#results-count').textContent));
  const n = await page.locator('#results .item').count();
  assert.ok(n >= 2, `${n} rows`);
  assert.equal((await page.textContent('#results-count')).trim(), `${n} found in all jobs`);
  assert.equal((await page.textContent('#results .log-h')).replace(/\s+/g, ' ').trim(), `All jobs${n}`, 'the head of a search across jobs names it and counts it');
  assert.equal(await page.locator('#results .log-h').count(), 1);
  // the picked row is marked, and the mark moves with the pick
  await page.locator('#results .item').nth(0).click();
  let on = page.locator('#results .item[aria-current=true]');
  assert.equal(await on.count(), 1);
  assert.ok(await on.evaluate(e => e.classList.contains('ol-on') && e === document.querySelector('#results .item')), 'the first row carries the selected look');
  assert.notEqual((await page.locator('#target option').first().textContent()).trim(), 'Pick a recipe first');
  await page.locator('#results .item').nth(1).click();
  on = page.locator('#results .item[aria-current=true]');
  assert.equal(await on.count(), 1); assert.equal(await page.locator('#results .item.ol-on').count(), 1);
  assert.equal(await on.evaluate(e => e === document.querySelectorAll('#results .item')[1]), true, 'the mark moved to the second row');
  assert.equal(await page.evaluate(() => document.querySelector('#results .item[aria-current=true]').dataset.v), String(await page.evaluate(() => window.__atelier.S.recipeId)));
  // singular
  await page.fill('#q', 'Rarefied Tacos de Carne Asada');
  await page.waitForFunction(() => document.querySelectorAll('#results .item').length === 1);
  assert.equal((await page.textContent('#results-count')).trim(), '1 found in all jobs');
  await page.click('#results .item');
  assert.equal(await page.locator('#results .item[aria-current=true]').count(), 1);
  await page.fill('#q', 'Rarefied Tacos de Carne Asada '); await page.fill('#q', 'Rarefied Tacos de Carne Asada');
  await page.waitForFunction(() => document.querySelectorAll('#results .item').length === 1);
  assert.equal(await page.locator('#results .item[aria-current=true]').count(), 1, 'a redrawn list keeps the mark');
  // the paste sheet
  await page.click('[data-act=paste-cfg]');
  assert.equal((await page.textContent('#dlg .am-sheet-h h2')).trim(), 'Paste a config');
  await page.click('#dlg [data-d=close]');
  // Custom
  await page.click('[data-act=mode][data-v=custom]');
  assert.equal((await page.textContent('label:has([data-custom=jobLevel]) .ol-lbl')).trim(), 'Your level');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('AT-G2: Stellar missions: the head line reads "Class D · CRP · Name" and wraps; nothing is cut with an ellipsis, at 1440 and on a phone (X5 head line, X6)', async () => {
  for (const [w, h, mobile] of [[1440, 1000, false], [360, 800, true]]) {
    const { ctx, page, errors } = await open({ context: { viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile } });
    await page.click('[data-act=mode][data-v=missions]');
    await page.waitForSelector('.mission-h');
    const m = await page.evaluate(() => [...document.querySelectorAll('#results .mission-h')].map(hd => {
      const nm = hd.querySelector('.am-mname'), nx = hd.nextElementSibling, cs = getComputedStyle(nm), hs = getComputedStyle(hd);
      return { text: nm.textContent, ell: cs.textOverflow, hClip: hd.scrollHeight - hd.clientHeight, nClipW: nm.scrollWidth - nm.clientWidth, nClipH: nm.scrollHeight - nm.clientHeight, pos: hs.position,
        over: nx ? hd.getBoundingClientRect().bottom - nx.getBoundingClientRect().top : 0, lines: Math.round(nm.getBoundingClientRect().height / parseFloat(cs.lineHeight)) };
    }));
    assert.ok(m.length > 50, `${m.length} mission heads`);
    for (const x of m) {
      assert.match(x.text, /^Class (D|C|B|A|EX|EX\+|Master) · [A-Z]{3} · \S/, x.text);
      assert.notEqual(x.ell, 'ellipsis'); assert.ok(x.hClip <= 0 && x.nClipW <= 0 && x.nClipH <= 0, `cut: ${JSON.stringify(x)}`);
      assert.ok(x.over <= 1, `the head covers the recipe under it: ${JSON.stringify(x)}`);
    }
    if (mobile) assert.ok(m.some(x => x.lines >= 2), 'on a phone some head lines wrap');
    assert.equal((await page.textContent('#results-count')).trim().replace(/^[\d,]+ /, ''), 'mission recipes');
    await page.fill('#q', m[0].text.split(' · ').pop());
    await page.waitForFunction(() => /found in all jobs/.test(document.querySelector('#results-count').textContent));
    assert.match((await page.textContent('#results-count')).trim(), /^[\d,]+ (mission recipes? )?found in all jobs$/);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('AT-G3: no node count in the fixed bar until it is above 0 (X9)', async () => {
  const { ctx, page } = await open({ context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
  await pickRecipe(page, 'Maple Lumber', 1008);
  const meta = async (nodes) => { await page.evaluate((n) => { window.__atelier.S.solving = { nodes: n, t0: performance.now(), partial: null }; }, nodes); await page.click('.tabs button[data-pane=crafter]'); await page.click('[data-act=job][data-v="0"]'); return page.textContent('#solve-meta'); };
  let t = await meta(0);
  assert.ok(!/nodes visited/.test(t), `no count at 0: "${t}"`); assert.match(t, /\d+\.\d s/);
  t = await meta(12345);
  assert.match(t, /12,345 nodes visited/);
  await ctx.close();
});

test('AT-G4: the out-of-date note names what changed, at most three, then "and N more" (X10, X10b)', async () => {
  const { ctx, page } = await open();
  await setStats(page, 0, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await pickRecipe(page, 'Maple Lumber', 1008);
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]'); await solved(page);
  const set = async (k, v) => { await page.fill(`[data-stat=${k}]`, String(v)); await page.dispatchEvent(`[data-stat=${k}]`, 'change'); };
  const nx = async () => (await page.textContent('.verdict.stale .am-nx')).trim();
  await set('cp', 560);
  assert.equal(await nx(), 'The macro and the figures are for the earlier settings (CP 620); the fields now say CP 560. You can still copy the macro.');
  await set('craftsmanship', 4901); await set('control', 4801);
  assert.equal(await nx(), 'The macro and the figures are for the earlier settings (Craftsmanship 4,900, Control 4,800, CP 620); the fields now say Craftsmanship 4,901, Control 4,801, CP 560. You can still copy the macro.');
  await set('level', 99); await page.uncheck('[data-flag=manipulation]');
  assert.equal(await nx(), 'The macro and the figures are for the earlier settings (Craftsmanship 4,900, Control 4,800, CP 620 and 2 more); the fields now say Craftsmanship 4,901, Control 4,801, CP 560 and 2 more. You can still copy the macro.');
  await set('cp', 620); await set('craftsmanship', 4900); await set('control', 4800); await set('level', 100); await page.check('[data-flag=manipulation]');
  assert.equal(await nx(), 'The macro and the figures are for the earlier settings. You can still copy the macro.', 'put back: no name to give');
  await ctx.close();
});

test('AT-G5: phone: a long note is folded to three lines with a real "Show all" button (aria-expanded, keyboard); it is not drawn on a computer; the landing still holds (X11)', async () => {
  const { ctx, page, errors } = await open({ context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
  await pickRecipe(page, 'Maple Lumber', 1008);
  await page.click('.tabs button[data-pane=crafter]');
  await setStats(page, 0, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]'); await solved(page);
  await page.click('.tabs button[data-pane=crafter]');
  for (const [k, v] of [['cp', 560], ['craftsmanship', 4901], ['control', 4801], ['level', 99]]) { await page.fill(`[data-stat=${k}]`, String(v)); await page.dispatchEvent(`[data-stat=${k}]`, 'change'); }
  await page.click('.tabs button[data-pane=rotation]');
  const nx = '.verdict.stale .am-nx', btn = '.verdict.stale .am-showall';
  const geo = () => page.evaluate((nx) => { const e = document.querySelector(nx), cs = getComputedStyle(e); return { h: e.clientHeight, sh: e.scrollHeight, lh: parseFloat(cs.lineHeight) }; }, nx);
  let g = await geo();
  assert.ok(g.sh > g.h + 2, `the note is cut: ${JSON.stringify(g)}`); assert.ok(g.h <= g.lh * 3 + 2, `folded to three lines: ${JSON.stringify(g)}`);
  assert.equal(await page.getAttribute(btn, 'aria-expanded'), 'false');
  assert.equal((await page.textContent(btn)).trim(), 'Show all');
  assert.ok(await page.isVisible(btn));
  assert.equal(await page.evaluate((b) => { const e = document.querySelector(b); e.focus(); return document.activeElement === e && e.tagName === 'BUTTON' && e.tabIndex >= 0; }, btn), true, 'a real button the keyboard reaches');
  await page.keyboard.press('Enter');
  assert.equal(await page.getAttribute(btn, 'aria-expanded'), 'true');
  g = await geo(); assert.ok(g.sh <= g.h + 1, `opened: ${JSON.stringify(g)}`);
  await page.evaluate(() => window.__atelier.renderRotation());
  assert.equal(await page.getAttribute(btn, 'aria-expanded'), 'true', 'a redraw keeps it open');
  await page.keyboard.press('Enter'); // the focus was kept: Enter on the button folds it again
  await ctx.close();
  // a computer draws no button
  const d = await open();
  await setStats(d.page, 0, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await pickRecipe(d.page, 'Maple Lumber', 1008);
  await d.page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await d.page.click('[data-act=solve]'); await solved(d.page);
  await d.page.fill('[data-stat=cp]', '560'); await d.page.dispatchEvent('[data-stat=cp]', 'change');
  assert.equal(await d.page.isVisible('.verdict.stale .am-showall'), false);
  assert.ok((await d.page.evaluate(() => { const e = document.querySelector('.verdict.stale .am-nx'); return e.scrollHeight - e.clientHeight; })) <= 1, 'not cut on a computer');
  assert.deepEqual(errors, []);
  await d.ctx.close();
});

test('AT-G6: the rotation strip at 1440: thread labels wrap and are not cut; the box stays inside its column at 20, 34 and 60 steps (X12)', async () => {
  const { ctx, page } = await open();
  await setStats(page, 7, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await pickRecipe(page, 'Rarefied Tacos de Carne Asada', 35829);
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]'); await solved(page);
  const measure = () => page.evaluate(() => {
    const R = (e) => e.getBoundingClientRect(), box = document.querySelector('.am-loomw'), col = box.parentElement, loom = box.querySelector('.am-loom');
    return { steps: box.querySelectorAll('.col').length, box: [R(box).left, R(box).right], col: [R(col).left, R(col).right], vw: innerWidth, sw: document.documentElement.scrollWidth, overflowX: getComputedStyle(box).overflowX,
      reach: box.scrollWidth >= loom.scrollWidth, svg: R(box.querySelector('.chart-svg')).width, cols: box.querySelectorAll('.col').length * parseFloat(getComputedStyle(box.querySelector('.col')).width),
      labels: [...box.querySelectorAll('.loom-labels > span')].filter(e => e.textContent).map(e => ({ t: e.textContent, w: e.scrollWidth - e.clientWidth, h: e.scrollHeight - e.clientHeight, ell: getComputedStyle(e).textOverflow })) };
  });
  const check = async (n) => {
    const m = await measure();
    assert.equal(m.steps, n);
    assert.ok(m.box[0] >= m.col[0] - 0.5 && m.box[1] <= m.col[1] + 0.5 && m.box[1] <= m.vw, `the strip box ${m.box} stays in its column ${m.col}`);
    assert.equal(m.sw, m.vw, 'no sideways scroll of the page'); assert.equal(m.overflowX, 'auto'); assert.ok(m.reach, 'every column can be scrolled to');
    assert.ok(Math.abs(m.svg - m.cols) <= 1, `the graph is as wide as the columns (${m.svg} / ${m.cols})`);
    return m;
  };
  let m = await check(await page.evaluate(() => window.__atelier.S.result.actions.length));
  assert.ok(m.steps >= 20, `${m.steps} steps`);
  for (const l of m.labels) { assert.ok(l.w <= 0 && l.h <= 0 && l.ell !== 'ellipsis', `label "${l.t}" is cut: ${JSON.stringify(l)}`); }
  // every thread name there is (not only the ones this rotation uses): each word fits the label column whole, so a label wraps between words and never inside one
  const words = await page.evaluate(() => { const lab = document.querySelector('.loom-labels'), out = [];
    for (const nm of ['Inner Quiet', 'Innovation', 'Great Strides', 'Veneration', 'Muscle Memory', 'Waste Not', 'Manipulation', 'Trained Perf.', 'Steady Hand']) {
      const sp = document.createElement('span'); sp.textContent = nm; lab.appendChild(sp);
      for (const w of nm.split(' ')) { const pr = document.createElement('span'); pr.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'; pr.textContent = w; sp.appendChild(pr); out.push([nm, w, pr.getBoundingClientRect().width, sp.clientWidth]); pr.remove(); }
      out.push([nm, '', sp.scrollWidth - sp.clientWidth, 0]); sp.remove(); }
    return out; });
  for (const [nm, w, wd, box] of words) assert.ok(w ? wd <= box : wd <= 0, `"${w || nm}" of "${nm}" does not fit the label column whole (${wd} / ${box})`);
  for (const n of [34, 60]) {
    await page.evaluate((N) => { const r = window.__atelier.S.result, a = r.actions.slice(), st = r.v.steps.slice(); while (r.actions.length < N) { r.actions.push(a[r.actions.length % a.length]); r.v.steps.push(st[r.v.steps.length % st.length]); } window.__atelier.renderRotation(); }, n);
    m = await check(n);
    for (const l of m.labels) assert.ok(l.w <= 0 && l.h <= 0, `label "${l.t}" is cut at ${n} steps`);
  }
  await ctx.close();
});

test('AT-G7: verdict wording as the mock-ups write it for every verdict kind, and the button "Apply food and medicine" (X22)', async () => {
  const { ctx, page } = await open();
  await setStats(page, 0, { craftsmanship: 2900, control: 2850, cp: 560, level: 80 });
  await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
  await page.click('[data-act=solve]'); await solved(page);
  const tq = await page.evaluate(() => window.__atelier.S.result.v.rs.targetQuality.toLocaleString('en-US'));
  const show = async (o) => { await page.evaluate((o) => { const A = window.__atelier, r = A.S.result; r.guideEst = o.g; r.guideSeen = false; r.dismissed = false; r.v.reliable = !!o.reliable; r.v.mc = o.mc; r.escalation = o.esc || null; A.renderRotation(); }, o); };
  const txt = async (sel) => (await page.textContent(sel)).replace(/\s+/g, ' ').trim();
  await show({ g: { pTarget: 0.31 }, mc: { hits: 210, n: 1000 } });
  assert.equal(await txt('.verdict.guide .am-nx'), `The macro reaches ${tq} quality in 21% of 1,000 simulated crafts. The live guide reacts to every condition; its simulated chance is at least ~31%. The macro below is not recommended.`);
  assert.equal(await txt('.verdict.guide [data-act=guide]'), 'Start the guide');
  await show({ g: { pTarget: 0 }, mc: { hits: 210, n: 1000 } });
  assert.equal(await txt('.verdict.macro .am-nx'), `It reaches ${tq} quality in 21% of 1,000 simulated crafts; the live guide in at least ~0%. Run the macro. The guide is there if you want it.`);
  await show({ g: null, mc: { hits: 210, n: 1000 } });
  assert.equal(await txt('.verdict .am-nt'), 'Checking the guide');
  assert.equal(await txt('.verdict .am-nx'), "Estimating the live guide's chance. Nothing is marked until that is done.");
  await show({ g: { pTarget: 0.5 }, reliable: true, mc: { hits: 1000, n: 1000 } });
  assert.equal(await txt('.verdict.reliable .am-nx'), `It reaches ${tq} quality with no lucky conditions and in all 1,000 simulated crafts. Just run it.`);
  assert.equal(await txt('.verdict.reliable .am-nt'), 'Macro is reliable');
  await show({ g: { pTarget: 0.31 }, mc: { hits: 210, n: 1000 }, esc: { done: true, total: 2, found: { loadout: { food: null, potion: null }, v: { rs: { targetQuality: 15656 }, mc: { n: 1 } } } } });
  assert.equal(await txt('[data-act=apply-loadout]'), 'Apply food and medicine');
  await ctx.close();
});

test('AT-G8: the guide: the current condition button is chosen (aria-pressed), and the work says the guide is open above while it is (X23)', async () => {
  const { ctx, page } = await open();
  await setStats(page, 0, { craftsmanship: 2900, control: 2850, cp: 560, level: 80 });
  await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
  await page.click('[data-act=solve]'); await solved(page);
  await page.evaluate(() => { const r = window.__atelier.S.result; r.guideEst = { pTarget: 0.31 }; r.v.mc = { hits: 10, n: 1000 }; r.v.reliable = false; r.escalation = { done: true, total: 2 }; window.__atelier.renderRotation(); });
  assert.equal(await page.locator('text=The guide is open above.').count(), 0, 'not while the guide is closed');
  await page.evaluate(() => window.__atelier.openGuide());
  await page.waitForFunction(() => window.__atelier.S.guide && !window.__atelier.S.guide.thinking && window.__atelier.S.guide.rec, null, { timeout: 60000 });
  const orbs = await page.evaluate(() => [...document.querySelectorAll('#guide [data-act=g-cond]')].map(b => [b.textContent, b.getAttribute('aria-pressed'), getComputedStyle(b).backgroundColor]));
  const on = orbs.filter(o => o[1] === 'true');
  assert.ok(orbs.length >= 2 && orbs.every(o => o[1] === 'true' || o[1] === 'false'), JSON.stringify(orbs));
  assert.equal(on.length, 1); assert.match(on[0][0], /^Normal/);
  assert.ok(orbs.filter(o => o[1] === 'false').every(o => o[2] !== on[0][2]), 'only the chosen one is filled');
  assert.equal((await page.textContent('.am-dim:has-text("The guide is open above")')).trim(), 'The guide is open above. Close it to come back here; reopening resumes it.');
  assert.equal(await page.locator('text=Checked the best food').count(), 0);
  await page.click('[data-act=g-close]');
  assert.equal(await page.locator('text=The guide is open above.').count(), 0, 'gone once it is closed');
  assert.match(await page.textContent('#pane-rotation'), /Checked the best food and medicine/);
  await ctx.close();
});

test('AT-G9: a Cosmic craft shows "Tier N of 3 reached" with the three tier thresholds in the work (X24)', async () => {
  const { ctx, page } = await open();
  await setStats(page, 0, { craftsmanship: 4200, control: 4000, cp: 600, level: 100 });
  await pickRecipe(page, 'Habitat Insulation', 36184);
  if (!(await page.isChecked('#cosmictool'))) await page.check('#cosmictool');
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]'); await solved(page);
  const want = await page.evaluate(() => { const c = JSON.parse(document.getElementById('atelier-data').textContent).cosmic['36184'], q = window.__atelier.S.result.v.quality, f = (n) => n.toLocaleString('en-US');
    return { n: c.tiers.filter(t => q >= t).length, text: 'Quality ' + f(q) + ' against the tiers ' + c.tiers.map((t, i) => f(t) + ' (' + c.pct[i] + '%)').join(', ') + '.' }; });
  assert.ok(want.n >= 1, `tier ${want.n}`);
  assert.equal((await page.textContent('.verdict.cosmic .am-nt')).trim(), `Tier ${want.n} of 3 reached`);
  assert.equal((await page.textContent('.verdict.cosmic .am-nx')).trim(), want.text);
  assert.equal((await page.textContent('.verdict.cosmic .am-nk')).trim(), 'Cosmic tier');
  await ctx.close();
});

test('AT-G10: the Remove confirmation in an opened saved row is drawn plain (the mock-up\'s role colours), not tinted as a danger block (X20)', async () => {
  const { ctx, page } = await open();
  await setStats(page, 0, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await pickRecipe(page, 'Maple Lumber', 1008);
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]'); await solved(page);
  await page.evaluate(() => { document.querySelector('[data-act=save]').click(); });
  await page.evaluate(() => { document.querySelector('.am-saved').open = true; });
  await page.click('.am-saved .am-lane [data-act=more]');
  await page.waitForSelector('.am-cf', { state: 'visible' });
  const c = await page.evaluate(() => { const e = document.querySelector('.am-cf'), s = getComputedStyle(e), p = document.createElement('i'); e.appendChild(p);
    const col = (v) => { p.style.color = 'var(' + v + ')'; return getComputedStyle(p).color; };
    const out = { bg: s.backgroundColor, bd: s.borderTopColor, w: col('--w'), g: col('--g'), badBg: col('--bad-bg'), bad: col('--bad') }; p.remove(); return out; });
  assert.equal(c.bg, c.w, 'the mock-up\'s fill'); assert.equal(c.bd, c.g, 'the mock-up\'s border');
  assert.notEqual(c.bg, c.badBg, 'no danger tint behind the question'); assert.notEqual(c.bd, c.bad, 'no danger border round the question');
  await ctx.close();
});

test('AT-G11: the "Not recommended" flag is drawn once (macro column), Undo\'s key hint hides below 701 px only, phone notes take the mock-up\'s padding and 17 px title, the blocked-Solve note ends with a full stop (N1, N2, N3)', async () => {
  const run = async (width, height) => {
    const { ctx, page } = await open({ context: { viewport: { width, height }, isMobile: width < 701, hasTouch: width < 701 } });
    if (width < 701) await page.click('.tabs button[data-pane=crafter]');
    await setStats(page, 0, { craftsmanship: 2900, control: 2850, cp: 560, level: 80 });
    if (width < 701) await page.click('.tabs button[data-pane=recipe]');
    await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
    await page.click('[data-act=solve]'); await solved(page);
    if (width < 701) await page.click('.tabs button[data-pane=rotation]');
    await page.evaluate(() => { const A = window.__atelier, r = A.S.result; r.guideEst = { pTarget: 0.9 }; r.guideSeen = false; r.dismissed = false; r.v.reliable = false; r.v.mc = { hits: 210, n: 1000 }; A.renderRotation(); });
    return { ctx, page };
  };
  { // computer
    const { ctx, page } = await run(1440, 1000);
    assert.equal(await page.locator('.ribbon-flag').count(), 1, 'the flag is drawn once');
    assert.equal(await page.locator('.rot-main .ribbon-flag').count(), 0, 'not above the graph column');
    assert.equal(await page.locator('.rot-side .ribbon-flag').count(), 1, 'above the macro column');
    await page.click('[data-act=guide] >> nth=0');
    await page.waitForSelector('[data-act=g-undo]');
    assert.ok(await page.locator('[data-act=g-undo] .am-undo-key').isVisible(), 'the key hint stays where there is a keyboard');
    const pad = await page.evaluate(() => { const n = document.querySelector('.am-note'), p = document.createElement('i'); n.appendChild(p); p.style.width = 'var(--s4)'; const w = p.getBoundingClientRect().width; p.remove(); return [getComputedStyle(n).paddingLeft, w + 'px']; });
    assert.equal(pad[0], pad[1], 'a computer keeps the desktop padding');
    await ctx.close();
  }
  for (const [w, h] of [[360, 800], [390, 844]]) { // phone
    const { ctx, page } = await run(w, h);
    const m = await page.evaluate(() => { const n = document.querySelector('.am-note:not(.am-solvebar .am-note)'), t = n.querySelector('.am-nt'), p = document.createElement('i'); n.appendChild(p); p.style.width = 'var(--s3)'; const s3 = p.getBoundingClientRect().width; p.style.width = 'var(--s2)'; const s2 = p.getBoundingClientRect().width; p.remove();
      const r = n.getBoundingClientRect(), tr = t.getBoundingClientRect(), cs = getComputedStyle(n);
      return { left: n.firstElementChild.getBoundingClientRect().left - r.left - parseFloat(cs.borderLeftWidth), top: n.firstElementChild.getBoundingClientRect().top - r.top - parseFloat(cs.borderTopWidth), s3, s2, font: getComputedStyle(t).fontSize }; });
    assert.equal(Math.round(m.left), Math.round(m.s3), 'padding at the sides is --s3 at ' + w);
    assert.equal(Math.round(m.top), Math.round(m.s2), 'padding above is --s2 at ' + w);
    assert.equal(m.font, '17px', 'the title is 17 px at ' + w);
    await ctx.close();
  }
  { // the flag is gone on a phone, Undo hint too
    const { ctx, page } = await run(390, 844);
    await page.click('[data-act=guide] >> nth=0');
    await page.waitForSelector('[data-act=g-undo]');
    assert.equal(await page.locator('[data-act=g-undo] .am-undo-key').isVisible(), false, 'the key hint is hidden on a phone');
    assert.equal(await page.locator('.ribbon-flag').first().isVisible(), false, 'the flag is hidden on a phone');
    await ctx.close();
  }
  { // Stellar missions: the target says "mission"
    const { ctx, page } = await open();
    await page.click('[data-act=mode][data-v=missions]');
    assert.deepEqual(await page.locator('#target option').allTextContents(), ['Pick a mission first']);
    await ctx.close();
  }
  { // N3
    const { ctx, page } = await open();
    await smallCustom(page);
    await page.fill('[data-stat=cp]', '650620');
    assert.equal((await page.textContent('.am-note[role=alert] p')).trim(), 'Fix the marked field first.');
    await ctx.close();
  }
});

// ── the last picture batch (N7 to N23): box and style measures against the approved mock-ups, not pixels ──
const probeColor = (page, v) => page.evaluate((v) => { const p = document.createElement('i'); document.body.appendChild(p); p.style.color = 'var(' + v + ')'; const c = getComputedStyle(p).color; p.remove(); return c; }, v);

test('AT-G12a: phone saved list: the SAVED / PAST tag never covers the recipe name, at 320, 360 and 390 (N18)', async () => {
  for (const w of [320, 360, 390]) {
    const { ctx, page } = await open({ context: { viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true },
      stored: { [DEV_KEY]: { job: 7, mode: 'recipes', recipeId: 35829, history: [BASE_HIST] }, 'eveniunt-atelier-v1': { saved: [BASE_SAVED], locale: 'en' } } });
    await page.click('.tabs button[data-pane=rotation]');
    await page.evaluate(() => { document.querySelector('.am-saved').open = true; });
    await page.waitForSelector('.am-lane');
    const lanes = await page.evaluate(() => [...document.querySelectorAll('.am-saved .am-lane')].map((l) => {
      l.scrollIntoView({ block: 'center' });
      const sb = l.querySelector(':scope > .ol-sb'), nm = l.querySelector('.am-nm'), who = l.querySelector('.am-who'), cs = getComputedStyle(sb, '::before'), tr = new DOMMatrix(cs.transform);
      const sr = sb.getBoundingClientRect(), nr = nm.getBoundingClientRect(), lr = l.getBoundingClientRect();
      const L = sr.left + parseFloat(cs.left), R = sr.right - parseFloat(cs.right), T = sr.top + parseFloat(cs.top), B = sr.bottom - parseFloat(cs.bottom);
      const slant = Math.abs(tr.c) * (B - T) / 2; // how far the skew pushes the top right corner out
      // a real hit test on the first letters of the name: they belong to the name, not to the tag
      const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && who.contains(e); };
      return { tag: sb.textContent.trim(), paintedRight: R + slant, nameLeft: nr.left, laneLeft: lr.left, clip: getComputedStyle(l).overflow, hits: [hit(nr.left + 2, nr.top + 3), hit(nr.left + 2, nr.bottom - 3), hit(nr.left + 6, nr.top + 3)] };
    }));
    assert.equal(lanes.length, 2, 'a saved row and a past row at ' + w);
    assert.deepEqual(lanes.map((x) => x.tag), ['Saved', 'Past'], 'two tags');
    for (const l of lanes) {
      assert.ok(l.paintedRight <= l.nameLeft + 0.01, `the ${l.tag} tag reaches ${l.paintedRight.toFixed(1)} px, the name starts at ${l.nameLeft.toFixed(1)} at ${w}`);
      assert.ok(l.hits.every(Boolean), `the first letters of the name are under the ${l.tag} tag at ${w}`);
      assert.equal(l.clip, 'hidden', 'what the slant puts left of the list box is clipped');
    }
    await ctx.close();
  }
});

test('AT-G12b: recipe list rows as the mock-up draws them: italic level numerals, 36 px rows on a computer (a phone keeps 40 px), the name where the mock-up has it, the group head at the box edge, the Expert badge right of the name (N7)', async () => {
  { // computer
    const { ctx, page } = await open();
    const m = await page.evaluate(() => {
      const list = document.querySelector('.am-list'), g = document.querySelectorAll('.log-group')[0], rows = [...g.querySelectorAll('.item')], r = rows[2], tag = r.querySelector('.ol-tag'), nm = r.querySelector('.ol-name'), lv = r.querySelector('.ol-lv');
      const h = g.querySelector('.log-h'), gn = h.querySelector('.am-gname'), cnt = h.querySelector('.ol-fig');
      return { firstVisible: rows[0].getBoundingClientRect().bottom - g.querySelector('.log-h').getBoundingClientRect().bottom, rowH: r.getBoundingClientRect().height, lvStyle: getComputedStyle(lv).fontStyle, lvFam: getComputedStyle(lv).fontFamily, nameFromRow: nm.getBoundingClientRect().left - r.getBoundingClientRect().left, tagW: tag.getBoundingClientRect().width,
        headInset: gn.getBoundingClientRect().left - h.getBoundingClientRect().left, countInset: h.getBoundingClientRect().right - cnt.getBoundingClientRect().right, listBorder: parseFloat(getComputedStyle(list).borderLeftWidth) };
    });
    assert.equal(Math.round(m.rowH), 36, 'a row is 36 px, as the mock-up');
    assert.equal(Math.round(m.firstVisible), 36, 'the first row of a group shows 36 px under its head, like the others');
    assert.equal(m.lvStyle, 'italic', 'level numerals are italic'); assert.match(m.lvFam, /Plex Mono/i, 'in the data face (rule T7: a figure is IBM Plex Mono), slanted');
    assert.equal(Math.round(m.nameFromRow), 3 + 11 + 40 + 10, 'the name starts 64 px from the row\'s edge (3 px mark, 11 padding, 40 tag, 10 gap)');
    assert.ok(m.headInset <= 2.5 && m.countInset <= 2.5, `the group head sits at the box edge: ${m.headInset} and ${m.countInset}`);
    // the Expert badge sits right of the name, on its own, not under it
    await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
    const x = await page.evaluate(() => { const r = document.querySelector('#results .item.ol-on'), nm = r.querySelector('.ol-name'), xp = r.querySelector('.am-xp'), n = nm.getBoundingClientRect(), b = xp.getBoundingClientRect(), bd = getComputedStyle(r);
      return { parent: xp.parentElement === r, inName: nm.contains(xp), right: b.left >= n.right - 0.5, sameRow: b.top < n.bottom, markBg: bd.backgroundImage, sideFrame: bd.borderLeftWidth, seal: (() => { const p = document.createElement('i'); document.body.appendChild(p); p.style.color = 'var(--seal)'; const c = getComputedStyle(p).color; p.remove(); return c; })() }; });
    assert.ok(x.parent && !x.inName, 'the badge is the row\'s own part, not inside the name'); assert.ok(x.right && x.sameRow, 'right of the name, on the name\'s lines');
    assert.match(x.markBg, /gradient/, 'the picked row keeps its accent mark at the left edge'); assert.equal(x.sideFrame, '0px', 'a row has no side frame (C7)');
    await ctx.close();
  }
  { // phone: the row does not get smaller than the touch size it had
    const { ctx, page } = await open({ context: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true } });
    const h = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.log-group')[0].querySelectorAll('.item')].slice(1).map((r) => r.getBoundingClientRect().height)));
    assert.ok(h >= 39.5, 'a phone row stays at 40 px or more: ' + h);
    await ctx.close();
  }
});

test('AT-G12c: Stellar missions: the planet name in a head line is upright, as the mock-up draws it (N10)', async () => {
  const { ctx, page } = await open();
  await page.click('[data-act=mode][data-v=missions]'); await page.waitForSelector('.mission-h .zone');
  const z = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.mission-h .zone')); return { style: cs.fontStyle, size: cs.fontSize, color: cs.color }; });
  assert.equal(z.style, 'normal'); assert.equal(z.size, '14px'); assert.equal(z.color, await probeColor(page, '--ink-2'));
  await ctx.close();
});

test('AT-G12d: the out-of-range note is drawn as the mock-up draws it (bold, body colour), and is still announced and linked to its marked field (N11)', async () => {
  const { ctx, page } = await open();
  await page.click('.tabs button[data-pane=crafter]').catch(() => {});
  await typeInto(page, '[data-stat=cp]', '650620');
  const n = await page.evaluate(() => { const i = document.querySelector('[data-stat=cp]'), f = i.closest('.ol-fld').querySelector('.am-fnote'), cs = getComputedStyle(f), lab = i.closest('label');
    return { text: f.textContent, role: f.getAttribute('role'), color: cs.color, weight: cs.fontWeight, invalid: i.getAttribute('aria-invalid'), linked: !!lab && lab.contains(f) && lab.contains(i), border: getComputedStyle(i).borderBottomColor }; });
  assert.match(n.text, /at most 2000/); assert.equal(n.role, 'alert', 'still announced');
  assert.equal(n.invalid, 'true', 'the field is still marked'); assert.ok(n.linked, 'the note stays inside the field\'s own label, so a screen reader reads it with the field');
  assert.equal(n.color, await probeColor(page, '--ink'), 'the body colour'); assert.notEqual(n.color, await probeColor(page, '--bad-s'), 'no longer the red');
  assert.equal(n.weight, '700'); assert.equal(n.border, await probeColor(page, '--bad'), 'the field\'s own red line is kept');
  await ctx.close();
});

test('AT-G12e: Conditions in the recipe card are right-aligned as the mock-up; the Custom head says "Your own numbers" (N13, N9)', async () => {
  const { ctx, page } = await open();
  await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
  const c = await page.evaluate(() => { const l = document.querySelector('.am-cond'), w = l.querySelector('.am-w'), rg = document.createRange(); rg.selectNodeContents(w); const rs = [...rg.getClientRects()], lr = l.getBoundingClientRect();
    return { align: getComputedStyle(w).textAlign, textRight: Math.max(...rs.map((r) => r.right)), lineRight: lr.right - parseFloat(getComputedStyle(l).paddingRight) - parseFloat(getComputedStyle(l).borderRightWidth) }; });
  assert.equal(c.align, 'right'); assert.ok(Math.abs(c.textRight - c.lineRight) <= 1.5, `the words end at the line's right edge: ${JSON.stringify(c)}`);
  await page.click('[data-act=mode][data-v=custom]');
  assert.equal((await page.textContent('#pane-recipe .ol-chap .ol-sum')).trim(), 'Your own numbers');
  await page.click('[data-act=mode][data-v=recipes]');
  assert.doesNotMatch((await page.textContent('#pane-recipe .ol-chap .ol-sum')).trim(), /Your own numbers/);
  await ctx.close();
});

test('AT-G12f: the result as the mock-up words and draws it: "Action" row, "Elapsed time: 12.34 s", no dots on the graph (axis labels at the left, still readable, the tooltips kept), the macro options summary under its button (N14, N16, N15, N17)', async () => {
  const { ctx, page } = await open();
  await setStats(page, 0, { craftsmanship: 4900, control: 4800, cp: 620, level: 100 });
  await pickRecipe(page, 'Maple Lumber', 1008);
  await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  await page.click('[data-act=solve]'); await solved(page);
  assert.equal((await page.textContent('.loom-labels span:nth-child(2)')).trim(), 'Action');
  assert.match((await page.textContent('.am-assume')).trim(), /Elapsed time: \d+\.\d\d s$/, 'a space before the s');
  const g = await page.evaluate(() => { const svg = document.querySelector('.chart-svg'), steps = window.__atelier.S.result.actions.length, lab = document.querySelector('.chart-labels'), lr = lab.getBoundingClientRect();
    const ys = [...lab.querySelectorAll('.yax span')].map((s) => { const r = s.getBoundingClientRect(); return { t: s.textContent, ok: r.width > 0 && r.left >= lr.left && r.right <= lr.right + 0.5 && r.top >= lr.top - 8 && r.bottom <= lr.bottom + 8, off: r.left - lr.left }; });
    return { circles: svg.querySelectorAll('circle').length, tips: svg.querySelectorAll('.pt title').length, steps, ys };
  });
  assert.equal(g.circles, 0, 'no dots'); assert.equal(g.tips, g.steps, 'each step keeps its figures as a tooltip');
  assert.deepEqual(g.ys.map((y) => y.t), ['100%', '50%', '0']); assert.ok(g.ys.every((y) => y.ok), 'the axis labels are inside their column and readable: ' + JSON.stringify(g.ys));
  assert.ok(g.ys.every((y) => y.off >= 9 && y.off <= 11), 'at the left of the column, as the mock-up: ' + JSON.stringify(g.ys));
  const o = await page.evaluate(() => { const b = document.querySelector('[data-act=macro-opts]').getBoundingClientRect(), s = document.querySelector('.am-optv').getBoundingClientRect(); return { btnBottom: b.bottom, sumTop: s.top }; });
  assert.ok(o.sumTop >= o.btnBottom - 1, `the summary is under the button: ${JSON.stringify(o)}`);
  await ctx.close();
});

test('AT-G12g: the guide\'s condition buttons keep the mock-up\'s gap between the word and its key; the paste box is the mock-up\'s height (N19, N8)', async () => {
  const { ctx, page } = await open();
  await setStats(page, 0, { craftsmanship: 2900, control: 2850, cp: 560, level: 80 });
  await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
  await page.click('[data-act=guide] >> nth=0'); await page.waitForSelector('[data-act=g-cond]');
  const gaps = await page.evaluate(() => [...document.querySelectorAll('[data-act=g-cond]')].map((b) => { const n = b.querySelector('.n').getBoundingClientRect(), k = b.querySelector('.ol-lbl').getBoundingClientRect(); return k.left - n.right; }));
  assert.ok(gaps.length >= 1 && gaps.every((x) => Math.abs(x - 8) <= 0.5), 'the gap is the 8 px of the mock-up\'s row: ' + gaps);
  await ctx.close();
  for (const [w, h, phone] of [[1440, 1000, false], [360, 800, true], [390, 844, true]]) {
    const o = await open({ context: { viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone } });
    if (phone) await o.page.click('.tabs button[data-pane=crafter]');
    await o.page.click('[data-act=paste-cfg]'); await o.page.waitForSelector('#cfgtext');
    const th = await o.page.evaluate(() => document.querySelector('#cfgtext').getBoundingClientRect().height);
    assert.ok(th >= 118 && th <= 121, `the text box is about 120 px high at ${w}: ${th}`);
    await o.ctx.close();
  }
});

test('AT-G12h: phone: the current bottom tab has the thin accent line on its left edge; Crafter part: with the toast gone every field, the third checkbox and the HQ block are above the Solve bar, and the toast covers none of them at the foot of the page (N23, N12)', async () => {
  const { ctx, page } = await open({ context: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true } });
  const t = await page.evaluate(() => { const b = document.querySelector('.tabs button[aria-current]'), cs = getComputedStyle(b, '::before'), r = b.getBoundingClientRect(), on = getComputedStyle(document.querySelector('.tabs button:not([aria-current])'), '::before');
    return { content: cs.content, pos: cs.position, w: cs.width, h: cs.height, hb: r.height, left: cs.left, other: on.content, img: cs.backgroundImage }; });
  assert.notEqual(t.content, 'none'); assert.equal(t.pos, 'absolute'); assert.equal(t.w, '3px'); assert.equal(Math.round(parseFloat(t.h)), Math.round(t.hb), 'the full height of the tab'); assert.equal(t.left, '0px');
  assert.match(t.img, /gradient/, 'the accent'); assert.equal(t.other, 'none', 'only the current tab');
  await pickRecipe(page, 'Rarefied Tacos', 35829);
  await page.click('.tabs button[data-pane=crafter]');
  await page.evaluate(() => window.__atelier && window.scrollTo(0, 99999));
  await page.evaluate(() => { const el = document.getElementById('toast'); el.textContent = 'Switched to Culinarian for this recipe.'; el.classList.remove('hidden'); clearTimeout(window.__t); });
  const m = await page.evaluate(() => { const R = (e) => e.getBoundingClientRect(), bar = R(document.querySelector('#solvebar')), toast = R(document.getElementById('toast'));
    const items = [...document.querySelectorAll('#pane-crafter input, #pane-crafter select, #pane-crafter .ol-chk, #pane-crafter #hq-box')].filter((e) => e.offsetParent !== null).map((e) => ({ n: (e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 24), r: R(e) }));
    const cks = [...document.querySelectorAll('#pane-crafter .am-checks .ol-chk')];
    return { barTop: bar.top, toast, items, lastCk: R(cks[cks.length - 1]), lastText: cks[cks.length - 1].textContent.trim(), nck: cks.length, hq: !!document.querySelector('#pane-crafter .am-stack .am-note') };
  });
  assert.equal(m.nck, 7, 'seven checkboxes'); assert.equal(m.lastText, 'Solution must reach target quality', 'the third of the lower group is the last'); assert.ok(m.lastCk.bottom <= m.barTop, `the third checkbox is reached above the Solve bar: ${JSON.stringify(m.lastCk)} bar ${m.barTop}`);
  for (const i of m.items) {
    assert.ok(i.r.bottom <= m.barTop + 0.5, `${i.n} is above the Solve bar`);
    assert.ok(i.r.bottom <= m.toast.top || i.r.top >= m.toast.bottom || i.r.right <= m.toast.left || i.r.left >= m.toast.right, `the toast covers ${i.n}`);
  }
  await ctx.close();
});

test('AT-G12i: phone, Food fixes it: the note follows the macro cards, then the macro options, then the rotation and graph; a computer keeps it above both columns (N20)', async () => {
  const order = async (w, h, phone) => {
    const { ctx, page } = await open({ context: { viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone } });
    if (phone) await page.click('.tabs button[data-pane=crafter]');
    await setStats(page, 0, { craftsmanship: 2900, control: 2850, cp: 560, level: 80 });
    if (phone) await page.click('.tabs button[data-pane=recipe]');
    await pickRecipe(page, 'Grade 3 Artisanal Skybuilders\' Goldsmithing Bench', 34415);
    await page.click('[data-act=solve]'); await solved(page);
    if (phone) await page.click('.tabs button[data-pane=rotation]');
    await page.evaluate(() => { const A = window.__atelier, r = A.S.result; r.guideEst = { pTarget: 0.9 }; r.guideSeen = false; r.dismissed = false; r.v.reliable = false; r.v.mc = { hits: 210, n: 1000 };
      r.escalation = { done: true, total: 2, step: 2, found: { loadout: { food: null, potion: null }, v: { rs: { targetQuality: 12000 }, mc: { hits: 1, n: 1 } } } }; A.renderRotation(); });
    const t = await page.evaluate(() => { const top = (s) => { const e = document.querySelector(s); const b = e && e.getBoundingClientRect(); return e && b.height ? Math.round(b.top + scrollY) : null; };
      return { verdict: top('.am-3 > .verdict:not(.food)'), food: top('.am-3 > .verdict.food'), rows: top('.am-mrows'), cards: top('.am-cards'), opts: top('.am-opt'), graph: top('.am-gauges') }; });
    await ctx.close(); return t;
  };
  const p = await order(360, 800, true);
  assert.ok(p.verdict < p.rows && p.rows < p.food && p.food < p.opts && p.opts < p.graph, 'phone order: verdict, cards, food, options, graph ' + JSON.stringify(p));
  const d = await order(1440, 1000, false);
  assert.ok(d.verdict < d.food && d.food < d.cards, 'a computer: both notes above the columns ' + JSON.stringify(d));
});

// ── R3 and R4 of the independent review ──
test('AT-R3: a save from another page that changes a stat while it is typed in leaves the typed text in the field, the state and the next save', async () => {
  const { ctx, page } = await open();
  await typeInto(page, '[data-stat=control]', '48');
  await page.evaluate(() => { const A = window.__atelier; clearTimeout(A.SH.timer); A.SH.timer = null; }); // S2: the typed text is a genuine pending edit (not yet saved) when the other page's save arrives; a saved or only focused field takes the incoming value (check C239)
  const other = await ctx.newPage(); await other.goto(URL); await other.waitForFunction(() => window.__atelier && !document.getElementById('boot'), null, { timeout: 30000 });
  const rev = await other.evaluate(async () => { // the other page saves Control 1234 for the same job
    const r = await window.CC.read(), doc = window.CC.checkDoc(r.raw), sec = JSON.parse(JSON.stringify(doc.modules.atelier)), prof = sec.unassigned || sec.chars[Object.keys(sec.chars)[0]];
    prof.stats = prof.stats || {}; prof.stats.j0 = Object.assign({}, prof.stats.j0, { control: 1234 });
    return (await window.CC.writeSection('atelier', sec, { rev: r.rev, base: doc.modules.atelier })).rev;
  });
  await page.waitForFunction((v) => window.__atelier.SH.rev === v, rev, { timeout: 10000 });
  await page.waitForFunction(() => window.__atelier.SH.ready && !window.__atelier.SH.timer, null, { timeout: 10000 });
  const now = await page.evaluate(async () => ({ v: document.querySelector('[data-stat=control]').value, on: document.activeElement && document.activeElement.dataset.stat, state: window.__atelier.S.stats[0].control,
    saved: (() => { const s = window.__atelier.SH.section, p = s.unassigned || s.chars[Object.keys(s.chars)[0]]; return p.stats.j0.control; })() }));
  assert.deepEqual(now, { v: '48', on: 'control', state: 48, saved: 48 });
  await ctx.close();
});

test('AT-R4: phone: a solve that finishes out of date (CP typed during it): with focus still in CP the page stays, CP keeps focus and the Macro tab says "new result" until it is opened and lands on the first card; with focus out of any field it switches and lands', async () => {
  const OLD = [['fe.closest(\'#pane-\' + S.pane)) markNewResult(true);', 'false) markNewResult(true);']]; // seen failing: the build that always switches parts
  const run = async (patch, blur) => {
    const { ctx, page } = await open({ context: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }, patch });
    await pickRecipe(page, 'Rarefied Tacos de Carne Asada', 35829);
    await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
    await toPane(page, 'crafter');
    await page.click('[data-act=solve]');
    await typeInto(page, '[data-stat=cp]', '600');
    assert.ok(await page.evaluate(() => !!window.__atelier.S.solving), 'the solve is still running while typing');
    if (blur) await page.evaluate(() => document.activeElement.blur());
    await solved(page); await page.waitForTimeout(600);
    const snap = () => page.evaluate(() => {
      const hb = Math.max(0, document.querySelector('.ol-hdr').getBoundingClientRect().bottom), floors = [...document.querySelectorAll('.tabs, #solvebar')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.getBoundingClientRect().top);
      const c = document.querySelector('#pane-rotation .am-mrow'), r = c && c.getBoundingClientRect(), a = document.activeElement, t = document.querySelector('.tabs button[data-pane=rotation]'), dot = getComputedStyle(t.querySelector('span'), '::after');
      return { stale: window.__atelier.S.result.stale, pane: window.__atelier.S.pane, inView: !!r && r.width > 0 && r.top >= hb - 0.5 && r.bottom <= Math.min(...floors) + 0.5, focus: a && a.dataset && a.dataset.stat || null,
        mark: t.classList.contains('am-new'), label: t.getAttribute('aria-label'), dot: dot.content !== 'none' && dot.display !== 'none' };
    });
    const g = await snap(); let after = null;
    if (!blur && !patch) { await page.click('.tabs button[data-pane=rotation]'); await page.waitForTimeout(600); after = await snap(); }
    await ctx.close(); return { g, after };
  };
  const a = await run(null, false);
  assert.deepEqual(a.g, { stale: true, pane: 'crafter', inView: false, focus: 'cp', mark: true, label: 'Macro, new result', dot: true }, '(a) the page stays and the tab is marked');
  assert.deepEqual(a.after, { stale: true, pane: 'rotation', inView: true, focus: null, mark: false, label: null, dot: false }, '(a) opening the tab lands on the first card and clears the mark');
  const bad = await run(OLD, false);
  assert.ok(bad.g.pane !== 'crafter' || bad.g.focus !== 'cp', 'seen failing: the old build switches parts and drops the typed field: ' + JSON.stringify(bad.g));
  const b = await run(null, true);
  assert.deepEqual(b.g, { stale: true, pane: 'rotation', inView: true, focus: null, mark: false, label: null, dot: false }, '(b) no field focused: it switches and lands');
  // (c) S1: a checkbox (not a text field) with focus at the finish: the page stays, the checkbox keeps focus, the tab is marked, Enter on the tab lands on the first card
  const runBox = async (patch) => {
    const { ctx, page } = await open({ context: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }, patch });
    await pickRecipe(page, 'Rarefied Tacos de Carne Asada', 35829);
    await page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
    await toPane(page, 'crafter');
    await page.click('[data-act=solve]');
    await page.focus('[data-solver=adversarial]');
    assert.ok(await page.evaluate(() => !!window.__atelier.S.solving), 'the solve is still running while the checkbox has focus');
    await solved(page); await page.waitForTimeout(600);
    const snap = () => page.evaluate(() => {
      const hb = Math.max(0, document.querySelector('.ol-hdr').getBoundingClientRect().bottom), floors = [...document.querySelectorAll('.tabs, #solvebar')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.getBoundingClientRect().top);
      const c = document.querySelector('#pane-rotation .am-mrow'), r = c && c.getBoundingClientRect(), a = document.activeElement, t = document.querySelector('.tabs button[data-pane=rotation]');
      return { pane: window.__atelier.S.pane, inView: !!r && r.width > 0 && r.top >= hb - 0.5 && r.bottom <= Math.min(...floors) + 0.5, focus: a && a.dataset && a.dataset.solver || null, mark: t.classList.contains('am-new'), label: t.getAttribute('aria-label') };
    });
    const g = await snap(); let after = null;
    if (!patch) { await page.focus('.tabs button[data-pane=rotation]'); await page.keyboard.press('Enter'); await page.waitForTimeout(600); after = await snap(); }
    await ctx.close(); return { g, after };
  };
  const cbx = await runBox(null);
  assert.deepEqual(cbx.g, { pane: 'crafter', inView: false, focus: 'adversarial', mark: true, label: 'Macro, new result' }, '(c) the page stays, the checkbox keeps focus and the tab is marked');
  assert.deepEqual(cbx.after, { pane: 'rotation', inView: true, focus: null, mark: false, label: null }, '(c) Enter on the tab lands on the first card');
  const cbad = await runBox([['fe && fe !== document.body && fe.closest(\'#pane-\' + S.pane)', 'fe && (fe.tagName === \'TEXTAREA\' || (fe.tagName === \'INPUT\' && fe.type !== \'checkbox\' && fe.type !== \'radio\')) && !fe.closest(\'#pane-rotation\')']]);
  assert.ok(cbad.g.pane !== 'crafter' || cbad.g.focus !== 'adversarial', 'seen failing: the old build switches parts and drops the checkbox focus: ' + JSON.stringify(cbad.g));
});

test('AT-W2: the Atelier write (one transaction, this page\'s edits merged into the stored section) stores exactly the document CC.writeSection stores when nothing else wrote', async () => {
  const { ctx, page, errors } = await open();
  await page.waitForFunction(() => window.__atelier.SH.ready && !window.__atelier.SH.timer && !window.__atelier.SH.flight, null, { timeout: 10000 });
  const out = await page.evaluate(async () => {
    const A = window.__atelier, CC = window.CC, copy = (o) => JSON.parse(JSON.stringify(o));
    const d0 = CC.checkDoc((await CC.read()).raw); // a stored save with a character list and another module's section, to show both are left alone
    d0.chars = [{ id: 'c1', name: 'Brio', lodestone: null, cls: null, gc: null }];
    d0.modules.other = { v: 1, hello: 'kept' }; d0.device = { atelier: { n: 1 } };
    const reset = async () => (await CC.transact(() => copy(d0))).rev;
    const st = A.S.stats[A.S.job]; st.cp = 555; st.control = 4001; A.S.guideMs = 321; A.S.saved = [{ id: 'm0001', name: 'w2', actions: [1, 2] }];
    const sec = A.sectionFromS(); // this page's section: what writeSection would be given
    const strip = (d) => { const x = copy(d); delete x.updated; return x; };
    await reset(); await A.flush();
    const viaPage = strip(CC.checkDoc((await CC.read()).raw));
    const rev = await reset();
    await CC.writeSection('atelier', sec, { rev, base: d0.modules.atelier });
    const viaSave = strip(CC.checkDoc((await CC.read()).raw));
    return { viaPage, viaSave };
  });
  assert.equal(out.viaPage.modules.atelier.prefs.guideMs, 321, 'the edit reached the stored section');
  assert.equal(out.viaPage.modules.other.hello, 'kept');
  assert.deepEqual(out.viaPage, out.viaSave);
  assert.deepEqual(errors, []);
  await ctx.close();
});
