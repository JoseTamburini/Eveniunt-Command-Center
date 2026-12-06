// Runs the BUILT Atelier (crafting/atelier/dist/eveniunt-atelier.html, from file://, default stats unless a page says otherwise) in headless Chromium and writes
// docs/atelier-move/data/figures.json and docs/atelier-move/mock/icons/*.png: node docs/atelier-move/tools/capture.mjs
// Every figure on the mock-ups comes from here (the recipe's numbers, the solver's rotation, the simulated rates, the macro text, the guide's first step);
// nothing is typed by hand. The solver is deterministic for the numbers; the seconds a solve took and the guide's simulated chance vary a little per run, so the
// pictures are made from the saved figures.json and this file is run again only when the figures are meant to change (T1 of docs/atelier-move-spec.md).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'node_modules', 'playwright'))); } catch (e) { ({ chromium } = require('playwright')); }
const URL_ = 'file://' + path.join(ROOT, 'crafting', 'atelier', 'dist', 'eveniunt-atelier.html');
const OUT = path.join(ROOT, 'docs', 'atelier-move');
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'mock', 'icons'), { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await ctx.route('**/*', (r) => { const u = r.request().url(); if (/^(file|blob|data):/.test(u)) return r.continue(); errors.push('external request ' + u); return r.abort(); });
await page.goto(URL_);
await page.waitForFunction(() => !document.getElementById('boot') && window.__atelier, null, { timeout: 60000 });

const F = { _note: 'Made by docs/atelier-move/tools/capture.mjs from the built Atelier. Figures are examples of one local run.', sc: {} };
const icons = new Set();

async function setStats(job, st) {
  await page.click(`[data-act=job][data-v="${job}"]`);
  for (const [k, v] of Object.entries(st || {})) { await page.fill(`[data-stat=${k}]`, String(v)); await page.dispatchEvent(`[data-stat=${k}]`, 'change'); }
}
async function pickRecipe(q, id) {
  if (await page.isChecked('#activejob')) await page.uncheck('#activejob');
  await page.fill('#q', q);
  await page.waitForFunction(() => document.querySelectorAll('#results .item').length < 40);
  await page.waitForSelector(`[data-act=recipe][data-v="${id}"]`);
  await page.click(`[data-act=recipe][data-v="${id}"]`);
}
const solved = () => page.waitForFunction(() => window.__atelier.S.result && !window.__atelier.S.solving, null, { timeout: 400000 });
async function settle(expert) {
  if (!expert) { await page.waitForFunction(() => { const e = window.__atelier.S.result.escalation; return !e || e.done || e.found; }, null, { timeout: 400000 }); return; }
  await page.waitForFunction(() => { const r = window.__atelier.S.result; return r.v.reliable || (r.guideEst && (!r.escalation || r.escalation.done || r.escalation.found)); }, null, { timeout: 400000 });
}
const recipeOf = (id) => page.evaluate((id) => { const r = window.__atelier.call('search_recipes', '', 'en', -1, 100000).find((x) => x.id === id); return r; }, id);

async function grab(name) {
  const o = await page.evaluate(() => {
    const S = window.__atelier.S, r = S.result, v = r.v, rs = v.rs;
    const labels = [...document.querySelectorAll('.loom-labels')][0];
    const thLabels = labels ? [...labels.querySelectorAll('span')].slice(3).map((s) => s.textContent) : [];
    const cols = [...document.querySelectorAll('.loom .col')].map((c) => {
      const tile = c.querySelector('.tile'), img = tile && tile.querySelector('img');
      return { n: +c.querySelector('.ix').textContent, name: c.querySelector('.nm').textContent, kind: tile ? tile.className.split(' ')[1] : 'O', bad: !!(tile && tile.classList.contains('bad')), icon: img ? img.getAttribute('src') : null,
        threads: [...c.querySelectorAll('.thread')].map((t) => (t.classList.contains('on') ? (t.classList.contains('first') ? 'f' : '') + (t.classList.contains('last') ? 'l' : '') + 'o' : '') + (t.querySelector('b') ? ':' + t.querySelector('b').textContent : '')) };
    });
    const cards = [...document.querySelectorAll('.card')].map((c) => ({ head: [...c.querySelectorAll('.card-h span')].map((s) => s.textContent), text: c.querySelector('pre').textContent }));
    const hqEl = document.querySelector('.readout .hq');
    const spec = document.getElementById('spec');
    return {
      job: S.job, stats: Object.assign({}, S.stats[S.job]), recipeId: S.recipeId, hqMat: S.hqMat.slice(), food: (document.querySelector('[data-combo=food]') || {}).value || '', potion: (document.querySelector('[data-combo=potion]') || {}).value || '',
      eff: (document.getElementById('cf-eff') || {}).innerText || '', target: { kind: S.target.kind, value: S.target.value }, cosmicTool: !!S.cosmicTool,
      actions: r.actions, duration: r.duration, fromHistory: !!r.fromHistory, error: r.error || null,
      rs, steps: v.steps, quality: v.quality, complete: v.complete, normalOk: v.normalOk, reliable: v.reliable, mc: v.mc, errorAt: v.errorAt,
      guideEst: r.guideEst, esc: r.escalation && { done: r.escalation.done, found: r.escalation.found ? true : null, step: r.escalation.step, total: r.escalation.total },
      hqText: hqEl ? hqEl.innerText.replace(/\s+/g, ' ') : '', assume: (document.querySelector('.assume') || {}).innerText || '',
      gauges: [...document.querySelectorAll('#pane-rotation .gauge')].map((g) => [g.querySelector('.label').textContent, g.querySelector('.v').textContent]),
      verdictClass: (document.querySelector('.verdict') || {}).className || '', verdictText: (document.querySelector('.verdict') || {}).innerText || '', foodText: (document.querySelector('.verdict.food') || {}).innerText || '', dimText: [...document.querySelectorAll('#pane-rotation .dim')].map((e) => e.innerText).join(' | '),
      thLabels, cols, cards, specText: spec ? spec.innerText.replace(/\n+/g, ' | ') : '', solveText: (document.getElementById('cf-solve') || {}).innerText || '', warnText: (document.getElementById('cf-warn') || {}).innerText || '',
    };
  });
  // icons: fetch each distinct blob once, keep it under mock/icons/<job>-<slug>.png
  const jobN = o.job;
  for (const c of o.cols) {
    if (!c.icon) continue;
    const slug = jobN + '-' + c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!icons.has(slug)) {
      const b64 = await page.evaluate(async (u) => { const buf = await (await fetch(u)).arrayBuffer(); let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }, c.icon);
      fs.writeFileSync(path.join(OUT, 'mock', 'icons', slug + '.png'), Buffer.from(b64, 'base64'));
      icons.add(slug);
    }
    c.icon = slug;
  }
  o.recipe = await recipeOf(o.recipeId);
  F.sc[name] = o;
  return o;
}

// ---- 1. the start screen: crafting-log list of the default job, the all-jobs count, the three modes
F.start = await page.evaluate(() => {
  const S = window.__atelier.S;
  const rows = [...document.querySelectorAll('#results .item, #results .log-h')].slice(0, 40).map((e) => e.classList.contains('log-h') ? { h: e.textContent.replace(/\s+/g, ' ').trim() } : { job: e.querySelector('.job').textContent, name: e.querySelector('.nm').textContent, lv: e.querySelector('.lv').textContent });
  return { job: S.job, activeJobOnly: S.activeJobOnly, count: document.querySelectorAll('#results .item').length, countText: document.getElementById('results-count').textContent, heads: document.querySelectorAll('#results .log-h').length, rows,
    stats: Object.assign({}, S.stats[S.job]), allJobsCount: window.__atelier.call('search_recipes', '', 'en', -1, 1e6).length, expertCount: window.__atelier.call('expert_recipe_count'),
    perJob: [0, 1, 2, 3, 4, 5, 6, 7].map((j) => window.__atelier.call('search_recipes', '', 'en', j, 1e6).length),
    emptyText: document.getElementById('pane-rotation').innerText, srcs: JSON.parse(document.getElementById('atelier-data').textContent).sources };
});

// ---- 2. search across jobs (A2): the Culinarian recipe found while the Carpenter is active
F.search = await (async () => {
  if (await page.isChecked('#activejob')) await page.uncheck('#activejob');
  await page.fill('#q', 'Rarefied Tacos');
  await page.waitForFunction(() => document.querySelectorAll('#results .item').length < 30 && document.querySelector('[data-act=recipe][data-v="35829"]'));
  return page.evaluate(() => ({ query: 'Rarefied Tacos', countText: document.getElementById('results-count').textContent, rows: [...document.querySelectorAll('#results .item, #results .log-h')].slice(0, 12).map((e) => e.classList.contains('log-h') ? { h: e.textContent.replace(/\s+/g, ' ').trim() } : { job: e.querySelector('.job').textContent, name: e.querySelector('.nm').textContent, lv: e.querySelector('.lv').textContent }) }));
})();

// ---- 3. the Culinarian recipe picked: food chosen (the list's first entry), HQ materials not set yet
await setStats(7, {});
await page.click('[data-act=recipe][data-v="35829"]');
await page.focus('[data-combo=food]'); await page.fill('[data-combo=food]', ''); await page.dispatchEvent('[data-combo=food]', 'input');
await page.waitForSelector('#list-food button[data-act=pick-food]');
F.foodList = await page.evaluate(() => [...document.querySelectorAll('#list-food button')].slice(0, 3).map((b) => b.innerText.replace(/\s+/g, ' ')));
await page.click('#list-food button[data-act=pick-food] >> nth=0');
F.picked = await page.evaluate(() => ({ food: document.querySelector('[data-combo=food]').value, eff: document.getElementById('cf-eff').innerText.replace(/\n+/g, ' | '), spec: document.getElementById('spec').innerText.replace(/\n+/g, ' | '), crafter: document.getElementById('pane-crafter').innerText.replace(/\n+/g, ' | '), solve: document.getElementById('cf-solve').innerText.replace(/\n+/g, ' | '), stats: Object.assign({}, window.__atelier.S.stats[7]) }));
F.picked.recipe = await recipeOf(35829);
await page.click('[data-act=clear-food]');

// ---- 4. a normal recipe, solved (no HQ materials set, no food): the Culinarian's Tacos
await page.click('[data-act=solve]');
await solved();
await grab('normal');
await page.click('[data-act=save]');
await settle(false);

// ---- 5. a normal recipe that falls short at these stats (the food check finds nothing)
await pickRecipe('Nachos', 37824);
await page.click('[data-act=solve]');
await solved();
await grab('short');
await settle(false);
F.sc.short.escFinal = await page.evaluate(() => { const e = window.__atelier.S.result.escalation; return e && { done: e.done, found: !!e.found }; });

// ---- 6. expert recipe, guide verdict (the macro rarely holds, the guide's simulated chance is a little higher)
await setStats(0, { craftsmanship: 3300, control: 3400, cp: 540, level: 100 });
await pickRecipe("Grade 3 Artisanal Skybuilders' Goldsmithing Bench", 34415);
await page.click('[data-act=solve]');
await solved();
await settle(true);
await grab('expertGuide');
F.sc.expertGuide.escFinal = await page.evaluate(() => { const e = window.__atelier.S.result.escalation; return e && { done: e.done, found: !!e.found }; });
// the guide's first step
await page.click('[data-act=guide] >> nth=0');
await page.waitForFunction(() => window.__atelier.S.guide && !window.__atelier.S.guide.thinking && window.__atelier.S.guide.rec, null, { timeout: 60000 });
F.guide = await page.evaluate(() => {
  const g = window.__atelier.S.guide, s = g.state, a = g.rec.action;
  const orbs = [...document.querySelectorAll('#guide .orbs')].map((o) => [...o.querySelectorAll('.orb')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()));
  return { action: a && { key: a.key, name: a.name, kind: a.kind, cp: a.cp, dur: a.dur }, reason: g.rec.reason, estimate: g.rec.estimate && { pTarget: g.rec.estimate.pTarget, n: g.rec.estimate.n }, target: g.target,
    state: { progress: s.progress, quality: s.quality, durability: s.durability, cp: s.cp, step: s.step, cond: window.CS.COND_NAMES[s.cond] }, st: { maxProgress: g.st.maxProgress, maxQuality: g.st.maxQuality, maxDurability: g.st.maxDurability, maxCp: g.st.maxCp },
    orbs, text: document.getElementById('guide').innerText.replace(/\n+/g, ' | '), tileSrc: (document.querySelector('#guide .tile img') || {}).src ? 'icon' : null, job: window.__atelier.S.job };
});
{ // the guide's action icon
  const src = await page.evaluate(() => { const i = document.querySelector('#guide .tile img'); return i && i.getAttribute('src'); });
  if (src) { const b64 = await page.evaluate(async (u) => { const buf = await (await fetch(u)).arrayBuffer(); let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }, src); const slug = '0-' + F.guide.action.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); fs.writeFileSync(path.join(OUT, 'mock', 'icons', slug + '.png'), Buffer.from(b64, 'base64')); F.guide.icon = slug; }
}
await page.keyboard.press('Escape');

// ---- 7. expert recipe, macro verdict (the macro holds in more crafts than the guide's lower bound)
await setStats(0, { craftsmanship: 3600, control: 3500, cp: 580, level: 100 });
await page.click('[data-act=solve]');
await solved();
await settle(true);
await grab('expertMacro');
F.sc.expertMacro.escFinal = await page.evaluate(() => { const e = window.__atelier.S.result.escalation; return e && { done: e.done, found: !!e.found }; });

// ---- 8. the solving screen: the progress line a few seconds into a long solve (default stats at 4200 / 4000 / 600)
await setStats(0, { craftsmanship: 4200, control: 4000, cp: 600, level: 100 });
await page.click('[data-act=solve]');
await page.waitForFunction(() => { const m = document.getElementById('solve-meta'); return m && /nodes/.test(m.innerText) && parseInt(m.innerText.replace(/,/g, ''), 10) > 0 && parseFloat(m.innerText.split('\n').pop()) >= 1.5; }, null, { timeout: 60000 }).catch(() => {});
F.solving = await page.evaluate(() => ({ meta: (document.getElementById('solve-meta') || {}).innerText || '', solve: document.getElementById('cf-solve').innerText.replace(/\n+/g, ' | '), rot: document.getElementById('pane-rotation').innerText.replace(/\n+/g, ' | '), recipe: window.__atelier.S.recipe.name }));
await solved();
await grab('expertReliable');

// ---- 9. Cosmic: the first Carpenter mission of a class with three tiers, solved with the cosmic tool ticked
await page.click('[data-act=mode][data-v=missions]');
await page.fill('#q', '');
await page.waitForSelector('.mission-h');
F.missions = await page.evaluate(() => ({ count: document.querySelectorAll('#results .item').length, countText: document.getElementById('results-count').textContent, rows: [...document.querySelectorAll('#results .item, #results .mission-h')].slice(0, 14).map((e) => e.classList.contains('mission-h') ? { h: e.innerText.replace(/\s+/g, ' ').trim(), rank: (e.querySelector('.rank') || {}).textContent || '', zone: (e.querySelector('.zone') || {}).textContent || '', spans: [...e.children].map((c) => c.textContent.trim()) } : { job: e.querySelector('.job').textContent, name: e.querySelector('.nm').textContent, lv: e.querySelector('.lv').textContent, rank: (e.querySelector('.rank') || {}).textContent || '', id: +e.dataset.v }) }));
const cosId = await page.evaluate(() => { const d = JSON.parse(document.getElementById('atelier-data').textContent); const ids = [...document.querySelectorAll('#results .item')].map((e) => +e.dataset.v); return ids.find((i) => d.cosmic[i] && d.cosmic[i].tiers && d.cosmic[i].rank === 'B' && window.__atelier.call('search_recipes', '', 'en', 0, 1e6).some((r) => r.id === i)); });
F.cosmicId = cosId;
if (await page.isChecked('#activejob')) await page.uncheck('#activejob');
await page.click(`[data-act=recipe][data-v="${cosId}"]`);
F.cosmicData = await page.evaluate((id) => JSON.parse(document.getElementById('atelier-data').textContent).cosmic[id], cosId);
const tool = await page.$('#cosmictool'); if (tool && !(await tool.isChecked())) await tool.check();
await page.click('[data-act=solve]');
await solved();
await grab('cosmic');

F.defaults = await page.evaluate(() => ({ macro: Object.assign({}, window.__atelier.S.macro), solver: Object.assign({}, window.__atelier.S.solver), sshName: window.CS.ACTIONS[31].name, cosmicSolveText: document.getElementById('cf-solve').innerText.replace(/\n+/g, ' | '), cosmicCrafter: document.getElementById('pane-crafter').innerText.replace(/\n+/g, ' | ') }));

// ---- 10. the Custom recipe form
await page.click('[data-act=mode][data-v=custom]');
F.custom = await page.evaluate(() => ({ fields: [...document.querySelectorAll('#pane-recipe [data-custom]')].map((i) => ({ key: i.dataset.custom, type: i.type, value: i.type === 'checkbox' ? i.checked : i.value, label: (i.closest('label').innerText || '').replace(/\n+/g, ' ').trim() })), custom: window.__atelier.S.custom }));
await page.fill('[data-custom=maxProgress]', '3000'); await page.dispatchEvent('[data-custom=maxProgress]', 'change');
await page.fill('[data-custom=maxQuality]', '6000'); await page.dispatchEvent('[data-custom=maxQuality]', 'change');
await page.click('[data-act=solve]');
await solved();
F.customResult = await page.evaluate(() => ({ n: window.__atelier.S.result.actions.length, quality: window.__atelier.S.result.v.quality, rs: window.__atelier.S.result.v.rs, custom: window.__atelier.S.custom }));

// ---- 11. saved macros and solve history, as the app holds them now
F.history = await page.evaluate(() => ({ history: window.__atelier.S.history.map((h) => ({ name: h.name, job: h.job, n: h.actions.length, duration: h.duration, custom: !!h.custom })), saved: window.__atelier.S.saved.map((h) => ({ name: h.name, job: h.job, n: h.actions.length, duration: h.duration })), max: window.__atelier.S.savedCfg.maxHistory }));
await page.click('[data-act=mode][data-v=recipes]');

// ---- 12. the sheets
await page.click('[data-act=paste-cfg]');
F.paste = await page.evaluate(() => ({ text: document.querySelector('dialog').innerText.replace(/\n+/g, ' | '), ph: (document.querySelector('#cfgtext') || {}).placeholder || '' }));
await page.keyboard.press('Escape');
await page.click('[data-act=settings]');
F.settings = await page.evaluate(() => ({ text: document.querySelector('dialog').innerText.replace(/\n+/g, ' | '),
  sel: [...document.querySelectorAll('dialog select')].map((s) => ({ id: s.id, value: s.options[s.selectedIndex].text, options: [...s.options].map((o) => o.text) })), hist: (document.querySelector('#s-hist') || {}).value }));
await page.keyboard.press('Escape');

F.errors = errors;
fs.writeFileSync(path.join(OUT, 'data', 'figures.json'), JSON.stringify(F, null, 1) + '\n');
await browser.close();
console.log('figures in docs/atelier-move/data/figures.json; icons: ' + icons.size + (errors.length ? '; ERRORS: ' + errors.join(' | ') : ''));
if (errors.length) process.exit(1);
