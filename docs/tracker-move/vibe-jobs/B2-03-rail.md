# B2-03: one breakpoint at 700/701 pixels; from 701 the side menu is the rail

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
From 701 pixels wide the side menu stays in view as a rail made of shared index lines (name, dotted leader, percent) for every folder and section; up to 700 pixels it stays the slide-in menu opened by the Index button (the old behaviour, now from 700 and not from 860). First a new browser test is written and shown failing on today's build; then the change is made, rebuilt, and the test passes.

## 2. Why
Part of the Tracker move into the new look (spec T3, decision D4: one breakpoint at 700/701). Today the menu becomes a slide-in up to 860 pixels and shows no percents. This job changes only the menu and the breakpoint; the bottom bar and the Index sheet come in the next jobs, so the slide-in menu stays for now below 701.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `46cfb5e46c1cdef5a0b24d23e3e4321f42a4f92b`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor 46cfb5e46c1cdef5a0b24d23e3e4321f42a4f92b HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `tracker/src/app/tracker.html`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; create `tracker/tests/tracker-rail.test.js` and `docs/tracker-move/vibe-jobs/B2-03-rail.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/src/app/shared.css`, `tracker/src/app/live.js`, every other test file, `tracker/command-center/`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`, and any picture.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted. The new test file takes about 20 seconds.
- Today: the menu (`#side`) is a slide-in from the left up to 860 pixels, opened by the Index button (`.menu-btn`, data-act `drawer`), closed by Escape or a tap outside. The percents in it are hidden. After this job the slide-in applies up to 700 pixels and from 701 the menu is `position: sticky` and shows folder and section percents.
- The change adds classes beside the old ones; no old class or `data-` hook is removed (tests read `.nav-menu > h3`, `.nav-folder > summary .nm`, `.nav-link .nm`, `#side [data-live-view]`, `data-act="sec"`).
- The Index button, the drawer code and the toast stay as they are in this job.
- On today's build the new test gives: tests 1, 2, 3 (widths 1440, 860, 701) `not ok`; tests 4, 5 (widths 700, 360) `ok`; `# pass 2`, `# fail 3`.
- After the change the old browser tests (ui, safety view, safety taps, safety focus, game order) give `# tests 52`, `# pass 52`, `# fail 0`.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (about 3 minutes, passwordless `sudo`; wait, do not interrupt), then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy or network workaround, and never write a proxy address, user name or password anywhere. If the browser still does not start, every step that needs it is **NOT RUN**: write `NOT RUN (browser cannot start in this sandbox)` for each, set `Status: DONE-NOT-RUN`, copy the exact error into Notes, and carry on with the steps that need no browser.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-rail.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-rail.test.js > rail-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/rail-run.log | cut -c1-60`. Expected exactly seven lines: `not ok 1 - rail at 1440`, `not ok 2 - rail at 860`, `not ok 3 - rail at 701`, `ok 4 - slide-in menu at 700`, `ok 5 - slide-in menu at 360`, `# pass 2`, `# fail 3`. If it differs, ESCALATE with the output. Then `rm tracker/rail-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these five lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/tracker.html`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-rail.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:` that names `tracker/dist/eveniunt-tracker.html`, `tracker/site/sw.js` and `tracker/site/index.html`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected: `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-rail.test.js > rail-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/rail-run.log | cut -c1-60`. Expected: five `ok` lines (1 to 5), `# pass 5`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/rail-run.log | head -40`. Then `rm tracker/rail-run.log`.
8. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-gameorder-ui.test.js > old-run.log 2>&1; cd ..` (about 10 minutes; wait). Then `grep -E "^# (tests|pass|fail)" tracker/old-run.log`. Expected: `# tests 52`, `# pass 52`, `# fail 0`. Then `rm tracker/old-run.log`. One failure named `hosted site: cloud sync signs in once (gate 1E)` may be flaky: run only that test once more with `cd tracker && node --test --test-name-pattern="gate 1E" tests/ui.test.js; cd ..` and report both results. Never edit it.
9. These runs rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the eight lines of acceptance 1, nothing else.

## 8. Do not
- Do not change `tracker/src/core/`, `one-look.css`, `shared.css`, `live.js`, any other test, or anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-rail.test.js`
```js
'use strict';
// Navigation shell: from 701 px the side menu is the rail (always in view, a line per folder and section with its percent);
// up to 700 px it is the slide-in menu that the Index button opens and Escape closes. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-rail.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.fill('[data-name="0"]', 'Alba Eveniunt');
  await page.fill('[data-name="1"]', 'Brio Eveniunt');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelectorAll('#side .nav-folder').forEach((d) => { d.open = true; }));
  return { ctx, page, errors };
}
const side = (page) => page.evaluate(() => { const r = document.querySelector('#side').getBoundingClientRect(); return { left: r.left, right: r.right, pos: getComputedStyle(document.querySelector('#side')).position, menu: getComputedStyle(document.querySelector('.menu-btn')).display, wide: document.documentElement.scrollWidth - window.innerWidth }; });

for (const width of [1440, 860, 701]) {
  test('rail at ' + width + ': the side menu stays in view as index lines with a percent each', async () => {
    const { ctx, page, errors } = await open(width);
    const s = await side(page);
    assert.equal(s.menu, 'none', 'no Index button');
    assert.equal(s.pos, 'sticky', 'the menu is part of the page, not a slide-in');
    assert.ok(s.left >= 0 && s.right <= width, 'the menu is inside the window');
    assert.ok(s.wide <= 0, 'no sideways scroll');
    assert.ok(await page.locator('#side .nav-link.ol-ix').count() > 20, 'a section line is an index line');
    const pc = page.locator('#side .nav-link .pc').first();
    assert.ok(await pc.isVisible(), 'a section line shows its percent');
    assert.match(await pc.textContent(), /^\d+%$/);
    assert.ok(await page.locator('#side .nav-folder > summary .pc').first().isVisible(), 'a folder line shows its percent');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

for (const width of [700, 360]) {
  test('slide-in menu at ' + width + ': the Index button opens it, Escape closes it', async () => {
    const { ctx, page, errors } = await open(width);
    let s = await side(page);
    assert.notEqual(s.menu, 'none', 'the Index button is there');
    assert.equal(s.pos, 'fixed');
    assert.ok(s.right <= 0, 'closed: the menu is out of view');
    await page.click('.menu-btn');
    await page.waitForTimeout(400);
    s = await side(page);
    assert.ok(s.left >= 0 && s.right > 0, 'open: the menu is in view');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    s = await side(page);
    assert.ok(s.right <= 0, 'Escape closes it');
    assert.ok(s.wide <= 0, 'no sideways scroll');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
```
### 9B. The patch (run from the repository root)
```bash
python3 - <<'PYEOF'
import io
def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8', newline='').write(s)
def once(s, a, b):
    assert s.count(a) == 1, 'not found exactly once: ' + a[:70]
    return s.replace(a, b)

# 1. the menu is marked as the rail
p = 'tracker/src/app/tracker.html'
s = rd(p)
s = once(s, '<nav class="side" id="side" aria-label="Menu">', '<nav class="side tr-rail" id="side" aria-label="Menu">')
wr(p, s)

# 2. the menu lines are shared index lines: name, dotted leader, percent
p = 'tracker/src/app/ui.js'
s = rd(p)
s = once(s, """'><summary><span class="nm">' + esc(f.t) + '</span><span class="pc"></span></summary>' +""",
            """'><summary class="ol-ix"><span class="nm ol-name">' + esc(f.t) + '</span></summary>' +""")
s = once(s, """'<button type="button" class="nav-link' + (UI.view === v ? ' on' : '') + '" data-live-view="' + v + '"><span class="nm">' + esc(LIVE_NAME[v]) + '</span></button>'""",
            """'<button type="button" class="nav-link ol-ix' + (UI.view === v ? ' on ol-on' : '') + '" data-live-view="' + v + '"><span class="nm ol-name">' + esc(LIVE_NAME[v]) + '</span></button>'""")
s = once(s, """'<button type="button" class="nav-link' + (UI.view === 'sec' && UI.sec === id ? ' on' : '') + (t.n && t.d === t.n ? ' full' : '') + '" data-act="sec" data-id="' + id + '"><span class="nm">' + esc(navTitle(id)) + '</span><span class="pc">' + pctTxt(t.d, t.n) + '</span></button>'""",
            """'<button type="button" class="nav-link ol-ix' + (UI.view === 'sec' && UI.sec === id ? ' on ol-on' : '') + (t.n && t.d === t.n ? ' full' : '') + '" data-act="sec" data-id="' + id + '"><span class="nm ol-name">' + esc(navTitle(id)) + '</span><span class="ol-lead"></span><span class="pc ol-val">' + pctTxt(t.d, t.n) + '</span></button>'""")
s = once(s, """'><summary class="' + (ft.n && ft.d === ft.n ? 'full' : '') + '"><span class="nm">' + esc(f.t) + '</span><span class="pc">' + pctTxt(ft.d, ft.n) + '</span></summary>'""",
            """'><summary class="ol-ix' + (ft.n && ft.d === ft.n ? ' full' : '') + '"><span class="nm ol-name">' + esc(f.t) + '</span><span class="ol-lead"></span><span class="pc ol-val">' + pctTxt(ft.d, ft.n) + '</span></summary>'""")
wr(p, s)

# 3. one breakpoint at 700/701 px, and the rail's look
p = 'tracker/src/app/tracker.css'
s = rd(p)
a = '.nav-folder > summary { list-style: none;'
z = '.nav-link.full .nm::after { content: " \u2713"; color: var(--seal); font-weight: 700; }\n'
assert s.count(a) == 1 and s.count(z) == 1, 'css markers'
i, j = s.index(a), s.index(z) + len(z)
assert i < j
NEW = """.nav-folder > summary { list-style: none; cursor: pointer; }
.nav-folder > summary::-webkit-details-marker { display: none; }
.nav-folder > summary::after { content: "\u203a"; margin-left: 4px; color: var(--ink-3); transition: transform .12s; }
.nav-folder[open] > summary::after { transform: rotate(90deg); }
/* the side menu is the rail: shared index lines (name, dotted leader, percent) */
.tr-rail .ol-ix { box-sizing: border-box; width: 100%; min-height: 36px; align-items: center; border: 0; border-left: 3px solid transparent; border-radius: 0; background: none; cursor: pointer; text-align: left; font: inherit; color: var(--ink); }
.tr-rail .ol-ix:hover { background: var(--paper-2); }
.tr-rail .ol-ix.ol-on { background: var(--hi); border-left-color: var(--seal); }
.tr-rail .ol-ix .ol-name { white-space: normal; font-size: 15px; }
.tr-rail .nav-link { padding-left: 22px; }
.tr-rail .nav-link .ol-name { font: 400 14px/1.3 var(--f-body); color: var(--ink-2); }
.tr-rail .nav-link.ol-on .ol-name { color: var(--ink); font-style: normal; font-weight: 700; }
.tr-rail .ol-name:only-child { flex: 1; }
.tr-rail .ol-val { font-size: 13px; }
.tr-rail .full .ol-val { color: var(--seal); }
"""
s = s[:i] + NEW + s[j:]
s = once(s, '@media (max-width: 860px) {\n  .menu-btn', '@media (max-width: 700px) {\n  .menu-btn')
wr(p, s)
# 4. the new test joins the browser suite
p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-safety-focus.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly eight lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/tracker.html`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-rail.test.js`.
2. `grep -c "max-width: 860px" tracker/src/app/tracker.css` -> `0`.
3. `grep -c "tr-rail" tracker/src/app/tracker.html` -> `1`.
4. `grep -c "tracker-rail.test.js" package.json` -> `1`.
5. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/command-center crafting .github .claude` -> no output.
6. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the eight lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 2` and `# fail 3` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 5` and `# fail 0`.
- [ ] Step 8 showed `# tests 52`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B2-03-rail.result.md`, in this format:
```
# Result: B2-03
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
1. `git add package.json tracker/src/app/ui.js tracker/src/app/tracker.css tracker/src/app/tracker.html tracker/tests/tracker-rail.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-03: one breakpoint at 700/701 pixels; from 701 the side menu is the rail" -m "Brief: docs/tracker-move/vibe-jobs/B2-03-rail.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-03-rail.result.md && git commit -m "B2-03: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip steps 2 to 7 and commit steps 1 and 2, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-03: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the new test fails 3 of 5 on the base build and passes 5 of 5 after; the old browser tests pass; the rail and the slide-in menu look right in pictures taken at 1440, 800, 701 and 360 pixels; `tracker/src/core/save.js` is untouched.
