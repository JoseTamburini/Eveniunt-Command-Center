# B2-F11: make four level tests independent of the machine's speed (tests only; the app is not changed)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Four browser tests of the waiting question only pass when the machine types within 0.2 seconds of clicking a level field. One of them failed this way in GitHub's checks. This job makes each of them go to the field and type the first character in one step, so no timing is involved. Only three test files change.

## 2. Why
The checks must be green before part 2a of the Tracker move can ship. The record is in `docs/tracker-move/review-2a-adjudication.md` (Round 8).

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `fcf61c4ce1be23b2d065ee38ea4c32d811025a22`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor fcf61c4ce1be23b2d065ee38ea4c32d811025a22 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/tests/tracker-review5.test.js`, `tracker/tests/tracker-review6.test.js`, `tracker/tests/tracker-review7.test.js`; and create `docs/tracker-move/vibe-jobs/B2-F11-test-timing.result.md`.
- Everything else is forbidden, in particular `tracker/src/`, `tracker/dist/`, `tracker/site/`, `package.json`, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The three test files pass today on a fast machine and must pass after the change: `# pass 11` (review5), `# pass 8` (review6), `# pass 6` (review7). Each takes one to three minutes.
- The sixteen Tracker browser test files give `# tests 136` and `# pass 136`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- This job changes no built file: `npm run build` must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9 exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
3. Run `git status --porcelain | sort`. Expected exactly these three lines, in this order: ` M tracker/tests/tracker-review5.test.js`, ` M tracker/tests/tracker-review6.test.js`, ` M tracker/tests/tracker-review7.test.js`.
4. Run `npm run build > build1.log 2>&1; echo "exit $?"`. Expected `exit 0`. Anything else: ESCALATE with the last 30 lines of `build1.log`. Then `rm build1.log`.
5. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 136`, `# pass 136`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
6. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the three lines of step 3, nothing else.

## 8. Do not
- Do not change anything outside section 5.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly (run from the repository root)
```bash
python3 - <<'PYEOF'
import io
def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8', newline='').write(s)
def once(s, a, b):
    assert s.count(a) == 1, 'not found exactly once: ' + a[:70]
    return s.replace(a, b)

select = """const selectAndType = async (page, text) => { await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(text); };
"""
helper = select + """// A waiting question is held back only while a level is being typed in. Going to a field and typing the first character
// there is therefore done in one step inside the page: between a click and the first key there is a moment in which the
// question may open over the field, and whether it does would depend on how fast the machine is.
const startTyping = (page, k, c, text) => page.evaluate((a) => {
  const n = document.querySelector('.lvl[data-k="' + a[0] + '"][data-c="' + a[1] + '"]');
  if (document.querySelector('#dlg[open]')) throw new Error('a question is already open');
  n.focus();
  if (document.activeElement !== n) throw new Error('the level did not take the cursor');
  n.value = a[2];
  n.dispatchEvent(new Event('input', { bubbles: true }));
}, [k, c, text]);
"""

p = 'tracker/tests/tracker-review5.test.js'
s = rd(p)
s = once(s, select, helper)
s = once(s, """  await x.page.waitForTimeout(1500);
  await field(x.page, x.k, 'c1').click();
  await selectAndType(x.page, '100');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(1500);
  assert.equal(await dialogs(x.page), 0);
""", """  await x.page.waitForTimeout(1500);
  await startTyping(x.page, x.k, 'c1', '100');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(1500);
  assert.equal(await dialogs(x.page), 0);
""")
wr(p, s)

p = 'tracker/tests/tracker-review6.test.js'
s = rd(p)
s = once(s, select, helper)
s = once(s, """  await x.page.waitForTimeout(1500);
  await field(x.page, x.k, 'c1').click();
  return x;
}
""", """  await x.page.waitForTimeout(1500);
  return x;
}
""")
s = once(s, """  const x = await waiting();
  await selectAndType(x.page, '6');
""", """  const x = await waiting();
  await startTyping(x.page, x.k, 'c1', '6');
""")
s = once(s, """  const x = await waiting();
  await x.page.keyboard.press('Tab');
""", """  const x = await waiting();
  await field(x.page, x.k, 'c1').click();
  await x.page.keyboard.press('Tab');
""")
wr(p, s)

p = 'tracker/tests/tracker-review7.test.js'
s = rd(p)
s = once(s, select, helper)
s = once(s, """  await field(x.page, x.k, 'c1').click();
  await selectAndType(x.page, '6');
  await x.page.waitForTimeout(500);
""", """  await startTyping(x.page, x.k, 'c1', '6');
  await x.page.waitForTimeout(500);
""")
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly the three lines of step 3.
2. `grep -c "const startTyping" tracker/tests/tracker-review5.test.js tracker/tests/tracker-review6.test.js tracker/tests/tracker-review7.test.js` -> each file `:1`.
3. `git diff --name-only -- tracker/src tracker/dist tracker/site package.json crafting .github .claude` -> no output.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 2 printed `PATCHED`.
- [ ] Step 4 showed `exit 0`.
- [ ] Step 5 showed `# tests 136`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the three test files are changed; no picture, log or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-F11-test-timing.result.md`, in this format:
```
# Result: B2-F11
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
1. `git add tracker/tests/tracker-review5.test.js tracker/tests/tracker-review6.test.js tracker/tests/tracker-review7.test.js`
2. `git commit -m "B2-F11: level tests no longer depend on the machine's speed" -m "Brief: docs/tracker-move/vibe-jobs/B2-F11-test-timing.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-F11-test-timing.result.md && git commit -m "B2-F11: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-F11: record the result`; only the allowed files changed; the three test files are byte-identical to what section 9 produces; they pass with and without a pause after each click and still fail on the older builds they were written against; the other Tracker browser tests pass.
