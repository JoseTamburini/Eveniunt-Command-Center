# T1d: the section pages (Mounts, closed and with a row opened)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Two pages exist and pass `verify.mjs`: `section.html` (the Mounts list in look B, two characters) and
`section-open.html` (the same with its first row opened), built by a reusable `sectionBody()` that later jobs import.

## 2. Why
A section is the screen players use most. Jobs T1e (eight characters) and T1g (List options, Index, Settings, the
conflict sheet) reuse `sectionBody()`, so it must exist first.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `949a106f3a947771dd3b177014943f5a720905f9` (a commit the orchestrator chose).
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 949a106f3a947771dd3b177014943f5a720905f9 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the command above contains no 40-character commit hash (for example a word in capital letters with underscores instead): ESCALATE (step 0). Do not continue.

## 4. Read first
- `docs/tracker-move/tools/parts.mjs` (whole file): the functions you will call. Do not change it.

## 5. Allowed and forbidden paths
- Create: `docs/tracker-move/tools/pages-section.mjs`, the generated `docs/tracker-move/mockups/section.html` and
  `section-open.html`, `docs/tracker-move/vibe-jobs/T1d-section.result.md`.
- Change: `docs/tracker-move/tools/make-mock.mjs` (replace with part B), `docs/tracker-move/mockups/tracker-mock.css`
  (append part C at the end; change nothing above it).
- Everything else is forbidden.

## 6. Facts
- Section: Mounts (`mounts`). Band: strip (Tamsin Reed pressed, Joss Marlowe), kicker "Character · Collections", name
  "Mounts", huge = Tamsin's percent for Mounts, label "Tamsin Reed, complete", blocks Done, Missing, Not counted for
  Tamsin, state line "Showing all entries.".
- Toolbar under the band: find field (`ol-fld`, 40 px, placeholder "Find in Mounts", label hidden with `tr-sr`),
  `ol-seg` All / Missing / Done (All pressed), `ol-btn-2` "List options" with an icon (up to 700 px only the icon shows;
  the button keeps `aria-label="List options"`).
- One chapter per Mounts group, numbered I, II, III in data order. Chapter I is open: its head shows the shown
  character's full name (visible up to 700 px only) and each character's `d/n` count button; then the column heads; then
  one ledger with every entry of the group. Every other chapter is closed and shows each character's `d/n` count
  (only the pressed character's up to 700 px). A `d/n` button is at least 40 x 40 px.
- Entry row: name, facts ("Patch <p>"), one tick per character. Row role: done (`ol-r-slab`) when every character has
  it, missing (`ol-r-out`) otherwise, not counted (`ol-r-locked`, facts end "Not counted: you marked it unobtainable")
  for every group's third entry. No expansion layer is drawn (write that in Notes).
- `section-open`: the first row of chapter I is opened (`tr-opened`, with `tr-more`): heading "How to obtain" with the
  entry's `src` lines, "Patch <p>", one `ol-btn-q` "Status", heading "Characters" and `tr-states`: one line per character
  with the name, the state in words ("Done" or "Missing", from the fixture) and an `ol-btn-q` "Does not apply" whose
  `aria-label` is "Does not apply to <name>". No fixture entry is marked "does not apply", so that word never shows as a state.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Create `docs/tracker-move/tools/pages-section.mjs` with exactly part A.
2. Replace the whole content of `docs/tracker-move/tools/make-mock.mjs` with exactly part B.
3. Append part C to the end of `docs/tracker-move/mockups/tracker-mock.css`.
4. Run: `node docs/tracker-move/tools/make-mock.mjs`. Expected, exactly:
   ```
   wrote parts.html
   wrote overview.html
   wrote section.html
   wrote section-open.html
   make-mock: 4 pages
   ```
5. Run: `node docs/tracker-move/tools/verify.mjs section section-open`. Expected, exactly:
   ```
   OK section 1440
   OK section 360
   OK section-open 1440
   OK section-open 360
   verify: 4 OK, 0 FAIL
   ```
6. Run: `grep -o 'class="tr-row ol-r-locked' docs/tracker-move/mockups/section.html | wc -l`. Expected: `1` or more
   (the third row of chapter I is not counted). Write the number in Notes.
7. Run the acceptance (section 10), write the result file, commit and push.

## 8. Do not
- Do not change `parts.mjs`, `fixture.mjs`, `verify.mjs`, `pages-overview.mjs`, or the CSS above your block.
- Do not type a name or a figure; they come from the data and the fixture.
- Do not draw an expansion layer, Live, or any page other than the two.
- CSS: only the rules of part C; no colour values; no `border-radius` above 0; no `box-shadow`.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton (copy exactly)

### Part A: `docs/tracker-move/tools/pages-section.mjs`

```js
// The section mock-ups: Mounts with two characters (section) and with its first row opened (section-open).
// sectionBody() is reused by the eight-character pages, List options, the Index sheet, Settings and the conflict sheet.
import { SEC, entries, groupEntries, counts, done, roman } from './fixture.mjs';
import { band, blocks, chapter, colheads, entryRow, esc, fig, groupSum, icon, ledger, namesFor, pctsFor, shownName } from './parts.mjs';

export const MOUNTS = SEC.get('mounts');
export function toolbar(sec, panel) {
  return '<div class="tr-tools"><div class="ol-fld tr-find"><label class="tr-sr" for="tr-find">Find in ' + esc(sec.t) + '</label><input id="tr-find" type="search" placeholder="Find in ' + esc(sec.t) + '" autocomplete="off"></div>' +
    '<div class="ol-seg" role="group" aria-label="Show"><button type="button" aria-pressed="true">All</button><button type="button" aria-pressed="false">Missing</button><button type="button" aria-pressed="false">Done</button></div>' +
    '<button type="button" class="ol-btn-2 tr-optbtn" aria-expanded="' + (panel ? 'true' : 'false') + '" aria-label="List options">' + icon('options') + '<span class="tr-optword">List options</span></button>' + (panel || '') + '</div>';
}
export function opened(x, names) {
  const how = (x.e.src || []).map((s) => '<li>' + esc(s) + '</li>').join('');
  const states = names.map((nm, i) => '<li><span class="tr-st-n">' + esc(nm) + '</span><span class="tr-st-w">' + (done(i, x) ? 'Done' : 'Missing') + '</span><button type="button" class="ol-btn-q" aria-label="' + esc('Does not apply to ' + nm) + '">Does not apply</button></li>').join('');
  return (how ? '<h3 class="tr-more-h">How to obtain</h3><ul class="tr-src">' + how + '</ul>' : '') + (x.e.p ? '<p class="tr-facts">Patch ' + fig(x.e.p) + '</p>' : '') +
    '<p><button type="button" class="ol-btn-q">Status</button></p><h3 class="tr-more-h">Characters</h3><ul class="tr-states">' + states + '</ul>';
}
// o: { names, pressed, openFirst, state, panel }
export function sectionBody(o) {
  const sec = MOUNTS, all = entries(sec), pcts = pctsFor(o.names, all), c = counts(o.pressed, all);
  const chaps = sec.g.map((g, gi) => {
    const list = groupEntries(sec, gi), sum = (gi === 0 ? shownName(o.names, o.pressed) : '') + groupSum(o.names, list, o.pressed);
    if (gi > 0) return chapter({ num: roman(gi + 1), title: g.t, sum, closed: true });
    const rows = list.map((x, k) => entryRow(x, o.names, o.pressed, o.openFirst && k === 0 ? opened(x, o.names) : ''));
    return chapter({ num: roman(1), title: g.t, sum, body: colheads(o.names, pcts, o.pressed) + ledger(rows) });
  }).join('');
  return band({ kick: 'Character · Collections', name: sec.t, huge: pcts[o.pressed] + '%', hugeLabel: o.names[o.pressed] + ', complete', names: o.names, pcts, pressed: o.pressed, blocksHtml: blocks(c), state: o.state || 'Showing all entries.' }) +
    toolbar(sec, o.panel || '') + chaps;
}
const names = namesFor(2);
export const PAGES = [
  { file: 'section.html', name: 'section', title: 'Mounts', chars: 2, pressed: 0, huge: 'pct', current: 'Collections', nav: '', body: sectionBody({ names, pressed: 0 }) },
  { file: 'section-open.html', name: 'section-open', title: 'Mounts, a row opened', chars: 2, pressed: 0, huge: 'pct', current: 'Collections', nav: '', body: sectionBody({ names, pressed: 0, openFirst: true }) },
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

const MODULES = [partsPage, overview, section];
let count = 0;
for (const m of MODULES) for (const p of m.PAGES) { writePage(p); console.log('wrote ' + p.file); count++; }
console.log('make-mock: ' + count + ' pages');
```

### Part C: append to `docs/tracker-move/mockups/tracker-mock.css`

```css

/* ---- T1d: section toolbar and opened row ---- */
.tr-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.tr-tools { position: relative; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.tr-find { flex: 1 1 240px; max-width: 360px; }
.tr-optbtn { min-height: 40px; }
.tr-more-h { margin: 8px 0 4px; font: 700 11px/1.3 var(--f-body); letter-spacing: .12em; text-transform: uppercase; color: var(--ink-2); }
.tr-src { margin: 0; padding-left: 18px; font: 400 14px/1.4 var(--f-body); }
.tr-states { list-style: none; margin: 0; padding: 0; display: grid; }
.tr-states li { display: flex; align-items: center; gap: 12px; min-height: 40px; border-top: 1px dashed var(--rule); }
.tr-st-n { flex: 1 1 auto; min-width: 0; font: 600 15px/1.3 var(--f-body); }
.tr-st-w { font: 400 14px/1.3 var(--f-body); color: var(--ink-2); }
@media (max-width: 700px) {
  .tr-tools { flex-wrap: nowrap; gap: 8px; padding: 4px 0; }
  .tr-find { flex: 1 1 0; min-width: 0; }
  .tr-tools .ol-seg button { padding: 0 8px; }
  .tr-optbtn { min-width: 40px; padding: 0 8px; }
  .tr-optword { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .tr-more .ol-btn-q { min-height: 40px; }
}
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/make-mock.mjs` -> the five lines of step 4.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` -> no output.
3. `node docs/tracker-move/tools/verify.mjs parts overview section section-open` -> eight `OK` lines (each page at 1440
   and 360, in that order) and `verify: 8 OK, 0 FAIL`.
4. `node docs/tracker-move/tools/verify.mjs section --widths=1024` -> `OK section 1024`, `verify: 1 OK, 0 FAIL`.
5. `grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` -> no output.
6. `git status --porcelain` -> only: the new `pages-section.mjs`, `section.html`, `section-open.html`, the result file,
   and ` M` for `make-mock.mjs` and `tracker-mock.css`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 showed the base hash and `T1c: record the result`.
- [ ] Parts A and B copied exactly; part C appended at the very end.
- [ ] Steps 4 to 6 and acceptance 1 to 6 gave the expected output; numbers written in Notes.
- [ ] Notes say: no expansion layer is drawn.
- [ ] Only allowed paths changed. No personal data, keys or tokens.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix. If one page fails a rule (a FAIL line from `verify.mjs`) and the other passes,
write "Cannot meet" with the rule, the page and the line, keep the passing page, and set `Status: ESCALATE`.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1d-section.result.md`, exactly in this format:
```
# Result: T1d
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
1. `git add docs/tracker-move/tools/pages-section.mjs docs/tracker-move/tools/make-mock.mjs docs/tracker-move/mockups/tracker-mock.css docs/tracker-move/mockups/section.html docs/tracker-move/mockups/section-open.html`
2. `git commit -m "T1d: draw the section mock-ups" -m "Brief: docs/tracker-move/vibe-jobs/T1d-section.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1d-section.result.md && git commit -m "T1d: record the result"`
5. `git push origin claude/tracker-look-b`. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only the allowed files of section 5, the work is already committed by an earlier run: skip the work steps that change files and skip steps 1 and 2 above, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: head subject `T1d: record the result`; only the allowed paths changed; parts copied; it re-runs
acceptance 1 to 4; it opens both pages at 1440 and 360 and checks the third row is hatched "not counted", chapter II
onward are closed with `d/n` counts, and the opened row lists both characters with a "Does not apply" button each.
