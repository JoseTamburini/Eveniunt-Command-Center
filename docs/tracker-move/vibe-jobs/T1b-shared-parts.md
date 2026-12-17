# T1b: the shared parts, the style sheet and the generator

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
`node docs/tracker-move/tools/make-mock.mjs` writes one sample page, `docs/tracker-move/mockups/parts.html`, built from
shared parts (page shell, header, rail, bottom bar, band with the character strip, chapters, ledger rows, tick boxes)
and styled by `docs/tracker-move/mockups/tracker-mock.css`, and the page passes `verify.mjs`.

## 2. Why
Every later page job (T1c to T1h) imports these parts and only adds its own page. Getting the parts right once keeps
every page consistent and every later job small.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `91e9ebecefdd986aeb3849ebceaa593ca5774059` (the orchestrator
  replaces it with the full hash of the commit "T1a: record the result").
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 91e9ebecefdd986aeb3849ebceaa593ca5774059 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the text `91e9ebecefdd986aeb3849ebceaa593ca5774059` is still in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
- `tracker/site/index.html` lines 795 to 799: the Tracker's header. Section 9 already holds the copy, with the one change
  the owner ordered (the "Index" button removed). Read it only to confirm the copy.

## 5. Allowed and forbidden paths
- Create only: `docs/tracker-move/tools/parts.mjs`, `docs/tracker-move/tools/pages-parts.mjs`,
  `docs/tracker-move/tools/make-mock.mjs`, `docs/tracker-move/mockups/tracker-mock.css`, the generated
  `docs/tracker-move/mockups/parts.html`, and `docs/tracker-move/vibe-jobs/T1b-shared-parts.result.md`.
- Do not change `fixture.mjs` or `verify.mjs` (T1a). Everything else is forbidden.

## 6. Facts
- Pages load, by relative path, `../../../tracker/command-center/site/fonts.css`, `shared.css`, `one-look.css`, then
  `tracker-mock.css`, and `look.js` at the top of `<body>`. These site files exist; do not copy or change them.
- Shared classes come only from `one-look.css`: `ol-page`, `ol-slab` (band), `ol-sl-id`, `ol-kick`, `ol-sl-sub`,
  `ol-sl-ans ol-blocks`, `ol-sb` with exactly one role class (`ol-r-slab` Done, `ol-r-out` Missing, `ol-r-locked
  ol-hatch` Not counted; `<b>` number, `<i>` word), `ol-chap-wrap` > `ol-chap` (`ol-num` Roman numeral, `h2`, `ol-sum`,
  `ol-closed`, `ol-chev`), `ol-ix` (`ol-name`, `ol-lead`, `ol-val`), `ol-fld`, `ol-lbl`, `ol-chk`, `ol-seg`, `ol-btn-p`,
  `ol-btn-2`, `ol-btn-q`, `ol-fig`.
- Every class `tracker-mock.css` defines starts with `tr-`. Corners 0. No shadow. Colours only through tokens:
  `--ink`, `--ink-2`, `--ink-3`, `--paper`, `--rule`, `--seal`, `--slab`, `--on-slab`, `--on-slab-2`, `--leader`, and
  the role variable `--f` that each `ol-r-*` class sets.
- Inside the band the background is `--slab` (the same colour as `--ink`), so text there uses `--on-slab` and
  `--on-slab-2`, never `--ink`.
- Sizes from 701 px: rail 232 px plus a 32 px gap; band top at most 24 px under the header; strip row 40 px; huge figure
  96 px Big Shoulders Display 900 (`var(--f-disp)`); open chapter head 64 px, closed 48 px (set by `one-look.css`);
  entry row 44 px; tick button 40 x 40 px in a 48 px column; from 701 to 1100 px the name column narrows to 120 px and
  the tick button is 36 x 36 px.
- Sizes up to 700 px: no rail; bottom bar 56 px, fixed, four items 40 px high with icon and word (Overview, Index, Live,
  Search); band padding 12 px; strip 44 px (40 px cells plus 4 px); huge figure 52 px; band name 22 px, one line,
  ellipsis; blocks 44 px; chapter heads 44 px; entry row 48 px with one tick button (the pressed character's). The
  column-head row is hidden; the open chapter's head shows the shown character's full name instead.
- Strip (`tr-who`, id `charbar`, label "Characters"): first thing inside the band. One button per character with
  `data-solo="c<i>"`, `aria-pressed`, `aria-label` "<full name>, <n> percent", holding `tr-who-name` and `tr-who-pct`.
  Pressed: `--on-slab`, weight 600, 3 px `--on-slab` underline. Others: `--on-slab-2`, weight 400. From 701 px one line
  per button, name 15 px and percent 15 px 8 px apart, padding 0 12 px; the row scrolls sideways inside itself when too
  wide. Up to 700 px a grid of equal cells, all in view, no scrolling: name 12 px (line 14 px) one line with ellipsis,
  percent 15 px (line 18 px), 13 px when there are six or more characters, padding 4 px. One character: plain text.
- Tick (`tr-tick`): a button with `aria-pressed`, drawing a 20 px square: empty = 2 px `--ink-3` outline; ticked =
  `--ink` fill with a stroked check in `--paper`; "does not apply" = a 12 x 2 px dash.
- Row (`tr-row`): rows touch; a 1 px dashed `--rule` top line from the second row; no side borders; exactly one role
  class: `ol-r-slab` done, `ol-r-out` missing, `ol-r-locked` not counted; the role colour shows as a 4 px strip at the
  left drawn with a background gradient (not a border). The ledger (`tr-ledger`) has a 2 px solid `--ink` rule top and bottom.
- The foot of every page: `<p class="tr-foot">Mock-up. Figures are examples. This app reads nothing from the game.</p>`.
- Body: `<body class="ol-page tr" data-page="<name>" data-chars="<0|1|2|8>" data-huge="<pct|count|none>">`.
  `verify.mjs` reads these attributes.

## 7. Steps
0. Run the base check of section 3. Expected: the base hash and `T1a: record the result`.
1. Create `docs/tracker-move/tools/parts.mjs` with exactly the code of section 9, part A.
2. Create `docs/tracker-move/tools/pages-parts.mjs` with exactly part B.
3. Create `docs/tracker-move/tools/make-mock.mjs` with exactly part C.
4. Create `docs/tracker-move/mockups/tracker-mock.css` with exactly part D.
5. Run: `node docs/tracker-move/tools/make-mock.mjs`. Expected, exactly:
   ```
   wrote parts.html
   make-mock: 1 pages
   ```
6. Run: `node docs/tracker-move/tools/verify.mjs parts`. Expected, exactly:
   ```
   OK parts 1440
   OK parts 360
   verify: 2 OK, 0 FAIL
   ```
7. Run the acceptance of section 10, write the result file, commit and push (sections 13 and 14).

## 8. Do not
- Do not add a class without the `tr-` prefix to `tracker-mock.css`. Rules that style a shared class are allowed only
  where part D already has them (scoped under `.tr` or a `tr-` class).
- Do not use a colour value (`#...`, `rgb(...)`, a colour name); use the tokens of section 6.
- Do not add `border-radius` above 0, `box-shadow`, or a script other than the two already in the page template.
- Do not draw any page other than `parts`. Do not change `fixture.mjs` or `verify.mjs`.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton (copy exactly)

### Part A: `docs/tracker-move/tools/parts.mjs`

```js
// Shared parts of the Tracker mock-up pages (look B; work item T1 of docs/tracker-move-spec.md). Used by make-mock.mjs and every pages-*.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, MENUS, NAMES2, NAMES8, FOOT_TEXT, folderEntries, counts, done, rowState } from './fixture.mjs';

export const OUT = path.join(ROOT, 'docs', 'tracker-move', 'mockups');
const SITE = '../../../tracker/command-center/site/';
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fig = (x, cls = '') => '<span class="ol-fig' + (cls ? ' ' + cls : '') + '">' + esc(x) + '</span>';
export const num = (x) => Number(x).toLocaleString('en-US');
export const namesFor = (chars) => (chars === 8 ? NAMES8 : NAMES2.slice(0, chars));
export const pctsFor = (names, list) => names.map((_, i) => counts(i, list).pct);

const ICONS = {
  chev: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  overview: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  index: '<path d="M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10"/>',
  live: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 3"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  options: '<path d="M4 8h10M18 8h2M4 16h2M10 16h10"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/>',
};
export const icon = (k, cls = 'tr-ic') => '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>';

// The Tracker's header, copied from tracker/site/index.html lines 795 to 799, with the "Index" button removed (owner ruling Q5 A)
// and the example time 02:10 in the clock (the real clock is filled by a script).
export const HEADER = `<header class="ol-hdr" data-ol-hdr><div class="ol-hdr-in"><a class="ol-mark" href="#/" data-act="home" aria-label="Eveniunt Tracker"><span class="ol-mk-top">Eveniunt</span><span class="ol-mk-word">Tracker</span><span class="ol-mk-gauge" aria-hidden="true"><i></i><i></i><i></i></span></a><div class="ol-tools mast-tools">
  <label class="search"><span class="sr">Search everything</span><input id="q" type="search" placeholder="Search everything…" autocomplete="off" spellcheck="false"></label>
  <button type="button" class="clock" id="clock" data-act="weather" title="Eorzea time and your local time. Click for the weather in every zone.">02:10</button>
  <span class="sync-state" id="sync-state" aria-live="polite"></span>
  <button class="btn sm ghost" data-act="settings" aria-label="Tracker settings">Tracker settings</button></div><nav class="ol-nav switcher" aria-label="Command Center" hidden><a href="../" data-module="home">Home</a><a href="../tracker/" data-module="tracker" aria-current="page">Tracker</a><a href="../atelier/" data-module="atelier">Atelier</a><a href="../submersibles/" data-module="submersibles">Submersibles</a><a href="../lists/" data-module="lists">Lists</a><a href="../#settings" data-module="settings">Settings</a></nav></div></header>`;

// ---- the band and its strip (owner ruling Q2 as amended)
export function strip(names, pcts, pressed) {
  if (names.length === 1) return '<div class="tr-who tr-who-one" id="charbar" aria-label="Characters"><span class="tr-who-name">' + esc(names[0]) + '</span>' + fig(pcts[0] + '%', 'tr-who-pct') + '</div>';
  return '<div class="tr-who' + (names.length >= 6 ? ' tr-many' : '') + '" id="charbar" role="group" aria-label="Characters" style="--n:' + names.length + '">' +
    names.map((nm, i) => '<button type="button" data-solo="c' + i + '" aria-pressed="' + (i === pressed) + '" aria-label="' + esc(nm + ', ' + pcts[i] + ' percent') + '"><span class="tr-who-name">' + esc(nm) + '</span>' + fig(pcts[i] + '%', 'tr-who-pct') + '</button>').join('') + '</div>';
}
export const sb = (cls, b, i) => '<span class="ol-sb ' + cls + '"><b>' + b + '</b><i>' + i + '</i></span>';
export const blocks = (c, withLocked = true) => sb('ol-r-slab', num(c.done), 'Done') + sb('ol-r-out', num(c.missing), 'Missing') + (withLocked ? sb('ol-r-locked ol-hatch', num(c.notCounted), 'Not counted') : '');
// o: { kick, name, huge, hugeLabel, names, pcts, pressed, blocksHtml, state }
export function band(o) {
  return '<div class="ol-slab tr-band">' + strip(o.names, o.pcts, o.pressed) +
    '<div class="ol-sl-id"><span class="ol-kick">' + esc(o.kick) + '</span><h1>' + esc(o.name) + '</h1><span class="ol-sl-sub">' + esc(o.state) + '</span></div>' +
    '<div class="tr-huge"><b>' + esc(o.huge) + '</b><small>' + esc(o.hugeLabel) + '</small></div>' +
    '<div class="ol-sl-ans ol-blocks">' + o.blocksHtml + '</div></div>';
}

// ---- chapters, column heads, group counts
// o: { num, title, sum, closed, body }
export function chapter(o) {
  return '<section class="ol-chap-wrap"><div class="ol-chap' + (o.closed ? ' ol-closed' : '') + '"><span class="ol-num">' + (o.closed ? icon('chev', 'ol-chev') + ' ' : '') + o.num + '</span><div><h2>' + esc(o.title) + '</h2></div><div class="ol-sum">' + (o.sum || '') + '</div></div>' + (o.closed ? '' : o.body || '') + '</section>';
}
// up to 700 px the open chapter head carries the shown character's full name (the head of the one column shown)
export const shownName = (names, pressed) => '<span class="tr-colname">' + esc(names[pressed]) + '</span>';
export function groupSum(names, list, pressed) {
  return names.map((nm, i) => { const c = counts(i, list), t = c.done + c.missing; return '<button type="button" class="tr-gc ol-fig' + (i === pressed ? ' tr-shown' : '') + '" aria-label="' + esc(nm + ': ' + c.done + ' of ' + t + ' done') + '">' + c.done + '/' + t + '</button>'; }).join('');
}
export function colheads(names, pcts, pressed) {
  return '<div class="tr-cols"><span class="ol-lbl">Entry</span><div class="tr-colheads">' + names.map((nm, i) => '<span class="tr-colhead' + (i === pressed ? ' tr-colhead-on tr-shown' : '') + '"' + (i === pressed ? ' aria-current="true"' : '') + ' title="' + esc(nm) + '" aria-label="' + esc(nm + ', ' + pcts[i] + ' percent') + '">' + fig(pcts[i] + '%') + '</span>').join('') + '</div></div>';
}

// ---- rows
export function tick(state, i, name, entryName, shown) {
  const word = state === 'on' ? 'done' : state === 'na' ? 'does not apply' : 'missing';
  return '<button type="button" class="tr-tick' + (state === 'on' ? ' tr-on' : state === 'na' ? ' tr-na' : '') + (shown ? ' tr-shown' : '') + '" aria-pressed="' + (state === 'on') + '" aria-label="' + esc(name + ': ' + entryName + ', ' + word) + '"><i></i>' + (state === 'on' ? icon('check', 'tr-ck') : '') + '</button>';
}
export const ROLE = { done: 'ol-r-slab', missing: 'ol-r-out', locked: 'ol-r-locked' };
// x: an entry from fixture.entries(); opened: the html of the opened area, or ''
export function entryRow(x, names, pressed, opened = '') {
  const st = rowState(x, names.length);
  const facts = (x.e.p ? 'Patch ' + fig(x.e.p) : '') + (st === 'locked' ? (x.e.p ? ' · ' : '') + 'Not counted: you marked it unobtainable' : '');
  const ticks = names.map((nm, i) => tick(done(i, x) ? 'on' : 'off', i, nm, x.e.n, i === pressed)).join('');
  return '<div class="tr-row ' + ROLE[st] + (opened ? ' tr-opened' : '') + '"><button type="button" class="tr-open" aria-expanded="' + (opened ? 'true' : 'false') + '"><span class="tr-name">' + esc(x.e.n) + '</span><span class="tr-facts">' + facts + '</span></button>' +
    '<div class="tr-ticks" role="group" aria-label="' + esc(x.e.n + ': characters') + '">' + ticks + '</div>' + (opened ? '<div class="tr-more">' + opened + '</div>' : '') + '</div>';
}
export const ledger = (rows) => '<div class="tr-ledger">' + rows.join('') + '</div>';

// ---- navigation
const RAIL_PCT = new Map();
const folderPct = (f, i) => { const k = f.t + '|' + i; if (!RAIL_PCT.has(k)) RAIL_PCT.set(k, counts(i, folderEntries(f)).pct); return RAIL_PCT.get(k); };
export { folderPct };
// current: 'overview', 'search', or a folder title such as 'Collections'
export function rail(chars, pressed, current) {
  const line = (t, on, val, href) => '<a class="ol-ix' + (on ? ' ol-on' : '') + '" href="' + href + '"' + (on ? ' aria-current="page"' : '') + '><span class="ol-name">' + esc(t) + '</span>' + (val != null ? '<span class="ol-lead"></span><span class="ol-val">' + val + '%</span>' : '') + '</a>';
  let h = '<nav class="tr-rail" aria-label="Tracker menu">' + line('Overview', current === 'overview', null, 'overview.html') + line('Live', false, null, '#');
  for (const m of MENUS) {
    h += '<p class="tr-rail-h ol-kick">' + esc(m.t) + '</p>';
    for (const f of m.folders) h += line(f.t, current === f.t, chars ? folderPct(f, pressed) : null, '#');
  }
  return h + '</nav>';
}
export function bottombar(current) {
  const L = [['overview', 'Overview', 'overview.html'], ['index', 'Index', 'phone-index.html'], ['live', 'Live', '#'], ['search', 'Search', 'search.html']];
  return '<nav class="tr-bottombar" aria-label="Tracker views">' + L.map(([k, t, href]) => '<a href="' + href + '"' + (k === current ? ' aria-current="page"' : '') + '>' + icon(k) + '<span>' + t + '</span></a>').join('') + '</nav>';
}

// ---- the page
// p: { file, name, title, chars, pressed, huge, current, nav, body, sheet }
export function writePage(p) {
  const html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(p.title) + ' · Tracker mock-up</title>\n' +
    '<link rel="stylesheet" href="' + SITE + 'fonts.css">\n<link rel="stylesheet" href="' + SITE + 'shared.css">\n<link rel="stylesheet" href="' + SITE + 'one-look.css">\n<link rel="stylesheet" href="tracker-mock.css">\n' +
    '<script>try { var t = (JSON.parse(localStorage.getItem(\'eveniunt-tracker-ui\') || \'{}\') || {}).theme; if (t === \'light\' || t === \'dark\') document.documentElement.setAttribute(\'data-theme\', t); } catch (e) { /* none */ }</script>\n' +
    '</head>\n<body class="ol-page tr" data-page="' + p.name + '" data-chars="' + p.chars + '" data-huge="' + p.huge + '">\n<script src="' + SITE + 'look.js"></script>\n' +
    HEADER + '\n<div class="tr-shell">' + rail(p.chars, p.pressed || 0, p.current || '') + '<main class="tr-main" id="page">' + p.body + '</main></div>\n' +
    '<p class="tr-foot">' + FOOT_TEXT + '</p>\n' + bottombar(p.nav || '') + (p.sheet || '') + '\n</body>\n</html>\n';
  fs.writeFileSync(path.join(OUT, p.file), html);
}
```

### Part B: `docs/tracker-move/tools/pages-parts.mjs`

```js
// The sample page of the shared parts: Mounts, two characters, chapter I open with its first six rows, chapter II closed.
import { SEC, entries, groupEntries, counts, roman } from './fixture.mjs';
import { band, blocks, chapter, colheads, entryRow, groupSum, ledger, namesFor, pctsFor, shownName } from './parts.mjs';

const sec = SEC.get('mounts'), names = namesFor(2), pressed = 0, all = entries(sec), pcts = pctsFor(names, all), c = counts(pressed, all);
const g0 = groupEntries(sec, 0), g1 = groupEntries(sec, 1);
const body = band({ kick: 'Character · Collections', name: sec.t, huge: pcts[pressed] + '%', hugeLabel: names[pressed] + ', complete', names, pcts, pressed, blocksHtml: blocks(c), state: 'Showing all entries.' }) +
  chapter({ num: roman(1), title: sec.g[0].t, sum: shownName(names, pressed) + groupSum(names, g0, pressed), body: colheads(names, pcts, pressed) + ledger(g0.slice(0, 6).map((x) => entryRow(x, names, pressed))) }) +
  chapter({ num: roman(2), title: sec.g[1].t, sum: groupSum(names, g1, pressed), closed: true });
export const PAGES = [{ file: 'parts.html', name: 'parts', title: 'Shared parts', chars: 2, pressed, huge: 'pct', current: 'Collections', nav: '', body }];
```

### Part C: `docs/tracker-move/tools/make-mock.mjs`

```js
// Writes the Tracker mock-up pages (work item T1 of docs/tracker-move-spec.md) into docs/tracker-move/mockups/: node docs/tracker-move/tools/make-mock.mjs
// Each pages-*.mjs exports PAGES; later jobs add one import line and one entry in MODULES. Deterministic: two runs write the same bytes.
import { writePage } from './parts.mjs';
import * as partsPage from './pages-parts.mjs';

const MODULES = [partsPage];
let count = 0;
for (const m of MODULES) for (const p of m.PAGES) { writePage(p); console.log('wrote ' + p.file); count++; }
console.log('make-mock: ' + count + ' pages');
```

### Part D: `docs/tracker-move/mockups/tracker-mock.css`

```css
/* Tracker mock-up layout (work item T1 of the Tracker move spec). Every class defined here starts with tr-.
   Colours only through the theme's tokens; corners 0; no shadow. Later jobs append their own marked block at the end. */

/* ---- T1b: shell ---- */
.tr-shell { max-width: var(--content); margin: 0 auto; padding: 16px 12px 16px; display: grid; grid-template-columns: 232px minmax(0, 1fr); gap: 32px; align-items: start; }
.tr-main { min-width: 0; display: grid; gap: 16px; align-content: start; }
.tr-main > .ol-chap-wrap { gap: 0; }
.tr-foot { max-width: var(--content); margin: 0 auto; padding: 8px 12px 24px; font: 400 13px/1.4 var(--f-body); color: var(--ink-2); }
.tr-ic { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: square; flex: none; }
/* the header tools as copied from the Tracker (its own style sheet is not loaded by the mock-ups) */
.tr .mast-tools { align-items: center; justify-content: flex-end; gap: 12px; flex-wrap: wrap; }
.tr .mast-tools .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.tr .mast-tools input { height: 40px; width: 220px; max-width: 100%; padding: 0 8px; border: 0; border-bottom: 2px solid var(--ink); background: transparent; color: var(--ink); font: 400 15px/1 var(--f-body); }
.tr .mast-tools button { min-height: 40px; padding: 0 12px; border: 2px solid var(--ink); background: transparent; color: var(--ink); font: 700 14px/1 var(--f-body); cursor: pointer; }
.tr .mast-tools .clock { border: 0; font: 600 15px/1 var(--f-data); }

/* rail (from 701 px) */
.tr-rail { display: grid; align-content: start; }
.tr-rail .ol-ix { min-height: 36px; align-items: center; }
.tr-rail .ol-name { white-space: normal; font-size: 15px; }
.tr-rail-h { margin: 16px 0 4px; color: var(--ink-2); }

/* band */
.tr .tr-band { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: "who who who" "id huge ans"; align-items: center; gap: 12px 24px; }
.tr-band .tr-who { grid-area: who; }
.tr-band .ol-sl-id { grid-area: id; }
.tr-band .tr-huge { grid-area: huge; }
.tr-band .ol-sl-ans.ol-blocks { grid-area: ans; margin: 0; align-self: center; }
.tr-huge { display: grid; justify-items: end; }
.tr-huge b { font: 900 96px/.85 var(--f-disp); color: var(--on-slab); }
.tr-huge small { margin-top: 8px; font: 700 11px/1.3 var(--f-body); letter-spacing: .12em; text-transform: uppercase; color: var(--on-slab-2); }

/* strip */
.tr-who { display: flex; gap: 8px; height: 40px; overflow-x: auto; overflow-y: hidden; }
.tr-who button { flex: none; box-sizing: border-box; display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 12px; border: 0; border-bottom: 3px solid transparent; background: none; color: var(--on-slab-2); font: 400 15px/1 var(--f-body); cursor: pointer; }
.tr-who button[aria-pressed="true"] { color: var(--on-slab); font-weight: 600; border-bottom-color: var(--on-slab); }
.tr-who .tr-who-pct { font: 600 15px/1 var(--f-data); }
.tr-who-one { align-items: center; gap: 8px; color: var(--on-slab); font: 600 15px/1 var(--f-body); }

/* chapters, column heads, group counts */
.tr-gc { min-width: 40px; height: 40px; padding: 0 6px; border: 0; background: none; color: var(--ink-2); font: 600 15px/1 var(--f-data); cursor: pointer; }
.tr-gc.tr-shown { color: var(--ink); }
.tr-colname { display: none; font: 600 15px/1.2 var(--f-body); }
.tr-cols { display: grid; grid-template-columns: minmax(260px, 1fr) auto; align-items: end; height: 28px; padding-left: 12px; }
.tr-colheads { display: flex; }
.tr-colhead { box-sizing: border-box; width: 48px; text-align: center; font-size: 13px; color: var(--ink-2); border-bottom: 2px solid transparent; }
.tr-colhead .ol-fig { font-size: 13px; }
.tr-colhead-on { color: var(--ink); border-bottom-color: var(--ink); }

/* ledger and rows */
.tr-ledger { border-top: 2px solid var(--ink); border-bottom: 2px solid var(--ink); }
.tr-row { display: grid; grid-template-columns: minmax(260px, 1fr) auto; align-items: center; min-height: 44px; padding: 0 0 0 12px; border: 0; color: var(--ink); text-decoration: none; background: linear-gradient(90deg, var(--f) 0 4px, transparent 4px); }
.tr-row + .tr-row { border-top: 1px dashed var(--rule); }
.tr-row.ol-r-locked .tr-name { color: var(--ink-2); }
.tr-open { display: grid; justify-items: start; gap: 0; min-height: 40px; padding: 2px 0; border: 0; background: none; color: inherit; text-align: left; cursor: pointer; }
.tr-name { font: 400 15px/1.3 var(--f-body); }
.tr-facts { font: 400 13px/1.3 var(--f-body); color: var(--ink-2); }
.tr-facts .ol-fig { font-size: 13px; }
.tr-more { grid-column: 1 / -1; padding: 8px 12px 12px 0; }

/* tick boxes */
.tr-ticks { display: flex; justify-content: flex-end; }
.tr-tick { position: relative; display: grid; place-items: center; width: 40px; height: 40px; margin: 0 4px; padding: 0; border: 0; background: none; cursor: pointer; }
.tr-tick i { box-sizing: border-box; width: 20px; height: 20px; border: 2px solid var(--ink-3); }
.tr-tick.tr-on i { background: var(--ink); border-color: var(--ink); }
.tr-tick .tr-ck { position: absolute; width: 16px; height: 16px; fill: none; stroke: var(--paper); stroke-width: 3; }
.tr-tick.tr-na i { width: 12px; height: 2px; border: 0; background: var(--ink-2); }

/* bottom bar (up to 700 px) */
.tr-bottombar { display: none; }

@media (min-width: 701px) and (max-width: 1100px) {
  .tr-row, .tr-cols { grid-template-columns: minmax(120px, 1fr) auto; }
  .tr-tick { width: 36px; height: 36px; margin: 0; }
  .tr-colhead { width: 36px; }
}
@media (max-width: 700px) {
  .tr-shell { display: block; padding: 0 12px 16px; }
  .tr-rail { display: none; }
  .tr-main { gap: 0; }
  .tr-foot { padding-bottom: 72px; }
  .tr .tr-band { grid-template-columns: auto minmax(0, 1fr); grid-template-areas: "who who" "huge id" "ans ans"; gap: 8px 12px; padding: 12px; min-height: 0; }
  .tr-band h1 { font-size: 22px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tr-band .ol-sl-sub, .tr-huge small { display: none; }
  .tr-band .ol-sb { height: 44px; min-width: 72px; padding: 0 16px 0 14px; }
  .tr-band .ol-sb b { font-size: 28px; }
  .tr-huge { justify-items: start; }
  .tr-huge b { font-size: 52px; }
  .tr-who { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 0; height: 44px; padding-bottom: 4px; box-sizing: border-box; overflow: hidden; }
  .tr-who button { display: grid; align-content: center; justify-items: center; gap: 0; min-width: 0; height: 40px; padding: 4px; }
  .tr-who .tr-who-name { max-width: 100%; font-size: 12px; line-height: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tr-who .tr-who-pct { font-size: 15px; line-height: 18px; }
  .tr-who.tr-many .tr-who-pct { font-size: 13px; }
  .tr-who-one { display: flex; }
  .tr-cols { display: none; }
  .tr-colname { display: inline; }
  .tr-tick:not(.tr-shown), .tr-gc:not(.tr-shown) { display: none; }
  .tr-tick { margin: 0; }
  .tr-row { grid-template-columns: minmax(0, 1fr) auto; min-height: 48px; }
  .tr-bottombar { display: grid; grid-template-columns: repeat(4, 1fr); position: fixed; left: 0; right: 0; bottom: 0; height: 56px; padding: 8px 4px; box-sizing: border-box; background: var(--paper); border-top: 2px solid var(--ink); z-index: 5; }
  .tr-bottombar a { display: flex; align-items: center; justify-content: center; gap: 6px; height: 40px; color: var(--ink); text-decoration: none; font: 700 13px/1 var(--f-body); border-bottom: 3px solid transparent; }
  .tr-bottombar a[aria-current] { border-bottom-color: var(--seal); }
}
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/make-mock.mjs` -> exactly `wrote parts.html` and `make-mock: 1 pages`.
2. Determinism: `sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -`
   -> no output, exit code 0.
3. `node docs/tracker-move/tools/verify.mjs parts --widths=1440,1024,720,360` -> exactly `OK parts 1440`, `OK parts 1024`,
   `OK parts 720`, `OK parts 360`, `verify: 4 OK, 0 FAIL`.
4. `grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'`
   -> no output (every class the sheet names is `tr-`, a shared `ol-` class, or one of the header classes of part D).
5. `grep -cE '#[0-9a-fA-F]{3,6}\b|rgb\(|border-radius: *[1-9]|box-shadow' docs/tracker-move/mockups/tracker-mock.css` -> `0`.
6. `git status --porcelain` -> only the six allowed paths (new files).

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 showed the base hash and `T1a: record the result`.
- [ ] The four files are the code of section 9, or every difference is listed in Notes with its reason.
- [ ] `parts.html` exists and starts with `<!doctype html>`; its body has `data-page="parts" data-chars="2" data-huge="pct"`.
- [ ] Acceptance 1 to 5 gave exactly the expected output.
- [ ] Only allowed paths changed. No personal data, keys or tokens.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix. If `verify.mjs` prints a FAIL line, do not change the CSS or the checker: copy the
FAIL line into the result and ESCALATE.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1b-shared-parts.result.md`, exactly in this format:
```
# Result: T1b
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
<rule number, page, measured figure, reason; or "none">
## Notes
<plain sentences, or "none">
```

## 14. Commit
1. `git add docs/tracker-move/tools/parts.mjs docs/tracker-move/tools/pages-parts.mjs docs/tracker-move/tools/make-mock.mjs docs/tracker-move/mockups/tracker-mock.css docs/tracker-move/mockups/parts.html`
2. `git commit -m "T1b: add the shared mock-up parts and style sheet" -m "Brief: docs/tracker-move/vibe-jobs/T1b-shared-parts.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1b-shared-parts.result.md && git commit -m "T1b: record the result"`
5. `git push origin claude/tracker-look-b`. Never push elsewhere; never force.

## 15. Verification by the orchestrator
Claude checks: the head subject `T1b: record the result`; only the allowed paths changed since the base; the files match
section 9; it re-runs acceptance 1 to 5; it opens `parts.html` at 1440 and 360 and looks at the band, the strip, the
chapter heads, the ticks and the bottom bar.
