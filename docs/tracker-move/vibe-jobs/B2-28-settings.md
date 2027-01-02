# B2-28: the Tracker settings window (part 2b, plan job 27)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The Tracker settings window is a square sheet in the shared parts: the same tabs and contents, labelled character fields, one main action on each tab, tap sizes. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 27 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `6897c65423ff190add686fe6f56a9ee28a626b85`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 6897c65423ff190add686fe6f56a9ee28a626b85 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-settings.test.js` and `docs/tracker-move/vibe-jobs/B2-28-settings.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has two tests. On today's build both give `not ok`. After the change both pass. It takes about a minute.
- The check C245 passes today and must still pass after the change.
- The thirty Tracker browser test files give `# tests 219` and `# pass 219`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-settings.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-settings.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 2`, `# pass 0`, `# fail 2`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-settings.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-settings.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: two `ok` lines, `# pass 2`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-search.test.js tests/tracker-states.test.js tests/tracker-inplace.test.js tests/tracker-names.test.js tests/tracker-heads.test.js tests/tracker-windows.test.js tests/tracker-settings.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 219`, `# pass 219`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-settings.test.js`
```js
'use strict';
// The Tracker settings window in the shared parts (look B): the same tabs and contents, a square sheet, labelled
// fields, one main action a tab, tap sizes. Real clicks and keys in the built single file.
// Run: cd tracker && node tests/tracker-settings.test.js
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
  await page.selectOption('#nchars', '2');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(6500);
  await page.click('[data-act="settings"]');
  await page.waitForSelector('#dlg[open]');
  return { ctx, page, errors };
}
const TABS = ['chars', 'count', 'data', 'online', 'cloud', 'look', 'about'];

test('every tab is in the shared parts: tabs as one control, tap sizes, one main action, nothing sideways', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    assert.equal(await page.locator('#dlg .tr-sheet-t').textContent(), 'Tracker settings');
    assert.equal(await page.locator('#dlg .tr-sheet-head [data-close]').textContent(), 'Close');
    assert.equal(await page.locator('#dlg .ol-seg [data-tab]').count(), 7);
    for (const tab of TABS) {
      await page.click('#dlg [data-tab="' + tab + '"]');
      await page.waitForTimeout(250);
      const m = await page.evaluate(([min]) => {
        const d = document.querySelector('#dlg');
        const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0'; };
        return {
          pressed: [...d.querySelectorAll('[data-tab][aria-pressed="true"]')].map((b) => b.dataset.tab),
          focus: document.activeElement && document.activeElement.getAttribute('data-tab'),
          old: d.querySelectorAll('.btn:not(#s-appearance .btn), .set-nav').length, // the Appearance panel is the Atelier's shared module
          primary: d.querySelectorAll('.ol-btn-p').length,
          small: [...d.querySelectorAll('button, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color]):not([type=range]), select')].filter(seen).filter((e) => e.getBoundingClientRect().height < min - 0.5).map((e) => (e.textContent || e.id || e.className).trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)),
          side: d.scrollWidth - d.clientWidth
        };
      }, [width > 700 ? 36 : 40]);
      assert.deepEqual(m.pressed, [tab]);
      assert.equal(m.focus, tab, 'the cursor stays on the tab');
      assert.equal(m.old, 0, tab + ' old parts');
      assert.equal(m.primary, 1, tab + ' main actions');
      assert.deepEqual(m.small, [], tab + ' at ' + width);
      assert.ok(m.side <= 0, tab + ' scrolls sideways by ' + m.side);
    }
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('characters have labelled fields; Save characters keeps what was typed, Close leaves it', async () => {
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await open(width);
    assert.equal(await page.locator('#dlg .tr-charrow').count(), 2);
    const unlabelled = await page.evaluate(() => [...document.querySelectorAll('#dlg .tr-charrow input, #dlg .tr-charrow select')].filter((e) => !(e.labels && e.labels.length)).length);
    assert.equal(unlabelled, 0);
    assert.equal(await page.locator('#dlg .ol-btn-p').textContent(), 'Save characters');
    const names = () => page.evaluate(() => window.__tracker.ST.chars.map((c) => c.name));
    await page.fill('#dlg [data-cname="c1"]', 'Not kept');
    await page.click('#dlg .tr-sheet-head [data-close]');
    assert.deepEqual(await names(), ['Character 1', 'Character 2']);
    await page.click('[data-act="settings"]');
    await page.fill('#dlg [data-cname="c1"]', 'Alba');
    await page.fill('#dlg [data-lode="c2"]', '12345678');
    await page.selectOption('#dlg [data-ccls="c1"]', 'cnj');
    await page.click('#dlg #save-chars');
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => window.__tracker.ST.chars.map((c) => [c.name, c.cls || null, c.lodestone || null])), [['Alba', 'cnj', null], ['Character 2', null, '12345678']]);
    await page.click('#dlg [data-tab="count"]');
    await page.click('#dlg .tr-done');
    assert.equal(await page.locator('#dlg[open]').count(), 0);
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
# the window: a square sheet, the tabs as one control, and one main action on every tab
a = s.index("""    openDialog('<h3>Settings</h3><nav class="set-nav">'""")
b = s.index("""      if (setTab === 'look') bindAppearance(d);""", a)
s = s[:a] + """    openDialog('<div class="tr-sheet-head"><h2 class="tr-sheet-t">Tracker settings</h2><button type="button" class="ol-btn-2 dlg-x" data-close>Close</button></div><div class="tr-win tr-set">' +
      '<nav class="ol-seg tr-tabs" aria-label="Settings sections">' + tabs.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" aria-pressed="' + (setTab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</nav>' + body +
      // the characters are kept by their own button, so that is the main action there; the other tabs apply at once
      (setTab === 'chars' ? '' : '<p class="tr-acts"><button type="button" class="ol-btn-p tr-done" data-close>Done</button></p>') + '</div>', function (d) {
      $$('[data-tab]', d).forEach(function (b) { b.onclick = function () { openSettings(b.dataset.tab); }; });
      if (tab) { var on = d.querySelector('[data-tab="' + setTab + '"]'); if (on) on.focus(); }
""" + s[b:]

# the characters: one labelled row each
a = s.index("""      '<div class="chars" style="margin-top:10px"><div class="ch head">""")
b = s.index("""  function bindChars(d) {""", a)
s = s[:a] + """      ST.chars.map(function (c, i) {
        var field = function (id, label, control) { return '<div class="ol-fld"><label class="ol-lbl" for="' + id + '">' + label + '</label>' + control + '</div>'; };
        var choice = function (id, select) { return '<span class="ol-sel">' + select.replace('<select class="inp" ', '<select id="' + id + '" ') + '</span>'; };
        return '<div class="tr-charrow tr-four">' + field('sc-n' + i, 'Name', '<input id="sc-n' + i + '" type="text" data-cname="' + c.id + '" value="' + esc(c.name) + '" aria-label="Name of character ' + (i + 1) + '">') +
          field('sc-l' + i, 'Lodestone number', '<input id="sc-l' + i + '" type="text" data-lode="' + c.id + '" value="' + esc(c.lodestone || '') + '" placeholder="Optional" aria-label="Lodestone number of character ' + (i + 1) + '">') +
          field('sc-c' + i, 'Starting class', choice('sc-c' + i, classSelect('data-ccls', c.id, c.cls || (c.city ? 'city:' + c.city : '')))) + field('sc-g' + i, 'Grand Company', choice('sc-g' + i, gcSelect('data-cgc', c.id, c.gc))) + '</div>';
      }).join('') +
      '<p class="tr-acts"><button type="button" class="ol-btn-p" id="save-chars">Save characters</button></p>';
  }
""" + s[b:]

# the buttons of the other tabs become the shared ones (the windows they open are the next job)
for start, stop in (('  function countTab() {', '  function fillLinksDialog() {'), ('  function sharedSaveHtml() {', '  function bindData(d) {'),
                    ('  function onlineTab() {', '  function bindOnline(d) {'), ('  function cloudTab() {', '  function bindCloud(d) {')):
    a = s.index(start)
    b = s.index(stop, a)
    part = s[a:b]
    part = part.replace('class="btn sm ghost"', 'class="ol-btn-q"').replace('class="btn sm"', 'class="ol-btn-2"').replace('class="btn ghost"', 'class="ol-btn-q"').replace('class="btn"', 'class="ol-btn-2"')
    s = s[:a] + part + s[b:]
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- the Tracker settings window (look B) ---- */
.tr-set { gap: 10px; }
.tr-set .tr-tabs { display: flex; flex-wrap: wrap; justify-self: start; max-width: 100%; }
.tr-set .tr-tabs button { min-height: 40px; }
.tr-four { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); }
.tr-set h4 { margin: 8px 0 0; font: 700 15px/1.3 var(--f-body); }
.tr-set .inp { min-height: 40px; border: 0; border-bottom: 2px solid var(--ink); border-radius: 0; background: transparent; color: var(--ink); }
.tr-set textarea.inp { border: 2px solid var(--ink); }
.tr-set .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
.tr-set label.ol-btn-q, .tr-set label.ol-btn-2 { min-height: 40px; }
.tr-set .appearance button, .tr-set .appearance select { min-height: 40px; }
@media (max-width: 700px) {
  .tr-four { grid-template-columns: minmax(0, 1fr); }
  .tr-set .tr-acts .ol-btn-p { width: 100%; min-height: 48px; }
  .tr-set .ol-btn-q { white-space: normal; text-align: left; }
}
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-windows.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-windows.test.js tests/tracker-settings.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-settings.test.js`.
2. `grep -c "tr-set" tracker/src/app/tracker.css` -> `11`.
3. `grep -c "tracker-settings.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 2` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 2` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 219`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-28-settings.result.md`, in this format:
```
# Result: B2-28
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-settings.test.js`
2. `git commit -m "B2-28: the Tracker settings window" -m "Brief: docs/tracker-move/vibe-jobs/B2-28-settings.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-28-settings.result.md && git commit -m "B2-28: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-28: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the two new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
