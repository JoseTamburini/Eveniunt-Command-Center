# B2-22: the C108 check and the turn of the year (part 2b)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The check C108 passes on every day of the year. On 1 to 3 January a heading three days old belongs to the year before, and the app rightly shows that year; the check expects none. Only the check changes: no app code.

## 2. Why
GitHub `Checks` failed on C108 on 1 January, on this branch and on `main` alike. The owner asked for the check to be fixed in this pull request.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `5fc07282fb5b26c0c86be75723505b8e39f36fb0`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 5fc07282fb5b26c0c86be75723505b8e39f36fb0 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK`. If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only `tracker/command-center/check.js`, and create `docs/tracker-move/vibe-jobs/B2-22-year.result.md`.
- Everything else is forbidden.

## 6. Facts
- `CHECK_ONLY=C108` runs the one check. It takes about a minute. Before the change it fails on 1 to 3 January and passes on other days. After the change it passes on every day.
- No built file changes: `npm run build` must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci`. Expected: exit code 0. Then `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium`, then the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Run `date +%F`, then `cd tracker && CHECK_ONLY=C108 PORT=18418 node command-center/check.js > c108.log 2>&1; echo "exit $?"; cd ..; tail -1 tracker/c108.log`. Report the date and the result. On 1 to 3 January the expected result is `exit 1` and `0/1 passed`; on any other day `exit 0` and `1/1 passed`. Both are fine: go on.
3. Run the patch of section 9 exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
4. Run `cd tracker && CHECK_ONLY=C108 PORT=18418 node command-center/check.js > c108.log 2>&1; echo "exit $?"; cd ..; tail -1 tracker/c108.log`. Expected `exit 0` and `1/1 passed; evidence/checks-only.json written`. Anything else: ESCALATE with `grep -A2 "^FAIL C108" tracker/c108.log | tail -2 | cut -c1-1500`.
5. Run `rm tracker/c108.log tracker/command-center/evidence/checks-only.json`, then `npm run build > build.log 2>&1; echo "exit $?"; rm build.log`. Expected `exit 0`.
6. Run `git status --porcelain`. Expected exactly one line: ` M tracker/command-center/check.js`. If a picture (`.png` or `.jpg`) is also listed, restore it with `git checkout -- <path>`.

## 8. Do not
- Do not change any other check, test or source file. Do not weaken or remove any other part of C108.
- Copy the code block exactly, character by character.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. The patch
```bash
python3 - <<'PYEOF'
import io
def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8', newline='').write(s)
def once(s, a, b):
    assert s.count(a) == 1, 'not found exactly once: ' + a[:70]
    return s.replace(a, b)

p = 'tracker/command-center/check.js'
s = rd(p)
# the heading of three days ago carries a year only when that day is in another year (1 to 3 January)
a = s.index(", withYear = ")
assert s.count(", withYear = ") == 1
b = s.index(";", a)
s = s[:a] + ", withYear = /[0-9]{4}$/.test(g.days[4].label) && /[0-9]{4}$/.test(g.days[2].label) === g.oldYear" + s[b:]
s = once(s, "return { days: out, rows: list.querySelectorAll('.log-row').length,", "const now = new Date(); now.setHours(0, 0, 0, 0); const oldYear = new Date(now.getTime() - 3 * 86400000).getFullYear() !== now.getFullYear();" + chr(10) + "        return { oldYear, days: out, rows: list.querySelectorAll('.log-row').length,")
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance
1. `git diff --numstat -- tracker/command-center/check.js` -> `3`, `2` and the file name.
2. `grep -c "g.oldYear" tracker/command-center/check.js` -> `1`.
3. `git status --porcelain` -> the one line of step 6.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 printed `BASE_OK`; step 0c printed `BROWSER_OK`.
- [ ] Step 2 ran before the change, and the date and result are reported.
- [ ] Step 3 printed `PATCHED`; step 4 showed `1/1 passed`.
- [ ] Only `check.js` is changed.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-22-year.result.md`, in this format:
```
# Result: B2-22
Status: DONE | DONE-NOT-RUN | ESCALATE
Head commit: <full hash of the work commit>
Files changed: <one per line>
## Steps
<n>: ran `<command>` -> <last 5 lines of output, verbatim>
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
2. `git commit -m "B2-22: C108 and the turn of the year" -m "Brief: docs/tracker-move/vibe-jobs/B2-22-year.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-22-year.result.md && git commit -m "B2-22: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.
