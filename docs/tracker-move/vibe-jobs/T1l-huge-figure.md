# T1l: make the huge figure 96 px at mid widths

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Change one number in `docs/tracker-move/mockups/tracker-mock.css` (72 px to 96 px), regenerate the pages, shoot the pictures again, re-run the notes tool and fix one sentence in its hand-back.


## 2. Why
House rule C8 needs the huge figure at least 96 px from 701 px wide. The T1k block set it to 72 px at mid widths; the orchestrator tested 96 px there and it fits with no overlap, so the figure goes back to 96 px.


## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `b8a5018b669436bbafb1976bd4e8f60ddf8469ac`.
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor b8a5018b669436bbafb1976bd4e8f60ddf8469ac HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below. Do not open any picture.


## 5. Allowed and forbidden paths
- You may change only: `docs/tracker-move/mockups/tracker-mock.css` (one line), `docs/tracker-move/tools/notes.mjs` (one line of `HANDBACK`, step 5).
- You may regenerate (by running the tools): every `docs/tracker-move/mockups/*.html`, every file in `docs/tracker-move/pictures/` (`*.png`, `measures.json`, `notes.md`).
- You may create only: `docs/tracker-move/vibe-jobs/T1l-huge-figure.result.md`.
- Everything else is forbidden, in particular `tracker/`, `crafting/`, every `dist/` and `site/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `docs/tracker-move-spec.md`.


## 6. Facts
- The line to change is inside the T1k block of `tracker-mock.css` and reads exactly `  .tr-huge b { font-size: 72px; }` (two spaces first). It occurs once.
- Some pictures may still be over some other limit: report, do not fix.


## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output (a clean working tree).
2. Run `grep -c "  .tr-huge b { font-size: 72px; }" docs/tracker-move/mockups/tracker-mock.css`. Expected: `1`. Then run `sed -i 's/^  .tr-huge b { font-size: 72px; }$/  .tr-huge b { font-size: 96px; }/' docs/tracker-move/mockups/tracker-mock.css`. Then run `grep -c "font-size: 72px" docs/tracker-move/mockups/tracker-mock.css`. Expected: `0`. Run `git diff --stat`. Expected: `1 file changed, 1 insertion(+), 1 deletion(-)`.
3. Run `node docs/tracker-move/tools/make-mock.mjs`. Expected: sixteen `wrote ...html` lines then `make-mock: 16 pages`.
4. Run `node docs/tracker-move/tools/verify.mjs overview section section-open section-8 section-8-mid section-8-phone levels search options phone-index empty setup settings settings-file conflict parts --widths=1440,1024,720,360`. Expected: 64 `OK` lines and `verify: 64 OK, 0 FAIL`.
5. Run `node docs/tracker-move/tools/shoot.mjs`. Expected: 33 lines starting `shot `, then exactly `shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll`.
6. Run `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).filter(k=>m[k].meter.C8.violations>0).join(' '))"`. Copy the output into the result file. Expected: only names that start with `empty-` or `setup-` (those pages draw no band). If any other name is listed, do not fix it: write it in Notes.
7. In `docs/tracker-move/tools/notes.mjs` find the line that starts `  'Cannot meet, the band:` (once; `grep -c "Cannot meet, the band" docs/tracker-move/tools/notes.mjs` prints `1`). Replace that whole line by exactly this line (keep the two leading spaces and the trailing comma): `  'Cannot meet, the band: empty and setup draw no band, so the band rule has nothing to measure on those four pictures; the huge figure is 96 px at every width where a band is drawn.',`. Expected: `grep -c "is 96 px at every width" docs/tracker-move/tools/notes.mjs` prints `1` and `grep -c "72 px where 96" docs/tracker-move/tools/notes.mjs` prints `0`. Only this one line changes: `git diff --stat docs/tracker-move/tools/notes.mjs` shows `1 insertion(+), 1 deletion(-)`.
8. Run `node docs/tracker-move/tools/notes.mjs`. Expected: `notes: 33 pictures, 0 without a sentence, 14 hand-back lines`.

## 8. Do not
- Do not change any file other than those of section 5. Do not edit `shoot.mjs`, `verify.mjs` or any page generator.
- Do not open or view any picture. Do not try to make a figure pass by adding style rules of your own.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. The block to append (copy exactly)
No code to copy: the only edits are the two single-line replacements of steps 2 and 7.


## 10. Acceptance (run in this order)
1. `git diff --name-only` before committing lists only `docs/tracker-move/mockups/tracker-mock.css`, `docs/tracker-move/tools/notes.mjs`, files in `docs/tracker-move/pictures/` and `docs/tracker-move/mockups/*.html`.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1l-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1l-a.txt -` -> no output.
3. `grep -c 'font-size: 96px' docs/tracker-move/mockups/tracker-mock.css` -> a number of at least `1`; write the number in the result file.
4. `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)"` -> `33`.


## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 printed `BASE_OK`.
- [ ] Only the two one-line edits of steps 2 and 7 were made.
- [ ] Steps 3 to 8 and acceptance 1 to 4 gave exactly the expected output.
- [ ] No picture was opened. Only allowed paths changed. No personal data, key or token was written.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1l-huge-figure.result.md`, in this format:
```
# Result: T1l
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
1. `git add docs/tracker-move/mockups docs/tracker-move/pictures docs/tracker-move/tools/notes.mjs`
2. `git commit -m "T1l: huge figure back to 96 px at mid widths" -m "Brief: docs/tracker-move/vibe-jobs/T1l-huge-figure.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1l-huge-figure.result.md && git commit -m "T1l: record the result"`
5. `git push origin claude/tracker-look-b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-look-b` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-changing steps and commit steps 1 and 2, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: the head subject `T1l: record the result`; only allowed paths changed; the CSS diff is exactly one line; the notes diff is exactly one line; it re-runs acceptance 2 and 4 and `verify.mjs`; it reads the C8 list of step 6 and looks at the 720 px pictures.
