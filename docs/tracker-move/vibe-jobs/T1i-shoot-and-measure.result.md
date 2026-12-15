# Result: T1i
Status: DONE
Head commit: ef9274342863683ffcf3736e7917f896d4037291
Files changed:
docs/tracker-move/tools/shoot.mjs
docs/tracker-move/pictures/ (33 .png files and measures.json)
docs/tracker-move/mockups/tracker-mock.css (both P3a fallback blocks appended)
docs/tracker-move/vibe-jobs/T1i-shoot-and-measure.result.md

## Steps
0: ran `git fetch origin claude/tracker-look-b; git checkout claude/tracker-look-b; git pull --ff-only; git merge-base --is-ancestor 7054052074f6afdab8d8420554d481f6e7653206 HEAD && echo BASE_OK` -> branch            claude/tracker-look-b -> FETCH_HEAD
Switched to a new branch 'claude/tracker-look-b'
branch 'claude/tracker-look-b' set up to track 'origin/claude/tracker-look-b'.
Already up to date.
BASE_OK
0b: ran `npm ci` -> exit code 0; npm notice
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
   then `ls node_modules/playwright/package.json` -> node_modules/playwright/package.json
   then `npx playwright install chromium` -> exit code 0, "Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243"
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> first attempt FAILED with:
/home/appuser/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell: error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory
   then `npx playwright install --with-deps chromium` -> exit code 0, about 97 packages installed (libglib, libglx, libgl1, xvfb and others)
   then the same node command again -> BROWSER_OK
1: created `docs/tracker-move/tools/shoot.mjs` from the code of section 9 of the brief, extracted from the brief file itself (no manual retyping), 115 lines; `node --check` -> exit code 0
2: ran `node docs/tracker-move/tools/make-mock.mjs > /dev/null && git status --porcelain docs/tracker-move/mockups` -> no output (the pages are as T1h left them)
3: ran `node docs/tracker-move/tools/shoot.mjs` -> shot settings-file-1440-default-light
shot settings-file-360-azure-dragoon-dark
shot conflict-1440-default-light
shot conflict-360-azure-dragoon-dark
shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll
4: ran `ls docs/tracker-move/pictures/*.png | wc -l` -> 33
5: ran the measures command of section 7 -> (final run, after both P3a fallbacks)
conflict-1440-default-light first-row 373 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
conflict-360-azure-dragoon-dark first-row 334 P3a 1 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
empty-1440-default-light first-row null P3a 0 C6 1 C7 0 C8 1 T7 0 K9 0 A6 1 sideways false
empty-360-azure-dragoon-dark first-row null P3a 0 C6 1 C7 0 C8 1 T7 0 K9 0 A6 0 sideways false
levels-1440-default-light first-row 317 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
levels-360-azure-dragoon-dark first-row 270 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
options-1440-default-light first-row 373 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
options-360-azure-dragoon-dark first-row 334 P3a 1 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
overview-1024-default-light first-row 317 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
overview-1440-default-light first-row 317 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
overview-360-azure-dragoon-dark first-row 227 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
phone-index-1024-default-light first-row 383 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
phone-index-1440-default-light first-row 373 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
phone-index-360-azure-dragoon-dark first-row 334 P3a 1 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
search-1440-default-light first-row 317 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
search-360-azure-dragoon-dark first-row 257 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
section-1024-default-light first-row 383 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
section-1440-default-light first-row 373 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
section-360-azure-dragoon-dark first-row 334 P3a 1 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
section-8-1440-default-light first-row 373 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
section-8-360-azure-dragoon-dark first-row 334 P3a 1 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
section-8-mid-1024-default-light first-row 398 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
section-8-mid-720-default-light first-row 486 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
section-8-phone-360-azure-dragoon-dark first-row 334 P3a 1 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
section-8-phone-390-azure-dragoon-dark first-row 309 P3a 1 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
section-open-1440-default-light first-row 373 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
section-open-360-azure-dragoon-dark first-row 334 P3a 2 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
settings-1440-default-light first-row 373 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 1 sideways false
settings-360-azure-dragoon-dark first-row 334 P3a 1 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
settings-file-1440-default-light first-row 373 P3a 0 C6 0 C7 0 C8 0 T7 0 K9 0 A6 2 sideways false
settings-file-360-azure-dragoon-dark first-row 334 P3a 1 C6 0 C7 0 C8 0 T7 0 K9 0 A6 0 sideways false
setup-1440-default-light first-row null P3a 0 C6 1 C7 0 C8 1 T7 0 K9 0 A6 1 sideways false
setup-360-azure-dragoon-dark first-row null P3a 0 C6 1 C7 0 C8 1 T7 0 K9 0 A6 0 sideways false
6: read first-row of section-360-azure-dragoon-dark (350) and section-8-phone-360-azure-dragoon-dark (350): both over 273, so fallback 1 was appended, then `ONLY=section,section-8-phone node docs/tracker-move/tools/shoot.mjs` -> shoot: 5 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll -> 342 and 342, still over 273, so fallback 2 was appended and the same command run again -> 334 and 334, still over 273: both blocks kept, figures written under "Cannot meet", and the full `node docs/tracker-move/tools/shoot.mjs` run once more so every picture shows the final CSS -> shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll
7: no line of step 5 has sideways true, so there is no P1 entry; no picture has errors or outside requests, so nothing to escalate
8: ran the acceptance of section 10 (below), wrote this file, committed and pushed

## Acceptance
node docs/tracker-move/tools/shoot.mjs | tail -1 -> shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll
ls docs/tracker-move/pictures/*.png | wc -l -> 33
node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)" -> 33
git status --porcelain ->  M docs/tracker-move/mockups/tracker-mock.css
?? docs/tracker-move/pictures/
?? docs/tracker-move/tools/shoot.mjs
   (the result file is added after this line, as section 14 prescribes)

## Self-check
- [x] Step 0c ran. The browser did not start at first (libglib-2.0.so.0 missing); `npx playwright install --with-deps chromium` fixed it and the second attempt printed BROWSER_OK, so no step is NOT RUN.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 showed the base hash (7054052074f6afdab8d8420554d481f6e7653206, an ancestor of HEAD) and BASE_OK; HEAD~1 is "T1h: record the result".
- [x] `shoot.mjs` is the code of section 9, extracted mechanically from the brief; no difference.
- [x] Step 5's 33 lines are in this file.
- [x] Step 6: the two phone first-row figures are in Notes, with which fallbacks were applied and the figures after each.
- [x] Every failing figure is under "Cannot meet"; nothing was changed to hide it. There is no sideways scroll on any picture, so no P1 entry.
- [x] Only allowed paths changed. No personal data, keys or tokens.

## Cannot meet
A6, conflict-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
P3a, conflict-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273
C6, empty-1440-default-light, no .ol-chap on the page, the look-B meter reports a violation
C8, empty-1440-default-light, no .ol-slab, the look-B meter reports a violation
A6, empty-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
C6, empty-360-azure-dragoon-dark, no .ol-chap on the page, the look-B meter reports a violation
C8, empty-360-azure-dragoon-dark, no .ol-slab, the look-B meter reports a violation
A6, levels-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
A6, options-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
P3a, options-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273
A6, overview-1024-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
A6, overview-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
A6, phone-index-1024-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
A6, phone-index-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
P3a, phone-index-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273
A6, search-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
A6, section-1024-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
A6, section-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
P3a, section-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273
A6, section-8-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
P3a, section-8-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273
A6, section-8-mid-1024-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
A6, section-8-mid-720-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
P3a, section-8-phone-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273
P3a, section-8-phone-390-azure-dragoon-dark, first row 309 px after both fallbacks, limit 273
A6, section-open-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
P3a, section-open-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273
P3a, section-open-360-azure-dragoon-dark, 0 rows wholly in view, a phone needs at least 3
A6, settings-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
P3a, settings-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273
A6, settings-file-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
A6, settings-file-1440-default-light, Copy 32x36, under the 36 x 36 px minimum from 701 px
P3a, settings-file-360-azure-dragoon-dark, first row 334 px after both fallbacks, limit 273
C6, setup-1440-default-light, no .ol-chap on the page, the look-B meter reports a violation
C8, setup-1440-default-light, no .ol-slab, the look-B meter reports a violation
A6, setup-1440-default-light, Lists 31x39, under the 36 x 36 px minimum from 701 px
C6, setup-360-azure-dragoon-dark, no .ol-chap on the page, the look-B meter reports a violation
C8, setup-360-azure-dragoon-dark, no .ol-slab, the look-B meter reports a violation

## Notes
Step 0: the clone in this sandbox was shallow and held no local branch claude/tracker-look-b, so the section 3 command was preceded by `git remote set-branches --add origin claude/tracker-look-b` and `git fetch origin claude/tracker-look-b --unshallow`; after that the checkout, the ff-only pull and the ancestor test ran exactly as section 3 writes them and printed BASE_OK.
Step 0c: the first browser start failed on missing system libraries (error copied above), so `npx playwright install --with-deps chromium` was run as the brief allows; it exited 0 and the browser then started. No proxy, relay or network workaround was used or written anywhere.
Missing browser binaries: `npx playwright install chromium` downloaded chromium-headless-shell because none was present in the sandbox cache; this is the command step 0b prescribes.
P3a fallback figures: section and section-8-phone at 360 px were 350 px before the fallbacks, 342 px after fallback 1 (band padding 12 to 8 px) and 334 px after fallback 2 (band row gaps 8 to 4 px). Both blocks therefore stay in tracker-mock.css and the two figures are reported under "Cannot meet". Both fallbacks also moved the other phone pictures: overview 243 to 227, search 273 to 257, levels 286 to 270 (levels now passes) and every other 360 px page from 350 to 334.
P3a at 390 px: section-8-phone-390-azure-dragoon-dark was 338 px before the fallbacks and is 309 px after them; it is over 273 as well and is listed under "Cannot meet".
P3a rows in view: section-open-360-azure-dragoon-dark shows 0 rows wholly in view while a phone needs at least 3, because the opened row fills the 800 px window under a 334 px header.
A6: one control labelled "Lists" measures 31x39 px on every 1440 and 1024 picture that has the tracker shell (and settings-file also has "Copy" at 32x36), under the 36x36 px minimum that A6 requires from 701 px. Nothing was changed to reach that minimum.
C6 and C8 on the empty and setup pictures: those four pictures (empty-1440, empty-360, setup-1440, setup-360) have no .ol-chap and no .ol-slab, so the chapter-head rule and the band rule have nothing to measure there; they are reported rather than silenced.
No picture produced a page error, an outside request or a sideways scroll.
