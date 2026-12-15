// Independent adversarial tests for core.js (crafting foundation) using a
// synthetic catalog, since the real cosmic-db.json cannot be materialized offline.
'use strict';
const { C, check, eq, rejects } = require('./lib');

// Minimal structurally valid dataset: 2 missions, 3 recipes.
function synth() {
  return {
    cosmic: {
      100: { planet: 'sinus-ardorum', rank: 'D', tiers: [500, 800, 1200], ssh: 3, level: 90, reqCraftsmanship: 4000, reqControl: 4000 },
      101: { planet: 'sinus-ardorum', rank: 'D', tiers: [500, 800, 1200], ssh: 0, level: 90 },
      102: { planet: 'phaenna', rank: 'C', ssh: 0, level: 100 },
    },
    missions: [
      { id: 1, job: 0, planet: 'sinus-ardorum', rank: 'D', name: 'M1', recipes: [100, 101], objectives: [], minLevel: 90, timeLimitSec: 600, silver: 1200, gold: 2400, previousMission: null },
      { id: 2, job: 1, planet: 'phaenna', rank: 'C', name: 'M2', recipes: [102], objectives: [], minLevel: 100, timeLimitSec: 600, silver: 100, gold: 200, previousMission: 1 },
    ],
    condFlags: { '150': 3, '200': 0 },
  };
}
const rows = (data) => [
  { id: 100, job: 0, name: 'R100', expert: false, rlvl: 150, level: 90 },
  { id: 101, job: 0, name: 'R101', expert: true, rlvl: 150, level: 90 },
  { id: 102, job: 1, name: 'R102', expert: false, rlvl: 200, level: 100 },
];

check('E1 catalog accepts the synthetic dataset', () => {
  const c = C.catalog(synth());
  eq(c.byId.size, 2); eq(c.byRecipe.size, 3);
});

check('E2 catalog rejects dangling recipe links, duplicates and bad identities', () => {
  rejects(() => C.catalog({ ...synth(), missions: [{ ...synth().missions[0], recipes: [999] }, synth().missions[1]] }));
  rejects(() => C.catalog({ ...synth(), missions: [{ ...synth().missions[0], recipes: [100, 100] }, synth().missions[1]] }));
  rejects(() => C.catalog({ ...synth(), missions: [{ ...synth().missions[0], planet: 'phaenna' }, synth().missions[1]] })); // recipe planet mismatch
  rejects(() => C.catalog({ ...synth(), missions: [{ ...synth().missions[0], rank: 'EX' }, synth().missions[1]] }));
  rejects(() => C.catalog({ ...synth(), missions: [{ ...synth().missions[1], previousMission: 42 }, synth().missions[0]] }));
  rejects(() => C.catalog({ ...synth(), missions: [{ ...synth().missions[0], id: 2 }, synth().missions[1]] })); // duplicate id
  rejects(() => C.catalog({ ...synth(), cosmic: { ...synth().cosmic, 103: { planet: 'phaenna', rank: 'C', ssh: 0, level: 100 } } })); // recipe without mission
});

check('E3 inventory rejects job mismatch, duplicates, missing and non-cosmic extras', () => {
  const data = synth();
  eq(C.inventory(data, rows(data)).length, 3);
  rejects(() => C.inventory(data, [rows(data)[0], { ...rows(data)[1], job: 2 }, rows(data)[2]])); // mission/solver job mismatch
  rejects(() => C.inventory(data, [...rows(data), rows(data)[0]])); // duplicate
  rejects(() => C.inventory(data, rows(data).slice(1))); // missing recipe
  eq(C.inventory(data, [...rows(data), { id: 35829, job: 0, name: 'Outside', expert: false, rlvl: 0, level: 90 }]).length, 3); // non-cosmic ignored
  rejects(() => C.inventory(data, rows(data).map(r => r.id === 101 ? { ...r, expert: true, rlvl: 999 } : r))); // expert without condFlags
});

check('E4 request validates stats ranges and recipe requirements', () => {
  const data = synth();
  // request() is always called with inventory rows (solver row merged with cosmic meta):
  const row = { ...rows(data)[0], ...data.cosmic[100] };
  const ok = { level: 100, craftsmanship: 5000, control: 4800, cp: 700, manipulation: true };
  eq(C.request(data, row, ok).sshCharges, 3);
  rejects(() => C.request(data, row, { ...ok, level: 89 })); // below recipe level 90
  rejects(() => C.request(data, row, { ...ok, craftsmanship: 3999 })); // below reqCraftsmanship
  rejects(() => C.request(data, row, { ...ok, cp: 2001 }));
  // '0700' is accepted and normalized to 700 (documented in E5)
  rejects(() => C.request(data, row, { ...ok, cp: 700.5 }));
  rejects(() => C.request(data, { id: 35829 }, ok)); // non-cosmic
});

check('E5 leading-zero numeric strings are normalized, not rejected', () => {
  // Documented behavior probe: integer() accepts '0700' as 700 (digits-only test).
  const data = synth(); const row = rows(data)[0];
  const ok = { level: 100, craftsmanship: 5000, control: 4800, cp: '0700', manipulation: false };
  eq(C.request(data, row, ok).stats.cp, 700);
});

check('E6 setTarget tier selection and bounds', () => {
  const data = synth();
  const row = rows(data)[0];
  const req = C.request(data, row, { level: 100, craftsmanship: 5000, control: 4800, cp: 700, manipulation: false });
  eq(C.setTarget(req, data.cosmic[100], { maxQuality: 1200 }, 'auto').targetQuality, 1200); // tier 3 = max
  eq(C.setTarget(req, data.cosmic[100], { maxQuality: 1200 }, '1').targetQuality, 500);
  eq(C.setTarget(req, data.cosmic[100], { maxQuality: 1200 }, '2').targetQuality, 800);
  eq(C.setTarget(req, data.cosmic[100], { maxQuality: 2000 }, 'full').targetQuality, 2000);
  eq(C.setTarget(req, data.cosmic[100], { maxQuality: 2000 }, '3').targetQuality, 1200); // tier 3 within max
  rejects(() => C.setTarget(req, data.cosmic[100], { maxQuality: 499 }, '1')); // tier above max
  rejects(() => C.setTarget(req, data.cosmic[102], { maxQuality: 2000 }, '1')); // no tiers
  eq(C.setTarget(req, data.cosmic[102], { maxQuality: 2000 }, 'auto').targetQuality, 2000); // no tiers -> full
});

check('E7 evaluate rejects illegal actions, bad simulations and oversized macros', () => {
  const data = synth();
  const row = { ...rows(data)[0], expert: false };
  const req = C.request(data, row, { level: 100, craftsmanship: 5000, control: 4800, cp: 700, manipulation: false, initialQuality: 0 });
  const settings = { maxProgress: 100, maxQuality: 1000, maxDurability: 40, maxCp: 700, baseProgress: 100, baseQuality: 100, jobLevel: 100, initialQuality: 0 };
  const bridge = {
    actions: () => [{ key: 'BasicSynthesis', name: 'Basic Synthesis' }],
    simulate: () => ({ settings, steps: [{ progress: 120, quality: 300, durability: 30, cp: 700 }] }),
    macros: () => [{ text: '/ac \"Basic Synthesis\" <wait.3>', duration: 3 }],
  };
  const v = C.evaluate(bridge, {}, data, row, { ...req, targetQuality: 300 }, [0], false);
  eq([v.complete, v.normalOk, v.quality], [true, true, 300]);
  rejects(() => C.evaluate(bridge, {}, data, row, req, [5], false));   // unknown action index
  rejects(() => C.evaluate(bridge, {}, data, row, req, [-1], false));  // negative
  rejects(() => C.evaluate(bridge, {}, data, row, req, [], false));    // empty
  rejects(() => C.evaluate({ ...bridge, simulate: () => ({ settings, steps: [{ error: 'bad' }] }) }, {}, data, row, req, [0], false));
  rejects(() => C.evaluate({ ...bridge, macros: () => [{ text: Array(16).fill('/ac \"Basic Synthesis\" <wait.3>').join('\\n') }] }, {}, data, row, req, [0], false));
  rejects(() => C.evaluate({ ...bridge, macros: () => [] }, {}, data, row, req, [0], false));
  // expert row without condFlags for its rlvl:
  rejects(() => C.evaluate(bridge, {}, data, { ...row, expert: true, rlvl: 999 }, req, [0], false));
});

check('E8 guide guards: fresh-craft normal condition, listed conditions only', () => {
  const data = synth();
  const row = { ...rows(data)[1], expert: true, rlvl: 150 };
  const req = C.request(data, row, { level: 100, craftsmanship: 5000, control: 4800, cp: 700, manipulation: false });
  const rs = { maxProgress: 100, maxQuality: 1000, maxDurability: 40, maxCp: 700, baseProgress: 100, baseQuality: 100, jobLevel: 100, initialQuality: 0 };
  const st = C.guideSettings(data, row, req, rs, false);
  eq(st.condFlag, 3); eq(st.disabled.MaterialMiracle, true);
  const engine = {
    COND_NAMES: ['Normal', 'Good', 'Excellent'],
    initialState: () => ({ step: 0, quality: 0, progress: 0, durability: 40, cp: 700, done: 0 }),
    legalActions: () => [], successRate: () => 100, apply: () => ({}), recommend: () => ({}), A: {}, cpCost: () => 0, durCost: () => 0,
  };
  const init = engine.initialState();
  rejects(() => C.guideState(engine, st, init, '1'));  // step 0 must be Normal
  rejects(() => C.guideState(engine, st, init, 'x'));  // non-integer
  const s0 = C.guideState(engine, st, init, '0');
  eq(s0.cond, 0);
  rejects(() => C.guideState(engine, { ...st, condFlag: 1 }, { ...init, step: 1 }, '1')); // cond 1 not in flag 1? 1&(1<<1)=0 -> reject
  const st2 = { ...st, condFlag: 2 };
  eq(C.guideState(engine, st2, { ...init, step: 1 }, '1').cond, 1); // flag bit 1 set
  rejects(() => C.guideState(engine, st, { ...init, step: 1, done: 1 }, '0')); // craft already ended
  rejects(() => C.guideSettings(data, { ...row, expert: false }, req, rs, false)); // non-expert
  rejects(() => C.guideSettings(data, { ...row, rlvl: 999 }, req, rs, false)); // no condFlags
});

console.log(JSON.stringify(require('./lib').summary('core-adv'), null, 1));
