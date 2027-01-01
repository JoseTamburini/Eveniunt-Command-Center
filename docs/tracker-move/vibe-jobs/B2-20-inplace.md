# B2-20: what is on screen stays right (part 2b, plan job 22)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
After a change, the list and the Overview say the new state at once: level rows and their opened row, the chapter and expansion counts, and the Overview after an Undo. The keyboard stays on the box or button that was pressed. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 22 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `da82082051f9f1421df6f682b1ce96f3f3c05dab`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor da82082051f9f1421df6f682b1ce96f3f3c05dab HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-inplace.test.js` and `docs/tracker-move/vibe-jobs/B2-20-inplace.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has five tests. On today's build all five give `not ok`. After the change all five pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The twenty-six Tracker browser test files give `# tests 206` and `# pass 206`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-inplace.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-inplace.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 5`, `# pass 0`, `# fail 5`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these three lines, in this order: ` M package.json`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-inplace.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-inplace.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: five `ok` lines, `# pass 5`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-search.test.js tests/tracker-states.test.js tests/tracker-inplace.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 206`, `# pass 206`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the six lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-inplace.test.js`
```js
'use strict';
// What is on screen stays right after a change, without redrawing the list (look B): level rows and their opened row,
// the keyboard focus, chapter and expansion counts, and the Overview after an Undo. Real clicks and keys.
// Run: cd tracker && node tests/tracker-inplace.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(sid) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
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
  await page.waitForTimeout(6500);
  if (sid) await show(page, sid);
  return { ctx, page, errors };
}
async function show(page, sid) {
  await page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
  await page.waitForSelector('#ledger .er');
  await page.waitForTimeout(400);
}
const firstKey = (page) => page.locator('#ledger .er:not(.x)').first().getAttribute('data-k');
const openRow = async (page, k) => { await page.locator('#ledger .er[data-k="' + k + '"] .c0').click(); await page.waitForSelector('.det[data-det="' + k + '"]'); };
const rowState = (page, k) => page.evaluate((key) => {
  const r = document.querySelector('#ledger .er[data-k="' + key + '"]'), d = r.nextElementSibling;
  return { x: r.classList.contains('x'), why: !!r.querySelector('.tr-why'), status: /Not counted: you marked it/.test(d.textContent), button: d.querySelector('[data-x]').textContent, back: !!d.querySelector('[data-xauto]') };
}, k);
const focused = (page) => page.evaluate(() => { const a = document.activeElement; return [a.tagName, a.getAttribute('data-k') || a.getAttribute('data-x') || a.getAttribute('data-xauto'), a.getAttribute('data-c'), a.hasAttribute('data-x')]; });

test('a level row and its opened row say the new status at once, and back again', async () => {
  const { ctx, page, errors } = await open('levels');
  const k = await firstKey(page);
  await openRow(page, k);
  const before = await rowState(page, k);
  await page.locator('.det[data-det="' + k + '"] [data-x]').click();
  await page.waitForTimeout(300);
  assert.deepEqual(await rowState(page, k), { x: true, why: true, status: true, button: 'Count it anyway', back: true });
  assert.equal(await page.locator('#ledger .er[data-k="' + k + '"] .lvl').count(), 2, 'the fields are still there');
  await page.locator('.det[data-det="' + k + '"] [data-xauto]').click();
  await page.waitForTimeout(300);
  assert.deepEqual(await rowState(page, k), before);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the keyboard stays on the box or button that was pressed', async () => {
  const { ctx, page, errors } = await open('mounts');
  const k = await firstKey(page);
  const box = page.locator('#ledger .er[data-k="' + k + '"] .tk[data-c="c2"]');
  await box.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  assert.equal(await box.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await focused(page), ['BUTTON', k, 'c2', false]);
  await openRow(page, k);
  await page.locator('.det[data-det="' + k + '"] [data-x]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.deepEqual(await focused(page), ['BUTTON', k, null, true]);
  await page.locator('.det[data-det="' + k + '"] [data-xauto]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.deepEqual(await focused(page), ['BUTTON', k, null, true], 'the button that went away hands over to the status button');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a chapter count and its description follow a tick', async () => {
  const { ctx, page, errors } = await open('mounts');
  const cell = page.locator('#ledger .gh [data-gc="c1"]').first();
  const total = (await cell.textContent()).split('/')[1];
  await page.locator('#ledger .lgroup').first().locator('.er:not(.x) .tk[data-c="c1"]').first().click();
  await page.waitForTimeout(300);
  assert.equal(await cell.textContent(), '1/' + total);
  assert.ok((await cell.getAttribute('title')).includes(': 1 of ' + total + '.'), await cell.getAttribute('title'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an expansion heading follows a tick', async () => {
  const { ctx, page, errors } = await open();
  const sid = await page.evaluate(() => window.__tracker.IDX.sections.find((s) => s.groups.filter((g) => g.xp && g.xp === s.groups[0].xp).length > 1).id);
  await show(page, sid);
  const cell = page.locator('#ledger .gx .c').first();
  const before = await cell.textContent();
  assert.ok(before.startsWith('0/'), before);
  await page.locator('#ledger .gx + .lgroup .er:not(.x) .tk[data-c="c1"]').first().click();
  await page.waitForTimeout(300);
  const after = await cell.textContent();
  assert.ok(Number(after.split('/')[0]) >= 1 && after.split('/')[1] === before.split('/')[1], before + ' -> ' + after);
  assert.ok((await cell.getAttribute('title')).includes(': ' + after.split('/')[0] + ' of '), await cell.getAttribute('title'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Undo pressed on the Overview updates the Overview', async () => {
  const { ctx, page, errors } = await open('mounts');
  const head = page.locator('#ledger .gh [data-gc="c2"]').first();
  const count = () => page.evaluate(() => Object.keys(window.__tracker.ST.ticks.c2).length);
  await head.click();
  await page.waitForTimeout(300);
  const ticks = await count();
  await head.click();
  await page.waitForTimeout(300);
  assert.match(await page.textContent('#toast'), /ticks cleared/);
  await page.evaluate(() => window.__tracker.setView('home'));
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(400);
  const figures = () => page.evaluate(() => [...document.querySelectorAll('.ov-table .ov-ledger .c')].map((c) => c.textContent).join(' '));
  const cleared = await figures();
  await page.click('#toast .toast-btn');
  await page.waitForTimeout(500);
  assert.ok((await count()) >= 20 && ticks >= 20, 'the ticks are back');
  assert.notEqual(await figures(), cleared);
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
a = s.index('  function refreshAfter(keys) {')
b = s.index("    var lh = $('#lh');", a)
s = s[:a] + """  // which box or button in the list has the keyboard, so that it can be given back after its row is drawn again
  function focusMark() {
    var a = document.activeElement;
    if (!a || !$('#page').contains(a)) return null;
    var sel = ['data-k', 'data-c', 'data-x', 'data-xauto', 'data-na', 'data-open'].filter(function (n) { return a.hasAttribute(n); }).map(function (n) { return '[' + n + '="' + CSS.escape(a.getAttribute(n)) + '"]'; }).join('');
    var gone = a.getAttribute('data-xauto');
    return sel ? { el: a, sel: sel, other: gone ? '[data-x="' + CSS.escape(gone) + '"]' : null } : null;
  }
  // the count cells of a chapter or an expansion heading: figure, full mark and the words behind them
  function paintCells(cells, keys, words) {
    var cnt = groupCounts(keys);
    cells.forEach(function (cell, i) {
      var f = !!cnt[i][1] && cnt[i][0] === cnt[i][1];
      cell.textContent = cnt[i][1] ? (f ? '✓' : colWidth() < 44 ? String(cnt[i][0]) : cnt[i][0] + '/' + cnt[i][1]) : '–';
      cell.classList.toggle('full', f);
      cell.title = words(ST.chars[i].name, cnt[i][0], cnt[i][1]);
    });
  }
  function refreshAfter(keys) {
    staleTallies(keys);
    var had = focusMark();
    keys.forEach(function (k) {
      var row = $('.er[data-k="' + CSS.escape(k) + '"]', $('#page'));
      if (!row || !row.isConnected) return;
      var det = row.nextElementSibling && row.nextElementSibling.classList.contains('det') ? row.nextElementSibling : null;
      if (row.querySelector('.lvl')) { // level rows update in place (the field may still have focus)
        var drawn = document.createElement('div'); drawn.innerHTML = rowHtml(k);
        row.className = drawn.firstChild.className;
        row.querySelector('.c0').innerHTML = drawn.firstChild.querySelector('.c0').innerHTML;
        $$('.lvl', row).forEach(function (inp) { inp.classList.toggle('on', !!ST.ticks[inp.dataset.c][k]); });
        if (det && drawn.children[1]) det.replaceWith(drawn.children[1]);
        return;
      }
      if (det) det.remove();
      row.outerHTML = rowHtml(k);
    });
    if (had && !had.el.isConnected) {
      var back = $(had.sel, $('#page')) || (had.other && $(had.other, $('#page')));
      if (back) back.focus({ preventScroll: true });
    }
    $$('.lgroup', $('#page')).forEach(function (gEl) {
      var full = GROUP_KEYS.get(gEl.dataset.g);
      if (full) paintCells($$('.gh .c', gEl), full, function (name, d, n) { return name + ': ' + d + ' of ' + n + '. Click to tick or clear the whole group.'; });
    });
    if (UI.view === 'sec') $$('.gx', $('#page')).forEach(function (head) {
      var id = head.querySelector('[data-xfold]').dataset.xfold, all = [], xp = id.slice(id.indexOf('|') + 1);
      SEC.get(UI.sec).groups.forEach(function (g) { if ((g.xp || 'Other') === xp) all = all.concat(g.keys); });
      paintCells($$('.c', head).filter(function (c) { return !c.classList.contains('c0'); }), all, function (name, d, n) { return name + ', ' + xp + ': ' + d + ' of ' + n; });
    });
    if (UI.view === 'home') renderHome(); // an Undo can be pressed after the player has gone back to the Overview
""" + s[b:]
wr(p, s)

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-states.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-states.test.js tests/tracker-inplace.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly six lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-inplace.test.js`.
2. `grep -c "function paintCells" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-inplace.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the six lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 5` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 5` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 206`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-20-inplace.result.md`, in this format:
```
# Result: B2-20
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/ui.js tracker/tests/tracker-inplace.test.js`
2. `git commit -m "B2-20: live updating" -m "Brief: docs/tracker-move/vibe-jobs/B2-20-inplace.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-20-inplace.result.md && git commit -m "B2-20: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-20: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the five new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
