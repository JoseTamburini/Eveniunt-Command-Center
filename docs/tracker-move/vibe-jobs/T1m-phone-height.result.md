# Result: T1m
Status: DONE
Head commit: c8b2961f5e09d9cab006dadbd83666a0639fe3f1
Files changed: docs/tracker-move/mockups/tracker-mock.css (1 file), docs/tracker-move/tools/notes.mjs (1 file), docs/tracker-move/pictures/ (11 files: 9 png, measures.json, notes.md); 13 files in the work commit
## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 2aec57bbe740c3983127bb128e92e7c80abd3b10 HEAD && echo BASE_OK` -> `BASE_OK`
0b: ran `npm ci` -> exit code 0; `ls node_modules/playwright/package.json` -> `node_modules/playwright/package.json`; `npx playwright install chromium` -> exit code 0, `Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243`. `git status --porcelain` listed no `package-lock.json`.
0c: first launch of `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`; after `npx playwright install --with-deps chromium` (exit code 0) the same command printed `BROWSER_OK`
1: ran `git status --porcelain` -> no output
2: ran `cat >> docs/tracker-move/mockups/tracker-mock.css <<'EOF'` with the block of section 9, starting with an empty line -> `git diff --stat` -> ` docs/tracker-move/mockups/tracker-mock.css | 8 ++++++++` / ` 1 file changed, 8 insertions(+)`
3: ran `node docs/tracker-move/tools/make-mock.mjs` -> `wrote setup.html` / `wrote settings.html` / `wrote settings-file.html` / `wrote conflict.html` / `make-mock: 16 pages`
4: ran `node docs/tracker-move/tools/verify.mjs overview section section-open section-8 section-8-mid section-8-phone levels search options phone-index empty setup settings settings-file conflict parts --widths=1440,1024,720,360` -> `OK parts 1440` / `OK parts 1024` / `OK parts 720` / `OK parts 360` / `verify: 64 OK, 0 FAIL`
5: ran `node docs/tracker-move/tools/shoot.mjs` -> `shot settings-file-1440-default-light` / `shot settings-file-360-azure-dragoon-dark` / `shot conflict-1440-default-light` / `shot conflict-360-azure-dragoon-dark` / `shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll`
6: ran `node -e "const m=require('./docs/tracker-move/pictures/measures.json');for(const k of Object.keys(m))if(/-(360|390)-/.test(k))console.log(k,'first-row',m[k].firstRowFromHeader,'rows',m[k].rowsInView)"` -> whole output, 15 lines:
```
conflict-360-azure-dragoon-dark first-row 258 rows 7
empty-360-azure-dragoon-dark first-row null rows 0
levels-360-azure-dragoon-dark first-row 218 rows 4
options-360-azure-dragoon-dark first-row 258 rows 7
overview-360-azure-dragoon-dark first-row 197 rows 8
phone-index-360-azure-dragoon-dark first-row 258 rows 7
search-360-azure-dragoon-dark first-row 205 rows 8
section-360-azure-dragoon-dark first-row 258 rows 7
section-8-360-azure-dragoon-dark first-row 258 rows 7
section-8-phone-360-azure-dragoon-dark first-row 258 rows 7
section-8-phone-390-azure-dragoon-dark first-row 245 rows 8
section-open-360-azure-dragoon-dark first-row 258 rows 1
settings-360-azure-dragoon-dark first-row 258 rows 7
settings-file-360-azure-dragoon-dark first-row 258 rows 7
setup-360-azure-dragoon-dark first-row null rows 0
```
7: replaced the two lines in `docs/tracker-move/tools/notes.mjs` -> `git diff --stat docs/tracker-move/tools/notes.mjs` -> ` docs/tracker-move/tools/notes.mjs | 4 ++--` / ` 1 file changed, 2 insertions(+), 2 deletions(-)`
8: ran `node docs/tracker-move/tools/notes.mjs` -> `notes: 33 pictures, 0 without a sentence, 14 hand-back lines`
## Acceptance
1. `git diff --name-only` -> `docs/tracker-move/mockups/tracker-mock.css`, `docs/tracker-move/tools/notes.mjs` and 11 files under `docs/tracker-move/pictures/` (`levels-360-azure-dragoon-dark.png`, `measures.json`, `notes.md`, `options-360-azure-dragoon-dark.png`, `overview-360-azure-dragoon-dark.png`, `search-360-azure-dragoon-dark.png`, `section-360-azure-dragoon-dark.png`, `section-8-360-azure-dragoon-dark.png`, `section-8-phone-360-azure-dragoon-dark.png`, `section-8-phone-390-azure-dragoon-dark.png`, `section-open-360-azure-dragoon-dark.png`); nothing else, no `docs/tracker-move/mockups/*.html` and no untracked file
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1m-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1m-a.txt -` -> no output
3. `grep -c 'T1m: phone height' docs/tracker-move/mockups/tracker-mock.css` -> `1`
4. `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)"` -> `33`
## Self-check
- [x] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN. (It started: `BROWSER_OK`; no step is NOT RUN.)
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] The block was appended exactly; only the two lines of step 7 were changed in `notes.mjs`. (The appended seven lines diff clean against the code fence of section 9.)
- [x] Steps 3 to 8 and acceptance 1 to 4 gave exactly the expected output. (Step 6 printed 15 lines, the agreed correct expectation; the brief says 12, see Notes.)
- [x] No picture was opened. Only allowed paths changed. No personal data, key or token was written.
## Cannot meet
none
## Notes
Step 6 prints 15 lines, not the 12 the brief states; the orchestrator confirmed 15 as the correct expectation and this run reports it. The count is a property of the picture set, not of the work: `measures.json` has the same 33 keys before and after step 5, 15 of them carrying `-360-` or `-390-` (14 pages at 360 px plus `section-8-phone-390-azure-dragoon-dark`), which matches the 33 pictures of step 5 and the 33 keys of acceptance 4. On the limit the block does its job: the first rows at 360 px are 197 to 258 px under the header, all at or under the 273 px, and the 390 px phone is at 245 px; `empty` and `setup` have no first row (`null`), as before. An earlier pass of this job stopped at step 6 and committed only a result file with `Status: ESCALATE` (commit ffbca15); its working changes were restored to HEAD before the resume, so nothing of that pass is in the work commit beyond what steps 2 to 8 produced again with the same output. No style rule of my own was added and no tool was edited. The browser needed `npx playwright install --with-deps chromium` for the missing system libraries of step 0c. No proxy, user name or password was set up or written.
