# Result: T1k
Status: DONE
Head commit: 9b9dc021a23ec7e26c975f61e4ebad94f17a4c4f
Files changed: `docs/tracker-move/mockups/` 1 file (tracker-mock.css), `docs/tracker-move/pictures/` 21 files (20 PNG + measures.json)

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 848c7fe205d4aac4f419080991640df46e875575 HEAD && echo BASE_OK` -> `BASE_OK`
0b: ran `npm ci` -> exit code 0; `ls node_modules/playwright/package.json` -> `node_modules/playwright/package.json`; `npx playwright install chromium` -> exit code 0 -> last 5 lines:
```
npm notice
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> first attempt failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`; ran `npx playwright install --with-deps chromium` -> exit code 0; re-ran the node command -> `BROWSER_OK`
1: ran `git status --porcelain` -> no output (clean working tree)
2: ran `cat >> docs/tracker-move/mockups/tracker-mock.css <<'EOF'` with the section 9 block -> `git diff --stat`:
```
 docs/tracker-move/mockups/tracker-mock.css | 24 ++++++++++++++++++++++++
 1 file changed, 24 insertions(+)
```
3: ran `node docs/tracker-move/tools/make-mock.mjs` -> last 5 lines:
```
wrote setup.html
wrote settings.html
wrote settings-file.html
wrote conflict.html
make-mock: 16 pages
```
4: ran `node docs/tracker-move/tools/verify.mjs overview section section-open section-8 section-8-mid section-8-phone levels search options phone-index empty setup settings settings-file conflict parts --widths=1440,1024,720,360` -> last 5 lines:
```
OK parts 1440
OK parts 1024
OK parts 720
OK parts 360
verify: 64 OK, 0 FAIL
```
5: ran `node docs/tracker-move/tools/shoot.mjs` -> last 5 lines:
```
shot settings-file-1440-default-light
shot settings-file-360-azure-dragoon-dark
shot conflict-1440-default-light
shot conflict-360-azure-dragoon-dark
shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll
```
6: ran `node -e "const m=require('./docs/tracker-move/pictures/measures.json');for(const k of Object.keys(m))console.log(k,'band',m[k].bandHeight,'first-row',m[k].firstRowFromHeader,'rows',m[k].rowsInView,'sideways',m[k].sideways)"` -> whole output:
```
conflict-1440-default-light band 191 first-row 373 rows 12 sideways false
conflict-360-azure-dragoon-dark band 194 first-row 286 rows 6 sideways false
empty-1440-default-light band null first-row null rows 0 sideways false
empty-360-azure-dragoon-dark band null first-row null rows 0 sideways false
levels-1440-default-light band 191 first-row 317 rows 4 sideways false
levels-360-azure-dragoon-dark band 182 first-row 230 rows 4 sideways false
options-1440-default-light band 191 first-row 373 rows 12 sideways false
options-360-azure-dragoon-dark band 194 first-row 286 rows 6 sideways false
overview-1024-default-light band 351 first-row 477 rows 3 sideways false
overview-1440-default-light band 191 first-row 317 rows 10 sideways false
overview-360-azure-dragoon-dark band 181 first-row 223 rows 7 sideways false
phone-index-1024-default-light band 351 first-row 571 rows 0 sideways false
phone-index-1440-default-light band 191 first-row 373 rows 12 sideways false
phone-index-360-azure-dragoon-dark band 194 first-row 286 rows 6 sideways false
search-1440-default-light band 191 first-row 317 rows 11 sideways false
search-360-azure-dragoon-dark band 169 first-row 217 rows 8 sideways false
section-1024-default-light band 351 first-row 571 rows 0 sideways false
section-1440-default-light band 191 first-row 373 rows 12 sideways false
section-360-azure-dragoon-dark band 194 first-row 286 rows 6 sideways false
section-8-1440-default-light band 191 first-row 373 rows 12 sideways false
section-8-360-azure-dragoon-dark band 194 first-row 286 rows 6 sideways false
section-8-mid-1024-default-light band 351 first-row 571 rows 0 sideways false
section-8-mid-720-default-light band 351 first-row 663 rows 1 sideways false
section-8-phone-360-azure-dragoon-dark band 194 first-row 286 rows 6 sideways false
section-8-phone-390-azure-dragoon-dark band 169 first-row 261 rows 8 sideways false
section-open-1440-default-light band 191 first-row 373 rows 5 sideways false
section-open-360-azure-dragoon-dark band 194 first-row 286 rows 0 sideways false
settings-1440-default-light band 191 first-row 373 rows 12 sideways false
settings-360-azure-dragoon-dark band 194 first-row 286 rows 6 sideways false
settings-file-1440-default-light band 191 first-row 373 rows 12 sideways false
settings-file-360-azure-dragoon-dark band 194 first-row 286 rows 6 sideways false
setup-1440-default-light band null first-row null rows 0 sideways false
setup-360-azure-dragoon-dark band null first-row null rows 0 sideways false
```

## Acceptance
`git diff --name-only` (before committing) -> 22 paths, all allowed:
```
docs/tracker-move/mockups/tracker-mock.css
docs/tracker-move/pictures/conflict-360-azure-dragoon-dark.png
docs/tracker-move/pictures/empty-360-azure-dragoon-dark.png
docs/tracker-move/pictures/levels-360-azure-dragoon-dark.png
docs/tracker-move/pictures/measures.json
docs/tracker-move/pictures/options-360-azure-dragoon-dark.png
docs/tracker-move/pictures/overview-1024-default-light.png
docs/tracker-move/pictures/overview-360-azure-dragoon-dark.png
docs/tracker-move/pictures/phone-index-1024-default-light.png
docs/tracker-move/pictures/phone-index-360-azure-dragoon-dark.png
docs/tracker-move/pictures/search-360-azure-dragoon-dark.png
docs/tracker-move/pictures/section-1024-default-light.png
docs/tracker-move/pictures/section-360-azure-dragoon-dark.png
docs/tracker-move/pictures/section-8-360-azure-dragoon-dark.png
docs/tracker-move/pictures/section-8-mid-1024-default-light.png
docs/tracker-move/pictures/section-8-mid-720-default-light.png
docs/tracker-move/pictures/section-8-phone-360-azure-dragoon-dark.png
docs/tracker-move/pictures/section-8-phone-390-azure-dragoon-dark.png
docs/tracker-move/pictures/section-open-360-azure-dragoon-dark.png
docs/tracker-move/pictures/settings-360-azure-dragoon-dark.png
docs/tracker-move/pictures/settings-file-360-azure-dragoon-dark.png
docs/tracker-move/pictures/setup-360-azure-dragoon-dark.png
```
`sha1sum docs/tracker-move/mockups/* > /tmp/t1k-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1k-a.txt -` -> no output
`node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)"` -> `33`
`grep -c 'T1k: mid widths' docs/tracker-move/mockups/tracker-mock.css` -> `1`

## Self-check
- [x] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] The block was appended exactly, nothing above it changed.
- [x] Steps 3 to 6 and acceptance 1 to 4 gave exactly the expected output.
- [x] No picture was opened. Only allowed paths changed. No personal data, key or token was written.

## Cannot meet
none

## Notes
The first browser launch failed because system libraries were missing (`libglib-2.0.so.0`); `npx playwright install --with-deps chromium` fixed it (exit code 0), and the browser then reported `BROWSER_OK`, so no step had to be marked NOT RUN.

The new block is byte-identical to section 9 and sits at the end of `tracker-mock.css`; the pages link that file, so the sixteen `.html` files regenerated unchanged and the 22 changed paths are the CSS plus the pictures.

Figures for the limit of section 6: at 360 px wide the first row now starts 286 px under the header on most pages (conflict, options, phone-index, section, section-8, section-8-phone, section-open, settings, settings-file) against the 273 px limit, down from the 334 px fault; overview-360 is 223 px, levels-360 is 230 px, search-360 is 217 px, and empty-360 and setup-360 report null. The pages over 273 px are still over it, which section 6 allows: the figure is reported and no style rule of my own was added to change it.

At 720 px and 1024 px the band measures 351 px and no page reports sideways scroll; the mid widths are only checked through `verify.mjs` and the figures, because no picture was opened.
