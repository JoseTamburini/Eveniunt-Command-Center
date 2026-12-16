# B1i: the two review notes (a new Tracker state lists gameOrder; the check ignores the default only in the Tracker's settings)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Two small clean-ups found by the review of the first pull request: (1) a brand-new Tracker state lists `gameOrder: false` in its default settings (`tracker/src/core/model.js`); (2) in `tracker/command-center/check.js` the block `C29-C40` ignores a missing or `false` `gameOrder` only inside the Tracker's settings, instead of anywhere in the compared record. Then rebuild the built copies and run the tests.

## 2. Why
(1) makes the default match what the save check fills in. (2) stops the earlier check helper from hiding a stray `gameOrder: false` somewhere else. No visible change for a player.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-1`. Base commit: `c47d3b0eba42e3fb9c70d4d076057519eef1ee9e`.
- Run: `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor c47d3b0eba42e3fb9c70d4d076057519eef1ee9e HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only these 7 files: `tracker/src/core/model.js`, `tracker/command-center/check.js`, and the five built files `npm run build` rewrites (`tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`, `tracker/command-center/site/core/model.js`, `tracker/command-center/site/sw.js`), plus the result file `docs/tracker-move/vibe-jobs/B1i-notes.result.md`.
- Running tests rewrites tracked pictures and creates untracked files; steps 7 and 8 remove them. Forbidden: everything else, in particular `tracker/src/core/save.js` (byte-identical), `tracker/src/core/merge.js`, `package.json`, `crafting/`, other tests, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- `npm run build` rewrites the built copies and then compares: when a built copy changed it prints `DIFFERENT: ...` and exits 1 (the files ARE rewritten); a second run exits 0 and changes nothing. The first run is EXPECTED to exit 1 naming exactly `tracker/dist/eveniunt-tracker.html, tracker/site/sw.js, tracker/site/index.html`.
- The check starts local servers on the port in `PORT` and the four after it; some machines have `PORT` preset to a busy port, so the steps set `PORT=18418` (try `PORT=28418` if it reports a port in use, and say so).
- `CHECK_ONLY=C29-C40 npm run check` runs only that block (about 5 minutes, longer than one command window: run it detached and poll). The browser suite `npm run test:browser` takes about 15 minutes: also detached and polled. Running them rewrites tracked pictures under `tracker/command-center/evidence/` and `crafting/tests/screenshots/` and creates untracked files; none may be committed.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output.
2. Run `sed -i "s/settings: { countLimited: false, countGone: false, countUnknown: false, links: true, gold: true },/settings: { countLimited: false, countGone: false, countUnknown: false, links: true, gold: true, gameOrder: false },/" tracker/src/core/model.js`. Then run `grep -c "links: true, gold: true, gameOrder: false }," tracker/src/core/model.js`. Expected: `1`.
3. Run `sed -i "s/(k, x) => (k === 'gameOrder' \&\& x === false ? undefined : x \&\& typeof x === 'object'/(k, x) => (x \&\& typeof x === 'object'/" tracker/command-center/check.js`, then `sed -i "s/const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));/\/\/ a Tracker section that has no gameOrder (a save made before the setting existed) equals one that holds false\n      const noDefault = (r) => { const c = JSON.parse(JSON.stringify(r)); const s = c \&\& c.modules \&\& c.modules.tracker \&\& c.modules.tracker.settings; if (s \&\& s.gameOrder === false) delete s.gameOrder; return c; };\n      const same = (a, b) => JSON.stringify(sorted(noDefault(a))) === JSON.stringify(sorted(noDefault(b)));/" tracker/command-center/check.js`. Then run `grep -c "k === 'gameOrder'" tracker/command-center/check.js` and `grep -c "const noDefault" tracker/command-center/check.js` and `grep -c "sorted(noDefault(a))" tracker/command-center/check.js`. Expected: `0`, `1` and `1`.
4. Run `npm run build > /tmp/i1.log 2>&1; echo "exit $?"; grep DIFFERENT /tmp/i1.log`. Expected: `exit 1` and one `DIFFERENT:` line naming exactly `tracker/dist/eveniunt-tracker.html`, `tracker/site/sw.js` and `tracker/site/index.html`. Then run `npm run build > /tmp/i2.log 2>&1; echo "exit $?"`. Expected: `exit 0`. Otherwise stop and ESCALATE with the logs.
5. Run `git status --porcelain`. Expected exactly these 7 lines (order may differ), each starting with ` M `: `tracker/command-center/check.js`, `tracker/command-center/site/core/model.js`, `tracker/command-center/site/sw.js`, `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`, `tracker/src/core/model.js`. Then run `git diff --name-only | grep -c -E "save.js|merge.js|crafting/"`. Expected: `0`.
6. Run `npm run test:unit > /tmp/iu.log 2>&1; echo "exit $?"; grep -ac "^not ok" /tmp/iu.log`. Expected: `exit 0` and `0`.
7. Run the check block detached: `(PORT=18418 CHECK_ONLY=C29-C40 npm run check > /tmp/ic.log 2>&1; echo "exit $?" >> /tmp/ic.log) > /dev/null 2>&1 &`, then poll with `sleep 100; grep -a "^exit" /tmp/ic.log` until `exit 0` appears (at most 15 minutes). Then run `grep -acE "^FAIL" /tmp/ic.log` and `grep -aE "^PASS C(30|31|32|34|35|37|38|40) " /tmp/ic.log | cut -c1-9`. Expected: `0`, then the eight lines `PASS C30` `PASS C31` `PASS C32` `PASS C34` `PASS C35` `PASS C37` `PASS C38` `PASS C40`. Then clean up: `git checkout -- tracker/command-center/evidence docs/lists-redesign 2>/dev/null; rm -f tracker/command-center/evidence/checks-only.json; git clean -fdq docs/lists-redesign/build tracker/command-center/evidence`.
8. Run the browser suite detached: `(npm run test:browser > /tmp/ib.log 2>&1; echo "exit $?" >> /tmp/ib.log) > /dev/null 2>&1 &`, then poll with `sleep 100; grep -a "^exit" /tmp/ib.log` until an `exit` line appears (about 15 minutes, at most 30). Expected: `exit 0`. Then run `grep -ac "^not ok" /tmp/ib.log`. Expected: `0`. If exactly one older test, "hosted site: cloud sync signs in once ... (gate 1E)", fails, run the suite once more and report both runs; do not change that test. Then restore pictures: `git checkout -- crafting/tests/screenshots/phone-crafting.png tracker/command-center/evidence 2>/dev/null; git clean -fdq tracker/command-center/evidence`. Then run `git status --porcelain | wc -l`. Expected: `7`.

## 8. Do not
- Do not change anything but what the steps say. Do not weaken, skip or delete a test or check. If anything differs from a step's expected result, stop and ESCALATE.
- Do not commit pictures, logs or evidence files. No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
No code files: every edit is a command in section 7.

## 10. Acceptance (run in this order)
1. `git diff --name-only | wc -l` -> `7` (before the result file is created).
2. `npm run build > /tmp/i3.log 2>&1; echo "exit $?"; git status --porcelain | wc -l` -> `exit 0`, `7`.
3. `cmp tracker/src/core/save.js <(git show HEAD:tracker/src/core/save.js) && echo SAVE_SAME` -> `SAVE_SAME`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 printed `BASE_OK`; steps 0b and 0c ran and `BROWSER_OK` was printed.
- [ ] Step 4: first build exit 1 naming exactly three files; second exit 0.
- [ ] Step 5 listed exactly the 7 files; `save.js`, `merge.js` and `crafting/` unchanged.
- [ ] Unit tests exit 0; the check block shows no FAIL and the eight PASS lines; the browser suite exit 0 with no `not ok`.
- [ ] No picture, log or evidence file is in the commit. No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file (restore the other files first with `git checkout -- .`). Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B1i-notes.result.md`, in this format:
```
# Result: B1i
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
1. `git add tracker/src/core/model.js tracker/command-center/check.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/command-center/site/core/model.js tracker/command-center/site/sw.js`
2. `git commit -m "B1i: a new Tracker state lists gameOrder; the check ignores the default only in the Tracker settings" -m "Brief: docs/tracker-move/vibe-jobs/B1i-notes.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B1i-notes.result.md && git commit -m "B1i: record the result"`
5. `git push origin claude/tracker-build-1`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-1` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again (acceptance 3 and 4 then print nothing and `0`, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B1i: record the result`; exactly the 7 allowed files in the work commit; the diff is the three edits; `save.js` and `merge.js` untouched; builds idempotent; then Claude runs the whole check suite once more.
