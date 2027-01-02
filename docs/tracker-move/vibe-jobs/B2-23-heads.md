# B2-23: a column head in each chapter (part 2b, review job 2 of 2)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Each open chapter, on a list, the search page and the Overview, has its own column head, which stays in view while the chapter is read. A phone shows none: its chapter heads name the column, by number when names would look alike, and show the name whole. The shared saving code (`tracker/src/core/`) is not changed. Tests first. Three older test files are changed by the patch, because the place they looked at has moved.

## 2. Why
The owner's review of the four screens beside the approved pictures.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `9a290f3b3fd66a8c4b6754be441800e42f52a621`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 9a290f3b3fd66a8c4b6754be441800e42f52a621 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, the three older test files `tracker/tests/tracker-chapters.test.js`, `tracker/tests/tracker-overview.test.js`, `tracker/tests/tracker-strip.test.js` (only through the patch), and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-heads.test.js` and `docs/tracker-move/vibe-jobs/B2-23-heads.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file than those, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has five tests. On today's build all five give `not ok`. After the change all five pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The twenty-eight Tracker browser test files give `# tests 215` and `# pass 215`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-heads.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-heads.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 5`, `# pass 0`, `# fail 5`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these seven lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-chapters.test.js`, ` M tracker/tests/tracker-overview.test.js`, ` M tracker/tests/tracker-strip.test.js`, `?? tracker/tests/tracker-heads.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-heads.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: five `ok` lines, `# pass 5`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-search.test.js tests/tracker-states.test.js tests/tracker-inplace.test.js tests/tracker-names.test.js tests/tracker-heads.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 215`, `# pass 215`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the ten lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-heads.test.js`
```js
'use strict';
// The column head inside each chapter (look B, as approved): every open chapter says which column is whose, it stays in
// view while the chapter is read, and a phone shows none. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-heads.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, sid) {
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
  if (sid) {
    await page.evaluate((s) => window.__tracker.setView('sec', s), sid);
    await page.waitForSelector('#ledger .gh');
    await page.waitForTimeout(400);
  }
  return { ctx, page, errors };
}
const fold = async (page, i) => { await page.locator('#ledger .gh [data-fold]').nth(i).click(); await page.waitForTimeout(400); };
// each chapter: open or closed, how many column heads it holds, and whether the head sits between it and its first row
const chapters = (page) => page.evaluate(() => [...document.querySelectorAll('#ledger .lgroup')].map((g) => {
  const h = g.querySelector('.lh'), r = g.querySelector('.er');
  return { open: !g.classList.contains('folded'), heads: g.querySelectorAll('.lh').length, placed: !!h && !!r && !!(g.querySelector('.gh').compareDocumentPosition(h) & 4) && !!(h.compareDocumentPosition(r) & 4) };
}));
const seen = (page) => page.evaluate(() => [...document.querySelectorAll('#page .lh')].filter((h) => h.getBoundingClientRect().height > 0).length);

test('each open chapter has its own column head above its rows; a closed one has none', async () => {
  const { ctx, page, errors } = await open(1440, 'mounts');
  await fold(page, 0);
  await fold(page, 2);
  const c = await chapters(page);
  assert.ok(c.every((x) => (x.open ? x.heads === 1 && x.placed : x.heads === 0)), JSON.stringify(c.slice(0, 4)));
  assert.equal(await seen(page), 2);
  assert.deepEqual(await page.$$eval('#ledger .lh .c0', (a) => a.map((e) => e.textContent)), ['Entry', 'Entry']);
  assert.equal(await page.locator('#ledger > .lh').count(), 0, 'nothing left at the top');
  const off = await page.evaluate(() => [...document.querySelectorAll('#ledger .lgroup:not(.folded)')].map((g) => {
    const mid = (e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; };
    const a = [...g.querySelectorAll('.lh .c')].map(mid), b = [...g.querySelectorAll('.gh > .c')].map(mid);
    return Math.max(...a.map((x, i) => Math.abs(x - b[i])));
  }));
  assert.ok(off.every((x) => x <= 1), 'names over their counts: ' + off);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with every chapter closed, one head stays at the top, and moves in when one is opened', async () => {
  const { ctx, page, errors } = await open(1440, 'mounts');
  assert.equal(await page.locator('#ledger > .lh').count(), 1);
  assert.equal(await seen(page), 1);
  await fold(page, 1);
  assert.equal(await page.locator('#ledger > .lh').count(), 0);
  assert.equal((await chapters(page))[1].heads, 1);
  await fold(page, 1);
  assert.equal(await page.locator('#ledger > .lh').count(), 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the head stays under the toolbar while its chapter is read, and follows a tick', async () => {
  const { ctx, page, errors } = await open(1440, 'mounts');
  await fold(page, 0);
  await fold(page, 1);
  await page.locator('#ledger .lgroup').nth(1).locator('.er').nth(20).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(600);
  const at = await page.evaluate(() => {
    const bar = document.querySelector('.bar.tr-tools').getBoundingClientRect().bottom;
    const h = document.querySelectorAll('#ledger .lgroup')[1].querySelector('.lh').getBoundingClientRect();
    return { gap: Math.round(h.top - bar), top: Math.round(h.top) };
  });
  assert.ok(Math.abs(at.gap) <= 2, JSON.stringify(at));
  const percent = () => page.$$eval('#ledger .lh', (a) => a.map((h) => h.querySelector('.c .pc').textContent));
  const before = await percent();
  await page.locator('#ledger .lgroup').nth(1).locator('.gh [data-gc="c1"]').evaluate((b) => b.click());
  await page.waitForTimeout(500);
  const after = await percent();
  assert.equal(after.length, 2);
  assert.ok(after.every((p) => p !== before[0] && p === after[0]), before + ' -> ' + after);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the Overview and the search page have a head in each chapter', async () => {
  const { ctx, page, errors } = await open(1440);
  const o = await page.evaluate(() => [...document.querySelectorAll('.ov-table .ov-chap')].map((s) => [s.querySelectorAll('.lh').length, (s.querySelector('.lh .c0') || {}).textContent]));
  assert.ok(o.length >= 3 && o.every((x) => x[0] === 1 && x[1] === 'Entry'), JSON.stringify(o));
  assert.equal(await page.locator('.ov-table > .lh').count(), 0);
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page h1:has-text("chocobo")');
  await page.waitForTimeout(500);
  const c = await chapters(page);
  assert.ok(c.length > 3 && c.every((x) => (x.open ? x.heads === 1 && x.placed : x.heads === 0)), JSON.stringify(c.slice(0, 5)));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a phone shows no column head: each chapter says the name itself', async () => {
  const { ctx, page, errors } = await open(360);
  assert.equal(await seen(page), 0);
  await page.evaluate(() => window.__tracker.setView('sec', 'mounts'));
  await page.waitForSelector('#ledger .gh');
  assert.equal(await seen(page), 0, 'with every chapter closed');
  await fold(page, 0);
  assert.equal(await seen(page), 0);
  assert.ok(await page.locator('#ledger .gh .tr-colname').first().isVisible());
  await page.evaluate(() => { const t = window.__tracker; t.ST.chars[0].name = 'Tamsin Reed'; t.ST.chars[1].name = 'Joss Marlowe'; t.setView('sec', 'mounts'); });
  await page.waitForSelector('#ledger .gh');
  await page.waitForTimeout(400);
  const head = await page.evaluate(() => { const g = document.querySelector('#ledger .gh'), n = g.querySelector('.tr-colname'), t = g.querySelector('.t'); return { name: n.textContent, cut: n.scrollWidth > n.clientWidth, lines: Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)), title: t.textContent }; });
  assert.deepEqual(head, { name: 'Tamsin', cut: false, lines: 1, title: 'A Realm Reborn' });
  await page.click('[data-bar="search"]');
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page h1:has-text("chocobo")');
  await page.waitForTimeout(500);
  assert.equal(await seen(page), 0);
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
s = once(s, """  function headRowHtml(t) { return '<div class="lr lh" id="lh"><span class="c0">' + (UI.view === 'sec' ? esc(SEC.get(UI.sec).t) : UI.view === 'search' ? 'Matches' : 'Entry') + '</span>' + headCells(t) + '</div>'; }""", """  function headRowHtml(t) { return '<div class="lr lh"><span class="c0">Entry</span>' + headCells(t) + '</div>'; }
  // the column head sits in each open chapter; with every chapter closed one stays at the top, to name the counts
  function placeHeads(t) {
    var led = $('#ledger');
    if (!led) return;
    $$('.lh', led).forEach(function (h) { h.remove(); });
    var html = headRowHtml(t);
    var rows = $$('.lgroup:not(.folded)', led).map(function (g) { return $('.er', g); }).filter(Boolean);
    if (!rows.length) led.insertAdjacentHTML('afterbegin', html);
    else rows.forEach(function (r) { r.insertAdjacentHTML('beforebegin', html); });
    var top = $('.lh', led); if (top) top.id = 'lh';
  }""")
s = once(s, """    var h = headRowHtml(tallyOf([sid]));
    var layered""", """    var h = '';
    var layered""")
s = once(s, """    $('#ledger').innerHTML = h;
    fillBand();""", """    $('#ledger').innerHTML = h;
    placeHeads(tallyOf([sid]));
    fillBand();""")
s = once(s, """'px">' + headRowHtml(ET.tally(IDX, ST, all));""", """'px">';""")
s = once(s, """    $('#page').innerHTML = h + '</div>';
    fillBand();
  }

  // ── updating after a change""", """    $('#page').innerHTML = h + '</div>';
    placeHeads(ET.tally(IDX, ST, all));
    fillBand();
  }

  // ── updating after a change""")
s = once(s, """    var lh = $('#lh');
    if (lh && UI.view === 'sec') lh.outerHTML = headRowHtml(tallyOf([UI.sec]));
    if (lh && UI.view === 'search') lh.outerHTML = headRowHtml(ET.tally(IDX, ST, SEARCH.keys));""", """    if (UI.view === 'sec') placeHeads(tallyOf([UI.sec]));
    if (UI.view === 'search') placeHeads(ET.tally(IDX, ST, SEARCH.keys));""")
# the Overview: one head under each menu chapter
s = once(s, """'px"><div class="lr lh"><span class="c0">Folder</span>' + headCells(tAll) + '</div>';""", """'px">';""")
s = once(s, """whoHtml() + '</div><div class="tr-ledger""", """whoHtml() + '</div>' + headRowHtml(tAll) + '<div class="tr-ledger""")
# a phone's chapter head names the column, so it follows the same rule as the strip: too-alike names show as numbers
s = once(s, """return '<span class="tr-colname" aria-hidden="true">' + esc(shared ? me.name : first(me)) + '</span>';""", """var name = shared ? me.name : first(me);
    return '<span class="tr-colname" aria-hidden="true" data-name="' + esc(name) + '">' + esc(name) + '</span>';""")
s = once(s, """      el.textContent = number[n] ? String(n + 1) : colName(ST.chars[n]);
    });""", """      el.textContent = number[n] ? String(n + 1) : colName(ST.chars[n]);
    });
    var id = soloId(), me = ST.chars.findIndex(function (c) { return c.id === id; });
    [].forEach.call(document.querySelectorAll('#page .tr-colname'), function (el) {
      var want = number[me] ? String(me + 1) : el.getAttribute('data-name');
      if (el.textContent !== want) el.textContent = want;
    });""")
wr(p, s)

# the older checks that looked for a column head on a phone, or for one head at the top of the Overview
p = 'tracker/tests/tracker-chapters.test.js'
s = rd(p)
s = once(s, """.filter((c) => getComputedStyle(c).display !== 'none').map((c) => { const r""", """.filter((c) => c.getBoundingClientRect().width > 0).map((c) => { const r""")
s = once(s, """aligned: counts.length === lh.length && counts.every(""", """aligned: (innerWidth <= 700 && !lh.length) || counts.length === lh.length && counts.every(""")
wr(p, s)
p = 'tracker/tests/tracker-overview.test.js'
s = rd(p)
s = once(s, """assert.ok(!(await page.locator('.ov-table .lh').isVisible()));""", """assert.equal(await page.locator('.ov-table .lh:visible').count(), 0);""")
s = once(s, """await page.evaluate(() => window.scrollTo(0, 1400));""", """await page.evaluate(() => window.scrollTo(0, document.querySelectorAll('.ov-table .ov-chap')[1].querySelectorAll('.tr-row')[4].getBoundingClientRect().top + window.scrollY));""")
s = once(s, """document.querySelector('.ov-table .lh').getBoundingClientRect().top""", """document.querySelectorAll('.ov-table .ov-chap')[1].querySelector('.lh').getBoundingClientRect().top""")
wr(p, s)
p = 'tracker/tests/tracker-strip.test.js'
s = rd(p)
s = once(s, """test('on a computer eight characters wrap onto more rows""", """// a phone names its one column in the chapter heads
const chapName = (page) => page.evaluate(() => [...new Set([...document.querySelectorAll('#page .gh .tr-colname')].map((e) => e.textContent))]);

test('on a computer eight characters wrap onto more rows""")
s = once(s, """in the strip and in the column head', async""", """in the strip and in the chapter heads', async""")
s = once(s, """  assert.deepEqual(await headName(page), ['1']);
  await page.click('#charbar button[data-solo="c3"]');
  await page.waitForTimeout(500);
  assert.deepEqual(await headName(page), ['3']);""", """  assert.deepEqual(await chapName(page), ['1']);
  await page.click('#charbar button[data-solo="c3"]');
  await page.waitForTimeout(500);
  assert.deepEqual(await chapName(page), ['3']);""")
s = once(s, """  assert.deepEqual(await names(page), ['1', '2'].concat(NAMES.slice(2)));
  assert.deepEqual(await headName(page), ['1']);""", """  assert.deepEqual(await names(page), ['1', '2'].concat(NAMES.slice(2)));
  assert.deepEqual(await chapName(page), ['1']);""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- the column head inside each chapter (look B); a phone names the column in the chapter head instead ---- */
@media (max-width: 700px) {
  .tr-ledger .lh, .ov-table .lh { display: none; }
  .gh .c0 .tr-colname { flex: none; }
  .gh .c0 .t { min-width: 40px; font-size: 16px; }
}
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-names.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-names.test.js tests/tracker-heads.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly ten lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-chapters.test.js`, ` M tracker/tests/tracker-overview.test.js`, ` M tracker/tests/tracker-strip.test.js`, `?? tracker/tests/tracker-heads.test.js`.
2. `grep -c "function placeHeads" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-heads.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the ten lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 5` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 5` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 215`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-23-heads.result.md`, in this format:
```
# Result: B2-23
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-chapters.test.js tracker/tests/tracker-overview.test.js tracker/tests/tracker-strip.test.js tracker/tests/tracker-heads.test.js`
2. `git commit -m "B2-23: a column head in each chapter" -m "Brief: docs/tracker-move/vibe-jobs/B2-23-heads.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-23-heads.result.md && git commit -m "B2-23: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-23: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the five new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
