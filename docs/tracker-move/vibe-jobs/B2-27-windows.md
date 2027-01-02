# B2-27: the empty page and the first-run window (part 2b, plan job 26)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
With no characters the Tracker shows the full empty state, and the first-run window is a square sheet with labelled fields, one main action and a Close button. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 26 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `43b4c77bd3c2f60681315c0f888357393bc03531`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 43b4c77bd3c2f60681315c0f888357393bc03531 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-windows.test.js` and `docs/tracker-move/vibe-jobs/B2-27-windows.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has two tests. On today's build both give `not ok`. After the change both pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The twenty-nine Tracker browser test files give `# tests 217` and `# pass 217`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-windows.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-windows.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 2`, `# pass 0`, `# fail 2`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-windows.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-windows.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: two `ok` lines, `# pass 2`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-search.test.js tests/tracker-states.test.js tests/tracker-inplace.test.js tests/tracker-names.test.js tests/tracker-heads.test.js tests/tracker-windows.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 217`, `# pass 217`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-windows.test.js`
```js
'use strict';
// The page with no characters and the first-run window (look B). Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-windows.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width) {
  const ctx = await browser.newContext({ viewport: { width, height: width > 700 ? 900 : 800 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}
const small = (page, root, min) => page.evaluate(([r, m]) => [...document.querySelectorAll(r + ' button, ' + r + ' a[href], ' + r + ' input, ' + r + ' select')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height < m - 0.5; }).map((e) => (e.textContent || e.id).trim().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().height)), [root, min]);
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('the first-run window has labelled fields, one main action and a Close button, at tap size', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    await page.selectOption('#nchars', '2');
    assert.equal(await page.locator('#dlg .tr-charrow').count(), 2);
    const unlabelled = await page.evaluate(() => [...document.querySelectorAll('#dlg input, #dlg select')].filter((e) => !(e.labels && e.labels.length && e.labels[0].textContent.trim())).map((e) => e.id || e.outerHTML.slice(0, 60)));
    assert.deepEqual(unlabelled, []);
    assert.deepEqual(await page.$$eval('#dlg .ol-btn-p', (a) => a.map((e) => e.textContent)), ['Start tracking']);
    assert.equal(await page.locator('#dlg [data-close]').textContent(), 'Close');
    assert.deepEqual(await small(page, '#dlg', width > 700 ? 36 : 40), []);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#dlg [data-close]')).borderTopWidth), '2px');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#dlg')).borderTopLeftRadius), '0px');
    if (width === 360) {
      const m = await page.evaluate(() => { const d = document.querySelector('#dlg').getBoundingClientRect(), b = document.querySelector('#go').getBoundingClientRect(); return { left: Math.round(d.left), w: Math.round(d.width), bottom: Math.round(innerHeight - d.bottom), h: Math.round(b.height), bw: Math.round(b.width) }; });
      assert.ok(m.left === 0 && m.w === 360 && m.bottom === 0 && m.h >= 48 && m.bw >= 320, 'a sheet from the bottom: ' + JSON.stringify(m));
    }
    assert.ok(await fits(page));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  // what was typed stays when the number of characters changes, and starts the Tracker
  const { ctx, page, errors } = await open(1440);
  await page.getByLabel('Character 1 name').fill('Alba');
  await page.getByLabel('Starting class').first().selectOption('cnj');
  await page.getByLabel('How many characters').selectOption('2');
  assert.equal(await page.getByLabel('Character 1 name').inputValue(), 'Alba');
  assert.equal(await page.getByLabel('Starting class').first().inputValue(), 'cnj');
  await page.getByLabel('Character 2 name').fill('Brio');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  assert.deepEqual(await page.evaluate(() => window.__tracker.ST.chars.map((c) => [c.name, c.cls || null])), [['Alba', 'cnj'], ['Brio', null]]);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('with no characters the page is the full empty state, and the window closes three ways', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    for (const way of ['button', 'escape', 'outside']) {
      if (way === 'button') await page.click('#dlg [data-close]');
      else if (way === 'escape') await page.keyboard.press('Escape');
      else await page.mouse.click(4, 4);
      await page.waitForSelector('#start-setup');
      assert.equal(await page.locator('#dlg[open]').count(), 0, way);
      assert.equal(await page.locator('#page .tr-empty h1').textContent(), 'No characters yet');
      assert.equal(await page.locator('#page .tr-steps li').count(), 3);
      assert.deepEqual(await page.$$eval('#page .ol-btn-p', (a) => a.map((e) => e.id)), ['start-setup']);
      assert.equal(await page.locator('#page a.ol-btn-q').getAttribute('href'), '../#settings');
      assert.equal(await page.locator('#page .tr-deco[aria-hidden="true"] svg').count(), 1);
      assert.equal((await page.locator('#page .tr-deco').textContent()).trim(), '', 'the decoration says nothing');
      assert.equal(await page.locator('#page .tr-band, #page #charbar').count(), 0);
      assert.deepEqual(await small(page, '#page', width > 700 ? 36 : 40), []);
      if (width === 360) assert.ok(await page.evaluate(() => { const b = document.querySelector('#start-setup').getBoundingClientRect(); return b.height >= 48 && b.width >= 320; }), 'the main action is full width');
      assert.ok(await page.evaluate(() => document.querySelector('#page .tr-empty').getBoundingClientRect().left <= 40), 'the page takes the whole width');
      assert.ok(await fits(page));
      await page.click('#start-setup');
      await page.waitForSelector('#dlg[open] #nchars');
    }
    assert.deepEqual(errors, []);
    await ctx.close();
  }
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
a = s.index("""    pg.innerHTML = '<section class="empty-start">""")
b = s.index("""    $('#start-setup').onclick""", a)
deco = """'<div class="tr-deco" aria-hidden="true"><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">' +
      [50, 90, 130, 170, 210, 250].map(function (y) { return '<path d="M0 ' + y + ' H400" stroke="var(--rule)" stroke-width="2" stroke-dasharray="14 12" fill="none"/>'; }).join('') +
      [30, 76, 122, 168, 214, 260, 306, 352].map(function (x) { return '<rect x="' + x + '" y="30" width="26" height="26" fill="none" stroke="var(--seal)" stroke-width="3"/>'; }).join('') + '</svg></div>'"""
s = s[:a] + """    pg.innerHTML = '<section class="tr-empty"><div class="tr-empty-copy"><p class="ol-kick">Tracker</p><h1 class="tr-empty-h">No characters yet</h1>' +
      '<p class="tr-empty-s">Add your characters to start tracking: here, or in the Command Center’s Settings, where you can also add each character’s free company.</p>' +
      '<ol class="tr-steps"><li>Add your characters</li><li>Choose what counts</li><li>Tick what you have</li></ol>' +
      '<p class="tr-empty-acts"><button type="button" class="ol-btn-p" id="start-setup">Set up characters</button><a class="ol-btn-q" href="../#settings">Open the Command Center’s Settings</a></p></div>' +
      """ + deco + """ + '</section>';
""" + s[b:]

# the first-run window: labelled fields, one main action, a Close button
a = s.index("""      var rows = '<div class="ch head">""")
b = s.index("""        $('#nchars', d).onchange""", a)
s = s[:a] + """      var rows = '';
      var field = function (id, label, control) { return '<div class="ol-fld"><label class="ol-lbl" for="' + id + '">' + label + '</label>' + control + '</div>'; };
      var choice = function (id, select) { return '<span class="ol-sel">' + select.replace('<select class="inp" ', '<select id="' + id + '" ') + '</span>'; };
      for (var i = 0; i < n; i++) {
        var r = rowsState[i] || {};
        rows += '<div class="tr-charrow">' + field('su-n' + i, 'Character ' + (i + 1) + ' name', '<input id="su-n' + i + '" type="text" data-name="' + i + '" placeholder="Character ' + (i + 1) + '" value="' + esc(r.name || '') + '" autocomplete="off">') +
          field('su-c' + i, 'Starting class', choice('su-c' + i, classSelect('data-cls', i, r.cls))) + field('su-g' + i, 'Grand Company', choice('su-g' + i, gcSelect('data-gcs', i, r.gc))) + '</div>';
      }
      openDialog('<div class="tr-sheet-head"><h2 class="tr-sheet-t">Welcome to the Eveniunt Tracker</h2><button type="button" class="ol-btn-2 dlg-x" data-close>Close</button></div><div class="tr-win">' +
        '<p class="tr-win-p"><b>Already use it on another device?</b> Sign in to cloud sync in the Command Center’s Settings and your characters arrive by themselves. Otherwise, add them here.</p><p><a class="ol-btn-q" href="../#settings">Open cloud sync settings</a></p>' +
        '<p class="tr-win-p">Track up to eight characters side by side. The starting class decides which city’s opening quests apply, the Grand Company which company quests. You can change all of this later in Settings.</p>' +
        field('nchars', 'How many characters', '<span class="ol-sel"><select id="nchars">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (k) { return '<option' + (k === n ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></span>') +
        rows + '<p class="tr-acts"><button type="button" class="ol-btn-p" id="go">Start tracking</button><button type="button" class="ol-btn-q" id="load-backup">Load a backup or import saves instead</button></p></div>', function (d) {
""" + s[b:]
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- the page with no characters (look B): the full empty state ---- */
.tr-empty { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; padding: 24px 0; border-top: 2px solid var(--ink); border-bottom: 2px solid var(--ink); }
.tr-empty-copy { display: grid; gap: 12px; align-content: start; justify-items: start; }
.tr-empty-copy p, .tr-empty-h { margin: 0; }
.tr-empty-h { font: 900 56px/.9 var(--f-disp); text-transform: uppercase; }
.tr-empty-s { max-width: 46ch; font: 400 15px/1.5 var(--f-body); }
.tr-steps { margin: 0; padding-left: 20px; font: 700 15px/1.7 var(--f-body); }
.tr-empty-acts, .tr-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; margin: 0; }
.tr-deco { min-height: 220px; border: 2px solid var(--ink); }
.tr-deco svg { display: block; width: 100%; height: 100%; }
/* with no characters there is no menu, so the page takes the whole width */
.shell:has(.tr-empty) { grid-template-columns: minmax(0, 1fr); }
.shell:has(.tr-empty) > .side { display: none; }

/* ---- the first-run window (look B): a square sheet with labelled fields ---- */
dialog:has(> .tr-sheet-head) { box-sizing: border-box; width: 640px; max-width: calc(100vw - 24px); padding: 16px 20px 20px; border: 2px solid var(--ink); border-radius: 0; background: var(--paper); }
dialog > .tr-sheet-head .dlg-x { position: static; flex: none; border: 2px solid var(--ink); font: 700 14px/1 var(--f-body); color: var(--ink); padding: 0 var(--s3); }
.tr-win { display: grid; gap: 12px; }
.tr-win p { margin: 0; }
.tr-win-p { font: 400 14px/1.45 var(--f-body); color: var(--ink-2); }
.tr-win-p b { color: var(--ink); }
.tr-charrow { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr); gap: 12px; padding-top: 8px; border-top: 1px dashed var(--rule); }
.tr-charrow .ol-sel, .tr-win .ol-sel { display: block; }
@media (max-width: 700px) {
  .tr-empty { grid-template-columns: minmax(0, 1fr); }
  .tr-empty-h { font-size: 40px; }
  .tr-empty .ol-btn-p { width: 100%; min-height: 48px; }
  .tr-empty .ol-btn-q { min-height: 40px; white-space: normal; }
  .tr-deco { min-height: 120px; }
  dialog:has(> .tr-sheet-head) { width: 100%; max-width: 100%; max-height: 85vh; margin: auto 0 0; padding: 12px; border-width: 2px 0 0; }
  dialog > .tr-sheet-head .dlg-x { min-height: 40px; }
  .tr-charrow { grid-template-columns: minmax(0, 1fr); }
  .tr-win .ol-btn-p { width: 100%; min-height: 48px; }
  .tr-win .ol-btn-q { min-height: 40px; white-space: normal; text-align: left; }
}
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-heads.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-heads.test.js tests/tracker-windows.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-windows.test.js`.
2. `grep -c "tr-charrow" tracker/src/app/tracker.css` -> `3`.
3. `grep -c "tracker-windows.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 2` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 2` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 217`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-27-windows.result.md`, in this format:
```
# Result: B2-27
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-windows.test.js`
2. `git commit -m "B2-27: the empty page and the first-run window" -m "Brief: docs/tracker-move/vibe-jobs/B2-27-windows.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-27-windows.result.md && git commit -m "B2-27: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-27: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the two new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
