'use strict';
// "Keep the game's order" (TR-G1, TR-G2, TR-G4) at the level of the saved data. Run: cd tracker && node tests/tracker-gameorder.test.js
// Before the fix, TR-G1 and TR-G2 fail (the setting is thrown away when a save is checked and is not merged);
// TR-G4 passes before and after. The page itself is tested by TR-G3 in the browser test of this build.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const CORE = path.join(__dirname, '..', 'src', 'core');
for (const f of ['save', 'model', 'codec', 'merge', 'ffxivcollect', 'cloud', 'links', 'storage']) require(path.join(CORE, f + '.js'));
const ET = globalThis.ET;

const copy = (x) => JSON.parse(JSON.stringify(x));
// a checked state with the switch set to `value` (undefined: no gameOrder key at all, as an older build writes it)
function stateWith(value) {
  const st = ET.newState(['Tamsin Reed', 'Joss Marlowe']);
  if (value === undefined) delete st.settings.gameOrder; else st.settings.gameOrder = value;
  return st;
}

test('TR-G1 a save with gameOrder true keeps it when checked; a missing one reads as false', () => {
  const on = ET.validateState(copy(stateWith(true)));
  assert.strictEqual(on.settings.gameOrder, true);
  const missing = ET.validateState(copy(stateWith(undefined)));
  assert.strictEqual(missing.settings.gameOrder, false);
  const junk = ET.validateState(Object.assign(copy(stateWith(true)), { settings: { gameOrder: 'yes' } }));
  assert.strictEqual(junk.settings.gameOrder, false, 'only the value true counts');
  // the five settings that were there before are untouched by the new one
  assert.deepEqual(Object.assign({}, on.settings, { gameOrder: undefined }), { countLimited: false, countGone: false, countUnknown: false, links: true, gold: true, gameOrder: undefined });
});

test('TR-G1 the switch survives a backup file written and read back', () => {
  const st = stateWith(true);
  const back = ET.importFile(ET.exportFile(st));
  assert.strictEqual(back.settings.gameOrder, true);
});

const merge = (base, local, remote, choices) => {
  const res = ET.threeWay(ET.portable(base), ET.portable(local), ET.portable(remote));
  const st = ET.applyMerge(copy(local), res, choices || {});
  return { res, st };
};

test('TR-G2 a change made on one side only is taken, in either direction', () => {
  const off = stateWith(false), on = stateWith(true);
  let r = merge(off, on, off);
  assert.deepEqual(r.res.conflicts, []);
  assert.strictEqual(r.st.settings.gameOrder, true, 'turned on here only');
  r = merge(off, off, on);
  assert.deepEqual(r.res.conflicts, []);
  assert.strictEqual(r.st.settings.gameOrder, true, 'turned on there only');
  r = merge(on, off, on);
  assert.deepEqual(r.res.conflicts, []);
  assert.strictEqual(r.st.settings.gameOrder, false, 'turned off here only');
});

test('TR-G2 both sides turning it on is no conflict', () => {
  const off = stateWith(false), on = stateWith(true);
  const r = merge(off, on, on);
  assert.deepEqual(r.res.conflicts, []);
  assert.strictEqual(r.st.settings.gameOrder, true);
});

test('TR-G2 a copy from an older build (no gameOrder key) against a new change: asked, and either choice is kept', () => {
  const off = stateWith(false), on = stateWith(true), older = stateWith(undefined);
  const res = ET.threeWay(ET.portable(off), ET.portable(on), ET.portable(older));
  assert.deepEqual(res.conflicts.map((c) => [c.id, c.local, c.remote]), [['s|gameOrder', 'true', null]]);
  assert.strictEqual(ET.applyMerge(copy(on), res, { 's|gameOrder': 'local' }).settings.gameOrder, true, 'keeping this device keeps the switch');
  assert.strictEqual(ET.applyMerge(copy(on), res, {}).settings.gameOrder, true, 'with no answer nothing is dropped');
});

// today's line 101 of src/core/model.js, kept here as it is, so the test still shows what an older tab does after the fix
const oldSettings = (s) => ({ countLimited: s.countLimited === true, countGone: s.countGone === true, countUnknown: s.countUnknown === true, links: s.links !== false, gold: s.gold !== false });

test('TR-G4 an older build checking a save with gameOrder true loses only that switch', () => {
  const st = stateWith(true);
  const idx = ET.indexData(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'tracker-data.json'), 'utf8')));
  const k = ET.sectionKeys(idx.sections.find((s) => s.id === 'mounts'))[0];
  ET.setTick(st, 'c1', k, true);
  st.settings.countGone = true; st.settings.links = false;
  const older = copy(st);
  older.settings = oldSettings(older.settings);
  assert.strictEqual(older.settings.gameOrder, undefined, 'the older build drops the new switch');
  assert.deepEqual(older.ticks, st.ticks);
  assert.deepEqual(older.excl, st.excl);
  assert.deepEqual(older.vals, st.vals);
  assert.deepEqual(older.avail, st.avail);
  assert.deepEqual(older.chars, st.chars);
  const kept = Object.assign({}, st.settings); delete kept.gameOrder;
  assert.deepEqual(older.settings, kept, 'every other setting is equal');
});
