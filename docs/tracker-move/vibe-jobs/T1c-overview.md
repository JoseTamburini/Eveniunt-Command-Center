# T1c: the overview page

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
`docs/tracker-move/mockups/overview.html` exists: the Tracker's Overview in look B, with two characters, a band with
the character strip, and one chapter per menu listing its folders with each character's percent.

## 2. Why
The Overview is the Tracker's first screen; the owner approves the look from its picture. It is also the first page
with figures in rows (leaders and per-character percents).

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `bb7572c90b4dbe3002ee277af4231230a5ba6e0c` (the orchestrator
  replaces it with the full hash of the commit "T1b2: record the result").
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor bb7572c90b4dbe3002ee277af4231230a5ba6e0c HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the text `bb7572c90b4dbe3002ee277af4231230a5ba6e0c` is still in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
- `docs/tracker-move/tools/parts.mjs` (whole file, written in T1b): the functions you will call. Do not change it.

## 5. Allowed and forbidden paths
- Create: `docs/tracker-move/tools/pages-overview.mjs`, the generated `docs/tracker-move/mockups/overview.html`,
  `docs/tracker-move/vibe-jobs/T1c-overview.result.md`.
- Change: `docs/tracker-move/tools/make-mock.mjs` (replace with part B), `docs/tracker-move/mockups/tracker-mock.css`
  (append part C at the end; change nothing above it). `parts.html` is rewritten by make-mock with the same bytes.
- Everything else is forbidden, including `parts.mjs`, `fixture.mjs`, `verify.mjs`.

## 6. Facts
- Band: strip of Tamsin Reed and Joss Marlowe (Tamsin pressed), kicker "Tracker", name "Overview", huge = Tamsin's
  percent over every counted entry of every section, label "Tamsin Reed, complete", blocks Done, Missing, Not counted
  for Tamsin, state line "Every list, by menu.".
- Five chapters, I Character, II Duty, III Logs, IV Travel, V Social, all open. Each holds the column heads (each
  character's overall percent; Tamsin's head marked) and one ledger with one row per folder of that menu.
- Folder row: a link (`<a class="tr-row tr-has-fig ...">`) with the folder name (`tr-name`), a dotted leader
  (`tr-lead`, at least 24 px wide, `background: var(--leader)`), and `tr-fig` holding one `ol-fig` percent per
  character; the pressed character's figure also has `tr-shown`. Figures: IBM Plex Mono 600, 17 px (15 px from 701 to
  1100 px). Row role: `ol-r-slab` if every character is at 100%, otherwise `ol-r-out`.
- Up to 700 px: the leader is hidden, the figure sits under the name, and only the pressed character's figure shows.
- All figures are computed by the fixture's `counts()`; never type a figure.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Create `docs/tracker-move/tools/pages-overview.mjs` with exactly part A.
2. Replace the whole content of `docs/tracker-move/tools/make-mock.mjs` with exactly part B.
3. Append part C to the end of `docs/tracker-move/mockups/tracker-mock.css`.
4. Run: `node docs/tracker-move/tools/make-mock.mjs`. Expected, exactly:
   ```
   wrote parts.html
   wrote overview.html
   make-mock: 2 pages
   ```
5. Run: `node docs/tracker-move/tools/verify.mjs overview parts`. Expected, exactly:
   ```
   OK overview 1440
   OK overview 360
   OK parts 1440
   OK parts 360
   verify: 4 OK, 0 FAIL
   ```
6. Run: `grep -c 'class="tr-row tr-has-fig' docs/tracker-move/mockups/overview.html`. Expected: `1` (the file is one
   long line per page part; the count is of lines, so `1` means present). Then run
   `grep -o 'class="tr-row tr-has-fig' docs/tracker-move/mockups/overview.html | wc -l` and write the number in Notes:
   it is the number of folders (31 if every folder of the menu list has sections).
7. Run the acceptance (section 10), write the result file, commit and push (sections 13 and 14).

## 8. Do not
- Do not change `parts.mjs`, `fixture.mjs`, `verify.mjs` or the CSS above your appended block.
- Do not type a figure or a folder name; they come from `fixture.mjs`.
- Do not draw the Live views or any other page.
- No class without `tr-` in your CSS block; no colour values; no `border-radius` above 0; no `box-shadow`.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton (copy exactly)

### Part A: `docs/tracker-move/tools/pages-overview.mjs`

```js
// The Overview mock-up: two characters, one chapter per menu, one row per folder with each character's percent.
import { MENUS, allEntries, folderEntries, counts, roman } from './fixture.mjs';
import { band, blocks, chapter, colheads, esc, fig, ledger, namesFor, pctsFor, shownName } from './parts.mjs';

const names = namesFor(2), pressed = 0, all = allEntries(), pcts = pctsFor(names, all), c = counts(pressed, all);
function folderRow(f) {
  const list = folderEntries(f), ps = names.map((_, i) => counts(i, list).pct);
  const role = ps.every((p) => p === 100) ? 'ol-r-slab' : 'ol-r-out';
  return '<a class="tr-row tr-has-fig ' + role + '" href="#"><span class="tr-name">' + esc(f.t) + '</span><span class="tr-lead"></span><span class="tr-fig">' +
    ps.map((p, i) => fig(p + '%', i === pressed ? 'tr-shown' : '')).join('') + '</span></a>';
}
const body = band({ kick: 'Tracker', name: 'Overview', huge: pcts[pressed] + '%', hugeLabel: names[pressed] + ', complete', names, pcts, pressed, blocksHtml: blocks(c), state: 'Every list, by menu.' }) +
  MENUS.map((m, mi) => chapter({ num: roman(mi + 1), title: m.t, sum: shownName(names, pressed), body: colheads(names, pcts, pressed) + ledger(m.folders.map(folderRow)) })).join('');
export const PAGES = [{ file: 'overview.html', name: 'overview', title: 'Overview', chars: 2, pressed, huge: 'pct', current: 'overview', nav: 'overview', body }];
```

### Part B: `docs/tracker-move/tools/make-mock.mjs` (whole file)

```js
// Writes the Tracker mock-up pages (work item T1 of docs/tracker-move-spec.md) into docs/tracker-move/mockups/: node docs/tracker-move/tools/make-mock.mjs
// Each pages-*.mjs exports PAGES; later jobs add one import line and one entry in MODULES. Deterministic: two runs write the same bytes.
import { writePage } from './parts.mjs';
import * as partsPage from './pages-parts.mjs';
import * as overview from './pages-overview.mjs';

const MODULES = [partsPage, overview];
let count = 0;
for (const m of MODULES) for (const p of m.PAGES) { writePage(p); console.log('wrote ' + p.file); count++; }
console.log('make-mock: ' + count + ' pages');
```

### Part C: append to `docs/tracker-move/mockups/tracker-mock.css`

```css

/* ---- T1c: rows with figures (overview, levels) ---- */
.tr-row.tr-has-fig { grid-template-columns: auto minmax(24px, 1fr) auto; gap: 8px; }
.tr-lead { min-width: 24px; height: 14px; background: var(--leader); align-self: center; }
.tr-fig { display: flex; }
.tr-fig > .ol-fig { box-sizing: border-box; width: 48px; padding-right: 4px; text-align: right; font: 600 17px/1 var(--f-data); }
@media (min-width: 701px) and (max-width: 1100px) {
  .tr-fig > .ol-fig { width: 36px; padding-right: 0; font-size: 15px; }
}
@media (max-width: 700px) {
  .tr-row.tr-has-fig { grid-template-columns: minmax(0, 1fr); gap: 2px; padding-top: 4px; padding-bottom: 4px; }
  .tr-has-fig .tr-lead { display: none; }
  .tr-fig > .ol-fig:not(.tr-shown) { display: none; }
  .tr-fig > .ol-fig { width: auto; text-align: left; }
}
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/make-mock.mjs` -> the three lines of step 4.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` -> no output.
3. `node docs/tracker-move/tools/verify.mjs overview --widths=1440,1024,360` -> exactly `OK overview 1440`,
   `OK overview 1024`, `OK overview 360`, `verify: 3 OK, 0 FAIL`.
4. `grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` -> no output.
5. `git status --porcelain` -> `?? docs/tracker-move/tools/pages-overview.mjs`, `?? docs/tracker-move/mockups/overview.html`,
   ` M docs/tracker-move/tools/make-mock.mjs`, ` M docs/tracker-move/mockups/tracker-mock.css`, and the result file. No other line
   (in particular no ` M docs/tracker-move/mockups/parts.html`).

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 showed the base hash and `T1b2: record the result`.
- [ ] Parts A and B copied exactly; part C appended at the very end, nothing above it changed.
- [ ] Steps 4 and 5 and acceptance 1 to 5 gave exactly the expected output.
- [ ] The number of folder rows is in Notes.
- [ ] Only allowed paths changed. No personal data, keys or tokens.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix. If a FAIL line names a rule (for example sideways scroll at 360), write
"Cannot meet" with the page, the figure and the line, and ESCALATE: this job has only one page.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1c-overview.result.md`, exactly in this format:
```
# Result: T1c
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
1. `git add docs/tracker-move/tools/pages-overview.mjs docs/tracker-move/tools/make-mock.mjs docs/tracker-move/mockups/tracker-mock.css docs/tracker-move/mockups/overview.html`
2. `git commit -m "T1c: draw the overview mock-up" -m "Brief: docs/tracker-move/vibe-jobs/T1c-overview.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1c-overview.result.md && git commit -m "T1c: record the result"`
5. `git push origin claude/tracker-look-b`. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only the allowed files of section 5, the work is already committed by an earlier run: skip the work steps that change files and skip steps 1 and 2 above, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: the head subject `T1c: record the result`; only the allowed paths changed; part A to C copied; it re-runs
acceptance 1 to 3; it opens `overview.html` at 1440 and 360 and checks that the huge figure equals Tamsin's strip
percent and her column head, and that folder rows show leaders at 1440 and one figure at 360.
