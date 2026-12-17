# T1n: the phone Index sheet gets one main action

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
In the phone Index sheet make the "Close" button the window's one main action (the filled button), without changing the other windows; regenerate, shoot again and update one hand-back sentence.


## 2. Why
House rule: a window has exactly one main action. The Index sheet (`phone-index.html`) has only a plain "Close" button, so it has none. The orchestrator tested the change: the page checks pass and the Close button shows filled. The other windows (settings, backup, devices disagree) already have their own filled button ("Done" or "Apply") and must not get a second one.


## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `d4330b75ab8a765fee453db8f723178cae0d34db`.
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor d4330b75ab8a765fee453db8f723178cae0d34db HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below. Do not open any picture.


## 5. Allowed and forbidden paths
- You may change only: `docs/tracker-move/tools/pages-options-index.mjs` (three edits, steps 2 to 4), `docs/tracker-move/mockups/tracker-mock.css` (append at the end, step 5), `docs/tracker-move/tools/notes.mjs` (one line, step 9).
- You may regenerate (by running the tools): every `docs/tracker-move/mockups/*.html`, every file in `docs/tracker-move/pictures/`.
- You may create only: `docs/tracker-move/vibe-jobs/T1n-index-main-action.result.md`.
- Everything else is forbidden, in particular `tracker/`, `crafting/`, every `dist/` and `site/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `docs/tracker-move-spec.md`.


## 6. Facts
- In `pages-options-index.mjs` the function `sheet(id, title, inner)` builds every window; it is also used by `pages-sheets.mjs` for settings, backup and devices-disagree, so its default must stay as it is.
- The Index sheet is built on one line by `sheet('tr-ix-t', 'Index', indexInner)`.
- A filled (main) button has the class `ol-btn-p`; the plain one has `ol-btn-2`.


## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output (a clean working tree).
2. In `docs/tracker-move/tools/pages-options-index.mjs` replace the exact text `export function sheet(id, title, inner) {` by `export function sheet(id, title, inner, main) {`. Expected: `grep -c "inner, main) {" docs/tracker-move/tools/pages-options-index.mjs` prints `1`.
3. In the same file replace the exact text `class="ol-btn-2 tr-close">Close</button>` by `class="' + (main ? 'ol-btn-p' : 'ol-btn-2') + ' tr-close">Close</button>`. Expected: `grep -c "main ? 'ol-btn-p'" docs/tracker-move/tools/pages-options-index.mjs` prints `1`. (The text before it on that line is a single quote, so after the edit the line reads `'<button type="button" class="' + (main ? 'ol-btn-p' : 'ol-btn-2') + ' tr-close">Close</button></div>...`.)
4. In the same file replace the exact text `sheet('tr-ix-t', 'Index', indexInner)` by `sheet('tr-ix-t', 'Index', indexInner, true)`. Expected: `grep -c "indexInner, true)" docs/tracker-move/tools/pages-options-index.mjs` prints `1`. Run `node --check docs/tracker-move/tools/pages-options-index.mjs`. Expected: no output.
5. Append to the end of `docs/tracker-move/mockups/tracker-mock.css` (use `cat >> ... <<'EOF'` with an empty first line):
   ```css
   /* ---- T1n: the Index sheet's Close is the window's one main action ---- */
   .tr-sheet-head .tr-close.ol-btn-p { flex: none; width: auto; min-width: 96px; padding: 0 20px; }
   ```
   Expected: `git diff --stat docs/tracker-move/mockups/tracker-mock.css` shows only insertions.
6. Run `node docs/tracker-move/tools/make-mock.mjs`. Expected: sixteen `wrote ...html` lines then `make-mock: 16 pages`. Then run `grep -c 'ol-btn-p tr-close' docs/tracker-move/mockups/phone-index.html` (expected `1`) and `grep -c 'ol-btn-p tr-close' docs/tracker-move/mockups/settings.html docs/tracker-move/mockups/settings-file.html docs/tracker-move/mockups/conflict.html docs/tracker-move/mockups/setup.html` (expected four lines each ending `:0`).
7. Run `node docs/tracker-move/tools/verify.mjs overview section section-open section-8 section-8-mid section-8-phone levels search options phone-index empty setup settings settings-file conflict parts --widths=1440,1024,720,360`. Expected: 64 `OK` lines and `verify: 64 OK, 0 FAIL`.
8. Run `node docs/tracker-move/tools/shoot.mjs`. Expected: 33 lines starting `shot `, then exactly `shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll`.
9. In `docs/tracker-move/tools/notes.mjs` replace the line that starts `  'Standing out too: the phone-index window` (`grep -c "Standing out too: the phone-index" docs/tracker-move/tools/notes.mjs` prints `1`) by exactly this line (two leading spaces, trailing comma): `  'Phone index window: its Close button is now the window\'s one main action.',`. Expected: `git diff --stat docs/tracker-move/tools/notes.mjs` shows `1 insertion(+), 1 deletion(-)`. Then run `node docs/tracker-move/tools/notes.mjs`. Expected: `notes: 33 pictures, 0 without a sentence, 14 hand-back lines`.

## 8. Do not
- Do not change any file other than those of section 5. Do not edit `shoot.mjs`, `verify.mjs` or any page generator.
- Do not open or view any picture. Do not try to make a figure pass by adding style rules of your own.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. The block to append (copy exactly)
No code to copy beyond the edits written in the steps.


## 10. Acceptance (run in this order)
1. `git diff --name-only` before committing lists only `docs/tracker-move/tools/pages-options-index.mjs`, `docs/tracker-move/tools/notes.mjs`, `docs/tracker-move/mockups/tracker-mock.css`, `docs/tracker-move/mockups/*.html` files and `docs/tracker-move/pictures/` files.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1n-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1n-a.txt -` -> no output.
3. `grep -c 'T1n: the Index sheet' docs/tracker-move/mockups/tracker-mock.css` -> `1`.
4. `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)"` -> `33`.


## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 printed `BASE_OK`.
- [ ] Only the edits of steps 2 to 5 and 9 were made.
- [ ] Steps 6 to 9 and acceptance 1 to 4 gave exactly the expected output.
- [ ] No picture was opened. Only allowed paths changed. No personal data, key or token was written.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1n-index-main-action.result.md`, in this format:
```
# Result: T1n
Status: DONE | DONE-NOT-RUN | ESCALATE
Head commit: <full hash of the work commit>
Files changed: <the directories and file counts>
## Steps
<n>: ran `<command>` -> <last 5 lines of output, verbatim; for step 6 the whole output>
## Acceptance
<command> -> <output, verbatim>
## Self-check
<the ticked list>
## Cannot meet
none
## Notes
<plain sentences, or "none">
```

## 14. Commit
1. `git add docs/tracker-move/mockups docs/tracker-move/pictures docs/tracker-move/tools/notes.mjs docs/tracker-move/tools/pages-options-index.mjs`
2. `git commit -m "T1n: give the phone Index sheet one main action" -m "Brief: docs/tracker-move/vibe-jobs/T1n-index-main-action.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1n-index-main-action.result.md && git commit -m "T1n: record the result"`
5. `git push origin claude/tracker-look-b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-look-b` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-changing steps and commit steps 1 and 2, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: the head subject `T1n: record the result`; only allowed paths changed; the three edits and the CSS lines are exactly as written; the notes diff is one line; it re-runs acceptance 2 and 4 and `verify.mjs`; it counts `ol-btn-p` buttons in each window page and looks at the phone-index picture.
