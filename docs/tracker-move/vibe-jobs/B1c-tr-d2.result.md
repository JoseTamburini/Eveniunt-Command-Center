# Result: B1c
Status: DONE
Head commit: 811dace5e49849f955d429abfbaa2d6d31feec90
Files changed: tracker/tests/tracker-safety-view.test.js
package.json

## Steps
0: ran `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor 1a707f07e8809c10fe4a97b35f81c310449365a8 HEAD && echo BASE_OK` ->
```
The first attempt printed no BASE_OK because the clone was shallow; `git fetch --unshallow --no-tags origin` was run once and the command was run again:
From https://github.com/JoseTamburini/Eveniunt-Command-Center
 * branch            claude/tracker-build-1 -> FETCH_HEAD
Already on 'claude/tracker-build-1'
Your branch is up to date with 'origin/claude/tracker-build-1'.
Already up to date.
BASE_OK
```
0b: ran `npm ci` -> `EXIT 0`, and `ls node_modules/playwright/package.json` -> `node_modules/playwright/package.json`. Then `npx playwright install chromium` -> `EXIT 0`, `Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243`. `git status --porcelain` listed no file, so `package-lock.json` was not touched.
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> first attempt failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file`. Then `npx playwright install --with-deps chromium` -> `EXIT 0`, last lines:
```
Setting up xvfb (2:21.1.16-1.3+deb13u4) ...
Processing triggers for man-db (2.13.1-1) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
EXIT 0
```
The node command was run again -> `BROWSER_OK`
1: ran `git status --porcelain` -> no output.
2: created `tracker/tests/tracker-safety-view.test.js` with exactly the code of section 9A, cut out of this brief byte for byte: `cmp` against a fresh cut of section 9A prints nothing (`BYTE_IDENTICAL_9A`).
3: ran `cd tracker && node tests/tracker-safety-view.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)"; cd ..` ->
```
ok 1 - TR-D2 at 1440: opening, folding, filtering and finding leave the save unchanged; the device record keeps its keys
ok 2 - TR-D2 at 360: opening, folding, filtering and finding leave the save unchanged; the device record keeps its keys
ok 3 - TR-D2 control: a real tick does change the stored save (so the test above can fail)
# pass 3
# fail 0
```
4: replaced the exact text in the `test:browser` script -> `grep -c "tracker-safety-view.test.js" package.json` -> `1`; `git diff --stat` -> `1 file changed, 1 insertion(+), 1 deletion(-)`, only line 10 of `package.json`.
5: ran `cp tracker/tests/tracker-safety-view.test.js /tmp/view.keep && sed -i ...` -> `grep -c "er .tk').first().click(); await page.click"` -> `1`. Then `cd tracker && timeout 100 node tests/tracker-safety-view.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)"; cd ..` ->
```
not ok 1 - TR-D2 at 1440: opening, folding, filtering and finding leave the save unchanged; the device record keeps its keys
not ok 2 - TR-D2 at 360: opening, folding, filtering and finding leave the save unchanged; the device record keeps its keys
ok 3 - TR-D2 control: a real tick does change the stored save (so the test above can fail)
# pass 1
# fail 2
```
Then `cp /tmp/view.keep tracker/tests/tracker-safety-view.test.js && cmp /tmp/view.keep tracker/tests/tracker-safety-view.test.js && echo RESTORED` -> `RESTORED`
6: ran `npm run test:browser` -> `exit 0`; `grep -c "TR-D2" /tmp/browser.log` -> `6`; `git checkout -- crafting/tests/screenshots/phone-crafting.png` -> exit 0. The run's own tail: `# tests 60`, `# pass 60`, `# fail 0` for the tracker suite, then `# tests 9`, `# pass 9`, `# fail 0` for the crafting suite. The first attempt of this command reached the sandbox's 570-second command limit and was stopped; see Notes.
7: ran `git status --porcelain` ->
```
 M package.json
?? tracker/tests/tracker-safety-view.test.js
```

## Acceptance
1: `cd tracker && node tests/tracker-safety-view.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; cd ..` -> `# tests 3`, `# pass 3`, `# fail 0`
2: `cmp /tmp/view.keep tracker/tests/tracker-safety-view.test.js && echo RESTORED` -> `RESTORED`
3: `git diff --name-only` -> `package.json`
4: `git status --porcelain | grep -c '??'` -> `1`

## Self-check
- [x] Step 0c ran. The browser started (`BROWSER_OK`).
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] The test file is the code of section 9A, byte for byte.
- [x] Step 5 showed `not ok 1`, `not ok 2` and the file was restored (`RESTORED`).
- [x] `npm run test:browser` exited 0 and the picture `phone-crafting.png` was restored.
- [x] Only the allowed paths changed. No personal data, key or token.

## Cannot meet
none

## Notes
The clone was shallow, so the first run of the step 0 command printed no `BASE_OK`; `git fetch --unshallow --no-tags origin` was run once as the brief allows and the command then printed `BASE_OK`. The browser did not start on the first try of step 0c: `error while loading shared libraries: libglib-2.0.so.0`; `npx playwright install --with-deps chromium` was run as the brief allows, it exited 0, and the browser then started. The first attempt of the step 6 command reached this sandbox's per-command limit of 570 seconds and was stopped part way through the crafting suite; the same command was then run detached and it finished by itself with `exit 0`, which is the result recorded above. No proxy, relay or network workaround was set up and no proxy address, user name or password was written anywhere. The picture `crafting/tests/screenshots/phone-crafting.png` was rewritten by the test run and restored with `git checkout`, it is not in either commit.
