# B2-09: the band over a list (part 2b of the Tracker move, first job)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Each list page of the Tracker starts with a dark band in the new look: where the list is, its name, how far the chosen character is, three blocks (Done, Missing, Not counted) and a line saying what the view shows. It replaces the old heading. The shared saving code (`tracker/src/core/`) is not changed. Tests first.

## 2. Why
Job 9 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `11083889e56803f642954a6f5014badfa067c812`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 11083889e56803f642954a6f5014badfa067c812 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head is later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; and create `tracker/tests/tracker-band.test.js` and `docs/tracker-move/vibe-jobs/B2-09-band.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/command-center/`, every other test file, `package-lock.json`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted.
- The new test file has six tests. On today's build all six give `not ok`. After the change all six pass. It takes under a minute.
- The check C245 passes today and must still pass after the change.
- The seventeen Tracker browser test files give `# tests 142` and `# pass 142`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-band.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-band.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: `not ok 1` to `not ok 6`, `# pass 0`, `# fail 6`. Anything else: ESCALATE with the output. Then `rm tracker/r2-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-band.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-band.test.js > r2-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/r2-run.log | cut -c1-70`. Expected: six `ok` lines, `# pass 6`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/r2-run.log | head -40`. Then `rm tracker/r2-run.log`.
8. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0`, and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. If it prints `FAIL`, ESCALATE with `grep -A2 "^FAIL C245" tracker/c245.log | tail -2 | cut -c1-1500`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
9. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 142`, `# pass 142`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
10. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-band.test.js`
```js
'use strict';
// The band over a list (look B): where the list is, how far the chosen character is (the same figure as the head of that
// character's column), three blocks (Done, Missing, Not counted) and what the view shows. It follows every change.
// Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-band.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

async function open(width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await ctx.route('**/*', (r) => (/^(file|blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(URL);
  await page.waitForSelector('#dlg[open]', { timeout: 30000 });
  await page.selectOption('#nchars', '2');
  await page.fill('[data-name="0"]', 'Alba Eveniunt');
  await page.fill('[data-name="1"]', 'Brio Eveniunt');
  await page.click('#go');
  await page.waitForSelector('.ov-table');
  await page.waitForTimeout(600);
  await page.evaluate(() => { window.__tracker.setView('sec', 'mounts'); window.__tracker.openAll(); });
  await page.waitForSelector('#page .er');
  await page.waitForTimeout(300);
  return { ctx, page, errors };
}
const band = (page) => page.evaluate(() => {
  const b = document.querySelector('#page .tr-band');
  if (!b) return null;
  const blocks = {};
  b.querySelectorAll('.ol-sb').forEach((s) => { blocks[s.querySelector('i').textContent] = Number(s.querySelector('b').textContent.replace(/[^0-9]/g, '')); });
  const heads = [...document.querySelectorAll('#lh .c')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => c.querySelector('.pc').textContent);
  const r = b.getBoundingClientRect();
  return {
    kick: b.querySelector('.ol-kick').textContent, name: b.querySelector('h1').textContent, huge: b.querySelector('.tr-huge b').textContent,
    who: b.querySelector('.tr-huge small').textContent, state: b.querySelector('.ol-sl-sub').textContent, blocks, heads,
    height: r.height, inside: r.left >= 0 && r.right <= window.innerWidth, wide: document.documentElement.scrollWidth - window.innerWidth,
    old: document.querySelectorAll('#page .p-head').length
  };
});
const total = (b) => b.blocks.Done + b.blocks.Missing + b.blocks['Not counted'];
const boxes = (page, c) => page.locator('#page .er .tk[data-c="' + c + '"]:not(.on):not(.na)');

test('the band names the list and shows the first character, with the figure of that column', async () => {
  const { ctx, page, errors } = await open(1440);
  const b = await band(page);
  assert.ok(b, 'there is a band');
  assert.equal(b.old, 0, 'the old heading is gone');
  assert.equal(b.name, 'Mounts');
  assert.ok(b.kick.includes('Collections'), b.kick);
  assert.equal(b.who, 'Alba Eveniunt, complete');
  assert.equal(b.huge, b.heads[0]);
  assert.equal(b.state, 'Showing all entries.');
  assert.deepEqual(Object.keys(b.blocks), ['Done', 'Missing', 'Not counted']);
  assert.equal(b.blocks.Done, 0);
  assert.ok(b.blocks.Missing > 100, 'missing ' + b.blocks.Missing);
  assert.ok(b.inside && b.wide <= 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a tick moves one entry from Missing to Done and the figure stays equal to the column head', async () => {
  const { ctx, page, errors } = await open(1440);
  const before = await band(page);
  for (let i = 0; i < 4; i++) await boxes(page, 'c1').first().click();
  await page.waitForTimeout(300);
  const after = await band(page);
  assert.equal(after.blocks.Done, before.blocks.Done + 4);
  assert.equal(after.blocks.Missing, before.blocks.Missing - 4);
  assert.equal(total(after), total(before));
  assert.equal(after.huge, after.heads[0]);
  assert.notEqual(after.huge, before.huge);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an entry marked as not applying leaves Missing for Not counted, for that character only', async () => {
  const { ctx, page, errors } = await open(1440);
  const before = await band(page);
  await boxes(page, 'c1').first().click({ button: 'right' });
  await page.waitForTimeout(300);
  const after = await band(page);
  assert.equal(after.blocks.Missing, before.blocks.Missing - 1);
  assert.equal(after.blocks['Not counted'], before.blocks['Not counted'] + 1);
  assert.equal(total(after), total(before));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the state line says what the view shows', async () => {
  const { ctx, page, errors } = await open(1440);
  await page.click('[data-filter="missing"]');
  await page.waitForTimeout(200);
  assert.equal((await band(page)).state, 'Showing missing entries.');
  await page.click('[data-showx]');
  await page.waitForTimeout(200);
  assert.equal((await band(page)).state, 'Showing missing entries. Not counted hidden.');
  await page.click('[data-mode]');
  await page.waitForTimeout(200);
  assert.equal((await band(page)).state, 'Showing missing entries. Not counted hidden. Marking “does not apply”.');
  await page.click('[data-filter="all"]');
  await page.fill('#find', 'gwiber');
  await page.waitForTimeout(500);
  assert.equal((await band(page)).state, 'Showing all entries. Not counted hidden. Marking “does not apply”. Finding “gwiber”.');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('on a phone the band follows the character chosen in the bar and stays inside the screen', async () => {
  const { ctx, page, errors } = await open(360);
  await boxes(page, 'c1').first().click();
  await page.waitForTimeout(300);
  let b = await band(page);
  assert.equal(b.who, 'Alba Eveniunt, complete');
  assert.equal(b.blocks.Done, 1);
  await page.click('#charbar button:has-text("Brio Eveniunt")');
  await page.waitForTimeout(500);
  b = await band(page);
  assert.equal(b.who, 'Brio Eveniunt, complete');
  assert.equal(b.blocks.Done, 0);
  assert.equal(b.huge, b.heads[0]);
  assert.ok(b.inside && b.wide <= 0, 'no sideways scroll');
  assert.ok(b.height <= 140, 'band height ' + b.height);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the band also tops a list of levels', async () => {
  const { ctx, page, errors } = await open(860);
  await page.evaluate(() => { window.__tracker.setView('sec', 'levels'); window.__tracker.openAll(); });
  await page.waitForTimeout(400);
  const b = await band(page);
  assert.ok(b && b.huge.endsWith('%') && b.inside && b.wide <= 0);
  assert.equal(b.old, 0);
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

# the band takes the place of the old list heading; its contents are filled with the list, so both always agree
a = s.index("""    var t = tallyOf([sid]);
    var h = '<div class="p-head">""")
b = s.index("""    h += toolbarHtml();
    h += '<div class="ledger" id="ledger" """, a)
s = s[:a] + """    var h = '<div class="ol-slab tr-band" id="band"></div>' + (raw.note ? '<p class="tr-note">' + esc(raw.note) + '</p>' : '');
""" + s[b:]

s = once(s, """  function renderSection(sid) {
""", """  // the band over a list: where it is, how far the chosen character is, and what the view shows
  function fillBand() {
    var el = $('#band');
    if (!el) return;
    var sec = SEC.get(UI.sec), mo = menuOf(UI.sec), t = tallyOf([UI.sec]), id = soloId();
    var done = t.done[id], n = t.totals[id], off = t.marked + t.total - n;
    var kick = (mo[0] ? mo[0].t : '') + (mo[1] && mo[1].t !== (mo[0] && mo[0].t) ? ' › ' + mo[1].t : '');
    var view = UI.filter === 'missing' ? 'Showing missing entries.' : UI.filter === 'done' ? 'Showing done entries.' : 'Showing all entries.';
    if (!UI.showX) view += ' Not counted hidden.';
    if (UI.mode === 'na') view += ' Marking “does not apply”.';
    if (UI.find) view += ' Finding “' + UI.find + '”.';
    var block = function (role, num, word) { return '<span class="ol-sb ' + role + '"><b>' + num.toLocaleString() + '</b><i>' + word + '</i></span>'; };
    el.innerHTML = '<div class="ol-sl-id"><span class="ol-kick">' + esc(kick) + '</span><h1>' + esc(sec.t) + '</h1><span class="ol-sl-sub">' + esc(view) + '</span></div>' +
      '<div class="tr-huge"><b>' + pctTxt(done, n) + '</b><small>' + esc(charName(id)) + ', complete</small></div>' +
      '<div class="ol-sl-ans ol-blocks">' + block('ol-r-slab', done, 'Done') + block('ol-r-out', n - done, 'Missing') + block('ol-r-locked ol-hatch', off, 'Not counted') + '</div>';
  }
  function renderSection(sid) {
""")

s = once(s, """    $('#ledger').innerHTML = h;
  }
  function renderSearch() {""", """    $('#ledger').innerHTML = h;
    fillBand();
  }
  function renderSearch() {""")

s = once(s, """    if (lh && UI.view === 'sec') lh.outerHTML = headRowHtml(tallyOf([UI.sec]));
""", """    if (lh && UI.view === 'sec') lh.outerHTML = headRowHtml(tallyOf([UI.sec]));
    if (UI.view === 'sec') fillBand();
""")
wr(p, s)

p = 'tracker/src/app/tracker.css'
s = rd(p)
s = s.rstrip() + """

/* ---- the band over a list (look B) ---- */
.ol-slab.tr-band { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: "id huge ans"; align-items: center; gap: 12px 24px; margin-bottom: 12px; }
.tr-band .ol-sl-id { grid-area: id; }
.tr-band h1 { overflow-wrap: anywhere; }
.tr-huge { grid-area: huge; display: grid; justify-items: end; }
.tr-huge b { font: 900 96px/.85 var(--f-disp); color: var(--on-slab); }
.tr-huge small { margin-top: 8px; font: 700 11px/1.3 var(--f-body); letter-spacing: .12em; text-transform: uppercase; color: var(--on-slab-2); }
.ol-slab.tr-band .ol-sl-ans.ol-blocks { grid-area: ans; margin: 0; align-self: center; }
.tr-note { margin: 0 0 12px; max-width: 72ch; font: 400 14px/1.45 var(--f-body); color: var(--ink-2); }
@media (min-width: 701px) and (max-width: 1100px) {
  .ol-slab.tr-band { grid-template-columns: minmax(0, 1fr); grid-template-areas: "id" "huge" "ans"; }
  .tr-huge { justify-items: start; }
  .ol-slab.tr-band .ol-sl-ans.ol-blocks { justify-self: stretch; }
}
@media (max-width: 700px) {
  .ol-slab.tr-band { grid-template-columns: auto minmax(0, 1fr); grid-template-areas: "huge id" "ans ans"; gap: 4px 12px; padding: 8px; }
  .tr-band h1 { font-size: 22px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tr-huge { justify-items: start; }
  .tr-huge b { font-size: 52px; }
  .tr-huge small { display: none; }
  .ol-slab.tr-band .ol-sl-ans.ol-blocks { justify-self: stretch; }
  .ol-slab.tr-band .ol-sl-ans.ol-blocks .ol-sb { height: 44px; padding-top: 0; padding-bottom: 0; }
}
"""
wr(p, s + chr(10))

p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-review7.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-band.test.js`.
2. `grep -c "function fillBand" tracker/src/app/ui.js` -> `1`.
3. `grep -c "tracker-band.test.js" package.json` -> `1`.
4. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
5. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 6` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 6` and `# fail 0`.
- [ ] Step 8 showed `1/1 passed`.
- [ ] Step 9 showed `# tests 142`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-09-band.result.md`, in this format:
```
# Result: B2-09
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
1. `git add package.json tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js tracker/src/app/tracker.css tracker/src/app/ui.js tracker/tests/tracker-band.test.js`
2. `git commit -m "B2-09: the band over a list" -m "Brief: docs/tracker-move/vibe-jobs/B2-09-band.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-09-band.result.md && git commit -m "B2-09: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-09: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the six new tests fail on the base build and pass after; C245 passes; the other Tracker browser tests and the unit tests pass; `tracker/src/core/save.js` is untouched.
