# B2-10: the strip of characters on top of the band (part 2b, plan jobs 10 and 11)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The separate bar of names on a phone becomes a strip on top of the band, at every width: each character's name and percent for the screen. One tap chooses the character. On a phone the strip stays at the top while the page scrolls. The Overview and the search page get the band and the strip too. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Jobs 10 and 11 of `docs/tracker-move/build-plan-2.md`, done together so that there is never a second bar. The owner decided that the strip stays pinned on phones.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `4b3104edb9f243416ea6b0a32c9f3d4aa013af37`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 4b3104edb9f243416ea6b0a32c9f3d4aa013af37 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `tracker/tests/ui.test.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-strip.test.js` and `docs/tracker-move/vibe-jobs/B2-10-strip.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has nine tests. On today's build all nine give `not ok`. After the change all nine pass. It takes about a minute. The patch also edits a few lines of `tracker/tests/ui.test.js` that looked for the old bar.
- The check C245 passes today and must still pass after the change.
- The eighteen Tracker browser test files give `# tests 151` and `# pass 151`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-strip.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-strip.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 9`, `# pass 0`, `# fail 9`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these five lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/ui.test.js`, `?? tracker/tests/tracker-strip.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-strip.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: nine `ok` lines, `# pass 9`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 151`, `# pass 151`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the eight lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-strip.test.js`
```js
'use strict';
// The strip of characters on top of the band (look B): every character's name and percent for the screen (the same figure
// as the column head), one tap or Enter chooses the character, and on a phone it stays at the top while the page scrolls.
// It is on the Overview, on lists and on the search page, not on Live. Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-strip.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

const NAMES = ['Alba Eveniunt', 'Brio Eveniunt', 'Cara Eveniunt', 'Dain Eveniunt', 'Edda Eveniunt', 'Faye Eveniunt', 'Gale Eveniunt', 'Hale Eveniunt'];
async function open(width, chars) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', String(chars));
  for (let i = 0; i < chars; i++) await page.fill('[data-name="' + i + '"]', NAMES[i]);
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const show = async (page, sid) => {
  await page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
  await page.waitForSelector('#page .er');
  await page.waitForTimeout(300);
};
const strip = (page) => page.evaluate(() => {
  const s = document.querySelector('#page #charbar'), band = document.querySelector('#page .tr-band');
  if (!s) return null;
  const box = s.getBoundingClientRect();
  const cells = [...s.querySelectorAll('button')].map((b) => {
    const r = b.getBoundingClientRect(), pc = b.querySelector('.tr-who-pct');
    return { id: b.dataset.solo, name: b.querySelector('.tr-who-name').textContent, pct: pc.textContent, pressed: b.getAttribute('aria-pressed') === 'true', label: b.getAttribute('aria-label'),
      height: r.height, inside: r.left >= box.left - 0.5 && r.right <= box.right + 0.5, clipped: pc.scrollWidth > pc.clientWidth + 1 };
  });
  const head = document.querySelector('#page .lr.lh');
  const heads = head ? [...head.querySelectorAll('.c')] : [];
  return {
    cells, heads: heads.map((c) => c.querySelector('.pc').textContent), marked: heads.map((c) => c.classList.contains('tr-colhead-on')),
    shownHeads: heads.filter((c) => getComputedStyle(c).display !== 'none').length,
    huge: band.querySelector('.tr-huge b').textContent, title: band.querySelector('h1').textContent, under: band.querySelector('.tr-huge small').textContent,
    height: box.height, top: box.top, overflow: s.scrollWidth - s.clientWidth, wide: document.documentElement.scrollWidth - window.innerWidth,
    old: document.querySelectorAll('.charbar, #page .p-head').length
  };
});
const chosen = (s) => s.cells.filter((c) => c.pressed).map((c) => c.id);
const saveText = (page) => page.evaluate(() => JSON.stringify(window.__tracker.ST));
const boxes = (page, c) => page.locator('#page .er .tk[data-c="' + c + '"]:not(.on):not(.na)');

test('on a computer every character has a name and percent above the band, and a click chooses whose figures it shows', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await show(page, 'mounts');
  for (let i = 0; i < 4; i++) await boxes(page, 'c2').first().click();
  await page.waitForTimeout(1200);
  let s = await strip(page);
  assert.deepEqual(s.cells.map((c) => c.name), NAMES.slice(0, 2));
  assert.deepEqual(s.cells.map((c) => c.pct), s.heads);
  assert.notEqual(s.cells[1].pct, s.cells[0].pct);
  assert.deepEqual(chosen(s), ['c1']);
  assert.ok(s.cells[1].label.startsWith('Brio Eveniunt, ') && s.cells[1].label.endsWith(' percent'), s.cells[1].label);
  assert.ok(s.cells.every((c) => c.height >= 36));
  assert.equal(s.old, 0, 'no separate bar and no old heading');
  const before = await saveText(page);
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(500);
  s = await strip(page);
  assert.deepEqual(chosen(s), ['c2']);
  assert.equal(s.huge, s.cells[1].pct);
  assert.equal(s.under, 'Brio Eveniunt, complete');
  assert.deepEqual(s.marked, [false, true], 'the chosen column head is marked');
  assert.equal(s.shownHeads, 2, 'both columns stay');
  assert.equal(await saveText(page), before, 'choosing writes nothing to the save');
  assert.equal(await page.evaluate(() => Object.values(localStorage).some((v) => v.includes('"solo":"c2"'))), true, 'the choice is kept on the device');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the keyboard chooses a character with Enter and stays on that button', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await show(page, 'mounts');
  await page.locator('#charbar button[data-solo="c2"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  assert.deepEqual(chosen(await strip(page)), ['c2']);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.solo || ''), 'c2');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a tick moves only that character in the strip, and the strip stays equal to the column heads', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await show(page, 'mounts');
  const before = await strip(page);
  for (let i = 0; i < 5; i++) await boxes(page, 'c2').first().click();
  await page.waitForTimeout(400);
  const after = await strip(page);
  assert.equal(after.cells[0].pct, before.cells[0].pct);
  assert.notEqual(after.cells[1].pct, before.cells[1].pct);
  assert.deepEqual(after.cells.map((c) => c.pct), after.heads);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the Overview has the strip and the band', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  const s = await strip(page);
  assert.equal(s.title, 'Overview');
  assert.equal(s.cells.length, 2);
  assert.equal(s.huge, s.cells[0].pct);
  assert.deepEqual(s.cells.map((c) => c.pct), s.heads);
  assert.equal(s.old, 0);
  assert.ok(await page.locator('#page .ov-table').count());
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the search page has them too, with the number of matches, and follows a tick', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page .gh');
  await page.waitForTimeout(600);
  await page.locator('#page .gh .c0').first().click();
  await page.waitForSelector('#page .er .tk');
  let s = await strip(page);
  assert.ok(s.title.includes('chocobo'), s.title);
  assert.equal(s.under, 'matching entries');
  assert.ok(Number(s.huge.replace(/[^0-9]/g, '')) > 20, s.huge);
  assert.deepEqual(s.cells.map((c) => c.pct), s.heads);
  const before = s;
  for (let i = 0; i < 3; i++) await boxes(page, 'c1').first().click();
  await page.waitForTimeout(400);
  s = await strip(page);
  assert.notEqual(s.cells[0].pct, before.cells[0].pct);
  assert.deepEqual(s.cells.map((c) => c.pct), s.heads);
  assert.equal(s.huge, before.huge);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone all eight cells are in view, the strip stays at the top while scrolling, and a tap keeps the place', async () => {
  const { ctx, page, errors } = await open(360, 8);
  await show(page, 'mounts');
  let s = await strip(page);
  assert.equal(s.cells.length, 8);
  assert.ok(s.cells.every((c) => c.inside && !c.clipped), 'every cell in view: ' + JSON.stringify(s.cells));
  assert.ok(s.overflow <= 0 && s.wide <= 0, 'nothing to scroll sideways');
  assert.ok(s.height <= 52, 'height ' + s.height);
  assert.ok(s.cells.every((c) => c.height >= 40));
  await page.evaluate(() => window.scrollTo(0, 3000));
  await page.waitForTimeout(300);
  s = await strip(page);
  assert.ok(Math.abs(s.top) <= 1, 'pinned at the top, at ' + s.top);
  const y = await page.evaluate(() => window.scrollY);
  await page.click('#charbar button[data-solo="c3"]');
  await page.waitForTimeout(500);
  s = await strip(page);
  assert.deepEqual(chosen(s), ['c3']);
  assert.equal(s.shownHeads, 1);
  assert.ok(Math.abs((await page.evaluate(() => window.scrollY)) - y) <= 2, 'the page did not jump');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a tap on a name while a level is being typed saves the level and chooses that character in one tap', async () => {
  const { ctx, page, errors } = await open(360, 2);
  await show(page, 'levels');
  const field = page.locator('#page .lvl[data-c="c1"]').first();
  const k = await field.getAttribute('data-k');
  await field.click();
  await page.keyboard.type('9');
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(700);
  assert.deepEqual(chosen(await strip(page)), ['c2']);
  assert.equal(await page.evaluate((key) => window.__tracker.ST.vals.c1[key], k), 9);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with one character the strip is plain text', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  await show(page, 'mounts');
  assert.equal(await page.locator('#charbar button').count(), 0);
  const text = await page.locator('#charbar').textContent();
  assert.ok(text.includes('Alba Eveniunt') && text.includes('%'), text);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a Live page has no strip', async () => {
  const { ctx, page, errors } = await open(360, 2);
  await page.evaluate(() => window.__tracker.setView('weather'));
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#charbar').count(), 0);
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
def span(s, a, b, new):
    assert s.count(a) == 1 and s.count(b) == 1, 'span not found: ' + a[:70]
    i = s.index(a)
    j = s.index(b)
    assert i < j
    return s[:i] + new + s[j:]

p = 'tracker/src/app/ui.js'
s = rd(p)

# the head of the chosen character's column is marked
s = once(s, """      return '<span class="c" title="' + esc(c.name) + (charStart(c) ? ' · ' + esc(charStart(c)) : '') + ': ' + d + ' of ' + n + '">""",
"""      var on = ST.chars.length > 1 && c.id === soloId();
      return '<span class="c' + (on ? ' tr-colhead-on' : '') + '"' + (on ? ' aria-current="true"' : '') + ' title="' + esc(c.name) + (charStart(c) ? ' · ' + esc(charStart(c)) : '') + ': ' + d + ' of ' + n + '">""")

s = once(s, """  function headRowHtml(t) { return '<div class="lr lh" id="lh"><span class="c0">' + (UI.view === 'sec' ? esc(SEC.get(UI.sec).t) : 'Entry') + '</span>'""",
"""  function headRowHtml(t) { return '<div class="lr lh" id="lh"><span class="c0">' + (UI.view === 'sec' ? esc(SEC.get(UI.sec).t) : UI.view === 'search' ? 'Matches' : 'Entry') + '</span>'""")

# a redraw keeps the keyboard on the strip button it was on
s = once(s, """  function render() {
    TALLY.clear();
""", """  function render() {
    var held = document.activeElement && document.activeElement.closest && document.activeElement.closest('#charbar');
    var heldId = held ? document.activeElement.dataset.solo : '';
    TALLY.clear();
""")
s = once(s, """    $('#page').style.setProperty('--n', ST.chars.length);
    applySolo();
""", """    $('#page').style.setProperty('--n', ST.chars.length);
    applySolo();
    var again = heldId && $('#charbar button[data-solo="' + heldId + '"]');
    if (again) again.focus({ preventScroll: true });
""")

# the separate bar goes; the strip is part of the page, above the band
s = span(s, """  // ── phone: one character at a time (owner's choice, 2026-11-10) ──""", """  var SOLO_MQ = window.matchMedia""",
"""  // ── one character at a time on a phone (owner's choice, 2026-11-10), chosen in the strip on top of the band ──
  // On a narrow screen the columns of eight characters overlapped, so the lists show the chosen character's column only.
  // On a wider screen every column stays and the choice says whose figures the band shows. It is kept on this device.
""")
s = span(s, """  function applySolo() {""", """  if (SOLO_MQ) { var soloChange""", """  function applySolo() {
    var on = soloOn();
    document.body.classList.toggle('solo', on);
    var i = ST.chars.findIndex(function (c) { return c.id === soloId(); });
    var st = $('#solo-style');
    if (!st) { st = document.createElement('style'); st.id = 'solo-style'; document.head.appendChild(st); }
    st.textContent = on ? 'body.solo .lr > .c:not(:nth-child(' + (i + 2) + ')){display:none}' : '';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#charbar button[data-solo]'); if (!b || (!SOLO_TEMP && b.dataset.solo === soloId())) return;
    SOLO_TEMP = null; UI.solo = b.dataset.solo; persist(); var y = window.scrollY; render(); window.scrollTo(0, y);
  });
""")

# the Overview gets the band
s = once(s, """    var h = '<div class="p-head"><span class="ttl"><h2>Overview</h2><p class="note">Each row is a folder of the menu; each column is a character. Click a row to open it.</p></span></div>';
""", """    var h = BAND_HTML;
""")
s = once(s, """    $('#page').innerHTML = h + '</div>';
  }
  function toolbarHtml() {""", """    $('#page').innerHTML = h + '</div>';
    fillBand();
  }
  function toolbarHtml() {""")

# one band for the Overview, a list and the search page, with the strip above it
s = span(s, """  // the band over a list: where it is""", """  function renderSection(sid) {""",
"""  // the strip and the band over the Overview, a list or the search page: where this is, how far the chosen character is,
  // every character's figure, and what the view shows
  var BAND_HTML = '<nav id="charbar" class="tr-who" aria-label="Characters"></nav><div class="ol-slab tr-band" id="band"></div>';
  var SEARCH = { keys: [], note: '' };
  function fillBand() {
    var el = $('#band'), who = $('#charbar');
    if (!el || !who) return;
    var id = soloId(), t, kick, title, view, huge = null, under = charName(id) + ', complete';
    if (UI.view === 'sec') {
      var sec = SEC.get(UI.sec), mo = menuOf(UI.sec);
      t = tallyOf([UI.sec]);
      kick = (mo[0] ? mo[0].t : '') + (mo[1] && mo[1].t !== (mo[0] && mo[0].t) ? ' › ' + mo[1].t : '');
      title = sec.t;
      view = UI.filter === 'missing' ? 'Showing missing entries.' : UI.filter === 'done' ? 'Showing done entries.' : 'Showing all entries.';
      if (!UI.showX) view += ' Not counted hidden.';
      if (UI.mode === 'na') view += ' Marking “does not apply”.';
      if (UI.find) view += ' Finding “' + UI.find + '”.';
    } else if (UI.view === 'search') {
      t = ET.tally(IDX, ST, SEARCH.keys);
      kick = 'Search everything';
      title = '“' + UI.q + '”';
      view = SEARCH.note;
      huge = SEARCH.keys.length.toLocaleString();
      under = 'matching entries';
    } else {
      t = tallyOf(IDX.sections.map(function (x) { return x.id; }));
      kick = 'Tracker';
      title = 'Overview';
      view = 'Each row is a folder of the menu. Click a row to open it.';
    }
    var done = t.done[id], n = t.totals[id], off = t.marked + t.total - n;
    var block = function (role, num, word) { return '<span class="ol-sb ' + role + '"><b>' + num.toLocaleString() + '</b><i>' + word + '</i></span>'; };
    el.innerHTML = '<div class="ol-sl-id"><span class="ol-kick">' + esc(kick) + '</span><h1>' + esc(title) + '</h1><span class="ol-sl-sub">' + esc(view) + '</span></div>' +
      '<div class="tr-huge"><b>' + (huge === null ? pctTxt(done, n) : huge) + '</b><small>' + esc(under) + '</small></div>' +
      '<div class="ol-sl-ans ol-blocks">' + block('ol-r-slab', done, 'Done') + block('ol-r-out', n - done, 'Missing') + block('ol-r-locked ol-hatch', off, 'Not counted') + '</div>';
    var one = ST.chars.length === 1, sig = ST.chars.map(function (c) { return c.id; }).join(' ');
    who.style.setProperty('--n', ST.chars.length);
    who.classList.toggle('tr-many', ST.chars.length >= 6);
    // the buttons are built once and then only filled in: leaving a level field redraws the figures between the press and
    // the release of a tap on a name, and a button replaced in that moment would lose the tap
    if (who.getAttribute('data-sig') !== sig) {
      var parts = '<span class="tr-who-name"></span><span class="tr-who-pct"></span>';
      who.innerHTML = ST.chars.map(function (c) { return one ? '<span class="tr-who-one">' + parts + '</span>' : '<button type="button" data-solo="' + c.id + '">' + parts + '</button>'; }).join('');
      who.setAttribute('data-sig', sig);
    }
    ST.chars.forEach(function (c, i) {
      var d = t.done[c.id], m = t.totals[c.id], me = c.id === id, cell = who.children[i];
      cell.querySelector('.tr-who-name').textContent = c.name;
      cell.querySelector('.tr-who-pct').textContent = ST.chars.length >= 6 ? (m ? Math.floor(100 * d / m) + '%' : '–') : pctTxt(d, m);
      if (one) return;
      cell.setAttribute('aria-pressed', String(me));
      cell.setAttribute('aria-label', c.name + ', ' + pctTxt(d, m).replace('%', '') + ' percent');
      cell.classList.toggle('on', me);
    });
    var on = who.querySelector('button.on');
    if (on && (on.offsetLeft < who.scrollLeft || on.offsetLeft + on.offsetWidth > who.scrollLeft + who.clientWidth)) who.scrollLeft = on.offsetLeft;
  }
""")

s = once(s, """    var h = '<div class="ol-slab tr-band" id="band"></div>' + (raw.note""", """    var h = BAND_HTML + (raw.note""")

# the search page gets the band, and its column heads now follow a tick
a = """    var h = '<div class="p-head"><span class="ttl"><span class="kick">Search</span>"""
b = """    h += '<div class="ledger" id="ledger" style="--n:' + ST.chars.length + ';--cw:' + cw() + 'px">' + '<div class="lr lh" id="lh"><span class="c0">Matches</span>' + headCells(ET.tally(IDX, ST, all)) + '</div>';
"""
s = span(s, a, b, """    SEARCH = { keys: all, note: total.toLocaleString() + ' match' + (total === 1 ? '' : 'es') + ' in ' + out.length + ' list' + (out.length === 1 ? '' : 's') + (total > 600 ? '; showing the first 60 per list' : '') + '.' };
    var h = BAND_HTML;
""")
s = once(s, b, """    h += '<div class="ledger" id="ledger" style="--n:' + ST.chars.length + ';--cw:' + cw() + 'px">' + headRowHtml(ET.tally(IDX, ST, all));
""")
s = once(s, """    if (!out.length) h += '<p class="empty">No entry has that name.</p>';
    $('#page').innerHTML = h + '</div>';
""", """    if (!out.length) h += '<p class="empty">No entry has that name.</p>';
    $('#page').innerHTML = h + '</div>';
    fillBand();
""")

s = once(s, """    if (lh && UI.view === 'sec') lh.outerHTML = headRowHtml(tallyOf([UI.sec]));
    if (UI.view === 'sec') fillBand();
""", """    if (lh && UI.view === 'sec') lh.outerHTML = headRowHtml(tallyOf([UI.sec]));
    if (lh && UI.view === 'search') lh.outerHTML = headRowHtml(ET.tally(IDX, ST, SEARCH.keys));
    if (UI.view === 'sec' || UI.view === 'search') fillBand();
""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p)
a = """.charbar { display: none; }
"""
b = """body.solo .lr { grid-template-columns: minmax(0, 1fr) var(--cw) !important; }"""
s = span(s, a, b, '')
s = s.rstrip() + """

/* ---- the strip of characters on top of the band (look B); on a phone it stays at the top while the page scrolls ---- */
.tr-who { position: relative; display: flex; gap: 8px; padding: 12px 24px 0; overflow-x: auto; overflow-y: hidden; background: var(--slab); color: var(--on-slab-2); }
.tr-who button, .tr-who-one { flex: none; box-sizing: border-box; display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 12px; border: 0; border-bottom: 3px solid transparent; border-radius: 0; background: none; color: var(--on-slab-2); font: 400 15px/1 var(--f-body); white-space: nowrap; cursor: pointer; }
.tr-who-one { padding: 0; color: var(--on-slab); font-weight: 600; cursor: default; }
.tr-who button[aria-pressed="true"] { color: var(--on-slab); font-weight: 600; border-bottom-color: var(--on-slab); }
.tr-who button:focus-visible { outline: 2px solid var(--on-slab); outline-offset: -2px; }
.tr-who-pct { font: 600 15px/1 var(--f-data); }
.lh .c.tr-colhead-on { box-shadow: inset 0 -2px 0 var(--ink); }
@media (max-width: 700px) {
  .tr-who { position: sticky; top: 0; z-index: 30; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 0; padding: 4px 8px; overflow: hidden; }
  .tr-who button { display: grid; align-content: center; justify-items: center; gap: 2px; min-width: 0; width: 100%; padding: 0 1px; }
  .tr-who-name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; line-height: 14px; }
  .tr-who-pct { line-height: 18px; }
  .tr-who.tr-many .tr-who-pct { font-size: 11px; }
}
"""
wr(p, s + chr(10))

p = 'tracker/tests/ui.test.js'
s = rd(p)
s = once(s, "page.locator('#charbar button').allTextContents()", "page.locator('#charbar .tr-who-name').allTextContents()")
a = "page.locator('#charbar button.on').textContent()"
assert s.count(a) == 3
s = s.replace(a, "page.locator('#charbar button.on .tr-who-name').textContent()")
s = once(s, "// a wide screen: no bar, every column", "// a wide screen: the strip stays, every column")
s = once(s, "assert.equal(await page.locator('#charbar button').count(), 0);", "assert.equal(await page.locator('#charbar button').count(), 8);")
s = once(s, "test('phone: one character at a time, picked from the names bar at the top; the computer keeps every column'", "test('phone: one character at a time, picked from the strip at the top; the computer keeps every column'")
wr(p, s)

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-band.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly eight lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/ui.test.js`, `?? tracker/tests/tracker-strip.test.js`.
2. `grep -c "var BAND_HTML" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-strip.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the eight lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 9` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 9` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 151`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-10-strip.result.md`, in this format:
```
# Result: B2-10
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/ui.test.js tracker/tests/tracker-strip.test.js`
2. `git commit -m "B2-10: the strip of characters on top of the band" -m "Brief: docs/tracker-move/vibe-jobs/B2-10-strip.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-10-strip.result.md && git commit -m "B2-10: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-10: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the nine new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
