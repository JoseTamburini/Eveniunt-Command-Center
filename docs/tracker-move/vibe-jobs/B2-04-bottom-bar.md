# B2-04: the bottom bar and the Index sheet replace the phone's slide-in menu

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Up to 700 pixels wide, a bar of four items (Overview, Index, Live, Search) sits at the bottom of the Tracker. Index and Live open a sheet (a panel from the bottom with a Close button) that lists the menus, folders, lists and percents (Index) or the Live views (Live). The sheet closes by its Close button, by a tap outside it and by Escape. The header's "Index" button and the old slide-in menu are removed. From 701 pixels nothing changes (the rail of the previous job). First the browser test file is rewritten and shown failing on today's build; then the change is made, rebuilt, and the tests pass.

## 2. Why
Part of the Tracker move into the new look (spec T3, decisions D4, D7, D12, answer Q5 A): a module's views are in a bottom bar on a phone, and Index moves from the header to the bar.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `ffdff2683324325956d15b48bb8c154394410776`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor ffdff2683324325956d15b48bb8c154394410776 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `tracker/src/app/tracker.html`, `tracker/tests/tracker-rail.test.js` (it exists; its whole content is replaced), `tracker/tests/ui.test.js` (one line group, done by the patch), and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `docs/tracker-move/vibe-jobs/B2-04-bottom-bar.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/src/app/shared.css`, `tracker/src/app/live.js`, `package.json`, every other test file, `tracker/command-center/`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`, and any picture.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted. The rail test file takes about 1 minute.
- The sheet and the bar are the Tracker's own layout (`tr-` classes). Which sheet is open is kept in memory only: no new stored key, no change to the saved data.
- The menu markup is split into two functions (`liveMenuHtml`, `menusHtml`) so the sheet can show the Live views or the lists; the rail (`#side`) shows both as before. No old class or `data-` hook is removed except the drawer's own (`menu-btn`, `data-act="drawer"`, `body.drawer`).
- Search on the bar moves the cursor to the header's search box; it does not open a page of its own in this job.
- The toast (the message at the bottom) is lifted above the bar by one CSS line. The status line that replaces it is a later job.
- On today's build all nine tests of the new rail test file give `not ok` (`# pass 0`, `# fail 9`). After the change all nine pass. The five older Tracker browser test files plus the rail file give `# tests 61`, `# pass 61`, `# fail 0` (the older five give 52).
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (about 3 minutes, passwordless `sudo`; wait, do not interrupt), then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy or network workaround, and never write a proxy address, user name or password anywhere. If the browser still does not start, every step that needs it is **NOT RUN**: write `NOT RUN (browser cannot start in this sandbox)` for each, set `Status: DONE-NOT-RUN`, copy the exact error into Notes, and carry on with the steps that need no browser.
1. Run `git status --porcelain`. Expected: no output.
2. Replace the whole content of `tracker/tests/tracker-rail.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-rail.test.js > rail-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/rail-run.log | cut -c1-70`. Expected exactly eleven lines: `not ok 1` to `not ok 9` (each starting `not ok N - `), then `# pass 0` and `# fail 9`. If it differs, ESCALATE with the output. Then `rm tracker/rail-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these five lines, in this order: ` M tracker/src/app/tracker.css`, ` M tracker/src/app/tracker.html`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-rail.test.js`, ` M tracker/tests/ui.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:` that names `tracker/dist/eveniunt-tracker.html`, `tracker/site/sw.js` and `tracker/site/index.html`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected: `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-rail.test.js > rail-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/rail-run.log | cut -c1-70`. Expected: nine `ok` lines (1 to 9), `# pass 9`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/rail-run.log | head -40`. Then `rm tracker/rail-run.log`.
8. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-gameorder-ui.test.js > old-run.log 2>&1; cd ..` (about 12 minutes; wait). Then `grep -E "^# (tests|pass|fail)" tracker/old-run.log`. Expected: `# tests 61`, `# pass 61`, `# fail 0`. Then `rm tracker/old-run.log`. One failure named `hosted site: cloud sync signs in once (gate 1E)` may be flaky: run only that test once more with `cd tracker && node --test --test-name-pattern="gate 1E" tests/ui.test.js; cd ..` and report both results. Never edit it. Any other failure: ESCALATE with the failing test's name and its `error:` lines.
9. These runs rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the eight lines of acceptance 1, nothing else.

## 8. Do not
- Do not change `tracker/src/core/`, `one-look.css`, `shared.css`, `live.js`, `package.json`, any other test, or anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-rail.test.js` (replaces the whole file)
```js
'use strict';
// Navigation shell. From 701 px the side menu is the rail (always in view, an index line per folder and section with its
// percent). Up to 700 px a bottom bar (Overview, Index, Live, Search) replaces it: Index and Live open a sheet that closes by
// its button, by a tap outside it and by Escape. There is no Index button in the header. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-rail.test.js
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
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.fill('[data-name="0"]', 'Alba Eveniunt');
  await page.fill('[data-name="1"]', 'Brio Eveniunt');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const shell = (page) => page.evaluate(() => {
  const side = document.querySelector('#side'), r = side.getBoundingClientRect(), b = document.querySelector('#bottombar');
  const br = b ? b.getBoundingClientRect() : null;
  return {
    sideDisplay: getComputedStyle(side).display, sidePos: getComputedStyle(side).position, left: r.left, right: r.right,
    menuButtons: document.querySelectorAll('.menu-btn, [data-act="drawer"]').length,
    wide: document.documentElement.scrollWidth - window.innerWidth,
    bar: b ? { display: getComputedStyle(b).display, gap: window.innerHeight - br.bottom, items: [...b.querySelectorAll('[data-bar]')].map((x) => ({ k: x.dataset.bar, t: x.textContent.trim(), h: x.getBoundingClientRect().height, cur: x.hasAttribute('aria-current') })) } : null,
  };
});
const sheetOpen = (page) => page.evaluate(() => { const s = document.querySelector('#tr-sheet'); return !!s && !s.hidden && getComputedStyle(s).display !== 'none'; });
const focusedBar = (page) => page.evaluate(() => document.activeElement.dataset.bar || '');
const openAll = (page) => page.evaluate(() => document.querySelectorAll('#tr-sheet details').forEach((d) => { d.open = true; }));

for (const width of [1440, 860, 701]) {
  test('rail at ' + width + ': the side menu stays in view as index lines with a percent each', async () => {
    const { ctx, page, errors } = await open(width);
    await page.evaluate(() => document.querySelectorAll('#side .nav-folder').forEach((d) => { d.open = true; }));
    const s = await shell(page);
    assert.equal(s.menuButtons, 0, 'no Index button in the header');
    assert.equal(s.sidePos, 'sticky', 'the menu is part of the page, not a slide-in');
    assert.ok(s.left >= 0 && s.right <= width, 'the menu is inside the window');
    assert.ok(s.wide <= 0, 'no sideways scroll');
    assert.equal(s.bar.display, 'none', 'no bottom bar');
    assert.ok(await page.locator('#side .nav-link.ol-ix').count() > 20, 'a section line is an index line');
    const pc = page.locator('#side .nav-link .pc').first();
    assert.ok(await pc.isVisible(), 'a section line shows its percent');
    assert.match(await pc.textContent(), /^\d+%$/);
    assert.ok(await page.locator('#side .nav-folder > summary .pc').first().isVisible(), 'a folder line shows its percent');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

for (const width of [700, 360]) {
  test('bottom bar at ' + width + ': four items at the bottom, no side menu, no header Index button', async () => {
    const { ctx, page, errors } = await open(width);
    const s = await shell(page);
    assert.equal(s.bar.display, 'grid');
    assert.deepEqual(s.bar.items.map((x) => [x.k, x.t]), [['home', 'Overview'], ['index', 'Index'], ['live', 'Live'], ['search', 'Search']]);
    assert.ok(s.bar.items.every((x) => x.h >= 40), 'every item is at least 40 px high');
    assert.ok(Math.abs(s.bar.gap) < 1, 'the bar sits at the bottom of the window');
    assert.deepEqual(s.bar.items.filter((x) => x.cur).map((x) => x.k), ['home'], 'the open place is marked');
    assert.equal(s.sideDisplay, 'none', 'the side menu is not shown');
    assert.equal(s.menuButtons, 0, 'no Index button in the header');
    assert.ok(s.wide <= 0, 'no sideways scroll');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('Index sheet at ' + width + ': opens from the bar, closes by its button, outside and Escape, and opens a list', async () => {
    const { ctx, page, errors } = await open(width);
    assert.equal(await sheetOpen(page), false);
    await page.click('[data-bar="index"]');
    assert.equal(await sheetOpen(page), true, 'the bar opens the sheet');
    assert.equal(await page.locator('#tr-ix-t').textContent(), 'Index');
    await openAll(page);
    assert.ok(await page.locator('#tr-sheet .nav-link').count() > 100, 'every list is in it');
    const pc = page.locator('#tr-sheet .nav-link .pc').first();
    assert.ok(await pc.isVisible() && /^\d+%$/.test(await pc.textContent()), 'a list line shows its percent');
    assert.ok((await page.locator('#tr-sheet .nav-link').first().boundingBox()).height >= 36, 'a list line is at least 36 px high');
    assert.equal(await page.evaluate(() => document.activeElement.className.includes('tr-close')), true, 'the cursor starts on Close');
    await page.click('#tr-sheet .tr-close');
    assert.equal(await sheetOpen(page), false, 'its button closes it');
    assert.equal(await focusedBar(page), 'index', 'the cursor returns to the Index item');
    await page.click('[data-bar="index"]');
    await page.keyboard.press('Escape');
    assert.equal(await sheetOpen(page), false, 'Escape closes it');
    assert.equal(await focusedBar(page), 'index');
    await page.click('[data-bar="index"]');
    await page.mouse.click(width / 2, 5);
    assert.equal(await sheetOpen(page), false, 'a tap outside closes it');
    assert.equal(await focusedBar(page), 'index');
    await page.click('[data-bar="index"]');
    await openAll(page);
    await page.locator('#tr-sheet .nav-link[data-act="sec"]').first().click();
    assert.equal(await sheetOpen(page), false, 'choosing a list closes the sheet');
    assert.match(await page.evaluate(() => location.hash), /^#\/s\//);
    assert.deepEqual((await shell(page)).bar.items.filter((x) => x.cur).map((x) => x.k), ['index']);
    assert.ok((await shell(page)).wide <= 0, 'no sideways scroll');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test('Live, Overview and Search at ' + width + ': each bar item reaches its place', async () => {
    const { ctx, page, errors } = await open(width);
    await page.click('[data-bar="live"]');
    assert.equal(await sheetOpen(page), true);
    assert.equal(await page.locator('#tr-ix-t').textContent(), 'Live');
    await openAll(page);
    assert.ok(await page.locator('#tr-sheet [data-live-view]').count() >= 17, 'every Live view is in it');
    await page.locator('#tr-sheet [data-live-view]').first().click();
    assert.equal(await sheetOpen(page), false, 'choosing a view closes the sheet');
    assert.match(await page.evaluate(() => location.hash), /^#\/live\//);
    assert.deepEqual((await shell(page)).bar.items.filter((x) => x.cur).map((x) => x.k), ['live']);
    await page.click('[data-bar="home"]');
    await page.waitForSelector('.ov-table');
    assert.deepEqual((await shell(page)).bar.items.filter((x) => x.cur).map((x) => x.k), ['home']);
    await page.click('[data-bar="search"]');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'q', 'Search puts the cursor in the search box');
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

# 1. page shell: the header's Index button goes; the bottom bar and the Index sheet come
p = 'tracker/src/app/tracker.html'
s = rd(p)
s = once(s, '  <button class="btn sm ghost menu-btn" data-act="drawer" aria-label="Open the index of sections">Index</button>\n', '')
BAR = """<nav class="tr-bottombar" id="bottombar" aria-label="Tracker views"><button type="button" data-bar="home"><svg class="tr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg><span>Overview</span></button><button type="button" data-bar="index"><svg class="tr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10"/></svg><span>Index</span></button><button type="button" data-bar="live"><svg class="tr-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 3"/></svg><span>Live</span></button><button type="button" data-bar="search"><svg class="tr-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg><span>Search</span></button></nav>
<div class="tr-scrim" id="tr-scrim" hidden></div>
<div class="tr-sheet" id="tr-sheet" role="dialog" aria-modal="true" aria-labelledby="tr-ix-t" hidden><div class="tr-sheet-head"><h2 class="tr-sheet-t" id="tr-ix-t">Index</h2><button type="button" class="ol-btn-p tr-close">Close</button></div><div class="tr-sheet-body tr-rail" id="tr-sheet-body"></div></div>
"""
s = once(s, '<dialog id="dlg"></dialog>\n', '<dialog id="dlg"></dialog>\n' + BAR)
wr(p, s)

# 2. behaviour
p = 'tracker/src/app/ui.js'
s = rd(p)
# 2a. the menu is built in two pieces (Live, and the menus of lists) so the sheet can show either
s = once(s, """  function renderSide() {
    var h = '<button type="button" class="home' + (UI.view === 'home' ? ' on' : '') + '" data-act="home">Overview</button>';
    h += '<div class="nav-menu nav-live">""", """  function liveMenuHtml() {
    var h = '';
    h += '<div class="nav-menu nav-live">""")
s = once(s, """    }).join('') + '</div>';
    MENUS.forEach(function (m) {""", """    }).join('') + '</div>';
    return h;
  }
  function menusHtml() {
    var h = '';
    MENUS.forEach(function (m) {""")
SHEET = """    return h;
  }
  function renderSide() {
    var home = '<button type="button" class="home' + (UI.view === 'home' ? ' on' : '') + '" data-act="home">Overview</button>';
    $('#side').innerHTML = home + liveMenuHtml() + menusHtml();
    renderSheet(); renderBar();
  }
  // The phone's bottom bar opens the Index or the Live views in a sheet. Which sheet is open is kept in memory only.
  var SHEET = null;
  function renderSheet() {
    var sh = $('#tr-sheet'), sc = $('#tr-scrim');
    if (!sh || !sc) return;
    sh.hidden = sc.hidden = !SHEET;
    if (!SHEET) return;
    $('#tr-ix-t').textContent = SHEET === 'live' ? 'Live' : 'Index';
    var body = $('#tr-sheet-body'), top = body.scrollTop;
    body.innerHTML = SHEET === 'live' ? liveMenuHtml() : menusHtml();
    body.scrollTop = top;
  }
  function renderBar() {
    var cur = SHEET || (UI.view === 'home' ? 'home' : UI.view === 'sec' ? 'index' : isLive(UI.view) ? 'live' : UI.view === 'search' ? 'search' : '');
    Array.prototype.forEach.call(document.querySelectorAll('#bottombar [data-bar]'), function (b) { if (b.dataset.bar === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  function openSheet(which) { SHEET = which; renderSheet(); renderBar(); var c = $('#tr-sheet .tr-close'); if (c) c.focus({ preventScroll: true }); }
  function closeSheet(back) {
    var was = SHEET; SHEET = null; renderSheet(); renderBar();
    if (back && was) { var b = $('#bottombar [data-bar="' + was + '"]'); if (b) b.focus({ preventScroll: true }); }
  }
  var sideQueued = false;"""
s = once(s, """    $('#side').innerHTML = h;
  }
  var sideQueued = false;""", SHEET)
# 2b. a new view closes the sheet; so does crossing the 700 px line
s = once(s, "UI.sec = sec || UI.sec; document.body.classList.remove('drawer'); OPEN.clear();", "UI.sec = sec || UI.sec; closeSheet(false); OPEN.clear();")
s = once(s, "var soloChange = function () { if (ST) keepTyping(render); };", "var soloChange = function () { if (ST) { closeSheet(false); keepTyping(render); } };")
# 2c. taps on the bar, the sheet's Close button and outside the sheet
s = once(s, """      if (act === 'drawer') { document.body.classList.toggle('drawer'); return; }
    }
    if (document.body.classList.contains('drawer') && !e.target.closest('.side') && !e.target.closest('.menu-btn')) document.body.classList.remove('drawer');
""", """    }
    var bb = e.target.closest('[data-bar]');
    if (bb) {
      var w = bb.dataset.bar;
      if (w === 'home') setView('home');
      else if (w === 'search') { closeSheet(false); window.scrollTo(0, 0); var qi = $('#q'); if (qi) qi.focus(); }
      else if (SHEET === w) closeSheet(true);
      else openSheet(w);
      return;
    }
    if (SHEET && (e.target.id === 'tr-scrim' || e.target.closest('.tr-close'))) { closeSheet(true); return; }
""")
# 2d. Escape closes the sheet; Tab stays inside it
s = once(s, "    if (e.key === 'Escape' && document.body.classList.contains('drawer')) document.body.classList.remove('drawer');\n", """    if (SHEET && e.key === 'Escape') { closeSheet(true); return; }
    if (SHEET && e.key === 'Tab') {
      var items = Array.prototype.filter.call(document.querySelectorAll('#tr-sheet button, #tr-sheet summary'), function (n) { return n.offsetParent !== null; });
      if (items.length) {
        var first = items[0], last = items[items.length - 1], at = document.activeElement;
        if (!$('#tr-sheet').contains(at)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
      }
    }
""")
wr(p, s)

# 3. look
p = 'tracker/src/app/tracker.css'
s = rd(p)
s = once(s, '.menu-btn { display: none; }\n', '')
a = '  .menu-btn { display: inline-flex; order: -1; }\n'
b = '  .side { position: fixed; z-index: 40;'
z = '  body.drawer::after { content: "";'
assert s.count(a) == 1 and s.count(b) == 1 and s.count(z) == 1, 'css markers'
i = s.index(a); j = s.index('\n', s.index(z)) + 1
assert i < s.index(b) < j
PHONE = """  .side { display: none; }
  body { padding-bottom: calc(64px + env(safe-area-inset-bottom, 0px)); }
  .toast { bottom: calc(env(safe-area-inset-bottom, 0px) + 68px); }
  .tr-bottombar { display: grid; grid-template-columns: repeat(4, 1fr); position: fixed; left: 0; right: 0; bottom: 0; height: calc(56px + env(safe-area-inset-bottom, 0px)); padding: 8px 4px env(safe-area-inset-bottom, 0px); box-sizing: border-box; background: var(--paper); border-top: 2px solid var(--ink); z-index: 30; }
  .shell { grid-template-columns: minmax(0, 1fr); }
"""
s = s[:i] + PHONE + s[j:]
OWN = """/* ── bottom bar and Index sheet (phone: up to 700 px) ── */
.tr-bottombar { display: none; }
.tr-bottombar button { display: flex; align-items: center; justify-content: center; gap: 6px; height: 40px; background: none; border: 0; border-bottom: 3px solid transparent; border-radius: 0; color: var(--ink); font: 700 13px/1 var(--f-body); cursor: pointer; }
.tr-bottombar button[aria-current] { border-bottom-color: var(--seal); }
.tr-ic { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: square; flex: none; }
.tr-scrim { position: fixed; inset: 0; z-index: 38; background: color-mix(in srgb, var(--ink) 45%, transparent); }
.tr-sheet { position: fixed; z-index: 39; left: 0; right: 0; bottom: 0; box-sizing: border-box; max-height: 85vh; overflow: auto; padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0px)); background: var(--paper); color: var(--ink); border-top: 2px solid var(--ink); }
.tr-sheet-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
.tr-sheet-t { margin: 0; font: 600 24px/1.2 var(--f-serif); }
.tr-sheet-head .tr-close { flex: none; min-width: 96px; min-height: 40px; padding: 0 20px; }
.tr-sheet .tr-rail .ol-ix { min-height: 44px; }
@media (min-width: 701px) { .tr-scrim, .tr-sheet { display: none; } }

"""
s = once(s, '/* ── phone ── */\n', OWN + '/* ── phone ── */\n')
wr(p, s)

# 4. the one existing test line that opened the old drawer
p = 'tracker/tests/ui.test.js'
s = rd(p)
s = once(s, """  await page.click('[data-act=drawer]'); await page.waitForTimeout(250);
  assert.ok(await page.locator('.side').evaluate((e) => e.getBoundingClientRect().left >= 0));
""", """  await page.click('[data-bar=index]'); await page.waitForTimeout(250);
  assert.ok(await page.locator('#tr-sheet').evaluate((e) => e.getBoundingClientRect().left >= 0 && !e.hidden));
""")
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly eight lines, in this order: ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/tracker.html`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-rail.test.js`, ` M tracker/tests/ui.test.js`.
2. `grep -c "drawer" tracker/src/app/ui.js tracker/src/app/tracker.css tracker/src/app/tracker.html tracker/tests/ui.test.js` -> four lines, each ending `:0`.
3. `grep -c "menu-btn" tracker/src/app/tracker.css tracker/src/app/tracker.html` -> two lines, each ending `:0`.
4. `grep -c 'data-bar=' tracker/src/app/tracker.html` -> `1` (the four items are on one line).
5. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js package.json tracker/command-center crafting .github .claude` -> no output.
6. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the eight lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 9` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 9` and `# fail 0`.
- [ ] Step 8 showed `# tests 61`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B2-04-bottom-bar.result.md`, in this format:
```
# Result: B2-04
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
1. `git add tracker/src/app/ui.js tracker/src/app/tracker.css tracker/src/app/tracker.html tracker/tests/tracker-rail.test.js tracker/tests/ui.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-04: bottom bar and Index sheet replace the phone's slide-in menu" -m "Brief: docs/tracker-move/vibe-jobs/B2-04-bottom-bar.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-04-bottom-bar.result.md && git commit -m "B2-04: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip steps 2 to 7 and commit steps 1 and 2, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-04: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the new tests fail 9 of 9 on the base build and pass 9 of 9 after; the other Tracker browser tests pass; the bar, the Index sheet and the Live sheet look right in pictures taken at 360 pixels; `tracker/src/core/save.js` is untouched.
