# B2-06: a tick column is never narrower than 36 pixels

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
From 701 pixels wide, with 1, 2 or 8 characters, every tick column (the boxes a player taps) is at least 36 pixels wide. Today the smallest allowed column is 26 pixels, and with 8 characters the columns are 34 pixels wide at 701 pixels. The name column takes what is left. A new browser test is written first and shown failing on today's build; then the one-line change is made, rebuilt, and the test passes.

## 2. Why
Part of the Tracker move into the new look (spec T3, decisions D4 and D5, rule A6, answer Q9 A). With the rail from 701 pixels the page area is 397 pixels wide there. Eight columns of 36 pixels leave 109 pixels for the name column (the spec said 120); the 36-pixel minimum for a tap is the stronger rule, so the name column gives way. Only 701 to 711 pixels with 8 characters are affected; from 712 pixels the name column keeps its usual 120 pixels or more.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `4e52f4e27e6ab2bd680a2382d6b8561b0af89d65`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor 4e52f4e27e6ab2bd680a2382d6b8561b0af89d65 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; create `tracker/tests/tracker-columns.test.js` and `docs/tracker-move/vibe-jobs/B2-06-columns.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), every `.css` and `.html` file, `tracker/src/app/live.js`, every other test file, `tracker/command-center/`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`, and any picture.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted. The new test file takes about 20 seconds.
- The column width comes from one function (`colWidth` in `tracker/src/app/ui.js`); every list, the overview and the search page read it, and the resize handler updates the open list.
- The level fields (the boxes where a level is typed) are narrower than their column; their size is a later job and is NOT changed here.
- On today's build the seven tests give: tests 1 (701 px) and 7 (resize) `not ok`, tests 2 to 6 `ok`; `# pass 5`, `# fail 2`. After the change all seven pass.
- The seven older Tracker browser test files give `# tests 64`; with the new file `# tests 71`.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (about 3 minutes, passwordless `sudo`; wait, do not interrupt), then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy or network workaround, and never write a proxy address, user name or password anywhere. If the browser still does not start, every step that needs it is **NOT RUN**: write `NOT RUN (browser cannot start in this sandbox)` for each, set `Status: DONE-NOT-RUN`, copy the exact error into Notes, and carry on with the steps that need no browser.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-columns.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-columns.test.js > cols-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/cols-run.log | cut -c1-70`. Expected exactly nine lines: `not ok 1 - columns at 701`, `ok 2` to `ok 6` (widths 720, 768, 900, 1024, 1100), `not ok 7 - columns after a resize`, `# pass 5`, `# fail 2`. Then `grep -c "columns: 34" tracker/cols-run.log`. Expected: `1` or more. If anything differs, ESCALATE with the output. Then `rm tracker/cols-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these three lines, in this order: ` M package.json`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-columns.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:` that names `tracker/dist/eveniunt-tracker.html`, `tracker/site/sw.js` and `tracker/site/index.html`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected: `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-columns.test.js > cols-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/cols-run.log | cut -c1-70`. Expected: seven `ok` lines, `# pass 7`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/cols-run.log | head -40`. Then `rm tracker/cols-run.log`.
8. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-gameorder-ui.test.js > old-run.log 2>&1; cd ..` (about 12 minutes; wait). Then `grep -E "^# (tests|pass|fail)" tracker/old-run.log`. Expected: `# tests 71`, `# pass 71`, `# fail 0`. Then `rm tracker/old-run.log`. One failure named `hosted site: cloud sync signs in once (gate 1E)` may be flaky: run only that test once more with `cd tracker && node --test --test-name-pattern="gate 1E" tests/ui.test.js; cd ..` and report both results. Never edit it. Any other failure: ESCALATE with the failing test's name and its `error:` lines.
9. These runs rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the six lines of acceptance 1, nothing else.

## 8. Do not
- Do not change `tracker/src/core/`, any `.css` or `.html` file, `live.js`, any other test, or anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-columns.test.js`
```js
'use strict';
// A tick column is never narrower than 36 px from 701 px up, with 1, 2 or 8 characters, and nothing scrolls sideways; the name
// column takes what is left (it may narrow, but never below 100 px). Real windows of the built single file.
// Run: cd tracker && node tests/tracker-columns.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, n) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', String(n));
  for (let i = 0; i < n; i++) await page.fill('[data-name="' + i + '"]', 'Character Number ' + (i + 1));
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  return { ctx, page, errors };
}
// the narrowest tick column and tick box, the head cells, the name column and any sideways scroll, on the current list
const measure = (page) => page.evaluate(() => {
  const row = document.querySelector('.er'), w = (el) => el.getBoundingClientRect().width;
  const cols = [...row.querySelectorAll(':scope > .c')].map(w);
  const ticks = [...row.querySelectorAll('.tk')].map((t) => { const r = t.getBoundingClientRect(); return [r.width, r.height]; });
  const heads = [...document.querySelectorAll('#ledger .lh > .c')].map(w);
  return { cols: Math.min(...cols), n: cols.length, tickW: Math.min(...ticks.map((t) => t[0])), tickH: Math.min(...ticks.map((t) => t[1])), head: Math.min(...heads), name: w(row.firstElementChild), wide: document.documentElement.scrollWidth - window.innerWidth };
});
const overview = (page) => page.evaluate(() => { const cs = [...document.querySelectorAll('.ov-table .fr .c')].map((c) => c.getBoundingClientRect().width); return Math.min(...cs); });
const list = async (page) => { await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); }); await page.waitForSelector('.er .tk'); };

for (const width of [701, 720, 768, 900, 1024, 1100]) {
  test('columns at ' + width + ': every tick column is at least 36 px with 1, 2 and 8 characters', async () => {
    for (const n of [1, 2, 8]) {
      const { ctx, page, errors } = await open(width, n);
      const ov = await overview(page);
      await list(page);
      const m = await measure(page);
      const at = ' (' + n + ' characters)';
      assert.equal(m.n, n, 'one column per character' + at);
      assert.ok(ov >= 36, 'overview columns: ' + ov + at);
      assert.ok(m.cols >= 36, 'tick columns: ' + m.cols + at);
      assert.ok(m.tickW >= 36 && m.tickH >= 36, 'tick boxes ' + m.tickW + 'x' + m.tickH + at);
      assert.ok(m.head >= 36, 'column heads: ' + m.head + at);
      assert.ok(m.name >= 100, 'the name column keeps room: ' + m.name + at);
      assert.ok(m.wide <= 0, 'no sideways scroll' + at);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  });
}

test('columns after a resize: a window made narrower keeps every tick column at least 36 px', async () => {
  const { ctx, page, errors } = await open(1440, 8);
  await list(page);
  await page.setViewportSize({ width: 701, height: 900 });
  await page.waitForTimeout(700);
  const m = await measure(page);
  assert.ok(m.cols >= 36 && m.tickW >= 36 && m.head >= 36, 'columns ' + m.cols + ', ticks ' + m.tickW + ', heads ' + m.head);
  assert.ok(m.wide <= 0, 'no sideways scroll');
  assert.deepEqual(errors, []);
  await ctx.close();
});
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

# a tick column is never narrower than 36 px (it was 26); the name column takes what is left
p = 'tracker/src/app/ui.js'
s = rd(p)
s = once(s, 'return Math.max(26, Math.min(96, Math.floor((w - nameCol) / n)));', 'return Math.max(36, Math.min(96, Math.floor((w - nameCol) / n))); // never under 36 px (the smallest tap); the name column takes the rest')
wr(p, s)

# the new test joins the browser suite
p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-status.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly six lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-columns.test.js`.
2. `grep -c "Math.max(36, Math.min(96" tracker/src/app/ui.js` -> `1`, and `grep -c "Math.max(26" tracker/src/app/ui.js` -> `0`.
3. `grep -c "tracker-columns.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/tracker.css tracker/src/app/tracker.html tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the six lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 5` and `# fail 2` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 7` and `# fail 0`.
- [ ] Step 8 showed `# tests 71`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B2-06-columns.result.md`, in this format:
```
# Result: B2-06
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
1. `git add package.json tracker/src/app/ui.js tracker/tests/tracker-columns.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-06: a tick column is never narrower than 36 pixels" -m "Brief: docs/tracker-move/vibe-jobs/B2-06-columns.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-06-columns.result.md && git commit -m "B2-06: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip steps 2 to 7 and commit steps 1 and 2, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-06: record the result`; only the allowed files changed; the test file and the patched source are byte-identical to section 9; the new tests fail 2 of 7 on the base build and pass 7 of 7 after; the other Tracker browser tests pass; `tracker/src/core/save.js` is untouched.
