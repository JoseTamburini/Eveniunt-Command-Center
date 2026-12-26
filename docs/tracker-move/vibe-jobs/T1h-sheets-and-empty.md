# T1h: the empty page and the four windows (setup, settings, single-file settings, conflict)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Five pages exist and pass `verify.mjs`: `empty.html`, `setup.html`, `settings.html`, `settings-file.html` and
`conflict.html`, drawn in look B with the shared parts and the `sheet()` part of T1g.

## 2. Why
These are the Tracker's first-run screen and its windows. The owner ruled what the settings window holds on the
published site (Q7 B, Q12 A) and in the single-file copy (Q11 A); the pictures show both.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `773bfd9412e3453c7b93ea041f8d0281a508c736` (a commit the orchestrator chose).
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 773bfd9412e3453c7b93ea041f8d0281a508c736 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the command above contains no 40-character commit hash (for example a word in capital letters with underscores instead): ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing else. The wording below is already copied from `tracker/src/app/ui.js` (lines 821, 844 to 847, 958, 969 to 976,
1138 and 1214); do not re-copy it.

## 5. Allowed and forbidden paths
- Create: `docs/tracker-move/tools/pages-sheets.mjs`, the five generated pages in `docs/tracker-move/mockups/`,
  `docs/tracker-move/vibe-jobs/T1h-sheets-and-empty.result.md`.
- Change: `docs/tracker-move/tools/make-mock.mjs` (replace with part B), `docs/tracker-move/mockups/tracker-mock.css`
  (append part C at the end).
- Everything else is forbidden.

## 6. Facts
- `empty` (rule E1): no characters, so no band and no strip; the rail shows names without figures. Block `tr-empty`:
  kicker "Tracker"; display headline "No characters yet" (a `p`, not an `h2`); one sentence; three numbered steps (Add
  your characters; Choose what counts; Tick what you have); one `ol-btn-p` "Set up characters"; one `ol-btn-q` link
  "Open the Command Center’s Settings"; a decoration panel with `aria-hidden="true"` that shows no figure.
- `setup`: the empty page with the window "Welcome to the Eveniunt Tracker": two help sentences, "How many characters"
  (2 chosen), two character rows (name, Starting class, Grand Company), `ol-btn-p` "Start tracking", `ol-btn-q` "Load a
  backup or import saves instead", and the "Close" button. The real window links "Sign in to cloud sync"; here it is plain
  text so the window has one main action and no small inline link.
- `settings` (published site, Q7 B and Q12 A): window "Tracker settings" over the Mounts page; tabs as an `ol-seg`
  (Characters pressed, Counting, Desktop-app import, Online refresh, About); two character rows (Name, Lodestone number
  empty, Starting class, Grand Company); the line "Appearance, cloud sync and backups are in the Command Center's
  Settings." with an `ol-btn-q` link; `ol-btn-p` "Done".
- `settings-file` (single-file build, Q11 A): the same window with the tabs Characters, Counting, Import and backup
  (pressed), Online refresh, Appearance, About; the shared-save sentence (the move record when no move happened), the
  desktop-app import, Backup file (save and load), Transfer code (make, paste, copy, load), Start over ("Erase everything
  on this device"); no link to a main Settings; `ol-btn-p` "Done".
- `conflict`: window "Your devices disagree" over the Mounts page: the help sentence, "Other device is right for all"
  and "This device is right for all", three example differences (the first three Mounts entries; each a choice between
  "Other device" and "This device", "This device" pressed), `ol-btn-p` "Apply", and "Close". The example values
  ("Other device: done · This device: missing") are examples.
- Every window closes by its "Close" button, a tap on the scrim, and Escape (the pages are static; say so in Notes).
- Body `data-huge="none"` and `data-chars="0"` for `empty` and `setup`; `data-huge="pct"`, `data-chars="2"` for the others.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Create `docs/tracker-move/tools/pages-sheets.mjs` with exactly part A.
2. Replace the whole content of `docs/tracker-move/tools/make-mock.mjs` with exactly part B.
3. Append part C to the end of `docs/tracker-move/mockups/tracker-mock.css`.
4. Run: `node docs/tracker-move/tools/make-mock.mjs`. Expected: the eleven `wrote` lines of T1g, then `wrote empty.html`,
   `wrote setup.html`, `wrote settings.html`, `wrote settings-file.html`, `wrote conflict.html`, `make-mock: 16 pages`.
5. Run: `node docs/tracker-move/tools/verify.mjs empty setup settings settings-file conflict`. Expected: ten `OK` lines
   (`OK empty 1440`, `OK empty 360`, then the same for setup, settings, settings-file, conflict, in that order) and
   `verify: 10 OK, 0 FAIL`.
6. Run: `grep -c '<h2' docs/tracker-move/mockups/empty.html`. Expected: `0`.
7. Run the acceptance (section 10), write the result file, commit and push.

## 8. Do not
- Do not change any file of earlier jobs except `make-mock.mjs` and the end of `tracker-mock.css`.
- Do not reword the copied sentences; do not add a figure to the decoration or to the empty page.
- Do not give a window more than one `ol-btn-p`.
- CSS: only part C; no colour values other than the tokens and `transparent`; no `border-radius` above 0; no `box-shadow`.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton (copy exactly)

### Part A: `docs/tracker-move/tools/pages-sheets.mjs`

```js
// The empty state (E1) and the Tracker's windows in look B: setup, settings (published site), settings (single file), conflict.
// Wording copied from tracker/src/app/ui.js lines 821, 844 to 847, 958, 969 to 976, 1138 and 1214.
import { entries } from './fixture.mjs';
import { esc, namesFor } from './parts.mjs';
import { MOUNTS, sectionBody } from './pages-section.mjs';
import { sheet } from './pages-options-index.mjs';

const names = namesFor(2);
const fld = (id, label, control) => '<div class="ol-fld"><label class="ol-lbl" for="' + id + '">' + esc(label) + '</label>' + control + '</div>';
const inp = (id, value, ph) => '<input id="' + id + '" type="text" value="' + esc(value) + '" placeholder="' + esc(ph) + '" autocomplete="off">';
const sel = (id, opts, on) => '<span class="ol-sel"><select id="' + id + '">' + opts.map((o) => '<option' + (o === on ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></span>';
const tabs = (list, on) => '<div class="ol-seg tr-tabs" role="group" aria-label="Tracker settings">' + list.map((t) => '<button type="button" aria-pressed="' + (t === on) + '">' + esc(t) + '</button>').join('') + '</div>';
const h3 = (t) => '<h3 class="tr-ix-h">' + esc(t) + '</h3>';
const p = (t) => '<p class="tr-facts">' + t + '</p>';

// ---- empty (E1)
const deco = Array.from({ length: 6 }, (_, k) => '<path d="M0 ' + (50 + k * 40) + ' H400" stroke="var(--rule)" stroke-width="2" stroke-dasharray="14 12" fill="none"/>').join('') +
  Array.from({ length: 8 }, (_, k) => '<rect x="' + (30 + k * 46) + '" y="30" width="26" height="26" fill="none" stroke="var(--seal)" stroke-width="3"/>').join('');
const EMPTY = '<section class="tr-empty"><div class="tr-empty-copy"><span class="ol-kick">Tracker</span><p class="tr-empty-h">No characters yet</p>' +
  '<p class="tr-empty-s">Add your characters to start tracking: here, or in the Command Center’s Settings, where you can also add each character’s free company.</p>' +
  '<ol class="tr-steps"><li>Add your characters</li><li>Choose what counts</li><li>Tick what you have</li></ol>' +
  '<div class="tr-empty-acts"><button type="button" class="ol-btn-p" id="start-setup">Set up characters</button><a class="ol-btn-q" href="../#settings">Open the Command Center’s Settings</a></div></div>' +
  '<div class="tr-deco" aria-hidden="true"><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">' + deco + '</svg></div></section>';

// ---- setup
const SETUP = p('<b>Already use it on another device?</b> Sign in to cloud sync in the Command Center’s Settings and your characters arrive by themselves. Otherwise, add them here.') +
  p('Track up to eight characters side by side. The starting class decides which city’s opening quests apply, the Grand Company which company quests. You can change all of this later in Settings.') +
  fld('nchars', 'How many characters', sel('nchars', ['1', '2', '3', '4', '5', '6', '7', '8'], '2')) +
  names.map((nm, i) => '<div class="tr-charrow">' + fld('su-n' + i, 'Character ' + (i + 1) + ' name', inp('su-n' + i, nm, 'Character ' + (i + 1))) + fld('su-c' + i, 'Starting class', sel('su-c' + i, ['Starting class…'], '')) + fld('su-g' + i, 'Grand Company', sel('su-g' + i, ['Not yet'], '')) + '</div>').join('') +
  '<div class="tr-acts"><button type="button" class="ol-btn-p" id="go">Start tracking</button><button type="button" class="ol-btn-q" id="load-backup">Load a backup or import saves instead</button></div>';

// ---- settings, published site (Q7 B, Q12 A)
const charRows = names.map((nm, i) => '<div class="tr-charrow">' + fld('st-n' + i, 'Name', inp('st-n' + i, nm, 'Character ' + (i + 1))) + fld('st-l' + i, 'Lodestone number', inp('st-l' + i, '', 'Lodestone number')) +
  fld('st-c' + i, 'Starting class', sel('st-c' + i, ['Starting class…'], '')) + fld('st-g' + i, 'Grand Company', sel('st-g' + i, ['Not yet'], '')) + '</div>').join('');
const SETTINGS = tabs(['Characters', 'Counting', 'Desktop-app import', 'Online refresh', 'About'], 'Characters') + charRows +
  '<p class="tr-facts tr-moved">Appearance, cloud sync and backups are in the Command Center\'s Settings. <a class="ol-btn-q" href="../#settings">Open the Command Center\'s Settings</a></p>' +
  '<div class="tr-acts"><button type="button" class="ol-btn-p">Done</button></div>';

// ---- settings, single-file build (Q11 A): Import and backup as today
const SETTINGS_FILE = tabs(['Characters', 'Counting', 'Import and backup', 'Online refresh', 'Appearance', 'About'], 'Import and backup') +
  p('Your data is kept in the Command Center’s shared save on this device, which the Atelier and the coming modules also use.') +
  h3('Import from the FFXIV Completionist desktop app') + p('Choose one or more character files saved by the desktop app (JSON). You then pick which column each file goes into. Ticks and its “X” marks (does not apply to that character) are imported; anything that cannot be placed exactly is listed so you can do it by hand.') +
  '<div class="tr-acts"><button type="button" class="ol-btn-2">Choose files</button></div>' +
  h3('Backup file') + p('Everything in one file: characters, ticks, “does not apply” marks and your ✕ choices, plus the Atelier’s crafter stats and saved macros.') +
  '<div class="tr-acts"><button type="button" class="ol-btn-2" id="save-backup">Save a backup file</button><button type="button" class="ol-btn-2">Load a backup file</button></div>' +
  h3('Transfer code') + p('A pasteable code with everything in it, to move to another device without files.') +
  '<div class="tr-acts"><button type="button" class="ol-btn-2" id="make-code">Make a transfer code</button></div>' +
  '<div class="ol-fld"><label class="ol-lbl" for="code">Transfer code</label><textarea id="code" class="tr-code" rows="3" placeholder="Paste a transfer code here to load it"></textarea></div>' +
  '<div class="tr-acts"><button type="button" class="ol-btn-q" id="copy-code">Copy</button><button type="button" class="ol-btn-q" id="read-code">Load this code</button></div>' +
  h3('Start over') + '<div class="tr-acts"><button type="button" class="ol-btn-2">Erase everything on this device</button></div>' +
  '<div class="tr-acts"><button type="button" class="ol-btn-p">Done</button></div>';

// ---- conflict (ui.js 1138 and 1214)
const CONFLICT = p('These entries were changed differently on another device. Choose which one is right.') +
  '<div class="tr-acts"><button type="button" class="ol-btn-2">Other device is right for all</button><button type="button" class="ol-btn-2">This device is right for all</button></div>' +
  '<ul class="tr-conf">' + entries(MOUNTS).slice(0, 3).map((x, k) => '<li><span class="tr-conf-w">' + esc(names[k % 2] + ': ' + x.e.n) + '<small>Other device: done · This device: missing</small></span>' +
    '<span class="ol-seg" role="group" aria-label="' + esc('Which is right for ' + x.e.n) + '"><button type="button" aria-pressed="false">Other device</button><button type="button" aria-pressed="true">This device</button></span></li>').join('') + '</ul>' +
  '<div class="tr-acts"><button type="button" class="ol-btn-p" id="apply">Apply</button></div>';

const mounts = sectionBody({ names, pressed: 0 });
const base = { chars: 2, pressed: 0, huge: 'pct', current: 'Collections', nav: '', body: mounts };
export const PAGES = [
  { file: 'empty.html', name: 'empty', title: 'No characters yet', chars: 0, pressed: 0, huge: 'none', current: '', nav: '', body: EMPTY },
  { file: 'setup.html', name: 'setup', title: 'Welcome', chars: 0, pressed: 0, huge: 'none', current: '', nav: '', body: EMPTY, sheet: sheet('tr-su-t', 'Welcome to the Eveniunt Tracker', SETUP) },
  { ...base, file: 'settings.html', name: 'settings', title: 'Tracker settings', sheet: sheet('tr-st-t', 'Tracker settings', SETTINGS) },
  { ...base, file: 'settings-file.html', name: 'settings-file', title: 'Tracker settings, single file', sheet: sheet('tr-sf-t', 'Tracker settings', SETTINGS_FILE) },
  { ...base, file: 'conflict.html', name: 'conflict', title: 'Your devices disagree', sheet: sheet('tr-cf-t', 'Your devices disagree', CONFLICT) },
];
```

### Part B: `docs/tracker-move/tools/make-mock.mjs` (whole file)

```js
// Writes the Tracker mock-up pages (work item T1 of docs/tracker-move-spec.md) into docs/tracker-move/mockups/: node docs/tracker-move/tools/make-mock.mjs
// Each pages-*.mjs exports PAGES. Deterministic: two runs write the same bytes.
import { writePage } from './parts.mjs';
import * as partsPage from './pages-parts.mjs';
import * as overview from './pages-overview.mjs';
import * as section from './pages-section.mjs';
import * as eight from './pages-eight.mjs';
import * as levelsSearch from './pages-levels-search.mjs';
import * as optionsIndex from './pages-options-index.mjs';
import * as sheets from './pages-sheets.mjs';

const MODULES = [partsPage, overview, section, eight, levelsSearch, optionsIndex, sheets];
let count = 0;
for (const m of MODULES) for (const p of m.PAGES) { writePage(p); console.log('wrote ' + p.file); count++; }
console.log('make-mock: ' + count + ' pages');
```

### Part C: append to `docs/tracker-move/mockups/tracker-mock.css`

```css

/* ---- T1h: empty state and window contents ---- */
.tr-empty { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; padding: 24px 0; border-top: 2px solid var(--ink); border-bottom: 2px solid var(--ink); }
.tr-empty-copy { display: grid; gap: 12px; align-content: start; }
.tr-empty-h { margin: 0; font: 900 56px/.9 var(--f-disp); text-transform: uppercase; }
.tr-empty-s { margin: 0; max-width: 46ch; }
.tr-steps { margin: 0; padding-left: 22px; display: grid; gap: 4px; font: 600 15px/1.4 var(--f-body); }
.tr-empty-acts, .tr-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; }
.tr-deco { min-height: 220px; border: 2px solid var(--ink); }
.tr-deco svg { display: block; width: 100%; height: 100%; }
.tr-charrow { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px 12px; padding-top: 8px; border-top: 1px dashed var(--rule); }
.tr-tabs { flex-wrap: wrap; }
.tr-moved { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
.tr-code { box-sizing: border-box; width: 100%; min-height: 80px; padding: 6px; border: 2px solid var(--ink); background: transparent; color: var(--ink); font: 400 13px/1.4 var(--f-data); }
.tr-conf { list-style: none; margin: 0; padding: 0; display: grid; }
.tr-conf li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 0; border-top: 1px dashed var(--rule); }
.tr-conf-w small { display: block; font-size: 13px; color: var(--ink-2); }
@media (max-width: 700px) {
  .tr-empty { grid-template-columns: minmax(0, 1fr); }
  .tr-empty-h { font-size: 40px; }
  .tr-empty .ol-btn-p { min-height: 48px; }
  .tr-empty .ol-btn-q { min-height: 40px; }
  .tr-deco { min-height: 120px; }
  .tr-acts .ol-btn-2 { white-space: normal; text-align: left; }
}
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/make-mock.mjs` -> the seventeen lines of step 4.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` -> no output.
3. `node docs/tracker-move/tools/verify.mjs parts overview section section-open section-8 levels search options phone-index empty setup settings settings-file conflict` ->
   twenty-eight `OK` lines and `verify: 28 OK, 0 FAIL`.
4. One main action per window (counted only inside the window, which starts at `class="tr-sheet"`):
   `for f in setup settings settings-file conflict; do sed -n 's/.*class="tr-sheet"//p' docs/tracker-move/mockups/$f.html | grep -o 'class="ol-btn-p"' | wc -l; done`
   -> four lines, each `1`.
5. `grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` -> no output.
6. `git status --porcelain` -> only: the new `pages-sheets.mjs`, the five new pages, the result file, and ` M` for
   `make-mock.mjs` and `tracker-mock.css`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 showed the base hash and `T1g: record the result`.
- [ ] Parts A and B copied exactly; part C appended at the very end.
- [ ] Steps 4 to 6 and acceptance 1 to 6 gave the expected output.
- [ ] Notes say: the pages are static; closing by scrim tap and Escape is not drawn.
- [ ] Only allowed paths changed. No personal data, keys or tokens.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix. A FAIL on one page: write "Cannot meet" with the rule, page and line, keep the
other pages, and set `Status: ESCALATE`.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1h-sheets-and-empty.result.md`, exactly in this format:
```
# Result: T1h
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
1. `git add docs/tracker-move/tools/pages-sheets.mjs docs/tracker-move/tools/make-mock.mjs docs/tracker-move/mockups/tracker-mock.css docs/tracker-move/mockups/empty.html docs/tracker-move/mockups/setup.html docs/tracker-move/mockups/settings.html docs/tracker-move/mockups/settings-file.html docs/tracker-move/mockups/conflict.html`
2. `git commit -m "T1h: draw the empty page and the window mock-ups" -m "Brief: docs/tracker-move/vibe-jobs/T1h-sheets-and-empty.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1h-sheets-and-empty.result.md && git commit -m "T1h: record the result"`
5. `git push origin claude/tracker-look-b`. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only the allowed files of section 5, the work is already committed by an earlier run: skip the work steps that change files and skip steps 1 and 2 above, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: head subject `T1h: record the result`; only the allowed paths changed; it re-runs acceptance 1 to 4; it
opens each window at 1440 and 360 (one main action, full width and 48 px on the phone; tabs wrap with no sideways
scroll; `settings` has the link line and no backup controls; `settings-file` has them and no link line).
