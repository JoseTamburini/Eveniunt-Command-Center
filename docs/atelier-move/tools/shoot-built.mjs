// Pictures of the BUILT Atelier beside the mock-ups: node docs/atelier-move/tools/shoot-built.mjs   (writes docs/atelier-move/built/<page>-<width>-<theme>-<mode>.png)
// Drives the real hosted site (node tracker/command-center/serve.js, its atelier/ copy) in Chromium with real clicks and keys, at the widths and themes of the mock-up pictures:
// 1440 x 1000 in Crystarium Dawnglass light; 360 x 800 and 390 x 844 in Azure Dragoon dark; deviceScaleFactor 1, viewport only. The stored appearance choice is set the way the app stores it.
// Stand-ins, as in the mock-ups: the recipes and stats are fixed (docs/atelier-move/data/figures.json, taken from one local run: the Culinarian's Tacos, Nachos, the expert Goldsmith bench at
// two stat sets, a Cosmic mission). The solver runs for real unless STANDIN=1 (the C243 check): then each solve is answered with the rotation figures.json recorded for that recipe and stats, and the
// food-and-medicine searches find nothing. The one-time "New home" notice is closed with its button. Every picture's screen is checked by a DOM marker BEFORE the shot (not by pixels); a screen
// whose marker is missing is not shot and the run fails. A page error, or a sideways scroll at 360, fails the run too (exit code 1).
// Options by environment: OUT (default docs/atelier-move/built), BASE (an already running site root, e.g. http://127.0.0.1:8793/Eveniunt-Command-Center/; default: starts serve.js on PORT or 8792),
// STANDIN=1, ONLY=page,page, WIDTHS=1440,360,390. shootBuilt({ base, out, standin, only, widths, log, tamper }) is also exported for check C243.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'node_modules', 'playwright'))); } catch (e) { ({ chromium } = require('playwright')); }

export const SHOTS = [[1440, 1000, 'crystarium-dawnglass', 'light'], [360, 800, 'azure-dragoon', 'dark'], [390, 844, 'azure-dragoon', 'dark']];
export const PAGES = ['start', 'sheets', 'paste', 'missions', 'custom', 'picked', 'picked-crafter', 'solved', 'solved-open', 'saved', 'stale', 'short', 'expert-guide', 'guide', 'expert-macro', 'solving', 'cosmic'];
export const PHONE_ONLY = ['picked-crafter', 'solved-open'];
const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'atelier-move', 'data', 'figures.json'), 'utf8'));
// the stand-in solver's table: recipe id and Craftsmanship -> the rotation recorded for it (figures.json)
const TABLE = {};
for (const k of ['normal', 'short', 'expertGuide', 'expertMacro', 'expertReliable', 'cosmic']) { const s = F.sc[k]; TABLE[s.recipeId + ':' + s.stats.craftsmanship] = s.actions; }
const TACOS = 35829, NACHOS = 37824, BENCH = 34415, COSMIC = F.cosmicId;
const BENCH_NAME = "Grade 3 Artisanal Skybuilders' Goldsmithing Bench";

// what each picture must show, as a test run in the page before the shot (the screen's own state and its words, not pixels)
const MARK = {
  start: () => { const A = window.__atelier, S = A.S; return S.mode === 'recipes' && !S.recipeId && !S.result && /Pick a recipe/.test(document.querySelector('#band h1').textContent) && document.querySelectorAll('#results .ol-ix').length > 20 && !document.querySelector('#dlg[open]'); },
  sheets: () => { const d = document.querySelector('#dlg[open]'); return !!d && /Appearance/.test(d.textContent) && !d.querySelector('#cfgtext'); },
  paste: () => { const d = document.querySelector('#dlg[open]'); return !!d && !!d.querySelector('#cfgtext'); },
  missions: () => { const S = window.__atelier.S; return S.mode === 'missions' && !S.recipeId && /Stellar missions/.test(document.querySelector('#band h1').textContent) && document.querySelectorAll('#results .ol-ix').length > 5; },
  custom: () => { const S = window.__atelier.S; return S.mode === 'custom' && !S.result && !!document.querySelector('[data-custom=maxProgress]') && /Custom recipe/.test(document.querySelector('#band h1').textContent); },
  picked: () => { const S = window.__atelier.S; return S.recipeId === 35829 && !S.result && !!document.querySelector('#hq-box') && /at most|at least/i.test([...document.querySelectorAll('.am-fnote')].map((e) => e.textContent).join('')) && document.querySelector('[data-stat=cp]').value === '650620'; },
  'picked-crafter': () => { const S = window.__atelier.S; return S.pane === 'crafter' && S.recipeId === 35829 && !S.result && !!document.querySelector('[data-stat=cp]').offsetParent && /at most|at least/i.test([...document.querySelectorAll('.am-fnote')].map((e) => e.textContent).join('')); },
  solved: () => { const S = window.__atelier.S, r = S.result; return !!r && !!r.actions && !r.stale && r.v.reliable === true && S.recipeId === 35829 && /Done/.test(document.querySelector('#band').textContent) && !!document.querySelector('#pane-rotation .am-card'); },
  'solved-open': () => { const r = window.__atelier.S.result; return !!r && !r.stale && !!document.querySelector('#pane-rotation .am-mrow.am-open pre'); },
  saved: () => { const r = window.__atelier.S.result; return !!r && !r.stale && !!document.querySelector('.am-saved[open] .am-lane') && !!document.querySelector('.am-saved[open] .am-drawer'); },
  stale: () => { const r = window.__atelier.S.result; return !!r && r.stale === true && /Out of date/.test(document.querySelector('#band').textContent) && !!document.querySelector('#pane-rotation .am-card .ol-btn-2'); },
  short: () => { const S = window.__atelier.S, r = S.result; return !!r && !!r.actions && S.recipeId === 37824 && !r.v.normalOk && !!document.querySelector('#pane-rotation [data-act=try-food]'); },
  'expert-guide': () => { const S = window.__atelier.S, r = S.result; return !!r && !!r.actions && S.recipeId === 34415 && !r.v.reliable && window.__atelier.verdictKind(r.v, r.guideEst) === 'guide' && !!document.querySelector('#pane-rotation [data-act=guide]') && !S.guide; },
  guide: () => { const S = window.__atelier.S, g = document.querySelector('#guide'); return !!S.guide && !!g && !g.classList.contains('hidden') && !!g.querySelector('.am-call') && !!g.querySelector('[data-act=g-cond]'); },
  'expert-macro': () => { const S = window.__atelier.S, r = S.result; return !!r && !!r.actions && S.recipeId === 34415 && !r.v.reliable && window.__atelier.verdictKind(r.v, r.guideEst) === 'macro' && !S.guide; },
  solving: () => { const S = window.__atelier.S; return !!S.solving && S.recipeId === 34415 && /Solving/.test(document.querySelector('#band').textContent) && !!document.querySelector('[data-act=cancel]'); },
  cosmic: (X) => { const S = window.__atelier.S, r = S.result; return !!r && !!r.actions && S.recipeId === X.cosmic && /Cosmic class/.test(document.querySelector('#band').textContent) && r.v.reliable !== undefined && !!document.querySelector('#pane-rotation .am-card'); }
};

export async function shootBuilt(o = {}) {
  const out = o.out || process.env.OUT || path.join(ROOT, 'docs', 'atelier-move', 'built');
  const only = (o.only || (process.env.ONLY ? process.env.ONLY.split(',') : PAGES));
  const widths = o.widths || (process.env.WIDTHS ? process.env.WIDTHS.split(',').map(Number) : SHOTS.map((s) => s[0]));
  const standin = o.standin !== undefined ? o.standin : process.env.STANDIN === '1';
  const log = o.log || ((s) => console.log(s));
  fs.mkdirSync(out, { recursive: true });
  let server = null, base = o.base || process.env.BASE;
  if (!base) {
    const { start, BASE } = require(path.join(ROOT, 'tracker', 'command-center', 'serve.js'));
    const port = Number(process.env.PORT) || 8792;
    server = await start(port); base = 'http://127.0.0.1:' + port + BASE;
  }
  const browser = await chromium.launch();
  const res = { files: [], errors: [], sideways: [], missing: [], standin, seconds: 0 };
  const t0 = Date.now();
  try {
    await Promise.all(SHOTS.filter(([w]) => widths.includes(w)).map((spec) => oneWidth(browser, base + 'atelier/', out, spec, only, standin, res, log, o.tamper)));
  } finally { await browser.close(); if (server) server.close(); }
  res.seconds = Math.round((Date.now() - t0) / 1000);
  res.files.sort();
  return res;
}

async function oneWidth(browser, url, out, [w, h, theme, mode], only, standin, res, log, tamper) {
  const phone = w <= 700;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: mode, serviceWorkers: 'block' });
  await ctx.addInitScript((x) => { try { localStorage.setItem('eveniunt-tracker-ui', JSON.stringify({ theme: x[0], look: { shared: { theme: x[1] } } })); } catch (e) { /* none */ } }, [mode, theme]);
  if (standin) {
    // the stand-in solver: the rotation recorded for this recipe and Craftsmanship; a food or medicine loadout finds nothing; the long solve of the "solving" picture never ends
    await ctx.addInitScript((tbl) => { window.__standin = (req, onProgress) => {
      if (req.food || req.potion) return Promise.resolve({ error: 'NoSolution' });
      const key = req.recipeId + ':' + req.stats.craftsmanship;
      if (key === '34415:4200') return new Promise(() => { let n = 0; const t = setInterval(() => { n += 41000; onProgress(n); }, 100); void t; });
      const a = tbl[key];
      return new Promise((ok) => setTimeout(() => ok(a ? { actions: a } : { error: 'NoSolution' }), 60));
    }; }, TABLE);
    const patch = async (r) => {
      const resp = await r.fetch(); const body = (await resp.text()).replace('function solveAsync(req, onProgress, onPartial) {', 'function solveAsync(req, onProgress, onPartial) { if (window.__standin) return window.__standin(req, onProgress, onPartial);');
      await r.fulfill({ response: resp, body });
    };
    await ctx.route('**/atelier/', patch); await ctx.route('**/atelier/index.html', patch);
  }
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|404/.test(m.text())) errs.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.__atelier && !document.getElementById('boot'), null, { timeout: 60000 });
  const ok = page.locator('[data-handover-ok]'); if (await ok.count()) await ok.first().click();
  const want = (n) => only.includes(n) && !(PHONE_ONLY.includes(n) && !phone);

  // ---- helpers: real clicks and keys only
  const tab = async (p) => { if (phone) await page.click('.tabs button[data-pane=' + p + ']'); };
  const typeInto = async (sel, text) => { await page.click(sel); await page.keyboard.press('Control+A'); if (text === '') await page.keyboard.press('Backspace'); else await page.keyboard.type(text, { delay: 5 }); };
  const setStats = async (job, st) => { await tab('crafter'); await page.click('[data-act=job][data-v="' + job + '"]'); for (const [k, v] of Object.entries(st)) await typeInto('[data-stat=' + k + ']', String(v)); };
  const pickRecipe = async (q, id) => {
    await tab('recipe');
    if (await page.isChecked('#activejob')) await page.uncheck('#activejob');
    await typeInto('#q', q); await page.waitForSelector('[data-act=recipe][data-v="' + id + '"]'); await page.click('[data-act=recipe][data-v="' + id + '"]');
  };
  const solved = () => page.waitForFunction(() => window.__atelier.S.result && !window.__atelier.S.solving, null, { timeout: 400000 });
  const settle = () => page.waitForFunction(() => { const r = window.__atelier.S.result; return r.v.reliable || (r.guideEst && (!r.escalation || r.escalation.done || r.escalation.found)); }, null, { timeout: 400000 });
  const settleFood = () => page.waitForFunction(() => { const e = window.__atelier.S.result.escalation; return !e || e.done || e.found; }, null, { timeout: 400000 });
  const solve = async () => { await page.click('.ol-seal[data-act=solve]'); };
  const noSaved = () => page.evaluate(() => { window.__atelier.S.savedCfg.loadFromSaved = false; });
  // the scroll a player makes to the result (the mock-ups' focus); on a phone the app lands itself (P3e) and nothing is scrolled here except where noted
  const scrollTo = async (sel, top) => { await page.evaluate(([s, t]) => { const e = document.querySelector(s); if (e) window.scrollTo(0, Math.max(0, Math.round(e.getBoundingClientRect().top + scrollY - t))); }, [sel, top]); };
  const shot = async (name, focus) => {
    if (!want(name)) return;
    if (name !== 'picked') await page.waitForFunction(() => document.getElementById('toast').classList.contains('hidden'), null, { timeout: 6000 }).catch(() => {}); // a toast from a click just made is not part of the screen (the mock-up's picked page does show one; the picked Crafter part waits for it to clear, as C202 does, so that nothing sits under it: N12)
    await page.waitForTimeout(250);
    if (tamper) await tamper(name, w, page); // test-only (check C243): a broken copy of the page
    const marked = await page.evaluate(MARK[name], { cosmic: COSMIC }).catch(() => false);
    if (!marked) { res.missing.push(name + '-' + w); log('MARKER MISSING: ' + name + ' at ' + w + ' ' + JSON.stringify(await page.evaluate(() => { const S = window.__atelier.S; return { mode: S.mode, pane: S.pane, rid: S.recipeId, res: !!S.result, stale: S.result && S.result.stale, solving: !!S.solving, cp: (document.querySelector('[data-stat=cp]') || {}).value, note: [...document.querySelectorAll('.am-fnote')].map((e) => e.textContent).join(''), hq: !!document.querySelector('#hq-box') }; }).catch(() => ({})))); return; }
    if (focus) await focus(); else await top(); // a screen without a focus is shot from the top of the page, as the mock-ups are
    await page.waitForTimeout(150);
    if (phone || w <= 360) { const sw = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth); if (sw && w <= 360) { res.sideways.push(name + '-' + w); log('SIDEWAYS SCROLL at ' + w + ': ' + name); } }
    const file = name + '-' + w + '-' + theme + '-' + mode + '.png';
    await page.screenshot({ path: path.join(out, file) });
    res.files.push(file);
  };
  const toResult = (sel) => async () => { if (!phone) await scrollTo(sel || '.ol-chap:nth-of-type(1)', 16); };
  const chapIII = async () => { if (!phone) await page.evaluate(() => { const c = [...document.querySelectorAll('.ol-chap')].find((x) => /The work|Macro|III/.test(x.textContent.slice(0, 12))); if (c) window.scrollTo(0, Math.max(0, Math.round(c.getBoundingClientRect().top + scrollY - 16))); }); };
  const top = () => page.evaluate(() => window.scrollTo(0, 0));

  // ---- the states, in an order a player could follow
  try {
  await shot('start');
  await page.click('[data-act=settings]'); await page.waitForSelector('#dlg[open]'); await shot('sheets'); await page.keyboard.press('Escape');
  await tab('crafter'); await page.click('[data-act=paste-cfg]'); await page.waitForSelector('#dlg[open]'); await shot('paste'); await page.keyboard.press('Escape');
  await tab('recipe');
  await page.click('[data-act=mode][data-v=missions]'); await shot('missions');
  await page.click('[data-act=mode][data-v=custom]'); await shot('custom');
  await page.click('[data-act=mode][data-v=recipes]');

  // picked: a search across jobs finds the Culinarian recipe while the Carpenter is active (A2); food chosen; a stat typed out of range is marked, not clamped (A6)
  await pickRecipe('Rarefied Tacos', TACOS);
  await tab('crafter');
  await page.focus('[data-combo=food]'); await page.fill('[data-combo=food]', ''); await page.dispatchEvent('[data-combo=food]', 'input');
  await page.waitForSelector('#list-food button[data-act=pick-food]'); await page.click('#list-food button[data-act=pick-food] >> nth=0');
  await typeInto('[data-stat=cp]', '650620'); await page.keyboard.press('Tab');
  await tab('recipe'); await top();
  await shot('picked');
  await tab('crafter'); await shot('picked-crafter', async () => { await scrollTo('[data-stat=cp]', 56); await page.evaluate(() => { const c = [...document.querySelectorAll('#pane-crafter .am-checks .ol-chk')].pop(), bar = document.querySelector('#solvebar'); if (c && bar) { const over = c.getBoundingClientRect().bottom - (bar.getBoundingClientRect().top - 8); if (over > 0) window.scrollBy(0, over); } }); }); // the last checkbox is wholly above the Solve bar
  await typeInto('[data-stat=cp]', '620'); await page.click('[data-act=clear-food]');

  // solved: the Culinarian's Tacos at 4,900 / 4,800 / 620 with no food
  await noSaved(); await solve(); await solved();
  await shot('solved', chapIII);
  if (phone) { await page.click('#pane-rotation .am-mrow [data-act=more]'); await shot('solved-open', async () => { await scrollTo('#pane-rotation .am-mrow.am-open', 56); }); await page.click('#pane-rotation .am-mrow.am-open [data-act=more]'); }
  // saved: Save this macro, then the drawer with its first row opened
  await page.click('[data-act=save]');
  await page.click('.am-saved > summary'); await page.waitForSelector('.am-saved[open] .am-lane');
  await page.click('.am-saved .am-lane [data-act=more]');
  await shot('saved', async () => { await scrollTo('.am-saved', phone ? 56 : 16); });
  await page.click('.am-saved > summary');
  // out of date (A5): CP typed 560 after the solve
  await tab('crafter'); await typeInto('[data-stat=cp]', '560'); await page.keyboard.press('Tab'); await tab('rotation');
  await shot('stale', chapIII);
  await tab('crafter'); await typeInto('[data-stat=cp]', '620');

  // short of the target (Q1 A): Nachos; the food check is one press away
  await pickRecipe('Nachos', NACHOS); await tab('crafter'); await noSaved(); await solve(); await solved();
  await shot('short', chapIII);

  // the expert Goldsmith bench: the guide verdict (3,300 / 3,400 / 540), then the guide, then the macro verdict (3,600 / 3,500 / 580)
  await setStats(0, { level: '100', craftsmanship: '3300', control: '3400', cp: '540' });
  await pickRecipe(BENCH_NAME, BENCH); await tab('crafter'); await noSaved(); await solve(); await solved();
  if (standin) await page.waitForFunction(() => window.__atelier.S.result.guideEst, null, { timeout: 60000 }); else await settle();
  if (!standin) await settleFood().catch(() => {});
  await shot('expert-guide', chapIII);
  await page.click('[data-act=guide] >> nth=0');
  await page.waitForFunction(() => window.__atelier.S.guide && !window.__atelier.S.guide.thinking && window.__atelier.S.guide.rec, null, { timeout: 60000 });
  await shot('guide', async () => { await scrollTo('#guide', phone ? 56 : 16); });
  await page.click('[data-act=g-close]');
  await page.waitForFunction(() => !window.__atelier.S.guide, null, { timeout: 5000 }).catch(() => {});
  await setStats(0, { craftsmanship: '3600', control: '3500', cp: '580' });
  await noSaved(); await solve(); await solved();
  if (standin) await page.waitForFunction(() => window.__atelier.S.result.guideEst, null, { timeout: 60000 }); else await settle();
  if (!standin) await settleFood().catch(() => {});
  await shot('expert-macro', chapIII);

  // solving: the same bench at 4,200 / 4,000 / 600, a few seconds into the long solve
  await setStats(0, { craftsmanship: '4200', control: '4000', cp: '600' });
  await noSaved(); await solve();
  await page.waitForFunction(() => { const m = document.getElementById('solve-meta'); return window.__atelier.S.solving && m && /nodes/.test(m.innerText) && parseFloat(m.innerText.split('\n').pop()) >= 1.5; }, null, { timeout: 60000 }).catch(() => {});
  await shot('solving', top);
  await page.click('[data-act=cancel]');

  // Cosmic: the mission recipe with the cosmic tool ticked
  await tab('recipe'); await page.click('[data-act=mode][data-v=missions]'); if (await page.isChecked('#activejob')) await page.uncheck('#activejob');
  await typeInto('#q', F.sc.cosmic.recipe.name); await page.waitForSelector('#results [data-act=recipe][data-v="' + COSMIC + '"]');
  await page.click('[data-act=recipe][data-v="' + COSMIC + '"]'); // a mission's head line is in the flow now and no longer covers the row
  await tab('crafter');
  const tool = page.locator('#cosmictool'); if (await tool.count() && !(await tool.isChecked())) await tool.check();
  await noSaved(); await solve(); await solved();
  await shot('cosmic', chapIII);
  } catch (e) { if (process.env.DEBUG) { log(JSON.stringify(await page.evaluate(() => { const S = window.__atelier.S, b = document.querySelector('#solvebar'), c = document.querySelector('#cf-solve'); return { pane: S.pane, guide: !!S.guide, solving: !!S.solving, rid: S.recipeId, mode: S.mode, q: S.search, nres: document.querySelectorAll('#results [data-act=recipe]').length, bar: b && b.getBoundingClientRect().height, barDisp: b && getComputedStyle(b).display, csv: c && c.parentNode.id, solveBtn: [...document.querySelectorAll('[data-act=solve]')].map((x) => x.className + ' ' + x.offsetParent), cls: document.body.className, tabs: [...document.querySelectorAll('.tabs')].map((x) => getComputedStyle(x).display) }; }).catch((x) => String(x)))); await page.screenshot({ path: path.join(out, 'debug-' + w + '.png') }); }
    res.errors.push(w + ': the script stopped: ' + String(e.message).split('\n').slice(0, process.env.DEBUG ? 12 : 1).join(' ') + ' (' + String(e.stack).split('\n').filter((l) => /shoot-built/.test(l)).slice(0, 2).map((l) => l.replace(/.*shoot-built.mjs:/, 'line ')).join(', ') + ')'); }

  for (const e of errs) res.errors.push(w + ': ' + e);
  await ctx.close();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = await shootBuilt();
  console.log(r.files.length + ' pictures in ' + (process.env.OUT || 'docs/atelier-move/built') + ' in ' + r.seconds + ' s' + (r.standin ? ' (stand-in solver)' : ' (real solver)'));
  if (r.errors.length) console.error('PAGE ERRORS: ' + r.errors.join(' | '));
  if (r.missing.length) console.error('MARKER MISSING: ' + r.missing.join(', '));
  if (r.sideways.length) console.error('SIDEWAYS: ' + r.sideways.join(', '));
  process.exit(r.errors.length || r.missing.length || r.sideways.length ? 1 : 0);
}
