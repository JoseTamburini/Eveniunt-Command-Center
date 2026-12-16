# Result: B1d
Status: DONE
Head commit: 33854d0fe5673f7c4e92872b2740c9b6f9181ef8
Files changed: package.json (test:browser now runs tests/tracker-safety-taps.test.js; one line)
tracker/tests/tracker-safety-taps.test.js (new)
docs/tracker-move/vibe-jobs/B1d-tr-d3.result.md (new)

## Steps
0: ran `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor a73d86383c1a05e12a6a8a42d5e8e7eb2da9fe98 HEAD && echo BASE_OK` ->
```
branch 'claude/tracker-build-1' set up to track 'origin/claude/tracker-build-1'.
Already up to date.
BASE_OK
```
0b: ran `npm ci` -> `npm_ci_exit 0`, `node_modules/playwright/package.json`. Then `npx playwright install chromium` ->
```
|■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■| 100% of 114.3 MiB
Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243
install_exit 0
```
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` ->
```
'  - [pid=665][err] /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell: error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory',
'  - [pid=665] <process did exit: exitCode=127, signal=null>',
exit 1
```
so ran `npx playwright install --with-deps chromium` -> `deps_exit 0`, then the node command again ->
```
BROWSER_OK
exit 0
```
1: ran `git status --porcelain` -> no output.
2: created `tracker/tests/tracker-safety-taps.test.js` from section 9A (extracted from this brief, not retyped) ->
```
bytes 6478 lines 130
```
3: ran `cd tracker && node tests/tracker-safety-taps.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)"` ->
```
ok 5 - TR-D3 at 360: a group tick, its clearing and Undo through the status line, and a typed level then Tab, are saved
ok 6 - TR-D3 at 360: one Live tick is kept on this device and does not write the save
# pass 6
# fail 0
```
4: ran the `sed` replacement of `tests/tracker-safety-view.test.js && cd ../crafting/atelier` in `package.json`, then `grep -c "tracker-safety-taps.test.js" package.json` ->
```
1
1	1	package.json
JSON_OK
```
5: ran `cp ... /tmp/taps.keep && sed -i "0,/^    await box.click();$/s//    await box.click(); await box.click();/" ... && grep -c "await box.click(); await box.click();" ...` ->
```
1
```
then `cd tracker && timeout 115 node tests/tracker-safety-taps.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-90` ->
```
not ok 1 - TR-D3 at 1440: tick, clear, does-not-apply (right click and press-and-hold), an
ok 2 - TR-D3 at 1440: a group tick, its clearing and Undo through the status line, and a t
ok 3 - TR-D3 at 1440: one Live tick is kept on this device and does not write the save
not ok 4 - TR-D3 at 360: tick, clear, does-not-apply (right click and press-and-hold), and
ok 5 - TR-D3 at 360: a group tick, its clearing and Undo through the status line, and a ty
ok 6 - TR-D3 at 360: one Live tick is kept on this device and does not write the save
# pass 4
# fail 2
```
then `cp /tmp/taps.keep tracker/tests/tracker-safety-taps.test.js && cmp /tmp/taps.keep tracker/tests/tracker-safety-taps.test.js && echo RESTORED` ->
```
RESTORED
```
6: ran `npm run test:browser > /tmp/browser3.log 2>&1; echo "exit $?"; grep -c "TR-D3" /tmp/browser3.log; git checkout -- crafting/tests/screenshots/phone-crafting.png` ->
```
exit 0
12
png_restore_exit 0
# tests 45
# pass 45
# fail 0
# tests 60
# pass 60
# fail 0
# tests 9
# pass 9
# fail 0
```
7: ran `git status --porcelain` ->
```
 M package.json
?? tracker/tests/tracker-safety-taps.test.js
```

## Acceptance
1. `cd tracker && node tests/tracker-safety-taps.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; cd ..` ->
```
# tests 6
# pass 6
# fail 0
```
2. `cmp /tmp/taps.keep tracker/tests/tracker-safety-taps.test.js && echo RESTORED` -> `RESTORED`
3. `git diff --name-only` -> `package.json`
4. `git status --porcelain | grep -c '??'` -> `1`

## Self-check
- [x] Step 0c ran. The browser did not start at first (`libglib-2.0.so.0` missing); `npx playwright install --with-deps chromium` fixed it and the same command then printed `BROWSER_OK`.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] The test file is the code of section 9A, byte for byte (extracted from the brief by script; `cmp` against the pre-mutation copy prints nothing).
- [x] Step 5 showed `not ok 1` and `not ok 4` and the file was restored (`RESTORED`).
- [x] `npm run test:browser` exited 0 and the picture `phone-crafting.png` was restored.
- [x] Only the allowed paths changed. No personal data, key or token.

## Cannot meet
none

## Notes
The first run of step 6 exited 1 with exactly one failure, `not ok 24 - hosted site: cloud sync signs in once through Microsoft and the helper, then syncs by itself; sign-out and an ended sign-in ask for one tap (gate 1E)`, at `tracker/tests/ui.test.js:453`, an AssertionError that expected the page to match `/This device is not signed in/` and got the copy `Cloud sync works in the hosted app at splitzhappen.github.io/Eveniunt-Command-Center/tracker/. In this copy, use backup files or a transfer code.` That test is in a file this job may not change, it runs in its own process before the new file, and it is about the cloud sync sign-in text, not about taps, keys or the save. To show it is not caused by this job, the two changes were set aside with `git stash push -u` and `cd tracker && node --test tests/ui.test.js` on that clean tree printed `# tests 36`, `# pass 36`, `# fail 0`; the stash was then popped. The second attempt at step 6 was stopped by the harness time limit rather than by a test, so the identical command was re-run detached and is the run quoted in Steps 6, with exit 0 and `# fail 0` in all three files. So gate 1E looks intermittent under parallel load and independent of this change, but it is worth a look by whoever owns `ui.test.js`. Nothing was weakened, skipped or removed to reach a green run. The observation in the header comment of the new test (a level field being typed in loses its focus when another window's save arrives) is the finding carried over from the job commit; it was not reproduced as a failing assertion here and belongs to the look build. The screenshot rewritten by the test run was restored each time and is in no commit.
