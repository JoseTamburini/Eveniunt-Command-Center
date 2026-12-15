# Result: T1m
Status: ESCALATE
Head commit: none (escalated at step 6; no work commit was made)
Files changed: 1 file, docs/tracker-move/vibe-jobs/T1m-phone-height.result.md (this result file only; the changes of steps 2 to 6 were undone so that the branch is left clean for the next run)
## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 2aec57bbe740c3983127bb128e92e7c80abd3b10 HEAD && echo BASE_OK` -> `BASE_OK`
0b: ran `npm ci` -> exit code 0; ran `ls node_modules/playwright/package.json` -> `node_modules/playwright/package.json`; ran `npx playwright install chromium` -> exit code 0, `Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243`. `git status --porcelain` listed no `package-lock.json`.
0c: first run of `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`. Ran `npx playwright install --with-deps chromium` -> exit code 0. Second run of the node command -> `BROWSER_OK`
1: ran `git status --porcelain` -> no output
2: ran `cat >> docs/tracker-move/mockups/tracker-mock.css <<'EOF'` with the block of section 9, starting with an empty line -> `git diff --stat` -> ` docs/tracker-move/mockups/tracker-mock.css | 8 ++++++++` / ` 1 file changed, 8 insertions(+)`
3: ran `node docs/tracker-move/tools/make-mock.mjs` -> `wrote setup.html` / `wrote settings.html` / `wrote settings-file.html` / `wrote conflict.html` / `make-mock: 16 pages`
4: ran `node docs/tracker-move/tools/verify.mjs overview section section-open section-8 section-8-mid section-8-phone levels search options phone-index empty setup settings settings-file conflict parts --widths=1440,1024,720,360` -> `OK parts 1440` / `OK parts 1024` / `OK parts 720` / `OK parts 360` / `verify: 64 OK, 0 FAIL`
5: ran `node docs/tracker-move/tools/shoot.mjs` -> `shot settings-file-1440-default-light` / `shot settings-file-360-azure-dragoon-dark` / `shot conflict-1440-default-light` / `shot conflict-360-azure-dragoon-dark` / `shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll`
6: ran `node -e "const m=require('./docs/tracker-move/pictures/measures.json');for(const k of Object.keys(m))if(/-(360|390)-/.test(k))console.log(k,'first-row',m[k].firstRowFromHeader,'rows',m[k].rowsInView)"` -> the whole output, 15 lines, not the 12 lines the brief expects, so the run stopped here:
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
## Acceptance
Not run: acceptance 1 to 4 come after steps 7 and 8, and the run stopped at step 6.
## Self-check
- [x] Step 0c ran. The browser started; no step is NOT RUN.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] The block was appended exactly; `notes.mjs` was not touched.
- [ ] Steps 3 to 8 and acceptance 1 to 4 gave exactly the expected output. Steps 3, 4 and 5 did; step 6 gave 15 lines instead of 12; steps 7, 8 and acceptance 1 to 4 did not run.
- [x] No picture was opened. No personal data, key or token was written.
## Cannot meet
Step 6: the brief expects 12 lines and the command prints 15.
## Notes
The 15 lines are not caused by the work. `docs/tracker-move/pictures/measures.json` has the same 33 keys before and after step 5, and 15 of them contain `-360-` or `-390-`: 14 pages at 360 px plus `section-8-phone-390-azure-dragoon-dark`. That matches the 33 pictures of step 5 and the 33 keys of acceptance 4, so with the picture set this repository has, the command of step 6 cannot print 12 lines. The earlier brief T1k used the same tool with all widths and expected 33 lines, so `12` looks like a stale figure in the brief. On the limit itself the block works: at 360 px the first rows are 197 to 258 px under the header, all at or under the 273 px limit (two pages have no first row; `setup` and `empty` measure `null`). I did not add rules, did not edit the tools, and did not guess a fix. I undid the changes of steps 2 to 6 with `git restore --source=HEAD -- docs/tracker-move/mockups docs/tracker-move/pictures` so that `git status --porcelain` is empty for the next run; steps 2 to 6 can be repeated in about two minutes once the brief is corrected. The tools left no file outside the allowed paths, and `npm ci` changed no tracked file.
