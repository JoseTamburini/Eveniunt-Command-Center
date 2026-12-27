# B2-11: the strip's checks, and three corrections to it (part 2b, plan jobs 12 and 13)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Checks that the strip of characters fits a phone, shows the same figures as the column heads and never writes the save. Three corrections they need: on a phone the strip is at most 44 px high; with six or more characters its percent is drawn at 13 px; the strip and the column heads use one and the same figure. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Jobs 12 and 13 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `d5834082a42b052f4d5e1e5c0bb1054ce676117d`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor d5834082a42b052f4d5e1e5c0bb1054ce676117d HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/command-center/check.js`, `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`, `tracker/src/app/tracker.css`, `tracker/src/app/ui.js`, `tracker/tests/tracker-safety-view.test.js`, `tracker/tests/tracker-strip.test.js`; and create `docs/tracker-move/vibe-jobs/B2-11-strip-checks.result.md`. Change them only by the two patches of section 9 and by `npm run build`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, every other test file, `package.json`, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- After patch 9A (tests only), on today's build: `tracker-strip.test.js` gives `# pass 8`, `# fail 2`; `tracker-safety-view.test.js` gives `# pass 9`, `# fail 0` (it guards something that already holds, and contains its own broken copy); the check C245 gives `0/1 passed`.
- After patch 9B and the build: `# pass 10`; `# pass 9`; `1/1 passed`.
- The eighteen Tracker browser test files give `# tests 155` and `# pass 155`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9A exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `TESTS`. Any error: ESCALATE.
3. Run `cd tracker && node tests/tracker-strip.test.js > r2-run.log 2>&1; node tests/tracker-safety-view.test.js > r3-run.log 2>&1; cd ..`, then `grep -E "^# (pass|fail)" tracker/r2-run.log tracker/r3-run.log`. Expected: in r2 `# pass 8` and `# fail 2`; in r3 `# pass 9` and `# fail 0`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log tracker/r3-run.log`.
4. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 1`, and `tail -1 tracker/c245.log` gives `0/1 passed; evidence/checks-only.json written`. Anything else: ESCALATE. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
5. Run the patch of section 9B exactly as written. Expected output: `PATCHED`. Any error: ESCALATE.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-strip.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^not ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `# pass 10`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 155`, `# pass 155`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the eight lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. The tests (run from the repository root)
```bash
python3 - <<'PYEOF'
import io
def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8', newline='').write(s)
def once(s, a, b):
    assert s.count(a) == 1, 'not found exactly once: ' + a[:70]
    return s.replace(a, b)

p = 'tracker/tests/tracker-strip.test.js'
s = rd(p)
s = once(s, "assert.ok(s.height <= 52, 'height ' + s.height);", "assert.ok(s.height <= 44, 'height ' + s.height);")
s = once(s, """test('with one character the strip is plain text'""", """test('with eight characters each strip figure is the figure of its column head, on a computer and on a phone', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width, 8);
    await show(page, 'mounts');
    await page.locator('#page .gh .c[data-gc="c1"]').first().click();
    await page.waitForTimeout(600);
    const s = await strip(page);
    assert.ok(s.cells[0].pct !== '0%', 'something is ticked: ' + s.cells[0].pct);
    const heads = width > 700 ? s.heads : [s.heads[0]];
    assert.deepEqual(s.cells.slice(0, heads.length).map((c) => c.pct), heads, 'at ' + width);
    if (width <= 700) assert.equal(await page.locator('#charbar .tr-who-pct').first().evaluate((e) => getComputedStyle(e).fontSize), '13px');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('with one character the strip is plain text'""")
wr(p, s)

p = 'tracker/tests/tracker-safety-view.test.js'
s = rd(p)
s = once(s, """test('TR-D2 control: a real tick does change the stored save""", """// TR-D2 (strip): choosing whose figures are shown only changes what is shown.
async function chooseInStrip(page) {
  await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  await page.waitForSelector('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(600);
  const before = await readSave(page);
  await page.click('#charbar button[data-solo="c2"]');
  await page.locator('#charbar button[data-solo="c1"]').focus();
  await page.keyboard.press('Enter');
  await page.click('#charbar button[data-solo="c2"]');
  await page.waitForTimeout(800);
  return before;
}
for (const width of [1440, 360]) {
  test('TR-D2 strip at ' + width + ': choosing a character leaves the save unchanged', async () => {
    const { ctx, page, errors } = await openTracker(width);
    const before = await chooseInStrip(page);
    assert.equal(await readSave(page), before, 'the stored save is identical (same revision, same content)');
    const dev = await readDevice(page);
    assert.equal(dev.ui.solo, 'c2', 'the device record did keep the choice');
    assert.deepEqual(Object.keys(dev).filter((k) => !DEVICE_KEYS.includes(k)), [], 'no new key in the device record');
    assert.deepEqual(Object.keys(dev.ui).filter((k) => !UI_KEYS.includes(k)), [], 'no new key in its "ui" part');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
test('TR-D2 strip control: a copy whose strip writes the save is caught', async () => {
  const fs = require('fs'), os = require('os');
  const built = fs.readFileSync(path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html'), 'utf8');
  const good = 'UI.solo = b.dataset.solo; persist();';
  assert.equal(built.split(good).length, 2, 'the line to break is there once');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'strip-'));
  const file = path.join(dir, 'broken.html');
  fs.writeFileSync(file, built.replace(good, () => good + ' ST.settings.links = !ST.settings.links; save();'));
  const { ctx, page } = await openTracker(1440, 'file://' + file);
  const before = await chooseInStrip(page);
  assert.notEqual(await readSave(page), before);
  await ctx.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('TR-D2 control: a real tick does change the stored save""")
s = once(s, "async function openTracker(width) {", "async function openTracker(width, url) {")
s = once(s, "await page.goto(URL);", "await page.goto(url || URL);")
wr(p, s)

p = 'tracker/command-center/check.js'
s = rd(p)
a = """      // seen failing: one rule broken by an added style on each copy
      const broken = async (name, w, n, css, test) => {
        const { ctx, page, errors } = await openTr(w, n, true);
        await page.addStyleTag({ content: css }); await page.waitForTimeout(150);
        const good = await test(page); await ctx.close();
        ck[name + ' SeenFailing'] = !good;
      };
"""
s = once(s, a, """      // (7) the strip of characters (docs/tracker-move/build-plan-2.md, job 13): eight characters, every cell in view, at
      // most 44 px high on a phone and pinned at the top while scrolling, no figure clipped, each figure that of its column head
      const stripTr = async (w) => {
        const o = await openTr(w, 8, true);
        await o.page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
        await o.page.waitForSelector('.gh .c[data-gc="c1"]');
        await o.page.locator('.gh .c[data-gc="c1"]').first().click();
        await o.page.waitForTimeout(600);
        return o;
      };
      const stripM = (page) => page.evaluate(() => {
        const s = document.querySelector('#charbar'), box = s.getBoundingClientRect();
        const heads = [...document.querySelectorAll('#lh .c')];
        const cells = [...s.querySelectorAll('button')].map((b, i) => {
          const r = b.getBoundingClientRect(), pc = b.querySelector('.tr-who-pct'), p = pc.getBoundingClientRect(), seen = !!heads[i] && getComputedStyle(heads[i]).display !== 'none';
          return { pct: pc.textContent, head: seen ? heads[i].querySelector('.pc').textContent : null, h: Math.round(r.height), inside: r.left >= box.left - 0.5 && r.right <= box.right + 0.5, fits: p.left >= r.left - 0.5 && p.right <= r.right + 0.5 };
        });
        return { n: cells.length, h: Math.round(box.height), wide: document.documentElement.scrollWidth - innerWidth, cells };
      });
      const stripGood = (m, w) => m.n === 8 && m.wide <= 0 && m.cells[0].pct !== '0%' && m.cells.filter((c) => c.head !== null).length === (w <= 700 ? 1 : 8) && m.cells.every((c) => (c.head === null || c.pct === c.head) && c.h >= (w <= 700 ? 40 : 36)) && (w > 700 || (m.h <= 44 && m.cells.every((c) => c.inside && c.fits)));
      for (const w of [360, 390, 1440]) {
        const { ctx, page, errors } = await stripTr(w);
        const m = await stripM(page); const k = 'strip ' + w + ' x8'; ck[k] = stripGood(m, w); if (!ck[k]) det[k] = m;
        if (w <= 700) {
          await page.evaluate(() => window.scrollTo(0, 3000)); await page.waitForTimeout(200);
          const top = await page.evaluate(() => Math.round(document.querySelector('#charbar').getBoundingClientRect().top));
          if (Math.abs(top) > 1) { ck[k] = false; det[k] = { pinnedAt: top }; }
        }
        await done(ctx, errors, k);
      }
      const stripBroken = async (name, spoil) => {
        const { ctx, page } = await stripTr(360);
        await spoil(page); await page.waitForTimeout(150);
        const good = stripGood(await stripM(page), 360); await ctx.close();
        ck[name + ' SeenFailing'] = !good;
      };
      await stripBroken('strip height', (p) => p.addStyleTag({ content: '.tr-who { padding-bottom: 12px !important; }' }));
      await stripBroken('strip clipped', (p) => p.addStyleTag({ content: '.tr-who .tr-who-pct { font-size: 22px !important; }' }));
      await stripBroken('strip figure', (p) => p.evaluate(() => { document.querySelector('#lh .c .pc').textContent = '99%'; }));
""" + a)
s = once(s, "'The Tracker in look B, navigation (hosted page, real clicks)", "'The Tracker in look B, navigation and character strip (hosted page, real clicks)")
s = once(s, "Object.keys(ck).length === 62 && errAll.length === 0", "Object.keys(ck).length === 68 && errAll.length === 0")
s = once(s, "thirteen of the results are copies with one rule broken", "sixteen of the results are copies with one rule broken")
wr(p, s)
print('TESTS')
PYEOF
```

### 9B. The corrections (run from the repository root)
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
s = once(s, """  function headCells(t) {
""", """  // one figure for a character, the same in the column head and in the strip: whole numbers where the cell is narrow
  // (a column under 44 px, or a strip of six or more on a phone)
  function figTxt(d, n) { var narrow = soloOn() ? ST.chars.length >= 6 : colWidth() < 44; return narrow ? (n ? Math.floor(100 * d / n) + '%' : '–') : pctTxt(d, n); }
  function headCells(t) {
""")
s = once(s, """(colWidth() < 44 ? (n ? Math.floor(100 * d / n) + '%' : '–') : pctTxt(d, n)) + '</span></span>';""", """figTxt(d, n) + '</span></span>';""")
s = once(s, """textContent = ST.chars.length >= 6 ? (m ? Math.floor(100 * d / m) + '%' : '–') : pctTxt(d, m);""", """textContent = figTxt(d, m);""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p)
s = once(s, "gap: 0; padding: 4px 8px; overflow: hidden; }", "gap: 0; padding: 0 8px 4px; overflow: hidden; }")
s = once(s, ".tr-who.tr-many .tr-who-pct { font-size: 11px; }", ".tr-who.tr-many .tr-who-pct { font-size: 13px; }")
wr(p, s)

print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly eight lines, in this order: ` M tracker/command-center/check.js`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-safety-view.test.js`, ` M tracker/tests/tracker-strip.test.js`.
2. `grep -c "function figTxt" tracker/src/app/ui.js` -> `1`.
3. `grep -c "strip clipped" tracker/command-center/check.js` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html package.json crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the eight lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 2 printed `TESTS`; step 5 printed `PATCHED`.
- [ ] Steps 3 and 4 showed `# pass 8` `# fail 2`, `# pass 9` `# fail 0` and `0/1 passed` before the corrections.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 10` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 155`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-11-strip-checks.result.md`, in this format:
```
# Result: B2-11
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
1. `git add tracker/command-center/check.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-safety-view.test.js tracker/tests/tracker-strip.test.js`
2. `git commit -m "B2-11: the strip checked, and three corrections" -m "Brief: docs/tracker-move/vibe-jobs/B2-11-strip-checks.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-11-strip-checks.result.md && git commit -m "B2-11: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-11: record the result`; only the allowed files changed; the changed files are byte-identical to the two patches of section 9; the new checks fail on the base build and pass after; the browser tests and unit tests pass; `tracker/src/core/save.js` is untouched.
