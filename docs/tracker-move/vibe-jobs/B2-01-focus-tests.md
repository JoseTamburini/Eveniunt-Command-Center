# B2-01: tests first for the focus fix (a typed field keeps its cursor and text)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Add one new browser test file with four tests (a level field and the find box, each at 1440 and at 360 pixels wide) that type in a field, let another window of the Tracker save, and check that the cursor and the typed text are still in that field. Run it on today's code and show that all four FAIL there. The test file is NOT added to `package.json` in this job.

## 2. Why
When another window saves, the Tracker redraws its page and throws away the field the player is typing in; the cursor leaves it. The next job fixes that. This job writes the tests first and proves they fail on today's code, so a later pass means something. It changes no source file.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `9f549c8f7a1619b6831544a159c652db3e3ae8f6`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor 9f549c8f7a1619b6831544a159c652db3e3ae8f6 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may create only: `tracker/tests/tracker-safety-focus.test.js`, `docs/tracker-move/vibe-jobs/B2-01-focus-tests.result.md`.
- Everything else is forbidden, in particular `package.json`, `tracker/src/`, `tracker/dist/`, `tracker/site/`, `tracker/command-center/`, the other test files, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The test opens two windows of one browser on the same saved data. The second window is opened first so nothing opens while the test types.
- In the level section, a number field per character is typed in; its value is saved when the field loses focus (Tab). The find box filters the list after a short delay.
- At 360 pixels only one character's column is shown (the first), so both windows use that character's column.
- The test file is new (not `ui.test.js`) so the big existing file is not disturbed. The whole file takes about 40 seconds.
- On today's code all four tests fail, each on the line "the cursor is still in the same level field" or "the cursor is still in the find box with its text": the active element is the page body instead of the field.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (about 3 minutes, passwordless `sudo`; wait, do not interrupt), then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy or network workaround, and never write a proxy address, user name or password anywhere. If the browser still does not start: every step that needs it is **NOT RUN**; write `NOT RUN (browser cannot start in this sandbox)` for each in the result file, set `Status: DONE-NOT-RUN`, copy the exact error into Notes (any proxy address, user name or password removed), and carry on with the steps that need no browser.
1. Run `git status --porcelain`. Expected: no output.
2. Create the file `tracker/tests/tracker-safety-focus.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-safety-focus.test.js > focus-run.log 2>&1; cd ..`. Then run `grep -E "^(not )?ok|^# (pass|fail)" tracker/focus-run.log | cut -c1-90`. Expected exactly six lines: four lines starting `not ok 1 - TR-D3 at 1440: a level field`, `not ok 2 - TR-D3 at 1440: the find box`, `not ok 3 - TR-D3 at 360: a level field`, `not ok 4 - TR-D3 at 360: the find box` (in this order), then `# pass 0` and `# fail 4`. Copy these lines into the result file.
4. Run `grep -c "the cursor is still in the same level field" tracker/focus-run.log` then `grep -c "the cursor is still in the find box with its text" tracker/focus-run.log`. Expected: `2` and `2`. (They show each test failed on the focus line and not on something else.) If a count differs, ESCALATE with the output of `grep -E "message:|TimeoutError|Error" tracker/focus-run.log | head -20`.
5. Run step 3's command once more and compare: `grep -E "^# (pass|fail)" tracker/focus-run.log`. Expected: `# pass 0` and `# fail 4` again (the failure is repeatable).
6. Delete the log: `rm tracker/focus-run.log`. Run `git status --porcelain`. Expected exactly one line: `?? tracker/tests/tracker-safety-focus.test.js`.

## 8. Do not
- Do not change any file under `tracker/src/`, any built file, `package.json`, or any other test. Do not weaken a test or delete an assertion to make it pass. In this job the four tests are SUPPOSED to fail.
- Do not commit `tracker/focus-run.log` or any picture.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-safety-focus.test.js`
```js
'use strict';
// TR-D3 (focus part): a field being typed in keeps its cursor and its text when the page redraws because another window
// saved. Real keys in the built single file, two windows of one browser. Run: cd tracker && node tests/tracker-safety-focus.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');
const NAMES = ['Alba Eveniunt', 'Brio Eveniunt'];

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

// two windows of one browser, both on the same saved data; the second is opened first so nothing opens while typing
async function openTwo(width) {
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
  await page.waitForTimeout(900);
  const other = await ctx.newPage();
  other.on('pageerror', (e) => errors.push(e.message));
  other.on('dialog', (d) => d.accept());
  await other.goto(URL);
  await other.waitForSelector('.page');
  await other.evaluate(() => { window.__tracker.ST.settings.links = false; });
  await page.bringToFront();
  return { ctx, page, other, errors };
}
const show = (p, sid) => p.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
const active = (page) => page.evaluate(() => { const a = document.activeElement; return { id: a.id, cls: a.className, k: a.dataset.k || null, c: a.dataset.c || null, value: a.value === undefined ? null : a.value }; });
async function stored(page) {
  await page.waitForTimeout(900);
  return page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('eveniunt-command-center', 1);
    r.onsuccess = () => { const q = r.result.transaction('save').objectStore('save').get('main'); q.onsuccess = () => res(q.result.modules.tracker); };
  }));
}

for (const width of [1440, 360]) {
  test('TR-D3 at ' + width + ': a level field being typed in keeps its cursor and text when another window saves', async () => {
    const { ctx, page, other, errors } = await openTwo(width);
    await show(page, 'levels');
    await show(other, 'levels');
    const mine = page.locator('.lvl[data-c="c1"]').first();
    const key = await mine.getAttribute('data-k');
    const theirs = other.locator('.lvl[data-c="c1"]').nth(1);
    const theirKey = await theirs.getAttribute('data-k');
    assert.notEqual(theirKey, key, 'the second window changes a different row');
    await mine.click();
    await page.keyboard.type('9');
    await theirs.click();
    await theirs.fill('55');
    await other.keyboard.press('Tab');
    await page.waitForFunction((k) => document.querySelector('.lvl[data-c="c1"][data-k="' + k + '"]').value === '55', theirKey, { timeout: 8000 });
    await page.waitForTimeout(1200);
    const a = await active(page);
    assert.deepEqual([a.cls.split(' ').includes('lvl'), a.k, a.c], [true, key, 'c1'], 'the cursor is still in the same level field');
    assert.equal(a.value, '9', 'its text is still what was typed');
    await page.keyboard.type('5');
    assert.equal((await active(page)).value, '95', 'typing goes on in the same field');
    await page.keyboard.press('Tab');
    const s = await stored(page);
    assert.equal(s.vals.c1[key], 95, 'Tab saves the whole typed number');
    assert.equal(s.vals.c1[theirKey], 55, 'the other window\'s level is kept');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('TR-D3 at ' + width + ': the find box keeps its cursor and text when another window saves', async () => {
    const { ctx, page, other, errors } = await openTwo(width);
    await show(page, 'mounts');
    await page.click('#find');
    await page.keyboard.type('cho');
    await page.waitForTimeout(500);
    await show(other, 'mounts');
    await other.locator('.er:not(.x)').first().locator('.tk[data-c="c1"]').click();
    await page.waitForFunction(() => Object.keys(window.__tracker.ST.ticks.c1).length > 0, null, { timeout: 8000 });
    await page.waitForTimeout(1200);
    const a = await active(page);
    assert.deepEqual([a.id, a.value], ['find', 'cho'], 'the cursor is still in the find box with its text');
    await page.keyboard.type('c');
    assert.equal((await active(page)).value, 'choc', 'typing goes on in the find box');
    await page.waitForTimeout(500);
    assert.ok(await page.locator('.er').count() > 0, 'the list is filtered by the whole text');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
```

## 10. Acceptance (run in this order)
1. `ls tracker/focus-run.log 2>&1 | grep -c "No such file"` -> `1` (the log is gone).
2. `git diff --name-only` -> no output (nothing tracked changed).
3. `git status --porcelain` -> exactly `?? tracker/tests/tracker-safety-focus.test.js` before the result file is created.
4. `grep -c "^test(" tracker/tests/tracker-safety-focus.test.js` -> `0` and `grep -c "  test('TR-D3" tracker/tests/tracker-safety-focus.test.js` -> `2` (two tests, each run for the two widths).

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`.
- [ ] The test file is the code of section 9A, byte for byte.
- [ ] Step 3 showed four `not ok` lines, `# pass 0`, `# fail 4`.
- [ ] Step 4 printed `2` and `2`; step 5 showed `# fail 4` again.
- [ ] `package.json` is unchanged; only the test file and the result file are in the commits.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B2-01-focus-tests.result.md`, in this format:
```
# Result: B2-01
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
1. `git add tracker/tests/tracker-safety-focus.test.js`
2. `git commit -m "B2-01: add focus tests for a field being typed in (failing on today's code)" -m "Brief: docs/tracker-move/vibe-jobs/B2-01-focus-tests.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-01-focus-tests.result.md && git commit -m "B2-01: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again (acceptance 3 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-01: record the result`; only the two allowed paths changed in the two commits; the test file is byte-identical to section 9A; the four tests fail on the base build and for the stated reason; `package.json` and `tracker/src/` are untouched.
