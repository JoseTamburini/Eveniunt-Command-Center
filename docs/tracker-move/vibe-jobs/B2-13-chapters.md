# B2-13: the groups of a list as numbered chapters (part 2b, plan job 14)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
In a list and on the search page, each group's head becomes a chapter head in the new look: a drawn arrow, a Roman numeral, a serif title in a heading, the counts at the right under their column heads; closed chapters lower than open ones. Expansion headings become a quiet line. No behaviour changes. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 14 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `29233f6cda8d091977e6e6ab0f1b4399647797ec`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 29233f6cda8d091977e6e6ab0f1b4399647797ec HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-chapters.test.js` and `docs/tracker-move/vibe-jobs/B2-13-chapters.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has six tests. On today's build all six give `not ok`. After the change all six pass. It takes under a minute.
- The check C245 passes today and must still pass after the change.
- The nineteen Tracker browser test files give `# tests 166` and `# pass 166`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-chapters.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-chapters.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 6`, `# pass 0`, `# fail 6`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-chapters.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-chapters.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: six `ok` lines, `# pass 6`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 166`, `# pass 166`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-chapters.test.js`
```js
'use strict';
// The groups of a list as numbered chapters (look B): a Roman numeral, a serif title in a heading, the counts at the right
// under their column heads, closed chapters lower than open ones; expansion headings are a quiet line. Real clicks and
// keys in the built single file. Run: cd tracker && node tests/tracker-chapters.test.js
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
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const list = async (page, sid) => {
  await page.evaluate((s) => window.__tracker.setView('sec', s), sid);
  await page.waitForSelector('#ledger .gh');
  await page.waitForTimeout(400);
};
const chapters = (page) => page.evaluate(() => {
  const lh = [...document.querySelectorAll('#lh .c')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; });
  return [...document.querySelectorAll('#ledger .lgroup')].map((g) => {
    const h = g.querySelector('.gh'), box = h.getBoundingClientRect(), num = h.querySelector('.ol-num'), t = h.querySelector('h2 .t');
    const counts = [...h.querySelectorAll(':scope > .c')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => c.getBoundingClientRect());
    const n = num && num.getBoundingClientRect(), title = t && t.getBoundingClientRect();
    return {
      chapter: h.classList.contains('ol-chap'), closed: h.classList.contains('ol-closed'), folded: g.classList.contains('folded'), num: num ? num.textContent.trim() : '',
      title: t ? t.textContent : '', serif: t ? getComputedStyle(t).fontFamily : '', height: box.height, texts: [...h.querySelectorAll(':scope > .c')].map((c) => c.textContent),
      aligned: counts.length === lh.length && counts.every((r, i) => Math.abs(r.left + r.width / 2 - lh[i]) <= 1),
      tall: counts.every((r) => r.height >= 40), shown: counts.length,
      numIn: !!n && n.left >= box.left - 0.5 && n.right <= box.right + 0.5,
      clear: !!title && !!counts.length && (title.right <= counts[0].left + 0.5 || title.bottom <= counts[0].top + 0.5) && title.width >= 40 && title.height <= 48
    };
  });
});
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

test('on a computer each group is a numbered chapter with its counts under the column heads', async () => {
  for (const n of [2, 8]) {
    const { ctx, page, errors } = await open(1440, n);
    await list(page, 'mounts');
    const c = await chapters(page);
    assert.ok(c.length > 3);
    assert.ok(c.every((x) => x.chapter && x.closed && x.folded), 'every group is a closed chapter');
    assert.deepEqual(c.map((x) => x.num), ROMAN.slice(0, c.length));
    assert.ok(c.every((x) => x.title && /Fraunces|serif/i.test(x.serif)), 'a serif title in a heading: ' + c[0].serif);
    assert.ok(c.every((x) => x.aligned && x.tall && x.shown === n), 'counts under the column heads, 40 px high: ' + JSON.stringify(c[0]));
    assert.ok(c.every((x) => x.texts.every((v) => new RegExp('^(–|✓|[0-9]+/[0-9]+|[0-9]+)$').test(v))), c[0].texts.join());
    assert.ok(c.every((x) => x.height >= 48 && x.height <= 66), 'closed height ' + c[0].height);
    await page.locator('#ledger .gh .c0').first().click();
    await page.waitForTimeout(300);
    const after = await chapters(page);
    assert.ok(!after[0].closed && !after[0].folded && after[0].height >= 64, 'the open chapter is taller: ' + after[0].height);
    assert.ok(after[1].closed);
    assert.equal(await page.locator('#ledger .gh .c0').first().getAttribute('aria-expanded'), 'true');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone a chapter head is at least 44 px, shows the chosen character only and fits the screen', async () => {
  const { ctx, page, errors } = await open(360, 8);
  await list(page, 'mounts');
  const c = await chapters(page);
  assert.ok(c.every((x) => x.chapter && x.shown === 1 && x.aligned && x.tall), JSON.stringify(c[0]));
  assert.ok(c.every((x) => x.height >= 44 && x.height <= 62), 'height ' + c.map((x) => Math.round(x.height)).join());
  assert.ok(c.every((x) => x.numIn && x.clear), JSON.stringify(c[0]));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the longest list keeps every numeral and title in view, on a phone and at 701 px', async () => {
  for (const [width, n] of [[360, 2], [701, 8]]) {
    const { ctx, page, errors } = await open(width, n);
    await list(page, 'craft-goldsmith');
    const c = await chapters(page);
    assert.equal(c[c.length - 1].num, 'CXXI');
    const bad = c.filter((x) => !x.numIn || !x.clear);
    assert.deepEqual(bad.slice(0, 2), [], 'at ' + width);
    assert.ok(c.every((x) => x.aligned && x.height <= 112), 'at ' + width + ' counts stay under the column heads: ' + Math.max(...c.map((x) => x.height)));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a filter keeps each chapter number, and Enter on a title opens the chapter', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await list(page, 'mounts');
  await page.locator('#ledger .gh .c[data-gc="c1"]').first().click();
  await page.waitForTimeout(400);
  await page.locator('#ledger .gh .c[data-gc="c2"]').first().click();
  await page.waitForTimeout(400);
  await page.click('[data-filter="missing"]');
  await page.waitForTimeout(400);
  const c = await chapters(page);
  assert.equal(c[0].num, 'II', 'the finished first group is hidden and the next one keeps its number');
  await page.locator('#ledger .gh .c0').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.equal((await chapters(page))[0].folded, false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an expansion heading is a quiet line, lower than a chapter head', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  await list(page, 'ach-battle');
  const m = await page.evaluate(() => {
    const x = document.querySelector('#ledger .gx'), t = x.querySelector('.t');
    return { height: x.getBoundingClientRect().height, size: parseFloat(getComputedStyle(t).fontSize), back: getComputedStyle(x).backgroundColor, chapter: x.classList.contains('ol-chap') };
  });
  assert.ok(m.height >= 36 && m.height <= 44 && m.size <= 13 && !m.chapter, JSON.stringify(m));
  assert.equal(m.back, 'rgba(0, 0, 0, 0)');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on the search page each list found is a chapter with its own number', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page .gh');
  await page.waitForTimeout(600);
  const c = await chapters(page);
  assert.ok(c.length > 2);
  assert.deepEqual(c.slice(0, 3).map((x) => [x.chapter, x.num]), [[true, 'I'], [true, 'II'], [true, 'III']]);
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
s = once(s, """  function groupHtml(sid, gi, g, keys, label) {
""", """  // each group of a list is a numbered chapter (look B); the number is the group's place in the list, so a filter that
  // hides a group does not renumber the others
  function roman(n) {
    var out = '';
    [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].forEach(function (p) { while (n >= p[0]) { out += p[1]; n -= p[0]; } });
    return out;
  }
  var CHEV = '<svg class="ol-chev fold" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function groupHtml(sid, gi, g, keys, label, no) {
""")
old = """<div class="lr gh"><span class="c0" data-fold="' + sid + '#' + gi + '" tabindex="0" role="button" aria-expanded="' + !folded + '"><span class="fold">▾</span><span class="t">' + esc(label || g.t) + '</span>'"""
new = """<div class="lr gh ol-chap' + (folded ? ' ol-closed' : '') + '"><h2 class="ch-h"><span class="c0" data-fold="' + sid + '#' + gi + '" tabindex="0" role="button" aria-expanded="' + !folded + '"><span class="ol-num" aria-hidden="true">' + CHEV + roman(no || gi + 1) + '</span><span class="ch-name"><span class="t">' + esc(label || g.t) + '</span>'"""
s = once(s, old, new)
i = s.index("function groupHtml(")
j = s.index("var OPENG = new Set()")
body = s[i:j]
a = """</span>' : '') + '</span>' +
"""
assert body.count(a) == 1, 'end of the title cell'
s = s[:i] + body.replace(a, """</span>' : '') + '</span></span></h2>' +
""") + s[j:]
s = once(s, """    out.forEach(function (o) {
      var g = { t: o[0].t, c: '', keys: o[1] };""", """    out.forEach(function (o, at) {
      var g = { t: o[0].t, c: '', keys: o[1] };""")
s = once(s, """h += groupHtml('find:' + o[0].id, 0, g, o[1], o[0].t);""", """h += groupHtml('find:' + o[0].id, 0, g, o[1], o[0].t, at + 1);""")
s = once(s, """aria-expanded="' + !folded + '"><span class="fold">▾</span><span class="t">' + esc(xp)""", """aria-expanded="' + !folded + '">' + CHEV + '<span class="t">' + esc(xp)""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- the groups of a list as numbered chapters (look B); expansion headings are a quiet line ---- */
.lr.gh.ol-chap { grid-template-columns: minmax(0, 1fr) repeat(var(--n), var(--cw)); gap: 0; min-height: 64px; padding: 0; background: none; border-bottom: var(--line-2); }
.lr.gh.ol-chap.ol-closed { min-height: 48px; }
.gh .ch-h { min-width: 0; margin: 0; font: inherit; }
.gh .c0 { align-items: center; gap: 12px; padding: 4px 8px; min-height: 44px; }
.gh .c0 .ol-num { display: inline-flex; flex: none; align-items: center; gap: 4px; min-width: 56px; font: italic 400 32px/1 var(--f-serif); color: var(--seal); }
.gh.ol-chap:not(.ol-closed) .c0 .ol-num { font-size: 40px; }
.gh .ol-num .ol-chev { width: 16px; height: 16px; margin: 0; }
.gh .ch-name { display: flex; flex-direction: column; min-width: 0; }
.gh .c0 .t { flex: none; min-width: 0; max-width: 100%; overflow: hidden; overflow-wrap: anywhere; white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font: 600 22px/1.15 var(--f-serif); color: var(--ink); }
.gh .c0 .k { flex: none; font: italic 400 13px/1.3 var(--f-serif); color: var(--ink-2); }
.gh .c { margin: 0; min-height: 40px; font: 600 14px var(--f-data); color: var(--ink-2); border-radius: 0; }
.gx { background: none; border-bottom: 1px solid var(--rule); }
.gx .c0 { align-items: center; gap: 6px; padding: 8px 8px 4px; min-height: 36px; }
.gx .c0 .ol-chev { flex: none; width: 14px; height: 14px; margin: 0; fill: none; stroke: var(--ink-2); stroke-width: 2.5; }
.gx.folded .c0 .ol-chev { transform: rotate(-90deg); }
.gx .c0 .t { font: 700 12px/1.3 var(--f-body); letter-spacing: .1em; color: var(--ink-2); }
@media (max-width: 1100px) {
  .gh .c0 { gap: 6px; padding: 4px; }
  .gh .c0 .ol-num, .gh.ol-chap:not(.ol-closed) .c0 .ol-num { min-width: 0; font-size: 24px; }
  .gh .c0 .t { font-size: 18px; }
  .gh .c { font-size: 12px; }
}
@media (min-width: 701px) and (max-width: 1100px) {
  /* narrow columns leave the title too little room: it takes a line of its own, the counts stay under their columns */
  .lr.gh.ol-chap > .ch-h { grid-column: 1 / -1; }
  .lr.gh.ol-chap > .ch-h + .c { grid-column-start: 2; }
}
@media (max-width: 700px) {
  .lr.gh.ol-chap, .lr.gh.ol-chap.ol-closed { min-height: 44px; }
  .gh .c0 .t { font-size: 17px; }
}
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-strip.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-chapters.test.js`.
2. `grep -c "function roman" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-chapters.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 6` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 6` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 166`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-13-chapters.result.md`, in this format:
```
# Result: B2-13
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-chapters.test.js`
2. `git commit -m "B2-13: groups as numbered chapters" -m "Brief: docs/tracker-move/vibe-jobs/B2-13-chapters.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-13-chapters.result.md && git commit -m "B2-13: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-13: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the six new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
