# B1h: bring eight Command Center checks in line with the new default setting

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Change one line of `tracker/command-center/check.js` so that eight existing checks (C30, C31, C32, C34, C35, C37, C38, C40) compare the stored record without a `gameOrder` that is `false`, then run the one check block that holds them and show all eight pass.

## 2. Why
After the fix of job B1g a checked Tracker state always holds `gameOrder` (false when never switched on). When the main Settings rewrites the shared save, the Tracker's part gains that default key. Those eight checks say "the whole stored record is as before plus the new name"; a default key that was missing and is now `false` is not a change to the player's data, so the comparison should treat a missing `gameOrder` and a `false` one as equal. Nothing else changes: a `gameOrder` that is `true` is still compared.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-1`. Base commit: `a8fe3b964cf81748620052fb565816ecc4900ecb`.
- Run: `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor a8fe3b964cf81748620052fb565816ecc4900ecb HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/command-center/check.js` (one line, step 2), and create `docs/tracker-move/vibe-jobs/B1h-checks.result.md`.
- Running the checks rewrites some tracked pictures and creates untracked files; step 5 removes them again. Nothing but the two paths above may remain changed.
- Forbidden: everything else, in particular `tracker/src/`, every built copy, `package.json`, other tests, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- In `tracker/command-center/check.js` the check block `C29-C40` starts at the line `await guard('C29-C40', async () => {` and defines a helper `sorted` (one line) used by `same(a, b)` to compare two records. Eight of its checks failed only because the stored record now carries `"gameOrder": false` inside the Tracker's settings.
- `CHECK_ONLY=C29-C40` runs only that block (the full run takes about 40 minutes and is not part of this job). The block takes about 4 minutes: it is longer than one command window, so start it detached and read its log.
- A run prints one line per check starting with `PASS ` or `FAIL ` and ends with the word `exit` plus a code when you add it as in step 3. It also writes `tracker/command-center/evidence/checks-only.json` (untracked) and may rewrite tracked pictures under `tracker/command-center/evidence/`; neither may be committed.
- The check starts local servers on the port in the environment variable `PORT` and the four ports after it (default 8418). Some machines have `PORT` preset to a port that is busy (3030 was seen), so step 3 sets `PORT=18418` itself. If it still reports a port in use, try `PORT=28418` and say so in the result file.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output.
2. Run `sed -i "s/const sorted = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x \&\& typeof x === 'object'/const sorted = (v) => JSON.parse(JSON.stringify(v, (k, x) => (k === 'gameOrder' \&\& x === false ? undefined : x \&\& typeof x === 'object'/" tracker/command-center/check.js`. Then run `grep -c "k === 'gameOrder' && x === false ? undefined" tracker/command-center/check.js` and `git diff --stat | tail -1`. Expected: `1` and ` 1 file changed, 1 insertion(+), 1 deletion(-)`.
3. Run the block detached: `(PORT=18418 CHECK_ONLY=C29-C40 npm run check > /tmp/h1.log 2>&1; echo "exit $?" >> /tmp/h1.log) > /dev/null 2>&1 &`. Then wait and poll with `sleep 100; grep -a "^exit" /tmp/h1.log` until a line `exit 0` appears (about 4 minutes; at most 12 minutes). Expected: `exit 0`.
4. Run `grep -acE "^FAIL" /tmp/h1.log` and `grep -aE "^PASS C(30|31|32|34|35|37|38|40) " /tmp/h1.log | cut -c1-9`. Expected: `0`, then eight lines `PASS C30`, `PASS C31`, `PASS C32`, `PASS C34`, `PASS C35`, `PASS C37`, `PASS C38`, `PASS C40` (in any order). If any check fails, stop and ESCALATE with the `FAIL` lines.
5. Clean up what the run left: `git checkout -- tracker/command-center/evidence docs/lists-redesign 2>/dev/null; rm -f tracker/command-center/evidence/checks-only.json; git clean -fdq docs/lists-redesign/build tracker/command-center/evidence`. Then run `git status --porcelain`. Expected exactly one line: ` M tracker/command-center/check.js`.
6. Run `npm run build > /tmp/h2.log 2>&1; echo "exit $?"; git status --porcelain | wc -l`. Expected: `exit 0` and `1` (the build changes nothing).

## 8. Do not
- Do not change anything but the one line. Do not weaken a check, delete one, or add a skip. If a check fails in step 4, stop and ESCALATE.
- Do not commit pictures, `checks-only.json` or any log. No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
No code files: the edit is the command in step 2.

## 10. Acceptance (run in this order)
1. `git diff --name-only` -> exactly `tracker/command-center/check.js` (before the result file is created).
2. `git diff | grep -c "^+.*k === 'gameOrder' && x === false"` -> `1`.
3. `grep -aE "^exit" /tmp/h1.log` -> `exit 0`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 printed `BASE_OK`; steps 0b and 0c ran and `BROWSER_OK` was printed.
- [ ] Step 4 showed no FAIL and the eight PASS lines.
- [ ] Step 5 left exactly one changed file; step 6 changed nothing.
- [ ] No picture, log or evidence file is in the commit. No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file (restore the other files first with `git checkout -- .`). Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B1h-checks.result.md`, in this format:
```
# Result: B1h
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
1. `git add tracker/command-center/check.js`
2. `git commit -m "B1h: checks C30 to C40 compare records without a default gameOrder" -m "Brief: docs/tracker-move/vibe-jobs/B1h-checks.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B1h-checks.result.md && git commit -m "B1h: record the result"`
5. `git push origin claude/tracker-build-1`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-1` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again (acceptance 3 and 4 then print nothing and `0`, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B1h: record the result`; only `check.js` (one line) and the result file changed; no picture or evidence file committed; then Claude runs the whole check suite once more.
