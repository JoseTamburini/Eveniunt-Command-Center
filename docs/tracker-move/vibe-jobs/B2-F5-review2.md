# B2-F5: fixes from the second outside review (a typed level is never lost, and four smaller faults)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The second outside review of part 2a found that a level typed just before the screen redraws is lost after a reload. This job fixes that and four smaller faults from the same review: focus in the phone's Index sheet moving to another control, a redraw storing a one-character choice, the status line lying over the open sheet, and check C245 not noticing a missing line. Tests first.

## 2. Why
Part of the Tracker move into the new look, part 2a. The findings and rulings are in `docs/tracker-move/review-2a-adjudication.md` (Round 2).

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `a15fcd6b538501a60702935e14b13a0baebd9dfa`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor a15fcd6b538501a60702935e14b13a0baebd9dfa HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `tracker/command-center/check.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-review2.test.js` and `docs/tracker-move/vibe-jobs/B2-F5-review2.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has eight tests. On today's build all eight give `not ok`. After the change all eight pass. It takes about one minute.
- The check C245 passes today and must still pass after the change; it then has 62 results (59 today).
- The eleven Tracker browser test files give `# tests 96` and `# pass 96`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-review2.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-review2.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 8`, `# pass 0`, `# fail 8`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these five lines, in this order: ` M package.json`, ` M tracker/command-center/check.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-review2.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-review2.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: eight `ok` lines, `# pass 8`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `grep -E "^(PASS|FAIL) C245" tracker/c245.log | cut -c1-50` gives `PASS C245 The Tracker in look B, navigation (hoste`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 96`, `# pass 96`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the eight lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-review2.test.js`
```js
'use strict';
// Second outside review of part 2a: (1) a level typed before the screen redraws is saved when the field is left or on Enter,
// and only what was typed is ever saved that way; (2) focus in the phone's Index sheet stays on the same control after
// another window saves; (3) a redraw never stores a new one-character choice; (4) what is visible over the sheet is what a
// click reaches. Real keys and clicks in the built single file. Run: cd tracker && node tests/tracker-review2.test.js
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

const redraws = [
  ['the screen narrows past 700 px', { width: 700, height: 900 }],
  ['only the height of the screen changes', { width: 701, height: 800 }]
];
for (const [name, size] of redraws) {
  test('a typed level is saved by Tab and survives a reload after ' + name, async () => {
    const { ctx, page, errors } = await open(701, 900, false);
    await show(page, 'levels');
    const [k] = await keys(page);
    await field(page, k, 'c2').click();
    await page.keyboard.type('95');
    await page.setViewportSize(size);
    await page.waitForTimeout(900);
    assert.equal(await saved(page, k, 'c2'), undefined, 'the redraw itself saves nothing');
    await page.keyboard.press('Tab');
    assert.equal(await saved(page, k, 'c2'), 95, 'Tab saves it');
    assert.equal(await reloaded(page, k, 'c2'), 95, 'it is still there after a reload');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('an existing level edited while another window saves a different row is saved by Tab', async () => {
  const { ctx, page, other, errors } = await open(701, 900, true);
  await show(page, 'levels');
  const [k, k2] = await keys(page);
  await field(page, k, 'c2').fill('55');
  await page.keyboard.press('Tab');
  await field(page, k, 'c2').fill('');
  await field(page, k, 'c2').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('78');
  await page.waitForTimeout(600);
  await otherSaves(other, page, k2, 'c2', '12');
  await page.bringToFront();
  await page.keyboard.press('Tab');
  assert.equal(await saved(page, k, 'c2'), 78, 'the edit is saved');
  assert.equal(await reloaded(page, k, 'c2'), 78, 'it is still there after a reload');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Enter after a redraw saves the typed level', async () => {
  const { ctx, page, errors } = await open(701, 900, false);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c2').click();
  await page.keyboard.type('42');
  await page.setViewportSize({ width: 701, height: 800 });
  await page.waitForTimeout(900);
  await page.keyboard.press('Enter');
  assert.equal(await saved(page, k, 'c2'), 42);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a level field nobody typed in shows the newer value from another window and never writes the old one back', async () => {
  const { ctx, page, other, errors } = await open(701, 900, true);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c2').fill('10');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(900);
  await field(page, k, 'c2').click();
  await otherSaves(other, page, k, 'c2', '30');
  await page.bringToFront();
  assert.equal(await field(page, k, 'c2').inputValue(), '30', 'the field shows what is saved now');
  await page.keyboard.press('Tab');
  assert.equal(await saved(page, k, 'c2'), 30, 'leaving the field changes nothing');
  assert.equal(await reloaded(page, k, 'c2'), 30);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('focus in the Index sheet stays on the same folder when another window saves and a closed folder opens again', async () => {
  const { ctx, page, other, errors } = await open(360, 800, true);
  await show(page, 'mounts');
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  await page.locator('#tr-sheet details[open] > summary').filter({ hasText: 'Collections' }).click();
  await page.waitForTimeout(300);
  const name = () => page.evaluate(() => { const a = document.activeElement; return ((a.querySelector('.nm') || a).textContent || '').trim(); });
  for (let i = 0; i < 80; i++) { await page.keyboard.press('Tab'); if (/Gold Saucer/.test(await name())) break; }
  const before = await name();
  assert.match(before, /Gold Saucer/);
  await show(other, 'levels');
  await other.locator('.lvl').first().fill('50');
  await other.keyboard.press('Tab');
  await page.waitForTimeout(1800);
  assert.equal(await name(), before, 'the same control still has focus');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a redraw while typing shows the other character without storing that as the choice on this device', async () => {
  const { ctx, page, errors } = await open(701, 900, false);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c2').click();
  await page.keyboard.type('9');
  const stored = () => page.evaluate(() => Object.keys(localStorage).sort().map((n) => n + '=' + localStorage.getItem(n)).filter((s) => s.includes('"ui"')).join());
  await page.waitForTimeout(900);
  const before = await stored();
  await page.setViewportSize({ width: 700, height: 900 });
  await page.waitForTimeout(1500);
  assert.equal(await field(page, k, 'c2').isVisible(), true, 'the second character is shown');
  assert.equal(await stored(), before, 'the device record is unchanged');
  await page.click('#charbar button[data-solo="c2"]');
  assert.equal((await stored()).includes('"solo":"c2"'), true, 'a real choice is still stored');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with the Index sheet open, a click where Undo was reaches only what is visible there', async () => {
  const { ctx, page, errors } = await open(320, 700, false);
  await page.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'orchestrion'); });
  await page.waitForSelector('.gh .c[data-gc="c1"]');
  await page.locator('.gh .c[data-gc="c1"]').first().click();
  await page.locator('.gh .c[data-gc="c1"]').first().click();
  await page.waitForSelector('#toast .toast-btn');
  const box = await page.locator('#toast .toast-btn').boundingBox();
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  const top = await page.evaluate((b) => {
    const t = document.querySelector('#toast'), r = t.getBoundingClientRect(), was = t.inert;
    t.inert = false; // an inert layer is skipped by hit testing: lift it to read what is painted on top
    const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    const covered = [[r.left + 8, r.top + 8], [r.left + r.width / 2, r.top + r.height / 2]].every((p) => !!document.elementFromPoint(p[0], p[1]).closest('#tr-sheet, #tr-scrim'));
    t.inert = was;
    return { sheet: !!e.closest('#tr-sheet, #tr-scrim'), covered };
  }, box);
  assert.deepEqual(top, { sheet: true, covered: true }, 'the sheet is drawn over the status line');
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

# focus in the sheet: find the same control again, not the same place in the list
s = once(s, """    var body = $('#tr-sheet-body'), top = sh.scrollTop, a = document.activeElement, at = -1;
    var shown = function () { return Array.prototype.filter.call(sh.querySelectorAll('button, summary'), sheetShown); };
    if (a && body.contains(a)) at = shown().indexOf(a);
""", """    var body = $('#tr-sheet-body'), top = sh.scrollTop, a = document.activeElement;
    var keep = a && body.contains(a) ? sheetId(a) : '';
""")
s = once(s, """    if (at >= 0) { var again = shown()[at]; if (again) again.focus({ preventScroll: true }); }
  }
""", """    if (keep) {
      var again = Array.prototype.filter.call(body.querySelectorAll('button, summary'), function (n) { return sheetId(n) === keep && sheetShown(n); })[0] || $('#tr-sheet .tr-close');
      again.focus({ preventScroll: true });
    }
  }
  // which control this is, wherever a redraw puts it
  function sheetId(n) {
    if (n.tagName === 'SUMMARY') return 'folder:' + n.parentNode.dataset.key;
    if (n.dataset.liveView) return 'live:' + n.dataset.liveView;
    return 'act:' + n.dataset.act + ':' + (n.dataset.id || '');
  }
""")

# the one-character choice: a redraw shows the character being typed in without storing it as the choice
s = once(s, """  function soloId() { return ST.chars.some(function (c) { return c.id === UI.solo; }) ? UI.solo : ST.chars[0].id; }""", """  var SOLO_TEMP = null; // shown only because its field was being typed in when the screen changed; never stored
  function soloId() { var has = function (id) { return ST.chars.some(function (c) { return c.id === id; }); }; return has(SOLO_TEMP) ? SOLO_TEMP : has(UI.solo) ? UI.solo : ST.chars[0].id; }""")
s = once(s, """if (!b || b.dataset.solo === soloId()) return;
        UI.solo = b.dataset.solo; persist();""", """if (!b || (!SOLO_TEMP && b.dataset.solo === soloId())) return;
        SOLO_TEMP = null; UI.solo = b.dataset.solo; persist();""")
s = once(s, """    UI.view = view; UI.sec = sec || UI.sec; closeSheet(false);""", """    SOLO_TEMP = null; UI.view = view; UI.sec = sec || UI.sec; closeSheet(false);""")

# a redraw: remember whether the level was typed by the player
s = once(s, """      keep = { id: a.id, k: a.dataset.k, c: a.dataset.c, v: a.value, s: null, e: null, d: 'none' };""", """      keep = { id: a.id, k: a.dataset.k, c: a.dataset.c, v: a.value, typed: !!a.dataset.typed, s: null, e: null, d: 'none' };""")
s = once(s, """ST.chars.some(function (c) { return c.id === keep.c; })) UI.solo = keep.c;""", """ST.chars.some(function (c) { return c.id === keep.c; })) SOLO_TEMP = keep.c;""")
s = once(s, """    n.focus({ preventScroll: true }); n.value = keep.v;
    var t = n.type; if (t === 'number') n.type = 'text';
    try { if (keep.s === null) n.setSelectionRange(keep.v.length, keep.v.length); else""", """    n.focus({ preventScroll: true });
    // a level nobody typed keeps what the redraw drew: that is the saved value, which may be newer than the old one
    if (keep.id || keep.typed) n.value = keep.v;
    if (keep.typed) n.dataset.typed = '1';
    var t = n.type, v = n.value; if (t === 'number') n.type = 'text';
    try { if (keep.s === null) n.setSelectionRange(v.length, v.length); else""")

# typing marks a level field
s = once(s, """  document.addEventListener('input', function (e) {
""", """  document.addEventListener('input', function (e) {
    if (e.target.classList && e.target.classList.contains('lvl')) e.target.dataset.typed = '1';
""")

# one place that saves a level; the "change" event uses it
s = once(s, """      if (REDRAWING || !e.target.isConnected) return; // a redraw took the field away: keep typing in the new one, save on Tab
      var lk = e.target.dataset.k, lc = e.target.dataset.c;
      ET.setValue(ST, lc, lk, e.target.value, IDX.byKey.get(lk).e);
      var lAdded = followLinks(lc, ST.ticks[lc][lk] ? [lk] : [], { levels: [lk] });
      refreshAfter([lk].concat(lAdded)); announceLinks(lc, lAdded); return;
""", """      if (REDRAWING || !e.target.isConnected) return; // a redraw took the field away: keep typing in the new one, save on Tab
      commitLevel(e.target); return;
""")
s = once(s, """  window.addEventListener('popstate', route);
""", """  function commitLevel(inp) {
    delete inp.dataset.typed;
    var lk = inp.dataset.k, lc = inp.dataset.c;
    ET.setValue(ST, lc, lk, inp.value, IDX.byKey.get(lk).e);
    var lAdded = followLinks(lc, ST.ticks[lc][lk] ? [lk] : [], { levels: [lk] });
    refreshAfter([lk].concat(lAdded)); announceLinks(lc, lAdded);
  }
  // A redraw puts typed text back by script, and the browser raises no "change" event for such a value. So it is saved
  // when the field is left or on Enter. Only what the player typed is ever saved this way.
  function commitTyped(inp) {
    if (!inp.dataset.typed || REDRAWING || !inp.isConnected) return;
    var v = (ST.vals[inp.dataset.c] || {})[inp.dataset.k];
    if (inp.value === (v == null ? '' : String(v))) delete inp.dataset.typed; else commitLevel(inp);
  }
  // (when only the window loses focus the field stays the active one: nothing is saved then)
  document.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('lvl') && document.activeElement !== e.target) commitTyped(e.target); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('lvl')) commitTyped(e.target); });
  window.addEventListener('popstate', route);
""")
wr(p, s)

# the sheet and its backdrop are drawn above the status line, so what is seen is what a tap reaches
p = 'tracker/src/app/tracker.css'
s = rd(p)
s = once(s, """.tr-scrim { position: fixed; inset: 0; z-index: 38;""", """.tr-scrim { position: fixed; inset: 0; z-index: 61;""")
s = once(s, """.tr-sheet { position: fixed; z-index: 39;""", """.tr-sheet { position: fixed; z-index: 62;""")
wr(p, s)

# the check C245: every expected line with its percent, not only the lines that happen to be there
p = 'tracker/command-center/check.js'
s = rd(p)
s = once(s, """        const pc = document.querySelector('#side .nav-link .pc'), fpc = document.querySelector('#side .nav-folder > summary .pc');
        return { pos: cs.position,""", """        // every section and folder the Tracker has, each with a percent that is shown, and every menu heading
        const pct = (e) => shown(e) && (/^[0-9]+([.][0-9])?%$/.test(e.textContent) || e.textContent.length === 1);
        const all = window.__tracker.MENUS, missing = [];
        all.forEach((m) => {
          if (![...s.querySelectorAll('.nav-menu > h3')].some((h) => h.textContent.startsWith(m.t) && shown(h))) missing.push(m.t);
          m.folders.forEach((f) => {
            const d = s.querySelector('details[data-key="' + m.t + '/' + f.t + '"]');
            if (!d || !shown(d.querySelector('summary')) || !pct(d.querySelector('summary .pc'))) missing.push(f.t);
            f.secs.forEach((id) => { const b = s.querySelector('[data-act="sec"][data-id="' + id + '"]'); if (!b || !shown(b) || !pct(b.querySelector('.pc'))) missing.push(id); });
          });
        });
        return { missing: missing.length, first: missing.slice(0, 3), pos: cs.position,""")
start = s.index(""" lines: document.querySelectorAll('#side .nav-link.ol-ix').length, pc: shown(pc)""")
end = s.index(chr(10), start)
s = s[:start] + """ lines: document.querySelectorAll('#side .nav-link.ol-ix').length };""" + s[end:]
s = once(s, """m.lines > 100 && m.shownLines === m.lines && m.pc && m.fpc && m.allPc;""", """m.lines > 100 && m.missing === 0;""")
start = s.index("""      const sheetLinksShown = (page) =>""")
end = s.index(chr(10), start)
s = s[:start] + """      const sheetLinksShown = (page) => page.evaluate(() => {
        document.querySelectorAll('#tr-sheet details').forEach((d) => { d.open = true; });
        return window.__tracker.MENUS.every((m) => m.folders.every((f) => f.secs.every((id) => { const e = document.querySelector('#tr-sheet [data-act="sec"][data-id="' + id + '"]'); return !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none' && !!e.querySelector('.pc') && e.querySelector('.pc').getBoundingClientRect().width > 0; })));
      });""" + s[end:]
s = once(s, """      await broken('sheet', 360, 2,""", """      // the same with the element taken out of the page, not only hidden
      const removed = async (name, w, pick, test) => {
        const { ctx, page } = await openTr(w, 2, true);
        const good = await test(page, pick); await ctx.close();
        ck[name + ' SeenFailing'] = !good;
      };
      const takeOut = (page, pick) => page.evaluate((q) => { const all = document.querySelectorAll(q); all[all.length - 1].remove(); }, pick);
      await removed('rail line removed', 1440, '#side [data-act="sec"]', async (p, q) => { await takeOut(p, q); return railGood(await railM(p)); });
      await removed('rail percent removed', 1440, '#side [data-act="sec"] .pc', async (p, q) => { await takeOut(p, q); return railGood(await railM(p)); });
      await removed('sheet line removed', 360, '#tr-sheet [data-act="sec"]', async (p, q) => { await p.click('[data-bar="index"]'); await p.waitForTimeout(150); await takeOut(p, q); return sheetLinksShown(p); });
      await broken('sheet', 360, 2,""")
s = once(s, """each rule seen failing on a copy with it broken',""", """thirteen of the results are copies with one rule broken, each seen failing; the rest are plain measurements',""")
s = once(s, """Object.keys(ck).length === 59""", """Object.keys(ck).length === 62""")
wr(p, s)

# the new test joins the browser suite
p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-review-layout.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly eight lines, in this order: ` M package.json`, ` M tracker/command-center/check.js`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-review2.test.js`.
2. `grep -c "function commitTyped" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-review2.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the eight lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 8` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 8` and `# fail 0`.
- [ ] Step 8 showed `PASS C245` and `1/1 passed`.
- [ ] Step 9 showed `# tests 96`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-F5-review2.result.md`, in this format:
```
# Result: B2-F5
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
1. `git add package.json tracker/command-center/check.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-review2.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-F5: the fixes from the second outside review" -m "Brief: docs/tracker-move/vibe-jobs/B2-F5-review2.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-F5-review2.result.md && git commit -m "B2-F5: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-F5: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the eight new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
