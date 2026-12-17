# Result: B1e
Status: DONE
Head commit: 65133c34d8a3f8879fb4d25c995135e62b9a8787
Files changed: tracker/tests/tracker-gameorder.test.js
docs/tracker-move/vibe-jobs/B1e-tr-g.result.md

## Steps
0: ran `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor 3051481d5620f472b5b04e747d4c7a1d6fbae7e3 HEAD && echo BASE_OK` -> 
From https://github.com/JoseTamburini/Eveniunt-Command-Center
 * branch            claude/tracker-build-1 -> FETCH_HEAD
Switched to a new branch 'claude/tracker-build-1'
branch 'claude/tracker-build-1' set up to track 'origin/claude/tracker-build-1'.
 * [new branch]      cosmic-review/ASG-20261215-cosmic-targeted-acceptance-vibe-work-005 -> origin/cosmic-review/ASG-20261215-cosmic-targeted-acceptance-vibe-work-005
 * [new branch]      vibe/stress-test-format -> origin/vibe/stress-test-format
Already up to date.
BASE_OK

0b: ran `npm ci` -> 
added 2 packages, and audited 3 packages in 1s

found 0 vulnerabilities
npm notice
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
0b: ran `ls node_modules/playwright/package.json` -> `node_modules/playwright/package.json`; ran `npx playwright install chromium` -> exit code 0, last line `Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243`. `git status --porcelain` was empty afterwards (`package-lock.json` unchanged, so no `git checkout` was needed).

0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> exit code 1, `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`. Then ran `npx playwright install --with-deps chromium` -> exit code 0, last 8 lines:
Setting up libxmu6:amd64 (2:1.1.3-3+b4) ...
Setting up libgbm1:amd64 (25.0.7-2+deb13u1) ...
Setting up libgl1-mesa-dri:amd64 (25.0.7-2+deb13u1) ...
Setting up libxaw7:amd64 (2:1.0.16-1) ...
Setting up libglx-mesa0:amd64 (25.0.7-2+deb13u1) ...
Setting up libglx0:amd64 (1.7.0-1+b2) ...
Setting up x11-xkb-utils (7.7+9) ...
Setting up libgl1:amd64 (1.7.0-1+b2) ...
0c: ran the node command again -> `BROWSER_OK` (exit code 0).

1: ran `git status --porcelain` -> no output.

2: created `tracker/tests/tracker-gameorder.test.js` with the code of section 9A. `diff` of the section 9A code block taken from this brief against the created file -> no output (`BYTE_IDENTICAL`).

3: ran `cd tracker && node tests/tracker-gameorder.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-90; cd ..` ->
not ok 1 - TR-G1 a save with gameOrder true keeps it when checked; a missing one reads as 
not ok 2 - TR-G1 the switch survives a backup file written and read back
not ok 3 - TR-G2 a change made on one side only is taken, in either direction
not ok 4 - TR-G2 both sides turning it on is no conflict
not ok 5 - TR-G2 a copy from an older build (no gameOrder key) against a new change: asked
ok 6 - TR-G4 an older build checking a save with gameOrder true loses only that switch
# pass 1
# fail 5

4: ran `rm -rf /tmp/g1 && mkdir -p /tmp/g1/tests /tmp/g1/data /tmp/g1/src && cp -r tracker/src/core /tmp/g1/src/core && cp tracker/data/tracker-data.json /tmp/g1/data/ && cp tracker/tests/tracker-gameorder.test.js /tmp/g1/tests/` -> no output (an `echo STEP4_DONE` marker appended to the same command printed `STEP4_DONE`).

5: ran the two `sed -i` commands of the brief on `/tmp/g1/src/core/model.js` and `/tmp/g1/src/core/merge.js` -> no output. Then `grep -c "gameOrder: s.gameOrder === true" /tmp/g1/src/core/model.js` -> `1` and `grep -c "'gold', 'gameOrder'" /tmp/g1/src/core/merge.js` -> `1`.

6: ran `cd /tmp/g1 && node tests/tracker-gameorder.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-90; cd -` ->
ok 1 - TR-G1 a save with gameOrder true keeps it when checked; a missing one reads as fals
ok 2 - TR-G1 the switch survives a backup file written and read back
ok 3 - TR-G2 a change made on one side only is taken, in either direction
ok 4 - TR-G2 both sides turning it on is no conflict
ok 5 - TR-G2 a copy from an older build (no gameOrder key) against a new change: asked, an
ok 6 - TR-G4 an older build checking a save with gameOrder true loses only that switch
# pass 6
# fail 0

7: ran `git status --porcelain` -> `?? tracker/tests/tracker-gameorder.test.js`; ran `git diff --stat -- tracker/src package.json | wc -l` -> `0`.

8: ran `rm -rf /tmp/g1` -> no output.

## Acceptance
`cd tracker && node tests/tracker-gameorder.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; cd ..` -> `# tests 6`, `# pass 1`, `# fail 5`
`git diff --name-only` -> no output
`git status --porcelain | grep -c '??'` -> `1`

## Self-check
- [x] Step 0 printed `BASE_OK`. Steps 0b and 0c ran. 0c first failed on missing system libraries; `npx playwright install --with-deps chromium` installed them and the command then printed `BROWSER_OK` (this job needs no browser anyway).
- [x] The test file is the code of section 9A, byte for byte (`diff` against the section 9A block of this brief: no output).
- [x] Step 3 printed 5 `not ok` and 1 `ok` (on today's code).
- [x] Step 6 printed 6 `ok` (on the scratch copy with the fix).
- [x] `tracker/src/` and `package.json` are unchanged (`git diff --stat -- tracker/src package.json | wc -l` -> `0`). No personal data, key or token.

## Cannot meet
none

## Notes
The test file is not added to `package.json`, on purpose: it fails 5 of 6 on today's code and would break `npm run test:unit` until the two-line fix lands in the next job. `npm ci` did not touch any tracked file, so `package-lock.json` needed no restore. The scratch tree `/tmp/g1` was deleted after step 6, and the only changes in the branch are this test file and this result file. In step 4 an `echo STEP4_DONE` marker was appended to the brief's command to confirm it finished; it changed nothing else.
