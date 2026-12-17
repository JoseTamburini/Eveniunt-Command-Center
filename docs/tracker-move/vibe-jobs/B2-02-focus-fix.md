# B2-02: the focus fix (a typed field keeps its cursor and text when the page redraws by itself)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Make the four tests of B2-01 pass: when the page redraws on its own (another window saved, a cloud sync finished, the screen changed size), the level field or the find box the player is typing in keeps its cursor and its text. One small helper is added to `tracker/src/app/ui.js` and used at the five places that redraw by themselves. Rebuild, and add the new test file to the `test:browser` script.

## 2. Why
Part of the Tracker move (TR-D3). Today another window's save throws away the field being typed in. B2-01 wrote the tests and showed them failing; this job makes them pass without touching the saved data, `save.js`, or how anything looks.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `e69ae734355b34d4d76a53cde24ab52f8c28b39e`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor e69ae734355b34d4d76a53cde24ab52f8c28b39e HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `docs/tracker-move/vibe-jobs/B2-02-focus-fix.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), every test file, `tracker/command-center/`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`, and any picture.

## 6. Facts
- `tracker/src/app/ui.js` redraws the whole page by itself in five places: the screen-size listener `soloChange`, the `resize` listener, the cloud `synced` function, `checkOtherTab`, and `ET.onSaveMerged`. Each redraw destroys the focused level field (`input.lvl`) or the find box (`#find`).
- The helper `keepTyping(redraw)` notes the focused field and its text, runs the redraw, then focuses the new field with the same text. A number field cannot take a cursor position, so for it the helper briefly makes the field a text field, puts the cursor at the end, and makes it a number field again.
- The patch below fails loudly (an `assert`) if any text it replaces is not found exactly once.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. That is normal here. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (about 3 minutes, passwordless `sudo`; wait, do not interrupt), then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy or network workaround, and never write a proxy address, user name or password anywhere. If the browser still does not start, every step that needs it is **NOT RUN**: write `NOT RUN (browser cannot start in this sandbox)` for each, set `Status: DONE-NOT-RUN`, copy the exact error into Notes, and carry on with the steps that need no browser.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9A exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
3. Run `git diff --stat | cat`. Expected: exactly two files, `package.json` and `tracker/src/app/ui.js`, with `2 files changed`.
4. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -3 build1.log | cut -c1-200`. Expected: `exit 1` and a last line starting `DIFFERENT:` that names `tracker/dist/eveniunt-tracker.html`, `tracker/site/sw.js` and `tracker/site/index.html`. If it says `exit 0` and `git status --porcelain` shows no built file changed, ESCALATE. Any other failure: ESCALATE with the last 30 lines of `build1.log`.
5. Run `npm run build > build2.log 2>&1; echo "exit $?"`. Expected: `exit 0`. Then `rm build1.log build2.log` and run `git status --porcelain | sort`. Expected exactly these five lines: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/ui.js`.
6. Run `cd tracker && node tests/tracker-safety-focus.test.js > focus-run.log 2>&1; cd ..`. Then `grep -E "^(not )?ok|^# (pass|fail)" tracker/focus-run.log | cut -c1-90`. Expected: four `ok` lines (1 to 4), `# pass 4`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A6 "error:" tracker/focus-run.log | head -40`. Then `rm tracker/focus-run.log`.
7. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-gameorder-ui.test.js > old-run.log 2>&1; cd ..` (about 10 minutes; wait). Then `grep -E "^# (tests|pass|fail)" tracker/old-run.log`. Expected: `# fail 0` and `# pass` equal to `# tests` (48 on the base). Then `rm tracker/old-run.log`. One failure named `hosted site: cloud sync signs in once (gate 1E)` may be flaky: run only that test once more with `cd tracker && node --test --test-name-pattern="gate 1E" tests/ui.test.js; cd ..` and report both results. Never edit it.
8. These runs rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the same five lines as step 5, nothing else.

## 8. Do not
- Do not change `tracker/src/core/`, any test, or anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. The patch (run from the repository root)
```bash
python3 - <<'PYEOF'
import io
def patch(path, pairs):
    s = io.open(path, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, 'not found exactly once: ' + a[:60]
        s = s.replace(a, b)
    io.open(path, 'w', encoding='utf-8', newline='').write(s)

HELPER = """  // A redraw nobody asked for (another window saved, a cloud sync finished, the screen changed size) must not take the
  // cursor out of the level field or the find box being typed in: note which one it is and its text, redraw, put both back.
  // (A number field cannot take a cursor position, so for it the cursor goes to the end of the text.)
  function keepTyping(redraw) {
    var a = document.activeElement, page = $('#page'), keep = null;
    if (a && page && page.contains(a) && (a.id === 'find' || (a.classList && a.classList.contains('lvl')))) keep = { id: a.id, k: a.dataset.k, c: a.dataset.c, v: a.value };
    redraw();
    if (!keep) return;
    var n = keep.id ? $('#find') : $('.lvl[data-k="' + CSS.escape(keep.k) + '"][data-c="' + keep.c + '"]', $('#page'));
    if (!n) return;
    n.focus({ preventScroll: true }); n.value = keep.v;
    var t = n.type; if (t === 'number') n.type = 'text';
    try { n.setSelectionRange(keep.v.length, keep.v.length); } catch (e) {}
    if (t === 'number') n.type = t;
  }
"""
patch('tracker/src/app/ui.js', [
  ("  function cw() { return colWidth(); }\n", "  function cw() { return colWidth(); }\n" + HELPER),
  ("var soloChange = function () { if (ST) render(); };", "var soloChange = function () { if (ST) keepTyping(render); };"),
  ("if (UI.view === 'sec') renderLedger(); } }, 200); });", "if (UI.view === 'sec') keepTyping(renderLedger); } }, 200); });"),
  ("ET.saveState(ST, true); render(); CLOUD.last = 'Synced at '", "ET.saveState(ST, true); keepTyping(render); CLOUD.last = 'Synced at '"),
  ("ET.migrateAliases(IDX, ST); render(); toast('Updated with changes made in another window');", "ET.migrateAliases(IDX, ST); keepTyping(render); toast('Updated with changes made in another window');"),
  ("ET.migrateAliases(IDX, ST); render(); toast('Combined with changes made in another window');", "ET.migrateAliases(IDX, ST); keepTyping(render); toast('Combined with changes made in another window');"),
])
patch('package.json', [
  ("tests/tracker-safety-taps.test.js tests/tracker-gameorder-ui.test.js", "tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-gameorder-ui.test.js"),
])
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly the five lines of step 5.
2. `git diff --stat -- tracker/src/app/ui.js | tail -1` -> a line containing `1 file changed`.
3. `grep -c "keepTyping(" tracker/src/app/ui.js` -> `6` (the helper and five uses). `grep -c "render()" tracker/src/app/ui.js` is not checked.
4. `git diff --name-only -- tracker/src/core tracker/command-center crafting .github .claude` -> no output.
5. `grep -c "tracker-safety-focus.test.js" package.json` -> `1`.
6. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the five lines (a third build changes nothing).

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 2 printed `PATCHED`.
- [ ] Step 4 exit 1 with `DIFFERENT:`, step 5 exit 0.
- [ ] Step 6 showed `# pass 4` and `# fail 0`.
- [ ] Step 7 showed `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the five files of step 5 are changed; no picture, log or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B2-02-focus-fix.result.md`, in this format:
```
# Result: B2-02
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
1. `git add package.json tracker/src/app/ui.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-02: keep the cursor and text of a field being typed in when the page redraws by itself" -m "Brief: docs/tracker-move/vibe-jobs/B2-02-focus-fix.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-02-focus-fix.result.md && git commit -m "B2-02: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip steps 2 to 5 and commit steps 1 and 2, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-02: record the result`; only the five files and the result file changed; `ui.js` differs from the base only by the patch of section 9A; the built copies are exactly what `npm run build` writes; the four focus tests and the old tests pass; `tracker/src/core/save.js` is untouched.
