#!/usr/bin/env node
'use strict';
// The Lists parity harness (work item P1 of docs/lists-rebuild-spec.md, section 3).
//
//   node tools/lists-parity.js items            choose the item set from data/lists.json by rule -> tests/fixtures/teamcraft/items.json
//   node tools/lists-parity.js fetch [--cache DIR]   (needs the network; by hand only, the test never does) read Teamcraft's data
//                                               files at two commits and write the trimmed pinned.json and current.json
//   node tools/lists-parity.js report [--write] compare our plan with Teamcraft's files; print every difference;
//                                               --write updates tests/fixtures/teamcraft/differences.json (classes already
//                                               given are kept; a new difference gets an empty class)
//
// Teamcraft's side is read as data from raw.githubusercontent.com (FFXIV Teamcraft, MIT); nothing from it is run. The client name
// sent is generic. The test (tests/lists-parity.test.js) is offline and reads the committed fixtures only.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FIX = path.join(ROOT, 'tests', 'fixtures', 'teamcraft');
const SNAPSHOTS = {
  pinned: { commit: '70429e214dc952be23114df514a18223dc429449', date: null },
  current: { commit: '10df8f61cf94791a32526d6032e405284d68e8ae', date: '2026-11-30' } // head of the default branch `staging` that day
};
const BASE = 'https://raw.githubusercontent.com/ffxiv-teamcraft/ffxiv-teamcraft/%C/libs/data/src/lib/json/%N.json';
const FILES = ['recipes', 'shops', 'npcs', 'nodes', 'gathering-items', 'fishing-spots', 'fishing-sources', 'spearfishing-sources',
  'aetherytes', 'reduction', 'drop-sources', 'monsters', 'venture-sources', 'desynth', 'instance-sources', 'voyage-sources',
  'fate-sources', 'quest-sources'];
const AMOUNTS = [1, 3, 10];
const MAX_FIXTURE_BYTES = 600 * 1000; // pinned.json and current.json together
const CRAFT_FIRST = 'craft gather vendor trade market';
const JOBS = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL'];
const NAMED = ['Archeo Kingdom Partisan', 'Rarefied Claro Walnut Fishing Rod', 'Wind Crystal', 'Sungilt Aethersand', 'Skysteel Ingot',
  'Shark-class Bow', 'Adamantite Ore', 'Mythril Bolt', 'Carnage Sword', 'Titanium Ingot', 'Titanium Nugget', 'Darksteel Nugget'];
// Keys the committed fixtures may hold (LP-1). Row keys are Teamcraft's own names.
const ALLOWED_TOP = ['snapshot', 'commit', 'date', 'files', 'closure', 'data'];
const ALLOWED_ROW = {
  recipes: ['id', 'job', 'lvl', 'yields', 'result', 'stars', 'qs', 'hq', 'expert', 'masterbook', 'isIslandRecipe', 'ingredients'],
  shops: ['id', 'type', 'gc', 'npcs', 'trades'],
  npcs: ['en', 'position'],
  nodes: ['items', 'hiddenItems', 'sublimeItems', 'limited', 'level', 'type', 'base', 'legendary', 'ephemeral', 'spawns', 'duration', 'zoneid', 'radius', 'x', 'y', 'z', 'map', 'folklore'],
  'gathering-items': ['level', 'stars', 'itemId', 'hidden', 'perceptionReq', 'sublimeVariant'],
  'fishing-spots': ['id', 'mapId', 'placeId', 'zoneId', 'level', 'category', 'coords', 'radius', 'fishes'],
  aetherytes: ['id', 'zoneid', 'map', 'x', 'y', 'z', 'type', 'territory', 'nameid'],
  monsters: ['baseid', 'positions']
};
const CRYSTAL_KIND = (id) => (id <= 7 ? 'shard' : id <= 13 ? 'crystal' : 'cluster');

// ---------------------------------------------------------------------------------------------------------- our side
function loadOurs() {
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'lists.json'), 'utf8'));
  const g = globalThis;
  if (!g.LISTS || !g.LISTS.plan) require(path.join(ROOT, 'command-center', 'src', 'lists', 'engine.js'));
  return { D, L: g.LISTS };
}
const nm = (D, id) => (D.items[id] ? D.items[id][0] : 'item ' + id);
const sorted = (a) => a.slice().sort((x, y) => x - y);

// ---------------------------------------------------------------------------------------------------------- the item set
function buildItems(D, L, fishTracker) {
  const rec = D.recipes, counted = {}; // the engine's own recipe of an item: the first of crafters (lowest level, then id)
  for (const it of Object.keys(D.crafters)) counted[it] = D.crafters[it][0][0];
  const memo = new Map();
  function tree(item) { // distinct items of the craft-first tree of an item, the item included
    if (memo.has(item)) return memo.get(item);
    const s = new Set([item]); memo.set(item, s);
    const rid = counted[item];
    if (rid) for (const [ing] of rec[rid][5]) for (const x of tree(ing)) s.add(x);
    return s;
  }
  const chosen = new Map(), groups = {};
  const keyOf = (id, v) => id + (v || '');
  function add(group, id, reason, variant) {
    const key = keyOf(id, variant);
    let e = chosen.get(key);
    if (!e) { e = { id: +id, name: nm(D, id), amounts: AMOUNTS.slice(), reason: [] }; if (variant === 'hq') e.hq = true; if (variant === 'coll') e.coll = true; chosen.set(key, e); }
    e.reason.push(group + ': ' + reason);
    groups[group] = (groups[group] || 0) + 1;
  }
  const ids = Object.keys(D.items).map(Number).sort((a, b) => a - b);
  const has = (id, variant) => chosen.has(keyOf(id, variant));
  const countedItems = Object.keys(counted).map(Number).sort((a, b) => a - b);
  const size = (id) => tree(id).size;
  function best(list, score) { // highest score, ties lowest item id
    let b = null;
    for (const id of list) if (b === null || score(id) > score(b)) b = id;
    return b;
  }

  // deep trees
  const deep = [];
  for (let j = 0; j < 8; j++) {
    const b = best(countedItems.filter((id) => rec[counted[id]][2] === j), size);
    if (b !== null) { deep.push(b); add('deep tree', b, JOBS[j] + ', ' + size(b) + ' distinct items in the tree'); }
  }
  // multi-yield
  const inTrees = new Map();
  for (const r of deep) for (const x of tree(r)) if (x !== r) inTrees.set(x, (inTrees.get(x) || 0) + 1);
  const multi = countedItems.filter((id) => rec[counted[id]][1] > 1);
  const inside = multi.filter((id) => inTrees.has(id) && !has(id)).sort((a, b) => inTrees.get(b) - inTrees.get(a) || a - b).slice(0, 2);
  inside.forEach((id) => add('multi-yield', id, 'yield ' + rec[counted[id]][1] + ', an ingredient in ' + inTrees.get(id) + ' deep trees'));
  const outside = multi.filter((id) => !inTrees.has(id) && !has(id)).sort((a, b) => rec[counted[b]][1] - rec[counted[a]][1] || a - b).slice(0, 2);
  outside.forEach((id) => add('multi-yield', id, 'yield ' + rec[counted[id]][1] + ', wanted as itself'));
  // collectables: one per two jobs
  for (let j = 0; j < 8; j += 2) {
    const b = best(countedItems.filter((id) => (rec[counted[id]][6] & 8) && (rec[counted[id]][2] === j || rec[counted[id]][2] === j + 1)), size);
    if (b !== null) add('collectable', b, JOBS[j] + '/' + JOBS[j + 1] + ', recipe flag 8, ' + size(b) + ' distinct items', 'coll');
  }
  // HQ needs: two deep-tree items again, the wanted item HQ
  deep.filter((id) => rec[counted[id]][6] & 1).sort((a, b) => size(b) - size(a) || a - b).slice(0, 2)
    .forEach((id) => add('HQ need', id, 'a deep-tree item with the wanted item HQ', 'hq'));
  // timed, legendary, ephemeral, hidden, folklore
  const spots = (id) => D.gather[id] || [];
  const gids = Object.keys(D.gather).map(Number).filter((id) => id > 19).sort((a, b) => a - b); // crystals are covered by the trees
  const pickG = (group, label, test) => {
    const id = gids.find((x) => !has(x) && spots(x).some(test));
    if (id !== undefined) add(group, id, label);
  };
  pickG('timed node', 'a timed (unspoiled) node, name rows 5 to 8', (r) => r.length === 11 && r[1] >= 5 && r[1] <= 8 && r[7]);
  pickG('timed node', 'a legendary node, name rows 13 to 16', (r) => r.length === 11 && r[1] >= 13 && r[1] <= 16);
  pickG('timed node', 'an ephemeral node, name rows 9 to 12', (r) => r.length === 11 && r[1] >= 9 && r[1] <= 12);
  pickG('timed node', 'a hidden item of its node', (r) => r.length === 11 && r[10] === 1);
  pickG('timed node', 'a node that needs a folklore book', (r) => r.length === 11 && r[9]);
  // fishing and spearfishing
  const FISH = (fishTracker && fishTracker.FISH) || {};
  const rod = gids.filter((x) => spots(x).some((r) => r.length === 12));
  const win = rod.find((x) => FISH[x] && !has(x));
  if (win !== undefined) add('fishing', win, 'a rod fish with a window in fish-tracker.json');
  const plain = rod.find((x) => !FISH[x] && !has(x));
  if (plain !== undefined) add('fishing', plain, 'a rod fish without a window');
  pickG('fishing', 'a teeming-waters fish (name row 21)', (r) => r[1] === 21);
  pickG('fishing', 'a swimming-shadows fish (name row 22)', (r) => r[1] === 22);
  // merchant
  // The data holds no item with gil sellers at different prices and no gil offer that gives above 1 (found by this rule, said in
  // the README); so: the items with the most sellers (most distinct prices first), and a pack in any currency.
  const prices = (id) => new Set((D.sellers[id] || []).map((s) => s[1])).size;
  Object.keys(D.sellers).map(Number).filter((id) => D.sellers[id].length > 1 && !has(id)).sort((a, b) => prices(b) - prices(a) || D.sellers[b].length - D.sellers[a].length || a - b).slice(0, 2)
    .forEach((id) => add('merchant', id, D.sellers[id].length + ' gil sellers at ' + prices(id) + ' price(s)'));
  const pack = Object.keys(D.trades).map(Number).sort((a, b) => a - b).find((id) => id > 19 && !has(id) && D.trades[id].some((o) => o[0] > 1));
  if (pack !== undefined) add('merchant', pack, 'sold in a pack (gives above 1; no gil pack exists in the data)');
  // trades
  const trade = (label, test) => {
    const id = Object.keys(D.trades).map(Number).sort((a, b) => a - b).find((x) => !has(x) && D.trades[x].some(test));
    if (id !== undefined) add('trade', id, label);
  };
  const curNamed = (re) => (o) => o[1].some((c) => re.test(nm(D, c[0])));
  trade("a crafters' scrip trade", curNamed(/Crafters' Scrip/));
  trade("a gatherers' scrip trade", curNamed(/Gatherers' Scrip/));
  trade('a tomestone trade', curNamed(/Tomestone/));
  trade('a Grand Company seal trade with a rank', (o) => o[3] > 0);
  trade('a two-currency trade', (o) => o[1].length === 2);
  // crystals
  const cluster = ids.find((id) => id >= 14 && id <= 19);
  if (cluster !== undefined) add('crystal', cluster, 'a cluster wanted directly');
  // not plannable today: ingredients whose way is `other`, not currencies, the three most used
  const uses = new Map(), cur = new Set(D.currencies);
  for (const id of countedItems) for (const [ing] of rec[counted[id]][5]) uses.set(ing, (uses.get(ing) || 0) + 1);
  [...uses.keys()].filter((id) => !cur.has(id) && id !== 1 && !has(id) && L.way(D, { order: CRAFT_FIRST }, id, 'normal').by === 'other')
    .sort((a, b) => uses.get(b) - uses.get(a) || a - b).slice(0, 3)
    .forEach((id) => add('not plannable', id, 'no way is known (drop, reduction and the like), an ingredient of ' + uses.get(id) + ' recipes'));
  // projects
  const pr = Object.keys(D.projects).map(Number).sort((a, b) => a - b);
  [[0, 'submarine part'], [1, 'airship part']].forEach(([kind, label]) => {
    const id = pr.find((x) => D.projects[x][0] === kind);
    if (id !== undefined) add('project', id, (label[0] === 'a' ? 'an ' : 'a ') + label + ', all phases');
  });
  // named in the documents
  const missing = [];
  for (const name of NAMED) {
    const id = ids.find((x) => D.items[x][0] === name);
    if (id === undefined) missing.push(name); else add('named', id, 'named in the documents');
  }
  const MIN = { 'deep tree': 8, 'multi-yield': 4, collectable: 4, 'HQ need': 2, 'timed node': 5, fishing: 4, merchant: 3, trade: 5, crystal: 1, 'not plannable': 3, project: 2, named: 0 };
  const rows = [...chosen.values()].sort((a, b) => a.id - b.id || (a.hq ? 1 : 0) - (b.hq ? 1 : 0) || (a.coll ? 1 : 0) - (b.coll ? 1 : 0));
  rows.forEach((e) => { e.reason = e.reason.join('; '); });
  const report = {};
  for (const g of Object.keys(MIN)) report[g] = { atLeast: MIN[g], got: groups[g] || 0 };
  return { about: 'Chosen by rule from data/lists.json by tools/lists-parity.js items (ties: lowest item id). hq and coll mark a wanted-item variant.', groups: report, missingNames: missing, items: rows };
}

// ---------------------------------------------------------------------------------------------------------- Teamcraft files
function readJSON(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }
function addressOf(name, commit) { return BASE.replace('%C', commit).replace('%N', name); }

// the closure of the item set over Teamcraft's own recipes (all of an item's recipes), the project parts, and the currencies of
// the shops that give a closure item, repeated until nothing is added
function closureOf(setIds, D, raws) {
  const out = new Set(), todo = [];
  const push = (id) => { if (!out.has(id)) { out.add(id); todo.push(id); } };
  setIds.forEach(push);
  for (const id of setIds) for (const x of (D.projects[id] ? D.projects[id][1] : [])) for (const ph of x) for (const s of ph) push(s[0]);
  const byResult = new Map(), giving = new Map();
  for (const raw of raws) {
    for (const r of raw.recipes || []) { if (!byResult.has(r.result)) byResult.set(r.result, []); byResult.get(r.result).push(r); }
    for (const sh of raw.shops || []) for (const t of sh.trades || []) for (const it of t.items || []) { if (!giving.has(it.id)) giving.set(it.id, []); giving.get(it.id).push(t); }
  }
  while (todo.length) {
    const id = todo.pop();
    for (const r of byResult.get(id) || []) for (const g of r.ingredients || []) if (g.id !== 1) push(g.id);
    for (const t of giving.get(id) || []) for (const c of t.currencies || []) if (c.id !== 1) push(c.id);
  }
  return out;
}
function trim(raw, C) {
  const d = {}, keyIn = (obj) => { const o = {}; for (const k of Object.keys(obj)) if (C.has(+k)) o[k] = obj[k]; return o; };
  const pick = (o, keys) => { const r = {}; for (const k of keys) if (o[k] !== undefined) r[k] = o[k]; return r; };
  const A = (n) => raw[n];
  if (A('recipes')) d.recipes = A('recipes').filter((r) => C.has(r.result)).map((r) => {
    const x = pick(r, ALLOWED_ROW.recipes); x.ingredients = (r.ingredients || []).map((g) => ({ id: g.id, amount: g.amount })); return x;
  });
  const npcIds = new Set();
  if (A('shops')) d.shops = A('shops').map((s) => {
    const trades = (s.trades || []).filter((t) => (t.items || []).some((i) => C.has(i.id)));
    if (!trades.length) return null;
    (s.npcs || []).forEach((n) => npcIds.add(n));
    return Object.assign(pick(s, ['id', 'type', 'gc', 'npcs']), { trades });
  }).filter(Boolean);
  if (A('npcs')) { d.npcs = {}; for (const n of [...npcIds].sort((a, b) => a - b)) { const r = A('npcs')[n]; if (r) d.npcs[n] = pick({ en: r.en, position: r.position }, ALLOWED_ROW.npcs); } }
  const maps = new Set();
  if (A('nodes')) {
    d.nodes = {};
    for (const k of Object.keys(A('nodes'))) {
      const n = A('nodes')[k];
      if ((n.items || []).some((i) => C.has(i)) || (n.hiddenItems || []).some((i) => C.has(i))) { d.nodes[k] = pick(n, ALLOWED_ROW.nodes); if (n.map) maps.add(n.map); }
    }
  }
  if (A('gathering-items')) { d['gathering-items'] = {}; for (const k of Object.keys(A('gathering-items'))) if (C.has(A('gathering-items')[k].itemId)) d['gathering-items'][k] = A('gathering-items')[k]; }
  if (A('fishing-sources')) d['fishing-sources'] = keyIn(A('fishing-sources'));
  if (A('fishing-spots')) {
    const need = new Set(); for (const k of Object.keys(d['fishing-sources'] || {})) for (const s of d['fishing-sources'][k]) need.add(s.spot);
    d['fishing-spots'] = A('fishing-spots').filter((s) => need.has(s.id)).map((s) => { if (s.mapId) maps.add(s.mapId); return pick(s, ALLOWED_ROW['fishing-spots']); });
  }
  if (A('spearfishing-sources')) d['spearfishing-sources'] = keyIn(A('spearfishing-sources'));
  if (A('aetherytes')) d.aetherytes = A('aetherytes').filter((a) => maps.has(a.map) && a.type === 0).map((a) => pick(a, ALLOWED_ROW.aetherytes));
  for (const n of ['reduction', 'drop-sources', 'venture-sources', 'desynth', 'instance-sources', 'voyage-sources', 'fate-sources', 'quest-sources']) if (A(n)) d[n] = keyIn(A(n));
  if (A('monsters')) {
    d.monsters = {};
    const ids = new Set(); for (const k of Object.keys(d['drop-sources'] || {})) d['drop-sources'][k].forEach((m) => ids.add(m));
    for (const m of [...ids].sort((a, b) => a - b)) {
      const r = A('monsters')[m]; if (!r) continue;
      const seen = new Set(), pos = [];
      for (const p of r.positions || []) { const k = p.map + '/' + p.zoneid; if (!seen.has(k)) { seen.add(k); pos.push({ map: p.map, zoneid: p.zoneid }); } }
      d.monsters[m] = { baseid: r.baseid, positions: pos };
    }
  }
  return d;
}
async function download(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'data-fetch/1' } });
  if (!res.ok) return { status: res.status, text: null };
  return { status: res.status, text: await res.text() };
}
async function doFetch(cacheDir) {
  const { D } = loadOurs();
  const set = readJSON(path.join(FIX, 'items.json')).items.map((e) => e.id);
  fs.mkdirSync(cacheDir, { recursive: true });
  const raws = {}, files = {};
  for (const snap of Object.keys(SNAPSHOTS)) {
    raws[snap] = {}; files[snap] = {};
    fs.mkdirSync(path.join(cacheDir, snap), { recursive: true });
    for (const n of FILES) {
      const address = addressOf(n, SNAPSHOTS[snap].commit), f = path.join(cacheDir, snap, n + '.json');
      files[snap][n] = { address };
      if (!fs.existsSync(f)) {
        const r = await download(address);
        if (r.text === null) { files[snap][n].absent = true; files[snap][n].status = r.status; continue; }
        fs.writeFileSync(f, r.text);
      }
      raws[snap][n] = readJSON(f);
    }
  }
  const C = closureOf(set, D, [raws.pinned, raws.current]);
  const ours = loadOurs().L.tree(D, [{ id: 'x', steps: {}, targets: set.map((id) => ({ id: 't' + id, item: id, qty: 1 })) }]);
  ours.forEach((id) => C.add(id));
  let total = 0;
  for (const snap of Object.keys(SNAPSHOTS)) {
    const out = { snapshot: snap, commit: SNAPSHOTS[snap].commit, date: SNAPSHOTS[snap].date, files: files[snap], closure: [...C].sort((a, b) => a - b), data: trim(raws[snap], C) };
    const text = JSON.stringify(out), bytes = Buffer.byteLength(text) + 1;
    fs.writeFileSync(path.join(FIX, snap + '.json'), text + '\n');
    total += bytes;
    console.log(snap + '.json', bytes, 'bytes');
  }
  if (total > MAX_FIXTURE_BYTES) { console.error('the fixtures hold ' + total + ' bytes, over ' + MAX_FIXTURE_BYTES); process.exit(2); }
}

// ---------------------------------------------------------------------------------------------------------- Teamcraft's reading
function theirIndex(snap) {
  const d = snap.data, ix = { byResult: new Map(), nodesOf: new Map(), shopsOf: new Map(), npcs: d.npcs || {}, d };
  for (const r of d.recipes || []) { if (!ix.byResult.has(r.result)) ix.byResult.set(r.result, []); ix.byResult.get(r.result).push(r); }
  for (const k of Object.keys(d.nodes || {})) {
    const n = d.nodes[k];
    for (const it of (n.items || []).concat(n.hiddenItems || [])) { if (!ix.nodesOf.has(it)) ix.nodesOf.set(it, []); ix.nodesOf.get(it).push([+k, n]); }
  }
  // every offer, deduplicated the way a player reads the shop: (gives, currencies, hq, rank); the seller is the lowest npc id of the shop
  ix.offers = new Map(); ix.gilSellers = new Map();
  for (const s of d.shops || []) {
    const npcs = (s.npcs || []).filter((n) => n), npc = npcs.length ? Math.min(...npcs) : 0;
    for (const t of s.trades || []) {
      const cur = (t.currencies || []).map((c) => [c.id, c.amount]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      for (const it of t.items || []) {
        const rank = t.requiredGCRank || 0, hq = it.hq ? 1 : 0, key = [it.amount, JSON.stringify(cur), hq, rank].join('|');
        if (!ix.offers.has(it.id)) ix.offers.set(it.id, new Map());
        const m = ix.offers.get(it.id), o = m.get(key);
        if (o) o.npc = !o.npc ? npc : (npc ? Math.min(o.npc, npc) : o.npc);
        else m.set(key, { gives: it.amount, cur, hq, rank, npc, key });
        if (cur.length === 1 && cur[0][0] === 1 && !hq && !rank && cur[0][1] % it.amount === 0) {
          if (!ix.gilSellers.has(it.id)) ix.gilSellers.set(it.id, new Map());
          for (const n of npcs) ix.gilSellers.get(it.id).set(n, cur[0][1] / it.amount);
        }
      }
    }
  }
  return ix;
}
// Teamcraft always crafts what has a recipe. Unverified assumption: with several recipes it takes the first in the file.
function walkTheirs(ix, item, qty) {
  const pick = (id) => (ix.byResult.get(id) || [])[0] || null, order = [], state = new Map();
  (function dfs(id) {
    state.set(id, 1);
    const r = pick(id);
    if (r) for (const g of r.ingredients) if (g.id !== 1 && !state.has(g.id)) dfs(g.id);
    state.set(id, 2); order.push(id);
  })(item);
  const need = new Map([[item, qty]]), crafts = new Map(), leaf = new Map();
  for (const id of order.reverse()) {
    const n = need.get(id) || 0, r = pick(id);
    if (!r) { leaf.set(id, n); continue; }
    const c = Math.ceil(n / r.yields); crafts.set(id, { crafts: c, yield: r.yields });
    for (const g of r.ingredients) if (g.id !== 1) need.set(g.id, (need.get(g.id) || 0) + c * g.amount);
  }
  return { need, crafts, leaf };
}
function planOurs(L, D, entry, qty, order) {
  const t = { id: 't', item: entry.id, recipe: 0, qty };
  if (entry.hq) t.hq = true;
  if (entry.coll) t.coll = true;
  const p = L.plan(D, { order, ways: {}, have: {}, prices: null, lists: [{ id: 'L', steps: {}, targets: [t] }] });
  const leaf = new Map(), crafts = new Map(), items = new Set();
  for (const ln of Object.values(p.lines)) {
    items.add(ln.item);
    if (ln.by === 'craft') { const c = crafts.get(ln.item) || { crafts: 0, yield: ln.yield }; c.crafts += ln.crafts; crafts.set(ln.item, c); }
    else leaf.set(ln.item, (leaf.get(ln.item) || 0) + ln.need);
  }
  return { plan: p, leaf, crafts, items };
}

// ---------------------------------------------------------------------------------------------------------- the comparison
const nodeKind = (n) => (n.type === 5 ? 'spear' : n.legendary ? 'legendary' : n.ephemeral ? 'ephemeral' : n.limited ? 'unspoiled' : 'regular');
const ourKind = (r) => (r.length === 12 ? 'rod' : r[1] >= 1 && r[1] <= 4 ? 'regular' : r[1] <= 8 && r[1] >= 5 ? 'unspoiled' : r[1] >= 9 && r[1] <= 12 ? 'ephemeral' : r[1] >= 13 && r[1] <= 16 ? 'legendary' : r[1] === 21 || r[1] === 22 ? 'spear' : 'unnamed');
const ourJob = (r) => r[0];
const theirJob = (n) => (n.type === 0 || n.type === 1 ? 0 : n.type === 2 || n.type === 3 ? 1 : 2);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function computeDifferences(pinned, current, items, D, L) {
  const diffs = new Map();
  const put = (key, test, item, field, ours, theirs, extra) => {
    if (diffs.has(key)) return diffs.get(key);
    const e = Object.assign({ key, test, snapshot: 'pinned', item, name: item ? nm(D, item) : '', field, ours, theirs, class: '', proof: '', fixedBy: '' }, extra || {});
    diffs.set(key, e); return e;
  };
  const putQ = (key, test, item, field, qty, ours, theirs) => { // one entry per (item, field), the amounts that differ keyed by quantity
    const e = put(key, test, item, field, {}, {});
    e.ours[qty] = ours; e.theirs[qty] = theirs;
  };
  const ix = theirIndex(pinned), notCompared = [];
  const scope = new Set(), scopeOurs = new Set();
  const craftOrderOk = (p) => {
    const done = new Set(), bad = [];
    for (const blk of p.order) for (const k of blk.crafts) {
      const ln = p.lines[k];
      for (const g of D.recipes[ln.recipe][5]) for (const k2 of p.items[g[0]] || []) if (p.lines[k2].by === 'craft' && !done.has(k2)) bad.push(g[0]);
      done.add(k);
    }
    return bad;
  };
  for (const e of items) for (const qty of AMOUNTS) {
    const ours = planOurs(L, D, e, qty, CRAFT_FIRST), theirs = walkTheirs(ix, e.id, qty);
    const tag = e.id + (e.hq ? 'h' : e.coll ? 'c' : '');
    ours.items.forEach((i) => scopeOurs.add(i)); theirs.need.forEach((_, i) => scope.add(i));
    // LP-2 materials; LP-9 crystals
    const mats = new Set([...ours.leaf.keys(), ...theirs.leaf.keys()]);
    for (const m of mats) {
      const a = ours.leaf.get(m) || 0, b = theirs.leaf.get(m) || 0;
      if (a === b) continue;
      if (m >= 2 && m <= 19) putQ('LP-9|' + tag + '|' + m, 'LP-9', e.id, 'crystal ' + CRYSTAL_KIND(m) + ' ' + nm(D, m) + ' (' + m + ')', qty, a, b);
      else putQ('LP-2|' + tag + '|' + m, 'LP-2', e.id, 'material ' + nm(D, m) + ' (' + m + ')', qty, a, b);
    }
    // LP-3 crafts and yields
    for (const m of new Set([...ours.crafts.keys(), ...theirs.crafts.keys()])) {
      const a = ours.crafts.get(m) || { crafts: 0, yield: 0 }, b = theirs.crafts.get(m) || { crafts: 0, yield: 0 };
      if (a.crafts !== b.crafts || a.yield !== b.yield) putQ('LP-3|' + tag + '|' + m, 'LP-3', e.id, 'crafts of ' + nm(D, m) + ' (' + m + ')', qty, a, b);
    }
    const bad = craftOrderOk(ours.plan);
    if (bad.length && qty === 1) put('LP-3|' + tag + '|order', 'LP-3', e.id, 'order', 'a material is made after its craft: ' + bad.join(','), 'before', {});
    // LP-11 the default order against the craft-first plan
    const def = planOurs(L, D, e, qty, '');
    const choice = {}, they = {};
    for (const m of new Set([...def.leaf.keys(), ...ours.leaf.keys()])) {
      if (m >= 2 && m <= 19) continue;
      const a = def.leaf.get(m) || 0, c = ours.leaf.get(m) || 0;
      if (a !== c) { choice[m] = a; they[m] = theirs.leaf.get(m) || 0; }
    }
    if (Object.keys(choice).length) { const x = put('LP-11|' + tag, 'LP-11', e.id, 'default-order materials that differ from the craft-first plan', {}, {}); x.ours[qty] = choice; x.theirs[qty] = they; }
  }
  scopeOurs.forEach((i) => scope.add(i));
  const S = sorted([...scope]).filter((i) => i > 1);

  // LP-4 kinds of source
  const kindsTheirs = (id) => {
    const k = new Set(), d = ix.d;
    if (ix.byResult.has(id)) k.add('craft');
    if (ix.nodesOf.has(id) || (d['fishing-sources'] || {})[id] || (d['spearfishing-sources'] || {})[id]) k.add('gather');
    for (const o of (ix.offers.get(id) || new Map()).values()) k.add(o.cur.length === 1 && o.cur[0][0] === 1 ? 'vendor' : 'trade');
    for (const [n, label] of [['reduction', 'reduction'], ['drop-sources', 'drop'], ['venture-sources', 'venture'], ['desynth', 'desynth'], ['instance-sources', 'duty'], ['voyage-sources', 'voyage'], ['fate-sources', 'fate'], ['quest-sources', 'quest']]) if ((d[n] || {})[id]) k.add(label);
    return [...k].sort();
  };
  for (const id of S) {
    const src = (D.sources || {})[id] || {}; // the P4 table: reduce, drop, venture, desynth, duty, fate, voyage
    const o = [...new Set(L.waysFor(D, id, 'normal').filter((w) => w !== 'market').concat(Object.keys(src).filter((k) => k !== 'more').map((k) => (k === 'reduce' ? 'reduction' : k))))].sort(), t = kindsTheirs(id);
    if (!same(o, t)) put('LP-4|' + id, 'LP-4', id, 'kinds of source', o, t);
  }

  // LP-6 fish facts of a rod fish: hookset and tug (the pairs over its spots), the baits it is caught with, and, where Teamcraft's rows hold one, the window and weather
  const factsDiff = (id, src) => {
    const f = (D.fish || {})[id] || {};
    const hook = [...new Set(src.map((s) => s.hookset + ':' + s.tug))].sort(), bait = sorted([...new Set(src.filter((s) => s.bait).map((s) => s.bait))]);
    const ourHook = (f.hook || []).map((h) => h[0] + ':' + h[1]).sort();
    if (!same(ourHook, hook) || !same(f.bait || [], bait)) put('LP-6|' + id + '|bait', 'LP-6', id, 'bait, hookset and tug', { hook: ourHook, bait: f.bait || [] }, { hook, bait });
    const sp = src.find((s) => s.spawn !== undefined);
    if (sp) {
      const t = f.time || null, want = [sp.spawn, (sp.spawn + (sp.duration || 0)) % 24];
      if (!same(t, want)) put('LP-6|' + id + '|time', 'LP-6', id, 'time window of the fish (start and end hour)', t, want);
    }
    const w = src.find((s) => s.weathers && s.weathers.length);
    if (w && !same(sorted(f.weather || []), sorted(w.weathers))) put('LP-6|' + id + '|weather', 'LP-6', id, 'weather of the fish', sorted(f.weather || []), sorted(w.weathers));
  };

  // LP-5 gathering spots, LP-6 fishing
  const zonePairs = [];
  for (const id of S) {
    const mine = (D.gather[id] || []).filter((r) => r.length === 11);
    const theirs = (ix.nodesOf.get(id) || []).map(([nid, n]) => ({
      nid, n, placed: !!n.map, job: theirJob(n), level: n.level || 0, x: n.map ? n.x : 0, y: n.map ? n.y : 0, kind: nodeKind(n),
      hours: n.spawns && n.spawns.length ? sorted([...new Set(n.spawns)]) : 0, minutes: n.spawns && n.spawns.length ? (n.duration || 120) : 0,
      folklore: !!n.folklore, hidden: (n.hiddenItems || []).includes(id) && !(n.items || []).includes(id) ? 1 : 0
    }));
    const used = new Set();
    for (const r of mine) {
      const placed = r[4] !== 0 || r[5] !== 0;
      const hit = theirs.findIndex((t, i) => !used.has(i) && t.job === ourJob(r) && t.level === r[2] &&
        (placed ? t.placed && Math.abs(t.x - r[4]) <= 0.1 && Math.abs(t.y - r[5]) <= 0.1 : !t.placed && same(t.hours, r[7])));
      const sk = placed ? r[4] + ',' + r[5] : 'unplaced:' + r[2] + ':' + JSON.stringify(r[7]);
      if (hit < 0) { put('LP-5|' + id + '|' + sk + '|spot', 'LP-5', id, 'spot at ' + sk + ' (job ' + r[0] + ', level ' + r[2] + ')', 'ours has it', 'Teamcraft has none that matches'); continue; }
      used.add(hit);
      const t = theirs[hit], f = (name, a, b) => { if (!same(a, b)) put('LP-5|' + id + '|' + sk + '|' + name, 'LP-5', id, name + ' of the spot at ' + sk, a, b); };
      f('node kind', ourKind(r), t.kind); f('window hours', r[7], t.hours); f('window minutes', r[8], t.minutes);
      f('folklore book', !!r[9], t.folklore); f('hidden item', r[10], t.hidden);
      if (placed) zonePairs.push([id, sk, t.n.zoneid, r[3]]);
    }
    theirs.forEach((t, i) => { if (!used.has(i)) { const sk = t.placed ? t.x + ',' + t.y : 'unplaced:' + t.level + ':' + JSON.stringify(t.hours); put('LP-5|' + id + '|' + sk + '|spot-theirs', 'LP-5', id, 'spot at ' + sk + ' (job ' + t.job + ', level ' + t.level + ', node ' + t.nid + ')', 'ours has none that matches', 'Teamcraft has it'); } });
    // rod fishing
    const rod = (D.gather[id] || []).filter((r) => r.length === 12), src = (ix.d['fishing-sources'] || {})[id] || [];
    if (rod.length || src.length) {
      const spotsById = new Map((ix.d['fishing-spots'] || []).map((s) => [s.id, s]));
      const tspots = src.map((s) => ({ s, spot: spotsById.get(s.spot) })).filter((x) => x.spot);
      const usedF = new Set();
      for (const r of rod) {
        const hit = tspots.findIndex((t, i) => !usedF.has(i) && t.spot.level === r[2] && t.spot.coords && Math.abs(t.spot.coords.x - r[4]) <= 0.1 && Math.abs(t.spot.coords.y - r[5]) <= 0.1);
        if (hit < 0) put('LP-6|' + id + '|' + r[4] + ',' + r[5], 'LP-6', id, 'fishing spot at ' + r[4] + ',' + r[5], 'ours has it', 'Teamcraft has none that matches');
        else usedF.add(hit);
      }
      tspots.forEach((t, i) => { if (!usedF.has(i)) put('LP-6|' + id + '|spot' + t.spot.id, 'LP-6', id, 'fishing spot ' + t.spot.id + ' (level ' + t.spot.level + ')', 'ours has none that matches', 'Teamcraft has it'); });
      if (src.length) factsDiff(id, src);
    }
    const spear = (ix.d['spearfishing-sources'] || {})[id];
    if (spear) {
      const f = (D.fish || {})[id], a = f && f.speed !== undefined ? [{ speed: f.speed, shadowSize: f.shadow }] : null, b = spear.map((s) => ({ speed: s.speed, shadowSize: s.shadowSize }));
      if (!same(a, b)) put('LP-6|' + id + '|spear', 'LP-6', id, 'spearfishing speed and shadow size', a, b);
    }
  }
  // zone names: no place-name table is in the fetched files, so a Teamcraft zone id is checked to always read as one of our names
  const byZone = new Map();
  for (const [, , z, name] of zonePairs) { if (!byZone.has(z)) byZone.set(z, new Map()); byZone.get(z).set(name, (byZone.get(z).get(name) || 0) + 1); }
  for (const [id, sk, z, name] of zonePairs) {
    const m = byZone.get(z), top = [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
    if (top !== name) put('LP-5|' + id + '|' + sk + '|zone', 'LP-5', id, 'zone of the spot at ' + sk, name, 'zone id ' + z + ', which our other spots call ' + top);
  }
  notCompared.push('LP-5 zone names: Teamcraft gives zone ids and the fetched files hold no place-name table; only the consistency of the names is checked');
  notCompared.push('LP-5 folklore book names: Teamcraft gives an item id; only whether a book is needed is compared');
  notCompared.push('LP-6 time and weather: compared only where Teamcraft\'s fishing row has a spawn hour or weathers (most rows have none)');

  // LP-7 gil sellers
  const npcsSeen = new Set();
  for (const id of S) {
    const mine = (D.sellers[id] || []), t = ix.gilSellers.get(id) || new Map();
    const a = mine.map((s) => s[0] + ':' + s[1]).sort(), b = [...t.entries()].map(([n, p]) => n + ':' + p).sort();
    if (!same(a, b)) put('LP-7|' + id + '|sellers', 'LP-7', id, 'gil sellers (npc:price)', a, b);
    const ca = mine.length ? mine[0][1] : null, cb = t.size ? Math.min(...t.values()) : null;
    if (ca !== cb) put('LP-7|' + id + '|cheapest', 'LP-7', id, 'cheapest price', ca, cb);
    mine.forEach((s) => npcsSeen.add(s[0])); t.forEach((_, n) => npcsSeen.add(n));
  }
  for (const n of sorted([...npcsSeen])) {
    const o = D.npcs[n], t = ix.npcs[n];
    const on = o ? o[0] : null, tn = t && t.en ? t.en : null;
    if ((on || null) !== tn) put('LP-7|npc' + n + '|name', 'LP-7', 0, 'name of seller ' + n, on, tn);
    const pos = t && t.position ? { zone: t.position.zoneid, x: t.position.x, y: t.position.y } : null;
    const have = o && (o[2] || o[3]) ? { x: o[2], y: o[3] } : null;
    if (pos && !(have && Math.abs(have.x - pos.x) <= 0.1 && Math.abs(have.y - pos.y) <= 0.1)) put('LP-7|npc' + n + '|position', 'LP-7', 0, 'position of seller ' + n, o ? (have ? 'x ' + have.x + ', y ' + have.y : 'zone name ' + o[1] + ', no position') : null, pos);
  }

  // LP-8 trades
  for (const id of S) {
    const mine = (D.trades[id] || []).filter((o) => !(o[1].length === 1 && o[1][0][0] === 1));
    const a = mine.map((o) => [o[0], JSON.stringify(o[1]), o[2], o[3]].join('|')).sort();
    const tmap = new Map([...(ix.offers.get(id) || new Map()).values()].filter((o) => !(o.cur.length === 1 && o.cur[0][0] === 1)).map((o) => [o.key, o]));
    const b = [...tmap.keys()].sort();
    if (!same(a, b)) put('LP-8|' + id + '|offers', 'LP-8', id, 'trades (gives|currencies|hq|rank)', a, b);
    for (const o of mine) {
      const k = [o[0], JSON.stringify(o[1]), o[2], o[3]].join('|'), t = tmap.get(k);
      if (t && t.npc !== o[4]) put('LP-8|' + id + '|' + k + '|seller', 'LP-8', id, 'seller of trade ' + k, o[4], t.npc);
    }
    const viaApi = ['normal', 'hq'].reduce((n, q) => n + L.offersFor(D, id, q).trade.length, 0);
    if (viaApi !== mine.length) put('LP-8|' + id + '|offersFor', 'LP-8', id, 'LISTS.offersFor trade count against the data', viaApi, mine.length);
  }
  notCompared.push('LP-10 project phases and supply amounts: none of the fetched Teamcraft files holds company-craft data');
  return { diffs, notCompared, scope: S };
}

// LP-12: pinned against current, row by row (the rows both trimmed to the same closure)
function pinnedVsCurrent(pinned, current, D) {
  const out = new Map();
  for (const name of Object.keys(pinned.data)) {
    const a = pinned.data[name], b = current.data[name] || (Array.isArray(a) ? [] : {});
    const rows = (x) => { if (Array.isArray(x)) return new Map(x.map((r, i) => [r.id !== undefined ? 'id' + r.id : '#' + i, r])); return new Map(Object.entries(x)); };
    const ra = rows(a), rb = rows(b);
    for (const k of new Set([...ra.keys(), ...rb.keys()])) {
      if (same(ra.get(k), rb.get(k))) continue;
      const key = 'LP-12|' + name + '|' + k;
      out.set(key, { key, test: 'LP-12', snapshot: 'pinned->current', item: 0, name: '', field: name + ' row ' + k, ours: ra.has(k) ? ra.get(k) : null, theirs: rb.has(k) ? rb.get(k) : null,
        class: 'age', proof: 'Teamcraft files at commit ' + SNAPSHOTS.current.commit.slice(0, 8) + ' differ from those at ' + SNAPSHOTS.pinned.commit.slice(0, 8) + ' (pinned is the commit of our data stamp)', fixedBy: '' });
    }
  }
  return out;
}

function allDifferences() {
  const { D, L } = loadOurs();
  const pinned = readJSON(path.join(FIX, 'pinned.json')), current = readJSON(path.join(FIX, 'current.json'));
  const items = readJSON(path.join(FIX, 'items.json')).items;
  const r = computeDifferences(pinned, current, items, D, L);
  for (const [k, v] of pinnedVsCurrent(pinned, current, D)) r.diffs.set(k, v);
  return r;
}

function writeLedger(diffs) {
  const file = path.join(FIX, 'differences.json');
  const old = fs.existsSync(file) ? new Map(readJSON(file).entries.map((e) => [e.key, e])) : new Map();
  const rows = [...diffs.values()].sort((a, b) => (a.key < b.key ? -1 : 1)).map((e) => {
    const o = old.get(e.key);
    return o ? Object.assign({}, e, { class: o.class, proof: o.proof, fixedBy: o.fixedBy }) : e;
  });
  const text = '{"about":"Every difference between our plan and Teamcraft\'s files (docs/lists-rebuild-spec.md section 3). class: ours, teamcraft, choice or age; empty until classed (work item P3). One entry per line.","entries":[\n' + rows.map((e) => JSON.stringify(e)).join(',\n') + '\n]}\n';
  fs.writeFileSync(file, text);
  return rows.length;
}

function report(write) {
  const r = allDifferences();
  const rows = [...r.diffs.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
  const by = {};
  rows.forEach((e) => { by[e.test] = (by[e.test] || 0) + 1; });
  rows.forEach((e) => console.log(e.key + '  [' + (e.class || '') + ']  ' + e.field + '  ours=' + JSON.stringify(e.ours) + '  theirs=' + JSON.stringify(e.theirs)));
  r.notCompared.forEach((n) => console.log('not compared: ' + n));
  console.log('differences: ' + rows.length + ' (' + Object.keys(by).sort().map((k) => k + ' ' + by[k]).join(', ') + '); items in scope: ' + r.scope.length);
  if (write) console.log('ledger written: ' + writeLedger(r.diffs) + ' entries');
}

module.exports = { FIX, FILES, SNAPSHOTS, AMOUNTS, MAX_FIXTURE_BYTES, ALLOWED_TOP, ALLOWED_ROW, CRAFT_FIRST, loadOurs, buildItems, computeDifferences, pinnedVsCurrent, allDifferences, theirIndex, walkTheirs, planOurs, closureOf, trim };

if (require.main === module) {
  const cmd = process.argv[2], args = process.argv.slice(3);
  if (cmd === 'items') {
    const { D, L } = loadOurs();
    const ft = readJSON(path.join(ROOT, 'data', 'fish-tracker.json'));
    const out = buildItems(D, L, ft);
    fs.mkdirSync(FIX, { recursive: true });
    fs.writeFileSync(path.join(FIX, 'items.json'), '{"about":' + JSON.stringify(out.about) + ',"groups":' + JSON.stringify(out.groups) + ',"missingNames":' + JSON.stringify(out.missingNames) + ',"items":[\n' + out.items.map((e) => JSON.stringify(e)).join(',\n') + '\n]}\n');
    console.log(out.items.length + ' entries; groups ' + JSON.stringify(out.groups) + '; missing names ' + JSON.stringify(out.missingNames));
  } else if (cmd === 'fetch') {
    const i = args.indexOf('--cache');
    doFetch(i >= 0 ? args[i + 1] : path.join(require('os').tmpdir(), 'lists-parity-cache')).catch((e) => { console.error(e.message); process.exit(1); });
  } else if (cmd === 'report') report(args.includes('--write'));
  else { console.error('usage: lists-parity.js items | fetch [--cache DIR] | report [--write]'); process.exit(1); }
}
