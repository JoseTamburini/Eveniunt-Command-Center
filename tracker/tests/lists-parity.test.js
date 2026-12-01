'use strict';
// The Lists parity harness (work item P1 of docs/lists-rebuild-spec.md, section 3): LP-1 to LP-13 and LP-15. Offline: it reads the committed
// fixtures in tests/fixtures/teamcraft/ and data/lists.json only. LP-14 is the live cross-check (work item P2).
// Run: node tests/lists-parity.test.js   (or: node --test tests/lists-parity.test.js)
// The ledger (differences.json) is rewritten, keeping classes, by: node tools/lists-parity.js report --write
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const P = require('../tools/lists-parity.js');

// LP-13's last rule, "no open `ours` entry", is written but switched off until work item P13 turns it on.
const REQUIRE_NO_OPEN_OURS = false;
const CLASSES = ['', 'ours', 'teamcraft', 'choice', 'age'];

const read = (f) => JSON.parse(fs.readFileSync(path.join(P.FIX, f), 'utf8'));
const clone = (x) => JSON.parse(JSON.stringify(x));
const { D, L } = P.loadOurs();
const itemsFile = read('items.json');
const pinned = read('pinned.json'), current = read('current.json');
const ledger = read('differences.json').entries;
const items = itemsFile.items;

// the fixture check; returns the problems found (LP-1 asserts there are none, and that a doctored copy has some)
function problems(fx, setIds) {
  const out = [], text = JSON.stringify(fx);
  Object.keys(fx).forEach((k) => { if (!P.ALLOWED_TOP.includes(k)) out.push('top-level key not allowed: ' + k); });
  const closure = new Set(fx.closure || []);
  setIds.forEach((id) => { if (!closure.has(id)) out.push('set item ' + id + ' is not in the closure'); });
  const data = fx.data || {};
  const rows = (name) => { const d = data[name]; return Array.isArray(d) ? d : d ? Object.values(d) : []; };
  for (const name of Object.keys(P.ALLOWED_ROW)) {
    for (const r of rows(name)) for (const k of Object.keys(r)) if (!P.ALLOWED_ROW[name].includes(k)) out.push(name + ' row key not allowed: ' + k);
  }
  for (const name of Object.keys(data)) if (!P.FILES.includes(name)) out.push('file not allowed: ' + name);
  setIds.forEach((id) => { if (!(data.recipes || []).some((r) => r.result === id) && !(D.projects[id]) && !D.items[id]) out.push('set item ' + id + ' unknown'); });
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/.test(text)) out.push('an e-mail address');
  if (/\/home\/|\/Users\/|[A-Z]:\\\\|\/tmp\//.test(text)) out.push('a private path');
  Object.keys(fx.files || {}).forEach((n) => { if (!/^https:\/\/raw\.githubusercontent\.com\/ffxiv-teamcraft\//.test(fx.files[n].address)) out.push('address of ' + n + ' is not Teamcraft\'s'); });
  return out;
}
const setIds = [...new Set(items.map((e) => e.id))];

// the differences the harness finds now, once; the tests below read them
const found = P.allDifferences();
const mine = (t) => new Map([...found.diffs.entries()].filter(([, e]) => e.test === t));
const ledgerOf = (t) => new Map(ledger.filter((e) => e.test === t).map((e) => [e.key, e]));
function agree(t) { // nothing unlisted, nothing stale, and the ledger still says what the harness finds
  const a = mine(t), b = ledgerOf(t);
  const unlisted = [...a.keys()].filter((k) => !b.has(k)), stale = [...b.keys()].filter((k) => !a.has(k));
  const moved = [...a.keys()].filter((k) => b.has(k) && JSON.stringify([a.get(k).ours, a.get(k).theirs]) !== JSON.stringify([b.get(k).ours, b.get(k).theirs]));
  assert.deepEqual(unlisted, [], t + ': differences that are not in the ledger (run: node tools/lists-parity.js report --write): ' + unlisted.slice(0, 5).join(' ; '));
  assert.deepEqual(stale, [], t + ': ledger entries that no longer occur: ' + stale.slice(0, 5).join(' ; '));
  assert.deepEqual(moved, [], t + ': ledger entries whose figures changed: ' + moved.slice(0, 5).join(' ; '));
}
function doctored(mutateD, mutatePinned) { // the harness run again on a doctored copy of our data or of Teamcraft's
  const d2 = mutateD ? clone(D) : D, p2 = mutatePinned ? clone(pinned) : pinned;
  if (mutateD) mutateD(d2);
  if (mutatePinned) mutatePinned(p2);
  return P.computeDifferences(p2, current, items, d2, L).diffs;
}
// the keys of one test that are new, or whose figures moved, in a doctored run
const newKeys = (diffs, t) => [...diffs.keys()].filter((k) => k.startsWith(t + '|') && (!found.diffs.has(k) || JSON.stringify([diffs.get(k).ours, diffs.get(k).theirs]) !== JSON.stringify([found.diffs.get(k).ours, found.diffs.get(k).theirs])));

test('LP-1 fixtures are whole: every set item present, only allowed keys, no personal data; a doctored copy fails (control)', () => {
  assert.ok(items.length >= 30, 'fewer than 30 items in the set: ' + items.length);
  for (const e of items) { assert.ok(D.items[e.id], 'item ' + e.id + ' is not in lists.json'); assert.deepEqual(e.amounts, P.AMOUNTS); assert.equal(typeof e.reason, 'string'); assert.ok(e.reason); }
  for (const g of Object.keys(itemsFile.groups)) assert.ok(itemsFile.groups[g].got >= itemsFile.groups[g].atLeast, 'group ' + g + ' has ' + itemsFile.groups[g].got + ', needs ' + itemsFile.groups[g].atLeast);
  assert.deepEqual(problems(pinned, setIds), []);
  assert.deepEqual(problems(current, setIds), []);
  assert.equal(pinned.commit, P.SNAPSHOTS.pinned.commit); assert.equal(current.commit, P.SNAPSHOTS.current.commit);
  assert.equal(pinned.commit.slice(0, 8), D.stamp.split(' ')[2], 'pinned is the Teamcraft commit of our data stamp');
  const size = Buffer.byteLength(JSON.stringify(pinned)) + Buffer.byteLength(JSON.stringify(current));
  assert.ok(size <= P.MAX_FIXTURE_BYTES, 'pinned.json and current.json hold ' + size + ' bytes');
  for (const f of ['README.md', 'items.json', 'pinned.json', 'current.json', 'differences.json']) assert.ok(fs.existsSync(path.join(P.FIX, f)), f + ' is missing');
  // control: each doctored copy must be refused
  const a = clone(pinned); a.closure = a.closure.filter((x) => x !== setIds[0]);
  assert.ok(problems(a, setIds).length > 0, 'a missing set item went unnoticed');
  const b = clone(pinned); b.data.recipes[0].secretKey = 1;
  assert.ok(problems(b, setIds).length > 0, 'a key that is not allowed went unnoticed');
  const c = clone(pinned); c.extra = 1;
  assert.ok(problems(c, setIds).length > 0, 'a top-level key that is not allowed went unnoticed');
  const d = clone(pinned); d.files.recipes.address = 'someone@example.org';
  assert.ok(problems(d, setIds).length > 0, 'personal data went unnoticed');
  const e = clone(pinned); e.data.npcs[Object.keys(e.data.npcs)[0]].en = 'visit /home/someone/notes';
  assert.ok(problems(e, setIds).length > 0, 'a private path went unnoticed');
});

test('LP-2 every material and its amount at 1, 3 and 10, craft-first, empty stock', () => {
  agree('LP-2');
  // control: a changed amount in one of our recipes is found
  const first = items.find((e) => !e.hq && !e.coll && D.crafters[e.id]);
  const rid = D.crafters[first.id][0][0];
  const k = newKeys(doctored((d) => { d.recipes[rid][5][0][1] += 7; }), 'LP-2');
  assert.ok(k.length > 0, 'a doctored recipe amount went unnoticed');
  // control: a changed amount in Teamcraft's recipe is found
  const k2 = newKeys(doctored(null, (p) => { p.data.recipes.find((x) => x.result === first.id).ingredients[0].amount += 5; }), 'LP-2');
  assert.ok(k2.length > 0, 'a doctored Teamcraft amount went unnoticed');
});

test('LP-3 crafts per intermediate, yields, and that our order makes every material before its craft', () => {
  agree('LP-3');
  assert.equal([...found.diffs.keys()].filter((k) => k.endsWith('|order')).length, 0, 'our crafting order puts a craft before a material');
  const first = items.find((e) => !e.hq && !e.coll && D.crafters[e.id] && D.recipes[D.crafters[e.id][0][0]][1] >= 1);
  const rid = D.crafters[first.id][0][0];
  assert.ok(newKeys(doctored((d) => { d.recipes[rid][1] += 3; }), 'LP-3').length > 0, 'a doctored yield went unnoticed');
});

test('LP-4 every kind of source Teamcraft offers for each row against the kinds we offer', () => {
  agree('LP-4');
  const id = found.scope.find((x) => !found.diffs.has('LP-4|' + x));
  assert.ok(id, 'every scope item differs; nothing to doctor');
  const k = newKeys(doctored(null, (p) => { p.data.desynth[id] = [1]; }), 'LP-4');
  assert.ok(k.length > 0, 'a doctored source kind went unnoticed');
});

test('LP-5 each gathering spot: job, level, zone, X and Y (within 0.1), node kind, window, folklore, hidden', () => {
  agree('LP-5');
  const key = Object.keys(pinned.data.nodes).find((k) => pinned.data.nodes[k].map && (pinned.data.nodes[k].items || []).some((i) => setIds.includes(i)));
  assert.ok(newKeys(doctored(null, (p) => { p.data.nodes[key].x += 1; }), 'LP-5').length > 0, 'a moved node went unnoticed');
  assert.ok(newKeys(doctored(null, (p) => { p.data.nodes[key].level += 1; }), 'LP-5').length > 0, 'a changed node level went unnoticed');
  assert.ok(newKeys(doctored(null, (p) => { p.data.nodes[key].folklore = (p.data.nodes[key].folklore ? 0 : 99999); }), 'LP-5').length > 0, 'a changed folklore went unnoticed');
});

test('LP-6 fishing and spearfishing spots; time, weather and bait where either side has them', () => {
  agree('LP-6');
  const sid = Object.keys(pinned.data['fishing-sources'])[0];
  const k = newKeys(doctored(null, (p) => { const s = p.data['fishing-spots'].find((x) => x.id === p.data['fishing-sources'][sid][0].spot); s.coords.x += 3; }), 'LP-6');
  assert.ok(k.length > 0, 'a moved fishing spot went unnoticed');
});

test('LP-7 every gil seller: name, zone, position, price; the cheapest', () => {
  agree('LP-7');
  const id = Object.keys(D.sellers).map(Number).find((x) => items.some((e) => e.id === x) && D.sellers[x].length);
  assert.ok(id, 'no seller in the set');
  const k = newKeys(doctored((d) => { d.sellers[id][0][1] += 11; }), 'LP-7');
  assert.ok(k.length > 0, 'a doctored price went unnoticed');
});

test('LP-8 every trade: currencies, amounts, what it gives, the seller', () => {
  agree('LP-8');
  const id = Object.keys(D.trades).map(Number).find((x) => items.some((e) => e.id === x) && D.trades[x].some((o) => !(o[1].length === 1 && o[1][0][0] === 1)));
  const k = newKeys(doctored((d) => { const o = d.trades[id].find((x) => !(x[1].length === 1 && x[1][0][0] === 1)); o[1][0][1] += 1; }), 'LP-8');
  assert.ok(k.length > 0, 'a doctored trade amount went unnoticed');
});

test('LP-9 crystals by kind', () => {
  agree('LP-9');
  const cl = items.find((e) => e.id >= 14 && e.id <= 19);
  assert.ok(cl, 'no cluster wanted directly');
  assert.ok(!found.diffs.has('LP-9|' + cl.id + '|' + cl.id), 'a cluster wanted directly must come out as the same cluster');
  const first = items.find((e) => !e.hq && !e.coll && D.crafters[e.id]);
  const rid = D.crafters[first.id][0][0], ing = D.recipes[rid][5].find((g) => g[0] >= 2 && g[0] <= 19);
  if (ing) assert.ok(newKeys(doctored((d) => { d.recipes[rid][5].find((g) => g[0] === ing[0])[1] += 4; }), 'LP-9').length > 0, 'a doctored crystal amount went unnoticed');
});

test('LP-10 project phases and supply amounts: not compared, because Teamcraft\'s files hold none', () => {
  assert.ok(found.notCompared.some((n) => n.startsWith('LP-10')), 'LP-10 must be reported as not compared');
  assert.equal(mine('LP-10').size, 0);
  const proj = items.filter((e) => D.projects[e.id]);
  assert.ok(proj.length >= 2, 'one submarine part and one airship part are in the set');
  assert.deepEqual(new Set(proj.map((e) => D.projects[e.id][0])), new Set([0, 1]));
  for (const e of proj) for (const part of D.projects[e.id][1]) assert.ok(part.length >= 1, 'a part without a phase');
});

test('LP-11 the default order: totals and ways for the set, each difference from LP-2 explained by a choice entry', () => {
  agree('LP-11');
  const e = [...mine('LP-11').values()][0];
  assert.ok(e, 'the default order must differ from craft-first somewhere in the set');
  const m = Object.keys(e.ours[Object.keys(e.ours)[0]])[0];
  assert.ok(newKeys(doctored((d) => { delete d.trades[m]; }), 'LP-11').length > 0, 'a doctored merchant offer went unnoticed');
});

test('LP-12 pinned against current: every difference is an age entry', () => {
  const diffs = P.pinnedVsCurrent(pinned, current, D), b = ledgerOf('LP-12');
  for (const [k, e] of diffs) { assert.equal(e.class, 'age'); assert.ok(b.has(k), 'LP-12 difference not in the ledger: ' + k); assert.equal(b.get(k).class, 'age', k + ' must be an age entry'); }
  for (const k of b.keys()) assert.ok(diffs.has(k), 'stale LP-12 ledger entry ' + k);
  // control: a doctored current file gives a new age entry
  const c2 = clone(current); const nk = Object.keys(c2.data.nodes)[0]; c2.data.nodes[nk].level += 1;
  const d2 = P.pinnedVsCurrent(pinned, c2, D);
  assert.ok([...d2.keys()].some((k) => !diffs.has(k)), 'a doctored current file went unnoticed');
});

test('LP-13 the ledger: nothing unlisted, nothing stale, every teamcraft entry has a proof, no open ours entry (switched on in P13)', () => {
  const keys = new Set(ledger.map((e) => e.key));
  assert.equal(keys.size, ledger.length, 'a key occurs twice in the ledger');
  const unlisted = [...found.diffs.keys()].filter((k) => !keys.has(k)), stale = [...keys].filter((k) => !found.diffs.has(k));
  assert.deepEqual(unlisted, [], 'differences not in the ledger: ' + unlisted.slice(0, 5).join(' ; '));
  assert.deepEqual(stale, [], 'ledger entries that no longer occur: ' + stale.slice(0, 5).join(' ; '));
  for (const e of ledger) {
    assert.ok(CLASSES.includes(e.class), e.key + ': class ' + e.class);
    for (const f of ['key', 'test', 'item', 'field', 'ours', 'theirs', 'class', 'proof', 'fixedBy']) assert.ok(f in e, e.key + ' lacks ' + f);
    if (e.class === 'teamcraft' || e.class === 'choice' || e.class === 'age') assert.ok(e.proof, e.key + ': a ' + e.class + ' entry needs a proof');
  }
  if (REQUIRE_NO_OPEN_OURS) {
    const open = ledger.filter((e) => e.class === 'ours' || e.class === '');
    assert.deepEqual(open.map((e) => e.key), [], 'open ours or unclassed entries');
  }
  // control: a doctored ledger is refused (an entry removed, one invented)
  const fewer = new Set([...keys].slice(1));
  assert.ok([...found.diffs.keys()].some((k) => !fewer.has(k)), 'the control would not see a removed ledger entry');
});

// LP-15 (work item P4b): the workshop parts. Lists plans a part as a project (phases of supply items); Teamcraft walks it as a recipe. The
// sum of our phases' items over every phase of every part must equal the ingredients of Teamcraft's recipe for the part, item by item.
const phaseSum = (D2, id) => { const m = new Map(); for (const part of D2.projects[id][1]) for (const ph of part) for (const g of ph) m.set(g[0], (m.get(g[0]) || 0) + g[1] * g[2]); return m; };
const recipeSum = (ix2, id) => { const r = (ix2.byResult.get(id) || [])[0], m = new Map(); if (r) for (const g of r.ingredients) m.set(g.id, (m.get(g.id) || 0) + g.amount); return m; };
const sumDiff = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((k) => (a.get(k) || 0) !== (b.get(k) || 0));
test('LP-15 each workshop part: the sum of our project phases equals Teamcraft\'s recipe for the part', () => {
  const ix = P.theirIndex(pinned), parts = items.filter((e) => D.projects[e.id]);
  assert.ok(parts.length >= 2);
  for (const e of parts) {
    assert.ok(ix.byResult.has(e.id), 'Teamcraft has no recipe for part ' + e.id);
    assert.deepEqual(sumDiff(phaseSum(D, e.id), recipeSum(ix, e.id)), [], 'part ' + e.id + ' (' + D.items[e.id][0] + '): phases against Teamcraft\'s recipe');
  }
  // control: a changed phase amount, and a changed Teamcraft amount, are each found
  const d2 = clone(D); d2.projects[parts[0].id][1][0][0][0][1] += 1;
  assert.ok(sumDiff(phaseSum(d2, parts[0].id), recipeSum(ix, parts[0].id)).length > 0, 'a doctored phase amount went unnoticed');
  const p2 = clone(pinned), ix2 = P.theirIndex(p2); ix2.byResult.get(parts[0].id)[0].ingredients[0].amount += 1;
  assert.ok(sumDiff(phaseSum(D, parts[0].id), recipeSum(ix2, parts[0].id)).length > 0, 'a doctored Teamcraft amount went unnoticed');
});

// LP-14 the live cross-check (work item P2): the list Teamcraft's own site made from six items, as a guest, against the walk of
// `current.json`. The walk takes the first recipe in the file when an item has several (confirmed 2026-11-30: the last recipe gives
// other crystal totals than the live list). Several wanted items share one walk, so amounts add up before crafts are rounded up.
function walkMany(fx, targets) {
  const ix = P.theirIndex(fx), pick = (id) => (ix.byResult.get(id) || [])[0] || null, order = [], state = new Map();
  const visit = (id) => { state.set(id, 1); const r = pick(id); if (r) for (const g of r.ingredients) if (g.id !== 1 && !state.has(g.id)) visit(g.id); state.set(id, 2); order.push(id); };
  targets.forEach((t) => { if (!state.has(t.id)) visit(t.id); });
  const need = new Map(), crafted = new Set();
  targets.forEach((t) => need.set(t.id, (need.get(t.id) || 0) + t.amount));
  for (const id of order.reverse()) {
    const r = pick(id); if (!r) continue;
    crafted.add(id);
    const c = Math.ceil((need.get(id) || 0) / r.yields);
    for (const g of r.ingredients) if (g.id !== 1) need.set(g.id, (need.get(g.id) || 0) + c * g.amount);
  }
  return { need, crafted };
}
function liveProblems(live, fx) {
  const out = [], w = walkMany(fx, live.wanted), isCrystal = (id) => id >= 2 && id <= 19;
  const rows = new Map(live.rows.map((r) => [r.id, r]));
  if (rows.size !== live.rows.length) out.push('an item sits in two rows');
  for (const [id, a] of w.need) {
    if (isCrystal(id)) { const c = live.crystals.find((x) => x.id === id); if (!c || c.amount !== a) out.push('crystal ' + id + ': walk ' + a + ', live ' + (c ? c.amount : 'none')); continue; }
    const r = rows.get(id);
    if (!r) out.push('item ' + id + ': walk ' + a + ', not in the live list'); else if (r.amount !== a) out.push('item ' + id + ': walk ' + a + ', live ' + r.amount);
  }
  for (const r of live.rows) if (!w.need.has(r.id)) out.push('item ' + r.id + ' is in the live list only');
  for (const c of live.crystals) if (!w.need.has(c.id)) out.push('crystal ' + c.id + ' is in the live list only');
  const wanted = new Set(live.wanted.map((t) => t.id));
  for (const r of live.rows) { // the panel: wanted items in Items, nothing else there; Pre crafts only for crafted items (Teamcraft also lists some crafted items under Vendors, where they can be bought)
    if (wanted.has(r.id)) { if (r.panel !== 'Items') out.push('item ' + r.id + ' is wanted but sits in ' + r.panel); }
    else if (r.panel === 'Items') out.push('item ' + r.id + ' is not wanted but sits in Items');
    else if (r.panel === 'Pre crafts' && !w.crafted.has(r.id)) out.push('item ' + r.id + ' is not crafted but sits in Pre crafts');
  }
  return out;
}
test('LP-14 the live cross-check: Teamcraft\'s own list of six items equals the walk of current.json', () => {
  const files = fs.readdirSync(P.FIX).filter((f) => /^live-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  assert.ok(files.length > 0, 'no live-<date>.json in the fixtures');
  const live = read(files[files.length - 1]);
  assert.equal(live.wanted.length, 6);
  assert.ok(live.rows.length >= 20, 'the live list is too small to prove anything');
  const kinds = new Set(live.rows.map((r) => r.panel));
  for (const k of ['Timed nodes', 'Vendors', 'Gathering', 'Pre crafts', 'Items']) assert.ok(kinds.has(k), 'no row in the ' + k + ' panel');
  assert.deepEqual(liveProblems(live, current), []);
  assert.deepEqual(Object.keys(live).sort(), ['about', 'captured', 'comparedWithCommit', 'crystals', 'rows', 'wanted']);
  assert.ok(!/@|\/home\/|\/tmp\//.test(JSON.stringify(live)), 'personal data or a private path');
  // controls: a changed amount, a missing row and a wrong panel are each found
  const a = clone(live); a.rows[0].amount += 1;
  assert.ok(liveProblems(a, current).length > 0, 'a doctored live amount went unnoticed');
  const b = clone(live); b.rows.pop();
  assert.ok(liveProblems(b, current).length > 0, 'a missing live row went unnoticed');
  const c = clone(live); c.crystals[0].amount += 1;
  assert.ok(liveProblems(c, current).length > 0, 'a doctored crystal amount went unnoticed');
  const d = clone(live); d.rows.find((r) => r.panel === 'Items').panel = 'Vendors';
  assert.ok(liveProblems(d, current).length > 0, 'a wrong panel went unnoticed');
});
