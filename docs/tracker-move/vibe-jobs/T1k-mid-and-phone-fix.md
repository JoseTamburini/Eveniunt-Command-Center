# T1k: fix the mid-width band and the phone height of the Tracker mock-ups

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Append one exact block of style rules to `docs/tracker-move/mockups/tracker-mock.css`, regenerate the pages, shoot the 33 pictures again and report the new figures.

## 2. Why
Two faults were found in the finished mock-ups. (a) From 701 to 1100 px wide with eight characters, the huge percentage overlaps the page title and the chapter head wraps badly. (b) On a 360 px phone the first row starts 334 px under the header, over the owner's limit of 273 px. The block below was tested by the orchestrator: with it, 720 px and 1024 px show the band stacked without overlap, and a 360 px phone shows the first row at about 274 px.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `848c7fe205d4aac4f419080991640df46e875575`.
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 848c7fe205d4aac4f419080991640df46e875575 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below. Do not open any picture.

## 5. Allowed and forbidden paths
- You may change only: `docs/tracker-move/mockups/tracker-mock.css` (append at the end, change nothing above).
- You may regenerate (by running the tools): every `docs/tracker-move/mockups/*.html` and every file in `docs/tracker-move/pictures/` (`*.png` and `measures.json`).
- You may create only: `docs/tracker-move/vibe-jobs/T1k-mid-and-phone-fix.result.md`.
- Everything else is forbidden, in particular `tracker/`, `crafting/`, every `dist/` and `site/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `docs/tracker-move-spec.md` and every file in `docs/tracker-move/tools/`.

## 6. Facts
- The block of section 9 is final. Copy it exactly; do not change a value, do not reorder, do not add rules.
- Limit to report against: on a 360 px phone the first row must start at most 273 px under the header (`firstRowFromHeader` in `measures.json`).
- Some pictures will still be over a limit after this job. That is allowed: report the figure, do not try to fix it.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output (a clean working tree).
2. Append the block of section 9 to the end of `docs/tracker-move/mockups/tracker-mock.css`: use `cat >> docs/tracker-move/mockups/tracker-mock.css <<'EOF'` with the block between that line and a line `EOF`, copied exactly, starting with an empty line. Expected: `git diff --stat` shows `1 file changed` and only insertions (about 28), no deletions.
3. Run `node docs/tracker-move/tools/make-mock.mjs`. Expected: sixteen `wrote ...html` lines then `make-mock: 16 pages`.
4. Run `node docs/tracker-move/tools/verify.mjs overview section section-open section-8 section-8-mid section-8-phone levels search options phone-index empty setup settings settings-file conflict parts --widths=1440,1024,720,360`. Expected: 64 `OK` lines and `verify: 64 OK, 0 FAIL`. If one fails, ESCALATE with its line.
5. Run `node docs/tracker-move/tools/shoot.mjs`. Expected: 33 lines starting `shot `, then exactly `shoot: 33 pictures, 0 with errors, 0 with outside requests, 0 with sideways scroll`. It takes a few minutes.
6. Run `node -e "const m=require('./docs/tracker-move/pictures/measures.json');for(const k of Object.keys(m))console.log(k,'band',m[k].bandHeight,'first-row',m[k].firstRowFromHeader,'rows',m[k].rowsInView,'sideways',m[k].sideways)"`. Copy its whole output into the result file. Expected: 33 lines; no figure is checked here, they are only reported.

## 8. Do not
- Do not change any file other than those of section 5. Do not edit `shoot.mjs`, `verify.mjs` or any page generator.
- Do not open or view any picture. Do not try to make a figure pass by adding style rules of your own.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. The block to append (copy exactly)
```css
/* ---- T1k: mid widths and the phone header ---- */
@media (min-width: 701px) and (max-width: 1100px) {
  .tr .tr-band { grid-template-columns: auto minmax(0, 1fr); grid-template-areas: "who who" "id id" "huge huge" "ans ans"; gap: 12px 16px; }
  .tr-huge { justify-items: start; }
  .tr-huge b { font-size: 72px; }
  .tr-band .ol-sl-ans.ol-blocks { justify-self: stretch; }
  .tr-main .ol-chap { grid-template-columns: auto minmax(0, 1fr); }
  .tr-main .ol-chap .ol-sum { grid-column: 1 / -1; justify-content: flex-start; }
}
@media (max-width: 700px) {
  .tr .mast-tools { flex-wrap: nowrap; gap: 8px; }
  .tr-tools { padding: 0; }
  .tr .mast-tools input { flex: 1 1 80px; width: auto; min-width: 0; }
  .tr .mast-tools button { flex: none; padding: 0 8px; }
}
@media (max-width: 700px) {
  .tr-main .ol-chap:not(.ol-closed) { grid-template-columns: auto minmax(0, 1fr) auto; min-height: 40px; }
  .tr-main .ol-chap:not(.ol-closed) .ol-num { font-size: 32px; min-width: 24px; }
  .tr-main .ol-chap:not(.ol-closed) h2 { font-size: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tr-main .ol-chap:not(.ol-closed) .ol-sum { flex-wrap: nowrap; gap: 6px; }
  .tr-main .ol-chap:not(.ol-closed):has(.ol-sum > :nth-child(3)) { grid-template-columns: auto minmax(0, 1fr) auto; }
  .tr-main .ol-chap:not(.ol-closed) .ol-sum:has(> :nth-child(3)) { grid-column: auto; justify-content: flex-end; flex-wrap: nowrap; padding: 0; }
}
```

## 10. Acceptance (run in this order)
1. `git diff --name-only` before committing lists only `docs/tracker-move/mockups/tracker-mock.css`, `docs/tracker-move/mockups/*.html` files and `docs/tracker-move/pictures/` files (no other path).
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1k-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1k-a.txt -` -> no output (the generator is deterministic).
3. `node -e "const m=require('./docs/tracker-move/pictures/measures.json');console.log(Object.keys(m).length)"` -> `33`.
4. `grep -c 'T1k: mid widths' docs/tracker-move/mockups/tracker-mock.css` -> `1`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 printed `BASE_OK`.
- [ ] The block was appended exactly, nothing above it changed.
- [ ] Steps 3 to 6 and acceptance 1 to 4 gave exactly the expected output.
- [ ] No picture was opened. Only allowed paths changed. No personal data, key or token was written.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1k-mid-and-phone-fix.result.md`, in this format:
```
# Result: T1k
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
1. `git add docs/tracker-move/mockups docs/tracker-move/pictures`
2. `git commit -m "T1k: fix the mid-width band and the phone height" -m "Brief: docs/tracker-move/vibe-jobs/T1k-mid-and-phone-fix.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1k-mid-and-phone-fix.result.md && git commit -m "T1k: record the result"`
5. `git push origin claude/tracker-look-b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-look-b` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-changing steps and commit steps 1 and 2, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: the head subject `T1k: record the result`; only allowed paths changed; the block is at the end of the CSS file and byte-identical to section 9; it re-runs acceptance 2 and 3 and `verify.mjs`; it reads the figures of step 6 (first row at most 273 px at 360 px wide) and looks at the 720, 1024 and 360 px pictures.
