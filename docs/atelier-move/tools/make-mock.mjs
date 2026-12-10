// Writes the Atelier mock-up pages (work item T1 of docs/atelier-move-spec.md) into docs/atelier-move/mock/: node docs/atelier-move/tools/make-mock.mjs
// Static pages, no behaviour, look B (Atelier-led). They load the built site's fonts.css, shared.css, one-look.css and look.js (so every theme of the app applies),
// the approved Bourse look-B layout (docs/bourse/mock/bourse-mock.css) and docs/atelier-move/mock/atelier-mock.css (module layout only).
// Every name, number, rotation, macro text and simulated rate is read from docs/atelier-move/data/figures.json, which tools/capture.mjs wrote from the BUILT Atelier
// run locally with its default stats (recipe names from crafting/atelier/data/atelier-data.json through the app). Nothing about a craft is typed by hand here.
// What a page invents is only what the player would type (a food chosen, a stat typed out of range, a CP of 560 typed after a solve); each is said on the page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(ROOT, 'docs', 'atelier-move', 'mock');
const SITE = '../../../tracker/command-center/site/';
const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'atelier-move', 'data', 'figures.json'), 'utf8'));
const SC = F.sc;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = (x) => Number(x).toLocaleString('en-US');
const fig = (x) => '<span class="ol-fig">' + esc(x) + '</span>';
const figs = (t) => esc(t).replace(/(\d[\d,.:]*)/g, (m) => fig(m)); // digits of a sentence in the data face (T2); the sentence stays in the body face
const clean = (s) => String(s).replace(/[-]/g, '').replace(/\s+/g, ' ').trim();

const JOBS = ['Carpenter', 'Blacksmith', 'Armorer', 'Goldsmith', 'Leatherworker', 'Weaver', 'Alchemist', 'Culinarian'];
const ABBR = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL'];
const KINDHUE = { P: 'am-kp', Q: 'am-kq', D: 'am-kd' }; // the Atelier's four kind hues (progress, quality, durability, CP): the theme's own tokens
const THREADHUE = { 'Inner Quiet': 'am-kq', Innovation: 'am-kq', 'Great Strides': 'am-kq', Veneration: 'am-kp', 'Muscle Memory': 'am-kp', 'Waste Not': 'am-kc', 'Steady Hand': 'am-kc', Manipulation: 'am-kd', 'Trained Perf.': 'am-kd' };
const asm = (sc) => { const m = /(\d+) steps, (\d+) seconds/.exec(sc.assume); return { steps: +m[1], secs: +m[2] }; };
const lastStep = (sc) => sc.steps.filter((s) => !s.error).pop();
const rn = (sc) => clean(sc.recipe.name);
const macroPct = (sc) => (sc.mc ? Math.round(sc.mc.hits / sc.mc.n * 100) : 0);
const guidePct = (sc) => (sc.guideEst && sc.guideEst.pTarget != null ? Math.round(sc.guideEst.pTarget * 100) : null);
const lineCount = (t) => t.split('\n').length;

// ------------------------------------------------------------------------------------------------- pieces
const ICONS = {
  menu: '<path d="M9 6 3 12l6 6"/><rect x="12" y="5" width="4" height="4"/><rect x="17" y="5" width="4" height="4"/><rect x="12" y="11" width="4" height="4"/><rect x="17" y="11" width="4" height="4"/>',
  sliders: '<path d="M4 8h10M18 8h2M4 16h2M10 16h10"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/>',
  recipe: '<path d="M5 5h14v14H5z"/><path d="M9 9h6M9 13h6"/>',
  crafter: '<path d="M5 7h14M5 12h14M5 17h14"/><path d="M9 5v4M15 10v4M8 15v4"/>',
  macro: '<path d="M7 4h10v16H7z"/><path d="M10 8h4M10 12h4M10 16h2"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="11" height="11"/><path d="M5 15V5h10"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
};
const icon = (k, cls = 'am-ic') => '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>';
const sb = (cls, b, i, w) => '<span class="ol-sb ' + cls + '"><b' + (w ? ' class="ol-w"' : '') + '>' + b + '</b>' + (i ? '<i>' + i + '</i>' : '') + '</span>';
const chap = (num, h, sub, sum, id) => '<div class="ol-chap"' + (id ? ' id="' + id + '"' : '') + '><span class="ol-num">' + num + '</span><div><h2>' + h + '</h2><p class="ol-sub">' + sub + '</p></div><div class="ol-sum">' + sum + '</div></div>';
const huge = (x, label) => '<div class="bm-huge"><b>' + x + '</b><small>' + label + '</small></div>';
const slab = (kick, h1, sub, x, label, blocks) => '<div class="ol-slab"><div class="ol-sl-id"><span class="ol-kick">' + kick + '</span><h1>' + esc(h1) + '</h1><span class="ol-sl-sub">' + sub + '</span></div>' + huge(x, label) + '<div class="ol-sl-ans ol-blocks">' + blocks + '</div></div>';
const MOCK_LBL = 'Mock-up · example figures';

function header() {
  const nav = [['Home'], ['Tracker'], ['Atelier', 1], ['Submersibles'], ['Lists'], ['Bourse'], ['Settings']].map(([x, on]) => '<a href="#"' + (on ? ' aria-current="page"' : '') + '>' + x + '</a>').join('');
  return '<header class="ol-hdr" data-ol-hdr><div class="ol-hdr-in"><a class="ol-menu" href="#"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.menu + '</svg><span>Main menu</span></a>' +
    '<a class="ol-mark" href="start.html" aria-label="Eveniunt Atelier"><span class="ol-mk-top">Eveniunt</span><span class="ol-mk-word">Atelier</span><span class="ol-mk-gauge" aria-hidden="true"><i></i><i></i><i></i></span></a>' +
    '<div class="ol-tools"><div class="am-tools"><label class="ol-fld"><span class="ol-lbl">Language</span><span class="ol-sel"><select aria-label="Language"><option>English</option></select></span></label>' +
    '<button class="ol-btn-2" type="button">' + icon('sliders') + ' Atelier settings</button><span class="ol-lbl am-mock">' + MOCK_LBL + '</span></div></div><nav class="ol-nav" aria-label="Command Center">' + nav + '</nav></div></header>';
}
const src = F.start.srcs;
const FOOT = '<p class="bm-foot"><b>Mock-up.</b> Figures are examples. This app reads nothing from the game. Recipe names, recipe numbers, the rotation, the macro text and the simulated rates were produced by the built Atelier run on this computer with its default stats (game data ' +
  esc(src.datamining) + '; solver ' + esc(src.raphael) + '); the seconds a solve took and the simulated chances come from that one run. What a player would type (a food chosen, a stat typed out of range, a CP typed after a solve) is marked as typed.</p>';

function page(file, title, o) {
  const html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + ' · Atelier mock-up</title>\n' +
    '<link rel="stylesheet" href="' + SITE + 'fonts.css">\n<link rel="stylesheet" href="' + SITE + 'shared.css">\n<link rel="stylesheet" href="' + SITE + 'one-look.css">\n<link rel="stylesheet" href="../../bourse/mock/bourse-mock.css">\n<link rel="stylesheet" href="atelier-mock.css">\n' +
    '<script>try { var t = (JSON.parse(localStorage.getItem(\'eveniunt-tracker-ui\') || \'{}\') || {}).theme; if (t === \'light\' || t === \'dark\') document.documentElement.setAttribute(\'data-theme\', t); } catch (e) { /* none */ }</script>\n' +
    '</head>\n<body class="bm bm-book am ol-page' + (o.bar ? ' am-hasbar' : '') + '" data-view="' + o.view + '"' + (o.focus ? ' data-focus="' + o.focus + '"' : '') + (o.phoneOnly ? ' data-phone-only="1"' : '') + '>\n<script src="' + SITE + 'look.js"></script>\n' + header() + '\n<main class="bm-main am-main">' + o.body + '</main>\n' + FOOT +
    rail(o.view) + (o.bar ? '<div class="bm-act am-solvebar">' + o.bar + '</div>' : '') + (o.status ? '<div class="bm-status" role="status">' + o.status + '</div>' : '') + (o.sheet || '') + '\n</body>\n</html>\n';
  fs.writeFileSync(path.join(OUT, file), html);
}
function rail(view) {
  const L = [['recipe', 'Recipe', 'recipe'], ['crafter', 'Crafter', 'crafter'], ['macro', 'Macro', 'macro']];
  return '<nav class="bm-rail am-rail" aria-label="Atelier parts">' + L.map(([k, t, ic]) => '<a href="#"' + (k === view ? ' aria-current="page"' : '') + '>' + icon(ic, 'bm-ic') + '<span>' + t + '</span></a>').join('') + '</nav>';
}

// ------------------------------------------------------------------------------------------------- the answer band
const MORE = (hasMore) => hasMore;
function hugeOf(sc) { // the readout of the real app: "T3 Tier 3 collectable", "100% HQ", "T3 Cosmic tier 3 of 3", "Synthesis failed"
  const t = sc.hqText.replace(/\s+/g, ' ').trim(), m = /^(\S+)\s+(.*)$/.exec(t);
  return m ? [esc(m[1]), esc(m[2])] : [esc(t), ''];
}
function bandNo() {
  return slab('Atelier', 'Pick a recipe', 'Pick a recipe, set your stats, then solve.', n(F.start.count), 'recipes listed', sb('ol-r-locked ol-hatch', 'No recipe', 'Pick one', 1));
}
function bandPicked(r, st, extra) { // not solved, or solving
  const blocks = (extra && extra.solving ? sb('ol-r-out', 'Solving', extra.solving, 1) : sb('ol-r-locked ol-hatch', 'Not solved', 'Press Solve', 1)) + sb('ol-r-slab ol-outline', n(r.durability), 'Durability') + sb('ol-r-slab ol-outline', n(st.cp), 'CP');
  return slab(JOBS[r.job] + ' · Lv ' + r.level, clean(r.name), figs('Progress ' + n(r.progress) + ', quality ' + n(r.quality) + ', durability ' + r.durability + '.'), n(r.quality), 'quality to reach', blocks);
}
function bandSolved(sc, o = {}) {
  const rs = sc.rs, L = lastStep(sc), a = asm(sc), r = sc.recipe;
  const pdone = L.progress >= rs.maxProgress, qpct = Math.min(100, Math.floor(sc.quality / rs.targetQuality * 100)), qdone = sc.quality >= rs.targetQuality;
  const [h, lab] = hugeOf(sc);
  const stale = !!o.stale;
  const first = stale ? sb('ol-r-idle', 'Old', 'Out of date', 1) : '';
  const pb = pdone ? sb(stale ? 'ol-r-idle ol-outline' : 'ol-r-back', 'Done', 'Progress', 1) : sb('ol-r-bad', 'Fail', 'Progress', 1);
  const qb = sb(stale ? 'ol-r-idle ol-outline' : qdone ? 'ol-r-back' : 'ol-r-idle', qpct + '%', 'Quality');
  const blocks = first + pb + qb + sb('ol-r-slab ol-outline', n(L.durability), 'Durability') + sb('ol-r-slab ol-outline', n(L.cp), 'CP left');
  const sub = stale ? 'The figures are for the earlier settings. Solved in ' + fig(sc.duration.toFixed(1)) + ' s.' : 'Solved in ' + fig(sc.duration.toFixed(1)) + ' s with these stats. ' + fig(a.steps) + ' steps, ' + fig(a.secs) + ' seconds in the game.';
  return slab(JOBS[r.job] + ' · Lv ' + r.level + (o.kickAdd || ''), clean(r.name), sub, h, lab, blocks);
}

// ------------------------------------------------------------------------------------------------- chapter I
function listHtml(rows, activeName) {
  const out = []; let k = 0;
  const cnt = []; // rows after each head, to take the count off the head text ("Lv 1–58" is "Lv 1–5" and 8)
  let hi = -1;
  rows.forEach((r) => { if (r.h) { hi = cnt.length; cnt.push(0); } else if (hi >= 0) cnt[hi]++; });
  let h = -1;
  for (const r of rows) {
    if (r.h) {
      h++; let t = r.h, c = cnt[h];
      if (r.right !== undefined) { out.push('<div class="ol-subgroup"><span>' + esc(t) + '</span><span class="am-sumtxt">' + esc(r.right) + '</span></div>'); continue; }
      if (t.endsWith(String(c))) t = t.slice(0, -String(c).length);
      out.push('<div class="ol-subgroup"><span>' + esc(t.trim()) + '</span><span class="ol-fig">' + c + '</span></div>');
    } else {
      const on = activeName && clean(r.name) === activeName;
      out.push('<a class="ol-ix' + (on ? ' ol-on' : '') + '" href="#"' + (on ? ' aria-current="true"' : '') + '><span class="ol-tag">' + esc(r.job) + '</span><span class="ol-name">' + esc(clean(r.name)) + '</span>' + (r.xp ? '<span class="am-xp">Expert</span>' : '') + (r.rank ? '<span class="am-rank">' + esc(r.rank) + '</span>' : '') + '<span class="ol-lead"></span><span class="ol-val ol-lv">' + esc(r.lv) + '</span></a>');
    }
    k++;
  }
  return '<div class="am-list" role="list">' + out.join('') + '</div>';
}
const seg = (items, on, label) => '<div class="ol-seg" role="group" aria-label="' + label + '">' + items.map((t) => '<button type="button" aria-pressed="' + (t === on) + '">' + t + '</button>').join('') + '</div>';
const MODES = ['Recipe', 'Stellar missions', 'Custom'];
const searchFld = (q) => '<div class="ol-fld"><label class="ol-lbl" for="am-q">Search recipes</label><input id="am-q" type="text" placeholder="Name of a recipe" autocomplete="off" value="' + esc(q || '') + '"></div>';
const tick = (txt, on) => '<label class="ol-chk"><input type="checkbox"' + (on ? ' checked' : '') + '> ' + txt + '</label>';
const eline = (t) => '<div class="bm-eline"><span>' + t + '</span></div>';

// the recipe's ledger: numbers, requirement, conditions, HQ materials (one stepper each, F5) and "Copy item name"
function specHtml(sc, o = {}) {
  const r = sc.recipe, expert = r.expert;
  const L = (k, v, w) => '<div class="am-line"><span class="am-k">' + k + '</span><span class="am-lead"></span><span class="am-v">' + v + '</span>' + (w ? '<span class="am-w">' + w + '</span>' : '') + '</div>';
  let rows = L('Progress', n(r.progress)) + L('Quality', n(r.quality)) + L('Durability', r.durability);
  if (r.reqCraftsmanship || r.reqControl) rows += L('Needs', n(r.reqCraftsmanship) + ' / ' + n(r.reqControl), 'Craftsmanship / Control');
  const cm = /Conditions: ([^|]+)/.exec(sc.specText || '');
  if (expert && cm) rows += '<div class="am-line am-cond"><span class="am-k">Conditions</span><span class="am-w">' + esc(cm[1].trim()) + '</span></div>';
  const ing = r.ingredients.filter((i) => i.hqable);
  const hq = o.hq || [];
  ing.forEach((i, k) => { rows += '<div class="am-line am-st"><span class="am-k">' + esc(clean(i.name)) + '</span><span class="am-lead"></span><span class="ol-step"><button type="button" aria-label="Fewer HQ ' + esc(clean(i.name)) + '">−</button><span class="ol-fig">' + (hq[k] || 0) + ' / ' + i.amount + '</span><button type="button" aria-label="More HQ ' + esc(clean(i.name)) + '">+</button></span></div>'; });
  const tags = (expert ? ' · Expert recipe' : '') + (o.cosmic ? ' · ' + o.cosmic : '');
  let h = '<div class="am-stack"><div class="am-ledger"><div class="am-spec-h"><span class="am-lbl">' + esc(JOBS[r.job]) + ' · ' + figs('rlvl ' + r.rlvl + ' · Lv ' + r.level) + esc(tags) + '</span><h3 class="am-h3">' + esc(clean(r.name)) + '</h3></div>' + rows + '<div class="am-spec-f"><button class="ol-btn-2" type="button">' + icon('copy') + ' Copy item name</button></div></div>';
  if (ing.length && !(hq.length && hq.some((x) => x > 0)) && o.hqCall !== false)
    h += '<div class="am-note ol-r-idle" id="am-hqcall"><div class="am-nh"><span class="am-nk">Got HQ materials?</span></div><p>Set them before you solve: they add starting quality, and the solver plans around it.</p><div class="am-nb"><button class="ol-btn-p" type="button">Use all HQ</button></div></div>';
  return h + '</div>';
}
function ch1(o) {
  const sum = o.sum;
  const body = '<div class="am-body">' + (o.mode === 'Custom' ? '' : searchFld(o.query)) + '<div class="am-ctl">' + seg(MODES, o.mode, 'Mode') + (o.mode === 'Custom' ? '' : tick('Active job only', o.activeOnly)) + (o.mode === 'Stellar missions' ? '<label class="ol-fld"><span class="ol-lbl">Planet</span><span class="ol-sel"><select aria-label="Planet"><option>All</option></select></span></label>' : '') + '</div>' +
    '<div class="am-cols">' + o.main + (o.aside ? o.aside : '') + '</div></div>';
  return '<section class="ol-chap-wrap am-ch am-ch1' + (o.view ? ' am-view' : '') + '" id="am-ch1">' + chap('I', 'Recipe', 'What you will make', sum) + body + '</section>';
}
const sumTxt = (x) => '<span class="am-sumtxt">' + x + '</span>';

// ------------------------------------------------------------------------------------------------- chapter II
const field = (label, value, o = {}) => '<div class="ol-fld"><label class="ol-lbl" for="' + o.id + '">' + label + '</label><input id="' + o.id + '" class="' + (o.num === false ? '' : 'ol-fig ') + '" type="text"' + (o.num === false ? '' : ' inputmode="numeric"') + ' autocomplete="off"' + (o.invalid ? ' aria-invalid="true" aria-describedby="' + o.id + '-n"' : '') + (o.ph ? ' placeholder="' + o.ph + '"' : '') + ' value="' + esc(value) + '">' + (o.invalid ? '<span class="am-fnote" id="' + o.id + '-n" role="alert">' + esc(o.invalid) + '</span>' : '') + '</div>';
function effRows(effStr) {
  const out = []; const re = /(Craftsmanship|Control|CP)\s*\|\s*([\d,]+)\s*\|\s*([^|]+?)(?=\s*\||$)/g; let m;
  while ((m = re.exec(effStr.replace(/\n+/g, ' | ')))) out.push([m[1], n(m[2].replace(/,/g, '')), m[3].trim()]);
  return out;
}
function ch2(o) {
  const st = o.stats, inv = o.invalid || {};
  const jobs = '<div class="ol-seg ol-jobs" role="group" aria-label="Job">' + ABBR.map((a, i) => '<button type="button" aria-pressed="' + (i === o.job) + '">' + a + '</button>').join('') + '</div>';
  const stats = '<div class="am-stats">' + field('Craftsmanship', inv.craftsmanship || st.craftsmanship, { id: 'am-cr', invalid: inv.craftsmanshipNote }) + field('Control', inv.control || st.control, { id: 'am-co', invalid: inv.controlNote }) +
    field('CP', inv.cp || st.cp, { id: 'am-cp', invalid: inv.cpNote }) + field('Job level', st.level, { id: 'am-lv' }) + '</div>';
  const checks = '<div class="am-checks">' + tick('Manipulation', st.manipulation) + tick('Heart and Soul', st.heartAndSoul) + tick('Quick Innovation', st.quickInnovation) + tick('Cosmic tool (Good ×1.75)', !!o.cosmicTool) + '</div>';
  const food = '<div class="am-stats">' + field('Food', o.food || '', { id: 'am-fd', num: false, ph: 'None' }) + field('Medicine', '', { id: 'am-pt', num: false, ph: 'None' }) + '</div>';
  const quiet = '<div class="am-row"><button class="ol-btn-q" type="button">Copy config</button><button class="ol-btn-q" type="button">Paste config</button><button class="ol-btn-q" type="button">Copy to all jobs</button></div>';
  const eff = effRows(o.eff || '');
  const effHtml = '<div class="am-stack"><h3 class="am-h4">Your stats with food and medicine</h3><div class="am-ledger">' + eff.map(([k, v, p]) => '<div class="am-line"><span class="am-k">' + k + '</span><span class="am-lead"></span><span class="am-v">' + v + '</span><span class="am-w">' + (p === '·' ? 'no boost' : figs(p)) + '</span></div>').join('') + '</div></div>';
  const tgt = '<div class="ol-fld"><label class="ol-lbl" for="am-tg">Target quality</label><span class="ol-sel"><select id="am-tg"><option>' + esc(o.target) + '</option></select></span></div>';
  const solver = '<div class="am-checks">' + tick('Ensure 100% reliability', false) + tick('Backload progress', false) + tick('Solution must reach target quality', false) + '</div>';
  const ssh = o.ssh ? field('Stellar Steady Hand', 0, { id: 'am-ssh' }) : '';
  const hqn = o.hqNote ? '<div class="am-note ol-r-idle"><div class="am-nh"><span class="am-nk">HQ materials</span></div><p>Using HQ materials? This recipe takes them. Set them first; the solve depends on it.</p><div class="am-nb"><button class="ol-btn-q" type="button">Set them</button></div></div>' : '';
  let sealPart;
  if (o.solve === 'cancel') sealPart = '<div class="am-solve am-seal-in"><button class="ol-btn-2 am-cancel" type="button">Cancel</button><div class="am-prog"><span class="am-dim">' + figs(o.nodes + ' nodes visited') + '</span><span class="ol-fig">' + esc(o.secs) + ' s</span></div></div>';
  else if (o.solve === 'off-none') sealPart = '<div class="am-solve am-seal-in"><button class="ol-seal am-seal-off" type="button" disabled aria-disabled="true">Solve</button><span class="am-dim">Pick a recipe first.</span></div>';
  else if (o.solve === 'off') sealPart = '<div class="am-note ol-r-bad"><div class="am-nh"><span class="am-nk">Cannot solve yet</span></div><p>Fix the marked field first.</p></div><div class="am-solve am-seal-in"><button class="ol-seal am-seal-off" type="button" disabled aria-disabled="true">Solve</button></div>';
  else sealPart = '<div class="am-solve am-seal-in"><button class="ol-seal" type="button">Solve <span class="ol-key">Ctrl Enter</span></button>' + (o.expert ? '<button class="ol-btn-q" type="button">Skip to the step-by-step guide</button>' : '') + '</div>';
  const left = '<div class="am-stack"><p class="am-chars">Set up your characters in the Tracker to keep crafter stats for each of them.</p>' + jobs + stats + checks + food + quiet + '</div>';
  const right = '<div class="am-stack">' + effHtml + tgt + ssh + solver + (o.warn || '') + hqn + sealPart + '</div>';
  return '<section class="ol-chap-wrap am-ch am-ch2' + (o.view ? ' am-view' : '') + '" id="am-ch2">' + chap('II', 'Crafter stats', 'Who is making it', sumTxt(esc(ABBR[o.job]) + ' · ' + figs('Lv ' + st.level))) + '<div class="am-body"><div class="am-cols">' + left + right + '</div></div></section>';
}
const solveBar = (mode) => mode === 'cancel' ? '<button class="ol-btn-2 am-barbtn" type="button">Cancel</button>' : mode === 'off' ? '<button class="ol-seal am-seal-off" type="button" disabled aria-disabled="true">Solve</button>' : '<button class="ol-seal" type="button">Solve <span class="ol-key">Ctrl Enter</span></button>';
const targetOf = (r, t) => t || ('100% quality · ' + n(r.quality));

// ------------------------------------------------------------------------------------------------- chapter III
function note(role, kick, title, text, buttons) {
  const long = text && text.replace(/<[^>]*>/g, '').length > 110; // S4: at most five lines before "show all"; on a phone three
  return '<div class="am-note ' + role + '"><div class="am-nh"><span class="am-nk">' + kick + '</span></div>' + (title ? '<p class="am-nt">' + title + '</p>' : '') + (text ? '<p class="am-nx">' + text + '</p>' : '') + ((buttons || long) ? '<div class="am-nb">' + (buttons || '') + (long ? '<button class="ol-btn-q am-showall" type="button">Show all</button>' : '') + '</div>' : '') + '</div>';
}
const btnP = (t) => '<button class="ol-btn-p" type="button">' + t + '</button>';
const btn2 = (t) => '<button class="ol-btn-2" type="button">' + t + '</button>';
const btnQ = (t) => '<button class="ol-btn-q" type="button">' + t + '</button>';
function gauge(cls, label, v, max, target, extra) {
  const pct = Math.min(100, max ? v / max * 100 : 0);
  return '<div class="am-g ' + cls + '"><span class="am-gl">' + label + '</span><div class="am-gt"><i style="width:' + pct.toFixed(1) + '%"></i>' + (target && target < max ? '<b style="left:' + (target / max * 100).toFixed(1) + '%"></b>' : '') + '</div><span class="am-gv">' + n(Math.min(v, max)) + ' / ' + n(max) + (v > max ? ' <small>(+' + n(v - max) + ')</small>' : '') + '</span></div>';
}
function gaugesHtml(sc) {
  const rs = sc.rs, L = lastStep(sc), a = asm(sc);
  return '<div class="am-gauges">' + gauge('am-kp', 'Progress', L.progress, rs.maxProgress) + gauge('am-kq', 'Quality', sc.quality, rs.maxQuality, rs.targetQuality) + gauge('am-kd', 'Durability', L.durability, rs.maxDurability) + gauge('am-kc', 'CP', L.cp, rs.maxCp) +
    '<p class="am-assume">Calculated assuming Normal condition on every step · ' + fig(a.steps) + ' steps, ' + fig(a.secs) + ' seconds · Elapsed time: ' + fig(sc.duration.toFixed(2)) + ' s</p></div>';
}
function loomHtml(sc) {
  const CW = 44, LW = 92, cols = sc.cols, N = cols.length, rs = sc.rs;
  let h = '<div class="am-loomw" tabindex="0" aria-label="The rotation, one column per step"><div class="am-loom" style="--cw:' + CW + 'px">';
  h += '<div class="am-lr am-ix"><span class="am-ll">Step</span>' + cols.map((c) => '<span class="am-lc">' + c.n + '</span>').join('') + '</div>';
  h += '<div class="am-lr"><span class="am-ll">Action</span>' + cols.map((c) => '<span class="am-lc"><span class="am-tile ' + (KINDHUE[c.kind] || 'am-kc') + (c.bad ? ' am-bad' : '') + '" title="' + esc(c.name) + '">' + (c.icon ? '<img src="icons/' + c.icon + '.png" alt="" draggable="false">' : '') + '</span></span>').join('') + '</div>';
  h += '<div class="am-lr am-nm"><span class="am-ll">Name</span>' + cols.map((c) => '<span class="am-lc"><span>' + esc(c.name) + '</span></span>').join('') + '</div>';
  sc.thLabels.forEach((lab, ti) => {
    h += '<div class="am-lr am-thr ' + (THREADHUE[lab] || 'am-kc') + '"><span class="am-ll">' + esc(lab) + '</span>' + cols.map((c) => {
      const t = c.threads[ti] || '', on = /o/.test(t.split(':')[0]), pre = t.split(':')[0];
      return '<span class="am-lc' + (on ? ' am-on' + (pre.startsWith('f') ? ' am-first' : '') + (/l/.test(pre) ? ' am-last' : '') : '') + '">' + (t.includes(':') ? '<b>' + esc(t.split(':')[1]) + '</b>' : '') + '</span>';
    }).join('') + '</div>';
  });
  // the graph, on the same columns
  const H = 150, pad = 10, ph = H - 2 * pad, W = N * CW;
  const iq = rs.initialQuality || 0;
  const prog = [0], qual = [iq], dur = [rs.maxDurability];
  sc.steps.forEach((s) => { const ok = s && !s.error && s.progress != null; prog.push(ok ? s.progress : prog[prog.length - 1]); qual.push(ok ? (s.quality || 0) + iq : qual[qual.length - 1]); dur.push(ok ? s.durability : dur[dur.length - 1]); });
  const x = (i) => i === 0 ? 2 : (i - 1) * CW + CW / 2, y = (v, max) => pad + ph - Math.min(1, max ? v / max : 0) * ph;
  const line = (arr, max) => arr.map((v, i) => x(i).toFixed(1) + ',' + y(v, max).toFixed(1)).join(' ');
  let g = '';
  [0, .25, .5, .75, 1].forEach((f) => { g += '<line class="gr" x1="0" x2="' + W + '" y1="' + (pad + ph - f * ph) + '" y2="' + (pad + ph - f * ph) + '"/>'; });
  if (rs.targetQuality && rs.targetQuality < rs.maxQuality) g += '<line class="gt" x1="0" x2="' + W + '" y1="' + y(rs.targetQuality, rs.maxQuality).toFixed(1) + '" y2="' + y(rs.targetQuality, rs.maxQuality).toFixed(1) + '"/>';
  g += '<polyline class="ld" points="' + line(dur, rs.maxDurability) + '"/><polygon class="aq" points="' + x(0) + ',' + (pad + ph) + ' ' + line(qual, rs.maxQuality) + ' ' + x(qual.length - 1) + ',' + (pad + ph) + '"/><polyline class="lp" points="' + line(prog, rs.maxProgress) + '"/><polyline class="lq" points="' + line(qual, rs.maxQuality) + '"/>';
  h += '<div class="am-lr"><span class="am-ll" style="align-self:stretch;display:grid;align-content:space-between;padding:' + (pad - 6) + 'px 10px ' + (pad - 6) + ' 10px">' + ['100%', '50%', '0'].map((t) => '<span>' + t + '</span>').join('') + '</span>' +
    '<svg class="am-graph" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Progress, quality and durability after each step">' + g + '</svg></div>';
  h += '<div class="am-legend" style="padding-left:' + (LW + 10) + 'px"><span class="am-kp"><i></i>Progress</span><span class="am-kq"><i></i>Quality</span><span class="am-kd"><i></i>Durability</span><span>Dashed line: target</span></div></div></div>';
  return h;
}
function cardsHtml(sc, o = {}) {
  const N = sc.cards.length;
  const desk = sc.cards.map((c, i) => {
    const m = /(\d+)\s*s/.exec(c.head[1] || '') || [0, 0];
    return '<article class="am-card' + (o.stale ? ' am-old' : '') + '"><div class="am-card-h"><b>Card ' + (i + 1) + ' of ' + N + '</b><span class="am-card-m">' + fig(lineCount(c.text)) + ' lines · ' + fig(m[1]) + ' s' + '</span></div>' +
      '<pre>' + esc(c.text) + '</pre><div class="am-card-f">' + (o.stale ? btn2(icon('copy') + ' Copy card ' + (i + 1)) : btnP(icon('copy') + ' Copy card ' + (i + 1))) + (o.stale ? '<span class="am-old-w">For the earlier settings</span>' : o.flag ? '<span class="am-old-w">Not recommended</span>' : '') + '</div></article>';
  }).join('');
  const rows = sc.cards.map((c, i) => {
    const m = /(\d+)\s*s/.exec(c.head[1] || '') || [0, 0], open = o.open === i;
    return '<div class="am-mrow' + (open ? ' am-open' : '') + '"><div class="am-mr-in"><span class="ol-sb ol-r-slab ol-sm"><b>' + (i + 1) + '</b></span><div class="am-mr-t"><b>Card ' + (i + 1) + ' of ' + N + '</b><span>' + fig(lineCount(c.text)) + ' lines · ' + fig(m[1]) + ' s' + (o.stale ? ' · for the earlier settings' : o.flag ? ' · not recommended' : '') + '</span></div>' +
      (o.stale ? btn2('Copy') : btnP('Copy')) + '<button class="ol-btn-2 bm-more am-opener' + (open ? ' am-is-open' : '') + '" type="button" aria-label="' + (open ? 'Hide' : 'Show') + ' the text of card ' + (i + 1) + '" aria-expanded="' + open + '">' + icon('chev') + '</button></div>' + (open ? '<pre>' + esc(c.text) + '</pre>' : '') + '</div>';
  }).join('');
  return '<div class="am-cards">' + desk + '</div><div class="am-mrows">' + rows + '</div>';
}
function macroOptions() {
  const m = F.defaults ? F.defaults.macro : {};
  const on = (b) => b ? 'on' : 'off';
  return '<div class="am-opt"><button class="ol-btn-2" type="button" aria-expanded="false">Macro options ' + icon('chev') + '</button><span class="am-optv">' + figs('Split ' + on(m.splitMacro) + ' · Delay ' + on(m.includeDelay) + (m.includeDelay ? ', ' + (m.extraDelay || 0) + ' s extra' : '') + ' · Notification ' + on(m.notificationEnabled) + ' · Intro ' + on(m.introEnabled)) + '</span></div>';
}
// saved macros and history: one ledger (C7). o.open: index of the row opened (saved first)
function savedLedger(o = {}) {
  const H = F.history, rows = [];
  H.saved.forEach((r) => rows.push({ kind: 'saved', r }));
  H.history.forEach((r) => rows.push({ kind: 'past', r }));
  const body = rows.map((x, i) => {
    const r = x.r, open = o.open === i, nm = clean(r.name) + (r.custom ? ' (custom)' : '');
    const role = 'ol-r-slab';
    const drawer = open ? '<div class="am-drawer"><dl class="am-dl"><div><dt>Recipe</dt><dd>' + esc(clean(r.name)) + ' (' + JOBS[r.job] + ')</dd></div><div><dt>Stats</dt><dd>' + figs('Craftsmanship ' + SC.normal.stats.craftsmanship + ' · Control ' + SC.normal.stats.control + ' · CP ' + SC.normal.stats.cp) + '</dd></div><div><dt>Food and medicine</dt><dd>None</dd></div><div><dt>Load puts back</dt><dd>The rotation only (change this in Atelier settings)</dd></div></dl>' +
      '<div class="am-cf"><span>Remove this ' + (x.kind === 'saved' ? 'saved macro' : 'history entry') + '? It cannot be undone.</span><button class="ol-btn-2 am-rm" type="button">Remove</button><button class="ol-btn-q" type="button">Keep it</button></div></div>' : '';
    return '<div class="bm-lane am-lane ' + role + (open ? ' bm-solid am-opened' : '') + '">' + sb(role + (x.kind === 'saved' ? '' : ' ol-outline'), x.kind === 'saved' ? 'Saved' : 'Past', '', 1) +
      '<div class="bm-who"><span class="bm-nm">' + esc(nm) + '</span><span class="bm-facts">' + figs(ABBR[r.job] + ' · ' + r.n + ' steps') + '</span></div><div class="bm-mid"></div><span class="bm-ans"><span class="ol-fig">' + (r.duration ? r.duration.toFixed(1) : '0') + ' s</span></span>' +
      '<div class="bm-acts">' + btnP('Load') + '<button class="ol-btn-2 bm-more am-more' + (open ? ' am-is-open' : '') + '" type="button" aria-label="More for ' + esc(nm) + '" aria-expanded="' + open + '">' + icon('dots') + '</button></div>' + drawer + '</div>';
  }).join('');
  return '<div class="am-stack" id="am-saved"><h3 class="am-h3">Saved macros and solve history</h3><p class="am-hint">' + figs(H.saved.length + ' saved · ' + H.history.length + ' in history on this device (up to ' + H.max + ').') + '</p><div class="bm-lanes">' + body + '</div></div>';
}
function emptyIII() { // E1: kicker, headline, one sentence, three steps, one primary, a decoration panel that invents nothing
  const step = (k, t, s) => '<div class="bm-step"><span class="ol-sb ol-r-slab"><b>' + k + '</b></span><div><b>' + t + '</b><span>' + s + '</span></div></div>';
  const deco = '<svg viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="xMidYMid slice">' + [0, 1, 2, 3, 4, 5].map((r) => '<path d="M0 ' + (50 + r * 38) + ' H400" stroke="var(--on-slab-2)" stroke-width="2" stroke-dasharray="14 12" fill="none"/>').join('') + [0, 1, 2, 3, 4, 5, 6, 7].map((c) => '<rect x="' + (30 + c * 46) + '" y="30" width="26" height="240" fill="none" stroke="var(--seal)" stroke-width="3"/>').join('') + '</svg>';
  return '<div class="am-empty"><div class="am-empty-copy"><span class="ol-kick">Macro</span><p class="am-eh">No macro yet</p><p class="am-es">The Atelier finds the best macro with Raphael\'s solver, prints it ready to paste, and for expert recipes checks whether the macro holds up against every material condition. If it does not, it hands you a live step-by-step guide instead.</p>' +
    '<div class="bm-steps">' + step(1, 'Pick a recipe', 'Search all jobs, or browse the crafting log.') + step(2, 'Set your stats', 'The four numbers and any food or medicine.') + step(3, 'Solve', 'Ctrl and Enter does the same.') + '</div><div>' + btnP('Search the recipes') + '</div></div><div class="bm-deco am-deco">' + deco + '<small class="am-deco-n">Decoration. It shows nothing from your craft.</small></div></div>';
}
function verdictWord(kind) { return { reliable: ['ol-r-back', 'Fit'], guide: ['ol-r-idle', 'Guide'], macro: ['ol-r-idle', 'Macro'], checking: ['ol-r-out', 'Check'], none: ['ol-r-locked ol-hatch', 'None'], reached: ['ol-r-back', 'Reached'], short: ['ol-r-idle', 'Short'], old: ['ol-r-idle', 'Old'], solving: ['ol-r-out', 'Solving'], fail: ['ol-r-bad', 'Failed'] }[kind]; }
const headBlock = (kind) => { const [r, w] = verdictWord(kind); return '<span class="ol-sb ol-sm ' + r + '"><b' + (w.length > 5 ? ' class="ol-w"' : '') + '>' + w + '</b></span>'; };
function ch3(inner, kind, view) {
  return '<section class="ol-chap-wrap am-ch am-ch3' + (view ? ' am-view' : '') + '" id="am-ch3">' + chap('III', 'The work', 'How to make it', headBlock(kind)) + '<div class="am-3">' + inner + '</div></section>';
}
function workHtml(sc, o = {}) {
  let notes = o.notes || '';
  const food = o.foodNote ? '<div class="am-desk-only">' + o.foodNote + '</div>' : '';
  const foodPhone = o.foodNote ? '<div class="am-phone-only">' + o.foodNote + '</div>' : '';
  const cols = '<div class="am-3cols"><div class="am-a am-stack">' + gaugesHtml(sc) + loomHtml(sc) + '</div><div class="am-b am-stack">' + (o.flag ? '<span class="am-old-mark">Not recommended · shown for comparison</span>' : '') + cardsHtml(sc, o) + foodPhone + macroOptions() + '</div></div>';
  return notes + food + cols + (o.saved || '');
}
// the verdicts of A4 and the food check, in the words of the app (its text was read from the run)
function verdictNote(sc, kind) {
  const rs = sc.rs, mp = macroPct(sc), gp = guidePct(sc);
  if (kind === 'reliable') return note('ol-r-back', 'Fit to run', 'Macro is reliable', 'It reaches ' + fig(n(rs.targetQuality)) + ' quality with no lucky conditions and in all ' + fig(n(sc.mc.n)) + ' simulated crafts. Just run it.', btn2('Guide anyway'));
  if (kind === 'guide') return note('ol-r-idle', 'Use the guide', 'Use the step-by-step guide', 'The macro reaches ' + fig(n(rs.targetQuality)) + ' quality in ' + fig(mp + '%') + ' of ' + fig(n(sc.mc.n)) + ' simulated crafts. The live guide reacts to every condition; its simulated chance is at least ' + fig('~' + gp + '%') + '. The macro below is not recommended.', btnP('Start the guide') + btnQ('Use the macro anyway'));
  if (kind === 'macro') return note('ol-r-idle', 'Best option here', 'The macro is your best option here', 'It reaches ' + fig(n(rs.targetQuality)) + ' quality in ' + fig(mp + '%') + ' of ' + fig(n(sc.mc.n)) + ' simulated crafts; the live guide in at least ' + fig('~' + gp + '%') + '. Run the macro. The guide is there if you want it.', btn2('Open the guide'));
  if (kind === 'checking') return note('ol-r-out', 'Checking the guide', 'Checking the guide', 'Estimating the live guide\'s chance. Nothing is marked until that is done.', '');
  return '';
}
function foodNote(sc) {
  if (sc.esc && sc.esc.found) { const t = clean(sc.foodText).replace(/^Eat first\s*/, '').replace(/^Food fixes it\s*/, '').replace(/\s*Apply loadout\s*$/, ''); return note('ol-r-back', 'Food fixes it', 'Food fixes it', figs(t), btnP('Apply food and medicine')); }
  return '<p class="am-dim">Checked the best food and medicine: the macro still does not become reliable.</p>';
}
const staleNote = (sc, earlier, now) => note('ol-r-idle', 'Out of date', 'Settings changed since this solve. Solve again.', 'The macro and the figures are for the earlier settings (' + figs(earlier) + '); the fields now say ' + figs(now) + '. You can still copy the macro.', btnP('Solve again'));

// ------------------------------------------------------------------------------------------------- the sheets
function sheet(title, inner, foot) {
  return '<div class="am-sheetwrap"><div class="bm-scrim"></div><div class="bm-sheet" role="dialog" aria-label="' + esc(title) + '"><div class="am-sheet-h"><h2>' + esc(title) + '</h2><button class="ol-btn-2" type="button">' + icon('close') + ' Close</button></div>' + inner + '<div class="am-sheet-f">' + foot + '</div></div></div>';
}
function sheetChap(num, t, sub) { return '<div class="ol-chap"><span class="ol-num">' + num + '</span><div><h2>' + t + '</h2><p class="ol-sub">' + sub + '</p></div><div class="ol-sum"></div></div>'; }
function settingsSheet() {
  const S = F.settings.sel, by = (id) => S.find((x) => x.id === id) || { value: '', options: [] };
  const sel = (label, id, s) => '<div class="ol-fld"><label class="ol-lbl" for="' + id + '">' + label + '</label><span class="ol-sel"><select id="' + id + '"><option>' + esc(s.value) + '</option></select></span></div>';
  const inner = '<div class="am-stack">' + sheetChap('I', 'Appearance', 'The same in every module') +
    '<div class="am-stack"><div class="ol-fld"><span class="ol-lbl">Mode</span>' + seg(['System', 'Light', 'Dark'], 'System', 'Mode') + '</div><div class="ol-fld"><label class="ol-lbl" for="s-theme">Theme</label><span class="ol-sel"><select id="s-theme"><option>Crystarium Dawnglass</option></select></span></div><div class="ol-fld"><label class="ol-lbl" for="s-acc">Accent</label><span class="ol-sel"><select id="s-acc"><option>Default</option></select></span></div></div>' +
    sheetChap('II', 'Workbook', 'How the Atelier behaves') + '<div class="am-stack">' + sel('Layout', 's-layout', by('s-layout')) + tick('Load saved rotations when initiating solve', true) + sel('Default operation on clicking Load button', 's-op', by('s-op')) + field('Solve history size', F.settings.hist || 50, { id: 's-hist' }) + sel('Guide thinking time', 's-gms', by('s-gms')) + sel('Condition rate model', 's-cm', by('s-cm')) + '<p class="am-hint">Settings are saved in this browser.</p></div></div>';
  return sheet('Atelier settings', inner, btnP('Close'));
}
function pasteSheet() {
  const inner = '<div class="am-stack"><p class="am-hint">Paste a crafter config copied from Raphael or from this Atelier. It sets the job and the stats of every job in it.</p><div class="ol-fld"><label class="ol-lbl" for="am-cfg">Config text</label><textarea id="am-cfg" class="am-ta" placeholder="' + esc(F.paste.ph.slice(0, 60)) + '"></textarea></div></div>';
  return sheet('Paste a config', inner, btnQ('Cancel') + btnP('Load'));
}

// ------------------------------------------------------------------------------------------------- the pages
const rowsOf = (list) => list.map((r) => r.h ? r : { job: r.job, name: r.name, lv: r.lv, xp: false });
const startRows = rowsOf(F.start.rows).slice(0, 36);
const nSearch = F.search.rows.filter((r) => !r.h).length;

// ---- start
{
  const sc = SC.normal, r = sc.recipe;
  const main = listHtml(startRows, null), aside = eline('Pick a recipe to see its numbers, the HQ materials it takes and its conditions.');
  const body = bandNo() + '<div class="am-two">' + ch1({ mode: 'Recipe', query: '', activeOnly: true, sum: sumTxt(figs(n(F.start.count) + ' recipes · ' + ABBR[0])), main, aside, view: true }) +
    ch2({ job: 0, stats: F.start.stats, eff: 'Craftsmanship | ' + F.start.stats.craftsmanship + ' | · | Control | ' + F.start.stats.control + ' | · | CP | ' + F.start.stats.cp + ' | ·', target: 'Pick a recipe first', solve: 'off-none' }) + '</div>' +
    ch3(emptyIII(), 'none');
  page('start.html', 'Start', { view: 'recipe', body });
}
// ---- picked: the Culinarian's Tacos found by a search across jobs while the Carpenter is active (A2), a food chosen, the HQ reminder, a stat typed out of range (A6)
{
  const sc = SC.normal, r = sc.recipe, P = F.picked;
  const rows = F.search.rows.map((x) => x.h ? x : { job: x.job, name: x.name, lv: x.lv });
  const hit = rows.filter((x) => !x.h);
  const main = listHtml(hit.length ? [{ h: 'All jobs' + hit.length }].concat(hit) : startRows, clean(r.name));
  const body = bandPicked(r, P.stats, null) + '<div class="am-two">' + ch1({ mode: 'Recipe', query: F.search.query, activeOnly: false, sum: sumTxt(figs(hit.length + ' found in all jobs')), main, aside: specHtml(sc, { hq: [0] }), view: true }) +
    ch2({ job: 7, stats: P.stats, food: P.food, eff: P.eff, target: targetOf(r), invalid: { cp: '650620', cpNote: 'CP is at most 2000' }, solve: 'off', hqNote: true }) + '</div>' + ch3(emptyIII(), 'none');
  page('picked.html', 'Recipe picked', { view: 'recipe', body, bar: solveBar('off'), status: 'Switched to Culinarian for this recipe.' });
  const body2 = body.replace('am-ch1 am-view', 'am-ch1').replace('am-ch2', 'am-ch2 am-view');
  page('picked-crafter.html', 'Recipe picked, the Crafter part', { view: 'crafter', body: body2, bar: solveBar('off'), status: 'Switched to Culinarian for this recipe.', phoneOnly: true, focus: '#am-cp' });
}
// ---- solving
{
  const sc = SC.expertReliable, r = sc.recipe, S = F.solving;
  const meta = (S.meta || '').split('\n'), nodes = (meta[0] || '').replace(/\s*nodes visited/, ''), secs = (meta[1] || '').replace(/\s*s$/, '');
  const st = sc.stats;
  const body = bandPicked(r, st, { solving: secs + ' s' }) + '<div class="am-two">' + ch1({ mode: 'Recipe', query: "Grade 3 Artisanal Skybuilders' Goldsmithing Bench".slice(0, 30), activeOnly: false, sum: sumTxt(figs('1 found in all jobs')), main: listHtml([{ h: 'All jobs' + 1 }, { job: 'CRP', name: r.name, lv: String(r.level), xp: true }], clean(r.name)), aside: specHtml(sc, {}), view: false }) +
    ch2({ job: 0, stats: st, eff: 'Craftsmanship | ' + st.craftsmanship + ' | · | Control | ' + st.control + ' | · | CP | ' + st.cp + ' | ·', target: targetOf(r), solve: 'cancel', nodes: nodes || '0', secs: secs || '0.0', expert: true, view: true }) + '</div>' +
    ch3('<div class="am-eline-w">' + eline('Working it out on this device. Hard expert recipes can take a minute offline. ' + btnQ('Start the guide now')) + '</div>', 'solving');
  page('solving.html', 'Solving', { view: 'crafter', body, bar: solveBar('cancel') });
}
// ---- solved (a normal recipe, reached)
function solvedPage(file, title, key, extra) {
  const sc = SC[key], r = sc.recipe, o = extra || {};
  const kind = o.kind || 'reached';
  const body = (o.band || bandSolved(sc, o)) + (o.top || '') + '<div class="am-two">' + ch1({ mode: 'Recipe', query: o.query || '', activeOnly: false, sum: sumTxt(figs('1 found in all jobs')), main: listHtml([{ h: 'All jobs' + 1 }, { job: ABBR[r.job], name: r.name, lv: String(r.level), xp: r.expert }], clean(r.name)), aside: specHtml(sc, { hq: [0], hqCall: false }) }) +
    ch2({ job: r.job, stats: sc.stats, eff: o.eff || sc.eff, target: targetOf(r), solve: 'solve', expert: r.expert, food: o.food, hqNote: false, invalid: o.invalid }) + '</div>' + (o.guide || '') + ch3(workHtml(sc, o), o.head || kind, true);
  page(file, title, { view: 'macro', body, focus: o.focus || '#am-ch3' });
}
solvedPage('solved.html', 'Solved', 'normal', { kind: 'reached' });
// ---- short of the target: a normal recipe; the food check is one press away (Q1 A)
{
  const sc = SC.short, tgt = sc.rs.targetQuality;
  solvedPage('short.html', 'Short of the target', 'short', { kind: 'short', notes: note('ol-r-idle', 'Short of the target', 'The best macro reaches ' + fig(n(sc.quality)) + ' of ' + fig(n(tgt)) + ' quality', 'You can lower the target, or see whether food and medicine change that. This solves again with the best food, then the best food and medicine: about 40 seconds.', btnP('Try food and medicine')) });
}
// ---- out of date (A5, Q4 A): the same result after a stat was changed; copying stays
{
  const sc = SC.normal, st = sc.stats;
  solvedPage('stale.html', 'Out of date', 'normal', { kind: 'old', stale: true, notes: staleNote(sc, 'CP ' + st.cp, 'CP 560'), eff: 'Craftsmanship | ' + st.craftsmanship + ' | · | Control | ' + st.control + ' | · | CP | 560 | ·', invalid: { cp: '560' } });
}
// ---- expert recipes: the two verdicts of A4, each with the food check
{
  const g = SC.expertGuide, m = SC.expertMacro;
  solvedPage('expert-guide.html', 'Expert recipe, guide verdict', 'expertGuide', { kind: 'guide', flag: true, query: "Grade 3 Artisanal Skybuilders' Goldsmithing Bench".slice(0, 30), notes: verdictNote(g, 'guide'), foodNote: foodNote(g) });
  solvedPage('expert-macro.html', 'Expert recipe, macro verdict', 'expertMacro', { kind: 'macro', query: "Grade 3 Artisanal Skybuilders' Goldsmithing Bench".slice(0, 30), notes: verdictNote(m, 'macro'), foodNote: foodNote(m), eff: m.eff });
}
// ---- the guide on its first step
{
  const sc = SC.expertGuide, G = F.guide, r = sc.recipe, kindHue = { Q: 'am-kq', P: 'am-kp', D: 'am-kd' }[G.action.kind] || 'am-kc';
  const condHue = { Normal: '', Good: 'ol-r-back', Excellent: 'ol-r-out', Poor: 'ol-r-bad' };
  const orbs = (G.orbs[0] || []).map((t, i) => { const w = t.replace(/\s+[A-Z]$/, ''), key = (/\s([A-Z])$/.exec(t) || [])[1] || ''; return '<span class="am-orb' + (i === 0 ? ' am-likely' : '') + '"><i style="--k:' + (w === 'Good' ? 'var(--back)' : w === 'Excellent' ? 'var(--out)' : w === 'Poor' ? 'var(--bad)' : 'var(--ink-3)') + '"></i>' + esc(w) + '<span class="ol-lbl">' + key + '</span></span>'; }).join('');
  const st = G.st, S = G.state, tq = G.target;
  const gauges = '<div class="am-gauges" style="grid-template-columns:1fr">' + gauge('am-kp', 'Progress', S.progress, st.maxProgress) + gauge('am-kq', 'Quality', S.quality, st.maxQuality, tq) + gauge('am-kd', 'Durability', S.durability, st.maxDurability) + gauge('am-kc', 'CP', S.cp, st.maxCp) + '</div>';
  const panel = '<section class="am-guide am-ch am-view" id="am-guide" aria-label="The step-by-step guide"><div class="am-guide-top"><h3 class="am-h3">' + esc(clean(r.name)) + ' · step-by-step</h3><div class="am-row"><button class="ol-btn-2" type="button" disabled>Undo</button><button class="ol-btn-2" type="button">Restart</button><button class="ol-btn-2" type="button">' + icon('back') + ' Back to the workbook <span class="ol-lbl">Esc</span></button></div></div>' +
    '<div class="am-guide-cols"><div class="am-stack"><div class="am-call ol-r-idle"><span class="am-tile ' + kindHue + '">' + (G.icon ? '<img src="icons/' + G.icon + '.png" alt="">' : '') + '</span><div><span class="am-what">Do this next</span><div class="am-act">' + esc(G.action.name) + '</div><div class="am-why">' + esc(G.reason) + '</div><div class="am-est">' + figs('Simulated chance to reach the target: at least ~' + Math.round(G.estimate.pTarget * 100) + '% · ' + n(G.estimate.n) + ' sims') + '</div></div></div>' +
    '<h3 class="am-h4">After using it in game, the new condition is</h3><div class="am-orbs">' + orbs + '</div><div class="am-row">' + btn2('I used a different action…') + '</div></div>' +
    '<div class="am-stack">' + gauges + '<div class="am-row"><span class="am-h4">Condition</span><span class="am-orb"><i style="--k:var(--ink-3)"></i>' + esc(S.cond) + '</span><span class="am-h4">Step</span><span class="ol-fig">' + S.step + '</span></div><div class="am-chips"><span class="am-dim">No active effects</span></div><div class="am-row">' + btnQ('Correct the state') + btnQ('History · 0') + '</div></div></div></section>';
  solvedPage('guide.html', 'The guide', 'expertGuide', { kind: 'guide', flag: true, guide: panel, focus: '#am-guide', notes: verdictNote(sc, 'guide') + '<p class="am-dim">The guide is open above. Close it to come back here; reopening resumes it.</p>', query: "Grade 3 Artisanal Skybuilders' Goldsmithing Bench".slice(0, 30) });
}
// ---- the other modes of chapter I: Stellar missions (and Cosmic solved) and the Custom recipe
{
  const M = F.missions;
  const rows = []; let lastHead = '';
  M.rows.forEach((x) => {
    if (x.h !== undefined) { rows.push({ h: x.h }); } else rows.push({ job: x.job, name: x.name, lv: x.lv, rank: '' });
  });
  const mrows = M.rows.map((x) => {
    if (x.h === undefined) return { job: x.job, name: x.name, lv: x.lv };
    const sp = x.spans || []; // [class, "job · mission", planet] as the app drew them
    return { h: 'Class ' + (x.rank || sp[0] || '') + ' · ' + (sp[1] || x.h), right: x.zone || sp[2] || '' };
  });
  // the head text carries the count of its rows (as the app's list heads do); in missions each head has one recipe under it
  const main = listHtml(mrows.slice(0, 14), null);
  const sc = SC.cosmic, r = sc.recipe, C = F.cosmicData;
  const cardInfo = (C && C.tiers) ? 'Tiers at ' + C.tiers.map((t, i) => n(t) + ' (' + C.pct[i] + '%)').join(', ') : '';
  const body = bandNo().replace('Pick a recipe', 'Stellar missions').replace('Pick a recipe, set your stats, then solve.', 'Cosmic Exploration missions, by planet and class.') + '<div class="am-two">' + ch1({ mode: 'Stellar missions', query: '', activeOnly: false, sum: sumTxt(figs(n(M.count) + ' mission recipes')), main, aside: eline('Pick a mission to see its numbers and its three tiers.'), view: true }) +
    ch2({ job: 0, stats: F.start.stats, eff: 'Craftsmanship | ' + F.start.stats.craftsmanship + ' | · | Control | ' + F.start.stats.control + ' | · | CP | ' + F.start.stats.cp + ' | ·', target: 'Pick a mission first', solve: 'off-none' }) + '</div>' + ch3(emptyIII(), 'none');
  page('missions.html', 'Stellar missions', { view: 'recipe', body });
  // Cosmic: a mission recipe solved with the cosmic tool, the answer a tier
  const tiers = C ? C.tiers : [];
  const cbody = bandSolved(sc, { kickAdd: ' · Cosmic class ' + (C ? C.rank : '') }) + '<div class="am-two">' + ch1({ mode: 'Stellar missions', query: '', activeOnly: false, sum: sumTxt(figs(n(M.count) + ' mission recipes')), main: listHtml([{ h: 'B CRP · ' + clean(r.name) + '1' }, { job: 'CRP', name: r.name, lv: String(r.level), rank: C ? C.rank : '' }], clean(r.name)), aside: specHtml(sc, { cosmic: 'Cosmic class ' + (C ? C.rank : ''), hqCall: false }) }) +
    ch2({ job: 0, stats: sc.stats, eff: sc.eff, target: targetOf(r, C ? 'Cosmic tier 3 · ' + n(C.tiers[2]) : ''), solve: 'solve', cosmicTool: true, ssh: true }) + '</div>' + ch3(workHtml(sc, { notes: note('ol-r-back', 'Cosmic tier', 'Tier ' + (hugeOf(sc)[0].replace('T', '')) + ' of 3 reached', 'Quality ' + fig(n(sc.quality)) + ' against the tiers ' + figs(cardInfo.replace('Tiers at ', '')) + '.', '') }), 'reached', true);
  page('cosmic.html', 'Cosmic mission solved', { view: 'macro', body: cbody, focus: '#am-ch3' });
}
{
  const C = F.custom, f = (k) => C.fields.find((x) => x.key === k);
  const num = (k, lab) => field(lab, f(k).value, { id: 'cu-' + k });
  const cust = '<div class="am-stack"><div class="am-stats">' + num('rlvl', 'Recipe level') + num('jobLevel', 'Your level') + num('maxProgress', 'Progress') + num('maxQuality', 'Quality') + num('maxDurability', 'Durability') + '</div>' + tick('Expert recipe', f('expert').value) + tick('Override per 100% efficiency values', f('override').value) + '</div>';
  const st = F.start.stats;
  const band = slab('Custom recipe', 'Custom recipe', figs('Progress ' + n(f('maxProgress').value) + ', quality ' + n(f('maxQuality').value) + ', durability ' + f('maxDurability').value + '.'), n(f('maxQuality').value), 'quality to reach', sb('ol-r-locked ol-hatch', 'Not solved', 'Press Solve', 1) + sb('ol-r-slab ol-outline', n(f('maxDurability').value), 'Durability') + sb('ol-r-slab ol-outline', n(st.cp), 'CP'));
  const body = band + '<div class="am-two">' + ch1({ mode: 'Custom', query: '', activeOnly: false, sum: sumTxt('Your own numbers'), main: cust, aside: eline('A custom recipe has no ingredients and no name; type its numbers.'), view: true }) +
    ch2({ job: 0, stats: st, eff: 'Craftsmanship | ' + st.craftsmanship + ' | · | Control | ' + st.control + ' | · | CP | ' + st.cp + ' | ·', target: '100% quality · ' + n(f('maxQuality').value), solve: 'solve' }) + '</div>' + ch3(emptyIII(), 'none');
  page('custom.html', 'Custom recipe', { view: 'recipe', body, bar: solveBar('on') });
}
// ---- saved macros and history, one row opened
{
  const sc = SC.normal;
  solvedPage('saved.html', 'Saved and history', 'normal', { kind: 'reached', saved: savedLedger({ open: 0 }), focus: '#am-saved' });
}
// ---- the sheets: Atelier settings, paste a config
{
  const body = bandNo() + '<div class="am-two">' + ch1({ mode: 'Recipe', query: '', activeOnly: true, sum: sumTxt(figs(n(F.start.count) + ' recipes · ' + ABBR[0])), main: listHtml(startRows.slice(0, 14), null), aside: eline('Pick a recipe to see its numbers.'), view: true }) +
    ch2({ job: 0, stats: F.start.stats, eff: 'Craftsmanship | ' + F.start.stats.craftsmanship + ' | · | Control | ' + F.start.stats.control + ' | · | CP | ' + F.start.stats.cp + ' | ·', target: 'Pick a recipe first', solve: 'off-none' }) + '</div>';
  page('sheets.html', 'Atelier settings', { view: 'recipe', body, sheet: settingsSheet() });
  page('paste.html', 'Paste a config', { view: 'recipe', body, sheet: pasteSheet() });
}
// ---- the phone's opened macro row (text one tap away)
{
  const sc = SC.normal;
  const body = bandSolved(sc, {}) + ch3(workHtml(sc, { open: 0 }), 'reached', true);
  page('solved-open.html', 'Solved, a macro row opened', { view: 'macro', body, phoneOnly: true, focus: '#am-ch3' });
}
console.log('mock pages written to docs/atelier-move/mock/');
