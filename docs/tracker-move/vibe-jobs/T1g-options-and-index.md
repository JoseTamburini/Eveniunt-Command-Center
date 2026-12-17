# T1g: the List options page and the phone Index sheet

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Two pages exist and pass `verify.mjs`: `options.html` (Mounts with "List options" opened as a small panel) and
`phone-index.html` (Mounts under the Index sheet that the phone's bottom bar opens), plus a reusable `sheet()` part.

## 2. Why
The owner ruled that rarely used list controls go into one "List options" control (D8) and that a phone reaches the 150
lists through a bottom bar with an Index sheet (Q5 A). Job T1h reuses `sheet()` for the setup, settings and conflict windows.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `b0842072f7e4c836aa401b8bbfe69c17968b90e0` (a commit the orchestrator chose).
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor b0842072f7e4c836aa401b8bbfe69c17968b90e0 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the command above contains no 40-character commit hash (for example a word in capital letters with underscores instead): ESCALATE (step 0). Do not continue.

## 4. Read first
- `docs/tracker-move/tools/pages-section.mjs` (T1d): you call `sectionBody()`. Do not change it.

## 5. Allowed and forbidden paths
- Create: `docs/tracker-move/tools/pages-options-index.mjs`, the generated `docs/tracker-move/mockups/options.html` and
  `phone-index.html`, `docs/tracker-move/vibe-jobs/T1g-options-and-index.result.md`.
- Change: `docs/tracker-move/tools/make-mock.mjs` (replace with part B), `docs/tracker-move/mockups/tracker-mock.css`
  (append part C at the end).
- Everything else is forbidden.

## 6. Facts
- `options`: the `section` page (Mounts, two characters, Tamsin Reed pressed) with the List options panel open under its
  button: `ol-btn-q` "Open all" and "Close all"; `ol-chk` "Show not counted" (on); `ol-chk` Mark “does not apply” (on);
  and the mode's one help sentence, copied from `tracker/src/app/ui.js` line 569: "Clicking a box now marks that entry as
  not applying to that character. Click “Mark does not apply” again to go back to ticking." The band's state line reads
  "Marking 'does not apply' · Not counted shown". The button has `aria-expanded="true"`.
- `phone-index`: the `section` page with a sheet titled "Index" over it: the five menus as small headings (`h3`, not
  `h2`), each folder an `ol-ix` line 40 px high with its percent for Tamsin Reed, and a "Close" button 40 px high. The
  bottom bar's "Index" item is the current one. Pictures are taken at 360 and 1024 px (and 1440 px).
- Sheet part (`sheet(id, title, inner)`): a scrim (`tr-scrim`, fixed, covering the page) and a dialog (`tr-sheet`,
  `role="dialog"`, `aria-modal="true"`, labelled by its `h2`), with a head (title and a `ol-btn-2` "Close" with class
  `tr-close`) and a body. From 701 px a centred panel up to 640 px wide; up to 700 px a sheet from the bottom, full width,
  at most 85% of the screen high, its main button (`ol-btn-p`) full width and 48 px high, every other control 40 px high.
  The sheet's `h2` is outside `main`.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Create `docs/tracker-move/tools/pages-options-index.mjs` with exactly part A.
2. Replace the whole content of `docs/tracker-move/tools/make-mock.mjs` with exactly part B.
3. Append part C to the end of `docs/tracker-move/mockups/tracker-mock.css`.
4. Run: `node docs/tracker-move/tools/make-mock.mjs`. Expected: the nine `wrote` lines of T1f, then
   `wrote options.html`, `wrote phone-index.html`, `make-mock: 11 pages`.
5. Run: `node docs/tracker-move/tools/verify.mjs options phone-index --widths=1440,1024,360`. Expected, exactly:
   ```
   OK options 1440
   OK options 1024
   OK options 360
   OK phone-index 1440
   OK phone-index 1024
   OK phone-index 360
   verify: 6 OK, 0 FAIL
   ```
6. Run: `grep -o '<h3 class="tr-ix-h">' docs/tracker-move/mockups/phone-index.html | wc -l`. Expected: `5`.
7. Run the acceptance (section 10), write the result file, commit and push.

## 8. Do not
- Do not change any file of earlier jobs except `make-mock.mjs` and the end of `tracker-mock.css`.
- Do not make the headings of the Index sheet `h2`; only the sheet title is an `h2`.
- CSS: only part C; no colour values other than the tokens and `transparent`; no `border-radius` above 0; no `box-shadow`.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton (copy exactly)

### Part A: `docs/tracker-move/tools/pages-options-index.mjs`

```js
// The List options mock-up (decision D8) and the phone Index sheet (owner ruling Q5 A). sheet() is reused by the setup, settings and conflict pages.
import { MENUS } from './fixture.mjs';
import { esc, folderPct, namesFor } from './parts.mjs';
import { sectionBody } from './pages-section.mjs';

const names = namesFor(2), pressed = 0;
export function sheet(id, title, inner) {
  return '<div class="tr-scrim" aria-hidden="true"></div><div class="tr-sheet" role="dialog" aria-modal="true" aria-labelledby="' + id + '"><div class="tr-sheet-head"><h2 class="tr-sheet-t" id="' + id + '">' + esc(title) + '</h2>' +
    '<button type="button" class="ol-btn-2 tr-close">Close</button></div><div class="tr-sheet-body">' + inner + '</div></div>';
}
const PANEL = '<div class="tr-optpanel" role="group" aria-label="List options"><div class="tr-optrow"><button type="button" class="ol-btn-q">Open all</button><button type="button" class="ol-btn-q">Close all</button></div>' +
  '<label class="ol-chk"><input type="checkbox" checked> Show not counted</label><label class="ol-chk"><input type="checkbox" checked> Mark “does not apply”</label>' +
  '<p class="tr-facts">Clicking a box now marks that entry as not applying to that character. Click “Mark does not apply” again to go back to ticking.</p></div>';
const indexInner = MENUS.map((m) => '<h3 class="tr-ix-h">' + esc(m.t) + '</h3>' + m.folders.map((f) => '<a class="ol-ix" href="#"><span class="ol-name">' + esc(f.t) + '</span><span class="ol-lead"></span><span class="ol-val">' + folderPct(f, pressed) + '%</span></a>').join('')).join('');
export const PAGES = [
  { file: 'options.html', name: 'options', title: 'Mounts, List options', chars: 2, pressed, huge: 'pct', current: 'Collections', nav: '', body: sectionBody({ names, pressed, panel: PANEL, state: "Marking 'does not apply' · Not counted shown" }) },
  { file: 'phone-index.html', name: 'phone-index', title: 'Index', chars: 2, pressed, huge: 'pct', current: 'Collections', nav: 'index', body: sectionBody({ names, pressed }), sheet: sheet('tr-ix-t', 'Index', indexInner) },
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
import * as optionsIndex from './pages-options-index.mjs';

const MODULES = [partsPage, overview, section, eight, levelsSearch, optionsIndex];
let count = 0;
for (const m of MODULES) for (const p of m.PAGES) { writePage(p); console.log('wrote ' + p.file); count++; }
console.log('make-mock: ' + count + ' pages');
```

### Part C: append to `docs/tracker-move/mockups/tracker-mock.css`

```css

/* ---- T1g: List options panel and sheets ---- */
.tr-optpanel { position: absolute; right: 0; top: 100%; z-index: 4; box-sizing: border-box; width: 340px; max-width: calc(100vw - 24px); margin-top: 4px; padding: 12px; display: grid; gap: 4px; background: var(--paper); border: 2px solid var(--ink); }
.tr-optrow { display: flex; gap: 16px; }
.tr-scrim { position: fixed; inset: 0; z-index: 8; background: color-mix(in srgb, var(--ink) 45%, transparent); }
.tr-sheet { position: fixed; z-index: 9; left: 50%; top: 48px; transform: translateX(-50%); box-sizing: border-box; width: 640px; max-width: calc(100vw - 24px); max-height: calc(100vh - 96px); overflow: auto; padding: 16px 20px 20px; background: var(--paper); color: var(--ink); border: 2px solid var(--ink); }
.tr-sheet-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
.tr-sheet-t { margin: 0; font: 600 24px/1.2 var(--f-serif); }
.tr-close { min-height: 40px; }
.tr-sheet-body { display: grid; gap: 12px; }
.tr-ix-h { margin: 12px 0 4px; font: 700 11px/1.3 var(--f-body); letter-spacing: .12em; text-transform: uppercase; color: var(--ink-2); }
.tr-sheet .ol-ix { min-height: 40px; align-items: center; }
.tr-sheet .ol-ix .ol-name { white-space: normal; }
@media (max-width: 700px) {
  .tr-sheet { left: 0; right: 0; top: auto; bottom: 0; transform: none; width: auto; max-width: none; max-height: 85vh; border-width: 2px 0 0; padding: 12px; }
  .tr-sheet .ol-btn-p { width: 100%; min-height: 48px; }
  .tr-sheet .ol-btn-q, .tr-sheet .ol-btn-2, .tr-sheet .ol-seg button, .tr-optpanel .ol-btn-q, .tr-optpanel .ol-chk { min-height: 40px; }
}
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/make-mock.mjs` -> the twelve lines of step 4.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` -> no output.
3. `node docs/tracker-move/tools/verify.mjs parts overview section section-open section-8 levels search options phone-index` ->
   eighteen `OK` lines and `verify: 18 OK, 0 FAIL`.
4. `grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` -> no output.
5. `git status --porcelain` -> only: the new `pages-options-index.mjs`, `options.html`, `phone-index.html`, the result
   file, and ` M` for `make-mock.mjs` and `tracker-mock.css`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 showed the base hash and `T1f: record the result`.
- [ ] Parts A and B copied exactly; part C appended at the very end.
- [ ] Steps 4 to 6 and acceptance 1 to 5 gave the expected output.
- [ ] Only allowed paths changed. No personal data, keys or tokens.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix. A FAIL on one page: write "Cannot meet" with the rule, page and line, keep the
other page, and set `Status: ESCALATE`.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1g-options-and-index.result.md`, exactly in this format:
```
# Result: T1g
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
1. `git add docs/tracker-move/tools/pages-options-index.mjs docs/tracker-move/tools/make-mock.mjs docs/tracker-move/mockups/tracker-mock.css docs/tracker-move/mockups/options.html docs/tracker-move/mockups/phone-index.html`
2. `git commit -m "T1g: draw the List options and Index mock-ups" -m "Brief: docs/tracker-move/vibe-jobs/T1g-options-and-index.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1g-options-and-index.result.md && git commit -m "T1g: record the result"`
5. `git push origin claude/tracker-look-b`. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only the allowed files of section 5, the work is already committed by an earlier run: skip the work steps that change files and skip steps 1 and 2 above, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: head subject `T1g: record the result`; only the allowed paths changed; it re-runs acceptance 1 to 3; it
opens `options.html` at 1440 and 360 (panel under its button, page not widened) and `phone-index.html` at 360 and 1024
(five `h3` menus, 40 px lines, Close button).
