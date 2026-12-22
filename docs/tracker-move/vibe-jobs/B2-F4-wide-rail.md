# B2-F4: restore the full-width rail (owner's decision), keep the status line fix

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The owner saw both looks and chose the full-width rail. Undo the narrower rail of B2-F3 and nothing else: from 701 px the rail is 232 px again, and the narrow name column with eight characters (about 109 px at 701 px) is an accepted exception, never under 100 px. The status line fix of B2-F3 (Undo at least 40 x 40 px on a phone) stays. Tests first.

## 2. Why
Part of the Tracker move into the new look, part 2a. The narrower rail was a trial for the outside review's finding O3; the decision is recorded in `docs/tracker-move/review-2a-adjudication.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `2f983ae8badfb76f2894d549fa2d94aba3a147b0`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor 2f983ae8badfb76f2894d549fa2d94aba3a147b0 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/tracker.css`, `tracker/src/app/ui.js`, `tracker/command-center/check.js`, `tracker/tests/tracker-review-layout.test.js`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `docs/tracker-move/vibe-jobs/B2-F4-wide-rail.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), every other test file, `package.json`, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The test file `tracker/tests/tracker-review-layout.test.js` has eight tests. You replace it with section 9A. On today's build three of them (the rail at 701, 768 and 860 px) give `not ok` and five pass. After the change all eight pass.
- The check C245 passes today and must still pass after the change (its name column floor goes back to 100 px).
- The ten Tracker browser test files give `# tests 88` and `# pass 88`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Replace the whole content of `tracker/tests/tracker-review-layout.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-review-layout.test.js > lay-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/lay-run.log | cut -c1-70`. Expected: `not ok 1`, `not ok 2`, `not ok 3`, `ok 4`, `ok 5`, `ok 6`, `ok 7`, `ok 8`, `# pass 5`, `# fail 3`. Anything else: ESCALATE with the output. Then `rm tracker/lay-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M tracker/command-center/check.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-review-layout.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:` that names `tracker/dist/eveniunt-tracker.html`, `tracker/site/sw.js` and `tracker/site/index.html`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-review-layout.test.js > lay-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/lay-run.log | cut -c1-70`. Expected: eight `ok` lines, `# pass 8`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/lay-run.log | head -40`. Then `rm tracker/lay-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `grep -E "^(PASS|FAIL) C245" tracker/c245.log | cut -c1-50` gives `PASS C245 The Tracker in look B, navigation (hoste`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 88`, `# pass 88`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-review-layout.test.js` (the whole file)
```js
'use strict';
// Outside review of part 2a, findings O3 and O4. (O3) Owner's decision 2026-12-22: the rail keeps its full width from 701 px;
// with eight characters and tick columns of at least 36 px the name column is narrow there (about 109 px at 701 px), accepted
// as an exception, and never under 100 px. (O4) The status line may wrap to two lines on a phone with a realistic character
// name, but never clips its text, never overflows, and Undo is at least 40 x 40 px.
// Real clicks in the built single file. Run: cd tracker && node tests/tracker-review-layout.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, n, name) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', String(n));
  for (let i = 0; i < n; i++) await page.fill('[data-name="' + i + '"]', name + ' ' + (i + 1));
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}

for (const width of [701, 768, 860]) {
  test('rail at ' + width + ': full width, and the name column keeps at least 100 px with eight characters', async () => {
    const { ctx, page, errors } = await open(width, 8, 'Character Number');
    await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
    await page.waitForSelector('.er .tk');
    const m = await page.evaluate(() => {
      const row = document.querySelector('.er'), side = document.querySelector('#side').getBoundingClientRect();
      const ticks = [...row.querySelectorAll('.tk')].map((t) => t.getBoundingClientRect().width);
      const clipped = [...document.querySelectorAll('#side .ol-ix')].filter((n) => n.scrollWidth > n.clientWidth + 1).length;
      return { rail: Math.round(side.width), name: Math.round(row.firstElementChild.getBoundingClientRect().width), tick: Math.min(...ticks), wide: document.documentElement.scrollWidth - window.innerWidth, clipped };
    });
    assert.ok(m.rail >= 224 && m.rail <= 240, 'the rail keeps its full width: ' + m.rail);
    assert.ok(m.name >= 100, 'the name column keeps at least 100 px: ' + m.name);
    assert.ok(m.tick >= 36, 'tick boxes stay at least 36 px: ' + m.tick);
    assert.ok(m.wide <= 0, 'no sideways scroll');
    assert.equal(m.clipped, 0, 'no rail line is clipped');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

for (const width of [861, 1440]) {
  test('rail at ' + width + ': unchanged at 232 px', async () => {
    const { ctx, page, errors } = await open(width, 2, 'Alba');
    const w = await page.evaluate(() => Math.round(document.querySelector('#side').getBoundingClientRect().width));
    assert.ok(w >= 224 && w <= 240, 'the rail keeps its width: ' + w);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

for (const width of [320, 360, 390]) {
  test('status line at ' + width + ': a long character name may wrap to two lines, nothing is clipped, Undo is at least 40 x 40', async () => {
    const { ctx, page, errors } = await open(width, 2, 'Character Number');
    await page.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'orchestrion'); });
    await page.waitForSelector('.gh .c[data-gc="c1"]');
    await page.locator('.gh .c[data-gc="c1"]').first().click();
    await page.locator('.gh .c[data-gc="c1"]').first().click();
    await page.waitForSelector('#toast .toast-btn');
    const m = await page.evaluate(() => {
      const t = document.querySelector('#toast'), b = t.querySelector('.toast-btn'), tr = t.getBoundingClientRect(), br = b.getBoundingClientRect(), bar = document.querySelector('#bottombar').getBoundingClientRect();
      return { h: Math.round(tr.height), w: Math.round(tr.width), vw: window.innerWidth, bottom: tr.bottom, barTop: bar.top, bw: br.width, bh: br.height, clipped: t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1, text: t.textContent };
    });
    assert.ok(m.h >= 40 && m.h <= 100, 'one or two lines, not a tall box: ' + m.h);
    assert.ok(m.w <= m.vw - 20, 'inside the window');
    assert.equal(m.clipped, false, 'the text is not clipped');
    assert.ok(m.bw >= 40 && m.bh >= 40, 'Undo is at least 40 x 40: ' + m.bw + ' x ' + m.bh);
    assert.ok(m.bottom <= m.barTop + 0.5, 'above the bottom bar');
    assert.ok(m.text.includes('Character Number 1'), 'it names the character in full');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
```

### 9B. The patch (run from the repository root)
```bash
python3 - <<'PYEOF'
import io
def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8', newline='').write(s)
def once(s, a, b):
    assert s.count(a) == 1, 'not found exactly once: ' + a[:70]
    return s.replace(a, b)

# the rail keeps its full width: the two lines that narrowed it go
p = 'tracker/src/app/tracker.css'
s = rd(p)
s = once(s, """
/* between 701 and 860 px the rail is narrower, so that with eight characters and tick columns of 36 px the name column keeps room */
@media (min-width: 701px) and (max-width: 860px) { .shell { grid-template-columns: 200px minmax(0, 1fr); gap: 0 16px; } }""", "")
wr(p, s)

# the name column line goes back to what it was
p = 'tracker/src/app/ui.js'
s = rd(p)
s = once(s, """var nameCol = w < 860 ? 170 : 260; // the name column keeps at least this much; the ticks share the rest""", """var nameCol = w < 520 ? 120 : w < 860 ? 170 : 260;""")
wr(p, s)

# the check C245: the name column floor is 100 px at every width again (accepted exception)
p = 'tracker/command-center/check.js'
s = rd(p)
s = once(s, """const colsGood = (m, n, w) =>""", """const colsGood = (m, n) =>""")
s = once(s, """m.name >= (w <= 860 ? 150 : 100) &&""", """m.name >= 100 &&""")
s = once(s, """ck[k] = colsGood(m, n, w);""", """ck[k] = colsGood(m, n);""")
assert s.count("""colsGood(await colsM(p), 8, 701)""") == 2, 'expected two broken-copy calls'
s = s.replace("""colsGood(await colsM(p), 8, 701)""", """colsGood(await colsM(p), 8)""")
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M tracker/command-center/check.js`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-review-layout.test.js`.
2. `grep -c "200px minmax" tracker/src/app/tracker.css` -> `0`.
3. `git diff 74798c2 -- tracker/src/app/ui.js | wc -l` -> `0` (the file is back to what it was before B2-F3).
4. `git diff 74798c2 --numstat -- tracker/src/app/tracker.css` -> `1`, `1` and the file name (only the status line rule differs from before B2-F3).
5. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html package.json crafting .github .claude` -> no output.
6. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 5` and `# fail 3` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 8` and `# fail 0`.
- [ ] Step 8 showed `PASS C245` and `1/1 passed`.
- [ ] Step 9 showed `# tests 88`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-F4-wide-rail.result.md`, in this format:
```
# Result: B2-F4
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
1. `git add tracker/command-center/check.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-review-layout.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-F4: the full-width rail is restored by the owner's decision" -m "Brief: docs/tracker-move/vibe-jobs/B2-F4-wide-rail.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-F4-wide-rail.result.md && git commit -m "B2-F4: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-F4: record the result`; only the allowed files changed; the changed sources are byte-identical to section 9; the three rail tests fail on the base build and pass after; C245 passes; the other Tracker browser tests pass; `tracker/src/core/save.js` is untouched.
