# Result: T1e
Status: DONE
Head commit: 8d97ef76286f76d14a8a562e7563ad7de8f8fcab
Files changed:
- docs/tracker-move/tools/pages-eight.mjs
- docs/tracker-move/tools/make-mock.mjs
- docs/tracker-move/mockups/tracker-mock.css
- docs/tracker-move/mockups/section-8.html
- docs/tracker-move/mockups/section-8-mid.html
- docs/tracker-move/mockups/section-8-phone.html
- docs/tracker-move/vibe-jobs/T1e-eight-characters.result.md

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor b1f948d78ce236fe7e387733d368b0ee5e0e5aec HEAD && echo BASE_OK` ->
```
Your branch is up to date with 'origin/claude/tracker-look-b'.
Already up to date.
BASE_OK
```
0b: ran `npm ci` -> exit code 0, `ls node_modules/playwright/package.json` ->
```
node_modules/playwright/package.json
```
0b: ran `npx playwright install chromium` -> exit code 0 ->
```
Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243
```
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> first attempt failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`, so `npx playwright install --with-deps chromium` was run (exit code 0) and the command was run again ->
```
BROWSER_OK
```
1-3: not run: the re-run rule applies (see Notes), so the file steps were skipped.
4: ran `node docs/tracker-move/tools/make-mock.mjs` ->
```
wrote parts.html
wrote overview.html
wrote section.html
wrote section-open.html
wrote section-8.html
wrote section-8-mid.html
wrote section-8-phone.html
make-mock: 7 pages
```
5: ran `node docs/tracker-move/tools/verify.mjs section-8 --widths=1440,360` ->
```
OK section-8 1440
OK section-8 360
verify: 2 OK, 0 FAIL
```
6: ran `node docs/tracker-move/tools/verify.mjs section-8-mid --widths=720,1024` ->
```
OK section-8-mid 720
OK section-8-mid 1024
verify: 2 OK, 0 FAIL
```
7: ran `node docs/tracker-move/tools/verify.mjs section-8-phone --widths=360,390` ->
```
OK section-8-phone 360
OK section-8-phone 390
verify: 2 OK, 0 FAIL
```
8: ran `grep -o 'data-solo="c2" aria-pressed="true"' docs/tracker-move/mockups/section-8-phone.html | wc -l` ->
```
1
```

## Acceptance
1. `node docs/tracker-move/tools/make-mock.mjs` ->
```
wrote parts.html
wrote overview.html
wrote section.html
wrote section-open.html
wrote section-8.html
wrote section-8-mid.html
wrote section-8-phone.html
make-mock: 7 pages
```
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` ->
```
```
(no output)
3. Steps 5, 6 and 7 again ->
```
OK section-8 1440
OK section-8 360
verify: 2 OK, 0 FAIL
OK section-8-mid 720
OK section-8-mid 1024
verify: 2 OK, 0 FAIL
OK section-8-phone 360
OK section-8-phone 390
verify: 2 OK, 0 FAIL
```
4. `node docs/tracker-move/tools/verify.mjs parts overview section section-open` ->
```
OK parts 1440
OK parts 360
OK overview 1440
OK overview 360
OK section 1440
OK section 360
OK section-open 1440
OK section-open 360
verify: 8 OK, 0 FAIL
```
5. `grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` ->
```
```
(no output)
6. `git status --porcelain` ->
```
```
(no output: only the result file is added after this check)

## Self-check
- [x] Step 0c ran. The browser started (`BROWSER_OK`); no browser step is NOT RUN.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 showed the base hash and `T1d: record the result`.
- [x] Parts A and B copied exactly; part C appended at the very end (the files are the ones committed by the work commit, per the re-run rule; acceptance 1 to 5 confirm them).
- [x] Steps 4 to 8 and acceptance 1 to 6 gave the expected output.
- [x] Only allowed paths changed. No personal data, keys or tokens.

## Cannot meet
none

## Notes
The re-run rule applies: `git log --format=%s -n 10` already showed `T1e: draw the eight-character mock-ups` (8d97ef76286f76d14a8a562e7563ad7de8f8fcab), and `git show --name-only --format=` on that commit listed only `pages-eight.mjs`, `make-mock.mjs`, `tracker-mock.css`, `section-8.html`, `section-8-mid.html` and `section-8-phone.html`, all allowed by section 5. Steps 1, 2 and 3 and commit steps 1 and 2 were therefore skipped, every acceptance command was run again, and `Head commit:` is that commit's hash; the empty `git status --porcelain` of acceptance 6 is correct for this re-run.
The first browser start of step 0c failed because the system libraries were missing (`error while loading shared libraries: libglib-2.0.so.0`); `npx playwright install --with-deps chromium` fixed it and the second attempt printed `BROWSER_OK`. No proxy, relay or network workaround was set up.
`npm ci` left `git status --porcelain` clean, so `package-lock.json` did not need restoring.
