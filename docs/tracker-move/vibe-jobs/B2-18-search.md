# B2-18: the search page (part 2b, plan job 20)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
On the search page the first three lists found are open and the rest closed, and each title opens and closes its list. The band shows Done and Missing only. When nothing is found, a dashed line says what to do. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 20 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `031c325db65c49213e9be1a6b9e7b8a49206567b`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 031c325db65c49213e9be1a6b9e7b8a49206567b HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-search.test.js` and `docs/tracker-move/vibe-jobs/B2-18-search.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has five tests. On today's build all five give `not ok`. After the change all five pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The twenty-four Tracker browser test files give `# tests 196` and `# pass 196`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-search.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-search.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 5`, `# pass 0`, `# fail 5`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-search.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-search.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: five `ok` lines, `# pass 5`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-search.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 196`, `# pass 196`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-search.test.js`
```js
'use strict';
// The search page (look B): a chapter per list found, the first three open and the rest closed, each opening and closing
// on its own; Done and Missing in the band; a dashed line when nothing is found. Real keys in the built single file.
// Run: cd tracker && node tests/tracker-search.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
async function search(page, word) {
  if (!(await page.locator('#q').isVisible())) await page.click('[data-bar="search"]');
  await page.fill('#q', word);
  await page.waitForSelector('#page h1:has-text("' + word + '")');
  await page.waitForTimeout(500);
}
const state = (page) => page.evaluate(() => [...document.querySelectorAll('#ledger .lgroup')].map((g) => ({
  open: g.querySelector('[data-fold]').getAttribute('aria-expanded') === 'true', rows: g.querySelectorAll('.er').length })));
const title = (page, i) => page.locator('#ledger .lgroup [data-fold]').nth(i);

test('the first three lists found are open, the rest closed', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await search(page, 'chocobo');
    const s = await state(page);
    assert.ok(s.length > 3, 'more than three lists: ' + s.length);
    assert.deepEqual(s.map((g) => g.open), s.map((g, i) => i < 3));
    assert.ok(s.every((g) => (g.open ? g.rows > 0 : g.rows === 0)), JSON.stringify(s));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a title opens a closed list and closes an open one, by click and by Enter, and keeps the focus', async () => {
  const { ctx, page, errors } = await open(1440);
  await search(page, 'chocobo');
  await title(page, 3).click();
  await title(page, 0).click();
  let s = await state(page);
  assert.deepEqual(s.slice(0, 4).map((g) => g.open), [false, true, true, true]);
  assert.ok(s[3].rows > 0 && s[0].rows === 0);
  await title(page, 0).focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  s = await state(page);
  assert.equal(s[0].open, true);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-fold')), await title(page, 0).getAttribute('data-fold'));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.equal((await state(page))[0].open, false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a new search starts again with its first three open', async () => {
  const { ctx, page, errors } = await open(1440);
  await search(page, 'chocobo');
  await title(page, 0).click();
  await title(page, 3).click();
  await search(page, 'dragon');
  const s = await state(page);
  assert.deepEqual(s.map((g) => g.open), s.map((g, i) => i < 3));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the band shows the number of matches with Done and Missing only, and follows a tick', async () => {
  const { ctx, page, errors } = await open(1440);
  await search(page, 'chocobo');
  const blocks = () => page.evaluate(() => [...document.querySelectorAll('#band .ol-sb')].map((b) => [b.querySelector('i').textContent, Number(b.querySelector('b').textContent.replace(/[^0-9]/g, ''))]));
  const before = await blocks();
  assert.deepEqual(before.map((b) => b[0]), ['Done', 'Missing']);
  assert.ok(Number((await page.locator('#band .tr-huge b').textContent()).replace(/[^0-9]/g, '')) >= before[1][1]);
  await page.locator('#ledger .er:not(.x) .tk[data-c="c1"]').first().click();
  await page.waitForTimeout(400);
  assert.ok((await blocks())[0][1] >= before[0][1] + 1);
  await page.evaluate(() => window.__tracker.setView('sec', 'mounts'));
  await page.waitForSelector('#ledger .gh');
  assert.equal(await page.locator('#band .ol-sb').count(), 3, 'a list still has Not counted');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('when nothing is found, one dashed line says what to do', async () => {
  const { ctx, page, errors } = await open(360);
  await search(page, 'zzzqqq');
  const line = page.locator('#ledger .empty');
  assert.equal(await line.textContent(), 'No entry has that name. Try fewer letters or another spelling.');
  const m = await line.evaluate((e) => ({ h: e.getBoundingClientRect().height, style: getComputedStyle(e).borderTopStyle }));
  assert.ok(m.h >= 48 && m.style === 'dashed', JSON.stringify(m));
  assert.equal(await page.locator('#ledger .lgroup').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});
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

p = 'tracker/src/app/ui.js'
s = rd(p)
# the first three lists found are open; a title flips its list, on the search page too
s = once(s, """var folded = !(OPENG.has(id) || UI.find || sid.indexOf('find:') === 0 || (sec && sec.groups.length === 1));""", """var folded = sid.indexOf('find:') === 0 ? ((no > 3) !== OPENG.has(id)) : !(OPENG.has(id) || UI.find || (sec && sec.groups.length === 1));""")
s = once(s, """if (fold) { var id = fold.dataset.fold; if (fold.closest('.lgroup').classList.contains('folded')) OPENG.add(id); else OPENG.delete(id); if (UI.view === 'search') renderSearch(); else renderLedger(); return; }""", """if (fold) {
      var id = fold.dataset.fold;
      if (UI.view !== 'search') { if (fold.closest('.lgroup').classList.contains('folded')) OPENG.add(id); else OPENG.delete(id); renderLedger(); return; }
      if (OPENG.has(id)) OPENG.delete(id); else OPENG.add(id); // on the search page the set holds the lists that were flipped
      keepPlace(renderSearch);
      var again = $('#page [data-fold="' + CSS.escape(id) + '"]'); if (again) again.focus({ preventScroll: true });
      return;
    }""")
s = once(s, """block('ol-r-out', n - done, 'Missing') + block('ol-r-locked ol-hatch', off, 'Not counted') + '</div>';""", """block('ol-r-out', n - done, 'Missing') + (UI.view === 'search' ? '' : block('ol-r-locked ol-hatch', off, 'Not counted')) + '</div>';""")
s = once(s, """'<p class="empty">No entry has that name.</p>'""", """'<p class="empty">No entry has that name. Try fewer letters or another spelling.</p>'""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- an empty part of a list: one dashed line that says what to do ---- */
.ledger.tr-ledger .empty { box-sizing: border-box; display: flex; align-items: center; min-height: 48px; margin: 8px 0; padding: 8px 12px; border: 2px dashed var(--ink-2); }
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-levels.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-levels.test.js tests/tracker-search.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-search.test.js`.
2. `grep -c "lists that were flipped" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-search.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 5` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 5` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 196`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-18-search.result.md`, in this format:
```
# Result: B2-18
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-search.test.js`
2. `git commit -m "B2-18: the search page" -m "Brief: docs/tracker-move/vibe-jobs/B2-18-search.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-18-search.result.md && git commit -m "B2-18: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-18: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the five new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
