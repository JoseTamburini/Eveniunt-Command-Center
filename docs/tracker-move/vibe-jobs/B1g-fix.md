# B1g: the fix for "Keep the game's order", rebuilt files, and the new tests registered

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Make the two-line fix so the Tracker keeps the saved setting `gameOrder`; update the three old expectations that listed only five settings; register the two new test files from the earlier jobs in `package.json`; rebuild the built copies; run the unit and browser tests. This is the first job that changes the real Tracker. The only visible change for a player: "Keep the game's order" no longer turns itself off.

## 2. Why
The tests of jobs B1e and B1f fail on today's code (that was the proof the fault is real). With the fix they pass. The built copies are committed files and must be rebuilt, or a module with an old copy would drop the setting when it writes the shared save.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-1`. Base commit: `47d77e8f10f5f9d86c1e96e9875ee51200763328`.
- Run: `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor 47d77e8f10f5f9d86c1e96e9875ee51200763328 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only these 11 files: `tracker/src/core/model.js`, `tracker/src/core/merge.js`, `package.json`, `tracker/tests/core.test.js`, `tracker/tests/tracker-safety.test.js`, and the six built files `npm run build` rewrites (`tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`, `tracker/command-center/site/core/model.js`, `tracker/command-center/site/core/merge.js`, `tracker/command-center/site/sw.js`), plus the result file `docs/tracker-move/vibe-jobs/B1g-fix.result.md`.
- Forbidden, in particular: `tracker/src/core/save.js` (must stay byte-identical), `crafting/` (the Atelier must not change), `package-lock.json`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, and every other source or test.

## 6. Facts
- `tracker/src/core/model.js` line 101 builds the settings of a checked state from five names; `tracker/src/core/merge.js` has the same five in a list `SETTINGS`. The fix adds a sixth, `gameOrder`, to each.
- `npm run build` rewrites the built copies and then compares: when a built copy changed it prints `DIFFERENT: ...` and exits with code 1, but the files ARE rewritten. Running it a second time changes nothing and exits 0. So the first run is EXPECTED to exit 1 with exactly the three files `tracker/dist/eveniunt-tracker.html, tracker/site/sw.js, tracker/site/index.html` named, and the second run must exit 0.
- After the fix, a checked state always holds `gameOrder` (false by default), so three old expectations change: `tracker/tests/core.test.js` line 396 (the red-team test lists the settings), and in `tracker/tests/tracker-safety.test.js` the comparison of settings with the fixture (the fixture file holds five settings; the test now ignores a `gameOrder` that is false).
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output.
2. Apply the fix. Run `sed -i "s/gold: s.gold !== false };/gold: s.gold !== false, gameOrder: s.gameOrder === true };/" tracker/src/core/model.js` and `sed -i "s/const SETTINGS = \['countLimited', 'countGone', 'countUnknown', 'links', 'gold'\];/const SETTINGS = ['countLimited', 'countGone', 'countUnknown', 'links', 'gold', 'gameOrder'];/" tracker/src/core/merge.js`. Then run `grep -c "gameOrder: s.gameOrder === true" tracker/src/core/model.js` and `grep -c "'gold', 'gameOrder'" tracker/src/core/merge.js`. Expected: `1` and `1`.
3. Update the red-team expectation. Run `sed -i "396s/links: true, gold: true });/links: true, gold: true, gameOrder: false });/" tracker/tests/core.test.js`. Then run `grep -c "gold: true, gameOrder: false" tracker/tests/core.test.js`. Expected: `1`.
4. Update the TR-D1 test. Run these four commands in order: `sed -i "16a // a setting added later (gameOrder) reads false when a file has none: compare the five the fixture holds\nconst five = (s) => { const o = Object.assign({}, s); if (!o.gameOrder) delete o.gameOrder; return o; };" tracker/tests/tracker-safety.test.js`, then `sed -i "s/FIELDS.filter((f) => canon(st\[f\]) !== canon(SAVED\[f\]))/FIELDS.filter((f) => canon(f === 'settings' ? five(st[f]) : st[f]) !== canon(SAVED[f]))/" tracker/tests/tracker-safety.test.js`, then `sed -i "s/assert.deepEqual(st.settings, SAVED.settings);/assert.deepEqual(five(st.settings), SAVED.settings);/" tracker/tests/tracker-safety.test.js`, then `sed -i "s/assert.equal(canon(back\[f\]), canon(SAVED\[f\]), f);/assert.equal(canon(f === 'settings' ? five(back[f]) : back[f]), canon(SAVED[f]), f);/" tracker/tests/tracker-safety.test.js`. Then run `grep -c "five(" tracker/tests/tracker-safety.test.js`. Expected: `3` (three lines use the helper).
5. Register the new tests. Run `sed -i "s#node tests/tracker-safety.test.js && cd ../crafting#node tests/tracker-safety.test.js \&\& node tests/tracker-gameorder.test.js \&\& cd ../crafting#" package.json` and `sed -i "s#tests/tracker-safety-taps.test.js \&\& cd#tests/tracker-safety-taps.test.js tests/tracker-gameorder-ui.test.js \&\& cd#" package.json`. Then run `grep -c "tracker-gameorder" package.json`. Expected: `2`. Then run `grep -c "tests/tracker-gameorder.test.js" package.json` and `grep -c "tests/tracker-gameorder-ui.test.js" package.json`. Expected: `1` and `1`.
6. Run `cd tracker && node tests/tracker-gameorder.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; node tests/tracker-safety.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; cd ..`. Expected: `# tests 6`, `# pass 6`, `# fail 0`, then `# tests 3`, `# pass 3`, `# fail 0`.
7. Run `npm run build > /tmp/build1.log 2>&1; echo "exit $?"; grep DIFFERENT /tmp/build1.log`. Expected: `exit 1` and one `DIFFERENT:` line naming exactly `tracker/dist/eveniunt-tracker.html`, `tracker/site/sw.js` and `tracker/site/index.html` (with a path prefix). Then run `npm run build > /tmp/build2.log 2>&1; echo "exit $?"`. Expected: `exit 0`. If the first build exits 0, or names other files, or the second does not exit 0, stop and ESCALATE with the logs.
8. Run `git status --porcelain`. Expected exactly these 11 lines (order may differ), each starting with ` M `: `package.json`, `tracker/command-center/site/core/merge.js`, `tracker/command-center/site/core/model.js`, `tracker/command-center/site/sw.js`, `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`, `tracker/src/core/merge.js`, `tracker/src/core/model.js`, `tracker/tests/core.test.js`, `tracker/tests/tracker-safety.test.js`. Then run `git diff --name-only | grep -c -E "save.js|crafting/"`. Expected: `0`.
9. Run `npm run test:unit > /tmp/unit.log 2>&1; echo "exit $?"; grep -c "^not ok" /tmp/unit.log`. Expected: `exit 0` and `0`.
10. Run `npm run test:browser > /tmp/browser.log 2>&1; echo "exit $?"; grep -c "TR-G3" /tmp/browser.log; grep -c "^not ok" /tmp/browser.log; git checkout -- crafting/tests/screenshots/phone-crafting.png; git status --porcelain | wc -l`. Expected: `exit 0`, a number of at least `3`, `0`, and `11`. (This takes about 15 minutes: wait for it. If the harness stops you at its time limit, run the same command detached and read its log. If exactly one older test, "hosted site: cloud sync signs in once ... (gate 1E)", fails, run the command once more and report both runs; do not change that test.)

## 8. Do not
- Do not change any file outside section 5. Do not touch `save.js` or `crafting/`.
- Do not weaken, skip or delete a test to get a green run. If anything other than what a step says happens, stop and ESCALATE.
- Do not commit `crafting/tests/screenshots/phone-crafting.png` or any picture. No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
No code files: every edit is a command in section 7.

## 10. Acceptance (run in this order)
1. `git diff --name-only | wc -l` -> `11` (before the result file is created).
2. `cd tracker && node tests/tracker-gameorder.test.js 2>&1 | grep -E "^# (pass|fail)"; cd ..` -> `# pass 6`, `# fail 0`.
3. `cd tracker && timeout 110 node tests/tracker-gameorder-ui.test.js 2>&1 | grep -E "^# (pass|fail)"; cd ..` -> `# pass 3`, `# fail 0`.
4. `npm run build > /tmp/build3.log 2>&1; echo "exit $?"; git status --porcelain | wc -l` -> `exit 0`, `11`.
5. `cmp tracker/src/core/save.js <(git show HEAD:tracker/src/core/save.js) && echo SAVE_SAME` -> `SAVE_SAME`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 printed `BASE_OK`; steps 0b and 0c ran and `BROWSER_OK` was printed.
- [ ] Step 7: the first build exited 1 naming exactly three files; the second exited 0.
- [ ] Step 8 listed exactly the 11 files; `save.js` and `crafting/` unchanged.
- [ ] `npm run test:unit` exited 0 with no `not ok`; `npm run test:browser` exited 0 with no `not ok`; the picture `phone-crafting.png` was restored.
- [ ] No test was weakened or skipped. No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file (restore the other files first with `git checkout -- .`). Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B1g-fix.result.md`, in this format:
```
# Result: B1g
Status: DONE | DONE-NOT-RUN | ESCALATE
Head commit: <full hash of the work commit>
Files changed: <one per line>
## Steps
<n>: ran `<command>` -> <last 8 lines of output, verbatim>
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
1. `git add package.json tracker/src/core/model.js tracker/src/core/merge.js tracker/tests/core.test.js tracker/tests/tracker-safety.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/command-center/site/core/model.js tracker/command-center/site/core/merge.js tracker/command-center/site/sw.js`
2. `git commit -m "B1g: keep the game's order setting in the save; rebuild; register the new tests" -m "Brief: docs/tracker-move/vibe-jobs/B1g-fix.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B1g-fix.result.md && git commit -m "B1g: record the result"`
5. `git push origin claude/tracker-build-1`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-1` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again (acceptance 3 and 4 then print nothing and `0`, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B1g: record the result`; exactly the 11 allowed files changed in the work commit; the two fix lines are present in the source and in the four built copies; `save.js` and `crafting/` are untouched; the new tests pass; the unit and browser suites are green.
