# B1c: safety test TR-D2 (view-only actions never write the save)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Add one new browser test file that opens the built Tracker (the single file), does only view actions with real clicks (open a group, Open all, Close all, filter, Show not counted, find, change list) and shows that the stored save is byte-for-byte unchanged and that the device record keeps only its known keys. It runs at 1440 and at 360 pixels wide. A third test proves a real tick does change the save, so the first can fail.

## 2. Why
The Tracker is about to be restyled. The new look must keep these actions view-only. If a later change makes one of them write the save, this test fails and tells us before a player's data is touched. The test reads the page and the built file only; it changes no source.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-1`. Base commit: `1a707f07e8809c10fe4a97b35f81c310449365a8`.
- Run: `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor 1a707f07e8809c10fe4a97b35f81c310449365a8 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may create only: `tracker/tests/tracker-safety-view.test.js`, `docs/tracker-move/vibe-jobs/B1c-tr-d2.result.md`.
- You may change only: `package.json` (one line, step 6).
- Everything else is forbidden, in particular `tracker/src/`, `tracker/dist/`, `tracker/site/`, `tracker/command-center/`, the other test files, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`. The test opens it from disk in headless Chromium with every request that is not local aborted.
- The save lives in the browser database `eveniunt-command-center`, store `save`, keys `main` (the save) and `main-rev` (its revision stamp). The test reads both.
- The device record is in `localStorage` under `eveniunt-tracker-ui`. Its top-level keys are `theme`, `look`, `ui`; the keys inside `ui` may only be `view`, `sec`, `filter`, `folded`, `open`, `mode`, `showX`, `live`, `solo`.
- A new test file is needed (not `ui.test.js`) so the big existing file is not disturbed.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output.
2. Create the file `tracker/tests/tracker-safety-view.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-safety-view.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)"; cd ..`. Expected: three lines starting `ok 1`, `ok 2`, `ok 3`, then `# pass 3` and `# fail 0`.
4. In `package.json` find the `test:browser` script, whose text starts `cd tracker && node --test tests/ui.test.js && cd ../crafting/atelier`. Replace the exact text `cd tracker && node --test tests/ui.test.js && cd ../crafting/atelier` by `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js && cd ../crafting/atelier`. Expected: `grep -c "tracker-safety-view.test.js" package.json` prints `1`. Change nothing else in the file.
5. Prove the first test can fail. Run `cp tracker/tests/tracker-safety-view.test.js /tmp/view.keep && sed -i "s#await page.click('\[data-openall=\"0\"\]');#await page.locator('.lgroup .er .tk').first().click(); await page.click('[data-openall=\"0\"]');#" tracker/tests/tracker-safety-view.test.js && grep -c "er .tk').first().click(); await page.click" tracker/tests/tracker-safety-view.test.js`. Expected: `1`. Then run `cd tracker && timeout 100 node tests/tracker-safety-view.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)"; cd ..`. Expected: `not ok 1`, `not ok 2`, `ok 3`, `# pass 1`, `# fail 2` (copy these lines into the result file). Then ALWAYS restore: `cp /tmp/view.keep tracker/tests/tracker-safety-view.test.js && cmp /tmp/view.keep tracker/tests/tracker-safety-view.test.js && echo RESTORED`. Expected: `RESTORED`. If the sed printed `0`, do not continue the break; restore and ESCALATE.
6. Run `npm run test:browser > /tmp/browser.log 2>&1; echo "exit $?"; grep -c "TR-D2" /tmp/browser.log; git checkout -- crafting/tests/screenshots/phone-crafting.png`. Expected: `exit 0`, then a number of at least `3`. (This takes several minutes; wait for it. The last command restores a picture the test run rewrites; it must not be committed.)
7. Run `git status --porcelain`. Expected exactly these two lines (order may differ): ` M package.json` and `?? tracker/tests/tracker-safety-view.test.js`.

## 8. Do not
- Do not change any file under `tracker/src/`, any built file, or any other test. Do not weaken a test or delete an assertion to make it pass. If a test fails in step 3 or 6, stop and escalate with the exact output.
- Do not commit `crafting/tests/screenshots/phone-crafting.png` or any other picture.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-safety-view.test.js`
```js
'use strict';
// TR-D2: actions that only change what is shown must not write the save. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-safety-view.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');
const NAMES = ['Alba Eveniunt', 'Brio Eveniunt'];
const DEVICE_KEYS = ['theme', 'look', 'ui'];
const UI_KEYS = ['view', 'sec', 'filter', 'folded', 'open', 'mode', 'showX', 'live', 'solo'];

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
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
// the whole stored save (its revision stamp and its content) as one string
const readSave = (page) => page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('eveniunt-command-center', 1);
  r.onsuccess = () => {
    const q = r.result.transaction('save').objectStore('save');
    const a = q.get('main'), b = q.get('main-rev');
    b.onsuccess = () => res(JSON.stringify({ rev: b.result, doc: a.result }));
  };
}));
const readDevice = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('eveniunt-tracker-ui')));

for (const width of [1440, 360]) {
  test('TR-D2 at ' + width + ': opening, folding, filtering and finding leave the save unchanged; the device record keeps its keys', async () => {
    const { ctx, page, errors } = await openTracker(width);
    const before = await readSave(page);
    await page.evaluate(() => window.__tracker.setView('sec', 'mounts'));
    await page.locator('.lgroup .gh .c0').first().click();
    assert.ok(await page.locator('.er').count() > 0, 'a group opened');
    await page.click('[data-openall="1"]');
    assert.equal(await page.locator('.lgroup.folded').count(), 0, 'Open all opened every group');
    await page.click('[data-openall="0"]');
    await page.click('[data-filter="missing"]');
    await page.click('[data-filter="all"]');
    await page.click('[data-showx="1"]');
    await page.click('[data-showx="1"]');
    await page.fill('#find', 'chocobo');
    await page.waitForFunction(() => document.querySelectorAll('.er').length > 0);
    await page.fill('#find', '');
    await page.evaluate(() => window.__tracker.setView('sec', 'minions'));
    await page.waitForTimeout(800);
    assert.equal(await readSave(page), before, 'the stored save is identical (same revision, same content)');
    const dev = await readDevice(page);
    assert.deepEqual(Object.keys(dev).filter((k) => !DEVICE_KEYS.includes(k)), [], 'no new key in the device record');
    assert.deepEqual(Object.keys(dev.ui).filter((k) => !UI_KEYS.includes(k)), [], 'no new key in its "ui" part');
    assert.equal(dev.ui.sec, 'minions', 'the device record did keep where we are');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('TR-D2 control: a real tick does change the stored save (so the test above can fail)', async () => {
  const { ctx, page } = await openTracker(1440);
  await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  const before = await readSave(page);
  await page.locator('.lgroup .er .tk').first().click();
  await page.waitForTimeout(800);
  assert.notEqual(await readSave(page), before);
  await ctx.close();
});
```

## 10. Acceptance (run in this order)
1. `cd tracker && node tests/tracker-safety-view.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; cd ..` -> `# tests 3`, `# pass 3`, `# fail 0`.
2. `cmp /tmp/view.keep tracker/tests/tracker-safety-view.test.js && echo RESTORED` -> `RESTORED` (if the file /tmp/view.keep does not exist because of the re-run rule, write "not applicable").
3. `git diff --name-only` -> exactly `package.json` (before the result file is created).
4. `git status --porcelain | grep -c '??'` -> `1`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, say so and ESCALATE: this job needs it.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 printed `BASE_OK`.
- [ ] The test file is the code of section 9A, byte for byte.
- [ ] Step 5 showed `not ok 1`, `not ok 2` and the file was restored (`RESTORED`).
- [ ] `npm run test:browser` exited 0 and the picture `phone-crafting.png` was restored.
- [ ] Only the allowed paths changed. No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B1c-tr-d2.result.md`, in this format:
```
# Result: B1c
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
1. `git add package.json tracker/tests/tracker-safety-view.test.js`
2. `git commit -m "B1c: add safety test TR-D2 (view-only actions never write the save)" -m "Brief: docs/tracker-move/vibe-jobs/B1c-tr-d2.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B1c-tr-d2.result.md && git commit -m "B1c: record the result"`
5. `git push origin claude/tracker-build-1`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-1` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again (acceptance 3 and 4 then print nothing and `0`, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B1c: record the result`; only the allowed paths changed; the test file is byte-identical to section 9A; the three tests pass and the picture is not in the commit; `tracker/src/` is untouched.
