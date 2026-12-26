# T1m: tighten the phone height once more

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Append one exact block of style rules to `docs/tracker-move/mockups/tracker-mock.css`, regenerate the pages, shoot the pictures again, re-run the notes tool and replace two hand-back sentences.


## 2. Why
On a 360 px phone the first row starts 286 px under the header; the owner's limit is 273 px. The block below was tested by the orchestrator: it takes the first row down by about 16 px with the state blocks kept at 44 px high.


## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `2aec57bbe740c3983127bb128e92e7c80abd3b10`.
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 2aec57bbe740c3983127bb128e92e7c80abd3b10 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below. Do not open any picture.


## 5. Allowed and forbidden paths
- You may change only: `docs/tracker-move/mockups/tracker-mock.css` (append at the end, change nothing above), `docs/tracker-move/tools/notes.mjs` (two lines of `HANDBACK`, step 7).
- You may regenerate (by running the tools): every `docs/tracker-move/mockups/*.html`, every file in `docs/tracker-move/pictures/`.
- You may create only: `docs/tracker-move/vibe-jobs/T1m-phone-height.result.md`.
- Everything else is forbidden, in particular `tracker/`, `crafting/`, every `dist/` and `site/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `docs/tracker-move-spec.md`.


## 6. Facts
- The block of section 9 is final. Copy it exactly; do not change a value or add rules.
- Limit to report against: on a 360 px phone the first row at most 273 px under the header (`firstRowFromHeader` in `measures.json`).
- If a figure is still over the limit, report it; do not add rules of your own.


## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output (a clean working tree).
2. Append the block of section 9 to the end of `docs/tracker-move/mockups/tracker-mock.css`: use `cat >> docs/tracker-move/mockups/tracker-mock.css <<'EOF'` with the block between that line and a line `EOF`, copied exactly, starting with an empty line. Expected: `git diff --stat` shows `1 file changed` and only insertions, no deletions.
3. Run `node docs/tracker-move/tools/make-mock.mjs`. Expected: sixteen `wrote ...html` lines then `make-mock: 16 pages`.
4. Run `node docs/tracker-move/tools/verify.mjs overview section section-open section-8 section-8-mid section-8-phone levels search options phone-index empty setup settings settings-file conflict parts --widths=1440,1024,720,360`. Expected: 64 `OK` lines and `verify: 64 OK, 0 FAIL`.
5. Run `node docs/tracker-move/tools/shoot.mjs`. Expected: 33 lines starting `shot `, then exactly `shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll`.
6. Run `node -e "const m=require('./docs/tracker-move/pictures/measures.json');for(const k of Object.keys(m))if(/-(360|390)-/.test(k))console.log(k,'first-row',m[k].firstRowFromHeader,'rows',m[k].rowsInView)"`. Copy the whole output into the result file. Expected: 12 lines; the figures are only reported.
7. In `docs/tracker-move/tools/notes.mjs` replace two lines, each by exactly one line (keep the two leading spaces and the trailing comma). (a) The line that starts `  'Cannot meet, phone first row:` (`grep -c "Cannot meet, phone first row" docs/tracker-move/tools/notes.mjs` prints `1`) becomes: `  'Phone first row: after the second tightening pass the first rows on a 360 px phone are in the table of figures above, against the 273 px limit; the figures are not repeated here.',`. (b) The line that starts `  'Phone fallback applied:` (`grep -c "Phone fallback applied" docs/tracker-move/tools/notes.mjs` prints `1`) becomes: `  'Phone fallbacks applied: the band padding went from 12 to 8 px and its row gaps from 8 to 4 px, then the tool row, the chapter head and the state blocks were made shorter; the table of figures has the result.',`. Expected: `git diff --stat docs/tracker-move/tools/notes.mjs` shows `2 insertions(+), 2 deletions(-)`.
8. Run `node docs/tracker-move/tools/notes.mjs`. Expected: `notes: 33 pictures, 0 without a sentence, 14 hand-back lines`.

## 8. Do not
- Do not change any file other than those of section 5. Do not edit `shoot.mjs`, `verify.mjs` or any page generator.
- Do not open or view any picture. Do not try to make a figure pass by adding style rules of your own.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. The block to append (copy exactly)
```css
/* ---- T1m: phone height, second pass ---- */
@media (max-width: 700px) {
  .tr-band .ol-sl-ans.ol-blocks .ol-sb { height: 44px; padding-top: 0; padding-bottom: 0; }
  .tr-tools { height: 40px; box-sizing: border-box; }
  .tr-main .ol-chap:not(.ol-closed) { min-height: 36px; padding-bottom: 2px; }
  .tr-main .ol-chap:not(.ol-closed) .ol-num { font-size: 28px; line-height: 1; }
}
```


## 10. Acceptance (run in this order)
1. `git diff --name-only` before committing lists only `docs/tracker-move/mockups/tracker-mock.css`, `docs/tracker-move/tools/notes.mjs`, files in `docs/tracker-move/pictures/` and `docs/tracker-move/mockups/*.html`.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1m-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1m-a.txt -` -> no output.
3. `grep -c 'T1m: phone height' docs/tracker-move/mockups/tracker-mock.css` -> `1`.
4. `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)"` -> `33`.


## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 printed `BASE_OK`.
- [ ] The block was appended exactly; only the two lines of step 7 were changed in `notes.mjs`.
- [ ] Steps 3 to 8 and acceptance 1 to 4 gave exactly the expected output.
- [ ] No picture was opened. Only allowed paths changed. No personal data, key or token was written.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1m-phone-height.result.md`, in this format:
```
# Result: T1m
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
2. `git commit -m "T1m: tighten the phone height once more" -m "Brief: docs/tracker-move/vibe-jobs/T1m-phone-height.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1m-phone-height.result.md && git commit -m "T1m: record the result"`
5. `git push origin claude/tracker-look-b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-look-b` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-changing steps and commit steps 1 and 2, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: the head subject `T1m: record the result`; only allowed paths changed; the block is byte-identical to section 9; the notes diff is two lines; it re-runs acceptance 2 and 4 and `verify.mjs`; it reads the figures of step 6 (at most 273 px at 360 px wide) and looks at the 360 px pictures.
