# B2-12: names in the strip (part 2b)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The owner's choice for names that do not fit in the strip of characters. On a computer the full names wrap onto further rows instead of scrolling sideways. On a phone, names that would be cut to the same letters give way to the character's number (1 to 8), in the strip and in the column head. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Owner's decision of 2026-12-27, taken at the checkpoint after job 13 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `e71c3bef24ed818066d9a00e21f596efc09f011e`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor e71c3bef24ed818066d9a00e21f596efc09f011e HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/command-center/check.js`, `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`, `tracker/src/app/tracker.css`, `tracker/src/app/ui.js`, `tracker/tests/tracker-strip.test.js`; and create `docs/tracker-move/vibe-jobs/B2-12-strip-names.result.md`. Change them only by the two patches of section 9 and by `npm run build`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, every other test file, `package.json`, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- After patch 9A (tests only), on today's build: `tracker-strip.test.js` gives `# pass 11`, `# fail 4`; the check C245 gives `0/1 passed`.
- After patch 9B and the build: `# pass 15`; `1/1 passed`.
- The eighteen Tracker browser test files give `# tests 160` and `# pass 160`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9A exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `TESTS`. Any error: ESCALATE.
3. Run `cd tracker && node tests/tracker-strip.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^# (pass|fail)" tracker/r2-run.log`. Expected: `# pass 11` and `# fail 4`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 1`, and `tail -1 tracker/c245.log` gives `0/1 passed; evidence/checks-only.json written`. Anything else: ESCALATE. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
5. Run the patch of section 9B exactly as written. Expected output: `PATCHED`. Any error: ESCALATE.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-strip.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^not ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `# pass 15`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 160`, `# pass 160`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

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
s = once(s, "async function open(width, chars) {", "async function open(width, chars, names = NAMES) {")
s = once(s, """  for (let i = 0; i < chars; i++) await page.fill('[data-name="' + i + '"]', NAMES[i]);""", """  if (names) for (let i = 0; i < chars; i++) await page.fill('[data-name="' + i + '"]', names[i]);""")
s = once(s, """test('with one character the strip is plain text'""", """// Owner's choice (2026-12-27): on a computer the full names wrap onto further rows; on a phone, names that would be cut to
// the same letters give way to the character's number (1 to 8), in the strip and in the column head.
const names = (page) => page.locator('#charbar .tr-who-name').allTextContents();
const headName = (page) => page.evaluate(() => [...document.querySelectorAll('#page .lh .c')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => c.querySelector('.nm').textContent));

test('on a computer eight characters wrap onto more rows: every full name in view, nothing to scroll', async () => {
  for (const width of [1440, 900]) {
    const { ctx, page, errors } = await open(width, 8);
    await show(page, 'mounts');
    const m = await page.evaluate(() => {
      const s = document.querySelector('#charbar'), box = s.getBoundingClientRect();
      const r = [...s.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
      return { inside: r.filter((x) => x.left >= box.left - 0.5 && x.right <= box.right + 0.5 && x.top >= box.top - 0.5 && x.bottom <= box.bottom + 0.5).length, rows: new Set(r.map((x) => Math.round(x.top))).size, over: s.scrollWidth - s.clientWidth, wide: document.documentElement.scrollWidth - window.innerWidth };
    });
    assert.equal(m.inside, 8, 'all in view at ' + width + ': ' + JSON.stringify(m));
    assert.ok(m.over <= 0 && m.wide <= 0, 'nothing to scroll sideways: ' + JSON.stringify(m));
    assert.ok(width === 1440 ? m.rows === 2 : m.rows >= 2, 'rows at ' + width + ': ' + m.rows);
    assert.deepEqual(await names(page), NAMES);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('on a phone eight unnamed characters show their numbers, in the strip and in the column head', async () => {
  const { ctx, page, errors } = await open(360, 8, null);
  await show(page, 'mounts');
  assert.deepEqual(await names(page), ['1', '2', '3', '4', '5', '6', '7', '8']);
  assert.deepEqual(await headName(page), ['1']);
  await page.click('#charbar button[data-solo="c3"]');
  await page.waitForTimeout(500);
  assert.deepEqual(await headName(page), ['3']);
  assert.ok((await page.locator('#charbar button[data-solo="c3"]').getAttribute('aria-label')).startsWith('Character 3, '), 'the full name is still said');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone only the names that would look the same become numbers', async () => {
  const list = ['Alba Eveniunt', 'Alba Otherworld'].concat(NAMES.slice(2));
  const { ctx, page, errors } = await open(360, 8, list);
  await show(page, 'mounts');
  assert.deepEqual(await names(page), ['1', '2'].concat(NAMES.slice(2)));
  assert.deepEqual(await headName(page), ['1']);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone names that can be told apart stay as they are', async () => {
  for (const [chars, list, want] of [[8, NAMES, NAMES], [2, null, ['Character 1', 'Character 2']]]) {
    const { ctx, page, errors } = await open(360, chars, list);
    await show(page, 'mounts');
    assert.deepEqual(await names(page), want);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('when the screen gets wider the names come back, also on the Overview', async () => {
  const { ctx, page, errors } = await open(360, 5, null);
  assert.deepEqual(await names(page), ['1', '2', '3', '4', '5']);
  await page.setViewportSize({ width: 700, height: 800 });
  await page.waitForTimeout(700);
  assert.deepEqual(await names(page), [1, 2, 3, 4, 5].map((n) => 'Character ' + n));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with one character the strip is plain text'""")
wr(p, s)

p = 'tracker/command-center/check.js'
s = rd(p)
s = once(s, "return { pct: pc.textContent, head:", "return { name: b.querySelector('.tr-who-name').textContent, pct: pc.textContent, head:")
s = once(s, "(w > 700 || (m.h <= 44 && m.cells.every((c) => c.inside && c.fits)));", "m.cells.every((c) => c.inside) && (w > 700 || (m.h <= 44 && m.cells.every((c, i) => c.fits && c.name === String(i + 1))));")
s = once(s, """      const stripBroken = async (name, spoil) => {
        const { ctx, page } = await stripTr(360);
        await spoil(page); await page.waitForTimeout(150);
        const good = stripGood(await stripM(page), 360); await ctx.close();""", """      const stripBroken = async (name, spoil, w = 360) => {
        const { ctx, page } = await stripTr(w);
        await spoil(page); await page.waitForTimeout(150);
        const good = stripGood(await stripM(page), w); await ctx.close();""")
s = once(s, """      await stripBroken('strip height',""", """      await stripBroken('strip wrap', (p) => p.addStyleTag({ content: '.tr-who { flex-wrap: nowrap !important; overflow-x: auto !important; }' }), 1440);
      await stripBroken('strip names', (p) => p.evaluate(() => { document.querySelector('#charbar .tr-who-name').textContent = 'Char'; }));
      await stripBroken('strip height',""")
s = once(s, "Object.keys(ck).length === 68 && errAll.length === 0", "Object.keys(ck).length === 70 && errAll.length === 0")
s = once(s, "sixteen of the results are copies with one rule broken", "eighteen of the results are copies with one rule broken")
wr(p, s)
print('TESTS')
PYEOF
```

### 9B. The change (run from the repository root)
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
s = once(s, """      cell.querySelector('.tr-who-name').textContent = c.name;
""", "")
s = once(s, """    var on = who.querySelector('button.on');
    if (on && (on.offsetLeft < who.scrollLeft || on.offsetLeft + on.offsetWidth > who.scrollLeft + who.clientWidth)) who.scrollLeft = on.offsetLeft;
  }
""", """    fitNames();
  }
  // the names in the strip. On a phone, names that would be cut to the same letters give way to the character's number
  // (owner's choice, 2026-12-27), there and in the column head; all are measured in the heavier face of the pressed one,
  // so that choosing a character changes no name
  function fitNames() {
    var who = $('#charbar'); if (!who || !ST || who.children.length !== ST.chars.length) return;
    var cells = [].slice.call(who.children), number = {};
    if (soloOn() && cells[0].clientWidth > 2) {
      var face = getComputedStyle(cells[0].querySelector('.tr-who-name')), pen = document.createElement('canvas').getContext('2d');
      pen.font = face.fontStyle + ' 600 ' + face.fontSize + ' ' + face.fontFamily;
      var room = cells[0].clientWidth - 2, seen = Object.create(null);
      ST.chars.forEach(function (c, i) {
        var text = c.name;
        if (pen.measureText(text).width > room) { while (text && pen.measureText(text + '…').width > room) text = text.slice(0, -1); }
        text = text.trim();
        if (seen[text] === undefined) seen[text] = i; else number[i] = number[seen[text]] = true;
      });
    }
    ST.chars.forEach(function (c, i) {
      var el = cells[i].querySelector('.tr-who-name'), want = number[i] ? String(i + 1) : c.name;
      if (el.textContent !== want) el.textContent = want;
    });
    [].forEach.call(document.querySelectorAll('#page .lh .c .nm'), function (el, i) {
      var n = i % ST.chars.length;
      el.textContent = number[n] ? String(n + 1) : colName(ST.chars[n]);
    });
  }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitNames);
""")
s = once(s, "resizeTimer = setTimeout(function () { var l = $('#ledger');", "resizeTimer = setTimeout(function () { fitNames(); var l = $('#ledger');")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p)
s = once(s, ".tr-who { position: relative; display: flex; gap: 8px; padding: 12px 24px 0; overflow-x: auto; overflow-y: hidden; background: var(--slab); color: var(--on-slab-2); }",
".tr-who { position: relative; display: flex; flex-wrap: wrap; gap: 4px 8px; padding: 12px 24px 0; background: var(--slab); color: var(--on-slab-2); }")
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M tracker/command-center/check.js`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, ` M tracker/tests/tracker-strip.test.js`.
2. `grep -c "function fitNames" tracker/src/app/ui.js` -> `1`.
3. `grep -c "strip wrap" tracker/command-center/check.js` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html package.json crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 2 printed `TESTS`; step 5 printed `PATCHED`.
- [ ] Steps 3 and 4 showed `# pass 11` `# fail 4` and `0/1 passed` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 15` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 160`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-12-strip-names.result.md`, in this format:
```
# Result: B2-12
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
1. `git add tracker/command-center/check.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-strip.test.js`
2. `git commit -m "B2-12: names in the strip" -m "Brief: docs/tracker-move/vibe-jobs/B2-12-strip-names.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-12-strip-names.result.md && git commit -m "B2-12: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-12: record the result`; only the allowed files changed; the changed files are byte-identical to the two patches of section 9; the new checks fail on the base build and pass after; the browser tests and unit tests pass; `tracker/src/core/save.js` is untouched.
