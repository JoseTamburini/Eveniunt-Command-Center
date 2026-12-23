# B2-F7: fixes from the fourth outside review (the question about two levels is always right)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The fourth outside review of part 2a found: the question could show an old number; two windows saving a level at almost the same moment were not asked; "055" raised a question although it is 55; and a finished row could stay under Missing. This job fixes all four in the Tracker page. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Part of the Tracker move into the new look, part 2a. The findings and the owner's ruling are in `docs/tracker-move/review-2a-adjudication.md` (Round 4).

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `ac873ce1b67d71332a15cc369f584bd88e5ff0ba`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor ac873ce1b67d71332a15cc369f584bd88e5ff0ba HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-review4.test.js` and `docs/tracker-move/vibe-jobs/B2-F7-review4.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/tracker.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has eight tests. On today's build seven give `not ok` and one (two different fields) gives `ok`. After the change all eight pass. It takes about one minute.
- The check C245 passes today and must still pass after the change (62 results).
- The thirteen Tracker browser test files give `# tests 111` and `# pass 111`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-review4.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-review4.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `ok 6`, seven `not ok` lines, `# pass 1`, `# fail 7`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these three lines, in this order: ` M package.json`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-review4.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-review4.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: eight `ok` lines, `# pass 8`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `grep -E "^(PASS|FAIL) C245" tracker/c245.log | cut -c1-50` gives `PASS C245 The Tracker in look B, navigation (hoste`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 111`, `# pass 111`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the six lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-review4.test.js`
```js
'use strict';
// Fourth outside review of part 2a: the question about two levels never shows or applies an old number; two windows that
// save a level at almost the same moment are asked too; "055" counts as 55; and a row kept on screen only because it was
// being typed in leaves once the typing is finished. Real keys and clicks in the built single file.
// Run: cd tracker && node tests/tracker-review4.test.js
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

// both windows changed the level and this one is now asking about 78 against 88
async function asking() {
  const x = await clash(['78']);
  await x.page.keyboard.press('Tab');
  await asked(x.page);
  return x;
}
async function third(x, value) {
  await otherSaves(x.other, x.page, x.k, 'c1', value);
  await x.page.bringToFront();
  await x.page.waitForTimeout(300);
}

for (const [name, button, want] of [['keeping', '#dlg[open] [data-close].btn', 99], ['using the typed value', '#lvl-mine', 78]]) {
  test('a third value saved while the question is open is shown before anything is chosen: ' + name, async () => {
    const x = await asking();
    await third(x, '99');
    await asked(x.page);
    const text = await question(x.page);
    assert.ok(text.includes('99') && !text.includes('88'), 'the question shows the newest value: ' + text);
    assert.equal(await saved(x.page, x.k, 'c1'), 99);
    await x.page.click(button);
    await x.page.waitForTimeout(400);
    assert.equal(await x.page.locator('#dlg[open]').count(), 0);
    assert.equal(await reloaded(x.page, x.k, 'c1'), want);
    assert.deepEqual(x.errors, []);
    await x.ctx.close();
  });
}

test('the question goes away when the other window saves the very value that was typed', async () => {
  const x = await asking();
  await third(x, '78');
  assert.equal(await x.page.locator('#dlg[open]').count(), 0);
  assert.equal(await reloaded(x.page, x.k, 'c1'), 78);
  assert.deepEqual(x.errors, []);
  await x.ctx.close();
});

// the other window saves first and this one a moment later, before it has heard about it
for (const [name, button, want] of [['keeping the saved value', '#dlg[open] [data-close].btn', 88], ['using the typed value', '#lvl-mine', 78]]) {
  test('two saves a moment apart ask too, and ' + name + ' gives ' + want, async () => {
    const { ctx, page, other, errors } = await open(800, 900, true);
    await show(page, 'levels');
    await show(other, 'levels');
    const [k] = await keys(page);
    await page.bringToFront();
    await field(page, k, 'c1').fill('55');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(1500);
    await field(page, k, 'c1').click();
    await selectAndType(page, '78');
    await field(other, k, 'c1').fill('88');
    await other.keyboard.press('Tab');
    await page.waitForTimeout(100);
    await page.bringToFront();
    await page.keyboard.press('Tab');
    await asked(page);
    const text = await question(page);
    assert.ok(text.includes('88') && text.includes('78'), text);
    assert.equal(await saved(page, k, 'c1'), 88, 'nothing is overwritten before the answer');
    await page.click(button);
    await page.waitForTimeout(400);
    assert.equal(await reloaded(page, k, 'c1'), want);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('two saves a moment apart in different fields ask nothing and keep both', async () => {
  const { ctx, page, other, errors } = await open(800, 900, true);
  await show(page, 'levels');
  await show(other, 'levels');
  const [k] = await keys(page);
  await page.bringToFront();
  await field(page, k, 'c1').click();
  await page.keyboard.type('78');
  await field(other, k, 'c2').fill('88');
  await other.keyboard.press('Tab');
  await page.waitForTimeout(100);
  await page.bringToFront();
  await page.keyboard.press('Tab');
  await page.waitForTimeout(2500);
  assert.equal(await page.locator('#dlg[open]').count(), 0);
  assert.equal(await reloaded(page, k, 'c1'), 78);
  assert.equal(await saved(page, k, 'c2'), 88);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('055 is 55: putting a level back that way asks nothing and keeps the newer one', async () => {
  const { ctx, page, errors, k } = await clash(['78', '055']);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#dlg[open]').count(), 0);
  assert.equal(await field(page, k, 'c1').inputValue(), '88');
  assert.equal(await reloaded(page, k, 'c1'), 88);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a row kept only because it was typed in leaves once the typing is finished', async () => {
  const { ctx, page, other, errors } = await open(800, 900, true);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c2').fill('100');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(900);
  await page.click('[data-filter="missing"]');
  await page.waitForTimeout(400);
  await field(page, k, 'c2').click();
  await selectAndType(page, '7');
  await selectAndType(page, '100');
  await otherSaves(other, page, k, 'c1', '100');
  await page.bringToFront();
  await page.keyboard.press('Tab');
  await page.waitForTimeout(600);
  assert.equal(await field(page, k, 'c1').count(), 0, 'both are done, so it is not under Missing');
  assert.notEqual(await page.evaluate(() => document.activeElement.tagName), 'BODY', 'the cursor moved on');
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

s = once(s, """  function saveLevel(c, k, value) {
    ET.setValue(ST, c, k, value, IDX.byKey.get(k).e);
    var added = followLinks(c, ST.ticks[c][k] ? [k] : [], { levels: [k] });
    refreshAfter([k].concat(added)); announceLinks(c, added);
  }
""", """  function saveLevel(c, k, value) {
    ET.setValue(ST, c, k, value, IDX.byKey.get(k).e);
    var added = followLinks(c, ST.ticks[c][k] ? [k] : [], { levels: [k] });
    MINE.set(c + '|' + k, { c: c, k: k, v: (ST.vals[c] || {})[k], added: added });
    refreshAfter([k].concat(added)); announceLinks(c, added);
  }
  // Another window can save a level this window has not heard about yet. The combined save would then keep this
  // window's value without a word, so each save is looked at first: where the stored value is neither what was typed
  // here nor what was there before, the stored one is kept and the player is asked.
  var MINE = new Map(); // levels typed here that no save has compared with the stored copy yet
  var RACED = [];
  var mergeSaves = ET.saveMerge;
  var levelIn = function (copy, m) { return ((copy && copy.vals && copy.vals[m.c]) || {})[m.k]; };
  ET.saveMerge = function (snap, storedRev, stored, knownRev, base) {
    var res = mergeSaves(snap, storedRev, stored, knownRev, base);
    RACED = [];
    MINE.forEach(function (m, id) {
      var theirs = levelIn(stored, m);
      if (res.merged && levelIn(snap, m) === m.v && theirs !== m.v && theirs !== levelIn(base, m)) {
        var st = res.state;
        if (!st.vals[m.c]) st.vals[m.c] = {};
        if (theirs == null) delete st.vals[m.c][m.k]; else st.vals[m.c][m.k] = theirs;
        [m.k].concat(m.added).forEach(function (k) {
          if (((stored.ticks || {})[m.c] || {})[k]) st.ticks[m.c][k] = stored.ticks[m.c][k]; else delete st.ticks[m.c][k];
        });
        RACED.push({ c: m.c, k: m.k, v: m.v == null ? '' : String(m.v) });
      }
      MINE.delete(id);
    });
    return res;
  };
""")

# remember that a row is on screen only because it is being typed in, and look again when the cursor leaves it
s = once(s, """return passes(k, q) || (DRAFT && DRAFT.k === k); });""", """return passes(k, q) || (!!DRAFT && DRAFT.k === k && !!(PINNED = k)); });""")
s = once(s, """  // Leaving the field or pressing Enter finishes the edit""", """  document.addEventListener('focusout', function (e) { if (!REDRAWING && PINNED && e.target.classList && e.target.classList.contains('lvl')) setTimeout(function () { unpin(PINNED); }, 0); });
  // Leaving the field or pressing Enter finishes the edit""")

# a level is compared as it would be saved: 055 is 55
s = once(s, """    var now = savedText(d.c, d.k);
    if (d.v === now) return;
    if (d.v === d.base) { showSaved(d.c, d.k); return; } // typed and put back: the newer value stays
    if (now === d.base) { saveLevel(d.c, d.k, d.v); return; }
    showSaved(d.c, d.k); askLevel(d, now);
  }
  function askLevel(d, now) {
    var word = function (v) { return esc(v === '' ? 'empty' : v); };
    setTimeout(function () {
      whenDialogFree(function () {
        openDialog('<h3>Which level should be kept?</h3><p class="help">' + esc(charName(d.c)) + ', ' + esc(IDX.byKey.get(d.k).e.n) + ': another window or device saved <b>' + word(now) + '</b> while you were typing <b>' + word(d.v) + '</b>. Closing this keeps ' + word(now) + '.</p>' +
          '<div class="row" style="margin-top:16px"><button type="button" class="btn" data-close>Keep ' + word(now) + '</button><button type="button" class="btn ghost" id="lvl-mine">Use ' + word(d.v) + '</button></div>', function () {
          $('#lvl-mine').onclick = function () { closeDialog(); saveLevel(d.c, d.k, d.v); showSaved(d.c, d.k); };
        });
      });
    }, 0);
  }
""", """    var now = savedText(d.c, d.k), typed = levelText(d.v);
    if (typed === now || typed === d.base) showSaved(d.c, d.k); // nothing new, or put back: the newer value stays
    else if (now === d.base) saveLevel(d.c, d.k, d.v);
    else { showSaved(d.c, d.k); askLevel({ c: d.c, k: d.k, v: typed }); }
  }
  function levelText(v) { var n = v === '' ? NaN : Math.max(0, Math.min(9999, Math.round(Number(v)))); return Number.isNaN(n) ? '' : String(n); }
  // a row that was on screen only because it was being typed in leaves once the typing is finished
  var PINNED = null;
  function unpin(k) {
    var here = document.activeElement.closest && document.activeElement.closest('.er');
    if (PINNED !== k || UI.view !== 'sec' || (DRAFT && DRAFT.k === k) || (here && here.dataset.k === k)) return;
    PINNED = null;
    if (passes(k, norm(UI.find))) return;
    if (document.activeElement === document.body || document.activeElement.classList.contains('lvl')) { keepTyping(renderLedger); return; }
    $$('.er[data-k="' + CSS.escape(k) + '"]', $('#page')).forEach(function (row) { row.remove(); });
  }
  // The question always shows what is saved now: it is rewritten when that changes while it is open, and it closes
  // when the saved value has become the typed one.
  var ASKING = null;
  function askLevel(d) {
    setTimeout(function () { whenDialogFree(function () { openQuestion(d); }); }, 0);
  }
  function openQuestion(d) {
    ASKING = null;
    var now = savedText(d.c, d.k);
    if (d.v === now || !ST.chars.some(function (c) { return c.id === d.c; })) { closeDialog(); return; }
    var word = function (v) { return esc(v === '' ? 'empty' : v); };
    openDialog('<h3>Which level should be kept?</h3><p class="help">' + esc(charName(d.c)) + ', ' + esc(IDX.byKey.get(d.k).e.n) + ': another window or device saved <b>' + word(now) + '</b> while you were typing <b>' + word(d.v) + '</b>. Closing this keeps ' + word(now) + '.</p>' +
      '<div class="row" style="margin-top:16px"><button type="button" class="btn" data-close>Keep ' + word(now) + '</button><button type="button" class="btn ghost" id="lvl-mine">Use ' + word(d.v) + '</button></div>', function () {
      ASKING = { d: d, now: now };
      $('#lvl-mine').onclick = function () {
        if (savedText(d.c, d.k) !== now) { openQuestion(d); return; }
        ASKING = null; closeDialog(); saveLevel(d.c, d.k, d.v); showSaved(d.c, d.k);
      };
    });
  }
  function reviseQuestion() { if (ASKING && dlg.open && savedText(ASKING.d.c, ASKING.d.k) !== ASKING.now) openQuestion(ASKING.d); }
""")

# incoming changes: rewrite an open question
s = once(s, """  ET.onOtherTabSave = function () { checkOtherTab(); };""", """  ET.onOtherTabSave = function () { checkOtherTab(); };""")
s = once(s, """  function keepTyping(redraw) {
""", """  function keepTyping(redraw) {
    setTimeout(reviseQuestion, 0);
""")

# a clash found while saving: the stored value was kept, ask about the typed one
s = once(s, """ET.migrateAliases(IDX, ST); keepTyping(render); toast('Combined with changes made in another window');
""", """ET.migrateAliases(IDX, ST); keepTyping(render); toast('Combined with changes made in another window');
    var raced = RACED; RACED = [];
    raced.forEach(askLevel);
""")
# an answered or dismissed question is no longer rewritten (registered where the window itself is set up)
s = once(s, """  dlg.addEventListener('cancel', function (e) {""", """  dlg.addEventListener('close', function () { if (!dlg.open) ASKING = null; });
  dlg.addEventListener('cancel', function (e) {""")
wr(p, s)

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-review3.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly six lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-review4.test.js`.
2. `grep -c "function openQuestion" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-review4.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/tracker.css tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the six lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 1` and `# fail 7` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 8` and `# fail 0`.
- [ ] Step 8 showed `PASS C245` and `1/1 passed`.
- [ ] Step 9 showed `# tests 111`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-F7-review4.result.md`, in this format:
```
# Result: B2-F7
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
1. `git add package.json tracker/src/app/ui.js tracker/tests/tracker-review4.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-F7: the fixes from the fourth outside review" -m "Brief: docs/tracker-move/vibe-jobs/B2-F7-review4.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-F7-review4.result.md && git commit -m "B2-F7: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-F7: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; seven of the eight new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
