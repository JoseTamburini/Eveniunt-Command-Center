'use strict';
// Safety net for the Tracker's move into look B, build part 1 (TR-D1). Run: node tests/tracker-safety.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const CORE = path.join(__dirname, '..', 'src', 'core');
for (const f of ['save', 'model', 'codec', 'merge', 'ffxivcollect', 'cloud', 'links', 'storage']) require(path.join(CORE, f + '.js'));
const ET = globalThis.ET;
const IDX = ET.indexData(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'tracker-data.json'), 'utf8')));

const FIXTURE = path.join(__dirname, 'fixtures', 'tr-d1-backup.json');
const TEXT = fs.readFileSync(FIXTURE, 'utf8');
const DOC = JSON.parse(TEXT);
const SAVED = DOC.save.modules.tracker;
const FIELDS = ['ticks', 'excl', 'vals', 'avail', 'settings'];
// a setting added later (gameOrder) reads false when a file has none: compare the five the fixture holds
const five = (s) => { const o = Object.assign({}, s); if (!o.gameOrder) delete o.gameOrder; return o; };
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((n) => [n, x[n]])) : x));
// the names of the fields of a loaded state that differ from what the fixture file holds
function differences(st) {
  const out = FIELDS.filter((f) => canon(f === 'settings' ? five(st[f]) : st[f]) !== canon(SAVED[f]));
  if (canon(st.chars.map((c) => [c.id, c.name])) !== canon(DOC.save.chars.map((c) => [c.id, c.name]))) out.push('chars');
  return out;
}

test('TR-D1 a save written by the base build loads with every field equal', () => {
  const st = ET.importFile(TEXT);
  assert.deepEqual(differences(st), []);
  // the five settings the Tracker keeps today are each set away from their default in the fixture
  assert.deepEqual(SAVED.settings, { countLimited: true, countGone: true, countUnknown: true, links: false, gold: false });
  assert.deepEqual(five(st.settings), SAVED.settings);
  assert.equal(st.chars.length, 2);
});

test('TR-D1 the check can fail: a copy with one tick dropped, one setting flipped or one availability dropped is caught', () => {
  const dropTick = ET.importFile(TEXT); delete dropTick.ticks.c1[Object.keys(dropTick.ticks.c1)[0]];
  assert.deepEqual(differences(dropTick), ['ticks']);
  const flip = ET.importFile(TEXT); flip.settings.links = true;
  assert.deepEqual(differences(flip), ['settings']);
  const dropAvail = ET.importFile(TEXT); delete dropAvail.avail[Object.keys(dropAvail.avail)[0]];
  assert.deepEqual(differences(dropAvail), ['avail']);
});

test('TR-D1 one tick round-trips through a saved file and every other field stays equal', () => {
  const st = ET.importFile(TEXT);
  const key = ET.sectionKeys(IDX.sections.find((s) => s.id === 'mounts'))[5];
  assert.ok(!SAVED.ticks.c1[key]);
  const before = Object.keys(st.ticks.c1).length;
  ET.setTick(st, 'c1', key, true);
  const back = ET.importFile(ET.exportFile(st));
  assert.equal(Object.keys(back.ticks.c1).length, before + 1);
  assert.ok(back.ticks.c1[key]);
  for (const f of ['excl', 'vals', 'avail', 'settings']) assert.equal(canon(f === 'settings' ? five(back[f]) : back[f]), canon(SAVED[f]), f);
});
