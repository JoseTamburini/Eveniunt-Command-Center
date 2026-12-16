# B1f: browser test TR-G3 for "Keep the game's order" (seen failing on today's build)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Add one new browser test file. With real clicks it turns on Settings, Counting, "Keep the game's order" in the built Tracker and checks that the switch is still on (a) after a reload at 1440 and at 360 pixels wide and (b) after another window saves a tick. Run it on today's build and show that all 3 tests FAIL; then show that all 3 PASS on a scratch copy of the built file with a two-line fix applied. The repository's real files are not changed, and the new file is NOT added to `package.json` yet (it fails until the fix lands in a later job).

## 2. Why
Today the Tracker throws the switch away when saved data is checked, so "Keep the game's order" turns itself off at the next start. This is the one visible fault the first pull request fixes. The test must fail first on today's build (proof it detects the fault) and pass on the fixed build.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-1`. Base commit: `1cc0335c48cf4ae97f517c73e2ee2cce8ae45a78`.
- Run: `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor 1cc0335c48cf4ae97f517c73e2ee2cce8ae45a78 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may create only: `tracker/tests/tracker-gameorder-ui.test.js`, `docs/tracker-move/vibe-jobs/B1f-tr-g3.result.md`. The scratch folder `/tmp/g2` (outside the repository) is yours to create and delete.
- You may change nothing else. In particular NOT `package.json`, NOT `tracker/src/`, NOT `tracker/dist/`, NOT `tracker/site/`, NOT any other built copy, NOT other tests, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The switch is in Settings (button `[data-act=settings]`), tab `count` ("Counting"), a `label.switch` holding `input[data-count="gameOrder"]`. Clicking it sets `ST.settings.gameOrder` and saves.
- Today `model.js` line 101 (inside the built `tracker/dist/eveniunt-tracker.html`) keeps only five setting names, so `gameOrder` is dropped when the page loads its save. `window.__tracker.ST.settings.gameOrder` reads `undefined` after a reload.
- The fix (a later job, NOT here) adds `gameOrder: s.gameOrder === true` to that line and `'gameOrder'` to the list `SETTINGS` in `merge.js`. Both texts also appear once each inside the built file, so the same two edits can be applied to a scratch copy of the built file.
- The test opens `../dist/eveniunt-tracker.html` relative to its own folder, so a scratch tree `/tmp/g2/tests` + `/tmp/g2/dist` runs it against a changed built file. `playwright` is found through the environment variable `NODE_PATH` set to the repository's `node_modules`.
- Run all commands from the repository root unless a step says otherwise.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output.
2. Create the file `tracker/tests/tracker-gameorder-ui.test.js` with exactly the code of section 9A.
3. Run `cd tracker && timeout 110 node tests/tracker-gameorder-ui.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-100; cd ..`. Expected exactly: `not ok 1`, `not ok 2`, `not ok 3`, `# pass 0`, `# fail 3` (each test line ends with its name; copy all five lines into the result file). If a test passes or the counts differ, stop and ESCALATE: do not edit the test.
4. Make the scratch tree: `rm -rf /tmp/g2 && mkdir -p /tmp/g2/tests /tmp/g2/dist && cp tracker/dist/eveniunt-tracker.html /tmp/g2/dist/ && cp tracker/tests/tracker-gameorder-ui.test.js /tmp/g2/tests/`. Expected: no output.
5. Apply the two-line fix to the scratch copy only: run `sed -i "s/gold: s.gold !== false };/gold: s.gold !== false, gameOrder: s.gameOrder === true };/" /tmp/g2/dist/eveniunt-tracker.html` and `sed -i "s/const SETTINGS = \['countLimited', 'countGone', 'countUnknown', 'links', 'gold'\];/const SETTINGS = ['countLimited', 'countGone', 'countUnknown', 'links', 'gold', 'gameOrder'];/" /tmp/g2/dist/eveniunt-tracker.html`. Then run `grep -c "gameOrder: s.gameOrder === true" /tmp/g2/dist/eveniunt-tracker.html` and `grep -c "'gold', 'gameOrder'" /tmp/g2/dist/eveniunt-tracker.html`. Expected: `1` and `1`.
6. Run `cd /tmp/g2 && NODE_PATH=/home/user/Eveniunt-Command-Center/node_modules timeout 110 node tests/tracker-gameorder-ui.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-100; cd -`. If the repository is not at `/home/user/Eveniunt-Command-Center`, use the absolute path of its `node_modules` folder instead. Expected exactly: `ok 1`, `ok 2`, `ok 3`, `# pass 3`, `# fail 0` (copy all into the result file). If it differs, stop and ESCALATE with the exact output.
7. Run `git status --porcelain`. Expected exactly one line: `?? tracker/tests/tracker-gameorder-ui.test.js`. Run `git diff --stat -- tracker package.json | wc -l`. Expected: `0`.
8. Run `rm -rf /tmp/g2`.

## 8. Do not
- Do not change any real file except creating the test file. The fix is applied to the scratch copy only.
- Do not weaken a test or edit it to make step 3 or 6 match; the numbers there are the proof.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-gameorder-ui.test.js`
```js
'use strict';
// TR-G3: "Keep the game's order" stays on after a reload and after another window's save arrives (real clicks, built
// single file). Run: cd tracker && node tests/tracker-gameorder-ui.test.js
// Before the fix these fail: the switch is thrown away when the saved data is checked.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');
const NAMES = ['Alba Eveniunt', 'Brio Eveniunt'];

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function openTracker(width) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  for (let i = 0; i < 2; i++) await page.fill(`[data-name="${i}"]`, NAMES[i]);
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  return { ctx, page, errors };
}
const gameOrder = (page) => page.evaluate(() => window.__tracker.ST.settings.gameOrder);
// Settings -> Counting -> the "Keep the game's order" switch, clicked as a person does
async function switchOn(page) {
  await page.click('[data-act=settings]');
  await page.click('[data-tab="count"]');
  await page.locator('label.switch:has(input[data-count="gameOrder"])').click();
  await page.waitForTimeout(900);
}

for (const width of [1440, 360]) {
  test('TR-G3 at ' + width + ': the switch stays on after a reload', async () => {
    const { ctx, page, errors } = await openTracker(width);
    await switchOn(page);
    assert.strictEqual(await gameOrder(page), true, 'on at once');
    await page.reload();
    await page.waitForSelector('.page');
    assert.strictEqual(await gameOrder(page), true, 'still on after a reload');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('TR-G3 the switch stays on in both windows when the other window saves a tick', async () => {
  const { ctx, page, errors } = await openTracker(1440);
  await switchOn(page);
  const other = await ctx.newPage();
  other.on('dialog', (d) => d.accept());
  await other.goto(URL);
  await other.waitForSelector('.page');
  assert.strictEqual(await gameOrder(other), true, 'the second window opens with it on');
  await other.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  const key = await other.locator('.er:not(.x)').first().getAttribute('data-k');
  await other.locator('.er:not(.x)').first().locator('.tk[data-c="c1"]').click();
  await page.waitForFunction((k) => !!window.__tracker.ST.ticks.c1[k], key, { timeout: 5000 });
  assert.strictEqual(await gameOrder(page), true, 'still on in the first window after the other window saved');
  assert.strictEqual(await gameOrder(other), true, 'still on in the window that saved');
  await page.waitForTimeout(900);
  await page.reload();
  await page.waitForSelector('.page');
  assert.strictEqual(await gameOrder(page), true, 'and after a reload of the first window');
  assert.deepEqual(errors, []);
  await ctx.close();
});
```

## 10. Acceptance (run in this order)
1. `cd tracker && timeout 110 node tests/tracker-gameorder-ui.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; cd ..` -> `# tests 3`, `# pass 0`, `# fail 3` (the repository build is unfixed, so the failures are the point).
2. `git diff --name-only` -> no output (before the result file is created).
3. `git status --porcelain | grep -c '??'` -> `1`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 printed `BASE_OK`. Steps 0b and 0c ran and `BROWSER_OK` was printed (this job needs the browser).
- [ ] The test file is the code of section 9A, byte for byte.
- [ ] Step 3 printed 3 `not ok` (on today's build).
- [ ] Step 6 printed 3 `ok` (on the scratch copy with the fix).
- [ ] `tracker/` and `package.json` are unchanged apart from the new test file. No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B1f-tr-g3.result.md`, in this format:
```
# Result: B1f
Status: DONE | DONE-NOT-RUN | ESCALATE
Head commit: <full hash of the work commit>
Files changed: <one per line>
## Steps
<n>: ran `<command>` -> <last 8 lines of output, verbatim>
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
1. `git add tracker/tests/tracker-gameorder-ui.test.js`
2. `git commit -m "B1f: add game-order browser test TR-G3 (failing on today's build)" -m "Brief: docs/tracker-move/vibe-jobs/B1f-tr-g3.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B1f-tr-g3.result.md && git commit -m "B1f: record the result"`
5. `git push origin claude/tracker-build-1`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-1` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again (acceptance 3 and 4 then print nothing and `0`, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B1f: record the result`; only the test file and the result file were added; the test file is byte-identical to section 9A; 3 fail on today's build and 3 pass on the patched scratch copy; `tracker/` and `package.json` are untouched.
