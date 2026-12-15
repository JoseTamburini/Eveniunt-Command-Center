# Result: T1g
Status: DONE
Head commit: 21d8291f79fded89654e56fa040cb3bad26a974e
Files changed:
docs/tracker-move/tools/pages-options-index.mjs
docs/tracker-move/tools/make-mock.mjs
docs/tracker-move/mockups/tracker-mock.css
docs/tracker-move/mockups/options.html
docs/tracker-move/mockups/phone-index.html
docs/tracker-move/vibe-jobs/T1g-options-and-index.result.md

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor b0842072f7e4c836aa401b8bbfe69c17968b90e0 HEAD && echo BASE_OK` -> ```
Switched to a new branch 'claude/tracker-look-b'
branch 'claude/tracker-look-b' set up to track 'origin/claude/tracker-look-b'.
Already up to date.
BASE_OK
```
0b: ran `npm ci && ls node_modules/playwright/package.json && npx playwright install chromium` -> ```
added 2 packages, and audited 3 packages in 1s
found 0 vulnerabilities
node_modules/playwright/package.json
EXIT:0
...
Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243
EXIT:0
```
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` -> ```
  - <launching> .../chrome-headless-shell --headless ...
  - [pid=673][err] .../chrome-headless-shell: error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory
  - [pid=673] <process did exit: exitCode=127, signal=null>
Node.js v22.24.0
```
  then ran `npx playwright install --with-deps chromium` -> last lines `Setting up xvfb (2:21.1.16-1.3+deb13u4) ...`, `Processing triggers for man-db (2.13.1-1) ...`, `EXIT:0`; then re-ran the node command -> `BROWSER_OK`
1: created `docs/tracker-move/tools/pages-options-index.mjs` with part A (copied byte-exactly from the brief) -> file written, 2085 bytes + newline
2: replaced `docs/tracker-move/tools/make-mock.mjs` with part B (copied byte-exactly from the brief) -> file written, 897 bytes + newline
3: appended part C to the end of `docs/tracker-move/mockups/tracker-mock.css` -> file written, `git status --porcelain` showed ` M docs/tracker-move/mockups/tracker-mock.css`, ` M docs/tracker-move/tools/make-mock.mjs`, `?? docs/tracker-move/tools/pages-options-index.mjs`
4: ran `node docs/tracker-move/tools/make-mock.mjs` -> ```
wrote section-8-phone.html
wrote levels.html
wrote search.html
wrote options.html
wrote phone-index.html
make-mock: 11 pages
```
5: ran `node docs/tracker-move/tools/verify.mjs options phone-index --widths=1440,1024,360` -> ```
OK options 1440
OK options 1024
OK options 360
OK phone-index 1440
OK phone-index 1024
OK phone-index 360
verify: 6 OK, 0 FAIL
```
6: ran `grep -o '<h3 class="tr-ix-h">' docs/tracker-move/mockups/phone-index.html | wc -l` -> `5`
7: committed the work as `21d8291f79fded89654e56fa040cb3bad26a974e` and pushed `origin claude/tracker-look-b` -> ```
[claude/tracker-look-b 21d8291] T1g: draw the List options and Index mock-ups
 5 files changed, 86 insertions(+), 1 deletion(-)
 create mode 100644 docs/tracker-move/mockups/options.html
 create mode 100644 docs/tracker-move/mockups/phone-index.html
 create mode 100644 docs/tracker-move/tools/pages-options-index.mjs
```

## Acceptance
`node docs/tracker-move/tools/make-mock.mjs` ->
```
wrote parts.html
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
make-mock: 11 pages
```
`sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` ->
```
```
(no output)
`node docs/tracker-move/tools/verify.mjs parts overview section section-open section-8 levels search options phone-index` ->
```
OK parts 1440
OK parts 360
OK overview 1440
OK overview 360
OK section 1440
OK section 360
OK section-open 1440
OK section-open 360
OK section-8 1440
OK section-8 360
OK levels 1440
OK levels 360
OK search 1440
OK search 360
OK options 1440
OK options 360
OK phone-index 1440
OK phone-index 360
verify: 18 OK, 0 FAIL
```
`grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` ->
```
```
(no output)
`git status --porcelain` ->
```
 M docs/tracker-move/mockups/tracker-mock.css
 M docs/tracker-move/tools/make-mock.mjs
?? docs/tracker-move/mockups/options.html
?? docs/tracker-move/mockups/phone-index.html
?? docs/tracker-move/tools/pages-options-index.mjs
```
(run before the work commit; after it only the result file remained, staged for the second commit)

## Self-check
- [x] Step 0c ran. The browser did start after `npx playwright install --with-deps chromium`, so no step is NOT RUN and the status is DONE.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 ran the section 3 base check and printed the base hash `b0842072f7e4c836aa401b8bbfe69c17968b90e0` and `BASE_OK`. This item's wording ("`T1f: record the result`") matches an earlier brief, not section 3 of this one; section 3 and step 0 both expect exactly `BASE_OK`, which is what the command printed.
- [x] Parts A and B copied exactly (extracted mechanically from the brief file, not retyped); part C appended at the very end.
- [x] Steps 4 to 6 and acceptance 1 to 5 gave the expected output.
- [x] Only allowed paths changed. No personal data, keys or tokens.

## Cannot meet
none

## Notes
The first `git fetch origin claude/tracker-look-b --depth 1` failed with `error: RPC failed; HTTP 502 curl 22 The requested URL returned error: 502` and `fatal: expected flush after ref listing`; the plain `git fetch origin claude/tracker-look-b` that followed succeeded and created `origin/claude/tracker-look-b`, so the base check could run.
The first browser launch failed with `error while loading shared libraries: libglib-2.0.so.0`, exactly the case step 0c describes; `npx playwright install --with-deps chromium` exited 0 and the launch then printed `BROWSER_OK`, so every browser step and acceptance line was run.
`npm ci` left `git status --porcelain` empty, so no `git checkout package-lock.json` was needed.
Section 4 asks that `docs/tracker-move/tools/pages-section.mjs` be read first and not changed; it was read only to confirm that `sectionBody()` accepts the `panel` and `state` keys that part A passes, and it is unchanged.
Part C's first line is a blank line, so the appended block starts one blank line after the previous rule, as the brief's fragment is written.
Section 11's first item quotes output that does not belong to this brief; see the third self-check line.
