# B2-05: the status line replaces the toast's look

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The short message that follows an action (for example "40 ticks cleared for Alba" with its Undo) becomes the status line: one slim line with an accent edge on its left and Undo as an underlined text link, not a bordered button; on a phone it sits above the bottom bar. How long it stays (2.6 seconds; 8 seconds with Undo) and every word in it stay as they are. A new browser test is written first and shown failing on today's build; then the change is made, rebuilt, and the test passes.

## 2. Why
Part of the Tracker move into the new look (spec T3, decision D9, rulings S1 and S2): the same status line Lists already has. This job changes how the message looks, not what it says or when.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `d7ebcc663b118ab0f3e972ec386ab7b6b66f93ae`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor d7ebcc663b118ab0f3e972ec386ab7b6b66f93ae HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/src/app/ui.js`, `tracker/src/app/tracker.css`, `package.json`, and the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`; create `tracker/tests/tracker-status.test.js` and `docs/tracker-move/vibe-jobs/B2-05-status-line.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/src/app/shared.css`, `tracker/src/app/live.js`, `tracker/src/app/tracker.html`, every other test file, `tracker/command-center/`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`, and any picture.

## 6. Facts
- The built single file is `tracker/dist/eveniunt-tracker.html`, opened from disk in headless Chromium with every non-local request aborted. The new test file takes about 30 seconds.
- The message box keeps its id `toast` and its button keeps the class `toast-btn`: older tests read them. The patch only restyles them and adds the shared class `ol-btn-q` (the text-link kind) to the button. No word, timing or behaviour changes.
- The phone rule that lifts the message above the bottom bar was added in the previous job and stays.
- On today's build the three tests (widths 1440, 701, 360) give `not ok`, the first failing on the line `an accent edge` (`'0px' !== '4px'`). After the change all three pass. The six older Tracker browser test files give `# tests 61`, `# pass 61`; with the new file `# tests 64`, `# pass 64`.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (about 3 minutes, passwordless `sudo`; wait, do not interrupt), then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy or network workaround, and never write a proxy address, user name or password anywhere. If the browser still does not start, every step that needs it is **NOT RUN**: write `NOT RUN (browser cannot start in this sandbox)` for each, set `Status: DONE-NOT-RUN`, copy the exact error into Notes, and carry on with the steps that need no browser.
1. Run `git status --porcelain`. Expected: no output.
2. Create `tracker/tests/tracker-status.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-status.test.js > status-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/status-run.log | cut -c1-70`. Expected exactly five lines: `not ok 1 - status line at 1440`, `not ok 2 - status line at 701`, `not ok 3 - status line at 360`, `# pass 0`, `# fail 3`. Then `grep -c "an accent edge" tracker/status-run.log`. Expected: `3` or more (the failure message shows it). If it differs, ESCALATE with the output. Then `rm tracker/status-run.log`.
4. Run the patch of section 9B exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
5. Run `git status --porcelain | sort`. Expected exactly these four lines, in this order: ` M package.json`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-status.test.js`.
6. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:` that names `tracker/dist/eveniunt-tracker.html`, `tracker/site/sw.js` and `tracker/site/index.html`. Any other failure: ESCALATE with the last 30 lines of `build1.log`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected: `exit 0`. Then `rm build1.log build2.log`.
7. Run `cd tracker && node tests/tracker-status.test.js > status-run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/status-run.log | cut -c1-70`. Expected: three `ok` lines, `# pass 3`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/status-run.log | head -40`. Then `rm tracker/status-run.log`.
8. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-gameorder-ui.test.js > old-run.log 2>&1; cd ..` (about 12 minutes; wait). Then `grep -E "^# (tests|pass|fail)" tracker/old-run.log`. Expected: `# tests 64`, `# pass 64`, `# fail 0`. Then `rm tracker/old-run.log`. One failure named `hosted site: cloud sync signs in once (gate 1E)` may be flaky: run only that test once more with `cd tracker && node --test --test-name-pattern="gate 1E" tests/ui.test.js; cd ..` and report both results. Never edit it. Any other failure: ESCALATE with the failing test's name and its `error:` lines.
9. These runs rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the seven lines of acceptance 1, nothing else.

## 8. Do not
- Do not change `tracker/src/core/`, `one-look.css`, `shared.css`, `live.js`, `tracker.html`, any other test, or anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-status.test.js`
```js
'use strict';
// The status line (D9): the message that follows an action is one slim line with an accent edge; what it offers (Undo) is a
// text link, not a bordered button; on a phone it sits above the bottom bar. Real clicks in the built single file.
// Run: cd tracker && node tests/tracker-status.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const URL = 'file://' + path.join(__dirname, '..', 'dist', 'eveniunt-tracker.html');

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

for (const width of [1440, 701, 360]) {
  test('status line at ' + width + ': one slim line with an accent edge and Undo as a text link', async () => {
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
    await page.evaluate(() => { window.__tracker.ST.settings.links = false; window.__tracker.setView('sec', 'orchestrion'); });
    await page.waitForSelector('.gh .c[data-gc="c1"]');
    await page.locator('.gh .c[data-gc="c1"]').first().click();
    await page.locator('.gh .c[data-gc="c1"]').first().click();
    await page.waitForSelector('#toast .toast-btn');
    const m = await page.evaluate(() => {
      const t = document.querySelector('#toast'), b = t.querySelector('.toast-btn'), tr = t.getBoundingClientRect(), br = b.getBoundingClientRect();
      const ts = getComputedStyle(t), bs = getComputedStyle(b), bar = document.querySelector('#bottombar');
      return {
        text: t.textContent, btn: b.textContent, h: tr.height, w: tr.width, vw: window.innerWidth, bottom: tr.bottom, vh: window.innerHeight,
        barTop: bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : null,
        edge: ts.borderLeftWidth, radius: ts.borderTopLeftRadius, italic: ts.fontStyle, shadow: ts.boxShadow,
        btnBorder: bs.borderTopWidth, btnBg: bs.backgroundColor, btnLine: bs.textDecorationLine, btnH: br.height, link: b.classList.contains('ol-btn-q'),
      };
    });
    assert.equal(m.btn, 'Undo');
    assert.equal(m.edge, '4px', 'an accent edge');
    assert.equal(m.radius, '0px', 'square, not a rounded pill');
    assert.equal(m.italic, 'normal');
    assert.equal(m.shadow, 'none');
    assert.ok(m.h >= 40 && m.h <= 64, 'one slim line, not a tall box: ' + m.h);
    assert.ok(m.w <= m.vw - 20, 'inside the window');
    assert.equal(m.btnBorder, '0px', 'Undo has no border');
    assert.equal(m.btnBg, 'rgba(0, 0, 0, 0)', 'Undo has no fill');
    assert.equal(m.btnLine, 'underline', 'Undo is a text link');
    assert.ok(m.link, 'it is the shared text link');
    assert.ok(m.btnH >= (width <= 700 ? 40 : 36), 'Undo is big enough to tap: ' + m.btnH);
    if (width <= 700) assert.ok(m.bottom <= m.barTop + 0.5, 'above the bottom bar');
    else assert.equal(m.barTop, null);
    await page.click('#toast .toast-btn');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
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

# the Undo button is a text link of the shared kind
p = 'tracker/src/app/ui.js'
s = rd(p)
s = once(s, """<button type="button" class="toast-btn">' + esc(label)""", """<button type="button" class="toast-btn ol-btn-q">' + esc(label)""")
wr(p, s)

# the message box becomes the status line: one slim line, an accent edge, a text link (never the shape of a button)
p = 'tracker/src/app/tracker.css'
s = rd(p)
s = once(s, '.toast { font: 600 14px var(--f-body); border-radius: 8px; }\n', '')
a = '.toast { display: flex; align-items: center; gap: 12px; max-width: min(92vw, 640px); }\n'
z = '.toast-btn { flex: none; background: transparent; color: inherit; border: 1px solid currentColor; border-radius: 6px; padding: 3px 10px; font: 700 13px var(--f-body); cursor: pointer; }\n'
assert s.count(a) == 1 and s.count(z) == 1 and s.index(a) < s.index(z), 'toast rules'
i = s.index(a); j = s.index(z) + len(z)
NEW = """/* the status line (D9, S1, S2): one slim line, an accent edge, a text link for what it offers; never the shape of a button */
.toast { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 16px; box-sizing: border-box; width: min(720px, calc(100vw - 24px)); max-width: none; min-height: 40px; padding: 9px 16px; background: var(--slab); color: var(--on-slab); border: 0; border-left: 4px solid var(--seal); border-radius: 0; box-shadow: none; font: 14px/1.35 var(--f-body); }
.toast > span { min-width: 0; overflow-wrap: anywhere; }
.toast .toast-btn { flex: none; min-height: 36px; padding: 0; border: 0; border-radius: 0; background: none; color: var(--on-slab); font: 700 14px/1.4 var(--f-body); text-decoration: underline 2px var(--seal); text-underline-offset: 3px; cursor: pointer; }
.toast .toast-btn:focus-visible { outline: 3px solid var(--on-slab); outline-offset: 2px; }
@media (max-width: 700px) { .toast .toast-btn { min-height: 40px; } }
"""
s = s[:i] + NEW + s[j:]
wr(p, s)
# the new test joins the browser suite
p = 'package.json'
s = rd(p)
s = once(s, 'tests/tracker-rail.test.js tests/tracker-gameorder-ui.test.js', 'tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-gameorder-ui.test.js')
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly seven lines, in this order: ` M package.json`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`, ` M tracker/src/app/ui.js`, `?? tracker/tests/tracker-status.test.js`.
2. `grep -c "toast-btn ol-btn-q" tracker/src/app/ui.js` -> `1`.
3. `grep -c "the status line (D9" tracker/src/app/tracker.css` -> `1`.
4. `grep -c "tracker-status.test.js" package.json` -> `1`.
5. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css tracker/src/app/shared.css tracker/src/app/live.js tracker/src/app/tracker.html tracker/command-center crafting .github .claude` -> no output.
6. `npm run build > /dev/null 2>&1; echo $?` -> `0`, and `git status --porcelain | sort` is still the seven lines.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK`; step 4 printed `PATCHED`.
- [ ] Step 3 showed `# pass 0` and `# fail 3` before the change.
- [ ] Step 6 exit 1 with `DIFFERENT:`, then exit 0.
- [ ] Step 7 showed `# pass 3` and `# fail 0`.
- [ ] Step 8 showed `# tests 64`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed; no picture, log or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B2-05-status-line.result.md`, in this format:
```
# Result: B2-05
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
1. `git add package.json tracker/src/app/ui.js tracker/src/app/tracker.css tracker/tests/tracker-status.test.js tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-05: the status line replaces the toast's look" -m "Brief: docs/tracker-move/vibe-jobs/B2-05-status-line.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-05-status-line.result.md && git commit -m "B2-05: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip steps 2 to 7 and commit steps 1 and 2, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-05: record the result`; only the allowed files changed; the test file and the patched sources are byte-identical to section 9; the new tests fail 3 of 3 on the base build and pass 3 of 3 after; the other Tracker browser tests pass; the status line looks right in pictures at 1440 and 360 pixels; `tracker/src/core/save.js` is untouched.
