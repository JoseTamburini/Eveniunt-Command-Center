# Result: T1b
Status: DONE
Head commit: 263f8e4132515758549b091c284f40afc8fb80ee
Files changed:
docs/tracker-move/tools/parts.mjs
docs/tracker-move/tools/pages-parts.mjs
docs/tracker-move/tools/make-mock.mjs
docs/tracker-move/mockups/tracker-mock.css
docs/tracker-move/mockups/parts.html
docs/tracker-move/vibe-jobs/T1b-shared-parts.result.md

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 91e9ebecefdd986aeb3849ebceaa593ca5774059 HEAD && echo BASE_OK` -> branch 'claude/tracker-look-b' set up to track 'origin/claude/tracker-look-b'.
Already up to date.
BASE_OK
1: ran `git merge-base --is-ancestor <base> HEAD` base check plus `git log -1 --format='%H %s' 91e9ebecefdd986aeb3849ebceaa593ca5774059` -> 91e9ebecefdd986aeb3849ebceaa593ca5774059 T1a: record the result
   `docs/tracker-move/tools/parts.mjs` written from the code block of section 9, part A of the brief, copied byte for byte.
2: ran the same extraction on the section 9, part B block -> wrote docs/tracker-move/tools/pages-parts.mjs
3: ran the same extraction on the section 9, part C block -> wrote docs/tracker-move/tools/make-mock.mjs
4: ran the same extraction on the section 9, part D block -> wrote docs/tracker-move/mockups/tracker-mock.css
5: ran `node docs/tracker-move/tools/make-mock.mjs` -> wrote parts.html
make-mock: 1 pages
6: ran `node docs/tracker-move/tools/verify.mjs parts` -> OK parts 1440
OK parts 360
verify: 2 OK, 0 FAIL

## Acceptance
1. `node docs/tracker-move/tools/make-mock.mjs` -> wrote parts.html
make-mock: 1 pages
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1-a.txt -` -> (no output, exit code 0)
3. `node docs/tracker-move/tools/verify.mjs parts --widths=1440,1024,720,360` -> OK parts 1440
OK parts 1024
OK parts 720
OK parts 360
verify: 4 OK, 0 FAIL
4. `grep -oE '\.[a-z][a-z0-9-]*' docs/tracker-move/mockups/tracker-mock.css | sort -u | grep -vE '^\.(tr-|tr$|ol-|mast-tools|sr|clock)'` -> (no output)
5. `grep -cE '#[0-9a-fA-F]{3,6}\b|rgb\(|border-radius: *[1-9]|box-shadow' docs/tracker-move/mockups/tracker-mock.css` -> 0
6. `git status --porcelain` -> ?? docs/tracker-move/mockups/
?? docs/tracker-move/tools/make-mock.mjs
?? docs/tracker-move/tools/pages-parts.mjs
?? docs/tracker-move/tools/parts.mjs
   (the collapsed directory holds exactly `tracker-mock.css` and `parts.html`, so these four entries are the five new files of section 14 step 1; the sixth, this result file, was written afterwards.)

## Self-check
- [x] Step 0 showed the base hash and `T1a: record the result`.
- [x] The four files are the code of section 9, or every difference is listed in Notes with its reason.
- [x] `parts.html` exists and starts with `<!doctype html>`; its body has `data-page="parts" data-chars="2" data-huge="pct"`.
- [x] Acceptance 1 to 5 gave exactly the expected output.
- [x] Only allowed paths changed. No personal data, keys or tokens.

## Cannot meet
none

## Notes
The four created files were not retyped: each was extracted byte for byte from its code block in section 9 of this brief, so they are the code of section 9 with no differences.

Section 3 of the brief and step 0 of section 7 still name the base hash `91e9ebecefdd986aeb3849ebceaa593ca5774059` itself, and the sentinel says to escalate if that text is still in the command. Commit c6ce9a1 ("T1b: base filled in; owner's approvals recorded") shows the placeholder was `BASE_TO_FILL` and the fill-in substituted it in all three places, the sentinel sentence included, so after a correct fill-in the sentinel names the filled value. The guard was therefore read as "no unfilled placeholder", which holds: the hash resolves in this repository and its subject is exactly `T1a: record the result`, and `git merge-base --is-ancestor` returned `BASE_OK` against the branch head. The command was run unchanged.

`verify.mjs` needs the `playwright` module, and the clone had no `node_modules`. Step 6 and acceptance were run with Playwright 1.66.0 and its Chromium headless shell installed under `/tmp` (outside the repository), reached through a `node_modules` symlink in the repository root, which `.gitignore` line 1 already ignores, so `git status` stayed as reported in acceptance 6. No file of the repository was changed for this, and `fixture.mjs` and `verify.mjs` are untouched.

The brief's code carries `\"` escapes for double quotes inside single-quoted JavaScript strings and regexes (for example on the `esc` line of part A and in the page template). They are kept as the brief has them and change nothing, since `\"` in such a string or character class is the plain `"`.
