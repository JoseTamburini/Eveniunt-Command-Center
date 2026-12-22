# B2-F6: fixes from the third outside review (a level is never overwritten or lost without the player knowing)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The third outside review of part 2a found: a level typed and then put back could overwrite a newer level from another window; a row that stopped matching the filter lost what was typed; the focused control in the phone's Index sheet could end up out of view. This job fixes all three. When this window and another both changed the same level, the player is now asked which to keep. Tests first.

## 2. Why
Part of the Tracker move into the new look, part 2a. The findings and the owner's ruling are in `docs/tracker-move/review-2a-adjudication.md` (Round 3).

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `ef9cf0ad70636350e9e19c46135a7bb0791e538a`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor ef9cf0ad70636350e9e19c46135a7bb0791e538a HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-review3.test.js` and `docs/tracker-move/vibe-jobs/B2-F6-review3.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/tracker.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has seven tests. On today's build all seven give `not ok`. After the change all seven pass. It takes about one minute.
- The check C245 passes today and must still pass after the change (62 results).
- The twelve Tracker browser test files give `# tests 103` and `# pass 103`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-review3.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-review3.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 7`, `# pass 0`, `# fail 7`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these three lines, in this order: ` M package.json`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-review3.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-review3.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: seven `ok` lines, `# pass 7`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `grep -E "^(PASS|FAIL) C245" tracker/c245.log | cut -c1-50` gives `PASS C245 The Tracker in look B, navigation (hoste`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 103`, `# pass 103`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the six lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-review3.test.js`
```js
'use strict';
// Third outside review of part 2a: a level that was typed and put back never overwrites a newer one; when this window and
// another both changed the same level the player is asked which to keep; a row being typed in stays on screen although a
// filter no longer matches it; and the focused control in the phone's Index sheet is in view after a redraw.
// Real keys and clicks in the built single file. Run: cd tracker && node tests/tracker-review3.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

const ready = (p) => p.waitForFunction(() => window.__tracker && window.__tracker.ST, null, { timeout: 30000 });
const show = async (p, sid) => { await p.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid); await p.waitForTimeout(300); };

async function open(width, height, withOther) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.fill('[data-name="0"]', 'Alba');
  await page.fill('[data-name="1"]', 'Brio');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(900);
  let other = null;
  if (withOther) {
    other = await ctx.newPage();
    other.setDefaultTimeout(8000);
    other.on('pageerror', (e) => errors.push(e.message));
    other.on('dialog', (d) => d.accept());
    await other.goto(URL);
    await ready(other);
    await other.waitForTimeout(1500);
    await page.bringToFront();
  }
  return { ctx, page, other, errors };
}

const field = (p, k, c) => p.locator('.lvl[data-k="' + k + '"][data-c="' + c + '"]');
const saved = (p, k, c) => p.evaluate((a) => window.__tracker.ST.vals[a[1]][a[0]], [k, c]);
const keys = async (p) => [await p.locator('.lvl[data-c="c2"]').nth(0).getAttribute('data-k'), await p.locator('.lvl[data-c="c2"]').nth(1).getAttribute('data-k')];
async function reloaded(p, k, c) {
  await p.waitForTimeout(1500);
  await p.reload();
  await ready(p);
  await p.waitForTimeout(800);
  return saved(p, k, c);
}
// the other window saves a level in another row, or in the row given
async function otherSaves(other, page, k, c, value) {
  await show(other, 'levels');
  await field(other, k, c).fill(value);
  await other.keyboard.press('Tab');
  await page.waitForFunction((a) => String(window.__tracker.ST.vals[a[1]][a[0]]) === a[2], [k, c, value], { timeout: 8000 });
  await page.waitForTimeout(1200);
}

const selectAndType = async (page, text) => { await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(text); };

// this window holds the cursor in a level that was saved as 55; the other window then saves 88 in the same field
async function clash(typed) {
  const x = await open(800, 900, true);
  await show(x.page, 'levels');
  const [k] = await keys(x.page);
  await field(x.page, k, 'c1').fill('55');
  await x.page.keyboard.press('Tab');
  await x.page.waitForTimeout(900);
  await field(x.page, k, 'c1').click();
  for (const t of typed) await selectAndType(x.page, t);
  await otherSaves(x.other, x.page, k, 'c1', '88');
  await x.page.bringToFront();
  return Object.assign(x, { k });
}

test('a level typed and then put back never overwrites the newer one from another window', async () => {
  const { ctx, page, errors, k } = await clash(['78', '55']);
  assert.equal(await field(page, k, 'c1').inputValue(), '88', 'the field shows what is saved now');
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('#dlg[open]').count(), 0, 'nothing to ask');
  assert.equal(await reloaded(page, k, 'c1'), 88);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the same after the redraw: put back to the old value, the newer one still stays', async () => {
  const { ctx, page, errors, k } = await clash(['78']);
  await selectAndType(page, '55');
  await page.keyboard.press('Tab');
  assert.equal(await field(page, k, 'c1').inputValue(), '88');
  assert.equal(await reloaded(page, k, 'c1'), 88);
  assert.deepEqual(errors, []);
  await ctx.close();
});

const answers = [
  ['keeping the saved value', async (page) => page.click('#dlg[open] [data-close].btn'), 88],
  ['using the typed value', async (page) => page.click('#lvl-mine'), 78],
  ['closing the question', async (page) => page.keyboard.press('Escape'), 88]
];
for (const [name, answer, want] of answers) {
  test('both windows changed the level: the player is asked, and ' + name + ' gives ' + want, async () => {
    const { ctx, page, errors, k } = await clash(['78']);
    await page.keyboard.press('Tab');
    await page.waitForSelector('#dlg[open] #lvl-mine', { timeout: 4000 });
    assert.equal(await saved(page, k, 'c1'), 88, 'nothing is overwritten before the answer');
    const text = await page.locator('#dlg').textContent();
    assert.ok(text.includes('Alba') && text.includes('78') && text.includes('88'), 'it names the character and both values: ' + text);
    await answer(page);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#dlg[open]').count(), 0);
    assert.equal(await field(page, k, 'c1').inputValue(), String(want), 'the field shows the outcome');
    assert.equal(await reloaded(page, k, 'c1'), want);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('a row that stops matching the filter while it is typed in stays, and the typing can be finished', async () => {
  const { ctx, page, other, errors } = await open(800, 900, true);
  await show(page, 'levels');
  const [k] = await keys(page);
  await field(page, k, 'c2').fill('100');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(900);
  await page.click('[data-filter="missing"]');
  await page.waitForTimeout(400);
  await field(page, k, 'c2').click();
  await selectAndType(page, '7');
  await otherSaves(other, page, k, 'c1', '100');
  await page.bringToFront();
  assert.equal(await field(page, k, 'c2').count(), 1, 'the row is still there');
  assert.equal(await saved(page, k, 'c2'), 100, 'nothing is saved yet');
  await page.keyboard.type('8');
  await page.keyboard.press('Tab');
  assert.equal(await reloaded(page, k, 'c2'), 78);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the focused folder in the Index sheet is in view after a redraw', async () => {
  const { ctx, page, other, errors } = await open(360, 800, true);
  await show(page, 'mounts');
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  await page.locator('#tr-sheet details[open] > summary').filter({ hasText: 'Collections' }).click();
  await page.waitForTimeout(300);
  for (let i = 0; i < 80; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement.tagName === 'SUMMARY' && document.activeElement.textContent.includes('Gold Saucer'))) break; }
  await show(other, 'levels');
  await other.locator('.lvl').first().fill('50');
  await other.keyboard.press('Tab');
  await page.waitForTimeout(1800);
  const at = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { name: document.activeElement.textContent.includes('Gold Saucer'), top: r.top >= 0, bottom: r.bottom <= innerHeight + 1 }; });
  assert.deepEqual(at, { name: true, top: true, bottom: true });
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

# the focused control of the sheet is brought into view
s = once(s, """      again.focus({ preventScroll: true });
""", """      again.focus({ preventScroll: true }); again.scrollIntoView({ block: 'nearest' });
""")

# the row being typed in is shown although the filter no longer matches it
s = once(s, """.filter(function (k) { return passes(k, q); });
      if (!keys.length) return;""", """.filter(function (k) { return passes(k, q) || (DRAFT && DRAFT.k === k); });
      if (!keys.length) return;""")

# a redraw: the typed text comes from the draft, not from the field
s = once(s, """v: a.value, typed: !!a.dataset.typed, s: null""", """v: a.value, s: null""")
s = once(s, """    if (!n) return;
    n.focus({ preventScroll: true });
    // a level nobody typed keeps what the redraw drew: that is the saved value, which may be newer than the old one
    if (keep.id || keep.typed) n.value = keep.v;
    if (keep.typed) n.dataset.typed = '1';
""", """    if (!keep.id && (!n || n.offsetParent === null)) { settleDraft(); return; } // the field is gone: finish the edit now
    if (!n) return;
    n.focus({ preventScroll: true });
    // the find box keeps its text; a level shows the draft, or else what is saved now (a reverted draft is dropped)
    if (keep.id) n.value = keep.v;
    else if (draftFor(n)) { if (DRAFT.v === DRAFT.base) DRAFT = null; else n.value = DRAFT.v; }
""")

s = once(s, """    if (e.target.classList && e.target.classList.contains('lvl')) e.target.dataset.typed = '1';
""", """    if (e.target.classList && e.target.classList.contains('lvl')) noteTyping(e.target);
""")
s = once(s, """      if (REDRAWING || !e.target.isConnected) return; // a redraw took the field away: keep typing in the new one, save on Tab
      commitLevel(e.target); return;
""", """      if (!REDRAWING && draftFor(e.target)) settleDraft(); // during a redraw the draft lives on into the new field
      return;
""")

a = s.index("""  function commitLevel(inp) {""")
b = s.index("""  window.addEventListener('popstate', route);""")
s = s[:a] + """  // A level being typed is held here until the player leaves the field, so a redraw can replace the field any number
  // of times. "base" is what was saved when the typing began: it tells apart "put back", "only I changed it" and
  // "another window or device changed it too".
  var DRAFT = null;
  function savedText(c, k) { var v = (ST.vals[c] || {})[k]; return v == null ? '' : String(v); }
  function draftFor(inp) { return !!DRAFT && DRAFT.k === inp.dataset.k && DRAFT.c === inp.dataset.c; }
  function noteTyping(inp) {
    if (!draftFor(inp)) { settleDraft(); DRAFT = { k: inp.dataset.k, c: inp.dataset.c, v: '', base: savedText(inp.dataset.c, inp.dataset.k) }; }
    DRAFT.v = inp.value;
  }
  function showSaved(c, k) { $$('.lvl[data-k="' + CSS.escape(k) + '"][data-c="' + c + '"]', $('#page')).forEach(function (n) { n.value = savedText(c, k); }); }
  function saveLevel(c, k, value) {
    ET.setValue(ST, c, k, value, IDX.byKey.get(k).e);
    var added = followLinks(c, ST.ticks[c][k] ? [k] : [], { levels: [k] });
    refreshAfter([k].concat(added)); announceLinks(c, added);
  }
  function settleDraft() {
    var d = DRAFT; DRAFT = null;
    if (!d || !ST.chars.some(function (c) { return c.id === d.c; })) return;
    var now = savedText(d.c, d.k);
    if (d.v === now) return;
    if (d.v === d.base) { showSaved(d.c, d.k); return; } // typed and put back: the newer value stays
    if (now === d.base) { saveLevel(d.c, d.k, d.v); return; }
    showSaved(d.c, d.k); askLevel(d, now);
  }
  function askLevel(d, now) {
    var word = function (v) { return esc(v === '' ? 'empty' : v); };
    setTimeout(function () {
      whenDialogFree(function () {
        openDialog('<h3>Which level should be kept?</h3><p class="help">' + esc(charName(d.c)) + ', ' + esc(IDX.byKey.get(d.k).e.n) + ': another window or device saved <b>' + word(now) + '</b> while you were typing <b>' + word(d.v) + '</b>. Closing this keeps ' + word(now) + '.</p>' +
          '<div class="row" style="margin-top:16px"><button type="button" class="btn" data-close>Keep ' + word(now) + '</button><button type="button" class="btn ghost" id="lvl-mine">Use ' + word(d.v) + '</button></div>', function () {
          $('#lvl-mine').onclick = function () { closeDialog(); saveLevel(d.c, d.k, d.v); showSaved(d.c, d.k); };
        });
      });
    }, 0);
  }
  // Leaving the field or pressing Enter finishes the edit (when only the window loses focus the field stays active).
  document.addEventListener('focusout', function (e) { if (!REDRAWING && e.target.classList && e.target.classList.contains('lvl') && document.activeElement !== e.target && draftFor(e.target)) settleDraft(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('lvl') && draftFor(e.target)) settleDraft(); });
""" + s[b:]
wr(p, s)

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-review2.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly six lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-review3.test.js`.
2. `grep -c "function settleDraft" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-review3.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/tracker.css tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the six lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 7` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 7` and `# fail 0`.
- [ ] Step 8 showed `PASS C245` and `1/1 passed`.
- [ ] Step 9 showed `# tests 103`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-F6-review3.result.md`, in this format:
```
# Result: B2-F6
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
1. `git add package.json tracker/src/app/ui.js tracker/tests/tracker-review3.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-F6: the fixes from the third outside review" -m "Brief: docs/tracker-move/vibe-jobs/B2-F6-review3.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-F6-review3.result.md && git commit -m "B2-F6: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-F6: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the seven new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
