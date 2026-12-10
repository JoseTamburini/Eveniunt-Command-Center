/* Eveniunt Atelier — offline crafting solver.
 * Raphael (KonaeAkira/raphael-rs, Apache-2.0) supplies recipes, the solver, the simulator and macro text
 * through the embedded WebAssembly bridge. The live guide for expert recipes is the Eveniunt Cosmic engine (CS).
 * Manually operated: nothing here reads the game or sends input to it. */
(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var DATA = JSON.parse($('#atelier-data').textContent);
  var ENGINE_SRC = $('#engine').textContent;   // CS: guide simulator + rollout planner
  var GLUE_SRC = $('#raphael-glue').textContent; // wasm-bindgen glue for the Raphael bridge
  var CS = window.CS, A = CS.A, COND = CS.COND;
  var B = null;           // main-thread Raphael bridge instance
  var WASM_MODULE = null; // compiled module, shared with the solver worker
  var STORE = 'eveniunt-atelier-v1';          // everything, before gate 1C: read once, copied, then left untouched
  var DEVICE = 'eveniunt-atelier-device-v2';  // this device only: language, look, layout, the recipe on screen, history
  var UI_KEY = 'eveniunt-tracker-ui';         // the app-wide appearance choice (Settings, every page): its theme and look win over this page's own record
  var CC = window.CC || null;                 // the Command Center's one save (shared characters and module sections)
  var LOCALES = [['en', 'English'], ['de', 'Deutsch'], ['fr', 'Français'], ['jp', '日本語'], ['cn', '简体中文'], ['kr', '한국어'], ['tw', '繁體中文']];
  var ABBR = { BasicSynthesis: 'BS', CarefulSynthesis: 'CS', Groundwork: 'GW', PrudentSynthesis: 'PS', IntensiveSynthesis: 'IS', RapidSynthesis: 'RS',
    MuscleMemory: 'MM', DelicateSynthesis: 'DS', BasicTouch: 'BT', StandardTouch: 'ST', AdvancedTouch: 'AT', PrudentTouch: 'PT', PreparatoryTouch: 'PREP',
    PreciseTouch: 'PRC', RefinedTouch: 'RT', ByregotsBlessing: 'BYR', TrainedFinesse: 'TF', Reflect: 'RFL', HastyTouch: 'HT', DaringTouch: 'DT',
    TrainedEye: 'EYE', Innovation: 'INN', Veneration: 'VEN', GreatStrides: 'GS', WasteNot: 'WN', WasteNotII: 'WN2', Manipulation: 'MANI',
    MastersMend: 'MEND', ImmaculateMend: 'IMM', Observe: 'OBS', TricksOfTheTrade: 'TOT', HeartAndSoul: 'H&S', QuickInnovation: 'QI',
    TrainedPerfection: 'TP', CarefulObservation: 'CO', FinalAppraisal: 'FA', StellarSteadyHand: 'SSH', MaterialMiracle: 'MIR' };
  var RKEY = { MasterMend: 'MastersMend', WasteNot2: 'WasteNotII' }; // Raphael key -> engine key
  var COND_KEYS = { 0: 'n', 1: 'g', 2: 'e', 3: 'p', 4: 'c', 5: 's', 6: 'l', 7: 'm', 8: 'r', 9: 'o', 10: 'b' };
  var KEY_CONDS = {}; Object.keys(COND_KEYS).forEach(function (c) { KEY_CONDS[COND_KEYS[c]] = +c; });
  var ZONES = ['SinusArdorum', 'Phaenna', 'Oizys', 'Auxesia'];
  var PLANETS = { 'sinus-ardorum': [0, 'Sinus Ardorum'], phaenna: [1, 'Phaenna'], oizys: [2, 'Oizys'], auxesia: [3, 'Auxesia'] };
  var RANKS = ['D', 'C', 'B', 'A', 'EX', 'EX+', 'Master'];
  var JOB_CODES = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL'];
  // In-game action icons per job (from Raphael's assets, © SQUARE ENIX); decoded to blob URLs on first use.
  var ICONS = JSON.parse($('#icons').textContent), ICON_URLS = {};
  function iconUrl(enName, job) {
    var m = ICONS.map[JOB_CODES[job]], h = m && m[enName];
    if (!h) return null;
    if (!ICON_URLS[h]) ICON_URLS[h] = URL.createObjectURL(new Blob([b64(ICONS.img[h])], { type: 'image/webp' }));
    return ICON_URLS[h];
  }

  // ── storage (works when blocked: in-memory fallback) ──────────────────────
  var mem = {};
  var canStore = (function () { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch (e) { return false; } })();
  function lsGet(k) { try { if (canStore) return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { /* ignore */ } return mem[k] || null; }
  // first opening of this version on a device: the per-device fields come from the old key (which is not written again)
  // The app-wide choice (UI_KEY) wins for the theme and the look; this page's own record is kept and used when there is none.
  function load() {
    var d = lsGet(DEVICE) || lsGet(STORE), u = lsGet(UI_KEY);
    if (!u || typeof u !== 'object' || (u.theme === undefined && !u.look)) return d;
    var r = Object.assign({}, d || {});
    if (u.theme !== undefined) r.theme = u.theme;
    if (u.look) r.look = u.look;
    return r;
  }
  var lookSeen = null; // JSON of [S.theme, S.look] as last read from or written to storage: a difference is a change made here
  // Crafter stats, food, medicine, the cosmic tool, saved macros and the macro, solver and guide settings are shared
  // (the one save, written shortly after a change); everything else stays on this device.
  function persist() {
    var u = lsGet(UI_KEY), owned = !!(u && typeof u === 'object' && u.look);
    var d = { locale: S.locale, theme: S.theme, layout: S.layout, job: S.job, mode: S.mode, activeJobOnly: S.activeJobOnly, zone: S.zone, recipeId: S.recipeId,
      custom: S.custom, history: S.history, look: S.look, char: S.char };
    var now = JSON.stringify([S.theme, S.look]);
    if (owned) { // the app-wide choice owns the look: this page's own record keeps the theme and look it already had (read back, never overwritten or deleted)
      var prev = lsGet(DEVICE) || {};
      ['theme', 'look'].forEach(function (k) { if (prev[k] !== undefined) d[k] = prev[k]; else delete d[k]; });
    }
    try { if (canStore) localStorage.setItem(DEVICE, JSON.stringify(d)); else mem[DEVICE] = d; } catch (e) { canStore = false; mem[DEVICE] = d; }
    if (now !== lookSeen) { // a change made in this page's Appearance: it goes to the app-wide choice, every other field there kept
      var n = Object.assign({}, u && typeof u === 'object' ? u : {}); n.theme = S.theme; n.look = S.look;
      try { if (canStore) localStorage.setItem(UI_KEY, JSON.stringify(n)); else mem[UI_KEY] = n; } catch (e) { /* private window */ }
      lookSeen = now;
    }
    scheduleShared();
  }

  // ── the one save: one crafter profile per character (gate 1C, the owner's answer B) ──
  // SH.section: { v, chars: { c1: profile, ... }, unassigned: profile | null, saved: { id: macro }, prefs: {...} }, where a
  // profile is { stats: { j0..j7 }, food, potion, cosmicTool }. unassigned holds today's single set until the owner says
  // whose it is. SH.rev and SH.base: the stamp and section last read or written (a later save merges against them).
  // Writing (docs/atelier-save-model-spec.md): SH.seen is this page's picture of the stored section (sectionFromS() right after every applySection);
  // this page's edits are the field-by-field difference from it. SH.flight: the one write in flight; SH.again: a write asked for meanwhile;
  // SH.unconf: paths of earlier writes not confirmed yet; SH.assign: the character given the unassigned stats, not confirmed yet;
  // SH.seq and SH.stored: write numbers (asked, stored); SH.confirmN: confirmed writes so far; SH.reloadLater: a reload waiting for the write.
  var SH = { rev: null, base: null, chars: [], section: null, ready: false, timer: null, movedNow: null, asked: false, problem: null,
    seen: null, flight: null, again: false, unconf: {}, assign: null, assignBase: null, revBase: null, seq: 0, stored: 0, confirmN: 0, reloadLater: false };
  // X1 (spec 2a): the profile this page started from when it kept a whole unassigned profile; in memory and on this device, never in the shared save
  var REVKEY = DEVICE + ':revBase';
  SH.revBase = lsGet(REVKEY);
  function setRevBase(b) {
    SH.revBase = b || null;
    try { if (canStore) { if (b) localStorage.setItem(REVKEY, JSON.stringify(b)); else localStorage.removeItem(REVKEY); } else if (b) mem[REVKEY] = b; else delete mem[REVKEY]; } catch (e) { canStore = false; if (b) mem[REVKEY] = b; else delete mem[REVKEY]; }
  }
  // set into target (a profile) every value of cur (a profile) that differs from base
  function mergeOnto(target, cur, base) {
    var A = leaves({ unassigned: cur }), B = leaves({ unassigned: base });
    Object.keys(A).forEach(function (k) { if (!B[k] || canon(B[k].value) !== canon(A[k].value)) setLeaf(target, A[k].path.slice(1), A[k].value); });
  }
  function emptySection() { return { v: 1, chars: {}, unassigned: null, saved: {}, prefs: {} }; }
  function profileFromS() { var st = {}; S.stats.forEach(function (x, j) { st['j' + j] = Object.assign({}, x); }); return { stats: st, food: S.food || null, potion: S.potion || null, cosmicTool: !!S.cosmicTool }; }
  function applyProfile(p) {
    S.stats = [0, 1, 2, 3, 4, 5, 6, 7].map(function (j) { return Object.assign(defaultStats(), p && p.stats && p.stats['j' + j] ? p.stats['j' + j] : {}); });
    S.food = p ? p.food || null : null; S.potion = p ? p.potion || null : null; S.cosmicTool = p ? p.cosmicTool !== false : true;
  }
  function hasChar(id) { return SH.chars.some(function (c) { return c.id === id; }); }
  // which profile is in use: a character id, or null for the set not yet given to a character
  function activeKey() {
    if (S.char && hasChar(S.char)) return S.char;
    if (SH.section && SH.section.unassigned) return null;
    return SH.chars.length ? SH.chars[0].id : null;
  }
  function charName(id) { var c = SH.chars.filter(function (x) { return x.id === id; })[0]; return c ? c.name : id; }
  function savedArray(obj) { return Object.keys(obj || {}).sort().reverse().map(function (k) { return obj[k]; }); }
  function sectionFromS() {
    var sec = JSON.parse(JSON.stringify(SH.section || emptySection()));
    var k = activeKey();
    if (k) sec.chars[k] = profileFromS(); else sec.unassigned = profileFromS();
    sec.saved = {}; S.saved.forEach(function (m) { if (m && m.id) sec.saved[m.id] = m; });
    sec.prefs = { macro: S.macro, savedCfg: S.savedCfg, guideMs: S.guideMs, condModel: S.condModel, mmSecPerStep: S.mmSecPerStep, solver: S.solver, target: S.target };
    return JSON.parse(JSON.stringify(sec)); // a copy: SH.seen and a write's patch must not follow the live state
  }
  function applySection(sec) {
    SH.section = sec || emptySection();
    S.char = activeKey();
    applyProfile(S.char ? SH.section.chars[S.char] || null : SH.section.unassigned);
    S.saved = savedArray(SH.section.saved);
    var pr = SH.section.prefs || {};
    ['guideMs', 'condModel', 'mmSecPerStep'].forEach(function (k) { if (pr[k] !== undefined) S[k] = pr[k]; });
    ['macro', 'solver', 'savedCfg'].forEach(function (k) { if (pr[k]) Object.assign(S[k], pr[k]); });
    if (pr.target) S.target = pr.target;
  }
  // today's single set, saved macros and settings, from the key used before gate 1C (read only)
  function sectionFromOld(d) {
    var sec = emptySection();
    if (!d) return sec;
    if (Array.isArray(d.stats) && d.stats.length === 8) {
      var st = {}; d.stats.forEach(function (x, j) { st['j' + j] = Object.assign(defaultStats(), x); });
      sec.unassigned = { stats: st, food: d.food || null, potion: d.potion || null, cosmicTool: d.cosmicTool !== false };
    }
    (Array.isArray(d.saved) ? d.saved : []).forEach(function (m, i) { if (m && typeof m === 'object') { var id = m.id || ('m' + String(i).padStart(4, '0')); sec.saved[id] = Object.assign({}, m, { id: id }); } });
    ['macro', 'savedCfg', 'guideMs', 'condModel', 'mmSecPerStep', 'solver', 'target'].forEach(function (k) { if (d[k] !== undefined && d[k] !== null) sec.prefs[k] = d[k]; });
    return sec;
  }
  function loadShared() {
    if (!CC) { applySection(sectionFromOld(lsGet(STORE))); return Promise.resolve(); }
    return CC.read().then(function (r) {
      var doc = CC.emptyDoc();
      if (r.raw != null) {
        try { doc = CC.checkDoc(r.raw); } catch (e) { SH.problem = e.message; applySection(sectionFromOld(lsGet(STORE))); return; } // never written over
      }
      SH.rev = r.rev; SH.chars = doc.chars;
      var write = false;
      if (doc.moved.atelier && doc.modules.atelier) { SH.base = JSON.parse(JSON.stringify(doc.modules.atelier)); applySection(JSON.parse(JSON.stringify(doc.modules.atelier))); SH.seen = sectionFromS(); if (!doc.modules.atelier.unassigned && SH.revBase) setRevBase(null); } // X1: a copy remembered at an earlier opening is dropped once the stats are gone
      else {
        // first opening on this device: the old key's stats, macros and settings are copied in (the first write carries the whole section); the old key stays as it is
        var old = lsGet(STORE);
        SH.base = doc.modules.atelier ? JSON.parse(JSON.stringify(doc.modules.atelier)) : null;
        SH.movedNow = { at: Date.now(), from: old ? STORE : null };
        SH.seen = emptySection(); // nothing of this page's section is stored yet: the first write carries all of it
        applySection(sectionFromOld(old));
        write = true;
      }
      SH.ready = true;
      if (write) return writeShared();
    }).catch(function (e) { SH.problem = e.message; });
  }
  function scheduleShared() { if (!SH.ready) return; clearTimeout(SH.timer); SH.timer = setTimeout(function () { writeShared(); }, 300); }
  // ── the unit of change: this page's genuine edits, field by field (spec section 2a) ──
  function clone(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  function canon(v) { if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'; if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}'; return JSON.stringify(v); }
  // the paths compared: stats per job, food, potion, cosmicTool per profile; each saved macro whole; macro, solver and savedCfg per field; the single-value prefs and the target as one value
  function leaves(sec) {
    var m = {};
    function add(path, v) { m[JSON.stringify(path)] = { path: path, value: v }; }
    function prof(base, p) {
      if (!p || typeof p !== 'object') return;
      var st = p.stats || {};
      Object.keys(st).forEach(function (j) { var row = st[j]; if (row && typeof row === 'object') Object.keys(row).forEach(function (f) { add(base.concat('stats', j, f), row[f]); }); });
      ['food', 'potion', 'cosmicTool'].forEach(function (f) { if (p[f] !== undefined) add(base.concat(f), p[f]); });
    }
    if (!sec) return m;
    Object.keys(sec.chars || {}).forEach(function (k) { prof(['chars', k], sec.chars[k]); });
    prof(['unassigned'], sec.unassigned);
    Object.keys(sec.saved || {}).forEach(function (id) { add(['saved', id], sec.saved[id]); });
    var pr = sec.prefs || {};
    ['macro', 'solver', 'savedCfg'].forEach(function (g) { if (pr[g] && typeof pr[g] === 'object') Object.keys(pr[g]).forEach(function (f) { add(['prefs', g, f], pr[g][f]); }); });
    ['guideMs', 'condModel', 'mmSecPerStep', 'target'].forEach(function (f) { if (pr[f] !== undefined) add(['prefs', f], pr[f]); });
    return m;
  }
  // the edits not in the store yet: { pathKey: { path, value } } (value undefined: a macro removed here). fl: the confirmed write, whose paths count as saved while their value is unchanged since it was sent.
  function unsaved(fl) {
    var A = leaves(SH.seen), B = leaves(sectionFromS()), out = {};
    Object.keys(B).forEach(function (k) { if (!A[k] || canon(A[k].value) !== canon(B[k].value)) out[k] = B[k]; });
    Object.keys(A).forEach(function (k) { if (!B[k] && A[k].path[0] === 'saved') out[k] = { path: A[k].path, value: undefined }; });
    Object.keys(SH.unconf).forEach(function (k) { if (out[k]) return; if (B[k]) out[k] = B[k]; else { var p = JSON.parse(k); if (p[0] === 'saved') out[k] = { path: p, value: undefined }; } });
    if (fl) Object.keys(fl.patch).forEach(function (k) {
      var sent = fl.patch[k].value, cur = B[k] ? B[k].value : undefined;
      if (canon(cur) === canon(sent)) delete out[k];
      else if (cur === undefined && fl.patch[k].path[0] !== 'saved') delete out[k];
      else out[k] = { path: fl.patch[k].path, value: cur };
    });
    return out;
  }
  function setLeaf(sec, path, value) {
    if (value === undefined) { if (path[0] === 'saved' && sec.saved) delete sec.saved[path[1]]; return; }
    var o = sec;
    for (var i = 0; i < path.length - 1; i++) { if (!o[path[i]] || typeof o[path[i]] !== 'object') o[path[i]] = {}; o = o[path[i]]; }
    o[path[path.length - 1]] = clone(value);
  }
  // W1 (spec 2a): detector only. The unassigned stats are gone from storage while this page has an unsaved edit to them: the receiving
  // character is never inferred (the save does not record it); the caller keeps a whole unassigned profile and asks the owner again.
  function unassignedGone(edits, seenBefore, stored) {
    var un = false;
    Object.keys(edits).forEach(function (k) { if (edits[k].path[0] === 'unassigned') un = true; });
    if (!un || !stored || stored.unassigned || !seenBefore || !seenBefore.unassigned) return { edits: edits, to: undefined };
    return { edits: edits, to: null };
  }
  function assignTo(sec, cid, base) {
    if (!sec || !sec.unassigned) return;
    sec.chars = sec.chars || {};
    var t = sec.unassigned;
    if (base && sec.chars[cid]) { t = clone(sec.chars[cid]); mergeOnto(t, sec.unassigned, base); } // X1: the receiving character keeps its own values
    sec.chars[cid] = t; sec.unassigned = null;
  }
  // ── one write in flight (spec section 2b) ──
  // The merge runs inside the transaction: it starts from the stored section and sets only this page's edited paths; a path changed elsewhere and not here is kept.
  function mergePatch(stored, fl) {
    var sec = stored ? clone(stored) : emptySection();
    if (fl.assign && sec.unassigned) assignTo(sec, fl.assign, fl.assignBase); // this page's field edits follow below
    var edits = fl.patch;
    if (!fl.assign) { // U1 (spec 2a)
      var rt = unassignedGone(fl.patch, fl.seen, stored);
      if (rt.to === null) { sec.unassigned = clone(fl.seen.unassigned); fl.revived = true; }
    }
    Object.keys(edits).forEach(function (k) {
      var e = edits[k];
      if (e.value === undefined) { // a macro removed here: removed from the store only if the stored copy is still as this page saw it
        var id = e.path[1], was = fl.seen && fl.seen.saved ? fl.seen.saved[id] : undefined;
        if (sec.saved && sec.saved[id] !== undefined && canon(sec.saved[id]) === canon(was)) delete sec.saved[id];
        return;
      }
      setLeaf(sec, e.path, e.value);
    });
    return sec;
  }
  function textsOf(p) { var o = {}; Object.keys(p).forEach(function (k) { o[k] = p[k].text; }); return o; }
  function writeShared(force) {
    clearTimeout(SH.timer); SH.timer = null;
    if (!CC || !SH.ready || SH.problem) return Promise.resolve();
    if (SH.flight && !force) { SH.again = true; return SH.flight.p; }
    var ed = unsaved(null), keys = Object.keys(ed);
    if (!keys.length && !SH.movedNow && !SH.assign) { // nothing to write: a typed text that is the shown value again is no pending edit
      Object.keys(pending).forEach(function (sel) {
        var el = null; try { el = document.querySelector(sel); } catch (e) { el = null; }
        var nf = el && numField(el), rr = nf && readNumber(el, nf.lo, nf.hi);
        if (!el || el.value !== pending[sel].text || nf && !(rr.v !== undefined && S.invalid[nf.key] === undefined && currentOf(el) === rr.v) || !nf && !(macroField(el) && String(S.macro[el.dataset.macro]) === String(macroValue(el)))) return;
        delete pending[sel];
      });
      return SH.flight ? SH.flight.p : Promise.resolve();
    }
    var fl = { seq: ++SH.seq, patch: ed, assign: SH.assign, assignBase: SH.assignBase, moved: SH.movedNow, seen: clone(SH.seen), sent: textsOf(pending), out: null };
    keys.forEach(function (k) { SH.unconf[k] = true; });
    SH.flight = fl;
    fl.p = CC.transact(function (raw) {
      if (fl.seq < SH.stored) return null; // an older write than one this page stored: nothing is changed
      var doc;
      try { doc = raw ? CC.checkDoc(raw) : CC.emptyDoc(); } catch (e) { e.refused = true; throw e; } // an unreadable or newer save is never written over
      var sec = mergePatch(doc.modules.atelier || null, fl);
      doc.modules.atelier = CC.checkModules({ atelier: sec }).atelier || {};
      if (fl.moved) doc.moved.atelier = fl.moved;
      doc.updated = Date.now();
      SH.stored = fl.seq;
      fl.out = { section: doc.modules.atelier, doc: doc };
      return doc;
    }).then(function (r) {
      if (SH.flight !== fl) return; // a later write took over
      if (!r.wrote || !fl.out) return; // cancelled: the edits stay, the next write carries them
      var charsChanged = canon(SH.chars) !== canon(fl.out.doc.chars);
      SH.rev = r.rev; SH.chars = fl.out.doc.chars; SH.confirmN++;
      if (SH.movedNow === fl.moved) SH.movedNow = null;
      Object.keys(fl.patch).forEach(function (k) { delete SH.unconf[k]; });
      if (SH.assign === fl.assign) { SH.assign = null; if (fl.assign) { SH.assignBase = null; setRevBase(null); } }
      if (fl.revived && fl.seen && fl.seen.unassigned) setRevBase(clone(fl.seen.unassigned));
      Object.keys(fl.sent).forEach(function (k) { if (pending[k] && pending[k].text === fl.sent[k]) delete pending[k]; }); // cleared only if the text is still the one sent
      if (fl.revived) SH.asked = false; // W1: a whole unassigned profile is kept; the owner is asked again
      reconcile(fl.out.section, fl, charsChanged);
      if (fl.revived) askOwner();
    }, function (e) {
      if (SH.flight !== fl) return;
      if (e && e.refused) { SH.problem = e.message; toast('Not saved: ' + e.message); }
      else toast('Crafter stats could not be saved on this device: ' + (e && e.message)); // the edits stay; the next change, or the page being hidden, tries again
    }).catch(function (e) { if (typeof console !== 'undefined') console.error(e); }).then(function () {
      if (SH.flight !== fl) return;
      SH.flight = null;
      if (SH.again) { SH.again = false; writeShared(); }
      if (!SH.flight && SH.reloadLater) { SH.reloadLater = false; reloadShared(); }
    });
    return fl.p;
  }
  // ── one reconcile function for reloads and confirmed writes (spec section 2c) ──
  // S2: a field's typed text wins over an incoming reload only while it holds a genuine pending local edit (typed since it was
  // focused, or since the last confirmed save); a field only focused, or whose edit was saved, takes the incoming value.
  // pending: field key -> { text } (set on input, cleared when the write carrying it is confirmed and the text is unchanged).
  var pending = {}, reloading = false;
  function reconcile(stored, fl, charsChanged) {
    var before = canon(sectionFromS());
    var ed = unsaved(fl), keys; // 1
    var oldSeen = SH.seen, toNull = false;
    if (!SH.assign) { // U1 (spec 2a)
      var rt = unassignedGone(ed, oldSeen, stored || emptySection());
      if (rt.to === null) { toNull = true; if (oldSeen && oldSeen.unassigned) setRevBase(clone(oldSeen.unassigned)); }
      else if (SH.revBase && !(stored && stored.unassigned)) setRevBase(null); // the stats are gone and this page is not keeping them
    }
    keys = Object.keys(ed);
    var sig0 = reqSig(); // 2
    var st = clone(stored) || emptySection();
    SH.base = clone(st);
    var SE = clone(st);
    if (SH.assign) assignTo(SE, SH.assign, SH.assignBase);
    applySection(SE); SH.seen = sectionFromS(); // 3
    if (keys.length) { // 4
      var E = clone(SH.seen);
      if (toNull && !E.unassigned && oldSeen) { E.unassigned = clone(oldSeen.unassigned); S.char = null; SH.asked = false; } // U1: a full profile, asked again
      keys.forEach(function (k) { setLeaf(E, ed[k].path, ed[k].value); });
      applySection(E);
    }
    Object.keys(pending).forEach(function (sel) { // 5
      var el = null; try { el = document.querySelector(sel); } catch (e) { el = null; }
      if (!el || el.value !== pending[sel].text) return;
      var nf = numField(el);
      if (nf) { var rr = readNumber(el, nf.lo, nf.hi); if (rr.msg || rr.v !== undefined && !(S.invalid[nf.key] === undefined && currentOf(el) === rr.v)) applyTyped(el); }
      else if (macroField(el) && String(S.macro[el.dataset.macro]) !== String(macroValue(el))) applyMacroField(el);
    });
    if (reqSig() !== sig0) markStale(); // 6: a solve input changed (in the other page, or merged in by this page's write): the result (or the solve under way) is out of date
    if (charsChanged || canon(sectionFromS()) !== before) { // 7: nothing is redrawn when nothing changed
      reloading = true; try { renderAll(); } finally { reloading = false; }
    }
    if (toNull) askOwner(); // W1: asked again straight away, also after an earlier "Not now"
    else if (charsChanged || canon(sectionFromS()) !== before) askOwner();
    if (keys.length || SH.assign) scheduleShared(); // 8
  }
  // another page (the Tracker, another Atelier window) saved: take its characters and section; a reload during a write runs after the write settles
  function reloadShared() {
    if (!CC || !SH.ready) return;
    if (SH.flight) { SH.reloadLater = true; return; }
    var n0 = SH.confirmN;
    CC.read().then(function (r) {
      if (SH.flight) { SH.reloadLater = true; return; }
      if (n0 !== SH.confirmN) { reloadShared(); return; } // the read began before a confirmed write: read again
      var doc; try { doc = CC.checkDoc(r.raw); } catch (e) { return; }
      var st = doc.modules.atelier || SH.base;
      if (canon([doc.chars, st || null]) === canon([SH.chars, SH.base || null])) { SH.rev = r.rev; return; }
      var charsChanged = canon(doc.chars) !== canon(SH.chars);
      SH.rev = r.rev; SH.chars = doc.chars;
      reconcile(st || emptySection(), null, charsChanged);
    });
  }
  function reqSig() { try { return JSON.stringify(fullReq()); } catch (e) { return ''; } }
  if (CC) CC.onChange(reloadShared);
  function flushOnHide() { if (SH.ready && !SH.problem && (SH.timer || SH.flight || SH.assign || Object.keys(SH.unconf).length || Object.keys(unsaved(null)).length)) writeShared(true); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushOnHide(); });
  window.addEventListener('pagehide', flushOnHide);
  // the owner's choice, asked once per opening until answered: whose are today's stats?
  function askOwner() {
    if (SH.asked || !SH.section || !SH.section.unassigned || !SH.chars.length) return;
    SH.asked = true;
    dialog('<div class="am-sheet-h"><h2>Whose crafter stats are these?</h2><button type="button" class="ol-btn-2" data-d="close">' + icon('close') + ' Close</button></div><div class="am-stack"><p class="am-hint">The Atelier now keeps crafter stats, food and medicine for each character, so you can switch between them. The stats you had saved belong to:</p>' +
      '<div class="am-row">' + SH.chars.map(function (c) { return '<button type="button" class="ol-btn-2" data-d="own:' + esc(c.id) + '">' + esc(c.name) + '</button>'; }).join('') + '</div>' +
      '<p class="am-hint">Every other character starts from the usual starting stats.</p></div><div class="am-sheet-f"><button type="button" class="ol-btn-q" data-d="close">Not now</button></div>', function (v, d) {
      if (v.indexOf('own:') !== 0) return;
      var cid = v.slice(4); if (!hasChar(cid)) return;
      var cur = activeKey() === null ? profileFromS() : SH.section.unassigned, p = cur, merged = false;
      if (SH.revBase && SH.seen && SH.seen.chars && SH.seen.chars[cid]) { p = clone(SH.seen.chars[cid]); mergeOnto(p, cur, SH.revBase); merged = true; } // X1
      SH.section.chars[cid] = p; SH.section.unassigned = null; S.char = cid; applyProfile(p);
      if (merged) { SH.seen.unassigned = null; SH.assignBase = clone(SH.revBase); } else { assignTo(SH.seen, cid); SH.assignBase = null; }
      SH.assign = cid; // the write gives this character the stored unassigned stats with this page's field edits on top
      d.close(); persist(); S.result = null; renderAll(); toast('Crafter stats saved for ' + charName(cid));
    });
  }
  // the switcher: keep this character's stats, load the other's (a character without stats starts from the defaults)
  function switchChar(cid) {
    var cur = activeKey();
    if (cur === null) SH.section.unassigned = profileFromS(); else SH.section.chars[cur] = profileFromS();
    S.char = cid || null;
    applyProfile(cid ? SH.section.chars[cid] || null : SH.section.unassigned);
    if (SH.seen) { if (cid) { if (!SH.seen.chars[cid]) SH.seen.chars[cid] = profileFromS(); } else if (!SH.seen.unassigned) SH.seen.unassigned = profileFromS(); } // a profile shown for the first time is not an edit
    S.invalid = {}; persist(); stopBackground(true); S.result = null; renderCrafter(); renderRotation();
  }
  function switcherHtml() {
    if (!SH.chars.length) return '<p class="am-chars crafter-who-help">Set up your characters in the Tracker to keep crafter stats for each of them.</p>';
    var k = activeKey();
    var opts = SH.chars.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === k ? ' selected' : '') + '>' + esc(c.name) + '</option>'; });
    if (SH.section && SH.section.unassigned) opts.push('<option value=""' + (k === null ? ' selected' : '') + '>Stats not yet given to a character</option>');
    return '<label class="ol-fld crafter-who"><span class="ol-lbl">Crafter</span><span class="ol-sel"><select id="crafter-char">' + opts.join('') + '</select></span></label>';
  }

  // ── state ────────────────────────────────────────────────────────────────
  function defaultStats() { return { level: 100, craftsmanship: 4900, control: 4800, cp: 620, manipulation: true, heartAndSoul: false, quickInnovation: false }; }
  var S = {
    locale: 'en', theme: 'system', layout: 'default', job: 0, stats: [0, 1, 2, 3, 4, 5, 6, 7].map(defaultStats), cosmicTool: true,
    food: null, potion: null, mode: 'recipes', search: '', activeJobOnly: true, zone: -1, recipeId: null, recipe: null,
    custom: { rlvl: 690, jobLevel: 100, maxProgress: 6600, maxQuality: 12000, maxDurability: 80, expert: false, override: false, baseProgress: 0, baseQuality: 0 },
    hqMat: [0, 0, 0, 0, 0, 0], iqMode: 'materials', iqValue: 0,
    target: { kind: 'full', value: 0 }, solver: { adversarial: false, backload: false, mustReach: false, ssh: 0 },
    macro: { splitMacro: true, includeDelay: true, extraDelay: 0, notificationEnabled: false, defaultNotification: true, notificationSound: 1,
      customNotificationFormat: '/echo Macro #{index} finished <se.1>', differentLastNotification: false, customLastNotificationFormat: '/echo Craft finished <se.2>',
      avoidSingleActionMacro: false, introEnabled: false, defaultIntro: true, customIntroFormat: '/mlock' },
    saved: [], history: [], savedCfg: { loadFromSaved: true, op: 'rotation', maxHistory: 50 }, char: null,
    guideMs: 500, condModel: 'teamcraft', mmSecPerStep: 3,
    pane: 'recipe', solving: null, result: null, guide: null,
    invalid: {} // typed values outside their limits, by field key; in memory only, never saved
  };
  (function restore() {
    var d = load();
    if (!d) return;
    // this device's fields (the shared ones arrive from the one save before the first render: loadShared)
    ['locale', 'theme', 'layout', 'job', 'mode', 'activeJobOnly', 'zone', 'recipeId', 'char']
      .forEach(function (k) { if (d[k] !== undefined) S[k] = d[k]; });
    if (d.custom) Object.assign(S.custom, d.custom);
    if (S.theme === 'celadon') S.theme = 'light'; if (S.theme === 'jade') S.theme = 'dark';
    if (Array.isArray(d.history)) S.history = d.history;
  })();

  // ── helpers ──────────────────────────────────────────────────────────────
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clean(s) { return String(s || '').replace(/[-]/g, '').trim(); }
  function fmt(n) { return (n || 0).toLocaleString('en-US'); }
  function clampInt(v, lo, hi, d) { v = Math.floor(+v); return isNaN(v) ? d : Math.max(lo, Math.min(hi, v)); }
  // Look B (docs/atelier-move-spec.md section 4): figures in the data face, words in the body face; drawn stroked icons always with words (M5).
  function fig(x) { return '<span class="ol-fig">' + esc(x) + '</span>'; }
  function figs(s) { return esc(s).replace(/(\d[\d,.:]*)/g, '<span class="ol-fig">$1</span>'); } // the digits of a sentence; the sentence stays in the body face
  var SVG = {
    chev: '<path d="m6 9 6 6 6-6"/>', dots: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
    copy: '<rect x="8" y="8" width="11" height="11"/><path d="M5 15V5h10"/>', back: '<path d="M15 6l-6 6 6 6"/>', save: '<path d="M6 4h12v16l-6-4-6 4z"/>', paste: '<rect x="6" y="5" width="12" height="15"/><path d="M9 3h6v4H9z"/>'
  };
  function icon(k) { return '<svg class="am-ic" viewBox="0 0 24 24" aria-hidden="true">' + SVG[k] + '</svg>'; }
  // a state block (K9): the role says what happened (back reached, idle short or out of date, bad failed, out solving, locked not solved, slab neutral)
  function sb(role, b, i, o) {
    o = o || {};
    return '<span class="ol-sb ' + role + (o.sm ? ' ol-sm' : '') + '"><b' + (o.w ? ' class="ol-w"' : '') + '>' + b + '</b>' + (i != null && i !== '' ? '<i' + (o.iid ? ' id="' + o.iid + '"' : '') + '>' + i + '</i>' : '') + '</span>';
  }
  // Raphael's translations where a label is shared with Raphael's interface; English otherwise.
  function t(en, vars) {
    var row = DATA.i18n[en];
    var s = (S.locale !== 'en' && row && row[S.locale]) || en;
    s = s.replace(/^[\u{1F300}-\u{1FAFF}☀-➿]️?\s*/u, '');
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace(new RegExp('\\{' + k + '(:[^}]*)?\\}', 'g'), vars[k]); });
    return s;
  }
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(toast.h); toast.h = setTimeout(function () { el.classList.add('hidden'); }, 2600);
  }
  function call(name) { // call into the main-thread bridge, parse JSON
    var args = [].slice.call(arguments, 1);
    var out = B[name].apply(null, args);
    var v = typeof out === 'string' ? JSON.parse(out) : out;
    if (v && v.error) throw new Error(v.error);
    return v;
  }
  var ACTIONS = [];       // Raphael action list for the current locale
  var EN_NAME = {};
  var ZONE_NAMES = [];       // engine key -> English action name (icon file names)
  var JOBS = [];
  var MEALS = [], POTIONS = [];
  function loadLocaleData() {
    if (!Object.keys(EN_NAME).length) call('actions', 'en').forEach(function (a) { EN_NAME[RKEY[a.key] || a.key] = a.name; });
    ACTIONS = call('actions', S.locale);
    ZONE_NAMES = call('zone_names', S.locale);
    ALL = {};
    JOBS = call('job_names', S.locale);
    MEALS = call('meals', S.locale);
    POTIONS = call('potions', S.locale);
  }
  function engineKey(rIndex) { var k = ACTIONS[rIndex].key; return RKEY[k] || k; }
  function stats() { return S.stats[S.job]; }
  function consumable(list, sel) { return sel ? list.find(function (c) { return c.id === sel.id && c.hq === sel.hq; }) || null : null; }
  function bonus(base, rel, max) { return Math.min(Math.floor(base * rel / 100), max); }
  function effective(st, food, potion) {
    var f = consumable(MEALS, food), p = consumable(POTIONS, potion);
    var add = function (key, rel, max) { return [f, p].reduce(function (a, c) { return a + (c ? bonus(st[key], c[rel], c[max]) : 0); }, 0); };
    return { craftsmanship: st.craftsmanship + add('craftsmanship', 'craftRel', 'craftMax'), control: st.control + add('control', 'controlRel', 'controlMax'),
      cp: st.cp + add('cp', 'cpRel', 'cpMax'), plus: [add('craftsmanship', 'craftRel', 'craftMax'), add('control', 'controlRel', 'controlMax'), add('cp', 'cpRel', 'cpMax')] };
  }

  // ── requests and targets ─────────────────────────────────────────────────
  function baseReq(over) {
    over = over || {};
    var st = stats();
    var food = 'food' in over ? over.food : S.food, potion = 'potion' in over ? over.potion : S.potion;
    var req = {
      stats: { craftsmanship: st.craftsmanship, control: st.control, cp: st.cp, level: st.level, manipulation: st.manipulation,
        heartAndSoul: st.heartAndSoul, quickInnovation: st.quickInnovation },
      food: food ? [food.id, food.hq] : null, potion: potion ? [potion.id, potion.hq] : null,
      hqIngredients: S.hqMat, adversarial: S.solver.adversarial, backloadProgress: S.solver.backload, mustReachTarget: S.solver.mustReach,
      sshCharges: S.solver.ssh
    };
    if (S.mode === 'custom') {
      req.custom = { rlvl: S.custom.rlvl, jobLevel: S.custom.jobLevel, maxProgress: S.custom.maxProgress, maxQuality: S.custom.maxQuality,
        maxDurability: S.custom.maxDurability, expert: S.custom.expert,
        baseProgress: S.custom.override ? S.custom.baseProgress : null, baseQuality: S.custom.override ? S.custom.baseQuality : null };
    } else req.recipeId = S.recipeId;
    if (S.iqMode === 'value') req.initialQuality = S.iqValue;
    return req;
  }
  function hasRecipe() { return S.mode === 'custom' || !!S.recipeId; }
  function isExpert() { return S.mode === 'custom' ? !!S.custom.expert : !!(S.recipe && S.recipe.expert); }
  function cosmicInfo() { return S.recipeId && S.mode !== 'custom' ? DATA.cosmic[String(S.recipeId)] || null : null; }
  function targetOptions(maxQ) {
    var o = [
      ['zero', t('0% quality'), 0], ['half', t('50% quality'), Math.floor(maxQ / 2)],
      ['t1', t('55% quality'), Math.floor(maxQ * 55 / 100)], ['t2', t('75% quality'), Math.floor(maxQ * 75 / 100)],
      ['t3', t('95% quality'), Math.floor(maxQ * 95 / 100)], ['full', t('100% quality'), maxQ]
    ];
    var c = cosmicInfo();
    if (c && c.tiers) c.tiers.forEach(function (q, i) { o.push(['c' + (i + 1), 'Cosmic tier ' + (i + 1), q]); });
    o.push(['custom', t('Custom'), S.target.value || maxQ]);
    return o;
  }
  function resolveTarget(maxQ) {
    var o = targetOptions(maxQ).find(function (x) { return x[0] === S.target.kind; }) || ['full', '', maxQ];
    return Math.max(0, Math.min(maxQ, o[0] === 'custom' ? (S.target.value || 0) : o[2]));
  }
  function fullReq(over) {
    var req = baseReq(over);
    var st = call('settings', JSON.stringify(req));
    req.targetQuality = resolveTarget(st.maxQuality);
    return req;
  }

  // ── workers ──────────────────────────────────────────────────────────────
  var solver = { w: null, ready: null, seq: 0, jobs: {} };
  // Hosted app (https, cross-origin isolated by sw.js): Raphael's multi-core build in a module worker.
  // Opened from a file, or if anything fails: the single-core embedded build below.
  var HOSTED = /^https?:$/.test(location.protocol);
  var CORES = 1;
  function canMultiCore() { return HOSTED && self.crossOriginIsolated === true && typeof SharedArrayBuffer !== 'undefined' && !startSolverWorker.mtFailed; }
  function startSolverWorker() {
    if (canMultiCore()) {
      var n = Math.max(1, Math.min(16, navigator.hardwareConcurrency || 4));
      var mw;
      try { mw = new Worker('mt/solver-worker.js', { type: 'module' }); } catch (e) { startSolverWorker.mtFailed = true; return startSolverWorker(); }
      solver.w = mw;
      solver.ready = new Promise(function (resolve) {
        var fallback = function () { startSolverWorker.mtFailed = true; CORES = 1; mw.terminate(); startSolverWorker(); solver.ready.then(resolve); };
        mw.onmessage = function (e) {
          if (e.data.type === 'ready') { CORES = e.data.threads; mw.onmessage = onSolverMessage; resolve(); }
          else if (e.data.type === 'init-failed') fallback();
        };
        mw.onerror = fallback;
      });
      mw.postMessage({ type: 'init', threads: n });
      return;
    }
    var src = GLUE_SRC + '\n;(' + function () {
      var ready = null;
      self.onmessage = function (e) {
        var d = e.data;
        if (d.type === 'init') {
          ready = wasm_bindgen({ module_or_path: d.module || d.bytes }).then(function () { self.postMessage({ type: 'ready' }); },
            function (err) { self.postMessage({ type: 'init-failed', error: String(err) }); });
          return;
        }
        ready.then(function () {
          var last = 0;
          try {
            var out = wasm_bindgen.solve(d.req, function (n) { var now = Date.now(); if (now - last > 120) { last = now; self.postMessage({ type: 'progress', id: d.id, nodes: n }); } },
              function (acts) { self.postMessage({ type: 'partial', id: d.id, actions: Array.from(acts) }); });
            self.postMessage({ type: 'done', id: d.id, out: out });
          } catch (err) { self.postMessage({ type: 'done', id: d.id, out: JSON.stringify({ error: String(err) }) }); }
        });
      };
    }.toString() + ')();';
    var w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    solver.w = w;
    solver.ready = new Promise(function (resolve, reject) {
      w.onmessage = function (e) {
        var d = e.data;
        if (d.type === 'ready') { resolve(); w.onmessage = onSolverMessage; }
        else if (d.type === 'init-failed') { w.postMessage({ type: 'init', bytes: WASM_BYTES }); }
      };
      w.onerror = function (err) { reject(err); };
    });
    try { w.postMessage({ type: 'init', module: WASM_MODULE }); } catch (e) { w.postMessage({ type: 'init', bytes: WASM_BYTES }); }
  }
  function onSolverMessage(e) {
    var d = e.data, job = solver.jobs[d.id];
    if (!job) return;
    if (d.type === 'progress') job.onProgress(d.nodes);
    else if (d.type === 'partial') job.onPartial(d.actions);
    else if (d.type === 'done') { delete solver.jobs[d.id]; job.resolve(JSON.parse(d.out)); }
  }
  function solveAsync(req, onProgress, onPartial) {
    var id = ++solver.seq;
    return solver.ready.then(function () {
      return new Promise(function (resolve) {
        solver.jobs[id] = { resolve: resolve, onProgress: onProgress || function () {}, onPartial: onPartial || function () {} };
        solver.w.postMessage({ id: id, req: JSON.stringify(req) });
      });
    });
  }
  function cancelSolves() {
    if (solver.w) solver.w.terminate();
    Object.keys(solver.jobs).forEach(function (k) { solver.jobs[k].resolve({ error: 'Interrupted' }); });
    solver.jobs = {};
    startSolverWorker();
  }
  // D7: stop every solver job in flight (the food-and-medicine check included), so the next solve never waits behind them
  // A change typed while the main solve runs lets that solve finish (it solves the settings it started with); a recipe,
  // mode or character change (all = true) stops it too.
  function stopBackground(all) {
    if (Object.keys(solver.jobs).length && (all || !S.solving)) cancelSolves();
    var r = S.result;
    if (r && r.escalation && !r.escalation.done) r.escalation = null;
  }
  var guideWorker = null, guideSeq = 0;
  function guideAsk(state, st, opt) {
    if (!guideWorker) {
      var src = ENGINE_SRC + '\n;self.onmessage=function(e){var d=e.data;try{var r=CS.recommend(d.state,d.st,d.opt);' +
        'self.postMessage({id:d.id,ok:true,r:{action:r.action?r.action.id:null,reason:r.reason,estimate:r.estimate,ms:r.ms,fallback:r.fallback,' +
        'alternatives:(r.alternatives||[]).map(function(a){return{action:a.action.id,pTarget:a.pTarget,n:a.n};})}});}catch(err){self.postMessage({id:d.id,ok:false,error:String(err)});}};';
      guideWorker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    }
    var id = ++guideSeq;
    return new Promise(function (resolve) {
      var timer = setTimeout(function () { resolve({ ok: false, error: 'timeout' }); }, Math.max(5000, (opt.timeMs || 500) * 8));
      var prev = guideWorker.onmessage;
      guideWorker.addEventListener('message', function h(e) {
        if (e.data.id !== id) return;
        guideWorker.removeEventListener('message', h); clearTimeout(timer); resolve(e.data);
      });
      guideWorker.postMessage({ id: id, state: state, st: st, opt: opt });
      void prev;
    });
  }

  // ── guide settings from Raphael settings ─────────────────────────────────
  function condFlag() {
    if (S.mode === 'custom') return S.custom.expert ? 1011 : 15;
    var f = S.recipe ? DATA.condFlags[String(S.recipe.rlvl)] : 15;
    return f == null ? 15 : f;
  }
  function guideSettings(rs, req) {
    var st = stats();
    var c = cosmicInfo();
    return {
      maxProgress: rs.maxProgress, maxQuality: rs.maxQuality, maxDurability: rs.maxDurability, maxCp: rs.maxCp,
      baseProgress: rs.baseProgress, baseQuality: rs.baseQuality, level: rs.jobLevel,
      specialist: !!(st.heartAndSoul || st.quickInnovation), manipulation: st.manipulation, cosmicTool: !!S.cosmicTool,
      expert: isExpert(), condFlag: condFlag(), condModel: S.condModel,
      sshCharges: req.sshCharges || (c ? c.ssh : 0) || 0, mmCharges: c ? c.mm : 0,
      mmSteps: Math.max(1, Math.round(45 / S.mmSecPerStep)), startQuality: rs.initialQuality, disabled: null
    };
  }
  // Replay a fixed macro under random conditions with the guide engine.
  function macroMonteCarlo(actions, gst, target, n) {
    var hits = 0, complete = 0;
    for (var i = 0; i < n; i++) {
      var rnd = CS.mulberry32(9000 + i);
      var s = CS.initialState(gst);
      s.mmCharges = 0;
      for (var k = 0; k < actions.length && !s.done; k++) {
        var a = A[engineKey(actions[k])];
        if (!a || CS.whyNot(a, s, gst)) { s.done = 2; break; }
        s = CS.stepSample(s, a, gst, rnd);
      }
      if (s.done === 1) { complete++; if (s.quality >= target) hits++; }
    }
    return { n: n, hits: hits, complete: complete };
  }

  // ── solve flow ───────────────────────────────────────────────────────────
  function solveKey(req) { return JSON.stringify(req); }
  function findCached(req) {
    var key = solveKey(req);
    var hit = S.saved.concat(S.history).find(function (r) { return r.key === key; });
    return hit || null;
  }
  function solveNow(opts) {
    opts = opts || {};
    if (!hasRecipe()) { toast(t('Recipe') + ': ?'); return; }
    if (blockedField()) { refreshCrafter(); return; } // a typed value is out of range: the note beside it says which
    var req;
    try { req = fullReq(); } catch (e) { toast(e.message); return; }
    if (S.savedCfg.loadFromSaved && !opts.force) {
      var c = findCached(req);
      if (c) { showResult(req, c.actions, 0, true); return; }
    }
    stopBackground();
    if (S.solving) cancelSolves();
    var t0 = performance.now();
    var mine = S.solving = { nodes: 0, t0: t0, partial: null };
    S.result = null;
    refreshCrafter(); renderRotation();
    var tick = setInterval(function () { if (S.solving) updateSolveMeta(); }, 100);
    solveAsync(req, function (n) { if (S.solving) S.solving.nodes = n; }, function (acts) { if (S.solving) S.solving.partial = acts; }).then(function (r) {
      clearInterval(tick);
      if (S.solving !== mine) return;
      var dur = (performance.now() - t0) / 1000, changed = !!mine.changed;
      S.solving = null;
      if (r.error) {
        if (r.error === 'Interrupted') { refreshCrafter(); renderRotation(); return; }
        S.result = { error: r.error, req: req };
        refreshCrafter(); renderRotation();
        return;
      }
      addHistory(req, r.actions, dur);
      showResult(req, r.actions, dur, false, changed);
    });
  }
  function updateSolveMeta() {
    var el = $('#solve-meta'), secs = S.solving ? ((performance.now() - S.solving.t0) / 1000).toFixed(1) : '';
    if (el && S.solving) el.innerHTML = (S.solving.nodes > 0 ? '<span class="am-dim">' + figs(t('{num} nodes visited', { num: fmt(S.solving.nodes) })) + '</span>' : '') + '<span>' + fig(secs) + ' s</span>'; // X9: no count until there is one
    var bs = $('#band-sec'); if (bs && S.solving) bs.textContent = secs + ' s';
  }
  function addHistory(req, actions, dur) {
    var item = { id: 'h' + Date.now().toString(36), key: solveKey(req), name: S.recipe ? clean(S.recipe.name) : 'Custom recipe', req: req, actions: actions,
      recipeId: S.mode === 'custom' ? null : S.recipeId, custom: S.mode === 'custom' ? Object.assign({}, S.custom) : null,
      food: S.food, potion: S.potion, job: S.job, stats: Object.assign({}, stats()), duration: dur, at: Date.now() };
    S.history.unshift(item);
    S.history = S.history.slice(0, S.savedCfg.maxHistory);
    persist();
  }
  function evaluate(req, actions) {
    var sim = call('simulate', JSON.stringify(req), Uint32Array.from(actions));
    var rs = sim.settings;
    var last = sim.steps[sim.steps.length - 1] || { progress: 0, quality: 0, durability: rs.maxDurability, cp: rs.maxCp };
    var quality = (last.quality || 0) + (rs.initialQuality || 0);
    var errorAt = sim.steps.findIndex(function (s) { return s.error; });
    var complete = errorAt < 0 && last.progress >= rs.maxProgress;
    var normalOk = complete && quality >= rs.targetQuality;
    var v = { rs: rs, steps: sim.steps, quality: quality, complete: complete, normalOk: normalOk, errorAt: errorAt, mc: null };
    if (isExpert() && actions.length) {
      v.gst = guideSettings(rs, req);
      v.mc = macroMonteCarlo(actions, v.gst, rs.targetQuality, 3000);
      v.reliable = normalOk && v.mc.hits === v.mc.n;
    } else v.reliable = normalOk;
    return v;
  }
  function showResult(req, actions, dur, fromHistory, stale) {
    var v;
    try { v = evaluate(req, actions); } catch (e) { S.result = { error: e.message, req: req }; renderRotation(); return; }
    S.result = { shownAt: Date.now(), req: req, actions: actions, duration: dur, fromHistory: fromHistory, v: v, guideEst: null, escalation: null, stale: !!stale };
    refreshCrafter(); renderRotation();
    if (isPhone()) {
      var fe = document.activeElement; // P3e: landing never moves focus; any control with focus in the part about to be hidden (a field, a checkbox, a button) keeps the page where it is and the Macro tab says there is a new result
      if (S.pane !== 'rotation' && fe && fe !== document.body && fe.closest('#pane-' + S.pane)) markNewResult(true);
      else { if (S.pane !== 'rotation') { setPane('rotation'); window.scrollTo(0, 0); } landOnFirstCard(); }
    }
    if (stale) return; // settings changed while it was solving: shown out of date, no guide estimate, no food check
    if (isExpert() && !v.reliable) estimateGuide(S.result);
    if (!v.reliable && isExpert()) escalate(S.result); // Q1: on other recipes the 'Try food and medicine' button runs it
  }
  // A7 and P3e (owner, 2026-12-07): on a phone, when a result screen opens (after a solve, the work part from the bottom bar, the guide at a step, the saved part)
  // the element the player acts on is scrolled wholly into view between the header and the fixed bars (the Solve bar and the bottom bar), with its action.
  // The scroll is always instant (so it also holds under prefers-reduced-motion) and never moves focus.
  function landOn(el, act) {
    if (!isPhone() || !el) return;
    var r = el.getBoundingClientRect(), ar = act ? act.getBoundingClientRect() : r;
    var top = r.top, bottom = Math.max(r.bottom, ar.bottom);
    var hdr = document.querySelector('.ol-hdr'), lim = Math.max(0, hdr ? hdr.getBoundingClientRect().bottom : 0) + 8, floor = innerHeight;
    document.querySelectorAll('.tabs, #solvebar').forEach(function (b) { if (getComputedStyle(b).display === 'none' || getComputedStyle(b).position !== 'fixed') return; var t = b.getBoundingClientRect().top; if (t > innerHeight / 2) floor = Math.min(floor, t); });
    floor -= 8;
    var dy = 0;
    if (bottom > floor) dy = Math.min(bottom - floor, top - lim);
    else if (top < lim) dy = top - lim;
    if (dy) window.scrollBy({ top: dy, left: 0, behavior: 'auto' });
  }
  function landLater(find) { requestAnimationFrame(function () { requestAnimationFrame(function () { find(); }); }); }
  function landOnFirstCard() { landLater(function () { landOn(document.querySelector('#pane-rotation .am-mrow'), document.querySelector('#pane-rotation .am-mrow .copy')); }); }
  // the notes above the cards (the guide estimate, the food and medicine search) arrive after the screen opens and move the card: for the first minute the page lands again if the card has been pushed out of view
  function relandCard(res) { if (S.result === res && S.pane === 'rotation' && !S.guide && res.shownAt && Date.now() - res.shownAt < 60000) landOnFirstCard(); }
  function landOnGuide() { landLater(function () { landOn(document.querySelector('#guide .am-call'), document.querySelector('#guide [data-act=g-cond], #guide .am-call [data-act=g-restart]')); }); }
  function landOnSaved() { landLater(function () { landOn(document.querySelector('.am-saved .am-lane'), document.querySelector('.am-saved .am-lane [data-act^=load-]')); }); }
  function estimateGuide(res) {
    var gst = res.v.gst;
    var s = CS.initialState(gst);
    var c = cosmicInfo();
    guideAsk(s, gst, { target: res.v.rs.targetQuality, lowerTiers: c && c.tiers ? c.tiers : [], timeMs: 1200, seed: 7 }).then(function (r) {
      if (S.result !== res) return;
      res.guideEst = r.ok && r.r.estimate ? r.r.estimate : { pTarget: null };
      renderRotation(); relandCard(res);
    });
  }
  // Best latest-tier HQ consumable for these stats: the largest effective gain (control and CP weigh most, since quality is what falls short).
  function bestOf(list, st) {
    var hq = list.filter(function (c) { return c.hq; });
    if (!hq.length) return null;
    var top = Math.max.apply(null, hq.map(function (c) { return c.ilvl; }));
    var score = function (c) { return bonus(st.control, c.controlRel, c.controlMax) + 2 * bonus(st.cp, c.cpRel, c.cpMax) + 0.5 * bonus(st.craftsmanship, c.craftRel, c.craftMax); };
    return hq.filter(function (c) { return c.ilvl === top; }).sort(function (a, b) { return score(b) - score(a); })[0];
  }
  function escalate(res) {
    var st = stats();
    var food = bestOf(MEALS, st), potion = bestOf(POTIONS, st);
    var steps = [];
    if (food && !(S.food && S.food.id === food.id && S.food.hq)) steps.push({ food: { id: food.id, hq: true }, potion: S.potion });
    if (food && potion && !(S.potion && S.potion.id === potion.id && S.potion.hq)) steps.push({ food: { id: food.id, hq: true }, potion: { id: potion.id, hq: true } });
    if (!steps.length) { res.escalation = { done: true, found: null, tried: 0 }; renderRotation(); relandCard(res); return; }
    res.escalation = { done: false, step: 0, total: steps.length, found: null };
    renderRotation(); relandCard(res);
    var i = 0;
    (function next() {
      if (S.result !== res || res.stale || !res.escalation) return;
      if (i >= steps.length) { res.escalation.done = true; renderRotation(); relandCard(res); return; }
      res.escalation.step = i + 1;
      renderRotation(); relandCard(res);
      var loadout = steps[i];
      var req;
      try { req = fullReq(loadout); } catch (e) { res.escalation.done = true; renderRotation(); relandCard(res); return; }
      var cached = findCached(req);
      var go = cached ? Promise.resolve({ actions: cached.actions }) : solveAsync(req);
      go.then(function (r) {
        if (S.result !== res || res.stale || !res.escalation) return;
        if (!r.error && r.actions && r.actions.length) {
          var v = evaluate(req, r.actions);
          if (v.reliable) { res.escalation = { done: true, found: { loadout: loadout, actions: r.actions, req: req, v: v } }; renderRotation(); relandCard(res); return; }
        }
        i++; next();
      });
    })();
  }
  function applyLoadout() {
    var f = S.result && S.result.escalation && S.result.escalation.found;
    if (!f) return;
    S.food = f.loadout.food; S.potion = f.loadout.potion;
    persist();
    addHistory(f.req, f.actions, 0);
    showResult(f.req, f.actions, 0, true);
    toast(t('Food') + ' + ' + t('Potion') + ' ✓');
  }

  // ── the answer band (C8): on every screen, what this craft will give; its words and blocks follow the state (D11, K9) ──
  function bandHtml() {
    var res = S.result, r = S.recipe, c = S.custom, rs = null, st = stats(), eff = effective(st, S.food, S.potion), cos = cosmicInfo();
    var slab = function (kick, h1, sub, big, lab, blocks) {
      return '<div class="ol-sl-id"><span class="ol-kick">' + esc(kick) + '</span><h1>' + esc(h1) + '</h1><span class="ol-sl-sub">' + sub + '</span></div><div class="am-huge"><b>' + esc(big) + '</b><small>' + esc(lab) + '</small></div><div class="ol-sl-ans ol-blocks">' + blocks + '</div>';
    };
    if (S.mode !== 'custom' && !(S.recipeId && r)) {
      var miss = S.mode === 'missions';
      return slab('Atelier', miss ? 'Stellar missions' : 'Pick a recipe', miss ? 'Cosmic Exploration missions, by planet and class.' : 'Pick a recipe, set your stats, then solve.', fmt(LISTED), 'recipes listed', sb('ol-r-locked ol-hatch', 'No recipe', 'Pick one', { w: true }));
    }
    try { rs = call('settings', JSON.stringify(baseReq())); } catch (e) { rs = null; }
    var custom = S.mode === 'custom';
    var kick = custom ? 'Custom recipe' : jobName(r.job) + ' · Lv ' + r.level + (cos ? ' · Cosmic class ' + cos.rank : '');
    var name = custom ? 'Custom recipe' : clean(r.name);
    var dur = rs ? rs.maxDurability : (custom ? c.maxDurability : r.durability);
    var target = rs ? resolveTarget(rs.maxQuality) : (custom ? c.maxQuality : r.quality);
    var picked = custom ? figs('Progress ' + fmt(c.maxProgress) + ', quality ' + fmt(c.maxQuality) + ', durability ' + c.maxDurability + '.') : figs('Progress ' + fmt(r.progress) + ', quality ' + fmt(r.quality) + ', durability ' + r.durability + '.');
    var durB = sb('ol-r-slab ol-outline', fmt(dur), 'Durability'), cpB = sb('ol-r-slab ol-outline', fmt(eff.cp), 'CP');
    if (S.solving) return slab(kick, name, picked, fmt(target), 'quality to reach', sb('ol-r-out', 'Solving', ((performance.now() - S.solving.t0) / 1000).toFixed(1) + ' s', { w: true, iid: 'band-sec' }) + durB + cpB);
    if (res && res.error) {
      var emap = { NoSolution: t('No solution'), SearchQueueCapacityExceeded: t('Search Queue Capacity Exceeded') };
      return slab(kick, name, esc(emap[res.error] || res.error), 'None', 'No macro', sb('ol-r-bad', 'Error', esc(emap[res.error] || ''), { w: true }) + durB + cpB);
    }
    if (res && res.actions) {
      var v = res.v, vs = v.rs, L = lastStepOf(v), ro = readout(res), stale = !!res.stale;
      var qpct = vs.targetQuality > 0 ? Math.min(100, Math.floor(v.quality / vs.targetQuality * 100)) : 100, qdone = v.quality >= vs.targetQuality;
      var first = stale ? sb('ol-r-idle', 'Old', 'Out of date', { w: true }) : '';
      var pb = v.complete ? sb(stale ? 'ol-r-idle ol-outline' : 'ol-r-back', 'Done', 'Progress', { w: true }) : sb('ol-r-bad', 'Fail', 'Progress', { w: true });
      var qb = sb(stale ? 'ol-r-idle ol-outline' : !v.complete ? 'ol-r-bad' : qdone ? 'ol-r-back' : 'ol-r-idle', qpct + '%', 'Quality');
      var sub = stale ? 'The figures are for the earlier settings.' + (res.duration ? ' Solved in ' + fig(res.duration.toFixed(1)) + ' s.' : '')
        : (res.fromHistory ? 'Loaded from saved rotations. ' : 'Solved in ' + fig(res.duration.toFixed(1)) + ' s with these stats. ') + figs(res.actions.length + ' steps, ' + macroSeconds(res.actions) + ' seconds in the game.');
      return slab(kick, name, sub, ro.big, ro.label, first + pb + qb + sb('ol-r-slab ol-outline', fmt(L.durability), 'Durability') + sb('ol-r-slab ol-outline', fmt(L.cp), 'CP left'));
    }
    return slab(kick, name, picked, fmt(target), 'quality to reach', sb('ol-r-locked ol-hatch', 'Not solved', 'Press Solve', { w: true }) + durB + cpB);
  }
  // ruling (3), 2026-12-06: on a phone, before a recipe is picked, the band is one short line (title and count); the full band returns once a recipe is chosen
  function renderBand() { var el = $('#band'); if (!el) return; el.classList.toggle('am-compact', S.mode !== 'custom' && !(S.recipeId && S.recipe)); setIn(el, bandHtml()); }

  // ── rendering: recipe pane ───────────────────────────────────────────────
  var SUBS = { I: 'What you will make', II: 'Who is making it', III: 'How to make it' };
  var JOB_FULL = ['Carpenter', 'Blacksmith', 'Armorer', 'Goldsmith', 'Leatherworker', 'Weaver', 'Alchemist', 'Culinarian'];
  function jobName(j) { return S.locale === 'en' && JOB_FULL[j] ? JOB_FULL[j] : (JOBS[j] || ''); }
  // C6: every section is a book chapter (numeral, title, italic line, and the state at the right)
  function chap(no, title, sum) {
    return '<div class="ol-chap"><span class="ol-num">' + no + '</span><div><h2>' + esc(title) + '</h2><p class="ol-sub">' + esc(SUBS[no] || '') + '</p></div><div class="ol-sum">' + (sum || '') + '</div></div>';
  }
  var LISTED = 0; // the number of recipes the list shows (the answer band's figure before a recipe is picked)
  function renderRecipe() { keepFocus('#pane-recipe', drawRecipe); }
  function drawRecipe() {
    var el = $('#pane-recipe');
    var h = chap('I', t('Recipe'), '<span class="am-sumtxt" id="results-count">' + (S.mode === 'custom' && S.locale === 'en' ? 'Your own numbers' : '') + '</span>');
    h += '<div class="am-body">';
    if (S.mode !== 'custom') {
      h += '<div class="ol-fld"><label class="ol-lbl" for="q">' + esc(S.locale === 'en' ? 'Search recipes' : t('🔍 Search')) + '</label><input id="q" type="text" autocomplete="off" enterkeyhint="search" placeholder="' + esc(S.locale === 'en' ? 'Name of a recipe' : t('Recipe')) + '" value="' + esc(S.search) + '"></div>';
    }
    h += '<div class="am-ctl"><div class="ol-seg" role="group" aria-label="Mode">' + [['recipes', t('Recipe')], ['missions', t('Stellar missions')], ['custom', t('Custom')]].map(function (m) {
      return '<button type="button" data-act="mode" data-v="' + m[0] + '" aria-pressed="' + (S.mode === m[0]) + '">' + esc(m[1]) + '</button>';
    }).join('') + '</div>';
    if (S.mode !== 'custom') h += '<label class="ol-chk"><input id="activejob" type="checkbox"' + (S.activeJobOnly ? ' checked' : '') + '> ' + esc(t('Active job only')) + '</label>';
    if (S.mode === 'missions') {
      var zn = call('zone_names', S.locale);
      h += '<label class="ol-fld am-zone"><span class="ol-lbl">Planet</span><span class="ol-sel"><select id="zone" aria-label="Planet"><option value="-1">' + esc(t('All')) + '</option>' +
        zn.map(function (z, i) { return '<option value="' + i + '"' + (S.zone === i ? ' selected' : '') + '>' + esc(z) + '</option>'; }).join('') + '</select></span></label>';
    }
    h += '</div><div class="am-cols">';
    if (S.mode === 'custom') h += customForm();
    else h += '<div class="am-list list" id="results" role="list"></div>';
    h += '<div id="spec" class="am-stack rc-b"></div></div></div>';
    el.innerHTML = h;
    if (S.mode !== 'custom') renderResults();
    renderSpec();
    renderBand();
    placeHandover();
  }
  // Every recipe of a job (or all jobs) from Raphael, cached per locale: id -> row.
  var ALL = {};
  function allRecipes(job) {
    var k = String(job);
    if (!ALL[k]) { var m = {}; call('search_recipes', '', S.locale, job, 1e6).forEach(function (r) { m[r.id] = r; }); ALL[k] = m; }
    return ALL[k];
  }
  function rankIx(r) { var i = RANKS.indexOf(r); return i < 0 ? 99 : i; }
  function divName(d) {
    if (d.level) return 'Lv ' + d.name.en.replace('-', '–');
    var n = d.name[S.locale] || d.name.en || '';
    // pages named only by a level range (Collectables 50-60 ...) carry their category name
    return /^[\d\s–-]+$/.test(n) && d.cat ? (d.cat[S.locale] || d.cat.en || '') + ' · ' + n.replace('-', '–') : n;
  }
  // Empty search: the crafting log, page by page in game order, then Cosmic Exploration by planet and mission class.
  function logList(job) {
    var all = allRecipes(job), seen = {}, groups = [], cosmic = {};
    var jobs = job < 0 ? [0, 1, 2, 3, 4, 5, 6, 7] : [job];
    jobs.forEach(function (j) {
      DATA.log.jobs[j].forEach(function (pg) {
        var d = DATA.log.divisions[pg[0]], rows = [];
        pg[1].forEach(function (id) {
          var r = all[id];
          if (!r || seen[id]) return;
          seen[id] = 1;
          var c = DATA.cosmic[String(id)];
          if (c) { var key = (PLANETS[c.planet] ? PLANETS[c.planet][0] : 9) + '|' + rankIx(c.rank) + '|' + j; (cosmic[key] = cosmic[key] || { c: c, j: j, rows: [] }).rows.push(r); }
          else rows.push(r);
        });
        if (rows.length && !d.hidden) groups.push({ title: (jobs.length > 1 ? JOBS[j] + ' · ' : '') + divName(d), rows: rows });
      });
    });
    var rest = Object.keys(all).filter(function (id) { return !seen[id]; }).map(function (id) { return all[id]; });
    rest.forEach(function (r) { var c = DATA.cosmic[String(r.id)]; if (c) { var key = (PLANETS[c.planet] ? PLANETS[c.planet][0] : 9) + '|' + rankIx(c.rank) + '|' + r.job; (cosmic[key] = cosmic[key] || { c: c, j: r.job, rows: [] }).rows.push(r); } });
    rest = rest.filter(function (r) { return !DATA.cosmic[String(r.id)]; }).sort(function (a, b) { return a.job - b.job || a.rlvl - b.rlvl || a.id - b.id; });
    if (rest.length) groups.push({ title: t('Other'), rows: rest });
    Object.keys(cosmic).sort(function (a, b) {
      var x = a.split('|').map(Number), y = b.split('|').map(Number);
      return x[0] - y[0] || x[2] - y[2] || x[1] - y[1];
    }).forEach(function (k) {
      var g = cosmic[k], p = PLANETS[g.c.planet];
      groups.push({ title: (jobs.length > 1 ? JOBS[g.j] + ' · ' : '') + 'Cosmic · ' + (p ? p[1] : g.c.planet), rank: g.c.rank, rows: g.rows });
    });
    return groups;
  }
  function renderResults() {
    var el = $('#results');
    if (!el) return;
    var job = S.activeJobOnly && !S.search.trim() ? S.job : -1; // D9: a typed search looks in every job; the tick filters only the browsing list
    var h = '', n = 0;
    try {
      if (S.mode === 'missions') {
        var ms = call('search_missions', S.search, S.locale, job, S.zone, 1e6);
        if (!S.search.trim()) ms.sort(function (a, b) {
          return ZONES.indexOf(a.zone) - ZONES.indexOf(b.zone) || a.job - b.job || rankIx(missionRank(a)) - rankIx(missionRank(b)) || a.missionId - b.missionId;
        });
        ms.forEach(function (m) {
          var rk = missionRank(m);
          var zi = ZONES.indexOf(m.zone);
          h += '<div class="log-group mission-group"><div class="mission-h ol-subgroup"><span class="am-mname">' + (rk ? 'Class ' + rankBadge(rk) + ' · ' : '') + esc(JOBS[m.job]) + ' · ' + esc(clean(m.name)) + '</span>' + (m.sshCharges ? '<span class="am-xp">SSH ' + fig('×' + m.sshCharges) + '</span>' : '') +
            '<span class="zone">' + esc(ZONE_NAMES[zi] || m.zone) + '</span></div>';
          m.recipes.forEach(function (r) { h += itemRow(r, true); n++; });
          h += '</div>';
        });
      } else if (!S.search.trim()) {
        logList(job).forEach(function (g) {
          h += '<div class="log-group"><div class="log-h ol-subgroup">' + (g.rank ? rankBadge(g.rank) : '') + '<span class="am-gname">' + esc(g.title) + '</span><span class="ol-fig">' + g.rows.length + '</span></div>' +
            g.rows.map(function (r) { return itemRow(r); }).join('') + '</div>';
          n += g.rows.length;
        });
      } else {
        var found = call('search_recipes', S.search, S.locale, job, 1000);
        h += '<div class="log-group"><div class="log-h ol-subgroup"><span class="am-gname">' + esc(job < 0 ? 'All jobs' : JOBS[job] || '') + '</span><span class="ol-fig">' + found.length + '</span></div>' + found.map(function (r) { return itemRow(r); }).join('') + '</div>';
        n = found.length;
      }
    } catch (e) { h = '<div class="am-eline"><span>' + esc(e.message) + '</span></div>'; }
    el.innerHTML = h || '<div class="bm-eline am-eline"><span>' + esc('No recipes match.') + '</span></div>';
    var cnt = $('#results-count');
    LISTED = n;
    if (cnt) cnt.innerHTML = S.search.trim() ? fig(fmt(n)) + (S.mode === 'missions' ? (n === 1 ? ' mission recipe' : ' mission recipes') : '') + ' found in all jobs'
      : fig(fmt(n)) + (S.mode === 'missions' ? (n === 1 ? ' mission recipe' : ' mission recipes') : (n === 1 ? ' recipe' : ' recipes') + ' · ' + esc(JOBS[S.job] || ''));
    renderBand();
    var on = el.querySelector('.item.on');
    if (on) el.scrollTop = Math.max(0, on.offsetTop - el.clientHeight / 2);
  }
  function missionRank(m) { var r = m.recipes[0] && DATA.cosmic[String(m.recipes[0].id)]; return r ? r.rank : ''; }
  function rankBadge(rk) { return '<span class="rank am-rank r' + rankIx(rk) + '" title="Mission class ' + esc(rk) + '">' + esc(rk) + '</span>'; }
  function itemRow(r, inMission) {
    var cos = DATA.cosmic[String(r.id)], pl = cos && PLANETS[cos.planet];
    return '<button type="button" class="item ol-ix ol-r-slab' + (r.id === S.recipeId ? ' on ol-on' : '') + '" data-act="recipe" data-v="' + r.id + '"' + (r.id === S.recipeId ? ' aria-current="true"' : '') + (pl ? ' title="Cosmic · ' + esc(pl[1]) + ' · class ' + esc(cos.rank) + '"' : '') + '><span class="ol-tag job">' + esc(JOB_CODES[r.job] || JOBS[r.job] || '') + '</span>' +
      '<span class="ol-name nm">' + esc(clean(r.name)) + (cos && !inMission ? rankBadge(cos.rank) : '') + '</span>' + (r.expert ? '<span class="am-xp xp" title="Expert recipe">Expert</span>' : '') + '<span class="ol-lead lead" aria-hidden="true"></span><span class="meta"><span class="ol-val ol-lv lv">' + r.level + '</span></span></button>';
  }
  function customForm() {
    var c = S.custom;
    var f = function (lbl, k, v) { return '<label class="ol-fld"><span class="ol-lbl">' + esc(lbl.replace(/:$/, '')) + '</span>' + numInput('custom', k, lbl.replace(/:$/, ''), v) + '</label>'; };
    return '<div class="am-stack"><div class="am-stats">' + f(t('Recipe Level:'), 'rlvl', c.rlvl) + f(S.locale === 'en' ? 'Your level' : t('Level:'), 'jobLevel', c.jobLevel) + f(t('Progress'), 'maxProgress', c.maxProgress) +
      f(t('Quality'), 'maxQuality', c.maxQuality) + f(t('Durability'), 'maxDurability', c.maxDurability) + '</div>' +
      '<label class="ol-chk"><input type="checkbox" data-custom="expert"' + (c.expert ? ' checked' : '') + '> ' + esc(t('Expert recipe')) + '</label>' +
      '<label class="ol-chk"><input type="checkbox" data-custom="override"' + (c.override ? ' checked' : '') + '> ' + esc(t('Override per 100% efficiency values')) + '</label>' +
      (c.override ? '<div class="am-stats">' + f(t('Progress per 100% efficiency:'), 'baseProgress', c.baseProgress) + f(t('Quality per 100% efficiency:'), 'baseQuality', c.baseQuality) + '</div>' : '') + '</div>';
  }
  // the recipe's numbers as a ledger: a name, a leader, a figure (C7); one stepper per HQ material (F5)
  function ledLine(k, v, w) { return '<div class="am-line ol-r-slab"><span class="am-k">' + esc(k) + '</span><span class="am-lead"></span><span class="am-v">' + esc(v) + '</span>' + (w ? '<span class="am-w">' + esc(w) + '</span>' : '') + '</div>'; }
  function renderSpec() {
    var el = $('#spec');
    if (!el) return;
    if (S.mode === 'custom') { el.innerHTML = '<div class="bm-eline am-eline"><span>A custom recipe has no ingredients and no name; type its numbers.</span></div>'; return; }
    var r = S.recipe;
    if (!r) { el.innerHTML = '<div class="bm-eline am-eline"><span>' + esc(S.mode === 'missions' ? 'Pick a mission to see its numbers and its three tiers.' : 'Pick a recipe to see its numbers, the HQ materials it takes and its conditions.') + '</span></div>'; return; }
    var cos = cosmicInfo();
    var h = '<div class="am-ledger"><div class="am-spec-h"><span class="am-lbl">' + esc(jobName(r.job)) + ' · ' + figs('rlvl ' + r.rlvl + ' · Lv ' + r.level) + (r.expert ? ' · ' + esc(t('Expert recipe')) : '') + (cos ? ' · Cosmic class ' + esc(cos.rank) : '') + '</span>' +
      '<h3 class="am-h3">' + esc(clean(r.name)) + '</h3></div>';
    h += ledLine(t('Progress'), fmt(r.progress)) + ledLine(t('Quality'), fmt(r.quality)) + ledLine(t('Durability'), String(r.durability));
    if (r.reqCraftsmanship || r.reqControl) h += ledLine('Needs', fmt(r.reqCraftsmanship) + ' / ' + fmt(r.reqControl), t('Craftsmanship') + ' / ' + t('Control'));
    if (r.expert) h += '<div class="am-line am-cond ol-r-slab"><span class="am-k">Conditions</span><span class="am-w">' + esc(condNames(condFlag())) + '</span></div>';
    var ings = r.ingredients.filter(function (i) { return i.hqable; });
    var hqState = hqStatus();
    if (ings.length) {
      h += '<div class="am-line am-st ol-r-slab"><span class="am-k">' + esc(t('HQ materials')) + '</span><span class="am-lead"></span><div class="ol-seg" role="group" aria-label="' + esc(t('HQ materials')) + '"><button type="button" data-act="iqmode" data-v="materials" aria-pressed="' + (S.iqMode === 'materials') + '">' + esc(t('HQ materials')) + '</button><button type="button" data-act="iqmode" data-v="value" aria-pressed="' + (S.iqMode === 'value') + '">' + esc(t('Custom')) + '</button></div></div>';
      if (S.iqMode === 'materials') {
        r.ingredients.forEach(function (ing, i) {
          if (!ing.hqable) return;
          var nm = clean(ing.name);
          h += '<div class="am-line am-st ol-r-slab"><span class="am-k">' + esc(nm) + '</span><span class="am-lead"></span><span class="ol-step"><button type="button" data-act="hq" data-i="' + i + '" data-d="-1" aria-label="Fewer HQ ' + esc(nm) + '">−</button><span class="ol-fig">' + S.hqMat[i] + ' / ' + ing.amount + '</span><button type="button" data-act="hq" data-i="' + i + '" data-d="1" aria-label="More HQ ' + esc(nm) + '">+</button></span></div>';
        });
      } else h += '<div class="am-line am-st ol-r-slab"><label class="ol-fld am-iq"><span class="ol-lbl">' + esc(t('Initial Quality:').replace(/:$/, '')) + '</span><input id="iqv" class="ol-fig" type="text" inputmode="numeric" autocomplete="off" data-label="Initial quality"' + (S.invalid.iq ? ' aria-invalid="true"' : '') + ' value="' + esc(S.invalid.iq ? S.invalid.iq.text : S.iqValue) + '">' + noteHtml(S.invalid.iq) + '</label></div>';
    }
    h += '<div class="am-spec-f"><button type="button" class="ol-btn-2" data-act="copy-item">' + icon('copy') + ' ' + esc(t('Copy item name')) + '</button></div></div>';
    if (ings.length && hqState.unset) h += '<div class="am-note ol-r-idle hq-box call" id="hq-box"><div class="am-nh"><span class="am-nk">Got HQ materials?</span></div><p>Set them before you solve: they add starting quality, and the solver plans around it.</p><div class="am-nb"><button type="button" class="ol-btn-p" data-act="hq-max">' + esc('Use all HQ') + '</button></div></div>';
    el.innerHTML = h;
  }
  // Whether this recipe takes HQ materials and how many are set (drives the HQ prompts in panes 01 and 02).
  function hqStatus() {
    var r = S.recipe;
    if (S.mode === 'custom' || !r) return { any: false };
    var any = r.ingredients.some(function (i) { return i.hqable; });
    if (!any) return { any: false };
    if (S.iqMode === 'value') return { any: true, set: 0, unset: false, iq: S.iqValue };
    var set = S.hqMat.reduce(function (a, b) { return a + b; }, 0), iq = 0;
    if (set) { try { iq = call('settings', JSON.stringify(baseReq())).initialQuality; } catch (e) { /* ignore */ } }
    return { any: true, set: set, unset: set === 0, iq: iq };
  }
  function condNames(flag) { var o = []; for (var b = 0; b < 11; b++) if (flag >> b & 1) o.push(CS.COND_NAMES[b]); return o.join(', '); }

  // ── rendering: crafter pane ──────────────────────────────────────────────
  // Typed numbers: a value outside its limits is shown with a note beside the field and blocks Solve; the saved value stays the
  // last valid one (S.invalid holds the typed text and the note until the field is fixed).
  var STAT_LIM = { level: [1, 100], craftsmanship: [1, 9999], control: [1, 9999], cp: [1, 2000] };
  function readNumber(el, lo, hi) {
    var s = String(el.value).trim(), name = el.dataset.label || 'The value';
    if (!/^\d+$/.test(s)) return { msg: 'Type a number from ' + lo + ' to ' + hi };
    var n = +s;
    if (n > hi) return { msg: name + ' is at most ' + hi };
    if (n < lo) return { msg: name + ' is at least ' + lo };
    return { v: n };
  }
  // The solve-feeding number field behind an element: its key, its limits and where its value lives.
  function numField(el) {
    var d = el.dataset || {};
    if (d.stat) return { key: 'stat.' + S.job + '.' + d.stat, lo: STAT_LIM[d.stat][0], hi: STAT_LIM[d.stat][1], set: function (v) { stats()[d.stat] = v; } };
    if (d.custom && el.type !== 'checkbox') return { key: 'custom.' + d.custom, lo: 0, hi: 65535, set: function (v) { S.custom[d.custom] = v; } };
    if (el.id === 'targetv') return { key: 'target', lo: 0, hi: 65535, set: function (v) { S.target.value = v; } };
    if (el.id === 'iqv') return { key: 'iq', lo: 0, hi: 65535, set: function (v) { S.iqValue = v; } };
    if (d.solver === 'ssh') return { key: 'ssh', lo: 0, hi: 9, set: function (v) { S.solver.ssh = v; } };
    return null;
  }
  function noteHtml(inv) { return '<span class="field-note am-fnote" role="alert">' + esc(inv ? inv.msg : '') + '</span>'; }
  function showNote(el, msg) {
    var lab = el.closest('label') || el.parentNode, n = lab.querySelector('.field-note');
    if (!n) { n = document.createElement('span'); n.className = 'field-note am-fnote'; n.setAttribute('role', 'alert'); lab.appendChild(n); }
    n.textContent = msg || '';
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }
  function numInput(attr, k, lbl, cur, extra) {
    var f = { stat: 'stat.' + S.job + '.', custom: 'custom.' }[attr];
    var inv = S.invalid[(f || '') + k];
    return '<input class="ol-fig" type="text" inputmode="numeric" autocomplete="off" data-' + attr + '="' + k + '" data-label="' + esc(lbl) + '"' + (extra || '') + (inv ? ' aria-invalid="true"' : '') + ' value="' + esc(inv ? inv.text : cur) + '">' + noteHtml(inv);
  }
  // Fields that block Solve while their text is out of range (only the ones that feed the solve now).
  function blockedField() {
    return Object.keys(S.invalid).some(function (k) {
      if (k.indexOf('stat.') === 0) return k.split('.')[1] === String(S.job);
      if (k.indexOf('custom.') === 0) return S.mode === 'custom';
      if (k === 'target') return S.target.kind === 'custom';
      if (k === 'iq') return S.iqMode === 'value' && S.mode !== 'custom';
      return true;
    });
  }
  function setIn(el, h) { if (el && el._h !== h) { el.innerHTML = h; el._h = h; } }
  // Keeps the caret: if the focused field sits inside the pane, the same field (found by its data key or id) gets back its typed
  // text, the focus and the caret after the pane is drawn again.
  function focusSel(a) {
    var d = a.dataset || {}, tn = a.tagName;
    if (tn !== 'INPUT' && tn !== 'TEXTAREA' && tn !== 'SELECT') return '';
    var ks = ['stat', 'custom', 'macro', 'fix', 'solver', 'combo', 'flag'];
    for (var i = 0; i < ks.length; i++) if (d[ks[i]] !== undefined) return '[data-' + ks[i] + '="' + d[ks[i]] + '"]';
    return a.id ? '#' + a.id : '';
  }
  function keepFocus(pane, render) {
    var a = document.activeElement, root = $(pane), sel = '', val, s0 = null, s1 = null, text = false;
    if (root && a && a !== document.body && root.contains(a)) {
      sel = focusSel(a); text = a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.type !== 'checkbox' && a.type !== 'radio');
      if (sel) { val = a.value; try { s0 = a.selectionStart; s1 = a.selectionEnd; } catch (e) { s0 = null; } }
    }
    render();
    if (!sel) return;
    var n = (root = $(pane)) && root.querySelector(sel);
    if (!n || n === document.activeElement) return;
    if (text && n.value !== val && !(reloading && !pending[sel])) n.value = val; // a reload brings the incoming value into a field with no pending edit
    try { n.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    if (text && s0 !== null) { try { n.setSelectionRange(s0, s1); } catch (e) { /* number boxes have no caret */ } }
  }
  function renderCrafter() { keepFocus('#pane-crafter', drawCrafter); }
  function targetBoxHtml(maxQ) {
    if (S.target.kind !== 'custom') return '';
    var inv = S.invalid.target;
    return '<label class="ol-fld"><input id="targetv" class="ol-fig" type="text" inputmode="numeric" autocomplete="off" data-label="Target quality"' + (inv ? ' aria-invalid="true"' : '') + ' value="' + esc(inv ? inv.text : (S.target.value || maxQ)) + '">' + noteHtml(inv) + '</label>';
  }
  function maxQuality() {
    if (!hasRecipe()) return 0;
    try { return call('settings', JSON.stringify(baseReq())).maxQuality; } catch (e) { return 0; /* invalid recipe config */ }
  }
  function drawCrafter() {
    var el = $('#pane-crafter');
    var st = stats();
    var h = chap('II', t('Crafter stats'), '<span class="am-sumtxt" id="cf-sum"></span>');
    h += '<div class="am-body"><div class="am-cols"><div class="am-stack cf-a">';
    h += switcherHtml();
    h += '<div class="ol-seg ol-jobs" role="group" aria-label="' + esc(t('Job')) + '">' + JOBS.map(function (j, i) { return '<button type="button" data-act="job" data-v="' + i + '" aria-pressed="' + (i === S.job) + '">' + esc(j) + '</button>'; }).join('') + '</div>';
    var nf = function (lbl, k, name) { return '<label class="ol-fld"><span class="ol-lbl">' + esc(lbl) + '</span>' + numInput('stat', k, name || lbl, st[k]) + '</label>'; };
    h += '<div class="am-stats">' + nf(t('Craftsmanship'), 'craftsmanship') + nf(t('Control'), 'control') + nf('CP', 'cp') + nf(t('Job level'), 'level') + '</div>';
    var ck = function (lbl, k) { return '<label class="ol-chk"><input type="checkbox" data-flag="' + k + '"' + (st[k] ? ' checked' : '') + '> ' + esc(lbl) + '</label>'; };
    h += '<div class="am-checks">' + ck(t('Manipulation') === 'Manipulation' ? ACTIONS[15].name : t('Manipulation'), 'manipulation') + ck(ACTIONS[24].name, 'heartAndSoul') + ck(ACTIONS[28].name, 'quickInnovation') +
      '<label class="ol-chk"><input type="checkbox" id="cosmictool"' + (S.cosmicTool ? ' checked' : '') + '> Cosmic tool (Good ×1.75)</label></div>';
    h += '<div class="am-stats">' + combo('food', t('Food'), MEALS, S.food) + combo('potion', S.locale === 'en' ? 'Medicine' : t('Potion'), POTIONS, S.potion) + '</div>';
    h += '<div class="am-row"><button type="button" class="ol-btn-q" data-act="copy-cfg">' + esc(S.locale === 'en' ? 'Copy config' : t('🗐 Copy crafter config')) + '</button><button type="button" class="ol-btn-q" data-act="paste-cfg">' + esc(S.locale === 'en' ? 'Paste config' : t('📋 Paste config here to load')) + '</button>' +
      '<button type="button" class="ol-btn-q" data-act="copy-all">' + esc(t('Copy to all jobs')) + '</button></div>';
    h += '</div><div class="am-stack cf-b"><div class="am-stack"><h3 class="am-h4">Your stats with food and medicine</h3><div class="am-ledger" id="cf-eff"></div></div>';
    h += '<div class="ol-fld"><label class="ol-lbl" for="target">' + esc(t('Target quality')) + '</label><span class="ol-sel"><select id="target"></select></span><div id="cf-targetv">' + targetBoxHtml(maxQuality()) + '</div></div>';
    h += '<div class="am-checks"><label class="ol-chk"><input type="checkbox" data-solver="adversarial"' + (S.solver.adversarial ? ' checked' : '') + '> ' + esc(t('Ensure 100% reliability')) + '</label>' +
      '<label class="ol-chk"><input type="checkbox" data-solver="backload"' + (S.solver.backload ? ' checked' : '') + '> ' + esc(t('Backload progress')) + '</label>' +
      '<label class="ol-chk"><input type="checkbox" data-solver="mustReach"' + (S.solver.mustReach ? ' checked' : '') + '> ' + esc(t('Solution must reach target quality')) + '</label></div>';
    if (S.recipe && S.recipe.stellarMission != null || S.solver.ssh) h += '<label class="ol-fld"><span class="ol-lbl">' + esc(ACTIONS[31].name) + '</span>' + numInput('solver', 'ssh', ACTIONS[31].name, S.solver.ssh) + '</label>';
    h += '<div id="cf-warn" class="am-stack"></div><div id="cf-solve-slot"></div></div></div></div>';
    var cfs = $('#cf-solve'), sbar = $('#solvebar');
    if (cfs && sbar && cfs.parentNode !== sbar) sbar.appendChild(cfs); // the one Solve control survives the redraw of its pane
    el.innerHTML = h;
    refreshCrafter();
  }
  // The parts of the crafter form that follow from what was typed: boosted stats, target choices, the requirement warning, the HQ
  // reminder and the Solve block. Each is rewritten only when its text changed, so the field being typed in and a click on Solve
  // are never replaced.
  function noteBlock(role, kick, text, extra, attrs) {
    return '<div class="am-note ' + role + '"' + (attrs || '') + '><div class="am-nh"><span class="am-nk">' + esc(kick) + '</span></div><p>' + text + '</p>' + (extra ? '<div class="am-nb">' + extra + '</div>' : '') + '</div>';
  }
  // Q3 A: on a phone, once a recipe is picked, Solve (or Cancel while solving) sits in a bar fixed just above the bottom bar on the Recipe and Crafter parts;
  // everywhere else it stays in the Crafter part's own column. It is one element that moves, so there is never a second Solve button.
  function isPhone() { return window.matchMedia('(max-width: 700px)').matches; }
  function placeSolve() {
    var cf = $('#cf-solve'), bar = $('#solvebar'), slot = $('#cf-solve-slot');
    if (!cf || !bar) return;
    var onBar = isPhone() && hasRecipe();
    if (onBar && cf.parentNode !== bar) bar.appendChild(cf);
    else if (!onBar && slot && cf.parentNode !== slot) slot.appendChild(cf);
    document.body.classList.toggle('am-hasbar', onBar && S.pane !== 'rotation');
  }
  function refreshCrafter() {
    if (!$('#cf-sum')) return;
    placeSolve();
    var st = stats();
    var eff = effective(st, S.food, S.potion);
    setIn($('#cf-sum'), esc(JOBS[S.job] || '') + ' · Lv ' + fig(st.level));
    setIn($('#cf-eff'), ['Craftsmanship', 'Control', 'CP'].map(function (k, i) {
      var key = ['craftsmanship', 'control', 'cp'][i];
      return '<div class="am-line ol-r-slab"><span class="am-k">' + esc(t(k)) + '</span><span class="am-lead"></span><span class="am-v">' + fmt(eff[key]) + '</span><span class="am-w">' + (eff.plus[i] ? '+' + fig(eff.plus[i]) : 'no boost') + '</span></div>';
    }).join(''));
    var maxQ = 0, rs = null;
    if (hasRecipe()) { try { rs = call('settings', JSON.stringify(baseReq())); maxQ = rs.maxQuality; } catch (e) { /* invalid recipe config */ } }
    setIn($('#target'), !hasRecipe() ? '<option value="">Pick a ' + (S.mode === 'missions' ? 'mission' : 'recipe') + ' first</option>' : targetOptions(maxQ).map(function (o) { return '<option value="' + o[0] + '"' + (S.target.kind === o[0] ? ' selected' : '') + '>' + esc(o[1]) + (o[0] !== 'custom' ? ' · ' + fmt(o[2]) : '') + '</option>'; }).join(''));
    var w = '';
    if (rs && S.recipe && (eff.craftsmanship < S.recipe.reqCraftsmanship || eff.control < S.recipe.reqControl)) w += noteBlock('ol-r-idle', 'Stats too low', esc(t('Your stats are below the minimum requirement for this recipe.')));
    var hqs = hqStatus();
    if (hqs.unset && !S.solving) w += noteBlock('ol-r-idle hq-nudge', 'HQ materials', '<b>Using HQ materials?</b> This recipe takes them. Set them first; the solve depends on it.', '<button type="button" class="ol-btn-q" data-act="hq-goto">Set them</button>', ' data-act="hq-goto"');
    else if (hqs.set && !S.solving) w += noteBlock('ol-r-back hq-ok', 'HQ materials', hqs.set + ' HQ material' + (hqs.set > 1 ? 's' : '') + ' included' + (hqs.iq ? ' · starts at ' + fmt(hqs.iq) + ' quality' : ''));
    setIn($('#cf-warn'), w);
    var b = '';
    if (S.solving) {
      b += '<div class="am-solve"><button type="button" class="ol-btn-2 am-cancel" data-act="cancel">' + esc(t('Cancel')) + '</button><div class="am-prog" id="solve-meta"></div></div>';
    } else {
      var bad = blockedField();
      if (bad) b += noteBlock('ol-r-bad', 'Cannot solve yet', 'Fix the marked field first.', '', ' role="alert"');
      b += '<div class="am-solve"><button type="button" class="ol-seal' + (hasRecipe() && !bad ? '' : ' am-seal-off') + '" data-act="solve"' + (hasRecipe() && !bad ? '' : ' disabled aria-disabled="true"') + '>' + esc(t('Solve')) + ' <span class="ol-key">Ctrl Enter</span></button>';
      if (!hasRecipe()) b += '<span class="am-dim">Pick a recipe first.</span>';
      if (isExpert()) b += '<button type="button" class="ol-btn-q" data-act="guide">Skip to the step-by-step guide</button>';
      b += '</div>';
    }
    setIn($('#cf-solve'), b);
    if (S.solving) updateSolveMeta();
    document.body.classList.toggle('lb-charging', !!S.solving);
    renderBand();
  }
  function combo(kind, label, list, sel) {
    var c = consumable(list, sel);
    return '<div class="ol-fld combo"><label class="ol-lbl">' + esc(label) + '</label><div class="am-combo-row"><input class="am-combo" data-combo="' + kind + '" autocomplete="off" placeholder="' + esc(t('None')) + '" value="' + esc(c ? clean(c.name) + (c.hq ? ' (HQ)' : '') : '') + '">' +
      (c ? '<button type="button" class="ol-btn-q" data-act="clear-' + kind + '">Clear</button>' : '') + '</div><div class="combo-list hidden" id="list-' + kind + '"></div></div>';
  }
  function comboOpen(kind, q) {
    var list = kind === 'food' ? MEALS : POTIONS;
    var el = $('#list-' + kind);
    q = (q || '').toLowerCase();
    var items = list.filter(function (c) { return !q || clean(c.name).toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return b.ilvl - a.ilvl || (b.hq - a.hq); }).slice(0, 60);
    el.innerHTML = items.map(function (c) {
      var parts = [];
      if (c.craftMax) parts.push(t('Craftsmanship') + ' +' + c.craftRel + '% (max ' + c.craftMax + ')');
      if (c.controlMax) parts.push(t('Control') + ' +' + c.controlRel + '% (max ' + c.controlMax + ')');
      if (c.cpMax) parts.push('CP +' + c.cpRel + '% (max ' + c.cpMax + ')');
      return '<button data-act="pick-' + kind + '" data-id="' + c.id + '" data-hq="' + (c.hq ? 1 : 0) + '">' + esc(clean(c.name)) + (c.hq ? ' <b>HQ</b>' : '') + ' <small>i' + c.ilvl + ' · ' + esc(parts.join(' · ')) + '</small></button>';
    }).join('') || '<button disabled>—</button>';
    el.classList.remove('hidden');
  }

  // ── rendering: rotation pane ─────────────────────────────────────────────
  var macroOpen = false;   // the "Macro options" control is folded at rest (F1); in memory only
  var openLane = null;     // the saved or history row whose "More" is open: 'saved:<id>' or 'history:<id>'
  function renderRotation() { keepFocus('#pane-rotation', drawRotation); }
  // a note (S3, S4): a block in a state role with its words and at most one primary button
  // X11: a long note (over 110 letters of text) is folded to three lines on a phone, with a "Show all" button; the open state is kept in memory by the note's words
  var openNotes = {};
  function note(role, cls, kick, title, text, buttons) {
    var long = !!text && text.replace(/<[^>]*>/g, '').length > 110, nk = kick + '|' + (cls || ''), open = long && !!openNotes[nk];
    var more = long ? '<button type="button" class="ol-btn-q am-showall" data-act="note-more" data-nk="' + esc(nk) + '" aria-expanded="' + open + '">' + (open ? 'Show less' : 'Show all') + '</button>' : '';
    return '<div class="am-note ' + role + (cls ? ' ' + cls : '') + (long ? ' am-fold' : '') + (open ? ' am-unfolded' : '') + '"><div class="am-nh"><span class="am-nk">' + esc(kick) + '</span></div>' + (title ? '<p class="am-nt">' + title + '</p>' : '') +
      (text ? '<p class="am-nx">' + text + '</p>' : '') + (buttons || more ? '<div class="am-nb">' + (buttons || '') + more + '</div>' : '') + '</div>';
  }
  // X10: what differs between the inputs a result was solved with and the fields now, by name, at most three
  function staleChanges(res) {
    var cur; try { cur = fullReq(); } catch (e) { return []; }
    var old = res.req || {}, out = [];
    var g = function (o, k) { return k.split('.').reduce(function (a, q) { return a == null ? a : a[q]; }, o); };
    var num = function (x) { return x == null ? 'none' : fmt(x); }, onoff = function (x) { return x ? 'on' : 'off'; };
    var cons = function (list) { return function (x) { var c = x && consumable(list, { id: x[0], hq: x[1] }); return x ? (c ? clean(c.name) + (c.hq ? ' HQ' : '') : 'item ' + x[0]) : 'none'; }; };
    var hq = function (a) { a = a || []; var n = a.length; while (n > 1 && !a[n - 1]) n--; return a.slice(0, Math.max(1, n)).join('/'); };
    [['stats.craftsmanship', 'Craftsmanship', num], ['stats.control', 'Control', num], ['stats.cp', 'CP', num], ['stats.level', 'Job level', num],
      ['stats.manipulation', 'Manipulation', onoff], ['stats.heartAndSoul', 'Heart and Soul', onoff], ['stats.quickInnovation', 'Quick Innovation', onoff],
      ['food', 'Food', cons(MEALS)], ['potion', 'Medicine', cons(POTIONS)], ['hqIngredients', 'HQ materials', hq], ['initialQuality', 'Initial quality', num],
      ['targetQuality', 'Target quality', num], ['adversarial', 'Ensure 100% reliability', onoff], ['backloadProgress', 'Backload progress', onoff],
      ['mustReachTarget', 'Solution must reach target quality', onoff], ['sshCharges', 'Steady Hand charges', num],
      ['custom.rlvl', 'Recipe level', num], ['custom.jobLevel', 'Your level', num], ['custom.maxProgress', 'Progress', num], ['custom.maxQuality', 'Quality', num],
      ['custom.maxDurability', 'Durability', num], ['custom.expert', 'Expert recipe', onoff], ['custom.baseProgress', 'Progress per 100% efficiency', num],
      ['custom.baseQuality', 'Quality per 100% efficiency', num]].forEach(function (f) {
      var a = f[2](g(old, f[0])), b = f[2](g(cur, f[0]));
      if (a !== b) out.push({ k: f[1], was: a, now: b });
    });
    return out;
  }
  function staleText(res) {
    var ch = staleChanges(res);
    if (!ch.length) return esc('The macro and the figures are for the earlier settings. You can still copy the macro.');
    var more = ch.length > 3 ? ' and ' + (ch.length - 3) + ' more' : '', top = ch.slice(0, 3);
    return figs('The macro and the figures are for the earlier settings (' + top.map(function (c) { return c.k + ' ' + c.was; }).join(', ') + more + '); the fields now say ' +
      top.map(function (c) { return c.k + ' ' + c.now; }).join(', ') + more + '. You can still copy the macro.');
  }
  var btnP = function (act, label, extra) { return '<button type="button" class="ol-btn-p" data-act="' + act + '"' + (extra || '') + '>' + label + '</button>'; };
  var btn2 = function (act, label, extra) { return '<button type="button" class="ol-btn-2" data-act="' + act + '"' + (extra || '') + '>' + label + '</button>'; };
  var btnQ = function (act, label, extra) { return '<button type="button" class="ol-btn-q" data-act="' + act + '"' + (extra || '') + '>' + label + '</button>'; };
  // the verdict word at the right of the chapter head, a small state block (D11: its colour is what happened)
  function headBlock(res) {
    var role = 'ol-r-locked ol-hatch', w = 'None';
    if (S.solving) { role = 'ol-r-out'; w = 'Solving'; }
    else if (res && res.error) { role = 'ol-r-bad'; w = 'Error'; }
    else if (res && res.actions) {
      var v = res.v;
      if (res.stale) { role = 'ol-r-idle'; w = 'Old'; }
      else if (isExpert()) {
        var k = verdictKind(v, res.guideEst);
        var m = { reliable: ['ol-r-back', 'Fit'], guide: ['ol-r-idle', 'Guide'], macro: ['ol-r-idle', 'Macro'], checking: ['ol-r-out', 'Check'], none: ['ol-r-locked ol-hatch', 'None'] }[k];
        role = m[0]; w = m[1];
      } else if (!v.complete) { role = 'ol-r-bad'; w = 'Failed'; }
      else if (v.normalOk) { role = 'ol-r-back'; w = 'Reached'; }
      else { role = 'ol-r-idle'; w = 'Short'; }
    }
    return sb(role, w, '', { sm: true, w: w.length > 5 });
  }
  function drawRotation() {
    var el = $('#pane-rotation');
    var res = S.result;
    var h = chap('III', S.locale === 'en' ? 'The work' : t('Macro'), headBlock(res));
    h += '<div class="am-3">';
    if (S.solving) {
      h += note('ol-r-out', 'verdict pending solving', 'Solving', 'Working it out…', 'Raphael is searching every rotation for this recipe on this device. Hard expert recipes can take a minute offline.' +
        (isExpert() ? ' In a hurry? The step-by-step guide needs no solve.' : ''), isExpert() ? btnQ('guide', 'Start the guide now') : '');
    } else if (!res) {
      h += emptyState();
    } else if (res.error) {
      var map = { NoSolution: t('No solution'), SearchQueueCapacityExceeded: t('Search Queue Capacity Exceeded') };
      h += note('ol-r-bad', 'verdict error', t('Error'), esc(map[res.error] || res.error), res.error === 'NoSolution' ? esc(t('Try lowering target quality.')) : esc(res.error), isExpert() ? btnP('guide', 'Use the step-by-step guide') : '');
    } else h += resultView(res);
    if (!res || res.error || S.solving) h += savedDrawer();
    h += '</div>';
    el.innerHTML = h;
    renderBand();
  }
  function emptyState() { // E1: kicker, headline, one sentence, three steps, one primary, a decoration that shows nothing of the craft
    var step = function (k, ttl, sub) { return '<div class="am-step"><span class="ol-sb ol-r-slab"><b>' + k + '</b></span><div><b>' + ttl + '</b><span>' + sub + '</span></div></div>'; };
    var deco = '<svg viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="xMidYMid slice">';
    for (var r = 0; r < 6; r++) deco += '<path d="M0 ' + (50 + r * 38) + ' H400" stroke="var(--on-slab-2)" stroke-width="2" stroke-dasharray="14 12" fill="none"/>';
    for (var c = 0; c < 8; c++) deco += '<rect x="' + (30 + c * 46) + '" y="30" width="26" height="240" fill="none" stroke="var(--seal)" stroke-width="3"/>';
    deco += '</svg>';
    return '<div class="am-empty"><div class="am-empty-copy"><span class="ol-kick">Macro</span><p class="am-eh">No macro yet</p>' +
      '<p class="am-es">The Atelier finds the best macro with Raphael\'s solver, prints it ready to paste, and for expert recipes checks whether the macro holds up against every material condition. If it does not, it hands you a live step-by-step guide instead.</p>' +
      '<div class="am-steps">' + step(1, 'Pick a recipe', 'Search all jobs, or browse the crafting log.') + step(2, 'Set your stats', 'The four numbers and any food or medicine.') + step(3, 'Solve', 'Ctrl and Enter does the same.') + '</div>' +
      '<div>' + btnP('goto-search', 'Search the recipes') + '</div></div><div class="am-deco">' + deco + '<small class="am-deco-n">Decoration. It shows nothing from your craft.</small></div></div>';
  }
  // D8: the one rule for an expert recipe. Rates are fractions 0..1; the guide's figure is a lower bound.
  function verdictKind(v, guideEst) {
    if (v.reliable) return 'reliable';
    var pm = v.mc && v.mc.n ? v.mc.hits / v.mc.n : 0;
    if (guideEst == null) return 'checking';
    var pg = guideEst.pTarget;
    // Guide estimate unavailable (choice made in T4): recommend the guide if the macro rate is under 1%, otherwise the macro.
    if (pg == null) return pm < 0.01 ? 'guide' : 'macro';
    if (pm < 0.01 && pg < 0.01) return 'none';
    return pg > pm ? 'guide' : 'macro';
  }
  // the mock-up's sentences (X22): "... quality in 1% of 3,000 simulated crafts"; the guide's chance is a lower bound
  function simsText(v, rs) { return 'quality in ' + (v.mc ? Math.round(v.mc.hits / v.mc.n * 100) : 0) + '% of ' + fmt(v.mc ? v.mc.n : 0) + ' simulated crafts'; }
  function guideChance(g) { return g == null || g.pTarget == null ? null : '~' + Math.round(g.pTarget * 100) + '%'; }
  function verdictView(res) {
    var v = res.v, rs = v.rs;
    var h = '';
    if (isExpert()) {
      var kind = verdictKind(v, res.guideEst), g = res.guideEst;
      var gc = guideChance(g);
      var guideSent = 'The macro reaches ' + fmt(rs.targetQuality) + ' ' + simsText(v, rs) + '. The live guide reacts to every condition; its simulated chance is ' + (gc ? 'at least ' + gc : 'not available') + '.';
      if (kind === 'reliable') {
        h += note('ol-r-back', 'verdict reliable', 'Fit to run', 'Macro is reliable', 'It reaches ' + figs(fmt(rs.targetQuality)) + ' quality with no lucky conditions and in all ' + figs(fmt(v.mc.n)) + ' simulated crafts. Just run it.', btn2('guide', 'Guide anyway'));
      } else if (kind === 'none') {
        h += note('ol-r-idle', 'verdict pending', 'Out of reach', 'Out of reach at these stats', 'Neither the macro nor the live guide reaches ' + figs(fmt(rs.targetQuality)) +
          ' quality in simulation. Lower the target, or see below whether food and medicine change that. The guide still aims for the most quality you can get.', btnP('guide', 'Guide for best quality'));
      } else if (kind === 'checking') {
        if (!res.stale) h += note('ol-r-out', 'verdict pending', 'Guide check', 'Checking the guide', 'Estimating the live guide\'s chance. Nothing is marked until that is done.', '');
      } else if (kind === 'macro') {
        h += note('ol-r-idle', 'verdict macro', 'Best option here', 'The macro is your best option here', figs('It reaches ' + fmt(rs.targetQuality) + ' ' + simsText(v, rs) + '; the live guide ' + (gc ? 'in at least ' + gc : 'has no estimate') + '. Run the macro. The guide is there if you want it.'), btn2('guide', 'Open the guide'));
      } else if (res.dismissed || res.guideSeen) {
        h += note('ol-r-idle', 'verdict slim', 'Guide recommended', 'The step-by-step guide is recommended here.', figs(guideSent) + (res.dismissed ? ' You chose to use the macro anyway.' : ''),
          btnP('guide', lastGuide && !lastGuide.state.done ? 'Resume guide' : 'Open guide') + (res.dismissed ? '' : btnQ('use-macro', 'Use the macro anyway')));
        return h + foodView(res);
      } else {
        h += note('ol-r-idle', 'verdict guide', 'Use the guide', 'Use the step-by-step guide', figs(guideSent + ' The macro below is not recommended.'),
          btnP('guide', 'Start the guide') + btnQ('use-macro', 'Use the macro anyway'));
      }
    } else if (!v.normalOk && v.complete) {
      var tryBtn = !res.escalation && !res.stale ? btnP('try-food', 'Try food and medicine') : '';
      h += note('ol-r-idle', 'verdict pending', 'Short of the target', 'The best macro reaches ' + fig(fmt(v.quality)) + ' of ' + fig(fmt(rs.targetQuality)) + ' quality',
        'You can lower the target, or see whether food and medicine change that.' + (tryBtn ? ' This solves again with the best food, then the best food and medicine: about 40 seconds.' : ''), tryBtn);
      if (tryBtn) return h + foodView(res, true);
    }
    return h + foodView(res);
  }
  function foodView(res, noButton) {
    var h = '';
    var e = res.escalation;
    if (res.stale) return h;
    if (S.guide && !(e && (e.found || !e.done))) return '<p class="am-dim">The guide is open above. Close it to come back here; reopening resumes it.</p>'; // X23
    if (!e && !isExpert() && !res.v.reliable) {
      if (!noButton) h += note('ol-r-idle', 'food', 'Food and medicine', '', 'See whether the best food and medicine make the macro reach the target.', btnP('try-food', 'Try food and medicine'));
    } else if (e && e.found) {
      var lf = consumable(MEALS, e.found.loadout.food), lp = consumable(POTIONS, e.found.loadout.potion);
      h += note('ol-r-back', 'verdict food', 'Food fixes it', 'Food fixes it', (lf ? 'Eat ' + esc(clean(lf.name)) + ' HQ' : '') + (lp ? ' and drink ' + esc(clean(lp.name)) + ' HQ' : '') +
        ': the macro then reaches ' + figs(fmt(e.found.v.rs.targetQuality)) + ' quality with no lucky conditions' + (e.found.v.mc ? ' and in every simulated craft' : '') + '.', btnP('apply-loadout', 'Apply food and medicine'));
    } else if (e && !e.done) {
      h += note('ol-r-out', 'verdict pending', 'Trying food and medicine', 'Trying food and medicine ' + fig(e.step + '/' + e.total), 'Re-solving with the best ' + (e.step === 1 ? 'food' : 'food and medicine') + ' to see whether the macro becomes reliable.', '');
    } else if (e && e.done && e.total) {
      h += '<p class="am-dim">Checked the best food' + (e.total > 1 ? ' and medicine' : '') + (isExpert() ? ': the macro still does not become reliable.' : ': the macro still falls short of the target.') + '</p>';
    }
    return h;
  }
  // what the craft gives: the huge figure of the answer band (HQ percent, a collectable or Cosmic tier, or a failure)
  function readout(res) {
    var v = res.v, rs = v.rs, item = S.recipe, failed = !v.complete;
    if (failed) return { big: 'Fail', label: t(v.errorAt >= 0 ? 'Cannot complete synthesis.' : 'Synthesis failed').replace(/\.$/, ''), failed: true };
    if (cosmicInfo() && cosmicInfo().tiers) {
      var ct = cosmicInfo().tiers.filter(function (q) { return v.quality >= q; }).length;
      return { big: 'T' + ct, label: 'Cosmic tier ' + ct + ' of 3' };
    }
    if (item && item.alwaysCollectable) {
      var tier = v.quality >= Math.floor(rs.maxQuality * 95 / 100) ? 3 : v.quality >= Math.floor(rs.maxQuality * 75 / 100) ? 2 : v.quality >= Math.floor(rs.maxQuality * 55 / 100) ? 1 : 0;
      return { big: 'T' + tier, label: t('Tier {tier} collectable', { tier: tier }) };
    }
    return { big: B.hq_percentage(v.quality, rs.maxQuality) + '%', label: 'HQ' };
  }
  function lastStepOf(v) { var rs = v.rs; return v.steps.filter(function (s) { return !s.error; }).pop() || { progress: 0, quality: 0, durability: rs.maxDurability, cp: rs.maxCp }; }
  function resultView(res) {
    var v = res.v, rs = v.rs, h = '';
    if (res.stale) h += note('ol-r-idle', 'verdict pending stale', 'Out of date', 'Settings changed since this solve. Solve again.', staleText(res), btnP('solve', 'Solve again'));
    var ci = cosmicInfo();
    if (ci && ci.tiers && !res.stale) { // X24: which Cosmic tier the quality reached, against the three thresholds
      var ct = ci.tiers.filter(function (q) { return v.quality >= q; }).length;
      h += note(ct ? 'ol-r-back' : 'ol-r-idle', 'verdict cosmic', 'Cosmic tier', ct ? 'Tier ' + ct + ' of 3 reached' : 'No Cosmic tier reached', 'Quality ' + fig(fmt(v.quality)) + ' against the tiers ' + figs(ci.tiers.map(function (q, i) { return fmt(q) + (ci.pct ? ' (' + ci.pct[i] + '%)' : ''); }).join(', ')) + '.', '');
    }
    h += verdictView(res);
    var vk = isExpert() ? verdictKind(v, res.guideEst) : '';
    var rec = !isExpert() || vk === 'reliable' || vk === 'macro' || vk === 'checking' || res.dismissed;
    var flag = rec ? '' : '<span class="am-old-mark ribbon-flag">Not recommended · shown for comparison</span>';
    var last = lastStepOf(v);
    var body = '<div class="am-gauges gauges">' + gauge('progress', t('Progress'), last.progress, rs.maxProgress) + gauge('quality', t('Quality'), v.quality, rs.maxQuality, rs.targetQuality) +
      gauge('durability', t('Durability'), last.durability, rs.maxDurability) + gauge('cp', 'CP', last.cp, rs.maxCp) +
      '<p class="am-assume">' + figs(t(rs.adversarial ? 'Calculated assuming worst possible sequence of conditions' : 'Calculated assuming Normal conditon on every step').replace('conditon', 'condition') +
      ' · ' + t('{steps} steps, {duration} seconds', { steps: res.actions.length, duration: macroSeconds(res.actions) }) +
      (res.fromHistory ? ' · ' + t('Loaded from saved rotations') : (res.duration ? ' · ' + (S.locale === 'en' ? 'Elapsed time: ' + res.duration.toFixed(2) + ' s' : t('Elapsed time: {dur:.2}s', { dur: res.duration.toFixed(2) })) : ''))) + '</p></div>';
    body += loomView(res);
    h += '<div class="am-3cols rot-grid"><div class="am-a am-stack rot-main muted-wrap' + (rec ? '' : ' not-rec') + '">' + body + '</div>' +
      '<div class="am-b am-stack rot-side"><div class="am-stack muted-wrap' + (rec ? '' : ' not-rec') + '">' + flag + macroView(res, rec) + '</div></div></div>' + savedDrawer();
    return h;
  }
  function macroSeconds(actions) { return actions.reduce(function (a, i) { return a + ACTIONS[i].wait + (S.macro.includeDelay ? S.macro.extraDelay : 0); }, 0); }
  function gauge(cls, label, v, max, tick) {
    var pct = max ? Math.min(100, v / max * 100) : 0;
    var over = v > max ? ' <small>(+' + fmt(v - max) + ')</small>' : '';
    var hue = { progress: 'am-kp', quality: 'am-kq', durability: 'am-kd', cp: 'am-kc' }[cls];
    return '<div class="am-g gauge g-' + cls + ' ' + hue + '"><span class="am-gl">' + esc(label) + '</span><div class="am-gt track"><i class="fill" style="width:' + pct.toFixed(1) + '%"></i>' +
      (tick && tick < max ? '<b class="tick" style="left:' + (tick / max * 100).toFixed(1) + '%" title="target ' + fmt(tick) + '"></b>' : '') + '</div><span class="am-gv">' + fmt(Math.min(v, max)) + ' / ' + fmt(max) + over + '</span></div>';
  }
  var THREADS = [['iq', 'Inner Quiet', 'var(--cochineal)'], ['inno', 'Innovation', 'var(--cochineal)'], ['gs', 'Great Strides', 'var(--madder)'],
    ['vene', 'Veneration', 'var(--weld)'], ['mume', 'Muscle Memory', 'var(--weld)'], ['wn', 'Waste Not', 'var(--woad)'], ['manip', 'Manipulation', 'var(--verdigris)'],
    ['tp', 'Trained Perf.', 'var(--verdigris)'], ['ssh', 'Steady Hand', 'var(--woad)']];
  var COLW = 44; // one loom column per action (px)
  var TILEHUE = { P: 'am-kp', Q: 'am-kq', R: 'am-kd', B: 'am-kc', O: 'am-ko' };
  function tileHtml(key, name, kind, bad, big) {
    var url = iconUrl(EN_NAME[key] || '', S.job);
    return '<div class="tile am-tile ' + kind + ' ' + (TILEHUE[kind] || 'am-ko') + (bad ? ' bad am-bad' : '') + (url ? ' icon' : '') + (big ? ' big' : '') + '" title="' + esc(name) + '">' +
      (url ? '<img src="' + url + '" alt="" draggable="false">' : esc(ABBR[key] || key.slice(0, 3))) + '</div>';
  }
  function loomView(res) {
    var v = res.v, rs = v.rs;
    var gst = v.gst || guideSettings(rs, res.req);
    var s = CS.initialState(gst);
    var cols = [], prog = [0], qual = [rs.initialQuality || 0], dur = [rs.maxDurability];
    for (var i = 0; i < res.actions.length; i++) {
      var key = engineKey(res.actions[i]);
      var a = A[key];
      var before = s;
      var bad = !a || !!CS.whyNot(a, s, gst) || (v.errorAt === i);
      if (a && !bad) { s = CS.apply(a, s, gst, true); s.cond = COND.Normal; }
      var step = v.steps[i], ok = step && !step.error && step.progress != null;
      prog.push(ok ? step.progress : prog[prog.length - 1]); qual.push(ok ? (step.quality || 0) + (rs.initialQuality || 0) : qual[qual.length - 1]);
      dur.push(ok ? step.durability : dur[dur.length - 1]);
      cols.push({ key: key, name: ACTIONS[res.actions[i]].name, kind: a ? (a.kind === 'PQ' ? 'P' : a.kind) : 'O', before: before, bad: bad });
    }
    var used = THREADS.filter(function (th) { return cols.some(function (c) { return c.before[th[0]] > 0; }); });
    var n = used.length;
    var h = '<div class="loom-wrap am-loomw" tabindex="0" aria-label="The rotation, one column per step"><div class="loom am-loom" style="--threads:' + n + ';--colw:' + COLW + 'px">';
    h += '<div class="loom-row"><div class="loom-labels"><span>Step</span><span>' + esc(S.locale === 'en' ? 'Action' : t('Actions')) + '</span><span>Name</span>' + used.map(function (th) { return '<span style="color:' + th[2] + '">' + th[1] + '</span>'; }).join('') + '</div>';
    cols.forEach(function (c, ci) {
      h += '<div class="col"><span class="ix ol-fig">' + (ci + 1) + '</span>' + tileHtml(c.key, c.name, c.kind, c.bad) + '<span class="nm"><span>' + esc(c.name) + '</span></span>';
      used.forEach(function (th) {
        var on = c.before[th[0]] > 0;
        var prevOn = ci > 0 && cols[ci - 1].before[th[0]] > 0, nextOn = ci < cols.length - 1 && cols[ci + 1].before[th[0]] > 0;
        h += '<span class="thread' + (on ? ' on' + (prevOn ? '' : ' first') + (nextOn ? '' : ' last') : '') + '" style="--c:' + th[2] + '">' + (on && th[0] === 'iq' ? '<b>' + c.before.iq + '</b>' : '') + '</span>';
      });
      h += '</div>';
    });
    h += '</div>' + chartRow(cols, prog, qual, dur, rs) + '</div></div>';
    return h;
  }
  // Progress and quality after every step, on the same columns as the actions above (state before step 1 at the left edge).
  function chartRow(cols, prog, qual, dur, rs) {
    var W = cols.length * COLW, H = 190, pad = 10, ph = H - 2 * pad;
    var x = function (i) { return i === 0 ? 2 : (i - 1) * COLW + COLW / 2; };
    var y = function (val, max) { return pad + ph - Math.min(1, max ? val / max : 0) * ph; };
    var line = function (arr, max) { return arr.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v, max).toFixed(1); }).join(' '); };
    var g = '';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (f) { g += '<line class="grid' + (f === 1 ? ' top' : '') + '" x1="0" x2="' + W + '" y1="' + (pad + ph - f * ph) + '" y2="' + (pad + ph - f * ph) + '"/>'; });
    cols.forEach(function (c, i) { g += '<line class="vgrid" x1="' + (i * COLW) + '" x2="' + (i * COLW) + '" y1="' + pad + '" y2="' + (pad + ph) + '"/>'; });
    if (rs.targetQuality && rs.targetQuality < rs.maxQuality) g += '<line class="target" x1="0" x2="' + W + '" y1="' + y(rs.targetQuality, rs.maxQuality) + '" y2="' + y(rs.targetQuality, rs.maxQuality) + '"/>';
    g += '<polyline class="l-dur" points="' + line(dur, rs.maxDurability) + '"/>';
    g += '<polygon class="a-qual" points="' + x(0) + ',' + (pad + ph) + ' ' + line(qual, rs.maxQuality) + ' ' + x(qual.length - 1) + ',' + (pad + ph) + '"/>';
    g += '<polyline class="l-prog" points="' + line(prog, rs.maxProgress) + '"/><polyline class="l-qual" points="' + line(qual, rs.maxQuality) + '"/>';
    for (var i = 1; i < prog.length; i++) { // N15: no dots on the lines (the mock-up draws none); each step's figures stay as the tooltip on its column
      var tip = (i) + '. ' + cols[i - 1].name + ' — ' + t('Progress') + ' ' + fmt(prog[i]) + ' / ' + fmt(rs.maxProgress) + ' · ' + t('Quality') + ' ' + fmt(qual[i]) + ' / ' + fmt(rs.maxQuality) + ' · ' + t('Durability') + ' ' + dur[i];
      g += '<g class="pt"><title>' + esc(tip) + '</title><rect x="' + ((i - 1) * COLW) + '" y="0" width="' + COLW + '" height="' + H + '" fill="transparent"/></g>';
    }
    var lab = function (f, txt) { return '<span style="top:' + (pad + ph - f * ph) + 'px">' + txt + '</span>'; };
    return '<div class="loom-row chart"><div class="loom-labels chart-labels" style="height:' + H + 'px"><div class="yax">' + lab(1, '100%') + lab(0.5, '50%') + lab(0, '0') + '</div></div>' +
      '<svg class="chart-svg am-graph" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t('Progress') + ' / ' + t('Quality')) + '">' + g + '</svg></div>' +
      '<div class="am-legend"><span class="am-kp"><i></i>' + esc(t('Progress')) + '</span><span class="am-kq"><i></i>' + esc(t('Quality')) + '</span><span class="am-kd"><i></i>' + esc(t('Durability')) + '</span><span>Dashed line: target</span></div>';
  }
  function macroOptionsSummary() {
    var m = S.macro, on = function (b) { return b ? 'on' : 'off'; };
    return figs('Split ' + on(m.splitMacro) + ' · Delay ' + on(m.includeDelay) + (m.includeDelay ? ', ' + m.extraDelay + ' s extra' : '') + ' · Notification ' + on(m.notificationEnabled) + ' · Intro ' + on(m.introEnabled));
  }
  function macroOptionsForm() {
    var m = S.macro;
    var ck = function (k, lbl) { return '<label class="ol-chk"><input type="checkbox" data-macro="' + k + '"' + (m[k] ? ' checked' : '') + '> ' + esc(t(lbl)) + '</label>'; };
    var nf = function (k, lbl, lo, hi) { return '<label class="ol-fld"><span class="ol-lbl">' + esc(lbl) + '</span><input class="ol-fig" type="number" min="' + lo + '" max="' + hi + '" data-macro="' + k + '" value="' + m[k] + '"></label>'; };
    var tf = function (k, lbl) { return '<label class="ol-fld"><span class="ol-lbl">' + esc(lbl) + '</span><input data-macro="' + k + '" value="' + esc(m[k]) + '"></label>'; };
    var h = '<div class="macro-cfg am-stack am-optform">' + '<div class="am-checks">' + ck('splitMacro', 'Split macro') + ck('includeDelay', 'Include delay') + ck('notificationEnabled', 'End-of-macro notification') + ck('introEnabled', 'Macro lock / intro') + '</div>';
    if (m.includeDelay) h += nf('extraDelay', t('Extra delay'), 0, 9);
    if (m.notificationEnabled) {
      h += '<div class="am-checks">' + ck('defaultNotification', 'Use default notification') + ck('avoidSingleActionMacro', 'Avoid single-action macros') + '</div>';
      if (m.defaultNotification) h += nf('notificationSound', 'Sound <se.N>', 1, 16);
      else {
        h += tf('customNotificationFormat', t('Use custom notification format')) + ck('differentLastNotification', 'Use different format for last notification');
        if (m.differentLastNotification) h += tf('customLastNotificationFormat', 'Last notification format');
      }
    }
    if (m.introEnabled) h += ck('defaultIntro', 'Use default intro') + (m.defaultIntro ? '' : tf('customIntroFormat', t('Use custom intro format')));
    if (m.notificationEnabled && !m.defaultNotification || m.introEnabled && !m.defaultIntro) h += '<p class="am-hint">Placeholders: {index} {max_index} {item_name} {food} {potion} {craftsmanship} {control} {cp} {level}</p>';
    return h + '</div>';
  }
  function macroView(res, rec) {
    var m = S.macro;
    var st = stats();
    var f = consumable(MEALS, S.food), p = consumable(POTIONS, S.potion);
    var cfg = Object.assign({}, m, { itemName: S.recipe ? clean(S.recipe.name) : '', foodName: f ? clean(f.name) : t('None'), potionName: p ? clean(p.name) : t('None'),
      craftsmanship: st.craftsmanship, control: st.control, cp: st.cp, level: st.level });
    var cards = [];
    try { cards = call('macros', JSON.stringify(cfg), Uint32Array.from(res.actions), S.locale); } catch (e) { /* config error shows nothing */ }
    var N = cards.length, old = res.stale ? '<span class="am-old-w">For the earlier settings</span>' : (!rec ? '<span class="am-old-w">Not recommended</span>' : '');
    var cpy = function (i, label, cls) { return '<button type="button" class="' + cls + ' copy" data-act="copy-macro" data-i="' + i + '">' + label + '</button>'; };
    var h = '<div class="am-cards cards">' + cards.map(function (c, i) {
      var lines = c.text.split('\n').length;
      return '<article class="card am-card' + (res.stale ? ' am-old' : '') + '"><div class="card-h am-card-h"><b>Card ' + (i + 1) + ' of ' + N + '</b><span class="am-card-m">' + fig(lines) + ' lines · ' + fig(c.duration) + ' s</span></div><pre id="mc' + i + '">' + esc(c.text) + '</pre>' +
        '<div class="am-card-f">' + cpy(i, icon('copy') + ' Copy card ' + (i + 1), res.stale ? 'ol-btn-2' : 'ol-btn-p') + old + '</div></article>';
    }).join('') + '</div>';
    // the phone's rows: Copy at rest, the text one tap away (Q2 A)
    h += '<div class="am-mrows">' + cards.map(function (c, i) {
      var lines = c.text.split('\n').length, open = openLane === 'card:' + i;
      return '<div class="am-mrow ol-r-slab' + (open ? ' am-open' : '') + '"><div class="am-mr-in"><span class="ol-sb ol-r-slab ol-sm"><b>' + (i + 1) + '</b></span><div class="am-mr-t"><b>Card ' + (i + 1) + ' of ' + N + '</b><span>' + fig(lines) + ' lines · ' + fig(c.duration) + ' s' + (res.stale ? ' · for the earlier settings' : !rec ? ' · not recommended' : '') + '</span></div>' +
        cpy(i, 'Copy', res.stale ? 'ol-btn-2' : 'ol-btn-p') + '<button type="button" class="ol-btn-2 am-more am-opener' + (open ? ' am-is-open' : '') + '" data-act="more" data-id="card:' + i + '" aria-label="' + (open ? 'Hide' : 'Show') + ' the text of card ' + (i + 1) + '" aria-expanded="' + open + '">' + icon('chev') + '</button></div>' +
        (open ? '<pre>' + esc(c.text) + '</pre>' : '') + '</div>';
    }).join('') + '</div>';
    h += '<div class="am-opt"><button type="button" class="ol-btn-2" data-act="macro-opts" aria-expanded="' + macroOpen + '">Macro options ' + icon('chev') + '</button><span class="am-optv">' + macroOptionsSummary() + '</span>' +
      btn2('save', icon('save') + ' Save this macro') + '</div>' + (macroOpen ? macroOptionsForm() : '');
    return h;
  }
  function savedDrawer() {
    var tot = S.saved.length + S.history.length;
    var lane = function (r, kind) {
      var key = kind + ':' + r.id, open = openLane === key, nm = r.name || 'Macro', st = r.stats || {};
      var drawer = open ? '<div class="am-drawer"><dl class="am-dl"><div><dt>Recipe</dt><dd>' + esc(nm) + (r.job != null ? ' (' + esc(jobName(r.job)) + ')' : '') + '</dd></div>' +
        (st.craftsmanship ? '<div><dt>Stats</dt><dd>' + figs('Craftsmanship ' + st.craftsmanship + ' · Control ' + st.control + ' · CP ' + st.cp) + '</dd></div>' : '') +
        '<div><dt>Food and medicine</dt><dd>' + esc([consumable(MEALS, r.food), consumable(POTIONS, r.potion)].filter(Boolean).map(function (c) { return clean(c.name); }).join(', ') || 'None') + '</dd></div>' +
        '<div><dt>Load puts back</dt><dd>' + esc({ rotation: 'The rotation only', rotationRecipe: 'The rotation and the recipe', rotationRecipeConsumables: 'The rotation, the recipe, the food and the medicine' }[S.savedCfg.op] || 'The rotation only') + ' (change this in Atelier settings)</dd></div></dl>' +
        '<div class="am-cf"><span>Remove this ' + (kind === 'saved' ? 'saved macro' : 'history entry') + '? It cannot be undone.</span><button type="button" class="ol-btn-2 am-rm" data-act="del-' + kind + '" data-id="' + esc(r.id) + '">Remove</button>' +
        btnQ('more', 'Keep it', ' data-id="' + esc(key) + '"') + '</div></div>' : '';
      return '<div class="am-lane ol-r-slab' + (open ? ' am-opened' : '') + '">' + sb('ol-r-slab' + (kind === 'saved' ? '' : ' ol-outline'), kind === 'saved' ? 'Saved' : 'Past', '', { w: true }) +
        '<div class="am-who"><span class="am-nm">' + esc(nm) + '</span><span class="am-facts">' + esc(JOB_CODES[r.job] || '') + ' · ' + figs((r.actions || []).length + ' steps') + '</span></div><div class="am-mid"></div>' +
        '<span class="am-ans">' + (r.duration ? fig(r.duration.toFixed(1)) + ' s' : '') + '</span><div class="am-acts"><button type="button" class="ol-btn-p" data-act="load-' + kind + '" data-id="' + esc(r.id) + '">' + esc(t('Load')) + '</button>' +
        '<button type="button" class="ol-btn-2 am-more" data-act="more" data-id="' + esc(key) + '" aria-label="More for ' + esc(nm) + '" aria-expanded="' + open + '">' + icon('dots') + '</button></div>' + drawer + '</div>';
    };
    var rows = S.saved.map(function (r) { return lane(r, 'saved'); }).concat(S.history.map(function (r) { return lane(r, 'history'); }));
    return '<details class="drawer am-saved"' + (savedOpen ? ' open' : '') + '><summary class="ol-btn-2">' + esc(t('Saved macros & solve history')) + ' · ' + fig(tot) + '</summary><div class="am-stack"><p class="am-hint">' +
      figs(S.saved.length + ' saved · ' + S.history.length + ' in history on this device (up to ' + S.savedCfg.maxHistory + ').') + (S.history.length >= S.savedCfg.maxHistory ? ' ' + esc(t('⚠ Oldest rotations will be lost on next solve')).replace('⚠ ', '') : '') + '</p>' +
      (rows.length ? '<div class="am-lanes">' + rows.join('') + '</div>' : '<div class="am-eline"><span>' + esc(t('No saved macros')) + '. ' + esc(t('No solve history')) + '.</span></div>') + '</div></details>';
  }
  var savedOpen = false;
  function loadRotation(r) {
    if (S.savedCfg.op !== 'rotation') {
      if (r.custom) { S.mode = 'custom'; S.custom = Object.assign({}, r.custom); }
      else if (r.recipeId) { S.mode = 'recipes'; selectRecipe(r.recipeId); }
      S.job = r.job;
      if (S.savedCfg.op === 'rotationRecipeConsumables') { S.food = r.food; S.potion = r.potion; }
    }
    persist();
    renderAll();
    try { showResult(fullReq(), r.actions, r.duration || 0, true); } catch (e) { toast(e.message); }
  }

  // ── live guide ───────────────────────────────────────────────────────────
  var lastGuide = null; // the guide you closed, so reopening resumes it
  function openGuide() {
    if (!hasRecipe()) return;
    var req, rs;
    try { req = fullReq(); } catch (e) { toast(e.message); return; }
    if (lastGuide && lastGuide.key === solveKey(req) && !lastGuide.state.done) {
      S.guide = lastGuide; lastGuide = null;
      renderRotation(); showGuidePanel(); guideThink(); return;
    }
    try { req = fullReq(); rs = call('settings', JSON.stringify(req)); } catch (e) { toast(e.message); return; }
    var gst = guideSettings(rs, req);
    var c = cosmicInfo();
    S.guide = { key: solveKey(req), req: req, rs: rs, st: gst, target: rs.targetQuality || 1, lower: c && c.tiers ? c.tiers.filter(function (x) { return x < rs.targetQuality; }) : [],
      state: CS.initialState(gst), history: [], rec: null, chosen: null, thinking: false, mmEndsAt: 0, budget: { ssh: gst.sshCharges, mm: gst.mmCharges } };
    renderRotation(); showGuidePanel();
    guideThink();
  }
  // The guide opens inside the workbook, between the top row and the Macro section, and scrolls into view.
  function showGuidePanel() {
    var el = $('#guide');
    el.classList.remove('hidden');
    if (window.matchMedia('(max-width: 700px)').matches) setPane('rotation');
    if (isPhone()) landOnGuide();
    else requestAnimationFrame(function () { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  }
  function closeGuide() {
    if (S.guide) { S.guide.thinking = false; lastGuide = S.guide; }
    S.guide = null; $('#guide').classList.add('hidden');
    if (S.result && !S.result.error) { S.result.guideSeen = true; renderRotation(); }
  }
  function syncMm(s) { var g = S.guide; if (!g.mmEndsAt) { s.mm = 0; return s; } var left = (g.mmEndsAt - Date.now()) / 1000; s.mm = left > 0 ? Math.max(1, Math.round(left / S.mmSecPerStep)) : 0; if (left <= 0) g.mmEndsAt = 0; return s; }
  function guideThink() {
    var g = S.guide;
    if (!g) return;
    if (g.state.done) { g.rec = null; g.thinking = false; renderGuide(); landOnGuide(); return; }
    g.thinking = true; renderGuide();
    var s = syncMm(CS.copyState(g.state));
    var st = Object.assign({}, g.st, { condModel: S.condModel });
    guideAsk(s, st, { target: g.target, lowerTiers: g.lower, timeMs: S.guideMs, seed: 1 + g.history.length }).then(function (r) {
      if (S.guide !== g) return;
      g.thinking = false;
      if (r.ok) g.rec = { action: r.r.action == null ? null : CS.ACTIONS[r.r.action], reason: r.r.reason, estimate: r.r.estimate, ms: r.r.ms };
      else { var q = CS.recommend(s, st, { target: g.target, timeMs: 0 }); g.rec = { action: q.action, reason: q.reason, estimate: null, fallback: true }; }
      g.chosen = null;
      renderGuide(); landOnGuide();
    });
  }
  function guideReport(cond, ok) {
    var g = S.guide;
    if (!g || g.state.done || g.thinking) return;
    var a = g.chosen || (g.rec && g.rec.action);
    if (!a) return;
    var s = syncMm(CS.copyState(g.state));
    var why = CS.whyNot(a, s, g.st);
    if (why) { toast(a.name + ': ' + why); return; }
    var n = CS.apply(a, s, g.st, CS.successRate(a, s) >= 100 ? true : ok !== false);
    if (!n.done) n.cond = (a.step || a === A.CarefulObservation) ? cond : s.cond;
    if (a === A.MaterialMiracle) g.mmEndsAt = Date.now() + 43000;
    g.history.push({ state: g.state, action: a.id, ok: n.lastOk, cond: n.cond, pg: n.lastPg, qg: n.lastQg });
    delete n.lastPg; delete n.lastQg; delete n.lastOk;
    g.state = n; g.chosen = null;
    guideThink();
  }
  function guideUndo() { var g = S.guide; if (!g || !g.history.length) return; g.state = g.history.pop().state; guideThink(); }
  function renderGuide() { keepFocus('#guide', drawGuide); }
  function condHue(c) { return c === 1 ? 'var(--back)' : c === 2 ? 'var(--out)' : c === 3 ? 'var(--bad)' : 'var(--ink-3)'; }
  function drawGuide() {
    var g = S.guide, el = $('#guide');
    if (!g) return;
    var s = g.state, st = g.st;
    var a = g.chosen || (g.rec && g.rec.action);
    var h = '<div class="am-guide-top guide-top"><h3 class="am-h3">' + esc(S.recipe ? clean(S.recipe.name) : 'Custom recipe') + ' · step-by-step</h3><div class="am-row">' +
      '<button type="button" class="ol-btn-2" data-act="g-undo"' + (g.history.length ? '' : ' disabled') + '>Undo <span class="ol-lbl am-undo-key">U</span></button><button type="button" class="ol-btn-2" data-act="g-restart">Restart</button>' +
      '<button type="button" class="ol-btn-2 close" data-act="g-close">' + icon('back') + ' Back to the workbook <span class="ol-lbl">Esc</span></button></div></div><div class="am-guide-cols guide-grid"><div class="am-stack">';
    if (s.done) {
      var hit = s.done === 1 && s.quality >= g.target;
      h += '<div class="call am-call ' + (hit ? 'ol-r-back' : s.done === 1 ? 'ol-r-idle' : 'ol-r-bad') + '"><div><span class="what am-what">' + (s.done === 1 ? 'Craft complete' : 'Craft failed') + '</span><div class="act am-act">' +
        (s.done === 1 ? (hit ? 'Target reached' : 'Completed') : 'Failed') + '</div><div class="why am-why">Quality ' + figs(fmt(s.quality)) + ' / target ' + figs(fmt(g.target)) + '</div><div class="am-nb">' + btnP('g-restart', 'Next craft') + '</div></div></div>';
    } else {
      h += '<div class="call am-call ol-r-idle' + (g.thinking ? ' thinking' : '') + '" aria-live="polite">' + (a ? tileHtml(a.key, a.name, a.kind === 'PQ' ? 'P' : (a.kind || 'O'), false, true) : '<span class="am-tile am-ko am-big"></span>') +
        '<div><span class="what am-what">' + (g.chosen ? 'You chose' : g.thinking ? 'Thinking…' : 'Do this next') + '</span><div class="act am-act">' + esc(a ? a.name : '…') + '</div>';
      if (g.rec && !g.chosen && !g.thinking) {
        h += '<div class="why am-why">' + esc(g.rec.reason || '') + '</div>';
        if (g.rec.estimate) h += '<div class="est am-est">' + figs(g.rec.estimate.pTarget >= 0.01 ? 'Simulated chance to reach the target: at least ~' + Math.round(g.rec.estimate.pTarget * 100) + '% · ' + fmt(g.rec.estimate.n) + ' sims' : 'Target out of reach in simulation; aiming for the most quality · ' + fmt(g.rec.estimate.n) + ' sims') + '</div>';
        if (g.rec.fallback) h += '<div class="est am-est">Quick heuristic (search skipped).</div>';
      }
      h += '</div></div>';
      if (a && !g.thinking) h += guideOrbs(a, s, st);
      h += '<div class="am-row"><button type="button" class="ol-btn-2" data-act="g-other">I used a different action…</button>' + (g.chosen ? '<button type="button" class="ol-btn-q" data-act="g-back">Back to the recommendation</button>' : '') + '</div>';
      if (g.otherOpen) h += '<div class="am-chips chips">' + CS.ACTIONS.map(function (x) { var why = CS.whyNot(x, syncMm(CS.copyState(s)), st); var u = iconUrl(EN_NAME[x.key] || '', S.job); return '<button type="button" class="ol-btn-2" data-act="g-pick" data-v="' + x.id + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + '>' + (u ? '<img class="mini" src="' + u + '" alt="">' : '') + esc(x.name) + '</button>'; }).join('') + '</div>';
    }
    h += '</div><div class="am-stack"><div class="am-gauges gauges one">' + gauge('progress', t('Progress'), s.progress, st.maxProgress) + gauge('quality', t('Quality'), s.quality, st.maxQuality, g.target) +
      gauge('durability', t('Durability'), s.durability, st.maxDurability) + gauge('cp', 'CP', s.cp, st.maxCp) + '</div>' +
      '<div class="am-row"><span class="am-h4">Condition</span><span class="am-orb"><i style="--k:' + condHue(s.cond) + '"></i>' + CS.COND_NAMES[s.cond] + '</span><span class="am-h4">Step</span>' + fig(s.step) + '</div>' +
      '<div class="am-chips chips" data-buffs>' + guideBuffs(s) + '</div>' +
      '<div class="am-row"><details class="drawer am-fixd"><summary class="ol-btn-q">Correct the state</summary><div class="am-stack">' + correctForm(s, st) + '</div></details>' +
      '<details class="drawer am-histd"><summary class="ol-btn-q">History · ' + g.history.length + '</summary><div class="hist am-stack"><ol>' + g.history.map(function (x) {
        return '<li>' + esc(CS.ACTIONS[x.action].name) + (x.ok === false ? ' <b class="am-failed">failed</b>' : '') + (x.pg ? ' ' + figs('+' + fmt(x.pg)) + ' P' : '') + (x.qg ? ' ' + figs('+' + fmt(x.qg)) + ' Q' : '') + ' → ' + CS.COND_NAMES[x.cond] + '</li>';
      }).join('') + '</ol></div></details></div></div></div>';
    el.innerHTML = h;
  }
  function guideOrbs(a, s, st) {
    var risky = CS.successRate(a, s) < 100;
    var after = CS.apply(a, syncMm(CS.copyState(s)), st, true);
    var orb = function (c, ok, likely, label, key) {
      var pressed = ok && (likely || c === s.cond); // X23: the button of the current condition, or the one Enter takes, is marked chosen
      return '<button type="button" class="am-orb orb' + (likely ? ' am-likely likely' : '') + (ok ? '' : ' fail') + ' c' + c + '" aria-pressed="' + pressed + '" data-act="g-cond" data-v="' + c + '" data-ok="' + (ok ? 1 : 0) + '"><i style="--k:' + condHue(c) + '"></i><span class="n">' + label + '</span><span class="ol-lbl">' + key + '</span></button>';
    };
    if (after.done === 1 && !risky) return '<div class="am-orbs orbs">' + orb(0, true, true, 'Done, craft complete', 'Enter') + '</div>';
    if (!a.step && a !== A.CarefulObservation) return '<div class="am-orbs orbs">' + orb(s.cond, true, true, 'Done (condition unchanged)', 'Enter') + '</div>';
    var forced = CS.COND_MODELS.teamcraft.forced(s.cond);
    if (forced !== CS.COND_MODELS.craftimizer.forced(s.cond)) forced = -1;
    var opts = CS.possibleNextConditions(after, Object.assign({}, st, { condModel: 'teamcraft' }), true);
    if (S.guide.mmEndsAt || after.mm > 0) CS.MM_CONDS.forEach(function (x) { if (opts.indexOf(x) < 0) opts.push(x); });
    opts.sort(function (x, y) { return x - y; });
    var row = function (ok) {
      return '<div class="am-orbs orbs">' + opts.map(function (c) { return orb(c, ok, ok && c === forced, (ok ? '' : '✗ ') + CS.COND_NAMES[c], (ok ? '' : '⇧') + COND_KEYS[c].toUpperCase()); }).join('') + '</div>';
    };
    return '<h3 class="am-h4">' + (risky ? 'If it succeeded, the new condition is' : 'After using it in game, the new condition is') + '</h3>' + row(true) + (risky ? '<h3 class="am-h4">If it failed</h3>' + row(false) : '');
  }
  function guideBuffs(s) {
    var b = [];
    if (s.iq) b.push('Inner Quiet ' + s.iq); if (s.inno) b.push('Innovation ' + s.inno); if (s.vene) b.push('Veneration ' + s.vene); if (s.gs) b.push('Great Strides ' + s.gs);
    if (s.wn) b.push('Waste Not ' + s.wn); if (s.manip) b.push('Manipulation ' + s.manip); if (s.mume) b.push('Muscle Memory ' + s.mume); if (s.ssh) b.push('Steady Hand ' + s.ssh);
    if (s.exped) b.push('Expedience'); if (s.hs) b.push('Heart and Soul'); if (s.tp) b.push('Trained Perfection');
    var g = S.guide;
    if (g.mmEndsAt > Date.now()) b.push('Material Miracle ~' + Math.ceil((g.mmEndsAt - Date.now()) / 1000) + ' s');
    if (s.sshCharges) b.push('SSH charges ' + s.sshCharges); if (s.mmCharges) b.push('MM charges ' + s.mmCharges);
    return b.length ? b.map(function (x) { return '<span class="am-chip chip">' + figs(x) + '</span>'; }).join('') : '<span class="am-dim">No active effects</span>';
  }
  function correctForm(s, st) {
    var f = function (lbl, k, max) { return '<label class="ol-fld"><span class="ol-lbl">' + lbl + '</span><input class="ol-fig" type="number" data-fix="' + k + '" min="0" max="' + max + '" value="' + s[k] + '"></label>'; };
    return '<div class="am-stats">' + f('Progress', 'progress', st.maxProgress) + f('Quality', 'quality', st.maxQuality * 2) + f('Durability', 'durability', st.maxDurability) + f('CP', 'cp', st.maxCp) +
      f('Inner Quiet', 'iq', 10) + f('Innovation', 'inno', 6) + f('Great Strides', 'gs', 5) + f('Veneration', 'vene', 6) + f('Waste Not', 'wn', 10) + f('Manipulation', 'manip', 10) +
      '<label class="ol-fld"><span class="ol-lbl">Condition</span><span class="ol-sel"><select data-fix="cond">' + CS.COND_NAMES.map(function (n, i) { return '<option value="' + i + '"' + (s.cond === i ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></span></label></div>' +
      '<button type="button" class="ol-btn-2" data-act="g-fix">Apply correction</button>';
  }

  // ── dialogs ──────────────────────────────────────────────────────────────
  // Sheets (A7 of the rules): one panel at the right, closed by its Close button, by Escape and by a tap outside it.
  function dialog(html, onClick, onClose) {
    var d = $('#dlg'); d.innerHTML = '<div class="am-sheet">' + html + '</div>';
    d.onclick = function (e) {
      if (e.target === d) { d.close(); return; } // outside the sheet: the backdrop
      var b = e.target.closest('[data-d]'); if (!b) return; if (b.dataset.d === 'close') d.close(); else onClick(b.dataset.d, d);
    };
    d.onclose = onClose || null;
    d.showModal();
  }
  function sheetHead(title) { return '<div class="am-sheet-h"><h2>' + esc(title) + '</h2><button type="button" class="ol-btn-2" data-d="close">' + icon('close') + ' Close</button></div>'; }
  function settingsDialog() {
    var c = S.savedCfg;
    lookUi.open = null;
    setTimeout(function () { bindAppearance($('#dlg')); }, 0);
    var sel = function (id, label, opts, val) { return '<div class="ol-fld"><label class="ol-lbl" for="' + id + '">' + esc(label) + '</label><span class="ol-sel"><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(val) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></span></div>'; };
    var d = $('#dlg');
    dialog(sheetHead(t('Settings')) + '<div class="am-stack">' +
      '<div class="ol-chap"><span class="ol-num">I</span><div><h2>Appearance</h2><p class="ol-sub">The same in every module</p></div><div class="ol-sum"></div></div>' +
      '<div id="s-appearance" class="appearance">' + appearanceHtml() + '</div>' +
      '<div class="ol-chap"><span class="ol-num">II</span><div><h2>Workbook</h2><p class="ol-sub">How the Atelier behaves</p></div><div class="ol-sum"></div></div><div class="am-stack">' +
      sel('s-layout', t('Layout'), [['default', t('Default')], ['compact', t('Compact')]], S.layout) +
      '<label class="ol-chk"><input type="checkbox" id="s-loadsaved"' + (c.loadFromSaved ? ' checked' : '') + '> ' + esc(t('Load saved rotations when initiating solve')) + '</label>' +
      sel('s-op', t('Default operation on clicking Load button:').replace(/:$/, ''), [['rotation', 'Rotation only'], ['rotationRecipe', 'Rotation + recipe'], ['rotationRecipeConsumables', 'Rotation + recipe + food and potion']], c.op) +
      '<div class="ol-fld"><label class="ol-lbl" for="s-hist">Solve history size</label><input id="s-hist" class="ol-fig" type="text" inputmode="numeric" autocomplete="off" value="' + c.maxHistory + '"></div>' +
      sel('s-gms', 'Guide thinking time', [[200, '0.2 s'], [500, '0.5 s'], [1000, '1 s'], [2000, '2 s']], S.guideMs) +
      sel('s-cm', 'Condition rate model', [['teamcraft', 'Teamcraft estimates'], ['craftimizer', 'Craftimizer estimates']], S.condModel) +
      '<p class="am-hint">' + figs(t('Compute threads') + ': ' + CORES + '. ') + (CORES > 1 ? 'Running as the installed or hosted app, the solver uses ' + figs(String(CORES)) + ' cores. ' : (HOSTED ? 'Multi-core solving needs a moment on the very first visit; reload once if this stays at 1. ' : 'Opened from a file, browsers do not allow multi-threaded WebAssembly, so the solver uses one core. Use the installable app for multi-core solving. ')) +
      (canStore ? 'Settings are saved in this browser.' : 'Browser storage is blocked here; settings last until the page closes.') + '</p></div></div>' +
      '<div class="am-sheet-f"><button type="button" class="ol-btn-p" data-d="save">' + esc(t('Close')) + '</button></div>', function (v) { if (v === 'save') d.close(); },
    function () { // however the sheet closes (its button, Escape, a tap outside) the workbook settings are kept
      S.layout = $('#s-layout', d).value; c.loadFromSaved = $('#s-loadsaved', d).checked; c.op = $('#s-op', d).value;
      c.maxHistory = clampInt($('#s-hist', d).value, 1, 500, 50); S.guideMs = +$('#s-gms', d).value; S.condModel = $('#s-cm', d).value;
      S.history = S.history.slice(0, c.maxHistory);
      applyTheme(); persist(); renderAll();
    });
  }
  function pasteDialog() {
    dialog(sheetHead(S.locale === 'en' ? 'Paste a config' : t('📋 Paste config here to load')) + '<div class="am-stack"><p class="am-hint">Paste a crafter config copied from Raphael or from this Atelier. It sets the job and the stats of every job in it.</p>' +
      '<div class="ol-fld"><label class="ol-lbl" for="cfgtext">Config text</label><textarea id="cfgtext" class="am-ta" placeholder="(selected_job:0,crafter_stats:(...))"></textarea></div></div>' +
      '<div class="am-sheet-f"><button type="button" class="ol-btn-q" data-d="close">' + esc(t('Cancel')) + '</button><button type="button" class="ol-btn-p" data-d="load">' + esc(t('Load')) + '</button></div>', function (v, d) {
      if (v !== 'load') return;
      try {
        var c = call('config_from_ron', $('#cfgtext', d).value);
        S.stats = c.crafter_stats.map(function (x) { return { level: x.level, craftsmanship: x.craftsmanship, control: x.control, cp: x.cp, manipulation: x.manipulation, heartAndSoul: x.heart_and_soul, quickInnovation: x.quick_innovation }; });
        S.job = c.selected_job; persist(); d.close(); renderAll(); toast('Crafter config loaded');
      } catch (e) { toast('Not a crafter config: ' + e.message); }
    });
  }
  function copyText(text, btn) {
    var done = function () { if (btn) { btn.classList.add('done'); var o = btn.innerHTML; btn.textContent = 'Copied'; setTimeout(function () { btn.classList.remove('done'); btn.innerHTML = o; }, 1400); } else toast('Copied'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Select the text and copy it'); } ta.remove(); }
  }

  // ── events ───────────────────────────────────────────────────────────────
  function selectRecipe(id) {
    S.recipeId = id;
    try { S.recipe = call('recipe', id, S.locale); } catch (e) { S.recipe = null; }
    S.hqMat = [0, 0, 0, 0, 0, 0];
    var c = cosmicInfo();
    S.solver.ssh = c ? c.ssh : 0;
    if (c && c.tiers) S.target.kind = 'c3';
    else if (S.target.kind.charAt(0) === 'c' && S.target.kind !== 'custom') S.target.kind = 'full';
    stopBackground(true);
    S.result = null;
  }
  // The hand-over link from Lists, atelier/#recipe=<id>: select that recipe, show it, then remove the hash. Nothing is saved
  // by the link (no persist call); an id the solver does not know shows the Atelier's own recipe message and changes nothing.
  function applyHash() {
    var m = /^#recipe=(\d+)$/.exec(location.hash || '');
    if (!m || !B) return;
    var id = +m[1], r = null;
    try { r = call('recipe', id, S.locale); } catch (e) { r = null; }
    if (!r || typeof r.job !== 'number' || !JOBS[r.job]) toast(t('Recipe') + ': ?');
    else { S.job = r.job; S.mode = 'recipes'; selectRecipe(id); renderAll(); }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
  }
  window.addEventListener('hashchange', applyHash);
  window.matchMedia('(max-width: 700px)').addEventListener('change', placeSolve);
  function markNewResult(on) {
    var b = document.querySelector('.tabs button[data-pane=rotation]'); if (!b) return;
    b.classList.toggle('am-new', !!on);
    if (on) b.setAttribute('aria-label', 'Macro, new result'); else b.removeAttribute('aria-label');
  }
  function setPane(p) {
    S.pane = p; if (p === 'rotation') markNewResult(false);
    document.querySelectorAll('.tabs button').forEach(function (b) { var on = b.dataset.pane === p; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    document.querySelectorAll('.am-main section.pane').forEach(function (s) { s.classList.toggle('on', s.id === 'pane-' + p); });
    placeSolve();
  }
  function markStale() { if (S.solving) S.solving.changed = true; stopBackground(); if (S.result && S.result.actions) S.result.stale = true; else S.result = null; } // D6: the result stays, marked out of date
  function configChanged() { markStale(); persist(); refreshCrafter(); renderRotation(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.closest('dialog')) { if (!e.target.closest('.combo')) document.querySelectorAll('.combo-list').forEach(function (l) { l.classList.add('hidden'); }); return; }
    var act = b.dataset.act, v = b.dataset.v;
    switch (act) {
      case 'mode': S.mode = v; stopBackground(true); S.result = null; persist(); renderRecipe(); renderCrafter(); renderRotation(); break;
      case 'goto-search': { if (window.matchMedia('(max-width: 700px)').matches) setPane('recipe'); var q = $('#q'); if (q) { q.scrollIntoView({ block: 'center' }); q.focus(); } break; }
      case 'macro-opts': macroOpen = !macroOpen; renderRotation(); break;
      case 'more': { var mk2 = b.dataset.id; openLane = openLane === mk2 ? null : mk2; renderRotation(); break; }
      case 'recipe': selectRecipe(+v); if (S.recipe && typeof S.recipe.job === 'number' && JOBS[S.recipe.job] && S.recipe.job !== S.job) { S.job = S.recipe.job; renderCrafter(); toast('Switched to ' + jobName(S.job) + ' for this recipe.'); } persist(); document.querySelectorAll('.item.on').forEach(function (x) { x.classList.remove('on', 'ol-on'); x.removeAttribute('aria-current'); }); b.classList.add('on', 'ol-on'); b.setAttribute('aria-current', 'true'); renderSpec(); renderCrafter(); renderRotation(); break;
      case 'note-more': { var nk = b.dataset.nk, nt = b.closest('.am-note'), op = !openNotes[nk]; openNotes[nk] = op; nt.classList.toggle('am-unfolded', op); b.setAttribute('aria-expanded', String(op)); b.textContent = op ? 'Show less' : 'Show all'; break; }
      case 'iqmode': S.iqMode = v; renderSpec(); configChanged(); break;
      case 'hq': { var i = +b.dataset.i, ing = S.recipe.ingredients[i]; S.hqMat[i] = Math.max(0, Math.min(ing.amount, S.hqMat[i] + (+b.dataset.d))); renderSpec(); configChanged(); break; }
      case 'copy-item': copyText(clean(S.recipe.name)); break;
      case 'hq-max': S.iqMode = 'materials'; S.recipe.ingredients.forEach(function (ing, i) { if (ing.hqable) S.hqMat[i] = ing.amount; }); renderSpec(); configChanged(); break;
      case 'hq-goto': {
        if (window.matchMedia('(max-width: 700px)').matches) setPane('recipe');
        var box = $('#hq-box');
        if (box) { box.scrollIntoView({ block: 'center', behavior: 'smooth' }); box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash'); }
        break;
      }
      case 'job': S.job = +v; markStale(); persist(); if (S.activeJobOnly) renderResults(); renderCrafter(); renderRotation(); break;
      case 'copy-all': { var st = stats(); S.stats = S.stats.map(function () { return Object.assign({}, st); }); persist(); toast(t('Copy to all jobs') + ' ✓'); break; }
      case 'copy-cfg': copyText(B.config_to_ron(JSON.stringify({ selected_job: S.job, crafter_stats: S.stats.map(function (x) { return { craftsmanship: x.craftsmanship, control: x.control, cp: x.cp, level: x.level, manipulation: x.manipulation, heart_and_soul: x.heartAndSoul, quick_innovation: x.quickInnovation }; }) }))); break;
      case 'paste-cfg': pasteDialog(); break;
      case 'clear-food': S.food = null; configChanged(); renderCrafter(); break;
      case 'clear-potion': S.potion = null; configChanged(); renderCrafter(); break;
      case 'pick-food': S.food = { id: +b.dataset.id, hq: b.dataset.hq === '1' }; configChanged(); renderCrafter(); break;
      case 'pick-potion': S.potion = { id: +b.dataset.id, hq: b.dataset.hq === '1' }; configChanged(); renderCrafter(); break;
      case 'solve': solveNow(); break;
      case 'try-food': if (S.result && S.result.actions && !S.result.stale && !S.result.escalation) escalate(S.result); break;
      case 'cancel': cancelSolves(); S.solving = null; refreshCrafter(); renderRotation(); break;
      case 'guide': openGuide(); break;
      case 'apply-loadout': applyLoadout(); break;
      case 'save': {
        var r = S.result; if (!r || !r.actions) break;
        S.saved.unshift(Object.assign({}, S.history.find(function (x) { return x.key === solveKey(r.req); }) || { req: r.req, key: solveKey(r.req), actions: r.actions, job: S.job, recipeId: S.recipeId, name: S.recipe ? clean(S.recipe.name) : 'Custom recipe', food: S.food, potion: S.potion }, { id: 's' + Date.now().toString(36) }));
        persist(); renderRotation(); toast(t('Saved macros') + ' ✓'); break;
      }
      case 'load-saved': loadRotation(S.saved.find(function (x) { return x.id === b.dataset.id; })); break;
      case 'load-history': loadRotation(S.history.find(function (x) { return x.id === b.dataset.id; })); break;
      case 'del-saved': S.saved = S.saved.filter(function (x) { return x.id !== b.dataset.id; }); openLane = null; persist(); renderRotation(); break;
      case 'del-history': S.history = S.history.filter(function (x) { return x.id !== b.dataset.id; }); openLane = null; persist(); renderRotation(); break;
      case 'copy-macro': copyText($('#mc' + b.dataset.i).textContent, b); break;
      case 'tab': setPane(b.dataset.pane); if (b.dataset.pane === 'rotation') { if (S.guide) landOnGuide(); else if (S.result) landOnFirstCard(); } break;
      case 'settings': settingsDialog(); break;
      case 'g-close': closeGuide(); break;
      case 'use-macro': if (S.result) { S.result.dismissed = true; renderRotation(); } break;
      case 'g-undo': guideUndo(); break;
      case 'g-restart': { var g = S.guide; g.state = CS.initialState(g.st); g.history = []; g.mmEndsAt = 0; guideThink(); break; }
      case 'g-cond': guideReport(+v, b.dataset.ok === '1'); break;
      case 'g-other': S.guide.otherOpen = !S.guide.otherOpen; renderGuide(); break;
      case 'g-pick': S.guide.chosen = CS.ACTIONS[+v]; S.guide.otherOpen = false; renderGuide(); break;
      case 'g-back': S.guide.chosen = null; renderGuide(); break;
      case 'g-fix': {
        var gg = S.guide, n = CS.copyState(gg.state);
        document.querySelectorAll('#guide [data-fix]').forEach(function (inp) { var k = inp.dataset.fix; n[k] = clampInt(inp.value, 0, +inp.max || 99, n[k]); });
        n.done = n.progress >= gg.st.maxProgress ? 1 : (n.durability <= 0 ? 2 : 0);
        gg.history.push({ state: gg.state, action: 0, ok: true, cond: n.cond }); gg.state = n; guideThink(); break;
      }
    }
  });
  // A typed number reaches the state at once; only what follows from it is refreshed, never the field itself.
  function currentOf(el) { var d = el.dataset || {}; if (d.stat) return stats()[d.stat]; if (d.custom) return S.custom[d.custom]; if (el.id === 'targetv') return S.target.value; if (el.id === 'iqv') return S.iqValue; return S.solver.ssh; }
  function applyTyped(el) {
    var nf = numField(el);
    if (!nf) return;
    var r = readNumber(el, nf.lo, nf.hi);
    if (r.msg) { S.invalid[nf.key] = { text: el.value, msg: r.msg }; showNote(el, r.msg); }
    else { delete S.invalid[nf.key]; showNote(el, ''); nf.set(r.v); markStale(); scheduleShared(); renderRotation(); }
    refreshCrafter();
  }
  function macroField(el) { return !!(el.dataset && el.dataset.macro && el.type !== 'checkbox'); }
  function macroValue(el) { return el.type === 'number' ? clampInt(el.value, 0, 16, 0) : el.value; }
  function applyMacroField(el) { S.macro[el.dataset.macro] = macroValue(el); scheduleShared(); renderRotation(); }
  var searchTimer = null;
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (numField(el) || macroField(el)) { var pk = focusSel(el); if (pk) pending[pk] = { text: el.value }; }
    if (el.id === 'q') { S.search = el.value; clearTimeout(searchTimer); searchTimer = setTimeout(renderResults, 90); }
    if (el.dataset.combo) comboOpen(el.dataset.combo, el.value);
    if (numField(el)) applyTyped(el);
    else if (el.dataset.macro && el.type !== 'checkbox') {
      applyMacroField(el);
    }
  });
  document.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('am-saved')) { var was = savedOpen; savedOpen = e.target.open; if (savedOpen && !was) landOnSaved(); } }, true);
  document.addEventListener('focusin', function (e) { if (e.target.dataset && e.target.dataset.combo) { e.target.select(); comboOpen(e.target.dataset.combo, ''); } });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.closest('dialog') || el.closest('#guide')) return;
    var cf = numField(el);
    if (cf) { if (!S.invalid[cf.key]) persist(); } // the value was taken on input; this only saves it
    else if (el.id === 'activejob') { S.activeJobOnly = el.checked; persist(); renderResults(); }
    else if (el.id === 'zone') { S.zone = +el.value; persist(); renderResults(); }
    else if (el.id === 'crafter-char') switchChar(el.value);
    else if (el.dataset.flag) { stats()[el.dataset.flag] = el.checked; configChanged(); }
    else if (el.id === 'cosmictool') { S.cosmicTool = el.checked; configChanged(); }
    else if (el.id === 'target' && el.value) { S.target.kind = el.value; delete S.invalid.target; $('#cf-targetv').innerHTML = targetBoxHtml(maxQuality()); configChanged(); }
    else if (el.dataset.solver) { var k = el.dataset.solver; S.solver[k] = el.checked; configChanged(); }
    else if (el.dataset.custom) { var ck = el.dataset.custom; S.custom[ck] = el.checked; persist(); renderRecipe(); configChanged(); } // the two tick boxes; a ticked override adds fields
    else if (el.dataset.macro) { var mk = el.dataset.macro; if (el.type === 'checkbox') S.macro[mk] = el.checked; else S.macro[mk] = el.type === 'number' ? clampInt(el.value, 0, 16, 0) : el.value; persist(); if (el.type === 'checkbox') renderRotation(); }
    else if (el.id === 'locale') { S.locale = el.value; persist(); loadLocaleData(); if (S.recipeId) selectRecipe(S.recipeId); renderAll(); }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !S.guide) { e.preventDefault(); solveNow(); return; }
    var g = S.guide;
    if (!g || $('#dlg').open) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if (e.key === 'Escape') { closeGuide(); return; }
    if (g.thinking) return;
    var k = e.key.toLowerCase();
    if (k === 'u' || ((e.ctrlKey || e.metaKey) && k === 'z')) { e.preventDefault(); guideUndo(); return; }
    if (k === 'enter') { var l = $('#guide .orb.likely') || (document.querySelectorAll('#guide [data-act=g-cond]').length === 1 ? $('#guide [data-act=g-cond]') : null); if (l) { e.preventDefault(); l.click(); } return; }
    if (KEY_CONDS.hasOwnProperty(k)) {
      var btn = $('#guide [data-act=g-cond][data-v="' + KEY_CONDS[k] + '"][data-ok="' + (e.shiftKey ? 0 : 1) + '"]');
      if (btn) { e.preventDefault(); btn.click(); } else toast(CS.COND_NAMES[KEY_CONDS[k]] + ' is not possible here');
    }
  });
  setInterval(function () { var g = S.guide; if (g && g.mmEndsAt && !g.thinking) { if (g.mmEndsAt <= Date.now()) { g.mmEndsAt = 0; guideThink(); } else setIn($('#guide [data-buffs]'), guideBuffs(g.state)); } }, 1000); // only the Material Miracle chip changes each second

  function applyTheme() {
    var root = document.documentElement;
    if (S.theme === 'light' || S.theme === 'dark') root.setAttribute('data-theme', S.theme); else root.removeAttribute('data-theme');
    applyColors();
    document.body.classList.toggle('compact', S.layout === 'compact');
  }
  // ── appearance (laid out like ChatGPT's Appearance settings) ──
  // Mode: System / Light / Dark. Theme: the 21 themes. Accent, Background and Foreground can be overridden (HEX or RGB).
  // Advanced: UI and code font size, reduce motion, separate light and dark modes, contrast.
  // The 21 themes: 20 FFXIV-inspired (owner choice, 2026-11-06) and Electrope Skyline (owner request, 2026-11-08). Each: light and dark [background, foreground, accent, progress].
  var THEMES = [
    ['crystarium-dawnglass', "Crystarium Dawnglass", ['#d9e8f5', '#0d2133', '#b5476b', '#2f6fae'], ['#0f2234', '#e0eefb', '#ffadc4', '#9ad4ff']],
    ['ishgard-hoarfrost', "Ishgard Hoarfrost", ['#dbe2e9', '#1b2128', '#3d6c96', '#8a6a1f'], ['#1e2836', '#e6edf3', '#a9d3f5', '#e4c27a']],
    ['limsa-brineward', "Limsa Brineward", ['#d8e0ec', '#0f1b2b', '#c8202c', '#9a6c12'], ['#0f1b2b', '#e3ebf5', '#ff4b4b', '#e3b04b']],
    ['uldah-sultanate-gilt', "Ul'dah Sultanate Gilt", ['#efe0b0', '#2a1f07', '#8f2236', '#7a5a00'], ['#271c06', '#f7ecd2', '#ff6b82', '#ffc53d']],
    ['twelveswood-verdure', "Twelveswood Verdure", ['#dfeacd', '#16220f', '#3f7d18', '#8a5a00'], ['#16220f', '#e4efd8', '#a6d65a', '#e8b84a']],
    ['allagan-circuitry', "Allagan Circuitry", ['#dde3e2', '#121818', '#a35f00', '#0f7f8c'], ['#132020', '#dfe9e7', '#ffad2e', '#46d9ea']],
    ['magitek-steel', "Magitek Steel", ['#dcdfe2', '#16191c', '#0a7cc2', '#7a1f1f'], ['#14171a', '#e6e9ec', '#3fc6ff', '#ff6b5b']],
    ['umbral-astral', "Umbral Ice, Astral Fire", ['#e4dcf0', '#170d26', '#c2410c', '#1f6fb2'], ['#170d26', '#efe8fa', '#ff6a3d', '#7fd4ff']],
    ['lily-of-thaliak', "Lily of the Healer", ['#ece2e4', '#231a1c', '#2a7f50', '#c8283c'], ['#221a1d', '#f3eaec', '#9fe3b8', '#ff8a9a']],
    ['azure-dragoon', "Azure Dragoon", ['#cfdcf7', '#0a1840', '#1846c8', '#56657f'], ['#0e2257', '#e4ecfb', '#6ea2ff', '#d0dbee']],
    ['abyssal-oath', "Abyssal Oath", ['#efd8de', '#2a0b14', '#a8102c', '#5b3db0'], ['#1f0a10', '#f2e0e5', '#ff3452', '#a98bff']],
    ['moonfire-faire', "Moonfire Faire", ['#f3d6ef', '#2a0d2a', '#b8128f', '#0b8a80'], ['#2a0d2a', '#fbe6f8', '#ff4fd8', '#3cf0d0']],
    ['starlight-celebration', "Starlight Celebration", ['#e3eef0', '#0c2116', '#c21f35', '#1d7a43'], ['#0c2116', '#e8f5ee', '#ffd166', '#ff4d5e']],
    ['aetheryte-glow', "Aetheryte Glow", ['#d2eff0', '#06292c', '#007c8a', '#9a6b00'], ['#052628', '#d6f7f5', '#2ff0e0', '#ffd166']],
    ['first-world-twilight', "First World Twilight", ['#e3ddf6', '#1d1838', '#5a45c4', '#a07a00'], ['#251b48', '#ece7ff', '#ffe08a', '#b9a8ff']],
    ['ascian-crimson', "Ascian Crimson", ['#e2dfdf', '#111111', '#c0080f', '#4d4d4d'], ['#1a1213', '#efebeb', '#ff2424', '#bdbdbd']],
    ['sharlayan-lore', "Sharlayan Lore", ['#dfe1ea', '#181a26', '#7f5d0a', '#2d4f9e'], ['#181a26', '#e6e8f2', '#e2bd52', '#86b8ea']],
    ['radz-at-han-jewel', "Radz-at-Han Jewel", ['#f6dcd6', '#2d0f1f', '#0a7a76', '#8f5600'], ['#3a1624', '#fbe7f0', '#3fe0d6', '#ffc23d']],
    ['doman-sakura', "Doman Sakura", ['#f8dbe8', '#2b1424', '#c02d6c', '#3a4aa8'], ['#2b1626', '#f8e6ef', '#ff9cc6', '#8ea2ff']],
    ['ultima-thule', "Ultima Thule", ['#dcdcef', '#0b0a1f', '#5a35d6', '#007f99'], ['#100c26', '#e9e8ff', '#b07cff', '#4fe3ff']],
    ['electrope-skyline', "Electrope Skyline", ['#e3ebf7', '#0a1230', '#0a6c94', '#c2187a'], ['#070a20', '#e6f4ff', '#38dcff', '#ff4fb8']]
  ];
  var ACCENTS = [['default', 'Default'], ['blue', 'Blue', '#0a6cff', '#4aa3ff'], ['green', 'Green', '#13864d', '#43c97f'], ['yellow', 'Yellow', '#a77b00', '#f2c94c'],
    ['pink', 'Pink', '#c8286f', '#ff6fae'], ['orange', 'Orange', '#c9531a', '#ff8a4c'], ['purple', 'Purple', '#7b4bd6', '#b18cff'], ['neutral', 'Black / White', '#111417', '#f0f0f0'], ['custom', 'Custom']];
  function blankSide() { return { theme: 'crystarium-dawnglass', accent: 'default', accentHex: null, bg: null, fg: null }; }
  function defaultLook() { return { separate: false, shared: blankSide(), light: blankSide(), dark: blankSide(), uiFont: 15, codeFont: 12.5, motion: 'system', contrast: 50 }; }
  S.look = (function (d) { var l = defaultLook(); if (d && d.look) { Object.assign(l, d.look); ['shared', 'light', 'dark'].forEach(function (k) { l[k] = Object.assign(blankSide(), d.look[k] || {}); if (!THEMES.some(function (x) { return x[0] === l[k].theme; })) l[k].theme = 'crystarium-dawnglass'; }); } return l; })(load());
  var darkMq = window.matchMedia('(prefers-color-scheme: dark)');
  function isDark() { return S.theme === 'dark' || (S.theme !== 'light' && darkMq.matches); }
  function hexRgb(h) { h = String(h || '').trim().replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return !/^[0-9a-f]{6}$/i.test(h) ? null : [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgbHex(r) { return '#' + r.map(function (x) { return ('0' + Math.max(0, Math.min(255, Math.round(x))).toString(16)).slice(-2); }).join(''); }
  function lum(r) { var c = r.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function mix(a, b, t) { return rgbHex(a.map(function (x, i) { return x + (b[i] - x) * t; })); }
  function onSeal(ac) { var l = lum(ac) + 0.05; return 1.05 / l >= 4.5 ? '#ffffff' : l / (lum([17, 17, 17]) + 0.05) >= 4.5 ? '#111111' : '#000000'; }
  function sideFor(mode) { return S.look.separate ? S.look[mode] : S.look.shared; }
  function themeOf(id) { return THEMES.find(function (x) { return x[0] === id; }) || THEMES[0]; }
  // The colours a side resolves to in a mode: [bg, fg, accent, progress].
  function resolved(side, mode) {
    var th = themeOf(side.theme)[mode === 'dark' ? 3 : 2];
    var acc = side.accent === 'custom' ? (side.accentHex || th[2]) : side.accent === 'default' ? th[2] : (ACCENTS.find(function (a) { return a[0] === side.accent; }) || [])[mode === 'dark' ? 3 : 2] || th[2];
    return [side.bg || th[0], side.fg || th[1], acc, th[3]];
  }
  function applyLook() {
    var mode = isDark() ? 'dark' : 'light', root = document.documentElement, st = root.style, L = S.look;
    var c = resolved(sideFor(mode), mode), bg = hexRgb(c[0]), fg = hexRgb(c[1]), ac = hexRgb(c[2]), pg = hexRgb(c[3]);
    var k = 0.55 + (L.contrast / 100) * 0.9; // contrast 0..100 -> 0.55..1.45 (50 = designed)
    var dk = lum(bg) < lum(fg);
    root.setAttribute('data-theme', dk ? 'dark' : 'light');
    var set = function (n, v) { st.setProperty(n, v); };
    set('--paper', rgbHex(bg)); set('--paper-2', mix(bg, fg, 0.05 * k)); set('--paper-3', mix(bg, fg, 0.1 * k)); set('--slip', mix(bg, dk ? fg : [255, 255, 255], dk ? 0.07 : 0.6));
    set('--ink', rgbHex(fg)); set('--ink-2', mix(fg, bg, Math.max(0.08, 0.32 / k))); set('--ink-3', mix(fg, bg, Math.max(0.2, 0.5 / Math.sqrt(k)))); set('--rule', mix(bg, fg, Math.min(0.5, 0.18 * k)));
    set('--grid', 'rgba(' + fg.join(',') + ',' + (0.055 * k).toFixed(3) + ')');
    set('--seal', rgbHex(ac)); set('--on-seal', onSeal(ac)); set('--hi', 'rgba(' + ac.join(',') + ',.16)');
    set('--ochre', rgbHex(pg)); set('color-scheme', dk ? 'dark' : 'light');
    // Limit Break wordmark: a molten ramp from a bright tint of the accent, through the accent, into the progress colour
    set('--lb-a', dk ? mix(ac, [255, 255, 255], 0.55) : mix(ac, fg, 0.25)); set('--lb-b', rgbHex(ac)); set('--lb-c', rgbHex(pg));
    set('--lb-glow', 'rgba(' + ac.join(',') + ',' + (dk ? '.5' : '.28') + ')');
    set('--code-size', L.codeFont + 'px');
    document.body.style.zoom = L.uiFont === 15 ? '' : String(L.uiFont / 15);
    if (L.motion === 'system') root.removeAttribute('data-motion'); else root.setAttribute('data-motion', L.motion);
  }
  function applyColors() { applyLook(); }
  if (darkMq.addEventListener) darkMq.addEventListener('change', applyLook);
  function chip(th, mode) { var c = th[mode === 'dark' ? 3 : 2]; return '<span class="aa" style="background:' + c[0] + ';color:' + c[2] + ';box-shadow:inset 0 0 0 1px ' + c[1] + '33">Aa</span>'; }
  function swatchDot(hex) { return '<span class="dot" style="background:' + hex + '"></span>'; }
  function themeBlock(sideKey, mode) {
    var side = S.look[sideKey], c = resolved(side, mode), th = themeOf(side.theme), open = lookUi.open;
    var id = function (x) { return sideKey + ':' + x; };
    var h = '<div class="look-card">' + (S.look.separate ? '<div class="look-sub">' + (mode === 'dark' ? 'Dark mode' : 'Light mode') + '</div>' : '');
    h += '<div class="look-row"><b>Theme</b><span class="look-ctl"><button type="button" class="icon-btn" data-look="export" data-side="' + sideKey + '" title="Download theme" aria-label="Download theme">⤓</button>' +
      '<button type="button" class="icon-btn" data-look="copy" data-side="' + sideKey + '" title="Copy theme" aria-label="Copy theme">⧉</button>' +
      '<button type="button" class="icon-btn" data-look="import" data-side="' + sideKey + '" title="Paste a theme" aria-label="Paste a theme">⇩</button>' +
      '<button type="button" class="pill" data-look="toggle" data-v="' + id('theme') + '" aria-expanded="' + (open === id('theme')) + '">' + chip(th, mode) + esc(th[1]) + ' <span class="chev">⌄</span></button></span></div>';
    if (open === id('theme')) {
      h += '<div class="menu" role="listbox">' + '<div class="menu-h" style="border-top:0;margin-top:0">FFXIV themes</div>' + THEMES.slice().sort(function (x, y) { return x[1].localeCompare(y[1], 'en', { sensitivity: 'base' }); }).map(function (x) { return themeOpt(x, side, mode, sideKey); }).join('') + '</div>';
    }
    if (open === id('import')) h += '<div class="look-edit"><textarea class="inp" rows="4" data-import="' + sideKey + '" placeholder="Paste a theme copied from the Atelier"></textarea><button type="button" class="btn sm" data-look="import-go" data-side="' + sideKey + '">Load theme</button></div>';
    var acName = (ACCENTS.find(function (a) { return a[0] === side.accent; }) || ACCENTS[0])[1];
    h += '<div class="look-row"><b>Accent</b><span class="look-ctl"><button type="button" class="pill" data-look="toggle" data-v="' + id('accent') + '">' + swatchDot(c[2]) + esc(acName) + ' <span class="chev">⌄</span></button></span></div>';
    if (open === id('accent')) {
      h += '<div class="menu">' + ACCENTS.map(function (a) {
        var hex = a[0] === 'default' ? themeOf(side.theme)[mode === 'dark' ? 3 : 2][2] : a[0] === 'custom' ? (side.accentHex || c[2]) : a[mode === 'dark' ? 3 : 2];
        return '<button type="button" class="opt' + (side.accent === a[0] ? ' on' : '') + '" data-look="accent" data-side="' + sideKey + '" data-v="' + a[0] + '">' + swatchDot(hex) + esc(a[1]) + (side.accent === a[0] ? '<span class="tick">✓</span>' : '') + '</button>';
      }).join('') + '</div>';
    }
    if (side.accent === 'custom' || open === id('accent-edit')) h += picker(sideKey, 'accentHex', c[2]);
    ['bg', 'fg'].forEach(function (key, i) {
      h += '<div class="look-row"><b>' + (key === 'bg' ? 'Background' : 'Foreground') + '</b><span class="look-ctl">' + (side[key] ? '<button type="button" class="btn sm ghost" data-look="clear" data-side="' + sideKey + '" data-v="' + key + '">Theme default</button>' : '') +
        '<button type="button" class="pill mono-pill" data-look="toggle" data-v="' + id(key) + '">' + swatchDot(c[i]) + c[i].toUpperCase() + '</button></span></div>';
      if (open === id(key)) h += picker(sideKey, key, c[i]);
    });
    return h + '</div>';
  }
  function themeOpt(x, side, mode, sideKey) {
    return '<button type="button" class="opt' + (side.theme === x[0] ? ' on' : '') + '" role="option" data-look="theme" data-side="' + sideKey + '" data-v="' + x[0] + '">' + chip(x, mode) + esc(x[1]) + (side.theme === x[0] ? '<span class="tick">✓</span>' : '') + '</button>';
  }
  function picker(sideKey, key, hex) {
    var r = hexRgb(hex) || [0, 0, 0];
    return '<div class="picker" data-side="' + sideKey + '" data-pick="' + key + '"><input type="color" value="' + hex + '" aria-label="' + key + ' colour">' +
      '<span class="codes"><span>HEX</span><input class="inp hx" value="' + hex.toUpperCase() + '" maxlength="7" aria-label="HEX"><span>R</span><input class="inp c" type="number" min="0" max="255" data-ch="0" value="' + r[0] + '">' +
      '<span>G</span><input class="inp c" type="number" min="0" max="255" data-ch="1" value="' + r[1] + '"><span>B</span><input class="inp c" type="number" min="0" max="255" data-ch="2" value="' + r[2] + '"></span></div>';
  }
  var lookUi = { open: null };
  function appearanceHtml() {
    var L = S.look, cur = isDark() ? 'dark' : 'light';
    var tile = function (v, label) {
      var sides = v === 'system' ? ['light', 'dark'] : [v];
      return '<button type="button" class="mode-tile' + (S.theme === v ? ' on' : '') + '" data-look="mode" data-v="' + v + '" aria-pressed="' + (S.theme === v) + '" aria-label="' + label + '"><span class="prev">' + sides.map(function (m) {
        var c = resolved(sideFor(m), m);
        return '<span class="half" style="background:' + c[0] + '"><i style="background:' + c[1] + '"></i><i style="background:' + c[1] + ';width:46%"></i><i style="background:' + c[2] + ';width:62%;margin-left:auto"></i><i style="background:' + c[2] + ';width:40%;margin-left:auto"></i></span>';
      }).join('') + '</span><span class="cap">' + label + '</span></button>';
    };
    var h = '<h4 class="look-h">Visual style</h4><div class="look-card"><div class="look-row"><b>Mode</b><span class="look-ctl tiles">' + tile('system', 'System') + tile('light', 'Light') + tile('dark', 'Dark') + '</span></div></div>';
    h += L.separate ? themeBlock('light', 'light') + themeBlock('dark', 'dark') : themeBlock('shared', cur);
    var seg = function (key, opts) { return '<span class="seg2">' + opts.map(function (o) { return '<button type="button" class="' + (String(L[key]) === String(o[0]) ? 'on' : '') + '" data-look="set" data-k="' + key + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</span>'; };
    h += '<details class="look-adv"' + (lookUi.adv ? ' open' : '') + '><summary>Advanced</summary>' +
      '<div class="look-card"><div class="look-row"><span><b>UI font size</b><small>Adjust the base size used for the Atelier</small></span><span class="look-ctl"><input class="inp num" type="number" min="11" max="22" step="0.5" data-lookn="uiFont" value="' + L.uiFont + '"> px</span></div>' +
      '<div class="look-row"><span><b>Code font size</b><small>Adjust the size used for macro text</small></span><span class="look-ctl"><input class="inp num" type="number" min="9" max="20" step="0.5" data-lookn="codeFont" value="' + L.codeFont + '"> px</span></div></div>' +
      '<div class="look-card"><div class="look-row"><span><b>Reduce motion</b><small>Reduce animations or match your system</small></span><span class="look-ctl">' + seg('motion', [['system', 'System'], ['on', 'On'], ['off', 'Off']]) + '</span></div>' +
      '<div class="look-row"><span><b>Separate light and dark modes</b><small>Choose a theme and colors for each</small></span><span class="look-ctl"><label class="switch"><input type="checkbox" data-look="separate"' + (L.separate ? ' checked' : '') + '><i></i></label></span></div></div>' +
      '<div class="look-card"><div class="look-row"><b>Contrast</b><span class="look-ctl"><input type="range" min="0" max="100" data-lookn="contrast" value="' + L.contrast + '"><span class="cv">' + L.contrast + '</span></span></div></div>' +
      '<div class="row"><button type="button" class="btn sm ghost" data-look="reset">Reset appearance</button></div></details>';
    return h;
  }
  function bindAppearance(d) {
    var box = $('#s-appearance', d);
    var redraw = function () { box.innerHTML = appearanceHtml(); };
    var commit = function () { applyLook(); persist(); redraw(); };
    box.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('look-adv')) lookUi.adv = e.target.open; }, true);
    box.onclick = function (e) {
      var b = e.target.closest('[data-look]'); if (!b || b.tagName === 'INPUT') return;
      var a = b.dataset.look, side = b.dataset.side && S.look[b.dataset.side];
      if (a === 'mode') { S.theme = b.dataset.v; commit(); }
      else if (a === 'toggle') { lookUi.open = lookUi.open === b.dataset.v ? null : b.dataset.v; redraw(); }
      else if (a === 'theme') { side.theme = b.dataset.v; side.bg = side.fg = null; if (side.accent === 'custom') side.accentHex = null; lookUi.open = null; commit(); }
      else if (a === 'accent') { side.accent = b.dataset.v; lookUi.open = b.dataset.v === 'custom' ? null : null; commit(); }
      else if (a === 'clear') { side[b.dataset.v] = null; commit(); }
      else if (a === 'set') { S.look[b.dataset.k] = b.dataset.v; commit(); }
      else if (a === 'reset') { S.look = defaultLook(); S.theme = 'system'; lookUi.open = null; commit(); }
      else if (a === 'export' || a === 'copy') {
        var mode = b.dataset.side === 'dark' || (b.dataset.side === 'shared' && isDark()) ? 'dark' : 'light';
        var c = resolved(side, mode), json = JSON.stringify({ atelierTheme: 1, base: side.theme, accent: c[2], background: c[0], foreground: c[1] }, null, 2);
        if (a === 'copy') copyText(json, null);
        else { var u = URL.createObjectURL(new Blob([json], { type: 'application/json' })), el = document.createElement('a'); el.href = u; el.download = 'atelier-theme-' + side.theme + '.json'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); toast('Theme downloaded'); }
      }
      else if (a === 'import') { lookUi.open = lookUi.open === b.dataset.side + ':import' ? null : b.dataset.side + ':import'; redraw(); }
      else if (a === 'import-go') {
        try {
          var o = JSON.parse($('[data-import="' + b.dataset.side + '"]', d).value);
          if (o.base && themeOf(o.base)[0] === o.base) side.theme = o.base;
          if (hexRgb(o.background)) side.bg = rgbHex(hexRgb(o.background)); if (hexRgb(o.foreground)) side.fg = rgbHex(hexRgb(o.foreground));
          if (hexRgb(o.accent)) { side.accent = 'custom'; side.accentHex = rgbHex(hexRgb(o.accent)); }
          lookUi.open = null; commit(); toast('Theme loaded');
        } catch (err) { toast('That is not an Atelier theme'); }
      }
    };
    box.onchange = function (e) {
      if (e.target.dataset.look === 'separate') {
        S.look.separate = e.target.checked;
        if (S.look.separate) { S.look.light = Object.assign({}, S.look.shared); S.look.dark = Object.assign({}, S.look.shared); }
        lookUi.adv = true; commit();
      } else if (e.target.dataset.lookn) {
        var n = e.target.dataset.lookn, lim = { uiFont: [11, 22, 15], codeFont: [9, 20, 12.5], contrast: [0, 100, 50] }[n];
        var v = +e.target.value; S.look[n] = isNaN(v) ? lim[2] : Math.max(lim[0], Math.min(lim[1], v)); lookUi.adv = true; commit();
      }
    };
    box.oninput = function (e) {
      if (e.target.dataset.lookn === 'contrast') { S.look.contrast = +e.target.value; var cv = e.target.parentNode.querySelector('.cv'); if (cv) cv.textContent = e.target.value; applyLook(); return; }
      var pk = e.target.closest('[data-pick]'); if (!pk) return;
      var side = S.look[pk.dataset.side], key = pk.dataset.pick, v = null, curHex = pk.querySelector('.hx').value;
      if (e.target.type === 'color') v = e.target.value;
      else if (e.target.classList.contains('hx')) { var r = hexRgb(e.target.value); if (r) v = rgbHex(r); }
      else if (e.target.dataset.ch != null) { var cur = hexRgb(curHex) || [0, 0, 0]; cur[+e.target.dataset.ch] = clampInt(e.target.value, 0, 255, 0); v = rgbHex(cur); }
      if (!v) return;
      side[key] = v; if (key === 'accentHex') side.accent = 'custom';
      applyLook(); persist();
      var rgb = hexRgb(v);
      pk.querySelectorAll('input').forEach(function (inp) {
        if (inp === e.target) return;
        if (inp.type === 'color') inp.value = v; else if (inp.classList.contains('hx')) inp.value = v.toUpperCase(); else if (inp.dataset.ch != null) inp.value = rgb[+inp.dataset.ch];
      });
      var pill = box.querySelector('[data-v="' + pk.dataset.side + ':' + (key === 'accentHex' ? 'accent' : key) + '"]');
      if (pill) { var dot = pill.querySelector('.dot'); if (dot) dot.style.background = v; if (key !== 'accentHex') pill.lastChild.textContent = v.toUpperCase(); }
    };
  }
  function renderHeader() {
    $('#locale').innerHTML = LOCALES.map(function (l) { return '<option value="' + l[0] + '"' + (S.locale === l[0] ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('');
    document.querySelectorAll('.tabs button').forEach(function (b) { var sp = b.querySelector('span'); if (sp) sp.textContent = { recipe: t('Recipe'), crafter: S.locale === 'en' ? 'Crafter' : t('Crafter stats'), rotation: t('Macro') }[b.dataset.pane]; });
  }
  function renderAll() { renderHeader(); renderRecipe(); renderCrafter(); renderRotation(); setPane(S.pane); }

  // ── boot ─────────────────────────────────────────────────────────────────
  var WASM_BYTES = null;
  function b64(s) { var bin = atob(s), n = bin.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return u; }
  lookSeen = JSON.stringify([S.theme, S.look]);
  // a change of the app-wide choice in another tab (Settings) shows here, as on the other pages
  window.addEventListener('storage', function (e) {
    if (e.key !== UI_KEY) return;
    var u = lsGet(UI_KEY) || {};
    if (u.theme !== undefined) S.theme = u.theme;
    if (u.look) {
      Object.assign(S.look, u.look);
      ['shared', 'light', 'dark'].forEach(function (k) { S.look[k] = Object.assign(blankSide(), (u.look || {})[k] || {}); if (!THEMES.some(function (x) { return x[0] === S.look[k].theme; })) S.look[k].theme = 'crystarium-dawnglass'; });
    }
    lookSeen = JSON.stringify([S.theme, S.look]);
    applyTheme();
  });
  var sharedReady = loadShared();
  (function boot() {
    applyTheme();
    try {
      WASM_BYTES = b64($('#raphael-wasm').textContent.trim());
      (0, eval)(GLUE_SRC + ';window.__raphael=wasm_bindgen;');
      WebAssembly.compile(WASM_BYTES).then(function (mod) {
        WASM_MODULE = mod;
        return window.__raphael({ module_or_path: mod });
      }).then(function () {
        B = window.__raphael;
        return sharedReady;
      }).then(function () {
        loadLocaleData();
        if (S.recipeId) selectRecipe(S.recipeId);
        startSolverWorker();
        renderAll();
        $('#boot').remove();
        applyHash();
        askOwner();
      }).catch(function (err) { $('#boot').innerHTML = '<p style="max-width:40ch;padding:20px">The solver could not start in this browser: ' + esc(err.message || err) + '</p>'; });
    } catch (err) { $('#boot').innerHTML = '<p style="padding:20px">The solver could not start: ' + esc(err.message) + '</p>'; }
  })();
  // The one-time hand-over notice (gate 1D, blueprint rule 5), for an Atelier installed or bookmarked on its own: shown on
  // the hosted page when it was not opened from the shell, until the owner has seen it ("Got it") or the Command Center is
  // installed on this device. One record for both apps, on this device only: eveniunt-command-center-device.
  var CC_DEVICE = 'eveniunt-command-center-device'; // declared before pwa() below runs, which reads it at start-up
  function ccDevice() { try { return JSON.parse(localStorage.getItem(CC_DEVICE) || '{}') || {}; } catch (e) { return {}; } }
  // A7: on a phone the notice sits under the search on the Recipe part; elsewhere under the answer band (so the band stays within 24 px of the header, C8)
  var handoverEl; // the notice while it is shown (declared without a value: the hand-over runs at start-up)
  function placeHandover() {
    var el = handoverEl; if (!el) return;
    var q = $('#q'), field = q && q.closest('.ol-fld'), mast = $('#band') || document.querySelector('.ol-hdr');
    if (window.matchMedia('(max-width: 700px)').matches && field) field.insertAdjacentElement('afterend', el);
    else if (mast) mast.insertAdjacentElement('afterend', el);
  }
  function handover(home, name) {
    var d = ccDevice(), ref = document.referrer || '';
    var fromShell = ref.indexOf(home) === 0 && ref.slice(home.length).indexOf('/') < 0;
    if (d.installed || d.handoverSeen || fromShell) return;
    // on an iPhone or iPad every app installed on the home screen keeps its own copy of the browser's storage
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var el = document.createElement('aside'); el.className = 'handover am-note ol-r-out'; el.setAttribute('role', 'note'); el.setAttribute('data-handover', '1');
    el.innerHTML = '<div class="am-nh"><span class="am-nk">New home</span></div><p class="am-nt">The ' + esc(name) + ' is now part of the Eveniunt Command Center</p><p class="am-nx">One installable app for the Tracker, the Atelier and the modules to come. ' +
      'It reads the same save as this page, so nothing needs to move, and this icon keeps working.' +
      (ios ? ' On this device, each installed app keeps its own copy of the save: before you remove an icon, move your data with a transfer code, a backup or cloud sync.' : '') +
      '</p><div class="am-nb handover-acts"><a class="ol-btn-p" href="' + esc(home) + '">Open the Command Center</a><button type="button" class="ol-btn-q" data-handover-ok="1">Got it</button></div>';
    el.querySelector('[data-handover-ok]').addEventListener('click', function () {
      el.remove(); handoverEl = null;
      try { var n = ccDevice(); n.handoverSeen = Date.now(); localStorage.setItem(CC_DEVICE, JSON.stringify(n)); } catch (e) { /* private window: shown again next time */ }
    });
    handoverEl = el; placeHandover();
    window.matchMedia('(max-width: 700px)').addEventListener('change', placeHandover);
  }
  // ── installable app (hosted only; the single offline file is unchanged) ──
  (function pwa() {
    if (!HOSTED || !('serviceWorker' in navigator)) return;
    var link = document.createElement('link'); link.rel = 'manifest'; link.href = 'manifest.webmanifest'; document.head.appendChild(link);
    var tc = document.createElement('meta'); tc.name = 'theme-color'; tc.content = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#0f2234'; document.head.appendChild(tc);
    navigator.serviceWorker.register('sw.js').then(function () {
      // The first visit is not yet cross-origin isolated (this worker adds the headers), so the page reloads once, but only
      // once its OWN worker controls it (gate 1A finding F1, gate 1D). A site-wide worker that takes the page first, such as
      // the Command Center's at the site root, must not spend the one reload, or the page would stay on one core until the
      // next visit. A page that arrives isolated (the root worker isolates atelier/ since gate 1B) needs no reload at all.
      if (self.crossOriginIsolated) return;
      var once = false; try { once = sessionStorage.getItem('atelier-coi-reload') === '1'; } catch (e) { /* ignore */ }
      if (once) return;
      var own = new URL('sw.js', location.href).href;
      var mine = function () { var c = navigator.serviceWorker.controller; return !!c && c.scriptURL === own; };
      // A click on the way back to the Command Center, or a page already leaving, must not be cancelled by this one reload.
      var leaving = false;
      window.addEventListener('pagehide', function () { leaving = true; });
      document.addEventListener('click', function (e) { var t = e.target; if (t && t.closest && t.closest('a[data-cc-back]')) leaving = true; }, true);
      var go = function () { if (leaving) return; try { sessionStorage.setItem('atelier-coi-reload', '1'); } catch (e) { /* ignore */ } location.reload(); };
      if (mine()) return go();
      navigator.serviceWorker.addEventListener('controllerchange', function () { if (mine()) go(); });
    }).catch(function () { /* offline install unavailable; the page still works */ });
    var deferred = null, btn = document.createElement('button');
    btn.className = 'ol-btn-2 install-btn hidden'; btn.type = 'button'; btn.innerHTML = '<svg class="am-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg> Install app'; btn.setAttribute('data-install', '1');
    var tools = document.querySelector('.am-tools') || document.querySelector('.mast-tools'); if (tools) tools.insertBefore(btn, tools.firstChild);
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; btn.classList.remove('hidden'); });
    window.addEventListener('appinstalled', function () { btn.classList.add('hidden'); toast('Eveniunt Atelier installed'); });
    btn.addEventListener('click', function () { if (!deferred) return; deferred.prompt(); deferred.userChoice.then(function () { deferred = null; btn.classList.add('hidden'); }); });
    // The way back to the Command Center (gate 1D): the shell lives at the site root, one level up. The Main menu, first in
    // the shared header, with the app's pages beside it (hosted only).
    var home = new URL('../', location.href).href;
    var back = document.createElement('a'); back.className = 'ol-menu cc-back'; back.href = home; back.setAttribute('data-cc-back', '1'); back.setAttribute('aria-label', 'Back to the Command Center main menu');
    back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 3 12l6 6"/><rect x="12" y="5" width="4" height="4"/><rect x="17" y="5" width="4" height="4"/><rect x="12" y="11" width="4" height="4"/><rect x="17" y="11" width="4" height="4"/></svg><span class="cc-txt">Main menu</span>';
    var hin = document.querySelector('.ol-hdr-in'); if (hin) hin.insertBefore(back, hin.firstChild);
    var nav = document.querySelector('.ol-nav'); if (nav) nav.hidden = false;
    handover(home, 'Atelier');
  })();
  window.__atelier = { sectionFromS: sectionFromS, verdictKind: verdictKind, renderRotation: function () { renderRotation(); }, jobs: function () { return Object.keys(solver.jobs).length; }, SH: SH, switchChar: switchChar, flush: writeShared, S: S, threads: function () { return CORES; }, iconUrl: iconUrl, enName: function (k) { return EN_NAME[k]; }, solveNow: solveNow, openGuide: openGuide, guideReport: guideReport, call: function () { return call.apply(null, arguments); } };
})();
