# B2-21: names that can be read (part 2b, review job 1 of 2)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
On a phone a list's title is whole, and each chapter says whose figures it shows. On every screen a row has its patch under its name. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
The owner's review of the four screens beside the approved pictures.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `0a2669695aa506a039ce107161dab37b128a3a6a`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 0a2669695aa506a039ce107161dab37b128a3a6a HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-names.test.js` and `docs/tracker-move/vibe-jobs/B2-21-names.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has four tests. On today's build all four give `not ok`. After the change all four pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The twenty-seven Tracker browser test files give `# tests 210` and `# pass 210`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-names.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-names.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 4`, `# pass 0`, `# fail 4`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-names.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-names.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: four `ok` lines, `# pass 4`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-search.test.js tests/tracker-states.test.js tests/tracker-inplace.test.js tests/tracker-names.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 210`, `# pass 210`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-names.test.js`
```js
'use strict';
// Names that can be read (look B): a list's title is whole on a phone, a row has its facts under its name, and on a
// phone every chapter says whose figures it shows. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-names.test.js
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
  await page.waitForTimeout(6500);
  return { ctx, page, errors };
}
async function show(page, sid) {
  await page.evaluate((s) => window.__tracker.setView('sec', s), sid);
  await page.waitForSelector('#ledger .gh');
  await page.waitForTimeout(300);
}
const openFirst = async (page) => { await page.locator('#ledger .gh .c0').first().click(); await page.waitForSelector('#ledger .er'); await page.waitForTimeout(300); };
const names = (page) => page.evaluate(() => [...document.querySelectorAll('#page .ol-chap .tr-colname')].filter((n) => n.getBoundingClientRect().width > 0).map((n) => n.textContent));

test('on a phone every list title is whole', async () => {
  const { ctx, page, errors } = await open(360, 2);
  const bad = await page.evaluate(() => {
    const t = window.__tracker, out = [];
    for (const s of t.IDX.sections) {
      t.setView('sec', s.id);
      const h = document.querySelector('#band h1'), c = getComputedStyle(h);
      if (h.scrollWidth > h.clientWidth + 1 || c.textOverflow === 'ellipsis' || c.whiteSpace === 'nowrap' || document.documentElement.scrollWidth > innerWidth) out.push(h.textContent);
    }
    return out;
  });
  assert.deepEqual(bad, []);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a row has its patch under its name, on a computer and on a phone', async () => {
  for (const [width, high] of [[1440, 46], [360, 52]]) {
    const { ctx, page, errors } = await open(width, 2);
    await show(page, 'mounts');
    await openFirst(page);
    const m = await page.evaluate(() => [...document.querySelectorAll('#ledger .er')].slice(0, 12).map((r) => {
      const n = r.querySelector('.tr-name').getBoundingClientRect(), f = r.querySelector('.tr-facts'), q = f && f.getBoundingClientRect();
      return { text: f ? f.textContent : '', under: !!q && q.width > 0 && q.top >= n.bottom - 1 && Math.abs(q.left - n.left) < 1, h: Math.round(r.getBoundingClientRect().height) };
    }));
    assert.ok(m.every((x) => x.under && /^Patch /.test(x.text) && x.h <= high), width + ' ' + JSON.stringify(m.find((x) => !(x.under && /^Patch /.test(x.text) && x.h <= high))));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone each chapter says whose figures it shows, and follows the choice of character', async () => {
  const { ctx, page, errors } = await open(360, 2);
  await show(page, 'mounts');
  const chapters = await page.locator('#ledger .gh').count();
  assert.deepEqual(await names(page), Array(chapters).fill('Character 1'));
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(500);
  assert.deepEqual(await names(page), Array(chapters).fill('Character 2'));
  const fits = await page.evaluate(() => [...document.querySelectorAll('#ledger .gh')].every((g) => { const n = g.querySelector('.tr-colname').getBoundingClientRect(), c = [...g.querySelectorAll('.c')].find((x) => x.getBoundingClientRect().width > 0).getBoundingClientRect(), t = g.querySelector('.t').getBoundingClientRect(); return n.right <= c.left + 1 && t.right <= n.left + 1 && t.width >= 60; }));
  assert.ok(fits && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'title, name and count side by side');
  await page.evaluate(() => { const t = window.__tracker; t.ST.chars[0].name = 'Tamsin Reed'; t.ST.chars[1].name = 'Joss Marlowe'; t.setView('sec', 'mounts'); });
  await page.waitForSelector('#ledger .gh');
  assert.deepEqual(await names(page), Array(chapters).fill('Joss'), 'the first name is enough when no other character shares it');
  assert.deepEqual(errors, []);
  await ctx.close();
  for (const [width, chars] of [[1440, 2], [360, 1]]) { // nothing is added on a computer, or for a single character
    const other = await open(width, chars);
    assert.deepEqual(await names(other.page), []);
    await show(other.page, 'mounts');
    assert.deepEqual(await names(other.page), []);
    assert.equal(await other.page.locator('#ledger .gh .ch-name .t').first().isVisible(), true);
    await other.ctx.close();
  }
});

test('the Overview and the search page say it too', async () => {
  const { ctx, page, errors } = await open(360, 2);
  const menus = await page.locator('.ov-table .ov-chap').count();
  assert.deepEqual(await names(page), Array(menus).fill('Character 1'));
  await page.click('[data-bar="search"]');
  await page.fill('#q', 'chocobo');
  await page.waitForSelector('#page h1:has-text("chocobo")');
  await page.waitForTimeout(500);
  const found = await names(page);
  assert.ok(found.length > 3 && found.every((n) => n === 'Character 1'), JSON.stringify(found));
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
# the patch reads as a fact under the name
s = once(s, """(e.p ? '<span class="p tr-facts">' + esc(e.p) + '</span>' : '')""", """(e.p ? '<span class="p tr-facts">Patch ' + esc(e.p) + '</span>' : '')""")
# on a phone one column is shown, so each chapter says whose it is
s = once(s, """'</span></span></h2>'""", """'</span>' + whoHtml() + '</span></h2>'""")
s = once(s, """  function headRowHtml(t) {""", """  // the name over the one column a phone shows; the counts already carry it for a screen reader
  function whoHtml() {
    if (ST.chars.length < 2) return '';
    var id = soloId(), me = ST.chars.find(function (c) { return c.id === id; }), first = function (c) { return c.name.split(' ')[0]; };
    // the first name, unless another character has the same one
    var shared = ST.chars.some(function (c) { return c !== me && first(c) === first(me); });
    return '<span class="tr-colname" aria-hidden="true">' + esc(shared ? me.name : first(me)) + '</span>';
  }
  function headRowHtml(t) {""")
s = once(s, """'</span><h2>' + esc(m.t) + '</h2></div>""", """'</span><h2>' + esc(m.t) + '</h2>' + whoHtml() + '</div>""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p)
s = once(s, """  .tr-band h1 { font-size: 22px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }""", """  .tr-band h1 { font-size: 20px; line-height: 1.15; }""")
s = s.rstrip() + """

/* ---- names that can be read (look B): facts under the name; on a phone each chapter says whose figures it shows ---- */
.er.tr-row:not(.tr-has-fig) .c0 { align-content: center; column-gap: 6px; row-gap: 0; padding-top: 4px; padding-bottom: 4px; }
.er.tr-row:not(.tr-has-fig) .nm { flex: 1 0 100%; line-height: 1.25; }
.er.tr-row:not(.tr-has-fig) .p { line-height: 1.25; }
@media (min-width: 701px) { .er.tr-row:not(.tr-has-fig) .tr-facts + .tr-facts::before { content: "· "; } }
.tr-colname { display: none; }
@media (max-width: 700px) {
  .er.tr-row:not(.tr-has-fig) .p { display: inline; }
  .tr-colname { display: block; flex: 0 1 auto; margin-left: auto; max-width: 11ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 700 12px/1.2 var(--f-body); color: var(--ink); }
  .gh .c0 { min-width: 0; }
  .ov-chap .ol-chap .tr-colname { max-width: 16ch; }
}
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-inplace.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-inplace.test.js tests/tracker-names.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-names.test.js`.
2. `grep -c "function whoHtml" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-names.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 4` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 4` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 210`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-21-names.result.md`, in this format:
```
# Result: B2-21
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-names.test.js`
2. `git commit -m "B2-21: names and facts" -m "Brief: docs/tracker-move/vibe-jobs/B2-21-names.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-21-names.result.md && git commit -m "B2-21: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-21: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the four new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
