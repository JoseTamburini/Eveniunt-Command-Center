# Result: B2-01

Status: DONE

Head commit: 4046834b1a0979b7eee60b10797c55b45f207829

Files changed:
tracker/tests/tracker-safety-focus.test.js

## Steps

0: ran `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor 9f549c8f7a1619b6831544a159c652db3e3ae8f6 HEAD && echo BASE_OK` -> the first attempt failed because the clone was shallow; after `git fetch --unshallow --no-tags origin` and running it again the output ended with:
```
BASE_OK
```

0b: ran `npm ci` -> `added 2 packages, and audited 3 packages in 1s` / `found 0 vulnerabilities` (exit code 0). `ls node_modules/playwright/package.json` -> `node_modules/playwright/package.json`. Then `npx playwright install chromium` -> exit code 0, `Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243`. `git status --porcelain` printed nothing, so `package-lock.json` was not touched.

0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> the first attempt failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`; after `npx playwright install --with-deps chromium` (exit code 0) the same command printed:
```
BROWSER_OK
```

1: ran `git status --porcelain` -> no output.

2: created `tracker/tests/tracker-safety-focus.test.js` with exactly the code of section 9A.

3: ran `cd tracker && node tests/tracker-safety-focus.test.js > focus-run.log 2>&1; cd ..` then `grep -E "^(not )?ok|^# (pass|fail)" tracker/focus-run.log | cut -c1-90` ->
```
not ok 1 - TR-D3 at 1440: a level field being typed in keeps its cursor and text when anot
not ok 2 - TR-D3 at 1440: the find box keeps its cursor and text when another window saves
not ok 3 - TR-D3 at 360: a level field being typed in keeps its cursor and text when anoth
not ok 4 - TR-D3 at 360: the find box keeps its cursor and text when another window saves
# pass 0
# fail 4
```

4: ran `grep -c "the cursor is still in the same level field" tracker/focus-run.log` -> `2`, then `grep -c "the cursor is still in the find box with its text" tracker/focus-run.log` -> `2`.

5: ran step 3's command once more and `grep -E "^# (pass|fail)" tracker/focus-run.log` ->
```
# pass 0
# fail 4
```

6: ran `rm tracker/focus-run.log` and `git status --porcelain` -> `?? tracker/tests/tracker-safety-focus.test.js`.

## Acceptance

`ls tracker/focus-run.log 2>&1 | grep -c "No such file"` -> `1`

`git diff --name-only` -> no output

`git status --porcelain` -> `?? tracker/tests/tracker-safety-focus.test.js` (run before the result file was created)

`grep -c "^test(" tracker/tests/tracker-safety-focus.test.js` -> `0` and `grep -c "  test('TR-D3" tracker/tests/tracker-safety-focus.test.js` -> `2`

## Self-check

- [x] Step 0c ran (`BROWSER_OK`). The browser started after `npx playwright install --with-deps chromium`.
- [x] Step 0 printed `BASE_OK` (after the one unshallow fetch the brief allows).
- [x] The test file is the code of section 9A, byte for byte.
- [x] Step 3 showed four `not ok` lines, `# pass 0`, `# fail 4`.
- [x] Step 4 printed `2` and `2`; step 5 showed `# fail 4` again.
- [x] `package.json` is unchanged; only the test file and the result file are in the commits.
- [x] No personal data, key or token.

## Cannot meet

none

## Notes

Step 0 failed on the first attempt only because the clone was shallow, which section 3 of the brief anticipates: the single `git fetch --unshallow --no-tags origin` it allows was run once and the check then printed `BASE_OK`.

Step 0c failed on the first attempt with the shared-library error the brief names for this sandbox; `npx playwright install --with-deps chromium` was run once (exit code 0) and the launch check then printed `BROWSER_OK`. No proxy or network workaround was used and no credential was written anywhere.

All four tests fail on today's build for the stated reason: two failures on "the cursor is still in the same level field" and two on "the cursor is still in the find box with its text". The log was deleted, `package.json` and `tracker/src/` are untouched, and nothing was merged, forced, or pushed to `main`.
