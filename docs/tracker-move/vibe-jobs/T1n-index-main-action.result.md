# Result: T1n
Status: DONE
Head commit: 861c5375a24ea3918bb9a3dc64a4ae84700d3079
Files changed: docs/tracker-move/tools/ (2 files: pages-options-index.mjs, notes.mjs); docs/tracker-move/mockups/ (2 files: tracker-mock.css, phone-index.html); docs/tracker-move/pictures/ (5 files: measures.json, notes.md, phone-index-1440-default-light.png, phone-index-1024-default-light.png, phone-index-360-azure-dragoon-dark.png). 9 files in total.

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor d4330b75ab8a765fee453db8f723178cae0d34db HEAD && echo BASE_OK` -> Switched to a new branch 'claude/tracker-look-b'
branch 'claude/tracker-look-b' set up to track 'origin/claude/tracker-look-b'.
 * [new branch]      cosmic-review/ASG-20261215-cosmic-targeted-acceptance-vibe-work-005 -> origin/cosmic-review/ASG-20261215-cosmic-targeted-acceptance-vibe-work-005
 * [new branch]      vibe/stress-test-format -> origin/vibe/stress-test-format
Already up to date.
BASE_OK

0b: ran `npm ci` -> NPM_CI_EXIT=0, and `ls node_modules/playwright/package.json` -> node_modules/playwright/package.json. Then ran `npx playwright install chromium` -> PW_INSTALL_EXIT=0, "Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243". `git status --porcelain` listed no package-lock.json change.

0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> first attempt failed with `<launched> pid=657
[pid=657][err] /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell: error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory
  - [pid=657] <gracefully close start>
  - [pid=657] <kill>
  - [pid=657] <will force kill>`. The brief's shared-libraries case applied, so I ran `npx playwright install --with-deps chromium` -> WITHDeps_EXIT=0 (system packages installed, xvfb and libgl1 among the last), then ran the node command again -> BROWSER_OK

1: ran `git status --porcelain` -> (no output)

2: ran `grep -c "inner, main) {" docs/tracker-move/tools/pages-options-index.mjs` -> 1

3: ran `grep -c "main ? 'ol-btn-p'" docs/tracker-move/tools/pages-options-index.mjs` -> 1

4: ran `grep -c "indexInner, true)" docs/tracker-move/tools/pages-options-index.mjs` -> 1; ran `node --check docs/tracker-move/tools/pages-options-index.mjs` -> (no output)

5: ran `cat >> docs/tracker-move/mockups/tracker-mock.css <<'EOF'` with an empty first line, then `git diff --stat docs/tracker-move/mockups/tracker-mock.css` ->  docs/tracker-move/mockups/tracker-mock.css | 3 +++
 1 file changed, 3 insertions(+)

6: ran `node docs/tracker-move/tools/make-mock.mjs` -> wrote parts.html
wrote overview.html
wrote section.html
wrote section-open.html
wrote section-8.html
wrote section-8-mid.html
wrote section-8-phone.html
wrote levels.html
wrote search.html
wrote options.html
wrote phone-index.html
wrote empty.html
wrote setup.html
wrote settings.html
wrote settings-file.html
wrote conflict.html
make-mock: 16 pages
Then ran `grep -c 'ol-btn-p tr-close' docs/tracker-move/mockups/phone-index.html` -> 1, and `grep -c 'ol-btn-p tr-close' docs/tracker-move/mockups/settings.html docs/tracker-move/mockups/settings-file.html docs/tracker-move/mockups/conflict.html docs/tracker-move/mockups/setup.html` -> docs/tracker-move/mockups/settings.html:0
docs/tracker-move/mockups/settings-file.html:0
docs/tracker-move/mockups/conflict.html:0
docs/tracker-move/mockups/setup.html:0

7: ran `node docs/tracker-move/tools/verify.mjs <the 16 pages> --widths=1440,1024,720,360` -> OK parts 1440
OK parts 1024
OK parts 720
OK parts 360
verify: 64 OK, 0 FAIL
The run printed 64 `OK` lines.

8: ran `node docs/tracker-move/tools/shoot.mjs` -> shot settings-file-360-azure-dragoon-dark
shot conflict-1440-default-light
shot conflict-360-azure-dragoon-dark
shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll
The run printed 33 lines starting `shot `.

9: ran `grep -c "Standing out too: the phone-index" docs/tracker-move/tools/notes.mjs` -> 1; replaced that line; `git diff --stat docs/tracker-move/tools/notes.mjs` ->  docs/tracker-move/tools/notes.mjs | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-); ran `node docs/tracker-move/tools/notes.mjs` -> notes: 33 pictures, 0 without a sentence, 14 hand-back lines

## Acceptance
1. `git diff --name-only` ->
docs/tracker-move/mockups/phone-index.html
docs/tracker-move/mockups/tracker-mock.css
docs/tracker-move/pictures/measures.json
docs/tracker-move/pictures/notes.md
docs/tracker-move/pictures/phone-index-1024-default-light.png
docs/tracker-move/pictures/phone-index-1440-default-light.png
docs/tracker-move/pictures/phone-index-360-azure-dragoon-dark.png
docs/tracker-move/tools/notes.mjs
docs/tracker-move/tools/pages-options-index.mjs

2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1n-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1n-a.txt -` -> (no output)

3. `grep -c 'T1n: the Index sheet' docs/tracker-move/mockups/tracker-mock.css` -> 1

4. `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)"` -> 33

## Self-check
- [x] Step 0c ran. The browser did start, so no browser step was written as NOT RUN and the status is DONE: the first launch failed with `error while loading shared libraries`, `npx playwright install --with-deps chromium` installed the system libraries, and the second launch printed `BROWSER_OK`.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] Only the edits of steps 2 to 5 and 9 were made.
- [x] Steps 6 to 9 and acceptance 1 to 4 gave exactly the expected output.
- [x] No picture was opened. Only allowed paths changed. No personal data, key or token was written.

## Cannot meet
none

## Notes
The first browser launch failed for exactly the reason the brief names: the system shared libraries were missing (`libglib-2.0.so.0`). I ran `npx playwright install --with-deps chromium`, which installed them and exited 0; the same node command then printed `BROWSER_OK`, so steps 6 to 9 and acceptance 2 and 4 all ran for real. `npm ci` left no tracked change, so no `git checkout package-lock.json` was needed. The `grep -c` over the four other window pages exits 1 because no line matches, which is the expected four `:0` lines; the pages themselves were regenerated and are unchanged apart from `phone-index.html`. The CSS block begins with an empty line and appends three lines at the end of the file, with no duplicate rule added elsewhere.
