// Shared harness for the independent adversarial review of the Cosmic module
// (ASG-20261214-cosmic-final-acceptance-vibe-work-004).
//
// Locates the Cosmic module in this order:
//   1. the COSMIC_REPO environment variable,
//   2. the repository root when this file is checked out at
//      cosmic/reviews/ASG-20261214-cosmic-final-acceptance-vibe-work-004/evidence/
//      (four directories up),
//   3. the reviewer's original sandbox path.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const CANDIDATES = [
  process.env.COSMIC_REPO,
  path.join(__dirname, '..', '..', '..', '..'),
  '/home/user/review/repo/cosmic/..',
].filter(Boolean);
const REPO = CANDIDATES.find(p => fs.existsSync(path.join(p, 'cosmic', 'src', 'profiles.js')));
if (!REPO) throw new Error('Cosmic module not found; set COSMIC_REPO to the repository root.');

function load(name) { return require(path.join(REPO, 'cosmic', name)); }
function read(p) { return fs.readFileSync(path.join(REPO, 'cosmic', p), 'utf8'); }

const gatherDoc = JSON.parse(read('data/gathering.json'));
const fisherDoc = JSON.parse(read('data/fisher.json'));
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

const P = load('src/profiles.js');
const G = load('src/gathering.js');
const C = load('src/core.js');

let passed = 0, failed = 0; const failures = []; const asyncQueue = [];
function check(name, fn) {
  try {
    const r = fn();
    if (r && typeof r.then === 'function') asyncQueue.push(async () => { try { await r; passed++; } catch (e) { failed++; failures.push(name + ': ' + (e && e.message ? e.message : String(e))); } });
    else passed++;
  }
  catch (e) { failed++; failures.push(name + ': ' + (e && e.message ? e.message : String(e))); }
}
function eq(a, b, msg) {
  const ja = JSON.stringify(a), jb = JSON.stringify(b);
  if (ja !== jb) throw new Error((msg || 'eq') + ': ' + ja + ' != ' + jb);
}
function rejects(fn, msg) {
  let threw = false;
  try { fn(); } catch { threw = true; }
  if (!threw) throw new Error(msg || 'expected rejection, but call succeeded');
}
async function drain() { for (const t of asyncQueue.splice(0)) await t(); }
function summary(label) { return { label, passed, failed, failures }; }

module.exports = { REPO, load, read, gatherDoc, fisherDoc, gather, craft, P, G, C, check, eq, rejects, summary, drain, CRAFT_JOBS };
