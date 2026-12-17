# Result: B1b
Status: DONE
Head commit: 1f3cb6e5105eb3e27402a488584a06a61fb5e039
Files changed: package.json
Files changed: tracker/tests/fixtures/make-tr-d1.js
Files changed: tracker/tests/fixtures/tr-d1-backup.json
Files changed: tracker/tests/tracker-safety.test.js
## Steps
0: ran `git merge-base --is-ancestor 2c0ad838ef4ad6544a00a561265d5bbfa22aaf3b HEAD && echo BASE_OK` ->
```
BASE_OK
rc=0
ea4f282 B1b job: safety test TR-D1
2c0ad83 Build plan 1: decision and facts from B1a
7b4fa79 B1a: record the result
```
0b: ran `npm ci` -> exit 0, and `ls node_modules/playwright/package.json` -> `node_modules/playwright/package.json`; `git status --porcelain` was empty afterwards (package-lock.json unchanged). Ran `npx playwright install chromium` -> exit 0, last lines:
```
|■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■| 100% of 114.3 MiB
Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243
```
0c: first run of `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`. Ran `npx playwright install --with-deps chromium` -> exit 0, last lines:
```
Setting up x11-xkb-utils (7.7+9) ...
Setting up libgl1:amd64 (1.7.0-1+b2) ...
Setting up xserver-common (2:21.1.16-1.3+deb13u4) ...
Setting up xvfb (2:21.1.16-1.3+deb13u4) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
```
Then the same node command again -> `BROWSER_OK`
1: ran `git status --porcelain` -> no output
2: created `tracker/tests/fixtures/make-tr-d1.js` with the code of section 9A
3: ran `node tracker/tests/fixtures/make-tr-d1.js` ->
```
wrote tr-d1-backup.json
```
`wc -c tracker/tests/fixtures/tr-d1-backup.json` -> `618 tracker/tests/fixtures/tr-d1-backup.json`
`grep -c '"links":false' tracker/tests/fixtures/tr-d1-backup.json` -> `1`
4: created `tracker/tests/tracker-safety.test.js` with the code of section 9B
5: ran `node tracker/tests/tracker-safety.test.js 2>&1 | grep -E "^# (tests|pass|fail)"` ->
```
# tests 3
# pass 3
# fail 0
```
6: replaced `node tests/one-look.test.js && cd ../crafting` by `node tests/one-look.test.js && node tests/tracker-safety.test.js && cd ../crafting` in `package.json`; `grep -c "tracker-safety.test.js" package.json` -> `1`; `git diff --numstat package.json` -> `1	1	package.json`
7: ran `cp tracker/tests/fixtures/tr-d1-backup.json /tmp/tr-d1-backup.keep && sed -i 's/"links":false/"links":true/' tracker/tests/fixtures/tr-d1-backup.json && node tracker/tests/tracker-safety.test.js 2>&1 | grep -E "^# (pass|fail)"; cp /tmp/tr-d1-backup.keep tracker/tests/fixtures/tr-d1-backup.json` ->
```
# pass 1
# fail 2
```
`grep -c '"links":false' tracker/tests/fixtures/tr-d1-backup.json` -> `1` (fixture restored)
8: ran `npm run test:unit > /tmp/unit.log 2>&1; echo "exit $?"; grep -c "TR-D1" /tmp/unit.log` ->
```
exit 0
6
```
9: ran `git status --porcelain` ->
```
 M package.json
?? tracker/tests/fixtures/make-tr-d1.js
?? tracker/tests/fixtures/tr-d1-backup.json
?? tracker/tests/tracker-safety.test.js
```
## Acceptance
1. `node tracker/tests/tracker-safety.test.js 2>&1 | grep -E "^# (tests|pass|fail)"` ->
```
# tests 3
# pass 3
# fail 0
```
2. `node tracker/tests/fixtures/make-tr-d1.js && node tracker/tests/tracker-safety.test.js 2>&1 | grep -E "^# (pass|fail)"` ->
```
wrote tr-d1-backup.json
# pass 3
# fail 0
```
3. `git diff --name-only` ->
```
package.json
```
4. `git status --porcelain | grep -c '??'` -> `3`
## Self-check
- [x] Step 0c ran. If the browser did not start, nothing in this job needs it; say so. (The browser did start: `BROWSER_OK`.)
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] The two code files are the code of section 9, byte for byte.
- [x] Step 7 showed at least one failure and the fixture was restored.
- [x] `npm run test:unit` exited 0.
- [x] Only the allowed paths changed. No personal data, key or token.
## Cannot meet
none
## Notes
Chromium needed the system libraries, as section 0c allows: `npx playwright install --with-deps chromium` was run once (exit 0) and the browser started afterwards. No proxy, relay or network workaround was used. `npm ci` left `package-lock.json` unchanged, so no restore was needed. The fixture generator was run again by acceptance step 2 and its output still passes; the trackable state after the acceptance run is the four expected entries only.
