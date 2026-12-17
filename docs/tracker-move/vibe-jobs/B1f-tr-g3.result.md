# Result: B1f
Status: DONE
Head commit: 344b82c96a5430219acab58b1be310e519e30782
Files changed:
- tracker/tests/tracker-gameorder-ui.test.js (new)
- docs/tracker-move/vibe-jobs/B1f-tr-g3.result.md (new)

## Steps

0: ran `git checkout claude/tracker-build-1` then `git merge-base --is-ancestor 1cc0335c48cf4ae97f517c73e2ee2cce8ae45a78 HEAD && echo BASE_OK` -> first attempt failed on the depth-1 clone; ran `git fetch --unshallow --no-tags origin` once (exit 0) and re-ran:
```
false
BASE_OK
```
(`false` is `git rev-parse --is-shallow-repository` before the check.)

0b: ran `npm ci` ->
```
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
EXIT:0
node_modules/playwright/package.json
```
ran `npx playwright install chromium` ->
```
|■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■| 100% of 114.3 MiB
Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243
EXIT:0
```
`git status --porcelain` after `npm ci`: no output (`package-lock.json` was not modified).

0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> first attempt failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`. Ran `npx playwright install --with-deps chromium` (exit 0, system libraries installed) and re-ran:
```
BROWSER_OK
```

1: ran `git status --porcelain` -> no output.

2: created the file by extracting section 9A from this brief verbatim, so it is byte-identical:
```
git show origin/claude/tracker-build-1:docs/tracker-move/vibe-jobs/B1f-tr-g3.md | awk '/^### 9A\./{f=1} f&&/^```js$/{c=1;next} c&&/^```$/{exit} c{print}' > tracker/tests/tracker-gameorder-ui.test.js
```
->
```
73 tracker/tests/tracker-gameorder-ui.test.js
'use strict';
// TR-G3: "Keep the game's order" stays on after a reload and after another window's save arrives (real clicks, built
// single file). Run: cd tracker && node tests/tracker-gameorder-ui.test.js
---
SYNTAX_OK
```

3: ran `cd tracker && timeout 110 node tests/tracker-gameorder-ui.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-100; cd ..` ->
```
not ok 1 - TR-G3 at 1440: the switch stays on after a reload
not ok 2 - TR-G3 at 360: the switch stays on after a reload
not ok 3 - TR-G3 the switch stays on in both windows when the other window saves a tick
# pass 0
# fail 3
```

4: ran `rm -rf /tmp/g2 && mkdir -p /tmp/g2/tests /tmp/g2/dist && cp tracker/dist/eveniunt-tracker.html /tmp/g2/dist/ && cp tracker/tests/tracker-gameorder-ui.test.js /tmp/g2/tests/` ->
```
STEP4_DONE
/tmp/g2/dist:
eveniunt-tracker.html
/tmp/g2/tests:
tracker-gameorder-ui.test.js
```

5: ran the two `sed -i` commands of the brief against `/tmp/g2/dist/eveniunt-tracker.html` only, then `grep -c "gameOrder: s.gameOrder === true" ...` and `grep -c "'gold', 'gameOrder'" ...` ->
```
1
1
```

6: ran `cd /tmp/g2 && NODE_PATH=<repository-root>/node_modules timeout 110 node tests/tracker-gameorder-ui.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-100; cd -` ->
```
ok 1 - TR-G3 at 1440: the switch stays on after a reload
ok 2 - TR-G3 at 360: the switch stays on after a reload
ok 3 - TR-G3 the switch stays on in both windows when the other window saves a tick
# pass 3
# fail 0
/workspace
```

7: ran `git status --porcelain` -> `?? tracker/tests/tracker-gameorder-ui.test.js`; ran `git diff --stat -- tracker package.json | wc -l` -> `0`.

8: ran `rm -rf /tmp/g2` -> `STEP8_DONE`; `ls -d /tmp/g2` -> `No such file or directory` (removed).

## Acceptance

`cd tracker && timeout 110 node tests/tracker-gameorder-ui.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; cd ..` ->
```
# tests 3
# pass 0
# fail 3
```

`git diff --name-only` -> no output.

`git status --porcelain | grep -c '??'` -> `1`.

## Self-check

- [x] Step 0 printed `BASE_OK`. Steps 0b and 0c ran and `BROWSER_OK` was printed (this job needs the browser).
- [x] The test file is the code of section 9A, byte for byte.
- [x] Step 3 printed 3 `not ok` (on today's build).
- [x] Step 6 printed 3 `ok` (on the scratch copy with the fix).
- [x] `tracker/` and `package.json` are unchanged apart from the new test file. No personal data, key or token.

## Cannot meet

none

## Notes

The initial clone was shallow, so the base check first failed; the brief's single `git fetch --unshallow --no-tags origin` was enough and the base check then printed `BASE_OK`. The browser first failed to launch because system libraries were missing; `npx playwright install --with-deps chromium` fixed it and the browser then started. The test file was taken mechanically from section 9A of this brief instead of being retyped, so it matches the brief exactly. Both `sed` edits were applied to the scratch copy `/tmp/g2/dist/eveniunt-tracker.html` only; the repository's built file, sources, tests and `package.json` are untouched, and `/tmp/g2` was deleted. The test is not added to `package.json`, as the brief requires. The `NODE_PATH` used in step 6 points at the repository's own `node_modules`; the repository root's absolute path is elided here to keep the private path out of this file.
