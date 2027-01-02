# B2-14: the rows of a list (part 2b, plan jobs 15 and 16)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Each entry row shows one state as a 4 px edge (done when every character it applies to has it, missing otherwise, grey and hatched when not counted), ticks are drawn square boxes, and a row that is not counted says why in words. The "Not counted" pill goes: the opened row already has the button that counts the entry again. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Jobs 15 and 16 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `c10422284a5a5c28c55baba55932e880f2cabfcf`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor c10422284a5a5c28c55baba55932e880f2cabfcf HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `tracker/tests/ui.test.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-rows.test.js` and `docs/tracker-move/vibe-jobs/B2-14-rows.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has six tests. On today's build all six give `not ok`. After the change all six pass. It takes under a minute. The patch also changes one place in `tracker/tests/ui.test.js` that clicked the old pill.
- The check C245 passes today and must still pass after the change.
- The twenty Tracker browser test files give `# tests 172` and `# pass 172`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-rows.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-rows.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 6`, `# pass 0`, `# fail 6`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these five lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/ui.test.js`, `?? tracker/tests/tracker-rows.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-rows.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: six `ok` lines, `# pass 6`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 172`, `# pass 172`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the eight lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-rows.test.js`
```js
'use strict';
// The rows of a list (look B): one state colour per row (done when every character it applies to has it, missing
// otherwise, not counted grey and hatched), the reason written on a row that is not counted, drawn ticks, no pill.
// Real clicks and keys in the built single file. Run: cd tracker && node tests/tracker-rows.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width, chars) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 } });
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
  await page.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
  await page.waitForSelector('#ledger .er');
  await page.waitForTimeout(400);
};
const ROLES = ['ol-r-slab', 'ol-r-out', 'ol-r-locked'];
const role = (page, k) => page.evaluate(([key, all]) => {
  const r = document.querySelector('#page .er[data-k="' + key + '"]');
  return all.filter((x) => r.classList.contains(x)).join();
}, [k, ROLES]);
const tick = (page, k, c) => page.locator('#page .er[data-k="' + k + '"] .tk[data-c="' + c + '"]').click();

test('every row has one state: missing until every character has it, then done, and back', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await list(page, 'mounts');
  const bad = await page.evaluate((all) => [...document.querySelectorAll('#ledger .er')].filter((r) => !r.classList.contains('tr-row') || all.filter((x) => r.classList.contains(x)).length !== 1).length, ROLES);
  assert.equal(bad, 0);
  assert.equal(await page.locator('#ledger.tr-ledger').count(), 1);
  const k = await page.locator('#ledger .er:not(.x)').first().getAttribute('data-k');
  assert.equal(await role(page, k), 'ol-r-out');
  await tick(page, k, 'c1');
  assert.equal(await role(page, k), 'ol-r-out', 'one of two is still missing');
  await tick(page, k, 'c2');
  assert.equal(await role(page, k), 'ol-r-slab');
  await tick(page, k, 'c2');
  assert.equal(await role(page, k), 'ol-r-out');
  const edge = await page.locator('#ledger .er[data-k="' + k + '"]').evaluate((e) => [getComputedStyle(e).backgroundImage, getComputedStyle(e).backgroundSize]);
  assert.ok(edge[0].includes('gradient') && edge[1].startsWith('4px'), 'a 4 px edge: ' + edge);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a row that is not counted is grey and hatched, says why, has no pill, and can be counted from the opened row', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width, 2);
    await list(page, 'mounts');
    assert.equal(await page.locator('#page .pill').count(), 0);
    const row = page.locator('#ledger .er.x').first();
    const k = await row.getAttribute('data-k');
    assert.equal(await role(page, k), 'ol-r-locked');
    assert.ok(await row.evaluate((e) => e.classList.contains('ol-hatch')));
    const why = page.locator('#ledger .er[data-k="' + k + '"] .tr-why');
    assert.ok(await why.isVisible(), 'the reason is shown at ' + width);
    assert.ok((await why.textContent()).startsWith('Not counted'), await why.textContent());
    await page.locator('#ledger .er[data-k="' + k + '"] .c0').click();
    await page.locator('.det[data-det="' + k + '"] [data-x]').click();
    await page.waitForTimeout(300);
    assert.equal(await role(page, k), 'ol-r-out');
    assert.equal(await page.locator('#ledger .er[data-k="' + k + '"] .tr-why').count(), 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a tick is drawn: a square box, filled with the ink when done, in a button at least 40 px high', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  await list(page, 'mounts');
  const k = await page.locator('#ledger .er:not(.x)').first().getAttribute('data-k');
  const look = () => page.locator('#ledger .er[data-k="' + k + '"] .tk').evaluate((b) => {
    const i = b.querySelector('i'), s = getComputedStyle(i), m = getComputedStyle(i, '::before');
    return { h: b.getBoundingClientRect().height, w: i.getBoundingClientRect().width, radius: s.borderTopLeftRadius, fill: s.backgroundColor, content: m.content, ink: getComputedStyle(b.closest('.er').querySelector('.nm')).color };
  });
  let m = await look();
  assert.ok(m.h >= 40 && m.w === 20 && m.radius === '0px', JSON.stringify(m));
  await tick(page, k, 'c1');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(300);
  m = await look();
  assert.equal(m.fill, m.ink, JSON.stringify(m));
  assert.equal(m.content, '""', 'a drawn mark, not a character');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('rows are 44 to 64 px on a computer with eight or more in view, and at least 48 px on a phone', async () => {
  for (const [width, min, max] of [[1440, 44, 64], [360, 48, 120]]) {
    const { ctx, page, errors } = await open(width, width === 360 ? 8 : 2);
    await list(page, 'mounts');
    const h = await page.evaluate(() => [...document.querySelectorAll('#ledger .er')].map((r) => Math.round(r.getBoundingClientRect().height)));
    assert.ok(Math.min(...h) >= min && Math.max(...h) <= max, width + ': ' + Math.min(...h) + ' to ' + Math.max(...h));
    await page.evaluate(() => window.scrollTo(0, document.querySelector('#ledger .er').getBoundingClientRect().top + window.scrollY - 120));
    await page.waitForTimeout(300);
    if (width === 1440) assert.ok(await page.evaluate(() => [...document.querySelectorAll('#ledger .er')].filter((r) => { const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= window.innerHeight; }).length) >= 8);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('a level row becomes done when the level reaches the cap, without a redraw of the list', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  await list(page, 'levels');
  const field = page.locator('#ledger .er .lvl').first();
  const k = await field.getAttribute('data-k');
  assert.equal(await role(page, k), 'ol-r-out');
  await field.click();
  await page.keyboard.type('100');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  assert.equal(await role(page, k), 'ol-r-slab');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('rows found by the search have a state too', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page .gh');
  await page.waitForTimeout(600);
  await page.locator('#page .gh .c0').first().click();
  await page.waitForSelector('#page .er');
  const m = await page.evaluate((all) => [...document.querySelectorAll('#page .er')].map((r) => all.filter((x) => r.classList.contains(x)).length), ROLES);
  assert.ok(m.length > 0 && m.every((n) => n === 1), m.join());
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
s = once(s, """  function rowHtml(k) {
""", """  // one state per row (look B): not counted, done when every character it applies to has it, missing otherwise
  function rowRole(k) {
    var e = IDX.byKey.get(k).e, av = ET.availability(ST, k, e), apply = applying(k, e);
    if (av.info || av.marked || !apply.length) return 'ol-r-locked ol-hatch';
    return apply.every(function (c) { return ST.ticks[c.id][k]; }) ? 'ol-r-slab' : 'ol-r-out';
  }
  function rowHtml(k) {
""")
i = s.index("    var pill = av.marked ? '<button")
j = s.index("""    return '<div class="lr er'""", i)
s = s[:i] + """    var why = '';
    if (av.marked) { var mark = av.manual === 'x' ? '' : markText(hit, av.builtIn, SHORT); why = '<span class="p tr-facts tr-why">Not counted' + (mark ? ': ' + esc(String(mark).toLowerCase()) : '') + '</span>'; }
""" + s[j:]
s = once(s, """return '<div class="lr er' + (av.marked ? ' x' : '')""", """return '<div class="lr er tr-row ' + rowRole(k) + (av.marked ? ' x' : '')""")
s = once(s, """<span class="nm">' + esc(e.n) + '</span>' + (TWIN.has(k)""", """<span class="nm tr-name">' + esc(e.n) + '</span>' + (TWIN.has(k)""")
s = once(s, """? '<span class="p">' + esc(e.sc ?""", """? '<span class="p tr-facts">' + esc(e.sc ?""")
s = once(s, """(e.p ? '<span class="p">' + esc(e.p) + '</span>' : '') + pill + '</span>' + cells""", """(e.p ? '<span class="p tr-facts">' + esc(e.p) + '</span>' : '') + why + '</span>' + cells""")
s = once(s, """        $$('.lvl', row).forEach(function (inp) { inp.classList.toggle('on', !!ST.ticks[inp.dataset.c][k]); });
""", """        $$('.lvl', row).forEach(function (inp) { inp.classList.toggle('on', !!ST.ticks[inp.dataset.c][k]); });
        row.classList.remove('ol-r-slab', 'ol-r-out', 'ol-r-locked', 'ol-hatch');
        rowRole(k).split(' ').forEach(function (c) { row.classList.add(c); });
""")
assert s.count('class="ledger" id="ledger"') == 2
s = s.replace('class="ledger" id="ledger"', 'class="ledger tr-ledger" id="ledger"')
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- the rows of a list (look B): one state colour as a 4 px edge, drawn ticks, no pill ---- */
.ledger.tr-ledger { border-top: 2px solid var(--ink); border-bottom: 2px solid var(--ink); }
.er.tr-row { min-height: 44px; border-bottom: 0; background-image: linear-gradient(var(--f), var(--f)); background-size: 4px 100%; background-repeat: no-repeat; }
.er.tr-row.ol-r-locked { background-image: var(--hazard); }
.er.tr-row + .er.tr-row, .det + .er.tr-row { border-top: 1px dashed var(--rule); }
.er.tr-row .c0 { padding-left: 12px; }
.er.tr-row .nm { font-size: 15px; }
.er.tr-row .p { font-size: 13px; color: var(--ink-2); white-space: normal; }
.er.tr-row.ol-r-locked .nm { color: var(--ink-2); }
.er .tk { height: 40px; }
.er .tk i { width: 20px; height: 20px; border: 2px solid var(--ink-3); border-radius: 0; }
.er .tk.on i { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.er .tk.on i::before { content: ""; width: 5px; height: 10px; margin-top: -2px; border: solid var(--paper); border-width: 0 3px 3px 0; transform: rotate(45deg); }
.er .tk.na i { width: 12px; height: 2px; border: 0; background: var(--ink-2); }
.er .tk.na i::before { content: none; }
.er .tk:hover i { border-color: var(--seal); }
@media (max-width: 700px) {
  .er.tr-row { min-height: 48px; }
  .er.tr-row .p.tr-why { display: inline; }
  body.solo .er .tk i { width: 22px; height: 22px; }
}
"""
wr(p, s + chr(10))

p = 'tracker/tests/ui.test.js'
s = rd(p)
s = once(s, """  // the pill on an entry that is not counted counts it again
  const xrow = page.locator('.er.x').nth(1);
  await xrow.locator('.pill').click();""", """  // the opened row of an entry that is not counted counts it again
  const xkey = await page.locator('.er.x').nth(1).getAttribute('data-k');
  await page.locator(`.er[data-k="${xkey}"] .c0`).click();
  await page.locator(`.det[data-det="${xkey}"] [data-x]`).click();""")
wr(p, s)

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-chapters.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly eight lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/ui.test.js`, `?? tracker/tests/tracker-rows.test.js`.
2. `grep -c "function rowRole" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-rows.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the eight lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 6` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 6` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 172`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-14-rows.result.md`, in this format:
```
# Result: B2-14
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/ui.test.js tracker/tests/tracker-rows.test.js`
2. `git commit -m "B2-14: the rows of a list" -m "Brief: docs/tracker-move/vibe-jobs/B2-14-rows.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-14-rows.result.md && git commit -m "B2-14: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-14: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the six new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
