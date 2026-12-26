# Result: T1l
Status: DONE
Head commit: ece9c344f3e430edc19c5ff6917309a4542c9f7a
Files changed: `docs/tracker-move/mockups/tracker-mock.css` (1 line), `docs/tracker-move/tools/notes.mjs` (1 line), `docs/tracker-move/pictures/` (7 files: `measures.json`, `notes.md`, 5 regenerated PNGs). No `docs/tracker-move/mockups/*.html` ended up different: the pages are byte-identical after regeneration, because the figure size lives in the stylesheet and is not inlined into the HTML.

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor b8a5018b669436bbafb1976bd4e8f60ddf8469ac HEAD && echo BASE_OK` -> 
```
Switched to a new branch 'claude/tracker-look-b'
branch 'claude/tracker-look-b' set up to track 'origin/claude/tracker-look-b'.
Already up to date.
BASE_OK
```

0b: ran `npm ci` -> exit code 0, `ls node_modules/playwright/package.json` printed `node_modules/playwright/package.json`.
```
added 2 packages, and audited 3 packages in 1s

found 0 vulnerabilities
```
ran `npx playwright install chromium` -> exit code 0 (last line):
```
Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243
```
`git status --porcelain` after `npm ci` was empty, so `package-lock.json` was not listed and no `git checkout` of it was needed.

0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> first attempt failed with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory`, so I ran `npx playwright install --with-deps chromium` as the brief prescribes (exit code 0, took about 3 minutes) and ran the node command again -> 
```
BROWSER_OK
```

1: ran `git status --porcelain` -> no output (clean working tree).

2: ran `grep -c "  .tr-huge b { font-size: 72px; }" docs/tracker-move/mockups/tracker-mock.css` -> `1`; then the `sed -i` line; then `grep -c "font-size: 72px" docs/tracker-move/mockups/tracker-mock.css` -> `0`; `git diff --stat` ->
```
 docs/tracker-move/mockups/tracker-mock.css | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
```

3: ran `node docs/tracker-move/tools/make-mock.mjs` -> sixteen `wrote ...html` lines, last 5 lines:
```
wrote empty.html
wrote setup.html
wrote settings.html
wrote settings-file.html
wrote conflict.html
make-mock: 16 pages
```

4: ran `node docs/tracker-move/tools/verify.mjs overview section section-open section-8 section-8-mid section-8-phone levels search options phone-index empty setup settings settings-file conflict parts --widths=1440,1024,720,360` -> 64 `OK` lines, last 5 lines:
```
OK parts 1440
OK parts 1024
OK parts 720
OK parts 360
verify: 64 OK, 0 FAIL
```

5: ran `node docs/tracker-move/tools/shoot.mjs` -> 33 lines starting `shot `, last 5 lines:
```
shot settings-file-1440-default-light
shot settings-file-360-azure-dragoon-dark
shot conflict-1440-default-light
shot conflict-360-azure-dragoon-dark
shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll
```

6: ran `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).filter(k=>m[k].meter.C8.violations>0).join(' '))"` -> whole output:
```
empty-1440-default-light empty-360-azure-dragoon-dark setup-1440-default-light setup-360-azure-dragoon-dark
```
Only `empty-` and `setup-` names, as expected.

7: ran `grep -c "Cannot meet, the band" docs/tracker-move/tools/notes.mjs` -> `1`; replaced that whole line by the line the brief gives; `grep -c "is 96 px at every width" docs/tracker-move/tools/notes.mjs` -> `1`; `grep -c "72 px where 96" docs/tracker-move/tools/notes.mjs` -> `0`; `git diff --stat docs/tracker-move/tools/notes.mjs` ->
```
 docs/tracker-move/tools/notes.mjs | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
```

8: ran `node docs/tracker-move/tools/notes.mjs` ->
```
notes: 33 pictures, 0 without a sentence, 14 hand-back lines
```

## Acceptance
1. `git diff --name-only` -> only
```
docs/tracker-move/mockups/tracker-mock.css
docs/tracker-move/pictures/measures.json
docs/tracker-move/pictures/notes.md
docs/tracker-move/pictures/overview-1024-default-light.png
docs/tracker-move/pictures/phone-index-1024-default-light.png
docs/tracker-move/pictures/section-1024-default-light.png
docs/tracker-move/pictures/section-8-mid-1024-default-light.png
docs/tracker-move/pictures/section-8-mid-720-default-light.png
docs/tracker-move/tools/notes.mjs
```
Every path is one of the allowed ones (the stylesheet, the notes tool, `pictures/`).

2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1l-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1l-a.txt -` -> no output.

3. `grep -c 'font-size: 96px' docs/tracker-move/mockups/tracker-mock.css` -> `1`.

4. `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)"` -> `33`.

## Self-check
- [x] Step 0c ran. The browser started (`BROWSER_OK`), so no browser step is NOT RUN and the status is DONE.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] Only the two one-line edits of steps 2 and 7 were made.
- [x] Steps 3 to 8 and acceptance 1 to 4 gave exactly the expected output.
- [x] No picture was opened. Only allowed paths changed. No personal data, key or token was written.

## Cannot meet
none

## Notes
The browser did not start on the first attempt: the Chromium binary was missing system libraries (`libglib-2.0.so.0: cannot open shared object file`). As section 0c of the brief directs, I ran `npx playwright install --with-deps chromium`, which installed the packages through `sudo` with no password and finished with exit code 0 in about 3 minutes; the launch check then printed `BROWSER_OK`. No proxy, relay, user name or password was set up or written anywhere.
Step 6 lists the four `empty-` and `setup-` pictures, which draw no band, so there is nothing for the C8 band rule to measure there. No other picture is over any limit.
The five regenerated PNGs are the only pictures whose bytes changed, which matches the widths where the huge figure grew from 72 px to 96 px.
