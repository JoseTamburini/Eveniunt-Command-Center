# B2-19: the opened row (part 2b, plan job 21)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The opened row lists each character with its state in words and a "Does not apply" button: the same mark as press and hold, with Undo. A character who has finished the entry has no button. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 21 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `cb2b84315e2151befd9593359f4f8e9366f93921`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor cb2b84315e2151befd9593359f4f8e9366f93921 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-states.test.js` and `docs/tracker-move/vibe-jobs/B2-19-opened.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has five tests. On today's build all five give `not ok`. After the change all five pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The twenty-five Tracker browser test files give `# tests 201` and `# pass 201`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-states.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-states.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 5`, `# pass 0`, `# fail 5`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-states.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-states.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: five `ok` lines, `# pass 5`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-search.test.js tests/tracker-states.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 201`, `# pass 201`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-states.test.js`
```js
'use strict';
// The opened row (look B): one line per character with its state in words and a "Does not apply" button, the same mark
// as press and hold, with Undo. Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-states.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, chars, sid) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', String(chars));
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(6500);
  await page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
  await page.waitForSelector('#ledger .er');
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}
const firstKey = (page) => page.locator('#ledger .er:not(.x)').first().getAttribute('data-k');
const openRow = async (page, k) => { await page.locator('#ledger .er[data-k="' + k + '"] .c0').click(); await page.waitForSelector('.det[data-det="' + k + '"] .tr-states'); };
const words = (page, k) => page.evaluate((key) => [...document.querySelectorAll('.det[data-det="' + key + '"] .tr-states li')].map((li) => li.querySelector('.tr-st-word').textContent), k);
const naBtn = (page, k, c) => page.locator('.det[data-det="' + k + '"] [data-na][data-c="' + c + '"]');
const marks = (page, k) => page.evaluate((key) => ({ ticks: ['c1', 'c2'].map((c) => !!window.__tracker.ST.ticks[c][key]), excl: ['c1', 'c2'].map((c) => !!window.__tracker.ST.excl[c][key]) }), k);
const box = (page, k, c) => page.locator('#ledger .er[data-k="' + k + '"] .tk[data-c="' + c + '"]');

test('the opened row says the state of each character in words, and follows a tick in another column', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width, 2, 'mounts');
    const k = await firstKey(page);
    await openRow(page, k);
    assert.deepEqual(await words(page, k), ['Missing', 'Missing']);
    assert.ok(!(await page.locator('.det[data-det="' + k + '"]').textContent()).includes('Does not apply to:'));
    if (width === 360) { await page.click('#charbar button[data-solo="c2"]'); await page.waitForTimeout(500); }
    await box(page, k, 'c2').click();
    await page.waitForTimeout(300);
    assert.deepEqual(await words(page, k), ['Missing', 'Done']);
    assert.equal(await naBtn(page, k, 'c2').count(), 0, 'a finished character has no button: nothing can hide its tick');
    assert.equal(await naBtn(page, k, 'c1').count(), 1);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('the button makes the same mark as press and hold, can be undone, and keeps the keyboard on it', async () => {
  const { ctx, page, errors } = await open(1440, 2, 'mounts');
  const k = await firstKey(page);
  await openRow(page, k);
  await naBtn(page, k, 'c1').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.deepEqual(await marks(page, k), { ticks: [false, false], excl: [true, false] });
  assert.deepEqual(await words(page, k), ['Does not apply: marked by you', 'Missing']);
  assert.ok((await box(page, k, 'c1').getAttribute('class')).includes('na'));
  assert.equal(await naBtn(page, k, 'c1').textContent(), 'Applies again');
  assert.ok(await naBtn(page, k, 'c1').evaluate((b) => document.activeElement === b), 'focus kept');
  await page.click('#toast .toast-btn');
  await page.waitForTimeout(300);
  assert.deepEqual(await marks(page, k), { ticks: [false, false], excl: [false, false] });
  assert.deepEqual(await words(page, k), ['Missing', 'Missing']);
  await box(page, k, 'c1').click({ button: 'right' });
  await page.waitForTimeout(300);
  assert.deepEqual((await words(page, k))[0], 'Does not apply: marked by you');
  await naBtn(page, k, 'c1').click();
  await page.waitForTimeout(300);
  assert.deepEqual(await marks(page, k), { ticks: [false, false], excl: [false, false] });
  await page.click('#toast .toast-btn');
  await page.waitForTimeout(300);
  assert.deepEqual((await marks(page, k)).excl, [true, false], 'Undo puts the mark back');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a level row says the level, follows what is typed, and can be marked too', async () => {
  const { ctx, page, errors } = await open(1440, 2, 'levels');
  const k = await page.locator('#ledger .er').first().getAttribute('data-k');
  await openRow(page, k);
  assert.deepEqual(await words(page, k), ['Missing', 'Missing']);
  const field = (c) => page.locator('#ledger .er[data-k="' + k + '"] .lvl[data-c="' + c + '"]');
  await field('c1').fill('87');
  await field('c1').press('Tab');
  await page.waitForTimeout(400);
  assert.deepEqual(await words(page, k), ['Missing, level 87', 'Missing']);
  assert.ok(await field('c2').evaluate((f) => document.activeElement === f), 'the cursor moved on to the next field');
  await field('c2').fill('100');
  await field('c2').press('Enter');
  await page.waitForTimeout(400);
  assert.deepEqual(await words(page, k), ['Missing, level 87', 'Done, level 100']);
  await naBtn(page, k, 'c1').click();
  await page.waitForTimeout(400);
  assert.equal((await words(page, k))[0], 'Does not apply: marked by you');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an entry closed to a character by the game has its reason and no button', async () => {
  const { ctx, page, errors } = await open(1440, 2, 'mounts');
  const hit = await page.evaluate(() => {
    const t = window.__tracker;
    for (const s of t.IDX.sections) for (const g of s.groups) for (const k of g.keys) {
      const e = t.IDX.byKey.get(k).e;
      if (e.city) { const other = ['lim', 'gri', 'uld'].find((c) => c !== e.city); return { sid: s.id, k, other }; }
    }
    return null;
  });
  assert.ok(hit, 'the data has an entry tied to a starting city');
  await page.evaluate((h) => { const t = window.__tracker; t.ST.chars[0].city = h.other; t.setView('sec', h.sid); t.openAll(); }, hit);
  await page.waitForSelector('#ledger .er[data-k="' + hit.k + '"]');
  await openRow(page, hit.k);
  assert.ok((await words(page, hit.k))[0].startsWith('Does not apply: another starting city'), (await words(page, hit.k))[0]);
  assert.equal(await naBtn(page, hit.k, 'c1').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the buttons of the opened row are links of a comfortable size, with eight characters on a phone too', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width, 8, 'mounts');
    const k = await firstKey(page);
    await openRow(page, k);
    assert.equal(await page.locator('.det[data-det="' + k + '"] .tr-states li').count(), 8);
    const bad = await page.evaluate(([key, min]) => [...document.querySelectorAll('.det[data-det="' + key + '"] button')].filter((b) => !b.classList.contains('ol-btn-q') || b.getBoundingClientRect().height < min).map((b) => b.textContent), [k, width === 360 ? 40 : 36]);
    assert.deepEqual(bad, []);
    if (width === 360) {
      const lines = await page.evaluate((key) => [...document.querySelectorAll('.det[data-det="' + key + '"] .tr-states li')].map((li) => { const r = li.getBoundingClientRect(), b = li.querySelector('button').getBoundingClientRect(), w = li.querySelector('.tr-st-word').getBoundingClientRect(); return { h: Math.round(r.height), beside: b.left >= w.left && b.top < w.bottom }; }), k);
      assert.ok(lines.every((l) => l.h <= 52 && l.beside), 'a button beside each state: ' + JSON.stringify(lines[0]));
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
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
i = s.index('    var na = ST.chars.map(function (c) { var w = ET.notApplicable(ST, c, k, e);')
j = s.index(chr(10), s.index("""    if (na.length) bits.push(""", i)) + 1
s = s[:i] + """    bits.push(statesHtml(k, e));
""" + s[j:]
s = once(s, """  function detailHtml(k) {""", """  // each character's state in words, and the same "does not apply" mark as press and hold. A character who has finished
  // the entry has no button: nothing here can hide or remove a tick.
  function statesHtml(k, e) {
    var rows = ST.chars.map(function (c) {
      var why = ET.notApplicable(ST, c, k, e), done = !!ST.ticks[c.id][k], word = done ? 'Done' : 'Missing', btn = '';
      if (e.val) { var v = ET.getValue(ST, c.id, k); if (v != null && v !== '') word += ', ' + (e.unit || 'level') + ' ' + v; }
      if (why) word = 'Does not apply: ' + WHY[why];
      var na = why === 'manual';
      if (na || (!why && !done)) btn = '<button type="button" class="ol-btn-q" data-na="' + k + '" data-c="' + c.id + '" aria-label="' + esc((na ? 'Applies again to ' : 'Does not apply to ') + c.name + ': ' + e.n) + '">' + (na ? 'Applies again' : 'Does not apply') + '</button>';
      return '<li><span class="tr-st-name">' + esc(c.name) + '</span><span class="tr-st-word">' + esc(word) + '</span>' + btn + '</li>';
    });
    return '<ul class="tr-states" aria-label="Each character">' + rows.join('') + '</ul>';
  }
  function detailHtml(k) {""")
s = once(s, """<button type="button" class="btn sm" data-x="' + k + '">""", """<button type="button" class="ol-btn-q" data-x="' + k + '">""")
s = once(s, """<button type="button" class="btn sm ghost" data-xauto="' + k + '">""", """<button type="button" class="ol-btn-q" data-xauto="' + k + '">""")
s = once(s, """        row.classList.remove('ol-r-slab', 'ol-r-out', 'ol-r-locked', 'ol-hatch');
        rowRole(k).split(' ').forEach(function (c) { row.classList.add(c); });
""", """        row.classList.remove('ol-r-slab', 'ol-r-out', 'ol-r-locked', 'ol-hatch');
        rowRole(k).split(' ').forEach(function (c) { row.classList.add(c); });
        var st = row.nextElementSibling && row.nextElementSibling.querySelector('.tr-states');
        if (st) st.outerHTML = statesHtml(k, IDX.byKey.get(k).e);
""")
s = once(s, """    var xa = e.target.closest('[data-xauto]');""", """    var nb = e.target.closest('[data-na]');
    if (nb) {
      var nk = nb.dataset.na, nc = nb.dataset.c, on = !ET.isExcluded(ST, nc, nk);
      var redo = function (value) {
        ET.setExcluded(ST, nc, nk, value); refreshAfter([nk]);
        var again = $('.det[data-det="' + CSS.escape(nk) + '"] [data-na][data-c="' + nc + '"]', $('#page')); if (again) again.focus({ preventScroll: true });
      };
      redo(on);
      toastAction(on ? 'Marked as not applying to ' + charName(nc) : 'Applies to ' + charName(nc) + ' again', 'Undo', function () { redo(!on); toast('Undone'); });
      return;
    }
    var xa = e.target.closest('[data-xauto]');""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- the opened row (look B): each character's state in words, and quiet buttons ---- */
.tr-states { list-style: none; margin: 0; padding: 0; display: grid; }
.tr-states li { display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px; min-height: 40px; border-top: 1px dashed var(--rule); }
.tr-st-name { flex: 0 0 12ch; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 700; color: var(--ink); }
.tr-st-word { flex: 0 1 28ch; min-width: 0; color: var(--ink); }
.det .ol-btn-q { min-height: 40px; cursor: pointer; }
@media (max-width: 700px) {
  .tr-states li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 12px; padding: 2px 0; }
  .tr-st-name, .tr-st-word { grid-column: 1; }
  .tr-states .ol-btn-q { grid-column: 2; grid-row: 1 / span 2; justify-self: end; }
}
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-search.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-search.test.js tests/tracker-states.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-states.test.js`.
2. `grep -c "function statesHtml" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-states.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 5` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 5` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 201`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-19-opened.result.md`, in this format:
```
# Result: B2-19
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-states.test.js`
2. `git commit -m "B2-19: the opened row" -m "Brief: docs/tracker-move/vibe-jobs/B2-19-opened.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-19-opened.result.md && git commit -m "B2-19: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-19: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the five new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
