# B2-16: the Overview rows (part 2b, plan job 18)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The Overview shows the five menus as numbered chapters. Each folder is one row with a dotted leader, one percent per character and the same state colours as a list row. The "Everything" row and the small meter bars go (the strip and the band already give the totals); achievement points stay. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 18 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `f1bc370c818ef0e628d884b68d2544250c93dbd3`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor f1bc370c818ef0e628d884b68d2544250c93dbd3 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-overview.test.js` and `docs/tracker-move/vibe-jobs/B2-16-overview.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has six tests. On today's build all six give `not ok`. After the change all six pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The twenty-two Tracker browser test files give `# tests 186` and `# pass 186`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-overview.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-overview.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 6`, `# pass 0`, `# fail 6`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-overview.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-overview.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: six `ok` lines, `# pass 6`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 186`, `# pass 186`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-overview.test.js`
```js
'use strict';
// The Overview (look B): the five menus as numbered chapters, one row per folder with a dotted leader and one percent
// per character, the same row states as in a list. Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-overview.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, chars) {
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
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const folders = (page) => page.evaluate(() => [...document.querySelectorAll('.ov-table .fr[data-act="sec"]')].map((r) => {
  const box = (e) => e.getBoundingClientRect();
  const name = r.querySelector('.tr-name'), lead = r.querySelector('.tr-lead'), figs = [...r.querySelectorAll(':scope > .c')].filter((f) => box(f).width > 0);
  return { name: name && name.textContent, nameBottom: name && box(name).bottom, nameRight: name && box(name).right,
    lead: !!lead && box(lead).width > 10 && getComputedStyle(lead).display !== 'none',
    figs: figs.map((f) => f.textContent), figTop: box(figs[0]).top, figLeft: box(figs[0]).left, figRight: box(figs[figs.length - 1]).right,
    h: Math.round(box(r).height), roles: ['ol-r-slab', 'ol-r-out', 'ol-r-locked'].filter((x) => r.classList.contains(x)).join() };
}));

test('the five menus are numbered chapters, all open, and the Everything row and the meter bars are gone', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  const chapters = await page.evaluate(() => [...document.querySelectorAll('.ov-table .ol-chap')].map((c) => c.querySelector('.ol-num').textContent + ' ' + c.querySelector('h2').textContent));
  const menus = await page.evaluate(() => window.__tracker.MENUS.map((m) => m.t));
  assert.deepEqual(chapters, ['I', 'II', 'III', 'IV', 'V'].map((n, i) => n + ' ' + menus[i]));
  assert.equal(await page.locator('#page .meter').count(), 0);
  assert.equal(await page.locator('#page .tot-row').count(), 0);
  assert.equal(await page.locator('#page .ach-pts .c').count(), 2, 'achievement points are still shown');
  assert.ok((await page.locator('#page .ach-pts').textContent()).includes('Achievement points'));
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('main h2, #page h2')].filter((h) => !h.closest('.ol-chap')).length), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a computer a folder row is 44 to 64 px: its name, a dotted leader, one percent per character', async () => {
  for (const [width, chars] of [[1440, 2], [701, 8]]) {
    const { ctx, page, errors } = await open(width, chars);
    const rows = await folders(page);
    assert.ok(rows.length >= 15);
    for (const r of rows) {
      assert.ok(r.name && r.figs.length === chars && r.figs.every((f) => f.endsWith('%')), JSON.stringify(r));
      assert.ok(r.h >= 44 && r.h <= 64, r.name + ' ' + r.h);
      assert.ok(r.nameRight <= r.figLeft + 1, 'name clear of the figures: ' + r.name);
      assert.equal(r.roles, 'ol-r-out', r.name);
    }
    if (width === 1440) assert.ok(rows.every((r) => r.lead), 'leaders');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a folder that every character has finished is done, and only then', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  const tickFolder = (chars) => page.evaluate((cs) => {
    const t = window.__tracker, f = t.MENUS[t.MENUS.length - 1].folders[0];
    f.secs.forEach((id) => t.IDX.sections.find((s) => s.id === id).groups.forEach((g) => g.keys.forEach((k) => cs.forEach((c) => { t.ST.ticks[c][k] = 1; }))));
    t.setView('home');
    return f.t;
  }, chars);
  const name = await tickFolder(['c1']);
  await page.waitForTimeout(300);
  let row = (await folders(page)).find((r) => r.name === name);
  assert.equal(row.figs[0], '100%');
  assert.equal(row.roles, 'ol-r-out', 'one of two is still missing');
  await tickFolder(['c1', 'c2']);
  await page.waitForTimeout(300);
  row = (await folders(page)).find((r) => r.name === name);
  assert.equal(row.roles, 'ol-r-slab');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a folder row opens its list with a click and with Enter', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  assert.equal(await page.locator('.ov-table .fr.tr-row .tr-lead').count(), await page.locator('.ov-table .fr[data-act="sec"]').count());
  for (const how of ['click', 'Enter']) {
    const row = page.locator('.ov-table .fr[data-act="sec"]').nth(1);
    const id = await row.getAttribute('data-id');
    if (how === 'click') await row.click();
    else { await row.focus(); await page.keyboard.press('Enter'); }
    await page.waitForSelector('#ledger');
    assert.ok(page.url().includes(id), page.url() + ' ' + id);
    await page.evaluate(() => window.__tracker.setView('home'));
    await page.waitForSelector('.ov-table');
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone the percent is under the name, without a leader or a column head, and follows the chosen character', async () => {
  const { ctx, page, errors } = await open(360, 2);
  let rows = await folders(page);
  for (const r of rows) {
    assert.ok(r.name && r.figs.length === 1 && !r.lead, JSON.stringify(r));
    assert.ok(r.figTop >= r.nameBottom - 1, 'under the name: ' + r.name);
    assert.ok(r.h >= 48 && r.h <= 96, r.name + ' ' + r.h);
  }
  assert.ok(!(await page.locator('.ov-table .lh').isVisible()));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.evaluate(() => {
    const t = window.__tracker, f = t.MENUS[0].folders[0];
    f.secs.forEach((id) => t.IDX.sections.find((s) => s.id === id).groups.forEach((g) => g.keys.forEach((k) => { t.ST.ticks.c2[k] = 1; })));
  });
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(500);
  rows = await folders(page);
  assert.equal(rows[0].figs[0], '100%');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('eight finished figures in a narrow window do not touch, and the column head pins at the very top', async () => {
  const { ctx, page, errors } = await open(701, 8);
  await page.evaluate(() => {
    const t = window.__tracker, f = t.MENUS[0].folders[0];
    f.secs.forEach((id) => t.IDX.sections.find((s) => s.id === id).groups.forEach((g) => g.keys.forEach((k) => t.ST.chars.forEach((c) => { t.ST.ticks[c.id][k] = 1; }))));
    t.setView('home');
  });
  await page.waitForTimeout(300);
  const gaps = await page.evaluate(() => {
    const cells = [...document.querySelector('.ov-table .fr').querySelectorAll(':scope > .c')].map((c) => { const r = document.createRange(); r.selectNodeContents(c); const b = r.getBoundingClientRect(); return [b.left, b.right, c.textContent]; });
    return cells.slice(1).map((c, i) => [Math.round(c[0] - cells[i][1]), c[2]]);
  });
  assert.equal(gaps.length, 7);
  assert.ok(gaps.every((g) => g[0] >= 4 && g[1] === '100%'), JSON.stringify(gaps));
  await page.evaluate(() => window.scrollTo(0, 1400));
  await page.waitForTimeout(400);
  const top = await page.evaluate(() => Math.round(document.querySelector('.ov-table .lh').getBoundingClientRect().top));
  assert.ok(Math.abs(top) <= 1, 'pinned at ' + top);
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
i = s.index('  function renderHome() {')
j = s.index('  // List options: which list has its panel open', i)
h = s[i:j]
h = once(h, """return '<span class="c' + (full ? ' full' : '') + '" title="' + esc(c.name) + ': ' + d + ' of ' + n + '">' + pctTxt(d, n) + '<span class="meter"><i style="width:' + ET.percent(d, n) + '%"></i></span></""", """return '<span class="c' + (full ? ' full' : '') + '" title="' + esc(c.name) + ': ' + d + ' of ' + n + '">' + pctTxt(d, n) + '</""")
h = once(h, """    var h = BAND_HTML;
""", """    // a folder's state: done when every character has all of it, missing otherwise
    var role = function (t) {
      if (!ST.chars.some(function (c) { return t.totals[c.id]; })) return 'ol-r-locked ol-hatch';
      return ST.chars.every(function (c) { return t.done[c.id] === t.totals[c.id]; }) ? 'ol-r-slab' : 'ol-r-out';
    };
    var named = function (text) { return '<span class="c0"><span class="tr-name">' + esc(text) + '</span><span class="tr-lead" aria-hidden="true"></span></span>'; };
    var h = BAND_HTML;
""")
k = h.index("""    h += '<div class="lr fr tot-row">""")
l = h.index('    // achievement points:', k)
h = h[:k] + h[l:]
k = h.index("""    h += '<div class="lr fr ach-pts">""")
l = h.index("    $('#page').innerHTML", k)
points = h[k:l]
h = h[:k] + """    MENUS.forEach(function (m, mi) {
      h += '<section class="ov-chap"><div class="ol-chap"><span class="ol-num" aria-hidden="true">' + roman(mi + 1) + '</span><h2>' + esc(m.t) + '</h2></div><div class="tr-ledger ov-ledger">';
      m.folders.forEach(function (f) {
        var t = tallyOf(f.secs);
        h += '<div class="lr fr tr-row ' + role(t) + '" data-act="sec" data-id="' + f.secs[0] + '" role="link" tabindex="0">' + named(f.t) + cells(t) + '</div>';
      });
      h += '</div></section>';
    });
    h += '<div class="tr-ledger ov-ledger ov-pts"><div class="lr tr-row ach-pts">' + named('Achievement points') + ST.chars.map(function (c) { return '<span class="c" title="' + esc(c.name) + ': ' + ptsBy[c.id].toLocaleString() + ' of ' + ptsAll.toLocaleString() + ' achievement points">' + ptsBy[c.id].toLocaleString() + '</span>'; }).join('') + '</div></div>';
""" + h[l:]
s = s[:i] + h + s[j:]
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p)
i = s.index('.ov-table .lr { min-height: 38px; }')
j = s.index('.meter i { display: block;', i)
j = s.index(chr(10), j) + 1
s = s[:i] + s[j:]
s = once(s, '.ov-table { margin-top: 8px; border-top: 1px solid var(--rule); }', '.ov-table { margin-top: 8px; }')
s = s.rstrip()
s += """

/* ---- the Overview (look B): menus as chapters, one row per folder with a leader and a percent per character ---- */
.ov-chap { margin-top: 16px; }
.ov-table .lh { top: 0; }
.ov-ledger { border-top: 2px solid var(--ink); border-bottom: 2px solid var(--ink); }
.ov-chap .ov-ledger { border-top: 0; }
.ov-pts { margin-top: 16px; }
.ov-table .lr.tr-row { min-height: 44px; }
.ov-table .lr.tr-row + .lr.tr-row { border-top: 1px dashed var(--rule); }
.ov-table .fr { cursor: pointer; background-image: linear-gradient(var(--f), var(--f)); background-size: 4px 100%; background-repeat: no-repeat; }
.ov-table .fr.ol-r-locked { background-image: var(--hazard); }
.ov-table .fr:hover { background-color: var(--paper-2); }
.ov-table .tr-row .c0 { display: flex; align-items: center; gap: 6px; min-width: 0; padding: 4px 8px 4px 12px; }
.ov-table .tr-row .tr-name { font: 400 15px/1.3 var(--f-body); overflow-wrap: anywhere; }
.ov-table .tr-lead { flex: 1 1 0; min-width: 0; height: 14px; background: var(--leader); }
.ov-table .tr-row .c { font: 600 17px/1 var(--f-data); color: var(--ink); }
.ov-table .tr-row .c.full { font-weight: 800; text-decoration: underline 2px var(--ink); text-underline-offset: 4px; }
@media (max-width: 1100px) {
  .ov-table .tr-row .c { font-size: 13px; }
  .ov-table .tr-row .tr-name { font-size: 14px; line-height: 1.2; }
  .ov-table .tr-row .c0 { padding-top: 2px; padding-bottom: 2px; }
}
@media (max-width: 700px) {
  .ov-table .lh { display: none; }
  .ov-table .lr.tr-row { grid-template-columns: minmax(0, 1fr) !important; min-height: 48px; padding: 4px 0; }
  .ov-table .tr-row .c0 { padding-top: 0; padding-bottom: 0; }
  .ov-table .tr-lead { display: none; }
  .ov-table .lr.tr-row > .c { justify-items: start; min-height: 0; padding: 2px 8px 0 12px; }
}
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-tools.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-overview.test.js`.
2. `grep -c "ov-chap" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-overview.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 6` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 6` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 186`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-16-overview.result.md`, in this format:
```
# Result: B2-16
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-overview.test.js`
2. `git commit -m "B2-16: the Overview rows" -m "Brief: docs/tracker-move/vibe-jobs/B2-16-overview.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-16-overview.result.md && git commit -m "B2-16: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-16: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the six new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
