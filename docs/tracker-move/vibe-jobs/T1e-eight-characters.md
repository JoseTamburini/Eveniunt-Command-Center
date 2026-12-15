# T1e: the eight-character section pages

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Three pages exist and pass `verify.mjs` at their widths: `section-8.html` (Mounts, eight characters, for 1440 px),
`section-8-mid.html` (the same, for 720 and 1024 px) and `section-8-phone.html` (the same with the third character
pressed, for 360 and 390 px).

## 2. Why
The owner ruled that up to eight characters stay side by side on a computer (Q9 A) and that every character's percent
is always in view in the strip, also on a phone (Q2 as amended). These pages show whether that fits.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `b1f948d78ce236fe7e387733d368b0ee5e0e5aec` (a commit the orchestrator chose).
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor b1f948d78ce236fe7e387733d368b0ee5e0e5aec HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the command above contains no 40-character commit hash (for example a word in capital letters with underscores instead): ESCALATE (step 0). Do not continue.

## 4. Read first
- `docs/tracker-move/tools/pages-section.mjs` (written in T1d): you call its `sectionBody()`. Do not change it.

## 5. Allowed and forbidden paths
- Create: `docs/tracker-move/tools/pages-eight.mjs`, the generated `section-8.html`, `section-8-mid.html`,
  `section-8-phone.html` in `docs/tracker-move/mockups/`, `docs/tracker-move/vibe-jobs/T1e-eight-characters.result.md`.
- Change: `docs/tracker-move/tools/make-mock.mjs` (replace with part B), `docs/tracker-move/mockups/tracker-mock.css`
  (append part C at the end).
- Everything else is forbidden.

## 6. Facts
- Characters, in order: Tamsin Reed, Joss Marlowe, Aubrey Vance, Corin Hale, Mira Solace, Edda Thorn, Kael
  Brightwater, Nell Ashdown (invented; already in `fixture.mjs`).
- `section-8` and `section-8-mid`: Tamsin Reed pressed; eight tick buttons per row; from 701 to 1100 px the name column
  is 120 px at least and every tick button 36 x 36 px; long names wrap to two lines. The strip holds eight names and
  percents and scrolls sideways inside itself if it is wider than the band; the page never scrolls sideways.
- `section-8-phone`: Aubrey Vance (the third character, index 2) pressed. Up to 700 px the strip is eight equal cells,
  all in view, no scrolling, each name cut with an ellipsis over its percent (13 px). One tick column: Aubrey's. The open
  chapter's head shows "Aubrey Vance" in full (the head of the one column shown).
- `section-8-mid` has the same content as `section-8`; it is a separate file only so its pictures get their own name.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Create `docs/tracker-move/tools/pages-eight.mjs` with exactly part A.
2. Replace the whole content of `docs/tracker-move/tools/make-mock.mjs` with exactly part B.
3. Append part C to the end of `docs/tracker-move/mockups/tracker-mock.css`.
4. Run: `node docs/tracker-move/tools/make-mock.mjs`. Expected, exactly:
   ```
   wrote parts.html
   wrote overview.html
   wrote section.html
   wrote section-open.html
   wrote section-8.html
   wrote section-8-mid.html
   wrote section-8-phone.html
   make-mock: 7 pages
   ```
5. Run: `node docs/tracker-move/tools/verify.mjs section-8 --widths=1440,360`. Expected: `OK section-8 1440`,
   `OK section-8 360`, `verify: 2 OK, 0 FAIL`.
6. Run: `node docs/tracker-move/tools/verify.mjs section-8-mid --widths=720,1024`. Expected: `OK section-8-mid 720`,
   `OK section-8-mid 1024`, `verify: 2 OK, 0 FAIL`.
7. Run: `node docs/tracker-move/tools/verify.mjs section-8-phone --widths=360,390`. Expected: `OK section-8-phone 360`,
   `OK section-8-phone 390`, `verify: 2 OK, 0 FAIL`.
8. Run: `grep -o 'data-solo="c2" aria-pressed="true"' docs/tracker-move/mockups/section-8-phone.html | wc -l`. Expected: `1`.
9. Run the acceptance (section 10), write the result file, commit and push.

## 8. Do not
- Do not change any file of earlier jobs except `make-mock.mjs` and the end of `tracker-mock.css`.
- Do not shorten names in the HTML: the ellipsis is CSS only; the full name stays in the text and the `aria-label`.
- Do not make the strip scroll on a phone, and do not drop a character to make it fit: if step 7 fails with "strip
  scrolls or hides a cell", write "Cannot meet: strip (Q2 as amended), section-8-phone, <the line>" and ESCALATE.
- CSS: only part C; no colour values; no `border-radius` above 0; no `box-shadow`.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton (copy exactly)

### Part A: `docs/tracker-move/tools/pages-eight.mjs`

```js
// The eight-character section mock-ups (owner rulings Q2 as amended and Q9 A): Mounts with eight characters.
import { sectionBody } from './pages-section.mjs';
import { namesFor } from './parts.mjs';

const names = namesFor(8);
const page = (file, name, title, pressed) => ({ file, name, title, chars: 8, pressed, huge: 'pct', current: 'Collections', nav: '', body: sectionBody({ names, pressed }) });
export const PAGES = [
  page('section-8.html', 'section-8', 'Mounts, eight characters', 0),
  page('section-8-mid.html', 'section-8-mid', 'Mounts, eight characters, middle widths', 0),
  page('section-8-phone.html', 'section-8-phone', 'Mounts, eight characters, phone', 2),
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

const MODULES = [partsPage, overview, section, eight];
let count = 0;
for (const m of MODULES) for (const p of m.PAGES) { writePage(p); console.log('wrote ' + p.file); count++; }
console.log('make-mock: ' + count + ' pages');
```

### Part C: append to `docs/tracker-move/mockups/tracker-mock.css`

```css

/* ---- T1e: eight characters (chapter heads with eight counts wrap inside the head) ---- */
.tr-main .ol-chap { grid-template-columns: auto minmax(0, 1fr) minmax(0, max-content); }
.tr-main .ol-chap .ol-sum { flex-wrap: wrap; justify-content: flex-end; gap: 0; }
.tr-name { overflow-wrap: anywhere; }
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/make-mock.mjs` -> the eight lines of step 4.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` -> no output.
3. Steps 5, 6 and 7 again -> the same lines.
4. `node docs/tracker-move/tools/verify.mjs parts overview section section-open` -> eight `OK` lines and
   `verify: 8 OK, 0 FAIL` (your CSS did not break earlier pages).
5. `grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` -> no output.
6. `git status --porcelain` -> only: the new `pages-eight.mjs`, the three new pages, the result file, and ` M` for
   `make-mock.mjs` and `tracker-mock.css`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 showed the base hash and `T1d: record the result`.
- [ ] Parts A and B copied exactly; part C appended at the very end.
- [ ] Steps 4 to 8 and acceptance 1 to 6 gave the expected output.
- [ ] Only allowed paths changed. No personal data, keys or tokens.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix. A FAIL on one page: write "Cannot meet" with the rule, page and line, keep the
other pages, and set `Status: ESCALATE`.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1e-eight-characters.result.md`, exactly in this format:
```
# Result: T1e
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
1. `git add docs/tracker-move/tools/pages-eight.mjs docs/tracker-move/tools/make-mock.mjs docs/tracker-move/mockups/tracker-mock.css docs/tracker-move/mockups/section-8.html docs/tracker-move/mockups/section-8-mid.html docs/tracker-move/mockups/section-8-phone.html`
2. `git commit -m "T1e: draw the eight-character mock-ups" -m "Brief: docs/tracker-move/vibe-jobs/T1e-eight-characters.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1e-eight-characters.result.md && git commit -m "T1e: record the result"`
5. `git push origin claude/tracker-look-b`. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only the allowed files of section 5, the work is already committed by an earlier run: skip the work steps that change files and skip steps 1 and 2 above, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: head subject `T1e: record the result`; only the allowed paths changed; it re-runs acceptance 1, 3 and 4;
it opens `section-8-phone.html` at 360 and checks eight cells all in view with Aubrey Vance pressed and his name in the
open chapter's head, and `section-8-mid.html` at 720 for eight tick columns with no sideways scroll.
