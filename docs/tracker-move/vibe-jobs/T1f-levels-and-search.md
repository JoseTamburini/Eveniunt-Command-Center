# T1f: the levels page and the search page

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Two pages exist and pass `verify.mjs`: `levels.html` (Classes and Jobs, a level field per character) and `search.html`
(results of "Search everything" for the word `chocobo`).

## 2. Why
Levels are the one list where rows hold typed numbers, and search is the one band whose huge figure is a count, not a
percent. The owner approves both looks from their pictures.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `8a666a90a319db308ba189903968f12bbdf2c73d` (a commit the orchestrator chose).
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 8a666a90a319db308ba189903968f12bbdf2c73d HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the command above contains no 40-character commit hash (for example a word in capital letters with underscores instead): ESCALATE (step 0). Do not continue.

## 4. Read first
- `docs/tracker-move/tools/parts.mjs` and `docs/tracker-move/tools/fixture.mjs`: the functions you will call. Do not change them.

## 5. Allowed and forbidden paths
- Create: `docs/tracker-move/tools/pages-levels-search.mjs`, the generated `docs/tracker-move/mockups/levels.html` and
  `search.html`, `docs/tracker-move/vibe-jobs/T1f-levels-and-search.result.md`.
- Change: `docs/tracker-move/tools/make-mock.mjs` (replace with part B), `docs/tracker-move/mockups/tracker-mock.css`
  (append part C at the end).
- Everything else is forbidden.

## 6. Facts
- Levels section: `levels`, title "Classes and Jobs"; its `note` in the data is the band's state line. Band: strip (each
  percent = that character's jobs at the level cap), kicker "Character · Classes and Jobs", huge = Tamsin Reed's percent
  of jobs at the cap, label "Tamsin Reed, jobs at the level cap", blocks Done and Missing.
- One chapter per levels group, in data order; chapter I open. Row: job name, `tr-lead`, `tr-fig` holding one level
  field per character (`ol-fld` with an `input.ol-fig`, 17 px, 40 px high, digits only, `maxlength="4"`). Values come
  from the fixture's `level()`. Row role `ol-r-slab` when every character is at the entry's `max`, else `ol-r-out`.
- Search: the word `chocobo`, matched case-insensitively against entry names in every section. Band: strip (each
  percent = that character's done share of the matching entries), kicker "Search everything", name `"chocobo"`, huge =
  the number of matching entries, label "entries match", blocks Done and Missing for Tamsin Reed. One chapter per section
  with results, in data order; the first three open, each with at most 60 rows; the rest closed with their counts.
- Body `data-huge`: `pct` for levels, `count` for search.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Create `docs/tracker-move/tools/pages-levels-search.mjs` with exactly part A.
2. Replace the whole content of `docs/tracker-move/tools/make-mock.mjs` with exactly part B.
3. Append part C to the end of `docs/tracker-move/mockups/tracker-mock.css`.
4. Run: `node docs/tracker-move/tools/make-mock.mjs`. Expected: the seven `wrote` lines of T1e (parts, overview, section,
   section-open, section-8, section-8-mid, section-8-phone), then `wrote levels.html`, `wrote search.html`,
   `make-mock: 9 pages`.
5. Run: `node docs/tracker-move/tools/verify.mjs levels search`. Expected, exactly:
   ```
   OK levels 1440
   OK levels 360
   OK search 1440
   OK search 360
   verify: 4 OK, 0 FAIL
   ```
6. Run: `node docs/tracker-move/tools/fixture.mjs | tail -1`. Expected: `chocobo matches: <n>`. Then
   `grep -o '<div class="tr-huge"><b>[^<]*' docs/tracker-move/mockups/search.html`. Expected:
   `<div class="tr-huge"><b><n>` with the same number (with a thousands comma if n is 1,000 or more). Write both in Notes.
7. Run the acceptance (section 10), write the result file, commit and push.

## 8. Do not
- Do not change any file of earlier jobs except `make-mock.mjs` and the end of `tracker-mock.css`.
- Do not type a job name, a level or a count; they come from the data and the fixture.
- CSS: only part C; no colour values; no `border-radius` above 0; no `box-shadow`.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton (copy exactly)

### Part A: `docs/tracker-move/tools/pages-levels-search.mjs`

```js
// The levels mock-up (Classes and Jobs, a level field per character) and the search mock-up ("chocobo").
import { SEC, entries, groupEntries, counts, level, rowState, search, roman } from './fixture.mjs';
import { ROLE, band, blocks, chapter, colheads, entryRow, esc, groupSum, ledger, namesFor, num, pctsFor, shownName } from './parts.mjs';

const names = namesFor(2), pressed = 0;

// ---- levels
const LV = SEC.get('levels'), lvAll = entries(LV), lvP = pctsFor(names, lvAll), lvC = counts(pressed, lvAll);
function levelRow(x) {
  return '<div class="tr-row tr-has-fig ' + ROLE[rowState(x, names.length)] + '"><span class="tr-name">' + esc(x.e.n) + '</span><span class="tr-lead"></span><span class="tr-fig">' +
    names.map((nm, i) => '<span class="ol-fld tr-lvl' + (i === pressed ? ' tr-shown' : '') + '"><input class="ol-fig" type="text" inputmode="numeric" maxlength="4" value="' + level(i, x) + '" aria-label="' + esc(nm + ': ' + x.e.n + ', level') + '"></span>').join('') + '</span></div>';
}
const levelsBody = band({ kick: 'Character · Classes and Jobs', name: LV.t, huge: lvP[pressed] + '%', hugeLabel: names[pressed] + ', jobs at the level cap', names, pcts: lvP, pressed, blocksHtml: blocks(lvC, false), state: LV.note || '' }) +
  LV.g.map((g, gi) => {
    const list = groupEntries(LV, gi);
    return gi === 0
      ? chapter({ num: roman(1), title: g.t, sum: shownName(names, pressed) + groupSum(names, list, pressed), body: colheads(names, lvP, pressed) + ledger(list.map(levelRow)) })
      : chapter({ num: roman(gi + 1), title: g.t, sum: groupSum(names, list, pressed), closed: true });
  }).join('');

// ---- search
const WORD = 'chocobo', res = search(WORD), hits = res.flatMap((r) => r.list), sP = pctsFor(names, hits), sC = counts(pressed, hits);
const searchBody = band({ kick: 'Search everything', name: '"' + WORD + '"', huge: num(hits.length), hugeLabel: 'entries match', names, pcts: sP, pressed, blocksHtml: blocks(sC, false), state: 'Every list, searched by name.' }) +
  res.map((r, ri) => (ri < 3
    ? chapter({ num: roman(ri + 1), title: r.sec.t, sum: shownName(names, pressed) + groupSum(names, r.list, pressed), body: colheads(names, pctsFor(names, r.list), pressed) + ledger(r.list.slice(0, 60).map((x) => entryRow(x, names, pressed))) })
    : chapter({ num: roman(ri + 1), title: r.sec.t, sum: groupSum(names, r.list, pressed), closed: true }))).join('');

export const PAGES = [
  { file: 'levels.html', name: 'levels', title: 'Classes and Jobs', chars: 2, pressed, huge: 'pct', current: 'Classes and Jobs', nav: '', body: levelsBody },
  { file: 'search.html', name: 'search', title: 'Search everything', chars: 2, pressed, huge: 'count', current: 'search', nav: 'search', body: searchBody },
];
```

### Part B: `docs/tracker-move/tools/make-mock.mjs` (whole file)

```js
// Writes the Tracker mock-up pages (work item T1 of docs/tracker-move-spec.md) into docs/tracker-move/mockups/: node docs/tracker-move/tools/make-mock.mjs
// Each pages-*.mjs exports PAGES; later jobs add one import line and one entry in MODULES. Deterministic: two runs write the same bytes.
import { writePage } from './parts.mjs';
import * as partsPage from './pages-parts.mjs';
import * as overview from './pages-overview.mjs';
import * as section from './pages-section.mjs';
import * as eight from './pages-eight.mjs';
import * as levelsSearch from './pages-levels-search.mjs';

const MODULES = [partsPage, overview, section, eight, levelsSearch];
let count = 0;
for (const m of MODULES) for (const p of m.PAGES) { writePage(p); console.log('wrote ' + p.file); count++; }
console.log('make-mock: ' + count + ' pages');
```

### Part C: append to `docs/tracker-move/mockups/tracker-mock.css`

```css

/* ---- T1f: level fields ---- */
.tr-lvl { width: 48px; }
.tr-lvl input.ol-fig { box-sizing: border-box; width: 44px; height: 40px; padding: 0 2px; text-align: right; font-size: 17px; }
@media (min-width: 701px) and (max-width: 1100px) {
  .tr-lvl { width: 36px; }
  .tr-lvl input.ol-fig { width: 36px; height: 36px; font-size: 15px; }
}
@media (max-width: 700px) {
  .tr-fig > .tr-lvl:not(.tr-shown) { display: none; }
  .tr-lvl { width: 64px; }
  .tr-lvl input.ol-fig { width: 64px; text-align: left; }
}
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/make-mock.mjs` -> the ten lines of step 4.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` -> no output.
3. `node docs/tracker-move/tools/verify.mjs parts overview section section-open section-8 levels search` -> fourteen `OK`
   lines and `verify: 14 OK, 0 FAIL`.
4. `grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` -> no output.
5. `git status --porcelain` -> only: the new `pages-levels-search.mjs`, `levels.html`, `search.html`, the result file,
   and ` M` for `make-mock.mjs` and `tracker-mock.css`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 showed the base hash and `T1e: record the result`.
- [ ] Parts A and B copied exactly; part C appended at the very end.
- [ ] Steps 4 to 6 and acceptance 1 to 5 gave the expected output; the search count in Notes matches the fixture.
- [ ] Only allowed paths changed. No personal data, keys or tokens.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix. A FAIL on one page: write "Cannot meet" with the rule, page and line, keep the
other page, and set `Status: ESCALATE`.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1f-levels-and-search.result.md`, exactly in this format:
```
# Result: T1f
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
1. `git add docs/tracker-move/tools/pages-levels-search.mjs docs/tracker-move/tools/make-mock.mjs docs/tracker-move/mockups/tracker-mock.css docs/tracker-move/mockups/levels.html docs/tracker-move/mockups/search.html`
2. `git commit -m "T1f: draw the levels and search mock-ups" -m "Brief: docs/tracker-move/vibe-jobs/T1f-levels-and-search.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1f-levels-and-search.result.md && git commit -m "T1f: record the result"`
5. `git push origin claude/tracker-look-b`. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only the allowed files of section 5, the work is already committed by an earlier run: skip the work steps that change files and skip steps 1 and 2 above, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: head subject `T1f: record the result`; only the allowed paths changed; it re-runs acceptance 1 to 3; it
compares the search count with `fixture.mjs`; it opens both pages at 1440 and 360 (one level field per row on the phone).
