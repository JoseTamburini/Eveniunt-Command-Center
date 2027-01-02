# B2-17: the level rows (part 2b, plan job 19)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Level rows (Classes and Jobs) get the new look: the level is an underlined figure, after a dotted leader on a computer and under the job name on a phone. A level at the cap is set in heavier ink. The patch also shortens the find box label on a phone when the list name is too long to fit. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 19 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `a1cc56f24a8b85d365859f053bfdcbc56c15a164`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor a1cc56f24a8b85d365859f053bfdcbc56c15a164 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-levels.test.js` and `docs/tracker-move/vibe-jobs/B2-17-levels.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has five tests. On today's build all five give `not ok`. After the change all five pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The twenty-three Tracker browser test files give `# tests 191` and `# pass 191`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-levels.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-levels.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 5`, `# pass 0`, `# fail 5`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-levels.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-levels.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: five `ok` lines, `# pass 5`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 191`, `# pass 191`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-levels.test.js`
```js
'use strict';
// Level rows (look B): the level is an underlined field with the figures font, after a dotted leader on a computer and
// under the name on a phone; the row is done when every character is at the cap. Real keys in the built single file.
// Run: cd tracker && node tests/tracker-levels.test.js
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
  await page.evaluate(() => { window.__tracker.setView('sec', 'levels'); window.__tracker.openAll(); });
  await page.waitForSelector('#ledger .er .lvl');
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('#ledger .er')].filter((r) => r.querySelector('.lvl')).map((r) => {
  const box = (e) => e.getBoundingClientRect(), lead = r.querySelector('.tr-lead'), name = r.querySelector('.nm');
  const fields = [...r.querySelectorAll('.lvl')].filter((f) => box(f).width > 0);
  const f = fields[0], s = getComputedStyle(f);
  const text = document.createRange(); text.selectNodeContents(name);
  const gap = lead && getComputedStyle(lead).display !== 'none' ? Math.round(box(lead).left - text.getBoundingClientRect().right) : 0;
  const own = !!lead && getComputedStyle(lead).display !== 'none' && box(lead).top >= box(name).bottom - 1;
  return { gap, own, rowH: Math.round(box(r).height), n: fields.length, lead: lead && getComputedStyle(lead).display !== 'none' ? Math.round(box(lead).width) : 0,
    under: box(f).top >= box(name).bottom - 1, w: Math.round(box(f).width), h: Math.round(box(f).height), align: s.textAlign,
    bottom: s.borderBottomWidth, side: s.borderLeftWidth, radius: s.borderTopLeftRadius, font: s.fontFamily };
}));
const fits = (page) => page.evaluate(() => [...document.querySelectorAll('#ledger .er .lvl')].filter((f) => f.getBoundingClientRect().width > 0).every((f) => {
  const s = getComputedStyle(f), c = document.createElement('canvas').getContext('2d');
  c.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
  return c.measureText('9999').width <= f.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
}));

test('on a computer a level is an underlined figure after a dotted leader, and four digits fit', async () => {
  for (const [width, chars] of [[1440, 2], [701, 8]]) {
    const { ctx, page, errors } = await open(width, chars);
    const all = await rows(page);
    assert.ok(all.length >= 30);
    for (const r of all) {
      assert.equal(r.n, chars);
      assert.equal(r.bottom, '2px');
      assert.equal(r.side, '0px');
      assert.equal(r.radius, '0px');
      assert.equal(r.align, 'right');
      assert.ok(r.h >= 36 && r.w >= 34, r.w + ' x ' + r.h);
    }
    if (width === 1440) assert.ok(all.every((r) => r.lead > 40 && r.gap <= 12), 'leaders run from the name: ' + JSON.stringify(all[0]));
    assert.ok(all.every((r) => !r.own), 'a leader never takes its own line');
    assert.ok(await fits(page), 'four digits fit at ' + width);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone the level is under the name, wider, without a leader', async () => {
  const { ctx, page, errors } = await open(360, 2);
  for (const r of await rows(page)) {
    assert.ok(r.under, JSON.stringify(r));
    assert.ok(r.n === 1 && r.w >= 64 && r.h >= 40 && r.align === 'left' && r.lead === 0 && r.rowH <= 80, JSON.stringify(r));
  }
  assert.ok(await fits(page));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a level at the cap is set in heavier ink, not in the accent, and the row is done when every character has it', async () => {
  const { ctx, page, errors } = await open(1440, 2);
  const row = page.locator('#ledger .er').filter({ has: page.locator('.lvl') }).first();
  const k = await row.getAttribute('data-k');
  const field = (c) => page.locator('#ledger .er[data-k="' + k + '"] .lvl[data-c="' + c + '"]');
  const look = () => field('c1').evaluate((f) => { const s = getComputedStyle(f); return { weight: s.fontWeight, line: s.borderBottomColor, color: s.color, ink: getComputedStyle(f.closest('.er').querySelector('.nm')).color }; });
  const before = await look();
  await field('c1').click();
  assert.equal(await field('c1').evaluate((f) => getComputedStyle(f).outlineWidth), '2px', 'the focused field is outlined');
  await page.keyboard.type('100');
  await page.keyboard.press('Enter');
  await page.locator('#band h1').click();
  await page.waitForTimeout(400);
  const after = await look();
  assert.ok(Number(after.weight) >= 800 && Number(before.weight) < 800, before.weight + ' ' + after.weight);
  assert.equal(after.line, after.ink, 'no accent line on a finished level');
  assert.equal(after.color, after.ink);
  assert.ok(await page.locator('#ledger .er[data-k="' + k + '"].ol-r-out').count(), 'one of two is still missing');
  await field('c2').click();
  await page.keyboard.type('100');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  assert.ok(await page.locator('#ledger .er[data-k="' + k + '"].ol-r-slab').count());
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('only level rows have a leader', async () => {
  const { ctx, page, errors } = await open(1440, 1);
  assert.ok(await page.locator('#ledger .er .tr-lead').count() >= 30);
  await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  await page.waitForSelector('#ledger .er .tk');
  assert.equal(await page.locator('#ledger .er .tr-lead').count(), 0);
  assert.equal(await page.locator('#ledger .er.tr-has-fig').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone the find box label of a long list name is not cut off', async () => {
  const { ctx, page, errors } = await open(360, 2);
  const m = await page.evaluate(() => { const f = document.querySelector('#find'), c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(f).font; return { fits: c.measureText(f.placeholder).width <= f.clientWidth, label: f.getAttribute('aria-label') }; });
  assert.ok(m.fits, 'fits');
  assert.equal(m.label, 'Find in Classes and Jobs');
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
s = once(s, """return '<div class="lr er tr-row ' + rowRole(k) + (av.marked ? ' x' : '')""", """return '<div class="lr er tr-row ' + rowRole(k) + (e.val ? ' tr-has-fig' : '') + (av.marked ? ' x' : '')""")
s = once(s, """+ why + '</span>' + cells""", """+ why + (e.val ? '<span class="tr-lead" aria-hidden="true"></span>' : '') + '</span>' + cells""")
s = once(s, "placeholder=" + chr(34) + "' + esc(label) + '" + chr(34), "placeholder=" + chr(34) + "' + esc(SOLO_MQ && SOLO_MQ.matches && label.length > 15 ? 'Find in list' : label) + '" + chr(34))
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- level rows (look B): an underlined figure after a dotted leader; under the name on a phone ---- */
.er.tr-has-fig .c0 { align-items: center; column-gap: 0; }
.er.tr-has-fig .nm { flex: 0 1 auto; max-width: 100%; }
.er.tr-has-fig .p { margin-left: 8px; }
.er .tr-lead { flex: 1 1 0; min-width: 0; height: 14px; background: var(--leader); clip-path: inset(0 0 0 6px); }
.er .lvl { box-sizing: border-box; width: calc(100% - 4px); max-width: 52px; height: 40px; padding: 0 2px; border: 0; border-bottom: 2px solid var(--ink-3); border-radius: 0; background: transparent; color: var(--ink); text-align: right; font: 600 17px/1 var(--f-data); }
.er .lvl:focus { outline: 2px solid var(--seal); outline-offset: 2px; border-bottom-color: var(--seal); }
.er .lvl.on { color: var(--ink); font-weight: 800; border-bottom-color: var(--ink); }
.er .lvl.on:focus { border-bottom-color: var(--seal); }
@media (max-width: 1100px) {
  .er .lvl { width: calc(100% - 2px); max-width: 38px; height: 36px; padding: 0; font-size: 13px; }
}
@media (max-width: 700px) {
  .er.tr-row.tr-has-fig { grid-template-columns: minmax(0, 1fr) !important; padding-bottom: 6px; }
  .er.tr-has-fig .c0 { padding-top: 6px; padding-bottom: 0; }
  .er .tr-lead { display: none; }
  .er.tr-has-fig > .c, body.solo .er.tr-has-fig > .c { justify-items: start; min-height: 0; padding-left: 12px; }
  .er .lvl { width: 72px; max-width: 72px; height: 40px; text-align: left; font-size: 17px; }
}
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-overview.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-levels.test.js`.
2. `grep -c "tr-has-fig" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-levels.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 5` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 5` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 191`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-17-levels.result.md`, in this format:
```
# Result: B2-17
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-levels.test.js`
2. `git commit -m "B2-17: the level rows" -m "Brief: docs/tracker-move/vibe-jobs/B2-17-levels.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-17-levels.result.md && git commit -m "B2-17: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-17: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the five new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
