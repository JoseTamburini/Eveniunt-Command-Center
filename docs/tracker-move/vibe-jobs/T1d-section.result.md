# Result: T1d
Status: DONE
Head commit: ef0a7d29684e104da8e8e75f3043bb561faeb73a
Files changed:
- docs/tracker-move/tools/pages-section.mjs (created, part A)
- docs/tracker-move/tools/make-mock.mjs (replaced, part B)
- docs/tracker-move/mockups/tracker-mock.css (part C appended; 20 insertions, nothing above changed)
- docs/tracker-move/mockups/section.html (generated)
- docs/tracker-move/mockups/section-open.html (generated)
- docs/tracker-move/vibe-jobs/T1d-section.result.md (this file)

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 949a106f3a947771dd3b177014943f5a720905f9 HEAD && echo BASE_OK` ->
Already on 'claude/tracker-look-b'
Your branch is behind 'origin/claude/tracker-look-b' by 1 commit, and can be fast-forwarded.
Updating 949a106..6ced806
Fast-forward
BASE_OK

0b: ran `npm ci` -> exit code 0. `ls node_modules/playwright/package.json` ->
node_modules/playwright/package.json
then `npx playwright install chromium` -> exit code 0. `git status --porcelain` after `npm ci` listed nothing, so `package-lock.json` was unchanged and `git checkout package-lock.json` was not needed.

0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` ->
BROWSER_OK
(The browser started on the first attempt this run; `--with-deps` was installed during T1c and was not needed again.)

1: ran `write_file docs/tracker-move/tools/pages-section.mjs` (part A) -> created. Verified byte-identical to the brief's part A block: `diff /tmp/t1d-A.js docs/tracker-move/tools/pages-section.mjs` -> no output.

2: ran `write_file docs/tracker-move/tools/make-mock.mjs` (part B) -> replaced. Verified byte-identical to the brief's part B block: `diff /tmp/t1d-B.js docs/tracker-move/tools/make-mock.mjs` -> no output.

3: ran `cat /tmp/t1d-C.css >> docs/tracker-move/mockups/tracker-mock.css` (part C extracted verbatim from the brief, blank line then block, at the very end) -> `git diff --stat` : 1 file changed, 20 insertions(+). Nothing above the appended block changed.

4: ran `node docs/tracker-move/tools/make-mock.mjs` ->
wrote parts.html
wrote overview.html
wrote section.html
wrote section-open.html
make-mock: 4 pages

5: ran `node docs/tracker-move/tools/verify.mjs section section-open` ->
OK section 1440
OK section 360
OK section-open 1440
OK section-open 360
verify: 4 OK, 0 FAIL

6: ran `grep -o 'class="tr-row ol-r-locked' docs/tracker-move/mockups/section.html | wc -l` -> 1 (see Notes).

## Acceptance
`node docs/tracker-move/tools/make-mock.mjs` ->
wrote parts.html
wrote overview.html
wrote section.html
wrote section-open.html
make-mock: 4 pages

`sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` -> no output (exit 0)

`node docs/tracker-move/tools/verify.mjs parts overview section section-open` ->
OK parts 1440
OK parts 360
OK overview 1440
OK overview 360
OK section 1440
OK section 360
OK section-open 1440
OK section-open 360
verify: 8 OK, 0 FAIL

`node docs/tracker-move/tools/verify.mjs section --widths=1024` ->
OK section 1024
verify: 1 OK, 0 FAIL

`grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` -> no output

`git status --porcelain` ->
 M docs/tracker-move/mockups/tracker-mock.css
 M docs/tracker-move/tools/make-mock.mjs
?? docs/tracker-move/mockups/section-open.html
?? docs/tracker-move/mockups/section.html
?? docs/tracker-move/tools/pages-section.mjs
(plus this result file, added after the work commit). No ` M` line for `parts.html` or `overview.html`: make-mock rewrote both with the same bytes.

## Self-check
- [x] Step 0c ran and gave `BROWSER_OK`, so every browser step above ran for real and none is NOT RUN.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 showed the base hash `949a106f3a947771dd3b177014943f5a720905f9` (subject `T1c: record the result`) and then `BASE_OK`.
- [x] Parts A and B copied exactly (both confirmed byte-identical by `diff`); part C appended at the very end, nothing above it changed.
- [x] Steps 4 to 6 and acceptance 1 to 6 gave the expected output; the numbers are in Notes.
- [x] Notes say: no expansion layer is drawn.
- [x] Only allowed paths changed. No personal data, keys or tokens.

## Cannot meet
none

## Notes
The locked-row count is 1: in `section.html` one row carries `ol-r-locked`, the not-counted third entry of chapter I. No expansion layer is drawn: `section.html` has no `tr-more` area and no row opens, and the only opened row in the whole job is the first row of chapter I in `section-open.html`, whose `tr-more` area holds "How to obtain" with the entry's source lines, the patch, a "Status" button, and a "Characters" list with one line per character, the state in words and a "Does not apply" button labelled per character. Chapter I is open with the column heads and its ledger; chapters II and III are closed and show only each character's `d/n` count. Because no fixture entry is marked "does not apply", that word never appears as a state word, only as the button text. Part C was taken mechanically from the brief's code block and appended with a redirect, so the CSS block is byte-exact and `diff` on both JS files came back empty.
