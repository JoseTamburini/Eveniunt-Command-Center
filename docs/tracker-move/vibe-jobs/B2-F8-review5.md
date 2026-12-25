# B2-F8: fixes from the fifth outside review (ticks and rows follow the level that is kept)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The fifth outside review of part 2a found: after a clash, ticks could stay for a level the player did not keep; choosing the typed level under Missing left its row hidden. While fixing these, a third case was found: the question could open while a level was still being typed in. This job fixes all three in the Tracker page. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Part of the Tracker move into the new look, part 2a. The findings and the owner's ruling are in `docs/tracker-move/review-2a-adjudication.md` (Round 5).

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `d2e5f2d09cd9d5975746cc9e1982562faadd9a00`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor d2e5f2d09cd9d5975746cc9e1982562faadd9a00 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-review5.test.js` and `docs/tracker-move/vibe-jobs/B2-F8-review5.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/tracker.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has eleven tests. On today's build eight give `not ok` and three (tests 2, 7 and 8) give `ok`. After the change all eleven pass. It takes about two minutes.
- The check C245 passes today and must still pass after the change (62 results).
- The fourteen Tracker browser test files give `# tests 122` and `# pass 122`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-review5.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-review5.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `ok 2`, `ok 7`, `ok 8`, eight `not ok` lines, `# pass 3`, `# fail 8`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these three lines, in this order: ` M package.json`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-review5.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-review5.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: eleven `ok` lines, `# pass 11`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `grep -E "^(PASS|FAIL) C245" tracker/c245.log | cut -c1-50` gives `PASS C245 The Tracker in look B, navigation (hoste`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 122`, `# pass 122`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the six lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-review5.test.js`
```js
'use strict';
// Fifth outside review of part 2a: the ticks that follow from a level match the level that was kept, however many values
// were entered before the clash was noticed; a row comes back under its filter when the answer makes it belong there; and
// the question never opens over a level that is still being typed in. Real keys and clicks in the built single file.
// Run: cd tracker && node tests/tracker-review5.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

const ready = (p) => p.waitForFunction(() => window.__tracker && window.__tracker.ST, null, { timeout: 30000 });
const show = async (p, sid) => { await p.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid); await p.waitForTimeout(300); };

async function open(width, height, withOther) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.fill('[data-name="0"]', 'Alba');
  await page.fill('[data-name="1"]', 'Brio');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(900);
  let other = null;
  if (withOther) {
    other = await ctx.newPage();
    other.setDefaultTimeout(8000);
    other.on('pageerror', (e) => errors.push(e.message));
    other.on('dialog', (d) => d.accept());
    await other.goto(URL);
    await ready(other);
    await other.waitForTimeout(1500);
    await page.bringToFront();
  }
  return { ctx, page, other, errors };
}

const field = (p, k, c) => p.locator('.lvl[data-k="' + k + '"][data-c="' + c + '"]');
const saved = (p, k, c) => p.evaluate((a) => window.__tracker.ST.vals[a[1]][a[0]], [k, c]);
const keys = async (p) => [await p.locator('.lvl[data-c="c2"]').nth(0).getAttribute('data-k'), await p.locator('.lvl[data-c="c2"]').nth(1).getAttribute('data-k')];
async function reloaded(p, k, c) {
  await p.waitForTimeout(1500);
  await p.reload();
  await ready(p);
  await p.waitForTimeout(800);
  return saved(p, k, c);
}
// the other window saves a level in another row, or in the row given
async function otherSaves(other, page, k, c, value) {
  await show(other, 'levels');
  await field(other, k, c).fill(value);
  await other.keyboard.press('Tab');
  await page.waitForFunction((a) => String(window.__tracker.ST.vals[a[1]][a[0]]) === a[2], [k, c, value], { timeout: 8000 });
  await page.waitForTimeout(1200);
}

const selectAndType = async (page, text) => { await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(text); };

// this window holds the cursor in a level that was saved as 55; the other window then saves 88 in the same field
async function clash(typed) {
  const x = await open(800, 900, true);
  await show(x.page, 'levels');
  const [k] = await keys(x.page);
  await field(x.page, k, 'c1').fill('55');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(900);
  await field(x.page, k, 'c1').click();
  for (const t of typed) await selectAndType(x.page, t);
  await otherSaves(x.other, x.page, k, 'c1', '88');
  await x.page.bringToFront();
  return Object.assign(x, { k });
}

const asked = (page) => page.waitForSelector('#dlg[open] #lvl-mine', { timeout: 6000 });
const question = (page) => page.locator('#dlg').textContent();
const dialogs = (page) => page.locator('#dlg[open]').count();
const ticks = (page) => page.evaluate(() => Object.keys(window.__tracker.ST.ticks.c1).sort());
const keep = '#dlg[open] [data-close].btn';

// the ticks a player gets by entering 55 and then the given level, with nobody else saving
async function cleanTicks(value) {
  const { ctx, page } = await open(800, 900);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c1').fill('55');
  await page.keyboard.press('Tab');
  await field(page, k, 'c1').fill(value);
  await page.keyboard.press('Tab');
  await reloaded(page, k, 'c1');
  const t = await ticks(page);
  await ctx.close();
  return t;
}
// both windows hold 55; this one types 90, the other saves 60, and a moment later this one presses Enter
async function race() {
  const x = await open(800, 900, true);
  await show(x.page, 'levels');
  await show(x.other, 'levels');
  const [k, k2] = await keys(x.page);
  await x.page.bringToFront();
  await field(x.page, k, 'c1').fill('55');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(1500);
  await field(x.page, k, 'c1').click();
  await selectAndType(x.page, '90');
  await field(x.other, k, 'c1').fill('60');
  await x.other.keyboard.press('Tab');
  await x.page.waitForTimeout(100);
  await x.page.bringToFront();
  await x.page.keyboard.press('Enter');
  return Object.assign(x, { k, k2 });
}

for (const [name, button, want] of [['keeping the saved value', keep, '60'], ['using the typed value', '#lvl-mine', '100']]) {
  test('two values entered before the clash is noticed: the ticks match the level kept, ' + name, async () => {
    const x = await race();
    await selectAndType(x.page, '100');
    await x.page.keyboard.press('Tab');
    await asked(x.page);
    await x.page.click(button);
    await x.page.waitForTimeout(400);
    assert.equal(await reloaded(x.page, x.k, 'c1'), Number(want));
    assert.deepEqual(await ticks(x.page), await cleanTicks(want));
    assert.deepEqual(x.errors, []);
    await x.ctx.close();
  });
}

test('the question waits while the same field is being typed in, and offers what was finally typed', async () => {
  const x = await race();
  await selectAndType(x.page, '1');
  await x.page.waitForTimeout(1500);
  assert.equal(await dialogs(x.page), 0, 'no question while typing');
  assert.equal(await saved(x.page, x.k, 'c1'), 60, 'the half-typed number is not saved');
  await x.page.keyboard.type('00');
  await x.page.keyboard.press('Tab');
  await asked(x.page);
  const text = await question(x.page);
  assert.ok(text.includes('60') && text.includes('100') && !text.includes('90'), text);
  await x.page.click(keep);
  await x.page.waitForTimeout(700);
  assert.equal(await dialogs(x.page), 0, 'asked once');
  assert.equal(await reloaded(x.page, x.k, 'c1'), 60);
  assert.deepEqual(x.errors, []);
  await x.ctx.close();
});

test('the question waits while another field is being typed in', async () => {
  const x = await race();
  await field(x.page, x.k2, 'c1').click();
  await x.page.keyboard.type('7');
  await x.page.waitForTimeout(1500);
  assert.equal(await dialogs(x.page), 0, 'no question while typing');
  await x.page.keyboard.type('5');
  await x.page.keyboard.press('Tab');
  await asked(x.page);
  const text = await question(x.page);
  assert.ok(text.includes('60') && text.includes('90'), text);
  assert.equal(await saved(x.page, x.k2, 'c1'), 75, 'the other field was saved whole');
  await x.page.click('#lvl-mine');
  await x.page.waitForTimeout(400);
  assert.equal(await reloaded(x.page, x.k, 'c1'), 90);
  assert.deepEqual(x.errors, []);
  await x.ctx.close();
});

test('a level entered again before the waiting question opens settles it', async () => {
  const x = await race();
  await field(x.page, x.k2, 'c1').click();
  await x.page.keyboard.type('7');
  await x.page.waitForTimeout(1500);
  await field(x.page, x.k, 'c1').click();
  await selectAndType(x.page, '100');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(1500);
  assert.equal(await dialogs(x.page), 0);
  assert.equal(await reloaded(x.page, x.k, 'c1'), 100);
  assert.deepEqual(x.errors, []);
  await x.ctx.close();
});

// under Missing: character one is done, character two is being typed in while the other window completes it
async function underMissing(early) {
  const x = await open(800, 900, true);
  await show(x.page, 'levels');
  await show(x.other, 'levels');
  const [k] = await keys(x.page);
  await x.page.bringToFront();
  await field(x.page, k, 'c1').fill('100');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(1500);
  await x.page.click('[data-filter="missing"]');
  await x.page.waitForTimeout(400);
  await field(x.page, k, 'c2').click();
  await selectAndType(x.page, '78');
  if (early) { // the other window is heard about before the field is left
    await otherSaves(x.other, x.page, k, 'c2', '100');
    await x.page.bringToFront();
  } else { // both save a moment apart
    await field(x.other, k, 'c2').fill('100');
    await x.other.keyboard.press('Tab');
    await x.page.waitForTimeout(100);
    await x.page.bringToFront();
  }
  await x.page.keyboard.press('Tab');
  await asked(x.page);
  return Object.assign(x, { k });
}
const cursor = (page) => page.evaluate(() => { const a = document.activeElement; return a !== document.body && a.getClientRects().length > 0; });

for (const [how, early] of [['heard about before leaving the field', true], ['saved a moment apart', false]]) {
  for (const [name, answer, shown] of [['the typed value', (p) => p.click('#lvl-mine'), 1], ['the saved value', (p) => p.click(keep), 0], ['Escape', (p) => p.keyboard.press('Escape'), 0]]) {
    test('under Missing, ' + how + ', answered with ' + name + ': the row is ' + (shown ? 'there' : 'gone'), async () => {
      const x = await underMissing(early);
      await answer(x.page);
      await x.page.waitForTimeout(700);
      assert.equal(await field(x.page, x.k, 'c2').count(), shown);
      assert.equal(await saved(x.page, x.k, 'c2'), shown ? 78 : 100);
      assert.equal(await cursor(x.page), true, 'the keyboard is on something visible');
      assert.deepEqual(x.errors, []);
      await x.ctx.close();
    });
  }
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

p = 'tracker/src/app/ui.js'
s = rd(p)

# ticks added by every value entered before the next save belong to the same field
s = once(s, """    MINE.set(c + '|' + k, { c: c, k: k, v: (ST.vals[c] || {})[k], added: added });
""", """    var id = c + '|' + k, before = MINE.get(id);
    WAITING.delete(id); // a value chosen now replaces a question that has not been shown yet
    MINE.set(id, { c: c, k: k, v: (ST.vals[c] || {})[k], added: before ? before.added.concat(added) : added });
""")

# a row is not taken away while its question is still to be answered
s = once(s, """if (PINNED !== k || UI.view !== 'sec' || (DRAFT && DRAFT.k === k)""", """if (PINNED !== k || UI.view !== 'sec' || awaiting(k) || (DRAFT && DRAFT.k === k)""")

a = s.index("""  var ASKING = null;
  function askLevel(d) {""")
b = s.index("""  function reviseQuestion() {""")
assert s.count("""  var ASKING = null;
  function askLevel(d) {""") == 1
s = s[:a] + """  var ASKING = null, WAITING = new Map(); // WAITING: the question not yet answered for each field
  function askLevel(d) {
    var id = d.c + '|' + d.k;
    // still typing in that very field: the edit goes on, and leaving the field compares it with what is saved
    if (DRAFT && DRAFT.c === d.c && DRAFT.k === d.k) { DRAFT.base = null; WAITING.delete(id); return; }
    WAITING.set(id, d);
    setTimeout(function () { whenDialogFree(function () { openQuestion(d); }); }, 0);
  }
  function openQuestion(d) {
    var id = d.c + '|' + d.k, shown = !!ASKING && ASKING.d === d && dlg.open;
    if (WAITING.get(id) !== d) { if (shown) { ASKING = null; closeDialog(); } return; }
    // never over a level that is being typed in: wait until that field is left
    if (!shown && DRAFT && document.activeElement.classList.contains('lvl')) { setTimeout(function () { whenDialogFree(function () { openQuestion(d); }); }, 200); return; }
    ASKING = null;
    var now = savedText(d.c, d.k);
    if (d.v === now || !ST.chars.some(function (c) { return c.id === d.c; })) { closeDialog(); answered(d); return; }
    var word = function (v) { return esc(v === '' ? 'empty' : v); };
    openDialog('<h3>Which level should be kept?</h3><p class="help">' + esc(charName(d.c)) + ', ' + esc(IDX.byKey.get(d.k).e.n) + ': another window or device saved <b>' + word(now) + '</b> while you were typing <b>' + word(d.v) + '</b>. Closing this keeps ' + word(now) + '.</p>' +
      '<div class="row" style="margin-top:16px"><button type="button" class="btn" data-close>Keep ' + word(now) + '</button><button type="button" class="btn ghost" id="lvl-mine">Use ' + word(d.v) + '</button></div>', function () {
      ASKING = { d: d, now: now };
      $('#lvl-mine').onclick = function () {
        if (savedText(d.c, d.k) !== now) { openQuestion(d); return; }
        ASKING = null; closeDialog(); saveLevel(d.c, d.k, d.v); showSaved(d.c, d.k); answered(d);
      };
    });
  }
  function awaiting(k) { var yes = false; WAITING.forEach(function (d) { if (d.k === k) yes = true; }); return yes; }
  function answered(d) {
    var id = d.c + '|' + d.k;
    if (WAITING.get(id) === d) WAITING.delete(id);
    setTimeout(function () { fitRow(d.k); }, 0);
  }
  // after a question the row leaves or comes back as the filter says, and the keyboard stays on something visible
  function fitRow(k) {
    if (UI.view !== 'sec' || awaiting(k)) return;
    var sel = '.er[data-k="' + CSS.escape(k) + '"]';
    if ($(sel, $('#page'))) unpin(k);
    else if (passes(k, norm(UI.find))) keepTyping(renderLedger);
    if (document.activeElement !== document.body) return;
    var to = $(sel + ' [data-open]', $('#page')) || $('[data-filter].on', $('#page'));
    if (to) to.focus({ preventScroll: true });
  }
""" + s[b:]

# Keep, Escape and a tap outside all close the window: that is the answer
s = once(s, """  dlg.addEventListener('close', function () { if (!dlg.open) ASKING = null; });
""", """  dlg.addEventListener('close', function () { if (dlg.open || !ASKING) return; var d = ASKING.d; ASKING = null; answered(d); });
""")
wr(p, s)

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-review4.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly six lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-review5.test.js`.
2. `grep -c "function fitRow" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-review5.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/tracker.css tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the six lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 3` and `# fail 8` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 11` and `# fail 0`.
- [ ] Step 8 showed `PASS C245` and `1/1 passed`.
- [ ] Step 9 showed `# tests 122`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-F8-review5.result.md`, in this format:
```
# Result: B2-F8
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
1. `git add package.json tracker/src/app/ui.js tracker/tests/tracker-review5.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-F8: the fixes from the fifth outside review" -m "Brief: docs/tracker-move/vibe-jobs/B2-F8-review5.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-F8-review5.result.md && git commit -m "B2-F8: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-F8: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; eight of the eleven new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
