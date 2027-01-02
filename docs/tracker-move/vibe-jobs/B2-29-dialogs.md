# B2-29: the other windows (part 2b, plan job 28)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The Tracker's other windows (level question, fill links, desktop-app import and its report, two copies disagree, unreadable save, move problem, and the notice on the old address) use the same shared parts: one main action each and tap sizes. The window for unreadable data stays open however it is dismissed. The shared saving code (`tracker/src/core/`) is not changed. Tests first. Six older test files are changed by the patch, because they found a button by its old look.

## 2. Why
Job 28 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `d1c4e273ba3646f161ed743dfc2d4a0cc310cdc0`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor d1c4e273ba3646f161ed743dfc2d4a0cc310cdc0 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, the six older test files `tracker/tests/tracker-review3.test.js`, `tracker/tests/tracker-review4.test.js`, `tracker/tests/tracker-review5.test.js`, `tracker/tests/tracker-review6.test.js`, `tracker/tests/tracker-review7.test.js`, `tracker/tests/ui.test.js` (only through the patch), and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-dialogs.test.js` and `docs/tracker-move/vibe-jobs/B2-29-dialogs.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file than those, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has four tests. On today's build all four give `not ok`. After the change all four pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The thirty-one Tracker browser test files give `# tests 223` and `# pass 223`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-dialogs.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-dialogs.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 4`, `# pass 0`, `# fail 4`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these ten lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-review3.test.js`, ` M tracker/tests/tracker-review4.test.js`, ` M tracker/tests/tracker-review5.test.js`, ` M tracker/tests/tracker-review6.test.js`, ` M tracker/tests/tracker-review7.test.js`, ` M tracker/tests/ui.test.js`, `?? tracker/tests/tracker-dialogs.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-dialogs.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: four `ok` lines, `# pass 4`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-search.test.js tests/tracker-states.test.js tests/tracker-inplace.test.js tests/tracker-names.test.js tests/tracker-heads.test.js tests/tracker-windows.test.js tests/tracker-settings.test.js tests/tracker-dialogs.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 223`, `# pass 223`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the thirteen lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-dialogs.test.js`
```js
'use strict';
// The Tracker's other windows in the shared parts (look B): a square sheet, one main action, tap sizes. The window for
// saved data that cannot be read has no Close button and cannot be dismissed. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-dialogs.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width) {
  const ctx = await browser.newContext({ viewport: { width, height: width > 700 ? 900 : 800 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (/^(file|blob|data):/.test(u)) return r.continue();
    if (u.indexOf('https://ffxivcollect.com/api/characters/') === 0) {
      const body = u.endsWith('/mounts/owned') ? '[{"id":1}]' : u.endsWith('/owned') ? '[]' : '{}';
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body });
    }
    return r.abort();
  });
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(6500);
  return { ctx, page, errors };
}
const settings = async (page, tab) => { await page.click('[data-act="settings"]'); await page.click('#dlg [data-tab="' + tab + '"]'); await page.waitForTimeout(250); };
// what every window must be: a square sheet with its title, one main action, no old parts, controls at tap size
async function sheet(page, width, title, what) {
  await page.waitForSelector('#dlg[open] .tr-sheet-t:has-text("' + title + '")');
  await page.waitForTimeout(250);
  const m = await page.evaluate(([min]) => {
    const d = document.querySelector('#dlg');
    const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    return {
      radius: getComputedStyle(d).borderTopLeftRadius,
      primary: [...d.querySelectorAll('.ol-btn-p')].map((b) => b.textContent),
      old: d.querySelectorAll('.btn, .seg2, h3').length,
      small: [...d.querySelectorAll('button, a[href], select, input:not([type=checkbox])')].filter(seen).filter((e) => e.getBoundingClientRect().height < min - 0.5).map((e) => e.textContent.trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)),
      side: d.scrollWidth - d.clientWidth
    };
  }, [width > 700 ? 36 : 40]);
  assert.equal(m.radius, '0px', what);
  assert.equal(m.primary.length, 1, what + ': ' + m.primary.join());
  assert.equal(m.old, 0, what + ' old parts');
  assert.deepEqual(m.small, [], what + ' at ' + width);
  assert.ok(m.side <= 0, what + ' scrolls sideways by ' + m.side);
  return m.primary[0];
}
const closed = (page) => page.waitForFunction(() => !document.querySelector('#dlg').open);

test('fill in what the ticks prove', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await page.evaluate(() => { const t = window.__tracker; const k = [...t.IDX.byKey].find(([x, h]) => h.e.n === 'The Ultimate Weapon' && x.startsWith('quests-msq-'))[0]; t.ST.ticks.c1[k] = 1; t.render(); });
    await settings(page, 'count');
    await page.click('#fill-links');
    assert.equal(await sheet(page, width, 'Fill in what your ticks prove', 'fill'), 'Tick them');
    await page.click('#dlg [data-close]');
    await closed(page);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a desktop-app import and its report', async () => {
  const save = { version: '1.0.5', 'starting-class': '', custom: {}, 'bookmarked-groups': [], 'bookmarked-tasks': [], overall: { character: { 'mount-guide': { 1: 'Y' } }, travel: { porters: { 'la-noscea': { 0: 'Y' } } } } };
  const file = path.join(os.tmpdir(), 'Sheet Hero (World) - FFXIV Completionist.json');
  fs.writeFileSync(file, JSON.stringify(save));
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await settings(page, 'data');
    await page.setInputFiles('#desk-files', file);
    assert.equal(await sheet(page, width, 'Import desktop-app saves', 'import'), 'Import');
    const pressed = () => page.$$eval('#dlg [data-im][aria-pressed="true"]', (a) => a.map((e) => e.dataset.im));
    assert.deepEqual(await pressed(), ['add']);
    await page.click('#dlg [data-im="replace"]');
    assert.deepEqual(await pressed(), ['replace']);
    await page.click('#do-import');
    assert.equal(await sheet(page, width, 'Import finished', 'report'), 'Done');
    await page.click('#dlg [data-close]');
    await closed(page);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a disagreement with FFXIV Collect: choices as one control, Apply as the main action, and a Close button', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await page.evaluate(() => { const t = window.__tracker; t.ST.chars[0].lodestone = '12345678'; const k = t.IDX.sections.find((s) => s.id === 'mounts').groups[0].keys.find((x) => (t.IDX.byKey.get(x).e.fc || t.IDX.byKey.get(x).e.i) !== 1); t.ST.ticks.c1[k] = 1; t.render(); });
    await settings(page, 'online');
    await page.click('#fc-now');
    assert.equal(await sheet(page, width, 'Online and this device disagree', 'disagreement'), 'Apply');
    assert.ok(await page.locator('#dlg .ol-seg [data-pick]').count() >= 2);
    const first = page.locator('#dlg [data-pick][data-v="remote"]').first();
    await first.click();
    assert.equal(await first.getAttribute('aria-pressed'), 'true');
    await page.click('#dlg .tr-sheet-head [data-close]');
    await closed(page);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('saved data that cannot be read: the download is the main action and the window cannot be dismissed', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('eveniunt-command-center', 1); r.onsuccess = () => { const t = r.result.transaction('save', 'readwrite'); const s = t.objectStore('save'); const g = s.get('main'); g.onsuccess = () => { const d = g.result; d.modules.tracker.ticks = 'broken'; s.put(d, 'main'); }; t.oncomplete = res; }; }));
    await page.reload();
    await page.waitForSelector('#dl-bad', { timeout: 30000 });
    assert.equal(await sheet(page, width, 'Saved data could not be read', 'rescue'), 'Download the unreadable data');
    assert.equal(await page.locator('#dlg [data-close]').count(), 0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.mouse.click(4, 4);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#dlg[open] #dl-bad').count(), 1, 'still there');
    // going on to set up characters and closing that window brings the rescue back, not a blank page
    await page.click('#go-on');
    await page.waitForSelector('#dlg[open] #nchars');
    await page.click('#dlg [data-close]');
    await page.waitForSelector('#dlg[open] #dl-bad');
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
# one frame for every window: a title, a Close button where the window has no other way out, and the body
s = once(s, """  function openDialog(html, bind) {""", """  function sheetHtml(title, body, close) {
    return '<div class="tr-sheet-head"><h2 class="tr-sheet-t">' + title + '</h2>' + (close ? '<button type="button" class="ol-btn-2 dlg-x" data-close>Close</button>' : '') + '</div><div class="tr-win tr-set">' + body + '</div>';
  }
  function openDialog(html, bind) {""")

# the browser closes a window on a second Escape even when the page refuses the first: the window for unreadable data comes back
s = once(s, """  function noCharsPage() {""", """  dlg.addEventListener('close', function () { if (!ST && ET.loadProblem && !dlg.open) loadProblemDialog(); });
  function noCharsPage() {""")

# which level should be kept
s = once(s, """openDialog('<h3>Which level should be kept?</h3><p class="help">' +""", """openDialog(sheetHtml('Which level should be kept?', '<p class="help">' +""")
s = once(s, """'<div class="row" style="margin-top:16px"><button type="button" class="btn" data-close>Keep ' + word(now) + '</button><button type="button" class="btn ghost" id="lvl-mine">Use ' + word(d.v) + '</button></div>', function () {""",
         """'<div class="row" style="margin-top:16px"><button type="button" class="ol-btn-p tr-keep" data-close>Keep ' + word(now) + '</button><button type="button" class="ol-btn-2" id="lvl-mine">Use ' + word(d.v) + '</button></div>'), function () {""")

# fill in what your ticks prove
s = once(s, """openDialog('<h3>Fill in what your ticks prove</h3><p class="help">' +""", """openDialog(sheetHtml('Fill in what your ticks prove', '<p class="help">' +""")
s = once(s, """(total ? '<button type="button" class="btn" id="do-fill">Tick them</button>' : '') + '<button type="button" class="btn ghost" data-close>' + (total ? 'Cancel' : 'Close') + '</button></div>', function (d) {""",
         """(total ? '<button type="button" class="ol-btn-p" id="do-fill">Tick them</button>' : '') + '<button type="button" class="' + (total ? 'ol-btn-q' : 'ol-btn-p') + '" data-close>' + (total ? 'Cancel' : 'Close') + '</button></div>'), function (d) {""")

# desktop-app import
s = once(s, """openDialog('<h3>Import desktop-app saves</h3><p class="help">""", """openDialog(sheetHtml('Import desktop-app saves', '<p class="help">""")
s = once(s, """'<div class="row" style="margin-top:6px"><span class="seg2" id="imode"><button type="button" class="on" data-im="add">Add</button><button type="button" data-im="replace">Replace</button></span>""",
         """'<div class="row" style="margin-top:6px"><span class="ol-seg" id="imode"><button type="button" class="on" aria-pressed="true" data-im="add">Add</button><button type="button" aria-pressed="false" data-im="replace">Replace</button></span>""")
s = once(s, """<button type="button" class="btn" id="do-import">Import</button><button type="button" class="btn ghost" data-close>Cancel</button></div>', function (d) {""",
         """<button type="button" class="ol-btn-p" id="do-import">Import</button><button type="button" class="ol-btn-q" data-close>Cancel</button></div>'), function (d) {""")
s = once(s, """x.classList.toggle('on', x === b); }); }; });
      $('#do-import', d)""", """x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); }; });
      $('#do-import', d)""")

# the import report
s = once(s, """openDialog('<h3>Import finished</h3>' + results.map(function (x) {""", """openDialog(sheetHtml('Import finished', results.map(function (x) {""")
s = once(s, """<button type="button" class="btn sm" id="dl-report">Download the full list</button></div>' : '') +""", """<button type="button" class="ol-btn-2" id="dl-report">Download the full list</button></div>' : '') +""")
s = once(s, """'<div class="row" style="margin-top:14px"><button type="button" class="btn" data-close>Done</button></div>', function (d) {
      var b = $('#dl-report', d)""", """'<div class="row" style="margin-top:14px"><button type="button" class="ol-btn-p" data-close>Done</button></div>'), function (d) {
      var b = $('#dl-report', d)""")

# two copies disagree
s = once(s, """openDialog('<h3>' + esc(title) + '</h3><p class="help">' + esc(help) + '</p><div class="row"><button type="button" class="btn sm" data-all="remote">' + esc(otherLabel) + ' is right for all</button><button type="button" class="btn sm" data-all="local">""",
         """openDialog(sheetHtml(esc(title), '<p class="help">' + esc(help) + '</p><div class="row"><button type="button" class="ol-btn-2" data-all="remote">' + esc(otherLabel) + ' is right for all</button><button type="button" class="ol-btn-2" data-all="local">""")
a = s.index("""'</small></span><span class="seg2"><button""")
b = s.index("""}).join('') + '</div><div class="row" style="margin-top:14px"><button type="button" class="btn" id="apply">Apply</button></div>', function (d) {""", a)
part = s[a:b]
part = once(part, 'class="seg2"', 'class="ol-seg"')
part = once(part, """data-v="remote" class="' + (choice[it.id] === 'remote' ? 'on' : '') + '">""", """data-v="remote" aria-pressed="' + (choice[it.id] === 'remote') + '" class="' + (choice[it.id] === 'remote' ? 'on' : '') + '">""")
part = once(part, """data-v="local" class="' + (choice[it.id] === 'local' ? 'on' : '') + '">""", """data-v="local" aria-pressed="' + (choice[it.id] === 'local') + '" class="' + (choice[it.id] === 'local' ? 'on' : '') + '">""")
s = s[:a] + part + s[b:]
s = once(s, """<button type="button" class="btn" id="apply">Apply</button></div>', function (d) {""", """<button type="button" class="ol-btn-p" id="apply">Apply</button></div>', true), function (d) {""")
s = once(s, """x.classList.toggle('on', x === b); }); }; });
        $('#apply', d)""", """x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); }; });
        $('#apply', d)""")

# saved data that cannot be read: no Close button, on purpose
s = once(s, """openDialog('<h3>Saved data could not be read</h3><p class="help">""", """openDialog(sheetHtml('Saved data could not be read', '<p class="help">""")
s = once(s, """'<div class="row"><button type="button" class="btn" id="dl-bad">Download the unreadable data</button><button type="button" class="btn ghost" id="go-on">Continue</button></div>', function (d) {""",
         """'<div class="row"><button type="button" class="ol-btn-p" id="dl-bad">Download the unreadable data</button><button type="button" class="ol-btn-2" id="go-on">Continue</button></div>'), function (d) {""")

# the save could not be moved
s = once(s, """openDialog('<h3>Your save could not be moved safely</h3><p class="help">""", """openDialog(sheetHtml('Your save could not be moved safely', '<p class="help">""")
s = once(s, """'<div class="row"><button type="button" class="btn" id="mp-backup">Save a backup file</button><button type="button" class="btn ghost" id="mp-close">Continue</button></div>', function (d) {""",
         """'<div class="row"><button type="button" class="ol-btn-p" id="mp-backup">Save a backup file</button><button type="button" class="ol-btn-2" id="mp-close">Continue</button></div>'), function (d) {""")

# the notice on the old address
s = once(s, """<a class="btn sm" href="' + esc(home) + '">Open the Command Center</a><button type="button" class="btn sm ghost" data-handover-ok="1">Got it</button>""",
         """<a class="ol-btn-2" href="' + esc(home) + '">Open the Command Center</a><button type="button" class="ol-btn-q" data-handover-ok="1">Got it</button>""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- the other windows (look B): the same sheet; lists inside them scroll, choices are one control ---- */
.tr-set .report { margin: 0; }
.tr-set .conf .ol-seg { flex-wrap: wrap; }
.tr-set .ol-seg button { min-height: 40px; }
.tr-set label.check { display: flex; align-items: center; gap: 8px; min-height: 40px; }
.handover a.ol-btn-2 { text-decoration: none; }
@media (max-width: 700px) {
  .tr-set .conf, .tr-set .files .f { grid-template-columns: minmax(0, 1fr); }
}
"""
wr(p, s + chr(10))

# the older checks that found a window's button by its old look
for p in ('tracker/tests/tracker-review3.test.js', 'tracker/tests/tracker-review4.test.js', 'tracker/tests/tracker-review5.test.js', 'tracker/tests/tracker-review6.test.js', 'tracker/tests/tracker-review7.test.js'):
    s = rd(p)
    assert "[data-close].btn" in s, p
    wr(p, s.replace("[data-close].btn", "[data-close].tr-keep"))
p = 'tracker/tests/ui.test.js'
s = rd(p)
s = once(s, "'[data-handover] a.btn'", "'[data-handover] a.ol-btn-2'")
wr(p, s)

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-settings.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-settings.test.js tests/tracker-dialogs.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly thirteen lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-review3.test.js`, ` M tracker/tests/tracker-review4.test.js`, ` M tracker/tests/tracker-review5.test.js`, ` M tracker/tests/tracker-review6.test.js`, ` M tracker/tests/tracker-review7.test.js`, ` M tracker/tests/ui.test.js`, `?? tracker/tests/tracker-dialogs.test.js`.
2. `grep -c "function sheetHtml" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-dialogs.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the thirteen lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 4` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 4` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 223`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-29-dialogs.result.md`, in this format:
```
# Result: B2-29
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-review3.test.js tracker/tests/tracker-review4.test.js tracker/tests/tracker-review5.test.js tracker/tests/tracker-review6.test.js tracker/tests/tracker-review7.test.js tracker/tests/ui.test.js tracker/tests/tracker-dialogs.test.js`
2. `git commit -m "B2-29: the other windows" -m "Brief: docs/tracker-move/vibe-jobs/B2-29-dialogs.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-29-dialogs.result.md && git commit -m "B2-29: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-29: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the four new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
