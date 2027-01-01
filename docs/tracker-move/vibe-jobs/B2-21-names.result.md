# Result: B2-21
Status: DONE
Head commit: 7ef19bbb159172649fb3f42c15e8b571558b096d
Files changed:
package.json
tracker/dist/eveniunt-tracker.html
tracker/site/index.html
tracker/site/sw.js
tracker/src/app/tracker.css
tracker/src/app/ui.js
tracker/tests/tracker-names.test.js
docs/tracker-move/vibe-jobs/B2-21-names.result.md
## Steps
0: ran `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 0a2669695aa506a039ce107161dab37b128a3a6a HEAD && echo BASE_OK` ->
```text
Your branch is up to date with 'origin/claude/tracker-build-2b'.
Already up to date.
BASE_OK
```
0b: ran `npm ci` ->
```text
added 2 packages, and audited 3 packages in 1s

found 0 vulnerabilities
```
0b: ran `npx playwright install chromium` -> exit 0; final output line:
```text
Chrome Headless Shell 153.0.8010.12 (playwright chromium_headless_shell-1243) downloaded to <private-path>
```
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` ->
```text
BROWSER_OK
```
1: ran `git status --porcelain` -> no output.
2: created `tracker/tests/tracker-names.test.js` with exactly section 9A -> byte comparison printed `TEST_FILE_MATCH`.
3: ran `cd tracker && node tests/tracker-names.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70` ->
```text
not ok 1 - on a phone every list title is whole
not ok 2 - a row has its patch under its name, on a computer and on a 
not ok 3 - on a phone each chapter says whose figures it shows, and fo
not ok 4 - the Overview and the search page say it too
# pass 0
# fail 4
```
4: ran the whole section 9B block from `python3 - <<'PYEOF'` through `PYEOF` ->
```text
PATCHED
```
5: ran `git status --porcelain | sort` ->
```text
 M package.json
 M tracker/src/app/tracker.css
 M tracker/src/app/ui.js
?? tracker/tests/tracker-names.test.js
```
6: ran `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250` ->
```text
exit 1
DIFFERENT: <repository-root>/tracker/dist/eveniunt-tracker.html, <repository-root>/tracker/site/sw.js, <repository-root>/tracker/s
```
6: ran `npm run build > build2.log 2>&1; echo "exit $?"` ->
```text
exit 0
```
7: ran `cd tracker && node tests/tracker-names.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70` ->
```text
ok 1 - on a phone every list title is whole
ok 2 - a row has its patch under its name, on a computer and on a phon
ok 3 - on a phone each chapter says whose figures it shows, and follow
ok 4 - the Overview and the search page say it too
# pass 4
# fail 0
```
8: ran `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..` ->
```text
exit 0
```
8: ran `tail -1 tracker/c245.log` ->
```text
1/1 passed; evidence/checks-only.json written
```
9: ran the specified `node --test` command with all 27 Tracker browser test files, then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120` ->
```text
# tests 210
# pass 210
# fail 0
```
10: ran `git status --porcelain | sort` ->
```text
 M package.json
 M tracker/dist/eveniunt-tracker.html
 M tracker/site/index.html
 M tracker/site/sw.js
 M tracker/src/app/tracker.css
 M tracker/src/app/ui.js
?? tracker/tests/tracker-names.test.js
```
## Acceptance
1: `git status --porcelain | sort` ->
```text
 M package.json
 M tracker/dist/eveniunt-tracker.html
 M tracker/site/index.html
 M tracker/site/sw.js
 M tracker/src/app/tracker.css
 M tracker/src/app/ui.js
?? tracker/tests/tracker-names.test.js
```
2: `grep -c "function whoHtml" tracker/src/app/ui.js` ->
```text
1
```
3: `grep -c "tracker-names.test.js" package.json` ->
```text
1
```
4: `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5: `npm run build > /dev/null 2>&1; echo $?` ->
```text
0
```
5: `git status --porcelain | sort` ->
```text
 M package.json
 M tracker/dist/eveniunt-tracker.html
 M tracker/site/index.html
 M tracker/site/sw.js
 M tracker/src/app/tracker.css
 M tracker/src/app/ui.js
?? tracker/tests/tracker-names.test.js
```
## Self-check
- [x] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [x] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [x] Step 3 showed `# pass 0` and `# fail 4` before the change.
- [x] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [x] Step 7 showed `# pass 4` and `# fail 0`.
- [x] Step 8 showed `1/1 passed`.
- [x] Step 9 showed `# tests 210`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [x] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [x] No personal data, key or token.
## Cannot meet
none
## Notes
The first browser launch reported the documented missing shared-library error; `npx playwright install --with-deps chromium` exited 0 and the repeated check printed `BROWSER_OK`. Local cache paths are redacted. The section 9A test file was verified byte-identical to the brief.
