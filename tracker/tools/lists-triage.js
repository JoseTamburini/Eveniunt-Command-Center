#!/usr/bin/env node
'use strict';
// Work item P3 of docs/lists-rebuild-spec.md: gives every ledger entry without a class its class, proof and fixed-by, by cause.
//   node tools/lists-triage.js          print the groups (cause, class, count) and what stays unclassed
//   node tools/lists-triage.js --write  write the classes into tests/fixtures/teamcraft/differences.json (entries that already have a class are kept)
// Each rule below names one cause. A difference no rule explains stays unclassed and is printed (a class is never guessed).
const fs = require('fs');
const path = require('path');
const P = require('./lists-parity.js');

const file = path.join(P.FIX, 'differences.json');
const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const { D, L } = P.loadOurs();
const pinned = JSON.parse(fs.readFileSync(path.join(P.FIX, 'pinned.json'), 'utf8'));
const ix = P.theirIndex(pinned);
const items = JSON.parse(fs.readFileSync(path.join(P.FIX, 'items.json'), 'utf8'));
const entryOf = new Map(); // ledger item key (id plus h or c) -> set entry
for (const e of items.items) entryOf.set(e.id + (e.hq ? 'h' : e.coll ? 'c' : ''), e);

// the currencies of every trade our craft-first plan takes, per set entry
const currencyCache = new Map();
function tradeCurrencies(tag) {
  if (currencyCache.has(tag)) return currencyCache.get(tag);
  const e = entryOf.get(tag), set = new Set();
  if (e) for (const q of P.AMOUNTS) {
    const p = P.planOurs(L, D, e, q, P.CRAFT_FIRST).plan;
    for (const ln of Object.values(p.lines)) if (ln.by === 'trade' && ln.offer) for (const c of ln.offer.cur) if (c[0] !== 1) set.add(c[0]);
  }
  currencyCache.set(tag, set); return set;
}
const tagOf = (k) => k.split('|')[1];
const pinnedNodes = pinned.data.nodes;
const nodesOf = (item) => Object.keys(pinnedNodes).filter((k) => (pinnedNodes[k].items || []).concat(pinnedNodes[k].hiddenItems || []).includes(item));

const RULES = [
  { id: 'project', test: /^LP-(2|3|9)$/, cls: 'choice', fixedBy: '',
    when: (e) => !!D.projects[e.item],
    proof: (e) => 'Item ' + e.item + ' is a Free Company workshop part: our data holds it in `projects` (data/lists.json), and Lists plans it as a project with phases (store.phaseSteps; pinned by C151, C187 and ST-R4) instead of a craft tree; Teamcraft\'s recipe file holds it as a recipe and walks the whole tree. Same cause for every material, craft and crystal of this tree.' },
  { id: 'currency-lines', test: /^LP-2$/, cls: 'choice', fixedBy: '',
    when: (e) => { const m = +e.key.split('|')[2]; return Object.values(e.theirs).every((v) => v === 0) && tradeCurrencies(tagOf(e.key)).has(m); },
    proof: (e) => 'Item ' + e.key.split('|')[2] + ' is a currency of a trade our plan takes for a row of this tree (the engine adds a trade\'s currency lines, docs/lists-rebuild-spec.md section 4: "Currencies to earn"); Teamcraft\'s walk stops at the traded item and lists no currency. Totals per currency: P5 (currencyTotals).' },
  { id: 'default-order', test: /^LP-11$/, cls: 'choice', fixedBy: '',
    when: () => true,
    proof: () => 'The default order of ways is merchant first (owner requirement 1 of 2026-11-22; spec D3); the craft-first plan is the one compared with Teamcraft, and this entry only records how far the default differs from it.' },
  { id: 'missing-source-kind', test: /^LP-4$/, cls: 'ours', fixedBy: 'P4',
    when: (e) => e.theirs.some((k) => !e.ours.includes(k)) && !e.ours.some((k) => !e.theirs.includes(k)) && e.theirs.filter((k) => !e.ours.includes(k)).every((k) => ['desynth', 'voyage', 'duty', 'reduction', 'drop', 'venture'].includes(k)),
    proof: (e) => 'Our data holds no source of kind ' + e.theirs.filter((k) => !e.ours.includes(k)).join(', ') + ' for item ' + e.item + ' (it reads the recipe, merchant, trade, node and market files only; docs/lists-rebuild-spec.md section 3 "Known before the harness runs"); P4 adds the `sources` table from the pinned Teamcraft files.' },
  { id: 'fate-source', test: /^LP-4$/, cls: 'ours', fixedBy: 'P4',
    when: (e) => e.theirs.includes('fate') && !e.ours.includes('fate'),
    proof: (e) => 'Teamcraft lists a FATE source for item ' + e.item + ' (fate-sources file); our data holds none. P4\'s table as written names reduce, drop, venture, desynth, duty and voyage but not FATEs: the P4 brief needs a `fate` kind added, or this entry becomes a choice.' },
  { id: 'recipe-file-project', test: /^LP-4$/, cls: 'choice', fixedBy: '',
    when: (e) => !!D.projects[e.item],
    proof: (e) => 'Item ' + e.item + ' is a workshop part held in `projects`, not as a craftable recipe (see the project rule of LP-2); Teamcraft lists the recipe as its source.' },
  { id: 'node-kind-legendary', test: /^LP-5$/, cls: 'teamcraft', fixedBy: '',
    when: (e) => e.key.endsWith('|node kind') && e.ours === 'unspoiled' && e.theirs === 'legendary',
    proof: (e) => 'Our kind comes from the sheet\'s point type (name row 5 to 8 = type 2, unspoiled; data/SOURCES.md "Node name"; legendary rows are the only ones with a folklore book). Teamcraft\'s nodes ' + nodesOf(e.item).filter((k) => pinnedNodes[k].legendary).join(', ') + ' for item ' + e.item + ' carry legendary true and no folklore book; in the pinned nodes file 25 of 55 legendary nodes have no book and none is flagged unspoiled, so Teamcraft folds unspoiled into `legendary`. Not re-read from the raw sheet in this session.' },
  { id: 'node-kind-unnamed', test: /^LP-5$/, cls: 'choice', fixedBy: '',
    when: (e) => e.key.endsWith('|node kind') && e.ours === 'unnamed' && e.theirs === 'regular',
    proof: () => 'A node without a map position and without a window keeps name row 0 (unnamed): `loose_name_row` in tools/lists-data.py names only a timed source, so such rows stay one merged row (R6/R7, data/SOURCES.md "Spots without a map position").' },
  { id: 'unplaced-merged', test: /^LP-5$/, cls: 'choice', fixedBy: '',
    when: (e) => e.key.endsWith('|spot-theirs') && /unplaced:(\d+):(.*)\|spot-theirs/.test(e.key) && (() => { const m = e.key.match(/unplaced:(\d+):(.*)\|spot-theirs/); return (D.gather[e.item] || []).some((r) => r[4] === 0 && r[5] === 0 && r[2] === +m[1] && JSON.stringify(r[7]) === (m[2] === '0' ? '0' : m[2])); })(),
    proof: () => 'Teamcraft has several nodes without a map position at this level and window; ours keeps one row per distinct row (job, level, window, folklore): R6, data/SOURCES.md "Spots without a map position". The row is in ours.' },
  { id: 'fish-facts', test: /^LP-6$/, cls: 'ours', fixedBy: 'P4',
    when: () => true,
    proof: (e) => 'Our data holds no ' + (e.key.endsWith('|spear') ? 'spearfishing speed or shadow size' : 'bait, hookset or tug') + ' for item ' + e.item + '; P4 adds fish facts (time, weather, bait) from data/fish-tracker.json' + (e.key.endsWith('|spear') ? '; speed and shadow size, and hookset and tug, are not named in the P4 brief and need adding there' : '; hookset and tug are not named in the P4 brief and need adding there') + '.' },
  { id: 'seller-position', test: /^LP-7$/, cls: 'ours', fixedBy: 'P4',
    when: (e) => e.key.endsWith('|position'),
    proof: (e) => 'Our `npcs` entry for ' + e.key.split('|')[1] + ' holds a zone name and no X and Y; Teamcraft\'s npcs file gives the position. P4 adds X and Y to each named seller.' }
];

const groups = new Map(), left = [];
for (const e of raw.entries) {
  if (e.class) continue;
  const r = RULES.find((x) => x.test.test(e.test) && x.when(e));
  if (!r) { left.push(e); continue; }
  e.class = r.cls; e.proof = r.proof(e); e.fixedBy = r.fixedBy;
  const k = r.id + ' | ' + r.cls + (r.fixedBy ? ' (' + r.fixedBy + ')' : '') + ' | ' + e.test;
  groups.set(k, (groups.get(k) || 0) + 1);
}
for (const [k, n] of [...groups].sort()) console.log(n + '  ' + k);
console.log('unclassed: ' + left.length);
left.forEach((e) => console.log('  ' + e.key + '  ' + e.field));
if (process.argv.includes('--write')) {
  const text = '{"about":' + JSON.stringify(raw.about) + ',"entries":[\n' + raw.entries.map((e) => JSON.stringify(e)).join(',\n') + '\n]}\n';
  fs.writeFileSync(file, text);
  console.log('ledger written');
}
