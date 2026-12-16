# B1d: safety test TR-D3 (real taps and keys are saved)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Add one new browser test file that opens the built Tracker (the single file) and, with real clicks and keys at 1440 and at 360 pixels wide, does: a tick, a clear, a right-click "does not apply", a press-and-hold "does not apply", a group tick and its clearing with Undo through the status line, a level typed then Tab, and one Live tick. After each, the test reads the stored save and checks it holds the change (the Live tick is kept on the device and must NOT write the save). Six tests in all.

## 2. Why
The Tracker is about to be restyled. These are the actions a player does all day; if the new look breaks one of them, or one stops being saved, this test fails before a player's data is affected. The test reads the page and the built file only; it changes no source.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-1`. Base commit: `a73d86383c1a05e12a6a8a42d5e8e7eb2da9fe98`.
- Run: `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor a73d86383c1a05e12a6a8a42d5e8e7eb2da9fe98 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may create only: `tracker/tests/tracker-safety-taps.test.js`, `docs/tracker-move/vibe-jobs/B1d-tr-d3.result.md`.
- You may change only: `package.json` (one line, step 4).
- Everything else is forbidden, in particular `tracker/src/`, `tracker/dist/`, `tracker/site/`, `tracker/command-center/`, the other test files, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The save lives in the browser database `eveniunt-command-center`, store `save`, key `main`; the Tracker's part is `modules.tracker` with `ticks`, `excl`, `vals`, `avail`, `settings`, each keyed by character id (`c1`, `c2`) and then by entry key.
- A Live tick (the "dailies" page) is kept in `localStorage` under `eveniunt-tracker-dailies`, not in the save.
- The test turns the setting "links" off in memory so one tick means exactly one tick.
- A new test file is needed (not `ui.test.js`) so the big existing file is not disturbed. Each test takes a few seconds; the whole file takes about 25 seconds.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output.
2. Create the file `tracker/tests/tracker-safety-taps.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-safety-taps.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)"; cd ..`. Expected: six lines `ok 1` to `ok 6`, then `# pass 6` and `# fail 0`.
4. In `package.json` find the `test:browser` script, whose text starts `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js && cd ../crafting/atelier`. Replace the exact text `tests/tracker-safety-view.test.js && cd ../crafting/atelier` by `tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js && cd ../crafting/atelier`. Expected: `grep -c "tracker-safety-taps.test.js" package.json` prints `1`. Change nothing else in the file.
5. Prove a test can fail. Run `cp tracker/tests/tracker-safety-taps.test.js /tmp/taps.keep && sed -i "0,/^    await box.click();\$/s//    await box.click(); await box.click();/" tracker/tests/tracker-safety-taps.test.js && grep -c "await box.click(); await box.click();" tracker/tests/tracker-safety-taps.test.js`. Expected: `1`. Then run `cd tracker && timeout 115 node tests/tracker-safety-taps.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-90; cd ..`. Expected: `not ok 1`, `ok 2`, `ok 3`, `not ok 4`, `ok 5`, `ok 6`, `# pass 4`, `# fail 2` (copy these lines into the result file). Then ALWAYS restore: `cp /tmp/taps.keep tracker/tests/tracker-safety-taps.test.js && cmp /tmp/taps.keep tracker/tests/tracker-safety-taps.test.js && echo RESTORED`. Expected: `RESTORED`. If the sed printed `0`, restore and ESCALATE.
6. Run `npm run test:browser > /tmp/browser.log 2>&1; echo "exit $?"; grep -c "TR-D3" /tmp/browser.log; git checkout -- crafting/tests/screenshots/phone-crafting.png`. Expected: `exit 0`, then a number of at least `6`. (This takes several minutes; wait for it. The last command restores a picture the test run rewrites; it must not be committed.)
7. Run `git status --porcelain`. Expected exactly these two lines (order may differ): ` M package.json` and `?? tracker/tests/tracker-safety-taps.test.js`.

## 8. Do not
- Do not change any file under `tracker/src/`, any built file, or any other test. Do not weaken a test or delete an assertion to make it pass. If a test fails in step 3 or 6, stop and escalate with the exact output.
- Do not commit `crafting/tests/screenshots/phone-crafting.png` or any other picture.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-safety-taps.test.js`
```js
'use strict';
// TR-D3: real taps and keys in the built single file; after each one the stored save holds the change.
// (Not covered here, found while writing it: the base build loses the focus of a level field being typed in when another
// window's save arrives. That belongs to the look build, which must fix it; see docs/tracker-move/build-plan-1.md.)
// Run: cd tracker && node tests/tracker-safety-taps.test.js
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
  await page.evaluate(() => { window.__tracker.ST.settings.links = false; }); // so a tick means exactly one tick
  return { ctx, page, errors };
}
const go = (page, sid) => page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
// the Tracker's section of the stored save, after the page has had time to write it
async function stored(page) {
  await page.waitForTimeout(900);
  return page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('eveniunt-command-center', 1);
    r.onsuccess = () => { const q = r.result.transaction('save').objectStore('save').get('main'); q.onsuccess = () => res(q.result.modules.tracker); };
  }));
}
const count = (o, c) => Object.keys((o && o[c]) || {}).length;

const wholeSave = (page) => page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('eveniunt-command-center', 1);
  r.onsuccess = () => {
    const q = r.result.transaction('save').objectStore('save');
    const a = q.get('main'), b = q.get('main-rev');
    b.onsuccess = () => res(JSON.stringify({ rev: b.result, doc: a.result }));
  };
}));

for (const width of [1440, 360]) {
  test('TR-D3 at ' + width + ': tick, clear, does-not-apply (right click and press-and-hold), and the save holds each', async () => {
    const { ctx, page, errors } = await openTracker(width);
    await go(page, 'mounts');
    const row = page.locator('.er:not(.x)').first();
    const box = row.locator('.tk[data-c="c1"]');
    const key = await row.getAttribute('data-k');
    await box.click();
    let s = await stored(page);
    assert.deepEqual(Object.keys(s.ticks.c1), [key], 'the tick is saved');
    assert.equal(count(s.ticks, 'c2'), 0, 'the other character is untouched');
    await box.click();
    s = await stored(page);
    assert.equal(count(s.ticks, 'c1'), 0, 'a second click clears it');
    await box.click({ button: 'right' });
    s = await stored(page);
    assert.deepEqual(Object.keys(s.excl.c1), [key], 'right click saves does not apply');
    assert.equal(count(s.ticks, 'c1'), 0);
    await box.click({ button: 'right' });
    s = await stored(page);
    assert.equal(count(s.excl, 'c1'), 0, 'a second right click clears it');
    await box.dispatchEvent('pointerdown', { pointerType: 'touch', bubbles: true });
    await page.waitForTimeout(700);
    await box.dispatchEvent('pointerup', { pointerType: 'touch', bubbles: true });
    await box.click();
    s = await stored(page);
    assert.deepEqual(Object.keys(s.excl.c1), [key], 'press and hold saves does not apply');
    assert.equal(count(s.ticks, 'c1'), 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('TR-D3 at ' + width + ': a group tick, its clearing and Undo through the status line, and a typed level then Tab, are saved', async () => {
    const { ctx, page, errors } = await openTracker(width);
    await go(page, 'emotes');
    const g = page.locator('.lgroup').first();
    const n = await g.locator('.er:not(.x)').count();
    assert.ok(n >= 2, 'the group has rows');
    await g.locator('.gh .c[data-gc="c1"]').click();
    let s = await stored(page);
    assert.equal(count(s.ticks, 'c1'), n, 'the group tick is saved');
    assert.equal(count(s.ticks, 'c2'), 0);
    await g.locator('.gh .c[data-gc="c1"]').click();
    s = await stored(page);
    assert.equal(count(s.ticks, 'c1'), 0, 'clearing the group is saved');
    await page.waitForSelector('#toast .toast-btn');
    await page.click('#toast .toast-btn');
    s = await stored(page);
    assert.equal(count(s.ticks, 'c1'), n, 'Undo puts the ticks back, and the save holds them');
    await go(page, 'levels');
    const lv = page.locator('.lvl[data-c="c1"]').first();
    await lv.click();
    await lv.fill('100');
    await page.keyboard.press('Tab');
    s = await stored(page);
    assert.deepEqual(Object.values(s.vals.c1), [100], 'the typed level is saved when Tab leaves the field');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('TR-D3 at ' + width + ': one Live tick is kept on this device and does not write the save', async () => {
    const { ctx, page, errors } = await openTracker(width);
    await page.evaluate(() => window.__tracker.setView('dailies'));
    const cell = page.locator('[data-dl$="|mini-cactpot"]').first();
    await cell.waitFor();
    await page.waitForTimeout(600);
    const before = await wholeSave(page);
    assert.equal(await page.evaluate(() => localStorage.getItem('eveniunt-tracker-dailies')), null, 'nothing kept yet');
    await cell.click();
    await page.waitForTimeout(900);
    assert.match(await cell.textContent(), /1\/3/);
    const kept = await page.evaluate(() => localStorage.getItem('eveniunt-tracker-dailies'));
    assert.ok(kept && Object.keys(JSON.parse(kept)).length > 0, 'the device record of dailies holds the tick');
    assert.equal(await wholeSave(page), before, 'the save is identical');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
```

## 10. Acceptance (run in this order)
1. `cd tracker && node tests/tracker-safety-taps.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; cd ..` -> `# tests 6`, `# pass 6`, `# fail 0`.
2. `cmp /tmp/taps.keep tracker/tests/tracker-safety-taps.test.js && echo RESTORED` -> `RESTORED` (if the file /tmp/taps.keep does not exist because of the re-run rule, write "not applicable").
3. `git diff --name-only` -> exactly `package.json` (before the result file is created).
4. `git status --porcelain | grep -c '??'` -> `1`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, say so and ESCALATE: this job needs it.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 printed `BASE_OK`.
- [ ] The test file is the code of section 9A, byte for byte.
- [ ] Step 5 showed `not ok 1` and `not ok 4` and the file was restored (`RESTORED`).
- [ ] `npm run test:browser` exited 0 and the picture `phone-crafting.png` was restored.
- [ ] Only the allowed paths changed. No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B1d-tr-d3.result.md`, in this format:
```
# Result: B1d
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
1. `git add package.json tracker/tests/tracker-safety-taps.test.js`
2. `git commit -m "B1d: add safety test TR-D3 (real taps and keys are saved)" -m "Brief: docs/tracker-move/vibe-jobs/B1d-tr-d3.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B1d-tr-d3.result.md && git commit -m "B1d: record the result"`
5. `git push origin claude/tracker-build-1`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-1` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again (acceptance 3 and 4 then print nothing and `0`, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B1d: record the result`; only the allowed paths changed; the test file is byte-identical to section 9A; the six tests pass and the picture is not in the commit; `tracker/src/` is untouched.
