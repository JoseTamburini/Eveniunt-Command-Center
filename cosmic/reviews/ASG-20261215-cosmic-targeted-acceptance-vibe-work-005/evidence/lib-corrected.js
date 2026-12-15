// Corrected reviewer harness for ASG-20261215-cosmic-targeted-acceptance-vibe-work-005.
// Reviewer: Vibe Work (GLM 5.3), independent acceptance reviewer. Reviewer-owned code;
// shares no code with the developer's cosmic/tests/*.
//
// Corrections relative to assignment 004's evidence/lib.js + evidence/profiles-adv.test.js
// (which remain immutable at commit 8dec5b76769ecdeaca5887e2050f9919b2d1486a):
//  1. withGlobals is async and awaits the test callback BEFORE restoring mocked globals.
//     004 restored in a synchronous finally while awaited callbacks were still pending;
//     after the first await inside a test, the app under test ran against the real Node
//     globals. In D25 this made the "canceled restore" pass vacuously: the import crashed
//     on the restored root.confirm ("root.confirm is not a function") instead of exercising
//     the mocked confirmation dialog, and the later "accepted restore" bypassed Web Locks
//     entirely (Node's navigator has no locks).
//  2. Async checks execute strictly serially, and any failure or rejection forces exit code 1.
//  3. Unhandled rejections fail the run; no silent success is possible.
//
// Module under test: byte-exact cosmic/src/profiles.js of exact candidate
// e3d70610d99ef66a66cb901c54f2f28a7929d714 (git blob fa51711d30f9c1161c4bbeefd26ab442329cffc2,
// re-verified in this environment immediately before execution; see evidence/verify-inputs.sh).
//
// Data provenance: the pinned cosmic/data/gathering.json (blob e7db8a2b640d18618720685c74194b370aac7846)
// and fisher.json (blob 8bcd2f3a83ff912302932c005c7aa52e550484f7) are the real candidate bytes.
// The crafting inventory is SYNTHETIC with the true ID partition (1,699 - 475 + 16 = 1,240),
// exactly as in 004: the real 2.9MB cosmic-db.json is not transportable through the reviewer's
// tools. Catalog content does not influence the mount()/lock/confirm/restore behaviors tested
// by targeted-restore.test.js; all-jobs.test.js exercises save-module semantics that are also
// catalog-content-independent (mission records use one catalog-verified id).
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.join(__dirname, '..', 'repo');
const P = require(path.join(REPO, 'cosmic', 'src', 'profiles.js'));

const gatherDoc = JSON.parse(fs.readFileSync(path.join(REPO, 'cosmic', 'data', 'gathering.json'), 'utf8'));
const fisherDoc = JSON.parse(fs.readFileSync(path.join(REPO, 'cosmic', 'data', 'fisher.json'), 'utf8'));
const gather = gatherDoc.missions;

const CRAFT_JOBS = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL'];
const byGatherId = new Map(gather.map(m => [m.id, m]));
const craft = [];
for (let id = 1; id <= 1699; id++) {
  const g = byGatherId.get(id);
  if (g && g.craftJob === null) continue;
  if (g) craft.push({ id, name: g.name, job: CRAFT_JOBS.indexOf(g.craftJob), planet: g.planet, silver: g.silver, gold: g.gold });
  else craft.push({ id, name: 'Synthetic craft ' + id, job: 0, planet: 'sinus-ardorum', silver: 100, gold: 200 });
}
const index = P.catalog(craft, gather);

function memStorage(initial = null) {
  let raw = initial;
  return {
    getItem: k => (k === P.KEY ? raw : null),
    setItem: (k, v) => { if (k !== P.KEY) throw new Error('wrong key'); raw = v; },
    _raw: () => raw, _set: v => { raw = v; },
  };
}

// Minimal fake DOM, same element set as 004 (mirrors cosmic/src/companion.html).
function fakeElement(id) {
  return {
    id, value: '', textContent: '', disabled: false, checked: false, files: [],
    options: [], selectedOptions: [{ textContent: '' }], children: [],
    append(c) { this.children.push(c); }, replaceChildren() { this.children = []; },
    addEventListener() {}, setAttribute() {}, click() {},
    inputValue() { return this.value; },
  };
}
function fakeDocument() {
  const els = new Map();
  const ids = ['profile-status','profile-select','profile-name','profile-count','profile-gather-job',
    'profile-level','profile-gathering','profile-perception','profile-gp','profile-gather-save',
    'relic-job','relic-stage','relic-save','relic-clear','relic-progress',
    'relic-data-0','relic-data-1','relic-data-2','relic-data-3','relic-data-4','relic-data-5','relic-data-6',
    'profile-rename','profile-create','profile-reload','profile-transfer','profile-export',
    'profile-download','profile-file','profile-import','craft-save-feedback'];
  for (const id of ids) els.set(id, fakeElement(id));
  els.get('profile-gather-job').value = 'MIN';
  els.get('relic-job').value = 'CRP';
  return { getElementById: id => els.get(id) || fakeElement(id), createElement: () => fakeElement('dyn'), dispatchEvent: () => {}, _els: els };
}

const realSetTimeout = setTimeout;

// Corrected, async-safe withGlobals: mocked globals remain installed until the awaited
// callback settles; restoration happens in finally even on rejection.
async function withGlobals(over, fn) {
  const saved = {};
  const props = { localStorage: undefined, navigator: undefined, confirm: undefined, location: undefined, addEventListener: undefined, setTimeout: undefined, ...over };
  for (const k of Object.keys(props)) {
    const desc = Object.getOwnPropertyDescriptor(globalThis, k);
    if (desc && !desc.configurable) { saved[k] = { skip: true }; continue; }
    saved[k] = { desc, had: k in globalThis };
    Object.defineProperty(globalThis, k, { value: props[k], configurable: true, writable: true });
  }
  try { return await fn(); }
  finally {
    for (const [k, s] of Object.entries(saved)) {
      if (s.skip) continue;
      if (s.had) Object.defineProperty(globalThis, k, s.desc);
      else delete globalThis[k];
    }
  }
}

// 004's synchronous-finally variant, reproduced verbatim (structure) ONLY so that
// targeted-restore.test.js can demonstrate the documented D25 false pass. Do not use
// for genuine checks.
function buggyWithGlobals(over, fn) {
  const saved = {};
  const props = { localStorage: undefined, navigator: undefined, confirm: undefined, location: undefined, addEventListener: undefined, setTimeout: undefined, ...over };
  for (const k of Object.keys(props)) {
    const desc = Object.getOwnPropertyDescriptor(globalThis, k);
    if (desc && !desc.configurable) { saved[k] = { skip: true }; continue; }
    saved[k] = { desc, had: k in globalThis };
    Object.defineProperty(globalThis, k, { value: props[k], configurable: true, writable: true });
  }
  try { return fn(); }
  finally {
    for (const [k, s] of Object.entries(saved)) {
      if (s.skip) continue;
      if (s.had) Object.defineProperty(globalThis, k, s.desc);
      else delete globalThis[k];
    }
  }
}

// Instrumented Web Locks mock: counts requests/grants; grant, delay and rejectName are
// mutable at runtime so a scenario can flip lock availability between operations.
function lockEnv(opts = {}) {
  const counter = { requests: 0, granted: 0, grant: opts.grant !== false, delay: opts.delay || 0, rejectName: opts.rejectName || null, names: [] };
  const navigator = { locks: { request: async (name, options, cb) => {
    counter.names.push(name);
    counter.requests++;
    if (counter.rejectName) { const e = new Error(counter.rejectName === 'SecurityError' ? 'sec' : counter.rejectName); e.name = counter.rejectName; throw e; }
    if (counter.delay) await new Promise(r => realSetTimeout(r, counter.delay));
    if (!counter.grant) return cb(undefined);
    counter.granted++;
    return cb({ name });
  } } };
  return { navigator, counter };
}

// Instrumented confirm mock: counts calls, consumes answers per call, records messages.
function confirmEnv(answers) {
  const counter = { calls: 0, answers, messages: [] };
  const confirm = msg => { counter.messages.push(msg); const a = counter.answers[counter.calls]; counter.calls++; return a; };
  return { confirm, counter };
}

// Serial runner: a failure or rejection fails the whole run; exit code is forced nonzero.
let passed = 0, failed = 0; const failures = [];
async function run(name, fn) {
  try { await fn(); passed++; }
  catch (e) { failed++; failures.push(name + ': ' + (e && e.message ? e.message : String(e))); }
}
function eq(a, b, msg) {
  const ja = JSON.stringify(a), jb = JSON.stringify(b);
  if (ja !== jb) throw new Error((msg || 'eq') + ': ' + ja + ' != ' + jb);
}
function ok(v, msg) { if (!v) throw new Error(msg || 'expected truthy, got ' + JSON.stringify(v)); }
function summary(label) { return { label, passed, failed, failures }; }
process.on('unhandledRejection', e => { failed++; failures.push('unhandledRejection: ' + (e && e.message ? e.message : String(e))); });

module.exports = { REPO, P, gatherDoc, fisherDoc, gather, craft, index, CRAFT_JOBS,
  memStorage, fakeElement, fakeDocument, withGlobals, buggyWithGlobals, lockEnv, confirmEnv,
  run, eq, ok, summary, realSetTimeout };
