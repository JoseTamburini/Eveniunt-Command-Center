// Independent adversarial tests for the isolated Cosmic save module (profiles.js),
// including the mount() Web Locks paths exercised through a minimal fake DOM.
'use strict';
const { P, craft, gather, check, eq, rejects, drain } = require('./lib');

const index = P.catalog(craft, gather);
eq(index.size, 1699);

function memStorage(initial = null) {
  let raw = initial;
  return {
    getItem: k => (k === P.KEY ? raw : null),
    setItem: (k, v) => { if (k !== P.KEY) throw new Error('wrong key'); raw = v; },
    _raw: () => raw, _set: v => { raw = v; },
  };
}

// ---------- decode / validate ----------
check('D1 production save (completionist tracker) is rejected', () => {
  rejects(() => P.validate({ ...P.empty(), app: 'eveniunt-completionist-tracker' }, index));
  rejects(() => P.decode(JSON.stringify({ ...P.empty(), app: 'eveniunt-completionist-tracker' }), index));
});

check('D2 future and non-numeric versions are rejected', () => {
  for (const version of [0, 3, -1, '2', 2.5, null]) rejects(() => P.validate({ ...P.empty(), version }, index));
});

check('D3 malformed JSON blocks the store without overwriting existing bytes', () => {
  const s = memStorage('{\"app\":\"eveniunt-cosmic-companion\",\"version\":2,');
  const db = P.store(s, index);
  eq(db.blocked(), true);
  eq(db.read(), P.empty());
  eq(s._raw(), '{\"app\":\"eveniunt-cosmic-companion\",\"version\":2,'); // untouched
  rejects(() => db.create('X'));
  db.import(JSON.stringify(P.empty())); // explicit import unblocks
  eq(db.blocked(), false);
});

check('D4 oversized raw save is rejected before parsing', () => {
  const giant = JSON.stringify(P.empty()) + ' '.repeat(2_000_001);
  rejects(() => P.decode(giant, index));
});

check('D5 character records reject bad ids, duplicate names, wrong shapes', () => {
  const base = P.empty();
  const mk = over => P.validate({ ...base, active: 'c1', characters: [{ id: 'c1', name: 'A', stats: {}, missions: {}, relic: {} }, ...([])] , ...over }, index);
  rejects(() => P.validate({ ...base, active: 'c1', characters: [{ id: 'c0', name: 'A', stats: {}, missions: {}, relic: {} }] }, index)); // id c0
  rejects(() => P.validate({ ...base, active: 'c1', characters: [{ id: 'c1', name: 'A', stats: {}, missions: {}, relic: {} }, { id: 'c2', name: 'a', stats: {}, missions: {}, relic: {} }] }, index)); // dup name (case-insensitive)
  rejects(() => P.validate({ ...base, active: 'cX', characters: [{ id: 'c1', name: 'A', stats: {}, missions: {}, relic: {} }] }, index)); // id pattern
  rejects(() => P.validate({ ...base, active: 'c2', characters: [{ id: 'c1', name: 'A', stats: {}, missions: {}, relic: {} }] }, index)); // active not in list
  rejects(() => P.validate({ ...base, active: null, characters: [{ id: 'c1', name: 'A', stats: {}, missions: {}, relic: {} }] }, index)); // characters but null active
  eq(P.validate({ ...base, active: 'c1', characters: [{ id: 'c1', name: 'A', stats: {}, missions: {}, relic: {} }] }, index).version, 2);
});

check('D6 mission records reject unknown ids, medal mismatches and id-string mismatches', () => {
  const withMissions = missions => P.validate({ ...P.empty(), active: 'c1', characters: [{ id: 'c1', name: 'A', stats: {}, missions, relic: {} }] }, index);
  rejects(() => withMissions({ '999999': { medal: 'gold' } }));   // not in catalog
  rejects(() => withMissions({ '496': { medal: 'platinum' } }));  // unsupported medal
  rejects(() => withMissions({ ' 496': { medal: 'gold' } }));     // id string mismatch
  rejects(() => withMissions({ '496': { medal: 'gold', extra: 1 } })); // extra field
  eq(withMissions({ '496': { medal: 'bronze' } }).characters[0].missions['496'].medal, 'bronze');
});

check('D7 v1 migration preserves missions and forbids v1 relic data', () => {
  const s = memStorage();
  const db = P.store(s, index);
  db.create('One'); db.record(496, 'gold');
  const v1 = JSON.stringify({ ...db.read(), version: 1 });
  s._set(v1);
  const migrated = P.store(s, index);
  eq(migrated.read().version, 2);
  eq(migrated.active().missions, { '496': { medal: 'gold' } });
  // v1 with relic content is unsupported:
  const bad = JSON.parse(v1); bad.characters[0].relic.CRP = { stage: 0, data: Array(7).fill(null) };
  s._set(JSON.stringify(bad));
  const db2 = P.store(s, index);
  eq(db2.blocked(), true);
  // direct decode of a v1-with-relic save also refuses:
  rejects(() => P.decode(JSON.stringify(bad), index));
});

check('D8 stats validation: job-specific fields, ranges, plain objects only', () => {
  eq(P.statsOK('CRP', { level: 100, craftsmanship: 1, control: 1, cp: 1, manipulation: false, heartAndSoul: false, quickInnovation: false, cosmicTool: false }), true);
  eq(P.statsOK('MIN', { level: 1, gathering: 1, perception: 1, gp: 0 }), true); // gp zero allowed
  eq(P.statsOK('CRP', { level: 0, craftsmanship: 1, control: 1, cp: 1, manipulation: false, heartAndSoul: false, quickInnovation: false, cosmicTool: false }), false);
  eq(P.statsOK('MIN', { level: 1, gathering: 1, perception: 1, gp: -1 }), false);
  eq(P.statsOK('MIN', { level: 1, gathering: 1, perception: 1 }), false); // missing gp
  eq(P.statsOK('MIN', { level: 1, gathering: 1, perception: 1, gp: 0, extra: 1 }), false);
  eq(P.statsOK('MIN', null), false);
  let threw=false; try { P.statsOK('MIN', { level: 1, gathering: 1, perception: 1, gp: 0 }); P.statsOK('XX', {}); } catch { threw=true; }
  eq(threw, true); // unknown job throws via keys()
});

// ---------- store(): stale writes, readback, denial ----------
check('D9 stale page cannot write over newer data', () => {
  const s = memStorage();
  const db = P.store(s, index);
  db.create('One');
  const other = P.store(s, index); // second page view
  other.rename('Newer');
  rejects(() => db.rename('Stale')); // fresh() guard
  eq(other.active().name, 'Newer');  // newer data intact
});

check('D10 stale page cannot export newer data as its own backup', () => {
  const s = memStorage();
  const db = P.store(s, index);
  db.create('One');
  const other = P.store(s, index);
  other.rename('Newer');
  rejects(() => db.export());
  eq(other.export().includes('Newer'), true);
});

check('D11 readback verification: a losing setItem leaves state unchanged', () => {
  const s = memStorage();
  let drop = false;
  const orig = s.setItem;
  s.setItem = (k, v) => { orig(k, v); if (drop) s._set('tampered'); };
  const db = P.store(s, index);
  db.create('One');
  drop = true;
  rejects(() => db.create('Two')); // write \"succeeded\" but readback mismatches
  eq(db.read().characters.length, 1); // state not updated
  eq(db.read().characters[0].name, 'One');
});

check('D12 storage denial: writes fail, state stays empty, existing bytes untouched', () => {
  const s = memStorage('{\"app\":\"eveniunt-cosmic-companion\",\"version\":2,\"active\":null,\"characters\":[]}');
  s.setItem = () => { throw new Error('denied'); };
  const db = P.store(s, index);
  rejects(() => db.create('No'));
  eq(db.read(), P.empty());
  eq(db.blocked(), false); // read worked; only writes denied
});

check('D13 import replaces whole save only after validation; cancel leaves data intact', () => {
  const s = memStorage();
  const db = P.store(s, index);
  db.create('Keep');
  const before = db.read();
  rejects(() => db.import('{\"app\":\"wrong\"}'));           // invalid backup refused
  eq(db.read(), before);                                  // unchanged
  const backup = P.store(memStorage(), index);
  backup.create('Other');
  db.import(JSON.stringify(backup.read()));               // accepted restore
  eq(db.active().name, 'Other');
});

check('D14 character/job/relic isolation across characters', () => {
  const s = memStorage();
  const db = P.store(s, index);
  db.create('A'); const a = db.active().id;
  db.saveStats('CRP', { level: 100, craftsmanship: 1, control: 1, cp: 1, manipulation: true, heartAndSoul: false, quickInnovation: false, cosmicTool: false });
  db.saveRelic('CRP', { stage: 3, data: [5, null, 0, null, null, null, null] });
  db.record(496, 'gold');
  db.create('B');
  eq(db.active().stats, {}); eq(db.active().missions, {}); eq(db.active().relic, {});
  db.switch(a);
  eq(db.active().stats.CRP.craftsmanship, 1);
  eq(db.active().relic.CRP.stage, 3);
  eq(db.active().missions['496'].medal, 'gold');
});

check('D15 record unrecorded deletes; medals only for missions with thresholds', () => {
  const s = memStorage();
  const db = P.store(s, index);
  db.create('A');
  db.record(496, 'gold'); // 496 has silver>0 and gold>0
  db.record(496, 'unrecorded');
  eq(db.active().missions, {});
  const noMedals = [...index.values()].find(m => !(m.silver > 0 && m.gold > 0));
  rejects(() => db.record(noMedals.id, 'gold'));
  db.record(noMedals.id, null); // plain completion allowed
  eq(db.active().missions[String(noMedals.id)], { medal: null });
});

// ---------- relic tables ----------
check('D16 twenty stages, seven columns, tier ends, monotone research targets', () => {
  eq(P.stages.length, 20);
  eq(P.stages.map(s => s.requirements.length).every(n => n === 7), true);
  eq(P.stages[0].requirements, [null, null, null, null, null, null, null]);
  eq(P.stages[19].requirements.every(n => n !== null), true);
  eq(P.tiers.map(t => t.end), [8, 13, 16, 19]);
  // within each column, targets are non-decreasing once they start:
  for (let c = 0; c < 7; c++) {
    const vals = P.stages.map(s => s.requirements[c]).filter(n => n !== null);
    for (let i = 1; i < vals.length; i++) eq(vals[i] >= vals[i - 1], true, 'column ' + c + ' not monotone');
  }
});

check('D17 unknown vs zero: null stays unknown, zero yields full target remaining', () => {
  const target = P.stages[9].requirements;
  const r = P.relicProgress({ stage: 8, data: Array(7).fill(null) });
  eq(r.remaining, target.map(() => null));
  const z = P.relicProgress({ stage: 8, data: Array(7).fill(0) });
  eq(z.remaining, target);
  const partial = P.relicProgress({ stage: 8, data: [3000, null, 0, 2000, 0, null, null] });
  eq(partial.remaining, [0, null, 3000, 0, null, null, null]);
  eq(P.relicProgress({ stage: 19, data: Array(7).fill(0) }).next, null);
});

check('D18 tierBonus boundaries: 0/1/2 -> 0/50/50, 3 -> 100, 5+ -> 150', () => {
  const mk = n => Object.fromEntries(P.craftJobs.slice(0, n).map(j => [j, { stage: 8, data: Array(7).fill(null) }]));
  eq(P.tierBonus({}, 0, 'CRP'), 0);
  eq(P.tierBonus(mk(1), 0, 'MIN'), 50);
  eq(P.tierBonus(mk(2), 0, 'MIN'), 50);
  eq(P.tierBonus(mk(3), 0, 'MIN'), 100);
  eq(P.tierBonus(mk(4), 0, 'MIN'), 100);
  eq(P.tierBonus(mk(5), 0, 'MIN'), 150);
  eq(P.tierBonus(mk(8), 0, 'MIN'), 150);
  // excluded job does not count; below-tier stage does not count:
  eq(P.tierBonus({ CRP: { stage: 8, data: Array(7).fill(null) } }, 0, 'CRP'), 0);
  eq(P.tierBonus({ CRP: { stage: 7, data: Array(7).fill(null) } }, 0, 'MIN'), 0);
  eq(P.tierBonus({ CRP: { stage: 13, data: Array(7).fill(null) } }, 1, 'MIN'), 50); // tier 1 needs end 13
});

check('D19 relic observation validation', () => {
  rejects(() => P.relicProgress({ stage: 20, data: Array(7).fill(null) }));
  rejects(() => P.relicProgress({ stage: -1, data: Array(7).fill(null) }));
  rejects(() => P.relicProgress({ stage: 0, data: Array(6).fill(null) }));
  rejects(() => P.relicProgress({ stage: 0, data: Array(7).fill(-1) }));
  rejects(() => P.relicProgress({ stage: 0, data: Array(7).fill(1.5) }));
  rejects(() => P.relicProgress({ stage: 0, data: Array(7).fill('5') }));
  eq(P.relicProgress({ stage: 0, data: Array(7).fill(0) }).next.name, 'Prototype v0.2');
});

// ---------- mount(): Web Locks, busy flag, dialogs, fake DOM ----------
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
  els.get('profile-gather-job').value = 'MIN'; // real select defaults to first option
  els.get('relic-job').value = 'CRP';
  return { getElementById: id => els.get(id) || fakeElement(id), createElement: () => fakeElement('dyn'), dispatchEvent: () => {}, _els: els };
}

const realSetTimeout = setTimeout;
function withGlobals(over, fn) {
  const saved = {};
  const props = { localStorage: undefined, navigator: undefined, confirm: undefined, location: undefined, addEventListener: undefined, setTimeout: undefined, ...over };
  for (const k of Object.keys(props)) {
    const desc = Object.getOwnPropertyDescriptor(globalThis, k);
    if (desc && !desc.configurable) { saved[k] = { skip: true }; continue; }
    saved[k] = { desc, had: k in globalThis };
    Object.defineProperty(globalThis, k, { value: props[k], configurable: true, writable: true });
  }
  // URL.createObjectURL / Blob used only by download; not exercised here.
  try { return fn(); }
  finally {
    for (const [k, s] of Object.entries(saved)) {
      if (s.skip) continue;
      if (s.had) Object.defineProperty(globalThis, k, s.desc);
      else delete globalThis[k];
    }
  }
}

check('D20 mount: lock granted -> write proceeds and status reports success', async () => {
  await withGlobals({
    localStorage: memStorage(),
    navigator: { locks: { request: (name, opts, cb) => Promise.resolve(cb({ name })) } },
    addEventListener: () => {}, confirm: () => true, location: {},
  }, async () => {
    const doc = fakeDocument();
    const api = P.mount(doc, craft, gather);
    doc._els.get('profile-name').value = 'Lock OK';
    await doc._els.get('profile-create').onclick();
    eq(doc._els.get('profile-status').textContent, 'Character created.');
    eq(api.active().name, 'Lock OK');
  });
});

check('D21 mount: lock unavailable -> write refused, no partial state', async () => {
  await withGlobals({
    localStorage: memStorage(),
    navigator: { locks: { request: (name, opts, cb) => Promise.resolve(cb(undefined)) } }, // lock NOT granted
    addEventListener: () => {}, confirm: () => true, location: {},
  }, async () => {
    const doc = fakeDocument();
    const api = P.mount(doc, craft, gather);
    doc._els.get('profile-name').value = 'Blocked';
    await doc._els.get('profile-create').onclick();
    eq(doc._els.get('profile-status').textContent.startsWith('Not saved: Another page is saving'), true);
    eq(api.active(), null); // nothing created
  });
});

check('D22 mount: SecurityError -> non-atomic fallback write proceeds', async () => {
  await withGlobals({
    localStorage: memStorage(),
    navigator: { locks: { request: () => Promise.reject(Object.assign(new Error('sec'), { name: 'SecurityError' })) } },
    addEventListener: () => {}, confirm: () => true, location: {},
  }, async () => {
    const doc = fakeDocument();
    const api = P.mount(doc, craft, gather);
    doc._els.get('profile-name').value = 'Fallback';
    await doc._els.get('profile-create').onclick();
    eq(doc._els.get('profile-status').textContent, 'Character created.');
    eq(api.active().name, 'Fallback'); // fallback wrote without the lock
  });
});

check('D23 mount: other lock errors still fail the write', async () => {
  await withGlobals({
    localStorage: memStorage(),
    navigator: { locks: { request: () => Promise.reject(new Error('AbortError')) } },
    addEventListener: () => {}, confirm: () => true, location: {},
  }, async () => {
    const doc = fakeDocument();
    const api = P.mount(doc, craft, gather);
    doc._els.get('profile-name').value = 'Nope';
    await doc._els.get('profile-create').onclick();
    eq(doc._els.get('profile-status').textContent.startsWith('Not saved: AbortError'), true);
    eq(api.active(), null);
  });
});

check('D24 mount: concurrent attempts serialize via the busy flag', async () => {
  await withGlobals({
    localStorage: memStorage(),
    navigator: { locks: { request: (n, o, cb) => new Promise(res => realSetTimeout(() => res(cb({ name: n })), 20)) } },
    addEventListener: () => {}, confirm: () => true, location: {}, setTimeout: f => realSetTimeout(f, 0),
  }, async () => {
    const doc = fakeDocument();
    const api = P.mount(doc, craft, gather);
    doc._els.get('profile-name').value = 'First';
    const inFlight = doc._els.get('profile-create').onclick();
    doc._els.get('profile-name').value = 'Second';
    await doc._els.get('profile-create').onclick(); // second attempt while first is in flight
    eq(doc._els.get('profile-status').textContent, 'Another save is in progress. Try again.');
    await inFlight;
    eq(api.active().name, 'First'); // only the first write landed
    eq((await P.store({ getItem: () => null, setItem: () => {} }, index).read()).characters.length, 0); // sanity
  });
});

check('D25 mount: canceled restore leaves the save untouched; accepted restore replaces it', async () => {
  await withGlobals({
    localStorage: memStorage(),
    navigator: { locks: { request: (n, o, cb) => Promise.resolve(cb({ name: n })) } },
    addEventListener: () => {}, confirm: () => false, location: {}, // cancel first
  }, async () => {
    const doc = fakeDocument();
    const api = P.mount(doc, craft, gather);
    doc._els.get('profile-name').value = 'Original';
    await doc._els.get('profile-create').onclick();
    const backupStore = P.store(memStorage(), index);
    backupStore.create('FromBackup');
    doc._els.get('profile-transfer').value = JSON.stringify(backupStore.read());
    await doc._els.get('profile-import').onclick();
    eq(api.active().name, 'Original'); // canceled -> unchanged
    globalThis.confirm = () => true; // now accept
    await doc._els.get('profile-import').onclick();
    eq(api.active().name, 'FromBackup'); // accepted -> replaced
  });
});

check('D26 mount: export refused while a save is in progress; works afterwards', async () => {
  await withGlobals({
    localStorage: memStorage(),
    navigator: { locks: { request: (n, o, cb) => new Promise(res => realSetTimeout(() => res(cb({ name: n })), 20)) } },
    addEventListener: () => {}, confirm: () => true, location: {}, setTimeout: f => realSetTimeout(f, 0),
  }, async () => {
    const doc = fakeDocument();
    const api = P.mount(doc, craft, gather);
    doc._els.get('profile-name').value = 'Busy';
    const inFlight = doc._els.get('profile-create').onclick();
    doc._els.get('profile-export').onclick(); // during save
    eq(doc._els.get('profile-status').textContent, 'A save is in progress. Export after it finishes.');
    await inFlight;
    doc._els.get('profile-export').onclick();
    eq(doc._els.get('profile-transfer').value.includes('Busy'), true);
    eq(api.active().name, 'Busy');
  });
});

check('D27 mount: unreadable storage reports blocked without overwriting', () => {
  withGlobals({ localStorage: memStorage('not json at all'), addEventListener: () => {}, confirm: () => true, location: {} }, () => {
    const doc = fakeDocument();
    const api = P.mount(doc, craft, gather);
    eq(api.active(), null);
    eq(doc._els.get('profile-status').textContent.includes('could not be read'), true);
  });
});

(async () => {
  await drain(); // await all async mount/lock checks
  const s = require('./lib').summary('profiles-adv');
  console.log(JSON.stringify(s, null, 1));
  process.exitCode = s.failed ? 1 : 0;
})();
