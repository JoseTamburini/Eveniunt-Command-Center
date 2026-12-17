// The Tracker mock-up fixture (work item T1 of docs/tracker-move-spec.md): node docs/tracker-move/tools/fixture.mjs runs its self-test.
// Names and totals come from tracker/data/tracker-data.json. Characters, ticks and levels are examples made by the rules below.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'tracker', 'data', 'tracker-data.json'), 'utf8'));
export const SECTIONS = DATA.sections;
export const SEC = new Map(SECTIONS.map((s) => [s.id, s]));
export const NAMES2 = ['Tamsin Reed', 'Joss Marlowe'];
export const NAMES8 = NAMES2.concat(['Aubrey Vance', 'Corin Hale', 'Mira Solace', 'Edda Thorn', 'Kael Brightwater', 'Nell Ashdown']);
export const PCT = [80, 45, 70, 30, 95, 10, 60, 50];
export const FOOT_TEXT = 'Mock-up. Figures are examples. This app reads nothing from the game.';

// Copied from tracker/src/app/ui.js lines 69 to 103 (only "var TREE =" became "export const TREE =").
export const TREE = [
  ['Character', [
    ['Achievements', function (s) { return s.indexOf('ach-') === 0; }],
    ['Classes and Jobs', ['levels', 'beastmaster']],
    ['Collections', ['mounts', 'minions', 'hairstyles', 'facewear', 'fashion', 'barding', 'armoire', 'outfits', 'titles', 'plate', 'portraits']],
    ['Ranks and Deliveries', ['gcranks', 'societyranks', 'deliveries', 'companionrank', 'companionskills']],
    ['Relics', ['relicweapons', 'relictools']],
    ['Blue Mage', ['bluemagic', 'bluelog', 'carnivale']],
    ['Gold Saucer', ['cards', 'ttnpcs', 'mahjong', 'verminion', 'chocoboracing']]]],
  ['Duty', [
    ['Main Scenario Quests', function (s) { return s.indexOf('quests-msq-') === 0; }],
    ['Chronicles of a New Era', ['quests-chroniclesofanewera']],
    ['Sidequests', function (s) { return s.indexOf('quests-side-') === 0; }],
    ['Allied Society Quests', function (s) { return s.indexOf('quests-allied-') === 0; }],
    ['Class and Job Quests', function (s) { return s.indexOf('quests-cj-') === 0; }],
    ['Other Quests', ['quests-otherquests']],
    ['Levequests', function (s) { return s.indexOf('leves-') === 0; }],
    ['Duty Finder', function (s) { return (s.indexOf('duty-') === 0 && s !== 'duty-treasure') || s === 'variantrecords'; }],
    ['Trust', ['trust']],
    ['Treasure Hunt', ['treasuremaps', 'duty-treasure']],
    ['FATEs', function (s) { return s.indexOf('fates-') === 0 || s === 'sharedfate'; }],
    ['The Hunt', function (s) { return s.indexOf('hunt-') === 0; }],
    ['Training', ['novice']],
    ['Field Operations', ['eurekalevel', 'eurekaaeth', 'logos', 'eurekaduties', 'bozjarank', 'bozjaaeth', 'lostactions', 'bozjaduties', 'oclevel', 'ocaeth', 'ocevents', 'phantomjobs', 'oclore', 'ocduties']],
    ['Cosmic Exploration', ['cosmicmissions', 'cosmicrecords']],
    ['Island Sanctuary', function (s) { return s.indexOf('isle') === 0; }],
    ['Collection', ['collection']]]],
  ['Logs', [
    ['Crafting', function (s) { return s.indexOf('craft-') === 0 || s === 'masterbooks'; }],
    ['Gathering', function (s) { return s.indexOf('gather-') === 0 || s === 'folklore'; }],
    ['Fishing', ['fishing', 'fishingspots', 'spearfishing']],
    ['Hunting, Sightseeing and Music', ['hunting', 'sightseeing', 'orchestrion']]]],
  ['Travel', [['Aetherytes and Flying', ['aetherytes', 'aethercurrents']], ['Mounts and Porters', ['mountspeed', 'porters']]]],
  ['Social', [['Emotes', ['emotes']]]]
];

// The five menus with their folders, each folder with the ids of its sections (as the Tracker builds them, ui.js 104 to 116).
export const MENUS = TREE.map(([t, folders]) => ({
  t,
  folders: folders.map(([ft, m]) => ({ t: ft, secs: typeof m === 'function' ? SECTIONS.filter((s) => m(s.id)).map((s) => s.id) : m.filter((id) => SEC.has(id)) })).filter((f) => f.secs.length),
}));
export const UNFILED = SECTIONS.filter((s) => !MENUS.some((mn) => mn.folders.some((f) => f.secs.includes(s.id)))).map((s) => s.id);

// Entries of a section in data order: { e (the entry), j (index in the section), k (index in its group), gi (group index) }
export function entries(sec) {
  const out = []; let j = 0;
  sec.g.forEach((g, gi) => g.e.forEach((e, k) => { out.push({ e, j, k, gi }); j++; }));
  return out;
}
export const groupEntries = (sec, gi) => entries(sec).filter((x) => x.gi === gi);
export const folderEntries = (f) => f.secs.flatMap((id) => entries(SEC.get(id)));
export const allEntries = () => SECTIONS.flatMap((s) => entries(s));
export const isLevel = (x) => x.e.max != null;
export const notCounted = (x) => !isLevel(x) && x.k === 2;
export const ticked = (i, j) => (j * 7 + i * 3) % 100 < PCT[i];
export const level = (i, x) => Math.min((i + x.j) % 3 === 0 ? 100 : 100 - ((x.j * 13 + i * 29) % 60), x.e.max);
export const done = (i, x) => (isLevel(x) ? level(i, x) >= x.e.max : ticked(i, x.j));

// { done, missing, notCounted, pct } for character i over a list of entries
export function counts(i, list) {
  let d = 0, m = 0, n = 0;
  for (const x of list) { if (notCounted(x)) n++; else if (done(i, x)) d++; else m++; }
  return { done: d, missing: m, notCounted: n, pct: d + m ? Math.floor((100 * d) / (d + m)) : 0 };
}
// Row state (owner ruling Q3 A): 'locked' (not counted), 'done' (every character has it), else 'missing'
export function rowState(x, nChars) {
  if (notCounted(x)) return 'locked';
  for (let i = 0; i < nChars; i++) if (!done(i, x)) return 'missing';
  return 'done';
}
// Search: entries whose name contains the word (case-insensitive), grouped by section in data order
export function search(word) {
  const w = word.toLowerCase(), out = [];
  for (const s of SECTIONS) { const list = entries(s).filter((x) => String(x.e.n).toLowerCase().includes(w)); if (list.length) out.push({ sec: s, list }); }
  return out;
}
export function roman(n) {
  const R = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = ''; for (const [v, t] of R) while (n >= v) { s += t; n -= v; } return s;
}

// Self-test: node docs/tracker-move/tools/fixture.mjs
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const fails = [];
  if (!SEC.has('mounts')) fails.push('no mounts section');
  if (!SEC.has('levels')) fails.push('no levels section');
  if (MENUS.length !== 5) fails.push('menus: ' + MENUS.length);
  if (roman(4) !== 'IV' || roman(40) !== 'XL') fails.push('roman');
  const all = allEntries();
  for (let i = 0; i < 8; i++) { const c = counts(i, all); if (c.pct < 0 || c.pct > 100 || c.done + c.missing === 0) fails.push('character ' + i + ' counts'); }
  if (fails.length) { console.log('fixture FAIL: ' + fails.join('; ')); process.exit(1); }
  const mounts = entries(SEC.get('mounts'));
  console.log('fixture OK: ' + SECTIONS.length + ' sections, ' + all.length + ' entries');
  console.log('mounts groups: ' + SEC.get('mounts').g.map((g) => g.t).join(' | '));
  console.log('levels groups: ' + SEC.get('levels').g.map((g) => g.t).join(' | '));
  console.log('mounts percent: ' + NAMES8.map((nm, i) => nm + ' ' + counts(i, mounts).pct + '%').join(', '));
  console.log('overview percent: ' + NAMES8.map((nm, i) => nm + ' ' + counts(i, all).pct + '%').join(', '));
  console.log('folders: ' + MENUS.map((m) => m.t + ' ' + m.folders.length).join(', '));
  console.log('unfiled sections: ' + (UNFILED.join(', ') || 'none'));
  console.log('chocobo matches: ' + search('chocobo').reduce((a, r) => a + r.list.length, 0));
}
