# B2-07: TR-D2 extended to the rail, the bottom bar, the Index sheet and the search box

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Extend the safety test TR-D2 (actions that only change what is shown must not write the save) with three new tests, at 1440, 701 and 360 pixels wide. Each moves round the Tracker the way a player now does: from 701 pixels by the rail, up to 700 pixels by the bottom bar and the Index sheet (opened and closed three ways); it opens a list, a Live view and the overview, and uses the search box. After all that the stored save must be byte for byte unchanged and the device record must keep only its known keys. Then prove the tests can fail: a copy of the test file with one real tick inserted must fail all three. Only a test file changes.

## 2. Why
Part of the Tracker move into the new look (spec TR-D2, plan job 7). The rail, the bottom bar and the Index sheet are new ways to move about; this test makes sure that a later change can never make them touch a player's data.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `e5e6317fd0c100b274bf3d8dafb14f11a33fa35e`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor e5e6317fd0c100b274bf3d8dafb14f11a33fa35e HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/tests/tracker-safety-view.test.js`; and create `docs/tracker-move/vibe-jobs/B2-07-tr-d2-nav.result.md`. A temporary copy `tracker/tests/tracker-safety-view-broken.test.js` is made in step 5 and deleted in the same step; it is never committed.
- Everything else is forbidden, in particular every file under `tracker/src/`, every built file (`tracker/dist/`, `tracker/site/`), `package.json` (the file is already in the browser test list), `tracker/command-center/`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`, and any picture.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted. The test file takes about 25 seconds.
- The file already has three tests (TR-D2 at 1440, at 360, and a control that a real tick does change the save). The patch adds three tests before the control: `TR-D2 navigation at 1440`, `... at 701`, `... at 360`. It contains the marker line `// NAV-MARK` where the broken copy gets its tick.
- On the current build all six tests pass. The new tests are expected to pass: this job proves the safety, it fixes nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (about 3 minutes, passwordless `sudo`; wait, do not interrupt), then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy or network workaround, and never write a proxy address, user name or password anywhere. If the browser still does not start, every step that needs it is **NOT RUN**: write `NOT RUN (browser cannot start in this sandbox)` for each, set `Status: DONE-NOT-RUN`, copy the exact error into Notes, and carry on with the steps that need no browser.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9A exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
3. Run `git status --porcelain`. Expected exactly one line: ` M tracker/tests/tracker-safety-view.test.js`.
4. Run `cd tracker && node tests/tracker-safety-view.test.js > view-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/view-run.log | cut -c1-60`. Expected exactly eight lines: `ok 1` to `ok 6`, `# pass 6`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/view-run.log | head -40`. Then `rm tracker/view-run.log`.
5. Prove the new tests can fail. Run `cp tracker/tests/tracker-safety-view.test.js tracker/tests/tracker-safety-view-broken.test.js`, then `sed -i "s#// NAV-MARK#await page.evaluate(() => window.__tracker.openAll()); await page.locator('.lgroup .er .tk').first().click();#" tracker/tests/tracker-safety-view-broken.test.js`, then `grep -c "NAV-MARK" tracker/tests/tracker-safety-view-broken.test.js`. Expected: `0`. Then run `cd tracker && node tests/tracker-safety-view-broken.test.js > broken-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/broken-run.log | cut -c1-60`. Expected exactly eight lines: `ok 1`, `ok 2`, `not ok 3`, `not ok 4`, `not ok 5`, `ok 6`, `# pass 3`, `# fail 3`. Then `grep -c "the stored save is identical" tracker/broken-run.log`. Expected: `3` or more. If it differs, ESCALATE with the output. Then `rm tracker/broken-run.log tracker/tests/tracker-safety-view-broken.test.js`.
6. Run `git status --porcelain`. Expected exactly one line: ` M tracker/tests/tracker-safety-view.test.js` (the copy and the logs are gone).
7. Run `npm run build > build.log 2>&1; echo "exit $?"; rm build.log; git status --porcelain`. Expected: `exit 0` and the same one line as step 6 (no source changed, so no built file changes).
8. These runs may rewrite tracked pictures. If `git status --porcelain` lists a picture (`.png` or `.jpg`), restore it with `git checkout -- <path>`.

## 8. Do not
- Do not change anything under `tracker/src/`, any built file, `package.json`, or any other test. Do not weaken a test or delete an assertion to make it pass. In step 5 the broken copy is SUPPOSED to fail.
- Do not commit the broken copy, a log or a picture.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. The patch (run from the repository root)
```bash
python3 - <<'PYEOF'
import io
p = 'tracker/tests/tracker-safety-view.test.js'
s = io.open(p, encoding='utf-8').read()
a = "\ntest('TR-D2 control:"
assert s.count(a) == 1, 'anchor not found exactly once'
NEW = r"""
// TR-D2 (navigation): moving round the Tracker with the rail (from 701 px) or with the bottom bar and the Index sheet (up to 700 px),
// finding with the search box, and opening and closing the sheet, only change what is shown: the stored save stays identical.
for (const width of [1440, 701, 360]) {
  test('TR-D2 navigation at ' + width + ': the rail, the bottom bar, the Index sheet and the search box leave the save unchanged', async () => {
    const { ctx, page, errors } = await openTracker(width);
    page.setDefaultTimeout(8000);
    const before = await readSave(page);
    const phone = width <= 700;
    const place = async (name) => {
      if (phone) { await page.click('[data-bar="' + name + '"]'); await page.waitForSelector('#tr-sheet:not([hidden])'); return '#tr-sheet'; }
      return '#side';
    };
    // a list from the Index (the rail, or the sheet)
    const idx = await place('index');
    await page.locator(idx + ' .nav-menu:not(.nav-live) .nav-folder > summary').first().click();
    await page.locator(idx + ' .nav-link[data-act="sec"]').first().click();
    await page.waitForSelector('.lgroup');
    assert.match(await page.evaluate(() => location.hash), /^#\/s\//, 'a list opened');
    // NAV-MARK
    // a Live view
    const live = await place('live');
    await page.locator(live + ' .nav-live .nav-folder > summary').first().click();
    await page.locator(live + ' [data-live-view]').first().click();
    await page.waitForTimeout(400);
    assert.match(await page.evaluate(() => location.hash), /^#\/live\//, 'a Live view opened');
    // the overview, and the search box
    if (phone) await page.click('[data-bar="home"]'); else await page.click('#side .home');
    await page.waitForSelector('.ov-table');
    await page.fill('#q', 'chocobo');
    await page.waitForFunction(() => document.querySelectorAll('.er').length > 0);
    await page.fill('#q', '');
    await page.waitForSelector('.ov-table');
    if (phone) {
      // the sheet opened and closed three ways
      await page.click('[data-bar="index"]'); await page.click('#tr-sheet .tr-close');
      await page.click('[data-bar="index"]'); await page.keyboard.press('Escape');
      await page.click('[data-bar="live"]'); await page.mouse.click(width / 2, 5);
      assert.equal(await page.evaluate(() => document.querySelector('#tr-sheet').hidden), true, 'the sheet is closed');
    }
    await page.waitForTimeout(800);
    assert.equal(await readSave(page), before, 'the stored save is identical (same revision, same content)');
    const dev = await readDevice(page);
    assert.deepEqual(Object.keys(dev).filter((k) => !DEVICE_KEYS.includes(k)), [], 'no new key in the device record');
    assert.deepEqual(Object.keys(dev.ui).filter((k) => !UI_KEYS.includes(k)), [], 'no new key in its "ui" part');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
"""
io.open(p, 'w', encoding='utf-8', newline='').write(s.replace(a, NEW + a))
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain` -> exactly ` M tracker/tests/tracker-safety-view.test.js` before the result file is created.
2. `grep -c "TR-D2 navigation at" tracker/tests/tracker-safety-view.test.js` -> `1` (one test, run for three widths), and `grep -c "NAV-MARK" tracker/tests/tracker-safety-view.test.js` -> `1`.
3. `git diff --name-only -- tracker/src tracker/dist tracker/site package.json tracker/command-center crafting .github .claude` -> no output.
4. `git diff --stat | tail -1` -> a line containing `1 file changed`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 2 printed `PATCHED`.
- [ ] Step 4 showed `# pass 6` and `# fail 0`.
- [ ] Step 5 showed the broken copy failing 3 and passing 3, and the copy was deleted.
- [ ] Step 7 gave `exit 0` and no built file changed.
- [ ] Only the test file is in the commit; no picture, log or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B2-07-tr-d2-nav.result.md`, in this format:
```
# Result: B2-07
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
1. `git add tracker/tests/tracker-safety-view.test.js`
2. `git commit -m "B2-07: TR-D2 covers the rail, the bottom bar, the Index sheet and the search box" -m "Brief: docs/tracker-move/vibe-jobs/B2-07-tr-d2-nav.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-07-tr-d2-nav.result.md && git commit -m "B2-07: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip steps 2 to 6 and commit steps 1 and 2, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-07: record the result`; only the test file changed in the work commit; the new tests are byte-identical to section 9A; the six tests pass on the build; the broken copy fails exactly the three new tests; no source or built file changed.
