# T1i: pictures and measures of the sixteen mock-up pages

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
`node docs/tracker-move/tools/shoot.mjs` writes 33 pictures and `docs/tracker-move/pictures/measures.json` with every
measure the owner and the reviewer need, read by the same meter the Command Center's look checks use.

## 2. Why
The owner approves the look from these pictures before any Tracker code changes (the gate before T3). The measures show,
rule by rule, where a page meets the house rules and where it does not, including the phone's first-row limit (273 px).

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `7054052074f6afdab8d8420554d481f6e7653206` (a commit the orchestrator chose).
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 7054052074f6afdab8d8420554d481f6e7653206 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the command above contains no 40-character commit hash (for example a word in capital letters with underscores instead): ESCALATE (step 0). Do not continue.

## 4. Read first
- `tracker/command-center/check.js`: do not read it whole. `shoot.mjs` copies the function `lookbMeter` out of it at run
  time: the text between `const lookbMeter = ` and `\n    let lookbRun = null;` (lines 9197 to 9313 today). Do not edit
  `check.js`.

## 5. Allowed and forbidden paths
- Create: `docs/tracker-move/tools/shoot.mjs`, `docs/tracker-move/pictures/` with its 33 `.png` files and
  `measures.json`, `docs/tracker-move/vibe-jobs/T1i-shoot-and-measure.result.md`.
- Change, only if step 6 says so: `docs/tracker-move/mockups/tracker-mock.css` (append the fallback block at the end).
- Everything else is forbidden, in particular `check.js`, the pages and every `tools/*.mjs` of earlier jobs.

## 6. Facts
- Meter map: `TR_MAP = { ledger: '.tr-ledger', row: '.tr-row', fig: '.tr-fig', lead: '.tr-lead', huge: '.tr-huge > b' }`.
  The meter returns, per rule (C6, C7, T7, K9, C8, P3a), a list of violations; an empty list is a pass.
- Pictures, named `<page>-<width>-<theme>-<mode>.png`:
  | Picture | Size | Theme |
  | --- | --- | --- |
  | every page except `parts`, `section-8-mid` and `section-8-phone` | 1440 x 1000 | default (nothing stored), light |
  | every page except `parts`, `section-8-mid` and `section-8-phone` | 360 x 800 | Azure Dragoon, dark |
  | `overview`, `section`, `phone-index` | also 1024 x 800 | default, light |
  | `section-8-mid` | 720 x 900 and 1024 x 800 | default, light |
  | `section-8-phone` | 360 x 800 and 390 x 844 | Azure Dragoon, dark |
  Total: 33 pictures.
- Azure Dragoon dark is set before the page loads with localStorage key `eveniunt-tracker-ui` =
  `{"theme":"dark","look":{"shared":{"theme":"azure-dragoon"}}}` (the way `check.js` line 9183 does it).
- Rule limits (for reading the results): C6 chapter head at least 64 px open and 48 px closed from 701 px, 44 px on a
  phone; C8 band at most 24 px under the header, huge figure at least 96 px (52 px on a phone), a block 44 px high;
  P3a first row at most 273 px under the header and at least 3 rows in view on a phone; P4 at 1440 x 1000 every row at
  most 64 px and at least 8 rows in view; A6 every control at least 36 x 36 px from 701 px and 40 px high on a phone; a
  phone window's main button full width and 48 px; P2 an opened row at most 360 px on a phone; P1 no sideways scroll.
- Phone fallbacks for P3a (spec section 6), applied in this order and only if the first row is over 273 px on
  `section-360` or `section-8-phone-360`: (1) band padding 12 to 8 px; (2) the band's 8 px row gaps to 4 px. Neither
  changes a rule. If still over, it is reported to the owner; you do not change anything else.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Create `docs/tracker-move/tools/shoot.mjs` with exactly the code of section 9.
2. Run: `node docs/tracker-move/tools/make-mock.mjs > /dev/null && git status --porcelain docs/tracker-move/mockups`.
   Expected: no output (the pages are as T1h left them).
3. Run: `node docs/tracker-move/tools/shoot.mjs`. Expected: 33 lines starting `shot `, then exactly
   `shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll`. Takes a few minutes.
4. Run: `ls docs/tracker-move/pictures/*.png | wc -l`. Expected: `33`.
5. Run this command and copy its output into the result file:
   `node -e "const m=require('./docs/tracker-move/pictures/measures.json');for(const k of Object.keys(m))console.log(k,'first-row',m[k].firstRowFromHeader,'P3a',m[k].meter.P3a.violations,'C6',m[k].meter.C6.violations,'C7',m[k].meter.C7.violations,'C8',m[k].meter.C8.violations,'T7',m[k].meter.T7.violations,'K9',m[k].meter.K9.violations,'A6',m[k].a6Count,'sideways',m[k].sideways)"`
   Expected: 33 lines, one per picture.
6. Read the `first-row` figure of `section-360-azure-dragoon-dark` and `section-8-phone-360-azure-dragoon-dark`.
   - Both 273 or less: go to step 7.
   - Either over 273: append exactly this block to the end of `docs/tracker-move/mockups/tracker-mock.css`:
     ```css

     /* ---- T1i: P3a fallback 1 (band padding 12 to 8 px on a phone) ---- */
     @media (max-width: 700px) { .tr .tr-band { padding: 8px; } }
     ```
     Run `ONLY=section,section-8-phone node docs/tracker-move/tools/shoot.mjs` and step 5 again. If either is still over
     273, append:
     ```css

     /* ---- T1i: P3a fallback 2 (band row gaps 8 to 4 px on a phone) ---- */
     @media (max-width: 700px) { .tr .tr-band { row-gap: 4px; } }
     ```
     and run the same two commands again. If either is still over 273, write in "Cannot meet": `P3a, <page>, first row
     <n> px after both fallbacks, limit 273`, keep both blocks, and continue. Then run the full
     `node docs/tracker-move/tools/shoot.mjs` once more so every picture shows the final CSS.
7. For every line of step 5 with `sideways true`, write "Cannot meet: P1, <picture>, scrollWidth <n>" (read
   `scrollWidth` in `measures.json`). For every picture with errors or outside requests, ESCALATE.
8. Run the acceptance (section 10), write the result file, commit and push.

## 8. Do not
- Do not edit `check.js`, any page, any earlier tool, or any CSS other than the fallback blocks of step 6.
- Do not change a measure, a limit or the meter map to make a figure pass. A failing figure is reported, not fixed.
- Do not install anything; Playwright is already installed by T1a.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton: `docs/tracker-move/tools/shoot.mjs` (copy exactly)

```js
// Pictures and measures of the Tracker mock-ups (work item T1): node docs/tracker-move/tools/shoot.mjs   (ONLY=section,overview shoots some pages)
// Serves the repository on 127.0.0.1:8443 and writes docs/tracker-move/pictures/<page>-<width>-<theme>-<mode>.png and measures.json.
// C6, C7, T7, K9, C8 and P3a come from the look-B meter of checks C197 to C202, read out of tracker/command-center/check.js at run time (check.js is not changed).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright'));
const OUT = path.join(ROOT, 'docs', 'tracker-move', 'pictures');
const D = [1440, 1000, 'default', 'light'], P = [360, 800, 'azure-dragoon', 'dark'], M = [1024, 800, 'default', 'light'];
const SHOTS = {
  overview: [D, P, M], section: [D, P, M], 'section-open': [D, P], 'section-8': [D, P],
  'section-8-mid': [[720, 900, 'default', 'light'], M], 'section-8-phone': [P, [390, 844, 'azure-dragoon', 'dark']],
  levels: [D, P], search: [D, P], options: [D, P], 'phone-index': [D, P, M],
  empty: [D, P], setup: [D, P], settings: [D, P], 'settings-file': [D, P], conflict: [D, P],
};
const TR_MAP = { ledger: '.tr-ledger', row: '.tr-row', fig: '.tr-fig', lead: '.tr-lead', huge: '.tr-huge > b' };

const src = fs.readFileSync(path.join(ROOT, 'tracker', 'command-center', 'check.js'), 'utf8');
const a = src.indexOf('const lookbMeter = '), b = src.indexOf('\n    let lookbRun = null;');
if (a < 0 || b < 0) throw new Error('lookbMeter not found in check.js');
const meter = new Function('return ' + src.slice(a + 'const lookbMeter = '.length, b).trim().replace(/;$/, ''))();

function measure() {
  const W = innerWidth, de = document.documentElement, R = (el) => el.getBoundingClientRect();
  const vis = (el) => { const r = R(el), c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; };
  const hdr = document.querySelector('.ol-hdr'), hb = hdr ? R(hdr).bottom : 0;
  const rows = [...document.querySelectorAll('.tr-row')].filter(vis);
  const rest = rows.filter((r) => !r.classList.contains('tr-opened')), opened = rows.filter((r) => r.classList.contains('tr-opened'));
  let bottom = innerHeight;
  for (const el of document.querySelectorAll('body *')) {
    const c = getComputedStyle(el);
    if (c.position === 'fixed' && c.display !== 'none' && !el.closest('.tr-sheet') && !el.classList.contains('tr-scrim')) { const t = R(el).top; if (t > innerHeight / 2 && t < bottom) bottom = t; }
  }
  const inView = rows.filter((r) => R(r).top >= hb - 0.5 && R(r).bottom <= bottom + 0.5).length;
  const CTL = 'button, a[href], input, select, textarea, [role=button], summary, .ol-chk';
  const isCtl = (x) => vis(x) && !(x.matches('input[type=checkbox]') && x.closest('label'));
  const a2 = rest.map((r) => { const c = [...r.querySelectorAll(CTL)].filter((x) => isCtl(x) && !x.closest('.tr-more')); const t = c.filter((x) => x.closest('.tr-ticks')).length; return c.length - t + (t ? 1 : 0) + (r.matches('a[href]') ? 1 : 0); });
  const a6 = [...document.querySelectorAll(CTL)].filter(isCtl).filter((x) => { const q = R(x); return W <= 700 ? q.height < 39.5 : q.width < 35.5 || q.height < 35.5; })
    .map((x) => (x.getAttribute('aria-label') || x.textContent || x.tagName).trim().slice(0, 30) + ' ' + Math.round(R(x).width) + 'x' + Math.round(R(x).height));
  const band = document.querySelector('.ol-slab'), bar = document.querySelector('#charbar');
  let strip = null;
  if (band && bar) {
    const bb = R(band), cells = [...bar.querySelectorAll('button')];
    const pcts = [...bar.querySelectorAll('.tr-who-pct')].map((e) => e.textContent.trim());
    const cols = [...document.querySelectorAll('.tr-colhead .ol-fig')].slice(0, pcts.length).map((e) => e.textContent.trim());
    const clipped = [...bar.querySelectorAll('.tr-who-pct')].filter((e) => { const c = e.closest('button'); if (!c) return false; const x = R(e), y = R(c); return x.left < y.left - 0.5 || x.right > y.right + 0.5; }).length;
    strip = { height: Math.round(R(bar).height), cells: cells.length, cellMinHeight: cells.length ? Math.round(Math.min(...cells.map((c) => R(c).height))) : null, cellWidths: cells.map((c) => Math.round(R(c).width)),
      allInsideBand: cells.every((c) => R(c).left >= bb.left - 0.5 && R(c).right <= bb.right + 0.5), scrollsInside: bar.scrollWidth > bar.clientWidth + 1, pctClipped: clipped, pcts,
      matchesColumnHeads: cols.length === pcts.length ? cols.join() === pcts.join() : null };
  }
  const sheet = document.querySelector('.tr-sheet'), main = sheet && sheet.querySelector('.ol-btn-p');
  const empty = document.querySelector('.tr-empty'), deco = empty && empty.querySelector('.tr-deco');
  const ticks = [...document.querySelectorAll('.tr-ticks')].filter(vis)[0];
  const hg = document.querySelector('.tr-huge > b'), on = document.querySelector('#charbar [aria-pressed="true"] .tr-who-pct');
  return {
    width: W, sideways: de.scrollWidth > de.clientWidth, scrollWidth: de.scrollWidth, headerBottom: Math.round(hb),
    bandTop: band ? Math.round(R(band).top - hb) : null, bandHeight: band ? Math.round(R(band).height) : null,
    firstRowFromHeader: rows[0] ? Math.round(R(rows[0]).top - hb) : null, rowsInView: inView,
    rowMax: rest.length ? Math.round(Math.max(...rest.map((r) => R(r).height))) : null, openedHeights: opened.map((r) => Math.round(R(r).height)),
    a2Max: a2.length ? Math.max(...a2) : 0, a6Count: a6.length, a6Failures: a6.slice(0, 12), strip,
    hugeText: hg ? hg.textContent.trim() : null, pressedPct: on ? on.textContent.trim() : null,
    tickWidths: ticks ? [...ticks.querySelectorAll('.tr-tick')].filter(vis).map((t) => Math.round(R(t).width)) : [],
    sheet: sheet ? { primaries: sheet.querySelectorAll('.ol-btn-p').length, mainAction: main ? Math.round(R(main).width) + 'x' + Math.round(R(main).height) : null, sheetWidth: Math.round(R(sheet).width), hasClose: !!sheet.querySelector('.tr-close') } : null,
    e1: empty ? { headline: !!empty.querySelector('.tr-empty-h'), steps: empty.querySelectorAll('.tr-steps li').length, primaries: empty.querySelectorAll('.ol-btn-p').length, decoHidden: !!deco && deco.getAttribute('aria-hidden') === 'true', decoHasDigit: !!deco && /\d/.test(deco.textContent) } : null,
  };
}

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const PORT = 8443, BASE = 'http://127.0.0.1:' + PORT + '/';
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(PORT, '127.0.0.1');
const browser = await chromium.launch();
const measures = {};

async function shot(name, [w, h, theme, mode]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: mode });
  if (theme !== 'default') await ctx.addInitScript(() => { try { localStorage.setItem('eveniunt-tracker-ui', JSON.stringify({ theme: 'dark', look: { shared: { theme: 'azure-dragoon' } } })); } catch (e) { /* none */ } });
  const page = await ctx.newPage(), errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) outside.push(u); });
  await page.goto(BASE + 'docs/tracker-move/mockups/' + name + '.html');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const V = await page.evaluate(meter, TR_MAP);
  const m = await page.evaluate(measure);
  m.meter = Object.fromEntries(Object.entries(V).map(([k, v]) => [k, { violations: v.length, first: v.slice(0, 3) }]));
  m.errors = errors; m.outside = outside;
  const key = name + '-' + w + '-' + theme + '-' + mode;
  measures[key] = m;
  await page.screenshot({ path: path.join(OUT, key + '.png') });
  console.log('shot ' + key);
  await ctx.close();
}

try {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(SHOTS);
  for (const n of only) for (const s of SHOTS[n]) await shot(n, s);
} finally { await browser.close(); server.close(); }
const f = path.join(OUT, 'measures.json');
const prev = process.env.ONLY && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
const all = { ...prev, ...measures }, sorted = Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]]));
fs.writeFileSync(f, JSON.stringify(sorted, null, 1) + '\n');
const vals = Object.values(measures);
console.log('shoot: ' + vals.length + ' pictures, ' + vals.filter((m) => m.errors.length).length + ' with errors, ' + vals.filter((m) => m.outside.length).length + ' with outside requests, ' + vals.filter((m) => m.sideways).length + ' with sideways scroll');
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/shoot.mjs | tail -1` -> exactly
   `shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll`
   (if a P1 "Cannot meet" was written in step 7, the last number is the count of those pictures; write that in Notes).
2. `ls docs/tracker-move/pictures/*.png | wc -l` -> `33`.
3. `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)"` -> `33`.
4. `git status --porcelain` -> only `?? docs/tracker-move/tools/shoot.mjs`, `?? docs/tracker-move/pictures/`, the result
   file, and ` M docs/tracker-move/mockups/tracker-mock.css` only if a fallback was appended.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 showed the base hash and `T1h: record the result`.
- [ ] `shoot.mjs` is the code of section 9, or every difference is in Notes with its reason.
- [ ] Step 5's 33 lines are in the result file.
- [ ] Step 6: the two phone first-row figures are in Notes, with which fallbacks (if any) were applied and the figures after each.
- [ ] Every sideways scroll, P3a miss after both fallbacks, or other failing figure is under "Cannot meet"; nothing was changed to hide it.
- [ ] Only allowed paths changed. No personal data, keys or tokens.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix. "lookbMeter not found in check.js", a page error, or an outside request: ESCALATE.
A failing rule figure is not "stuck": record it under "Cannot meet" and continue.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1i-shoot-and-measure.result.md`, exactly in this format:
```
# Result: T1i
Status: DONE | DONE-NOT-RUN | ESCALATE
Head commit: <full hash of the work commit>
Files changed: <one per line>
## Steps
<n>: ran `<command>` -> <last 5 lines of output, verbatim; for step 5 all 33 lines>
## Acceptance
<command> -> <output, verbatim>
## Self-check
<the ticked list>
## Cannot meet
<rule number, picture, measured figure, reason; one per line; or "none">
## Notes
<plain sentences, or "none">
```

## 14. Commit
1. `git add docs/tracker-move/tools/shoot.mjs docs/tracker-move/pictures` (and `docs/tracker-move/mockups/tracker-mock.css` if a fallback was appended)
2. `git commit -m "T1i: shoot and measure the mock-ups" -m "Brief: docs/tracker-move/vibe-jobs/T1i-shoot-and-measure.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1i-shoot-and-measure.result.md && git commit -m "T1i: record the result"`
5. `git push origin claude/tracker-look-b`. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only the allowed files of section 5, the work is already committed by an earlier run: skip the work steps that change files and skip steps 1 and 2 above, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: head subject `T1i: record the result`; only the allowed paths changed; `shoot.mjs` matches section 9; it
re-runs acceptance 1 to 3; it compares five pictures with their `measures.json` entries (overview 1440, section 360,
section-8-phone 360, settings 360, empty 1440) and checks every failing figure is listed under "Cannot meet".
