# Result: B2-07
Status: DONE
Head commit: 0b0b2ed62dcde810193dc1953f261cef7b1c170c
Files changed: tracker/tests/tracker-safety-view.test.js
## Steps
0: ran `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor e5e6317fd0c100b274bf3d8dafb14f11a33fa35e HEAD && echo BASE_OK` -> 
```
Your branch is up to date with 'origin/claude/tracker-build-2'.
Already up to date.
BASE_OK
```
0b: ran `npm ci` -> exit 0; ran `npx playwright install chromium` -> exit 0 (last lines: `Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243`); `git status --porcelain` clean, no `package-lock.json` to restore.
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> first attempt failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`; ran `npx playwright install --with-deps chromium` -> exit 0; ran the node command again -> `BROWSER_OK`.
1: ran `git status --porcelain` -> (no output)
2: ran the patch of section 9A -> `PATCHED`
3: ran `git status --porcelain` -> ` M tracker/tests/tracker-safety-view.test.js`
4: ran `cd tracker && node tests/tracker-safety-view.test.js > view-run.log 2>&1; cd ..` then `grep -E "^(not )?ok|^# (pass|fail)" tracker/view-run.log | cut -c1-60` -> 
```
ok 1 - TR-D2 at 1440: opening, folding, filtering and findin
ok 2 - TR-D2 at 360: opening, folding, filtering and finding
ok 3 - TR-D2 navigation at 1440: the rail, the bottom bar, t
ok 4 - TR-D2 navigation at 701: the rail, the bottom bar, th
ok 5 - TR-D2 navigation at 360: the rail, the bottom bar, th
ok 6 - TR-D2 control: a real tick does change the stored sav
# pass 6
# fail 0
```
then `rm tracker/view-run.log`.
5: ran `cp` + `sed -i` on the broken copy, then `grep -c "NAV-MARK" tracker/tests/tracker-safety-view-broken.test.js` -> `0`; ran the broken copy then `grep -E "^(not )?ok|^# (pass|fail)" tracker/broken-run.log | cut -c1-60` -> 
```
ok 1 - TR-D2 at 1440: opening, folding, filtering and findin
ok 2 - TR-D2 at 360: opening, folding, filtering and finding
not ok 3 - TR-D2 navigation at 1440: the rail, the bottom ba
not ok 4 - TR-D2 navigation at 701: the rail, the bottom bar
not ok 5 - TR-D2 navigation at 360: the rail, the bottom bar
ok 6 - TR-D2 control: a real tick does change the stored sav
# pass 3
# fail 3
```
then `grep -c "the stored save is identical" tracker/broken-run.log` -> `3`; then `rm tracker/broken-run.log tracker/tests/tracker-safety-view-broken.test.js`.
6: ran `git status --porcelain` -> ` M tracker/tests/tracker-safety-view.test.js`
7: ran `npm run build > build.log 2>&1; echo "exit $?"; rm build.log; git status --porcelain` -> 
```
exit 0
 M tracker/tests/tracker-safety-view.test.js
```
8: `git status --porcelain` listed no picture; nothing to restore.
## Acceptance
1. `git status --porcelain` -> ` M tracker/tests/tracker-safety-view.test.js`
2. `grep -c "TR-D2 navigation at" tracker/tests/tracker-safety-view.test.js` -> `1`; `grep -c "NAV-MARK" tracker/tests/tracker-safety-view.test.js` -> `1`
3. `git diff --name-only -- tracker/src tracker/dist tracker/site package.json tracker/command-center crafting .github .claude` -> (no output)
4. `git diff --stat | tail -1` -> ` 1 file changed, 49 insertions(+)`
## Self-check
- [x] Step 0c ran (`BROWSER_OK`).
- [x] Step 0 printed `BASE_OK`; step 2 printed `PATCHED`.
- [x] Step 4 showed `# pass 6` and `# fail 0`.
- [x] Step 5 showed the broken copy failing 3 and passing 3, and the copy was deleted.
- [x] Step 7 gave `exit 0` and no built file changed.
- [x] Only the test file is in the commit; no picture, log or `package-lock.json`.
- [x] No personal data, key or token.
## Cannot meet
none
## Notes
The first browser launch in step 0c failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`; after `npx playwright install --with-deps chromium` (exit 0) the browser started and printed `BROWSER_OK`. The re-run rule did not apply: the work commit was not in `git log --format=%s -n 10`.
