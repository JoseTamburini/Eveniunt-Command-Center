# B2-15: the toolbar over a list (part 2b, plan job 17)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The toolbar over a list becomes one row: a find box named after the list, All / Missing / Done, and one "List options" button that opens Open all, Close all, Show not counted and Mark does not apply. On a phone it stays pinned below the strip of names. The same patch fixes a fault found on the way: on a phone, choosing another character far down a long list moved the page to another place. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 17 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `1476ac5502a26cad36781de78fd55ed65e3391ce`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 1476ac5502a26cad36781de78fd55ed65e3391ce HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `tracker/tests/ui.test.js`, `tracker/tests/tracker-safety-view.test.js`, `tracker/tests/tracker-band.test.js`, `tracker/tests/tracker-strip.test.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-tools.test.js` and `docs/tracker-move/vibe-jobs/B2-15-toolbar.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has eight tests. On today's build all eight give `not ok`. After the change all eight pass. It takes a few minutes. The patch also changes four older test files: three now open List options before choosing, and one checks that the same row stays in place instead of the same scroll number.
- The check C245 passes today and must still pass after the change.
- The twenty-one Tracker browser test files give `# tests 180` and `# pass 180`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-tools.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-tools.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 8`, `# pass 0`, `# fail 8`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these eight lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-band.test.js`, ` M tracker/tests/tracker-safety-view.test.js`, ` M tracker/tests/tracker-strip.test.js`, ` M tracker/tests/ui.test.js`, `?? tracker/tests/tracker-tools.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-tools.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: eight `ok` lines, `# pass 8`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 180`, `# pass 180`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the eleven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-tools.test.js`
```js
'use strict';
// The toolbar over a list (look B): a find box, All / Missing / Done, and one "List options" button that holds Open all,
// Close all, Show not counted and Mark "does not apply". Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-tools.test.js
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
  await page.waitForTimeout(6500);
  await page.evaluate(() => window.__tracker.setView('sec', 'mounts'));
  await page.waitForSelector('#ledger .gh');
  return { ctx, page, errors };
}
const panel = (page) => page.locator('.tr-optpanel');
const btn = (page) => page.locator('.tr-optbtn');
const expanded = (page) => btn(page).getAttribute('aria-expanded');
const state = (page) => page.locator('#band .ol-sl-sub').textContent();
const focused = (page) => page.evaluate(() => document.activeElement.className);

test('at rest the toolbar is one row: a find box named after the list, All / Missing / Done, List options', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    assert.equal(await page.locator('#find').getAttribute('placeholder'), 'Find in Mounts');
    assert.equal(await page.locator('.bar .ol-seg [data-filter]').count(), 3);
    assert.equal(await expanded(page), 'false');
    assert.equal((await btn(page).getAttribute('aria-label')), 'List options');
    assert.ok(!(await panel(page).isVisible()));
    for (const s of ['[data-openall="1"]', '[data-openall="0"]', '[data-showx]', '[data-mode]']) assert.ok(!(await page.locator(s).isVisible()), s);
    const h = await page.locator('.bar').evaluate((e) => e.getBoundingClientRect().height);
    assert.ok(h <= 64, width + ': ' + h);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    const small = await page.evaluate(() => [...document.querySelectorAll('.bar button, .bar input')].filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 36 || b.getBoundingClientRect().width < 36)).map((b) => b.outerHTML.slice(0, 60)));
    assert.deepEqual(small, []);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('List options opens a panel inside the screen with the four choices and the help sentence', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await btn(page).click();
    assert.equal(await expanded(page), 'true');
    for (const s of ['[data-openall="1"]', '[data-openall="0"]', '[data-showx]', '[data-mode]']) assert.ok(await panel(page).locator(s).isVisible(), s);
    assert.ok((await panel(page).textContent()).includes('Right-click (or press and hold): does not apply.'));
    const b = await panel(page).boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= width, JSON.stringify(b));
    assert.equal(await panel(page).locator('[data-showx]').getAttribute('aria-pressed'), 'true');
    await btn(page).click();
    assert.ok(!(await panel(page).isVisible()));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a choice does its work, closes the panel and leaves the focus on List options', async () => {
  const { ctx, page, errors } = await open(1440);
  const groups = await page.locator('.lgroup').count();
  await btn(page).click();
  await page.click('[data-openall="1"]');
  assert.equal(await page.locator('.lgroup.folded').count(), 0);
  assert.equal(await expanded(page), 'false');
  assert.ok((await focused(page)).includes('tr-optbtn'), await focused(page));
  const notCounted = await page.locator('.er.x').count();
  assert.ok(notCounted > 0);
  await btn(page).click();
  await page.click('[data-showx]');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.er.x').count(), 0);
  assert.ok((await state(page)).includes('Not counted hidden.'));
  assert.ok(!(await panel(page).isVisible()));
  assert.ok((await focused(page)).includes('tr-optbtn'), await focused(page));
  await btn(page).click();
  assert.equal(await panel(page).locator('[data-showx]').getAttribute('aria-pressed'), 'false');
  await page.click('[data-openall="0"]');
  assert.equal(await page.locator('.lgroup.folded').count(), await page.locator('.lgroup').count());
  assert.ok(groups > 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Escape and a click elsewhere close the panel, and so does leaving the list', async () => {
  const { ctx, page, errors } = await open(1440);
  await btn(page).click();
  await page.keyboard.press('Escape');
  assert.ok(!(await panel(page).isVisible()));
  assert.ok((await focused(page)).includes('tr-optbtn'), await focused(page));
  await btn(page).click();
  await page.locator('#band h1').click();
  assert.ok(!(await panel(page).isVisible()));
  assert.equal(await expanded(page), 'false');
  await btn(page).click();
  await page.evaluate(() => window.__tracker.setView('sec', 'minions'));
  await page.waitForSelector('#ledger .gh');
  assert.ok(!(await panel(page).isVisible()));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('while marking does not apply, the toolbar keeps saying so with the panel closed', async () => {
  const { ctx, page, errors } = await open(360);
  assert.equal(await page.locator('.bar .mode-note').count(), 0);
  await btn(page).click();
  await page.click('[data-mode="na"]');
  assert.ok(!(await panel(page).isVisible()));
  assert.ok(await page.locator('.bar .mode-note').isVisible());
  assert.ok((await state(page)).includes('Marking'));
  await btn(page).click();
  await page.click('[data-mode="tick"]');
  assert.equal(await page.locator('.bar .mode-note').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('All / Missing / Done shows which one is chosen', async () => {
  const { ctx, page, errors } = await open(1440);
  const pressed = () => page.evaluate(() => [...document.querySelectorAll('.bar .ol-seg button')].map((b) => b.getAttribute('aria-pressed')).join());
  assert.equal(await pressed(), 'true,false,false');
  await page.click('[data-filter="done"]');
  assert.equal(await pressed(), 'false,false,true');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.er').count(), 0);
  await page.click('[data-filter="all"]');
  assert.equal(await pressed(), 'true,false,false');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone, choosing another character deep in a list keeps the same row in the same place', async () => {
  for (const at of [3000, 6000]) {
    const { ctx, page, errors } = await open(360);
    await page.evaluate(() => window.__tracker.openAll());
    await page.waitForTimeout(400);
    await page.evaluate((y) => window.scrollTo(0, y), at);
    await page.waitForTimeout(500);
    const first = () => page.evaluate(() => { const r = [...document.querySelectorAll('#ledger .er')].find((e) => e.getBoundingClientRect().top >= 120); return { k: r.dataset.k, top: Math.round(r.getBoundingClientRect().top) }; });
    const a = await first();
    await page.click('#charbar button[data-solo="c2"]');
    await page.waitForTimeout(600);
    const top = await page.evaluate((k) => Math.round(document.querySelector('#ledger .er[data-k="' + k + '"]').getBoundingClientRect().top), a.k);
    assert.ok(Math.abs(top - a.top) <= 2, at + ': the row moved from ' + a.top + ' to ' + top);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone the toolbar stays in reach below the strip while scrolling', async () => {
  const { ctx, page, errors } = await open(360);
  await page.evaluate(() => window.__tracker.openAll());
  await page.waitForTimeout(400);
  await page.evaluate(() => window.scrollTo(0, 2500));
  await page.waitForTimeout(600);
  const seen = await page.evaluate(() => ['#find', '.tr-optbtn'].map((s) => {
    const e = document.querySelector(s), r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return s + ':' + (e === hit || e.contains(hit));
  }));
  assert.deepEqual(seen, ['#find:true', '.tr-optbtn:true']);
  const fits = await page.evaluate(() => { const f = document.querySelector('#find'), c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(f).font; return c.measureText(f.placeholder).width <= f.clientWidth; });
  assert.ok(fits, 'the label of the find box is not cut off');
  await page.click('.tr-optbtn');
  assert.ok(await page.locator('.tr-optpanel [data-mode]').isVisible());
  await page.click('.tr-optpanel [data-mode]');
  assert.ok(await page.locator('.bar .mode-note').isVisible());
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
i = s.index('  function toolbarHtml() {')
j = s.index('  // the strip and the band over the Overview', i)
s = s[:i] + """  // List options: which list has its panel open (not saved; a redraw nobody asked for keeps it open)
  var OPT = null;
  var OPT_ICON = '<svg class="tr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h10M18 8h2M4 16h2M10 16h10"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/></svg>';
  function showOpts(on, focus) {
    var b = $('.tr-optbtn'), p = $('.tr-optpanel');
    OPT = on ? UI.sec : null;
    if (!b || !p) return;
    p.hidden = !on; b.setAttribute('aria-expanded', String(on));
    if (focus) b.focus({ preventScroll: true });
  }
  function toolbarHtml() {
    var sec = SEC.get(UI.sec), label = 'Find in ' + sec.t, on = OPT === UI.sec, na = UI.mode === 'na';
    var seg = function (v, l) { return '<button type="button" data-filter="' + v + '" aria-pressed="' + (UI.filter === v) + '">' + l + '</button>'; };
    var tog = function (attr, pressed, text, title) { return '<button type="button" class="tr-opt" ' + attr + ' aria-pressed="' + pressed + '" title="' + title + '"><i aria-hidden="true"></i>' + text + '</button>'; };
    return '<div class="bar tr-tools"><input class="find" id="find" type="search" placeholder="' + esc(label) + '" value="' + esc(UI.find) + '" aria-label="' + esc(label) + '" autocomplete="off">' +
      '<span class="ol-seg" role="group" aria-label="Show">' + seg('all', 'All') + seg('missing', 'Missing') + seg('done', 'Done') + '</span>' +
      '<span class="grow"></span>' +
      '<button type="button" class="ol-btn-2 tr-optbtn" aria-expanded="' + on + '" aria-label="List options">' + OPT_ICON + '<span class="tr-optword">List options</span></button>' +
      '<div class="tr-optpanel" role="group" aria-label="List options"' + (on ? '' : ' hidden') + '>' +
      '<div class="tr-optrow"><button type="button" class="ol-btn-q" data-openall="1">Open all</button><button type="button" class="ol-btn-q" data-openall="0">Close all</button></div>' +
      tog('data-showx="1"', UI.showX, 'Show not counted', 'Entries that are not counted (time-limited, unobtainable or unknown)') +
      tog('data-mode="' + (na ? 'tick' : 'na') + '"', na, 'Mark “does not apply”', 'Mark entries that do not apply to one character') +
      '<p class="tr-opthelp">Click a box: done. Right-click (or press and hold): does not apply. Click a marked box again to clear it.</p></div>' +
      (na ? '<span class="mode-note">Clicking a box now marks that entry as not applying to that character. Turn off “Mark does not apply” in List options to go back to ticking.</span>' : '') + '</div>';
  }
""" + s[j:]
s = once(s, """    var oa = e.target.closest('[data-openall]');
""", """    var ob = e.target.closest('.tr-optbtn');
    if (ob) { showOpts(ob.getAttribute('aria-expanded') !== 'true'); return; }
    var oa = e.target.closest('[data-openall]');
""")
s = once(s, """else OPENG.clear(); renderLedger(); return; }""", """else OPENG.clear(); showOpts(false, true); renderLedger(); return; }""")
s = once(s, """$$('[data-filter]').forEach(function (b) { b.classList.toggle('on', b === fl); });""", """$$('[data-filter]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === fl)); });""")
s = once(s, """if (sx) { UI.showX = !UI.showX; persist(); renderSection(UI.sec); return; }""", """if (sx) { UI.showX = !UI.showX; persist(); OPT = null; renderSection(UI.sec); showOpts(false, true); return; }""")
s = once(s, """if (md) { UI.mode = md.dataset.mode; persist(); renderSection(UI.sec); return; }""", """if (md) { UI.mode = md.dataset.mode; persist(); OPT = null; renderSection(UI.sec); showOpts(false, true); return; }""")
# a click elsewhere or Escape closes the panel
s = once(s, """  var findTimer = null;
""", """  document.addEventListener('click', function (e) { if (OPT && !(e.target.closest && e.target.closest('.tr-tools'))) showOpts(false); });
  document.addEventListener('keydown', function (e) { if (OPT && e.key === 'Escape') { e.preventDefault(); showOpts(false, true); } });
  var findTimer = null;
""")
s = once(s, """  function setView(view, sec, push) {
""", """  function setView(view, sec, push) {
    OPT = null;
""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p)
i = s.index('.chips { display: inline-flex;')
j = s.index('.bar .grow { flex: 1; }', i)
s = s[:i] + s[j:]
s = once(s, '.bar .opt-btn { border: 0; background: none; cursor: pointer; font: 600 13px var(--f-body); color: var(--ink-2); padding: 6px 4px; }' + chr(10), '')
s = once(s, '.bar .opt-btn.on { color: var(--seal); }' + chr(10), '')
s = s.rstrip()
s += """

/* ---- the toolbar over a list (look B): find, All / Missing / Done, List options ---- */
.bar.tr-tools { gap: 10px 12px; }
.bar.tr-tools .find { height: 40px; border: 0; border-bottom: 2px solid var(--ink); border-radius: 0; padding: 0 2px; font-size: 15px; }
.bar.tr-tools .find:focus { outline: 2px solid var(--seal); outline-offset: 2px; }
.bar.tr-tools .tr-optbtn { min-height: 40px; min-width: 40px; }
.tr-optbtn .tr-ic { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; }
.tr-optpanel { position: absolute; right: 0; top: 100%; z-index: 4; box-sizing: border-box; width: 340px; max-width: 100%; padding: 12px; display: grid; gap: 4px; background: var(--paper); border: 2px solid var(--ink); }
.tr-optpanel[hidden] { display: none; }
.tr-optrow { display: flex; gap: 16px; }
.tr-optpanel .ol-btn-q { min-height: 40px; cursor: pointer; }
.tr-opt { display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 0; border: 0; background: none; color: var(--ink); font: 400 15px/1.2 var(--f-body); text-align: left; cursor: pointer; }
.tr-opt i { box-sizing: border-box; flex: none; display: grid; place-items: center; width: 18px; height: 18px; border: 2px solid var(--ink); }
.tr-opt[aria-pressed="true"] i { background: var(--seal); border-color: var(--seal); }
.tr-opt[aria-pressed="true"] i::before { content: ""; width: 4px; height: 9px; margin-top: -2px; border: solid var(--on-seal); border-width: 0 2px 2px 0; transform: rotate(45deg); }
.tr-opthelp { margin: 4px 0 0; font: 400 13px/1.4 var(--f-body); color: var(--ink-2); }
@media (max-width: 700px) {
  .bar.tr-tools { flex-wrap: wrap; gap: 4px 8px; padding: 4px 0; }
  .bar.tr-tools .find { flex: 1 1 0; width: auto; min-width: 0; }
  .bar.tr-tools .grow { display: none; }
  .bar.tr-tools .ol-seg button { padding: 0 8px; }
  .bar.tr-tools .tr-optbtn { padding: 0 8px; }
  .bar.tr-tools .tr-optword { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
}
"""
wr(p, s + chr(10))

# the older tests open List options before choosing
p = 'tracker/tests/ui.test.js'
s = rd(p)
opn = "await page.click('.tr-optbtn');"
for a, n in (("await page.click('[data-mode=" + chr(34) + "na" + chr(34) + "]');", 1), ("await page.click('[data-mode=" + chr(34) + "tick" + chr(34) + "]');", 1),
             ("await page.click('[data-openall=" + chr(34) + "1" + chr(34) + "]');", 2), ("await page.click('[data-openall=" + chr(34) + "0" + chr(34) + "]');", 1)):
    assert s.count(a) == n, (a, s.count(a))
    s = s.replace(a, opn + ' ' + a)
wr(p, s)

p = 'tracker/tests/tracker-safety-view.test.js'
s = rd(p)
opn = "await page.click('.tr-optbtn');"
for a, n in (("await page.click('[data-openall=" + chr(34) + "1" + chr(34) + "]');", 1), ("await page.click('[data-openall=" + chr(34) + "0" + chr(34) + "]');", 1),
             ("await page.click('[data-showx=" + chr(34) + "1" + chr(34) + "]');", 2)):
    assert s.count(a) == n, (a, s.count(a))
    s = s.replace(a, opn + ' ' + a)
wr(p, s)

p = 'tracker/tests/tracker-band.test.js'
s = rd(p)
for a in ("await page.click('[data-showx]');", "await page.click('[data-mode]');"):
    s = once(s, a, "await page.click('.tr-optbtn'); " + a)
wr(p, s)

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-rows.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)

p = 'tracker/src/app/ui.js'
s = rd(p)
s = once(s, """persist(); var y = window.scrollY; render(); window.scrollTo(0, y);""", """persist(); keepPlace(render);""")
s = once(s, """  function colWidth() {""", """  // Redraw and keep the reader's place: the first row (or chapter title) below the strip stays where it was. A scroll
  // position alone is not enough, because rows off the screen have no real height until they are drawn.
  function keepPlace(redraw) {
    var y = window.scrollY, at = null, top = 0;
    var all = document.querySelectorAll('#page .er[data-k], #page [data-fold]');
    for (var i = 0; i < all.length && !at; i++) { var r = all[i].getBoundingClientRect(); if (r.height && r.top >= 44) { at = all[i]; top = r.top; } }
    var sel = at && y > 0 && top < window.innerHeight ? (at.dataset.k !== undefined ? '#page .er[data-k="' + CSS.escape(at.dataset.k) + '"]' : '#page [data-fold="' + CSS.escape(at.dataset.fold) + '"]') : null;
    redraw();
    window.scrollTo(0, y);
    if (!sel) return;
    var put = function () { var n = document.querySelector(sel); if (n) window.scrollBy(0, n.getBoundingClientRect().top - top); };
    var n = document.querySelector(sel);
    if (n) n.scrollIntoView();
    put();
    requestAnimationFrame(function () { put(); requestAnimationFrame(put); });
  }
  function colWidth() {""")
s = once(s, """$('#page').querySelectorAll('#ledger [data-open], #ledger [data-fold], [data-filter].on'))""", """$('#page').querySelectorAll('#ledger [data-open], #ledger [data-fold], [data-filter][aria-pressed="true"]'))""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p)
s = once(s, """.bar.tr-tools { gap: 10px 12px; }""", """.bar.tr-tools { gap: 10px 12px; padding: 7px 0; }""")
s = once(s, """.bar.tr-tools .tr-optbtn { min-height: 40px; min-width: 40px; }""", """.bar.tr-tools .tr-optbtn { min-height: 40px; min-width: 40px; }
.bar.tr-tools .ol-seg button { min-width: 40px; }""")
wr(p, s)

p = 'tracker/tests/tracker-strip.test.js'
s = rd(p)
s = once(s, """  const y = await page.evaluate(() => window.scrollY);
  await page.click('#charbar button[data-solo="c3"]');""", """  const first = await page.evaluate(() => { const r = [...document.querySelectorAll('#ledger .er')].find((e) => e.getBoundingClientRect().top >= 120); return { k: r.dataset.k, top: r.getBoundingClientRect().top }; });
  await page.click('#charbar button[data-solo="c3"]');""")
s = once(s, """  assert.ok(Math.abs((await page.evaluate(() => window.scrollY)) - y) <= 2, 'the page did not jump');""", """  const now = await page.evaluate((k) => document.querySelector('#ledger .er[data-k="' + k + '"]').getBoundingClientRect().top, first.k);
  assert.ok(Math.abs(now - first.top) <= 2, 'the page did not jump: ' + first.top + ' to ' + now);""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p)
s = once(s, """  .bar.tr-tools { flex-wrap: wrap; gap: 4px 8px; padding: 4px 0; }""", """  .bar.tr-tools { flex-wrap: wrap; gap: 4px 6px; padding: 4px 0; top: 44px; }
  .tr-ledger .lh { position: static; }""")
s = once(s, """  .bar.tr-tools .ol-seg button { padding: 0 8px; }""", """  .bar.tr-tools .ol-seg button { padding: 0 5px; }""")
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly eleven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-band.test.js`, ` M tracker/tests/tracker-safety-view.test.js`, ` M tracker/tests/tracker-strip.test.js`, ` M tracker/tests/ui.test.js`, `?? tracker/tests/tracker-tools.test.js`.
2. `grep -c "function keepPlace" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-tools.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the eleven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 8` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 8` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 180`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-15-toolbar.result.md`, in this format:
```
# Result: B2-15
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-band.test.js tracker/tests/tracker-safety-view.test.js tracker/tests/tracker-strip.test.js tracker/tests/ui.test.js tracker/tests/tracker-tools.test.js`
2. `git commit -m "B2-15: the toolbar over a list" -m "Brief: docs/tracker-move/vibe-jobs/B2-15-toolbar.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-15-toolbar.result.md && git commit -m "B2-15: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-15: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the eight new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
