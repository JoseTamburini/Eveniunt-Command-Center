# B2-F1: review fixes S1 to S4 and O2 (focus across a resize, and the Index sheet as a real modal)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
An outside review of part 2a (Codex) found five faults in the Tracker's new navigation and focus code. This job fixes all five, tests first: (S1) a level field of the second character loses the cursor when the screen narrows past 700 px, because on a phone only the first character is shown; (S4) a selection in the find box collapses to the end after a resize that changes only the height; (S2) while the phone's Index sheet is open the status line's Undo, the bottom bar and the page behind it can still be reached; (S3) Tab inside the sheet stops on controls inside closed folders, and a redraw from another window's save drops the focus; (O2) the sheet reopens scrolled where it was, with Close out of view. A redraw also no longer saves a half-typed level on its own.

## 2. Why
Part of the Tracker move into the new look, part 2a. The review is recorded in `docs/tracker-move/review-2a-adjudication.md`; the owner chose to fix everything it asked for before the ship decision. Nothing about the save changes: a level is still saved only when the player leaves the field.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `78811a1dd26b304f22d008e73823bb1a75527898`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor 78811a1dd26b304f22d008e73823bb1a75527898 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-sheet-focus.test.js` and `docs/tracker-move/vibe-jobs/B2-F1-focus-sheet.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/src/app/shared.css`, `tracker/src/app/live.js`, every other test file, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted. The new test file has six tests and takes about 40 seconds.
- On today's build all six new tests give `not ok` (the first failing on the cursor after the resize in S1). After the change all six pass.
- The patch changes only `tracker/src/app/ui.js` and the list of browser tests in `package.json`. No CSS change, no change to what is saved.
- The eight older Tracker browser test files give `# tests 74` and `# pass 74` today; with the new file `# tests 80` and `# pass 80`. They take about 12 minutes.
- One older test ("hosted site: cloud sync signs in once (gate 1E)") is known to be flaky: if it alone fails, run the whole command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (about 3 minutes, passwordless `sudo`; wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-sheet-focus.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-sheet-focus.test.js > sheet-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/sheet-run.log | cut -c1-70`. Expected exactly eight lines: six lines starting `not ok 1` to `not ok 6`, then `# pass 0` and `# fail 6`. If any test passes, ESCALATE with the output. Then `rm tracker/sheet-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these three lines, in this order: ` M package.json`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-sheet-focus.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:` that names `tracker/dist/eveniunt-tracker.html`, `tracker/site/sw.js` and `tracker/site/index.html`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-sheet-focus.test.js > sheet-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/sheet-run.log | cut -c1-70`. Expected: six `ok` lines, `# pass 6`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/sheet-run.log | head -40`. Then `rm tracker/sheet-run.log`.
8. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-gameorder-ui.test.js tests/tracker-sheet-focus.test.js > old-run.log 2>&1; cd ..` (about 12 minutes; wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 80`, `# pass 80`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
9. These runs rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the six lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them, and do not change any backslash.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-sheet-focus.test.js`
```js
'use strict';
// Outside review of part 2a, fixes S1 to S4 and O2: a level field or the find box keeps its place across the 700/701 px
// breakpoint and a height-only resize, and the phone's Index sheet is a real modal (the page behind it cannot be reached,
// Tab stays on visible controls, focus survives a redraw, the sheet opens at its top). Real keys and clicks in the built
// single file. Run: cd tracker && node tests/tracker-sheet-focus.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');
const NAMES = ['Alba Eveniunt', 'Brio Eveniunt'];

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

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
  for (let i = 0; i < 2; i++) await page.fill(`[data-name="${i}"]`, NAMES[i]);
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(900);
  let other = null;
  if (withOther) {
    other = await ctx.newPage();
    other.on('pageerror', (e) => errors.push(e.message));
    other.on('dialog', (d) => d.accept());
    await other.goto(URL);
    await other.waitForSelector('.page');
    await other.evaluate(() => { window.__tracker.ST.settings.links = false; });
    await page.bringToFront();
  }
  return { ctx, page, other, errors };
}
const show = (p, sid) => p.evaluate((s) => { window.__tracker.setView('sec', s); window.__tracker.openAll(); }, sid);
const active = (page) => page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, id: a.id, cls: a.className, value: a.value === undefined ? null : a.value, shown: a.offsetParent !== null, c: a.dataset ? a.dataset.c || null : null, start: a.selectionStart, end: a.selectionEnd }; });

test('S1: the level field of the second character keeps the cursor when the screen narrows past 700 px', async () => {
  const { ctx, page, errors } = await open(701, 900, false);
  await show(page, 'levels');
  const mine = page.locator('.lvl[data-c="c2"]').first();
  const key = await mine.getAttribute('data-k');
  await mine.click();
  await page.keyboard.type('9');
  await page.setViewportSize({ width: 700, height: 900 });
  await page.waitForTimeout(800);
  const a = await active(page);
  assert.deepEqual([a.cls.split(' ').includes('lvl'), a.c, a.shown, a.value], [true, 'c2', true, '9'], 'the cursor is still in the level field of the second character, which is shown');
  assert.equal(await page.evaluate((k) => window.__tracker.ST.vals.c2[k] === undefined, key), true, 'a half-typed number is not saved by the redraw');
  await page.keyboard.type('5');
  assert.equal((await active(page)).value, '95', 'typing goes on in the same field');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate((k) => window.__tracker.ST.vals.c2[k], key), 95, 'Tab saves the whole typed number');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('S4: a selection in the find box survives a resize that changes only the height', async () => {
  const { ctx, page, errors } = await open(800, 900, false);
  await show(page, 'mounts');
  await page.click('#find');
  await page.keyboard.type('choco');
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('#find').setSelectionRange(1, 3));
  await page.setViewportSize({ width: 800, height: 700 });
  await page.waitForTimeout(800);
  const a = await active(page);
  assert.deepEqual([a.id, a.value, a.start, a.end], ['find', 'choco', 1, 3], 'the find box keeps its text and its selection');
  assert.deepEqual(errors, []);
  await ctx.close();
});

async function undoOutstanding(page) {
  await page.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'orchestrion'); });
  await page.waitForSelector('.gh .c[data-gc="c1"]');
  await page.locator('.gh .c[data-gc="c1"]').first().click();
  await page.locator('.gh .c[data-gc="c1"]').first().click();
  await page.waitForSelector('#toast .toast-btn');
}

test('S2: while the Index sheet is open the page behind it, the bottom bar and the status line cannot be reached', async () => {
  const { ctx, page, errors } = await open(360, 700, false);
  await undoOutstanding(page);
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  const behind = () => page.evaluate(() => ['header', '.shell', '.foot', '#bottombar', '#toast'].map((s) => document.querySelector(s).inert));
  assert.deepEqual(await behind(), [true, true, true, true, true], 'header, page, footer, bottom bar and status line are all inert while the sheet is open');
  assert.equal(await page.evaluate(() => { const u = document.querySelector('.toast-btn'); const r = u.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === u; }), false, 'a tap where Undo is does not reach Undo');
  await page.keyboard.press('Escape');
  assert.deepEqual(await behind(), [false, false, false, false, false], 'closing the sheet gives the page back');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('S3: Tab and Shift+Tab inside the sheet visit only controls that are shown, and keep going round', async () => {
  const { ctx, page, errors } = await open(360, 700, false);
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  const seen = [];
  for (let i = 0; i < 200; i++) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => { const a = document.activeElement, sh = document.querySelector('#tr-sheet'); const d = (a.tagName === 'SUMMARY' ? a.parentNode.parentNode : a.parentNode).closest('details:not([open])'); return { inside: sh.contains(a), shown: a.offsetParent !== null && !d, name: (a.textContent || '').trim().slice(0, 20) }; }));
    if (i > 0 && seen[i].name === 'Close') break;
  }
  assert.ok(seen.every((x) => x.inside), 'Tab never leaves the sheet');
  assert.ok(seen.every((x) => x.shown), 'Tab never lands on a control inside a closed folder: ' + JSON.stringify(seen.filter((x) => !x.shown).slice(0, 3)));
  const names = seen.map((x) => x.name);
  assert.ok(names.includes('Close'), 'the cycle comes round to Close again');
  await page.keyboard.press('Shift+Tab');
  const back = await page.evaluate(() => { const a = document.activeElement; const d = (a.tagName === 'SUMMARY' ? a.parentNode.parentNode : a.parentNode).closest('details:not([open])'); return a.offsetParent !== null && !d; });
  assert.equal(back, true, 'Shift+Tab also lands on a shown control');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('S3: focus on a folder in the sheet stays there when another window saves and the sheet is redrawn', async () => {
  const { ctx, page, other, errors } = await open(360, 700, true);
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const before = await page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, text: (a.textContent || '').trim().slice(0, 24) }; });
  assert.notEqual(before.tag, 'BODY');
  await show(other, 'mounts');
  await other.locator('.er:not(.x)').first().locator('.tk[data-c="c1"]').click();
  await page.waitForFunction(() => Object.keys(window.__tracker.ST.ticks.c1).length > 0, null, { timeout: 8000 });
  await page.waitForTimeout(1200);
  const after = await page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, text: (a.textContent || '').trim().slice(0, 24), inside: document.querySelector('#tr-sheet').contains(a) }; });
  assert.deepEqual([after.tag, after.text, after.inside], [before.tag, before.text, true], 'the same control in the sheet still has focus');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('O2: the sheet opens at its top with Close in view, even after it was scrolled and closed', async () => {
  const { ctx, page, errors } = await open(360, 600, false);
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  await page.evaluate(() => { document.querySelector('#tr-sheet').scrollTop = 900; });
  assert.ok(await page.evaluate(() => document.querySelector('#tr-sheet').scrollTop) > 100, 'the sheet scrolled');
  await page.keyboard.press('Escape');
  await page.click('[data-bar="index"]');
  await page.waitForSelector('#tr-sheet:not([hidden])');
  const m = await page.evaluate(() => ({ top: document.querySelector('#tr-sheet').scrollTop, closeY: Math.round(document.querySelector('#tr-sheet .tr-close').getBoundingClientRect().top), focus: document.activeElement.className.includes('tr-close') }));
  assert.deepEqual([m.top, m.closeY >= 0, m.focus], [0, true, true], 'scrolled to the top, Close in view and focused');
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

# S1, S4: the redraw keeps the selection, shows the character being typed in on a phone, and saves nothing by itself
s = once(s, """    if (a && page && page.contains(a) && (a.id === 'find' || (a.classList && a.classList.contains('lvl')))) keep = { id: a.id, k: a.dataset.k, c: a.dataset.c, v: a.value };
    redraw();
    if (!keep) return;""", """    if (a && page && page.contains(a) && (a.id === 'find' || (a.classList && a.classList.contains('lvl')))) {
      keep = { id: a.id, k: a.dataset.k, c: a.dataset.c, v: a.value, s: null, e: null, d: 'none' };
      if (a.id === 'find') { keep.s = a.selectionStart; keep.e = a.selectionEnd; keep.d = a.selectionDirection; }
      // on a phone the page shows one character; if the field being typed in is another character's, show that one
      if (keep.c && SOLO_MQ && SOLO_MQ.matches && ST.chars.some(function (c) { return c.id === keep.c; })) UI.solo = keep.c;
    }
    REDRAWING = true;
    try { redraw(); } finally { REDRAWING = false; }
    if (!keep) return;""")
s = once(s, """    var t = n.type; if (t === 'number') n.type = 'text';
    try { n.setSelectionRange(keep.v.length, keep.v.length); } catch (e) {}
    if (t === 'number') n.type = t;
  }""", """    var t = n.type; if (t === 'number') n.type = 'text';
    try { if (keep.s === null) n.setSelectionRange(keep.v.length, keep.v.length); else n.setSelectionRange(keep.s, keep.e, keep.d); } catch (e) {}
    if (t === 'number') n.type = t;
  }
  var REDRAWING = false; // while true, a field the redraw removes must not save what was typed so far""")
s = once(s, """    if (e.target.classList.contains('lvl')) {
      var lk = e.target.dataset.k, lc = e.target.dataset.c;""", """    if (e.target.classList.contains('lvl')) {
      if (REDRAWING || !e.target.isConnected) return; // a redraw took the field away: keep typing in the new one, save on Tab
      var lk = e.target.dataset.k, lc = e.target.dataset.c;""")

# S2, S3, O2: the Index sheet is a real modal
s = once(s, """    var body = $('#tr-sheet-body'), top = body.scrollTop;
    body.innerHTML = SHEET === 'live' ? liveMenuHtml() : menusHtml();
    body.scrollTop = top;
  }""", """    var body = $('#tr-sheet-body'), top = sh.scrollTop, a = document.activeElement, at = -1;
    var shown = function () { return Array.prototype.filter.call(sh.querySelectorAll('button, summary'), sheetShown); };
    if (a && body.contains(a)) at = shown().indexOf(a);
    body.innerHTML = SHEET === 'live' ? liveMenuHtml() : menusHtml();
    sh.scrollTop = top;
    if (at >= 0) { var again = shown()[at]; if (again) again.focus({ preventScroll: true }); }
  }
  // a control the player can reach: drawn, and not inside a folder that is closed (a closed folder's own title counts)
  function sheetShown(n) {
    if (n.offsetParent === null) return false;
    var d = (n.tagName === 'SUMMARY' ? n.parentNode.parentNode : n.parentNode);
    return !(d && d.closest && d.closest('details:not([open])'));
  }
  // while the sheet is open the page, the bottom bar and the status line cannot be reached
  function setBehind(on) {
    ['header', '.shell', '.foot', '#bottombar', '#toast'].forEach(function (q) { var n = document.querySelector(q); if (n) n.inert = on; });
  }""")
s = once(s, """  function openSheet(which) { SHEET = which; renderSheet(); renderBar(); var c = $('#tr-sheet .tr-close'); if (c) c.focus({ preventScroll: true }); }
  function closeSheet(back) {
    var was = SHEET; SHEET = null; renderSheet(); renderBar();""", """  function openSheet(which) { SHEET = which; $('#tr-sheet').scrollTop = 0; renderSheet(); renderBar(); setBehind(true); $('#tr-sheet').scrollTop = 0; var c = $('#tr-sheet .tr-close'); if (c) c.focus({ preventScroll: true }); }
  function closeSheet(back) {
    var was = SHEET; SHEET = null; setBehind(false); renderSheet(); renderBar();""")
s = once(s, """      var items = Array.prototype.filter.call(document.querySelectorAll('#tr-sheet button, #tr-sheet summary'), function (n) { return n.offsetParent !== null; });""", """      var items = Array.prototype.filter.call(document.querySelectorAll('#tr-sheet button, #tr-sheet summary'), sheetShown);""")
wr(p, s)

# the new test joins the browser suite
p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-columns.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly six lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-sheet-focus.test.js`.
2. `grep -c "function sheetShown" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-sheet-focus.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.css tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the six lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 6` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 6` and `# fail 0`.
- [ ] Step 8 showed `# tests 80`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B2-F1-focus-sheet.result.md`, in this format:
```
# Result: B2-F1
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
1. `git add package.json tracker/src/app/ui.js tracker/tests/tracker-sheet-focus.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-F1: the review fixes for focus and the Index sheet" -m "Brief: docs/tracker-move/vibe-jobs/B2-F1-focus-sheet.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-F1-focus-sheet.result.md && git commit -m "B2-F1: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-F1: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the six new tests fail 6 of 6 on the base build and pass 6 of 6 after; the other Tracker browser tests pass; a probe of each review finding (S1 to S4, O2) on the built file; `tracker/src/core/save.js` is untouched.

