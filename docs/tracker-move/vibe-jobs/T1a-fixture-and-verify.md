# T1a: the fixture and the page checker

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Two scripts exist and pass: `docs/tracker-move/tools/fixture.mjs` (game data, example characters, example ticks and
counts for the Tracker mock-ups) and `docs/tracker-move/tools/verify.mjs` (opens a page headless and checks it).

## 2. Why
The Tracker mock-up pages (jobs T1b to T1h) all take their names, totals and example figures from one fixture, and each
page is checked by `verify.mjs` right after it is drawn. This job also proves that Node and Playwright work on your machine.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `2edee8bd99009486ec585f0c7615857b836d9e9d`.
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 2edee8bd99009486ec585f0c7615857b836d9e9d HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the text `2edee8bd99009486ec585f0c7615857b836d9e9d` is still in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing else. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may create only: `docs/tracker-move/tools/fixture.mjs`, `docs/tracker-move/tools/verify.mjs`,
  `docs/tracker-move/vibe-jobs/T1a-fixture-and-verify.result.md`.
- `package-lock.json` and `node_modules/` must not change in git (`npm ci` installs from the lock file and changes no
  tracked file).
- Everything else is forbidden, in particular `tracker/`, `crafting/`, every `dist/` and `site/`, `.claude/`, `.github/`,
  `CLAUDE.md`, `docs/STATE.md`, `docs/tracker-move-spec.md`.

## 6. Facts
- Data file: `tracker/data/tracker-data.json`. Shape: `{ "meta": {...}, "sections": [ { "id", "t" (title), "area",
  "g": [ { "t" (group title), "e": [ entry, ... ] } ] } ] }`. Entry fields used: `n` name, `p` patch, `src` (array of
  "how to obtain" lines; may be missing), and for level entries `val` and `max`. The first section is `mounts`
  (title "Mounts"); `levels` (title "Classes and Jobs") holds level entries.
- Characters, in this order: Tamsin Reed, Joss Marlowe (the two-character pages), then Aubrey Vance, Corin Hale, Mira
  Solace, Edda Thorn, Kael Brightwater, Nell Ashdown (added on the eight-character pages). All invented.
- Example completion per character, same order: 80, 45, 70, 30, 95, 10, 60, 50.
- `j` = an entry's 0-based index in data order across its whole section; `k` = its 0-based index inside its group.
- Ticked: character `i` has entry `j` when `(j * 7 + i * 3) % 100 < pct[i]`.
- Level value: character `i`, entry `j`: 100 if `(i + j) % 3 == 0`, else `100 - ((j * 13 + i * 29) % 60)`, never above
  the entry's `max`. A level entry is done when its value equals `max`.
- Not counted: every entry with `k == 2` that is not a level entry (drawn as "you marked it unobtainable", a player
  choice). It is left out of done and missing and counted under "Not counted".
- Percent = `Math.floor(100 * done / (done + missing))`, or 0 when there is nothing counted.
- Menus and folders: the `TREE` list, copied below from `tracker/src/app/ui.js` lines 69 to 103. A folder whose list
  matches no section is dropped. A section may sit in two folders.
- Pages are served on `http://127.0.0.1:8442/` from the repository root by `verify.mjs` itself.
- The foot every Tracker mock-up page carries: `Mock-up. Figures are examples. This app reads nothing from the game.`

## 7. Steps
0. Run the base check of section 3. Expected: the base hash.
1. Run: `node --version`. Expected: `v18` or a higher major version. If lower: ESCALATE.
2. Run: `npm ci`. Expected: ends with a line like `added N packages`; exit code 0.
3. Run: `npx playwright install chromium`. Expected: exit code 0 (it may print download lines, or nothing if installed).
4. Create `docs/tracker-move/tools/fixture.mjs` with exactly the code of section 9, part A.
5. Run: `node docs/tracker-move/tools/fixture.mjs`. Expected: first line starts with `fixture OK: ` (see section 10).
6. Create `docs/tracker-move/tools/verify.mjs` with exactly the code of section 9, part B.
7. Run: `node docs/tracker-move/tools/verify.mjs docs/lists-rebuild/mock/lists.html`. Expected: the three lines of
   section 10, item 3.
8. Run: `node docs/tracker-move/tools/verify.mjs no-such-page`. Expected: two lines,
   `FAIL no-such-page: file not found: docs/tracker-move/mockups/no-such-page.html` and `verify: 0 OK, 1 FAIL`; exit
   code 1 (this proves a failure is reported).
9. Run the acceptance of section 10. Write the result file (section 13). Commit and push (section 14).

## 8. Do not
- Do not change any number, name or rule of section 6; do not "improve" the code of section 9 beyond fixing a syntax error
  you can name (write it in Notes).
- Do not install anything any other way than steps 2 and 3. Do not add a package.
- Do not create pages; that is T1b.
- No personal names, e-mail addresses, private paths, keys or tokens anywhere.
- Never merge, never push to `main`, never force-push, never open a pull request.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton (copy exactly)

### Part A: `docs/tracker-move/tools/fixture.mjs`

```js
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
```

### Part B: `docs/tracker-move/tools/verify.mjs`

```js
// Opens mock-up pages headless and checks them: node docs/tracker-move/tools/verify.mjs <page> [<page> ...] [--widths=1440,360]
// <page> is a page name in docs/tracker-move/mockups/ (without .html) or a repository path ending in .html.
// Checks at each width: no page error, no console error, no request outside this server, no sideways scroll up to 700 px wide;
// on a Tracker mock-up page (body has data-page) also the foot text and the band: huge figure, strip buttons and percents.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright'));
const FOOT = 'Mock-up. Figures are examples. This app reads nothing from the game.';
const args = process.argv.slice(2);
const wArg = args.find((a) => a.startsWith('--widths='));
const WIDTHS = wArg ? wArg.slice('--widths='.length).split(',').map(Number) : [1440, 360];
const pages = args.filter((a) => !a.startsWith('--'));
if (!pages.length) { console.log('usage: node docs/tracker-move/tools/verify.mjs <page> [...] [--widths=1440,360]'); process.exit(2); }

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const PORT = 8442, BASE = 'http://127.0.0.1:' + PORT + '/';
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(PORT, '127.0.0.1');

function inPage(FOOT) {
  const out = [], de = document.documentElement, b = document.body;
  if (innerWidth <= 700 && de.scrollWidth > de.clientWidth) out.push('sideways scroll ' + de.scrollWidth + ' > ' + de.clientWidth);
  if (!b.dataset.page) return out; // not a Tracker mock-up page: only the general checks
  const foot = document.querySelector('.tr-foot');
  if (!foot || foot.textContent.trim() !== FOOT) out.push('foot text missing or different');
  const huge = b.dataset.huge || 'none', n = Number(b.dataset.chars || 0);
  if (huge === 'none') return out;
  const hb = document.querySelector('.tr-huge > b');
  if (!hb || !/\d/.test(hb.textContent)) out.push('no huge figure');
  const bar = document.querySelector('#charbar');
  if (!bar) { out.push('no #charbar strip'); return out; }
  const btns = [...bar.querySelectorAll('[data-solo]')];
  if (n >= 2 && btns.length !== n) out.push('strip has ' + btns.length + ' buttons, expected ' + n);
  const pcts = [...bar.querySelectorAll('.tr-who-pct')].map((e) => e.textContent.trim());
  if (pcts.length !== n) out.push('strip has ' + pcts.length + ' percents, expected ' + n);
  for (const t of pcts) if (!/^\d{1,3}%$/.test(t)) out.push('strip percent "' + t + '"');
  if (huge === 'pct') {
    const on = bar.querySelector('[aria-pressed="true"] .tr-who-pct') || bar.querySelector('.tr-who-pct');
    if (hb && on && hb.textContent.trim() !== on.textContent.trim()) out.push('huge figure ' + hb.textContent.trim() + ' differs from the pressed percent ' + on.textContent.trim());
  }
  if (innerWidth <= 700 && bar.scrollWidth > bar.clientWidth + 1) out.push('strip scrolls or hides a cell at ' + innerWidth + ' px');
  return out;
}

const browser = await chromium.launch();
let ok = 0, fail = 0;
try {
  for (const p of pages) {
    const rel = p.endsWith('.html') ? p : 'docs/tracker-move/mockups/' + p + '.html';
    if (!fs.existsSync(path.join(ROOT, rel))) { console.log('FAIL ' + p + ': file not found: ' + rel); fail++; continue; }
    for (const w of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w <= 700 ? 800 : 1000 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage(), bad = [];
      page.on('pageerror', (e) => bad.push('page error: ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') bad.push('console error: ' + m.text()); });
      page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) bad.push('outside request: ' + u); });
      await page.goto(BASE + rel);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(200);
      bad.push(...(await page.evaluate(inPage, FOOT)));
      if (bad.length) { fail++; console.log('FAIL ' + p + ' ' + w + ': ' + bad.join('; ')); } else { ok++; console.log('OK ' + p + ' ' + w); }
      await ctx.close();
    }
  }
} finally { await browser.close(); server.close(); }
console.log('verify: ' + ok + ' OK, ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/fixture.mjs` -> exit code 0; exactly 8 lines; line 1 starts `fixture OK: `; line 2
   starts `mounts groups: `; line 3 starts `levels groups: `; line 4 starts `mounts percent: Tamsin Reed `; line 5 starts
   `overview percent: Tamsin Reed `; line 6 is `folders: Character 7, Duty 17, Logs 4, Travel 2, Social 1` or names a
   smaller number for a menu (write which in Notes); line 7 starts `unfiled sections: `; line 8 starts `chocobo matches: `.
   Copy all 8 lines into the result file. The spec expects 150 sections and 48,652 entries; if line 1 shows other totals,
   that is not a failure: write it in Notes.
2. Run step 5's command a second time -> the same 8 lines (the fixture is deterministic).
3. `node docs/tracker-move/tools/verify.mjs docs/lists-rebuild/mock/lists.html` -> exactly:
   ```
   OK docs/lists-rebuild/mock/lists.html 1440
   OK docs/lists-rebuild/mock/lists.html 360
   verify: 2 OK, 0 FAIL
   ```
   If a FAIL line appears, do not change `verify.mjs` or the Lists page: ESCALATE with the exact line.
4. `git status --porcelain` -> before committing, exactly these lines (any order):
   `?? docs/tracker-move/tools/fixture.mjs`, `?? docs/tracker-move/tools/verify.mjs`,
   `?? docs/tracker-move/vibe-jobs/T1a-fixture-and-verify.result.md` (or the folder `?? docs/tracker-move/tools/`).

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 showed the base hash.
- [ ] `fixture.mjs` and `verify.mjs` are byte-for-byte the code of section 9, or every difference is listed in Notes with its reason.
- [ ] Acceptance 1 and 2 gave the same 8 lines, copied into the result file.
- [ ] Acceptance 3 printed exactly the three lines.
- [ ] Step 8 printed the FAIL line and `verify: 0 OK, 1 FAIL`.
- [ ] `git status` showed only the allowed paths; `package-lock.json` unchanged.
- [ ] No personal name, e-mail address, private path, key or token was written.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix; do not change a rule or number of section 6.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1a-fixture-and-verify.result.md`, in this format:
```
# Result: T1a
Status: DONE | DONE-NOT-RUN | ESCALATE
Head commit: <full hash of the work commit>
Files changed: <one per line>
## Steps
<n>: ran `<command>` -> <last 5 lines of output, verbatim>
## Acceptance
<command> -> <output, verbatim>
## Self-check
<the ticked list>
## Cannot meet
none
## Notes
<plain sentences, or "none">
```

## 14. Commit
1. `git add docs/tracker-move/tools/fixture.mjs docs/tracker-move/tools/verify.mjs`
2. `git commit -m "T1a: add the mock-up fixture and page checker" -m "Brief: docs/tracker-move/vibe-jobs/T1a-fixture-and-verify.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1a-fixture-and-verify.result.md && git commit -m "T1a: record the result"`
5. `git push origin claude/tracker-look-b`. Expected: the push succeeds. Never push elsewhere; never force.

## 15. Verification by the orchestrator
Claude checks: the branch head's subject is `T1a: record the result`; the commit named in "Head commit" exists and its
parent is the base; `git diff --name-only <base>..HEAD` lists only the three allowed files; `fixture.mjs` and `verify.mjs`
match section 9; it re-runs acceptance 1 and 3 itself and compares the output with the result file.
