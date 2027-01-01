# B2-24: the Tracker in the six look-B checks (part 2b, plan job 23)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The checks C197 to C202 also measure four Tracker screens, and the screens pass them. The shared saving code (`tracker/src/core/`) is not changed. The check comes first and is seen failing.

## 2. Why
Job 23 of `docs/tracker-move/build-plan-2.md`. The owner chose to tighten the top of the phone screen so that the first rows are in view.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `a9af170fa054a1a4eae7de9fcd63c0e0f5fe4621`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor a9af170fa054a1a4eae7de9fcd63c0e0f5fe4621 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK`. If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only `tracker/command-center/check.js`, `tracker/src/app/tracker.css`, the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`, and create `docs/tracker-move/vibe-jobs/B2-24-lookb.result.md`.
- Everything else is forbidden, above all `tracker/src/core/` and every test file.

## 6. Facts
- The six checks share one run that takes a few minutes. With only the check patch, C197, C198, C199 and C202 fail and C200 and C201 pass: `2/6 passed`. With both patches: `6/6 passed`.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:`), then 0.
- The twenty-eight Tracker browser test files give `# tests 215` and `# pass 215`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- Run all commands from the repository root. Wait for each command; do not interrupt it.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci`. Expected: exit code 0. Then `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium`, then the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9A exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`.
3. Run `cd tracker && CHECK_ONLY=C197,C198,C199,C200,C201,C202 PORT=18418 node command-center/check.js > lb.log 2>&1; echo "exit $?"; cd ..`, then `grep -E "^(PASS|FAIL) C|passed" tracker/lb.log | cut -c1-40`. Expected: `exit 1`; `FAIL` for C197, C198, C199, C202; `PASS` for C200, C201; `2/6 passed`. Anything else: ESCALATE with the output.
4. Run the patch of section 9B exactly as written. Expected output: `PATCHED`.
5. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
6. Run the command of step 3 again. Expected: `exit 0`, six `PASS`, `6/6 passed`. Any `FAIL`: ESCALATE with `grep -A3 "^FAIL" tracker/lb.log | cut -c1-900 | head -30`. Then `rm tracker/lb.log tracker/command-center/evidence/checks-only.json`.
7. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0` and `tail -1 tracker/c245.log` gives `1/1 passed; evidence/checks-only.json written`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
8. Run `cd tracker && node --test tests/ui.test.js tests/tracker-safety-view.test.js tests/tracker-safety-taps.test.js tests/tracker-safety-focus.test.js tests/tracker-rail.test.js tests/tracker-status.test.js tests/tracker-columns.test.js tests/tracker-sheet-focus.test.js tests/tracker-gameorder-ui.test.js tests/tracker-review-layout.test.js tests/tracker-review2.test.js tests/tracker-review3.test.js tests/tracker-review4.test.js tests/tracker-review5.test.js tests/tracker-review6.test.js tests/tracker-review7.test.js tests/tracker-band.test.js tests/tracker-strip.test.js tests/tracker-chapters.test.js tests/tracker-rows.test.js tests/tracker-tools.test.js tests/tracker-overview.test.js tests/tracker-levels.test.js tests/tracker-search.test.js tests/tracker-states.test.js tests/tracker-inplace.test.js tests/tracker-names.test.js tests/tracker-heads.test.js > old-run.log 2>&1; cd ..` (wait). Then `grep -E "^# (tests|pass|fail)|^not ok" tracker/old-run.log | cut -c1-120`. Expected: `# tests 215`, `# pass 215`, `# fail 0`. If only the flaky test above fails, run the command once more and report both results. Any other `not ok`: ESCALATE with `grep -B2 -A10 "^not ok" tracker/old-run.log | head -60`. Then `rm tracker/old-run.log`.
9. These runs may rewrite tracked pictures. Run `git status --porcelain | sort`. If a picture (`.png` or `.jpg`) is listed, restore it with `git checkout -- <path>`. Expected after that: the five lines of acceptance 1.

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand.
- Do not weaken or skip a check or test. Do not commit a log, a picture or an evidence file.
- Copy code blocks exactly, character by character.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. The patches
### 9A. The check (`tracker/command-center/check.js`)
```bash
python3 - <<'PYEOF'
import io
def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8', newline='').write(s)
def once(s, a, b):
    assert s.count(a) == 1, 'not found exactly once: ' + a[:70]
    return s.replace(a, b)

p = 'tracker/command-center/check.js'
s = rd(p)
s = once(s, "for (const wrap of all('.ol-chap-wrap')) {", "for (const wrap of all(map.wrap || '.ol-chap-wrap')) {")
s = once(s, "const gap = slab.getBoundingClientRect().top - hb;", "const gap = ((map.top && document.querySelector(map.top)) || slab).getBoundingClientRect().top - hb; // the Tracker's names strip is the top of its band")
s = once(s, """    const LOOKB_CHOICES = [""", """    // The Tracker's four screens (look B, part 2b): the hosted page, two new characters, the screen's first chapter opened
    const TR_MAP = { wrap: '.lgroup, .ov-chap', top: '#charbar', ledger: '.tr-ledger', row: '.tr-row:not(.ach-pts)', fig: '.ov-table .tr-row > .c', lead: '.tr-lead', huge: '.tr-huge > b' };
    const TR_URL = ROOT6 + 'tracker/site/index.html';
    const trSetup = (go) => async (page) => {
      await page.waitForSelector('#dlg[open]', { timeout: 30000 });
      await page.selectOption('#nchars', '2'); await page.click('#go'); await page.waitForSelector('.ov-table');
      const notice = page.locator('button:has-text("Got it")'); if (await notice.count()) await notice.first().click();
      await go(page);
      await page.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    };
    const trList = (sid) => async (page) => { await page.evaluate((s) => window.__tracker.setView('sec', s), sid); await page.waitForSelector('#ledger .gh'); await page.locator('#ledger .gh .c0').first().click(); await page.waitForSelector('#ledger .er'); };
    const TR_SCREENS = {
      overview: async () => {},
      section: trList('mounts'),
      levels: trList('levels'),
      search: async (page) => { if (!(await page.locator('#q').isVisible())) await page.click('[data-bar="search"]'); await page.fill('#q', 'chocobo'); await page.waitForSelector('#page h1:has-text("chocobo")'); }
    };
    const LOOKB_TRACKER = Object.keys(TR_SCREENS).map((n) => ['tracker-' + n, TR_URL, TR_MAP, trSetup(TR_SCREENS[n])]);
    LOOKB_MOVED.push(...LOOKB_TRACKER);
    // one broken copy of a Tracker screen per rule: its own layout names must be able to fail
    const TR_BROKEN = [
      { rule: 'C6', screen: 'section', width: 1440, css: '.gh.ol-chap > h2.ch-h{text-transform:uppercase!important}' },
      { rule: 'C7', screen: 'overview', width: 1440, css: '.ov-ledger{border-top:0!important}' },
      { rule: 'C7', screen: 'overview', width: 1440, css: '.ov-table .tr-lead{background:none!important}' },
      { rule: 'T7', screen: 'overview', width: 360, css: '.ov-table .tr-row .c{font-size:13px!important}' },
      { rule: 'K9', screen: 'section', width: 1440, dom: () => { document.querySelector('.tr-row').classList.add('ol-r-market'); } },
      { rule: 'C8', screen: 'section', width: 1440, css: '.tr-huge>b{font-size:48px!important}' },
      { rule: 'P3a', screen: 'section', width: 360, css: '.ol-slab{margin-bottom:150px!important}' }
    ];
    const LOOKB_CHOICES = [""")
s = once(s, """      // P3e on the four Atelier result screens""", """      for (const b of TR_BROKEN) {
        const { errors, page } = await open(TR_URL, b.width, b.width > 700 ? 1000 : 800, null, 'light', trSetup(TR_SCREENS[b.screen]));
        if (b.css) await page.addStyleTag({ content: b.css });
        if (b.dom) await page.evaluate(b.dom);
        await page.waitForTimeout(100);
        const V = await page.evaluate(lookbMeter, TR_MAP);
        broken.push({ rule: b.rule, width: b.width, how: 'tracker ' + b.screen + ': ' + (b.css || String(b.dom).slice(0, 60)), count: V[b.rule].length, first: V[b.rule].slice(0, 2) });
        errs.push(...errors.filter((e) => !/Failed to load resource|favicon|net::ERR/.test(e)));
        await page.context().close();
      }
      // P3e on the four Atelier result screens""")
wr(p, s)
print('PATCHED')
PYEOF
```

### 9B. The screens (`tracker/src/app/tracker.css`)
```bash
python3 - <<'PYEOF'
import io
def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8', newline='').write(s)
def once(s, a, b):
    assert s.count(a) == 1, 'not found exactly once: ' + a[:70]
    return s.replace(a, b)

p = 'tracker/src/app/tracker.css'
s = rd(p).rstrip()
s += """

/* ---- the six look-B rules (C197 to C202) on the Tracker's screens ---- */
.gh.ol-chap > h2.ch-h { font: 600 22px/1.15 var(--f-serif); text-transform: none; }
.ov-chap .ov-ledger { border-top: 2px solid var(--ink); }
@media (max-width: 700px) {
  .ov-table .tr-row .c { font-size: 15px; }
  /* the top of a phone screen is the names strip and the band, so that the first rows are in view */
  .page:has(#charbar) { padding-top: 0; }
  .tr-band .ol-kick { display: none; }
  .page:has(> .tr-note) { display: flex; flex-direction: column; }
  .page > .tr-note { order: 1; margin: 12px 0 0; }
}
"""
wr(p, s + chr(10))

print('PATCHED')
PYEOF
```

## 10. Acceptance
1. `git status --porcelain | sort` -> exactly five lines, in this order: ` M tracker/command-center/check.js`, ` M tracker/dist/eveniunt-tracker.html`, ` M tracker/site/index.html`, ` M tracker/site/sw.js`, ` M tracker/src/app/tracker.css`.
2. `git diff --name-only -- tracker/src/core tracker/src/app/one-look.css crafting .github .claude` -> no output.
3. `npm run build > /dev/null 2>&1; echo $?` -> `0`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 printed `BASE_OK`; step 0c printed `BROWSER_OK`.
- [ ] Step 3 showed `2/6 passed` before the screens changed.
- [ ] Step 6 showed `6/6 passed`; step 7 `1/1 passed`.
- [ ] Step 8 showed `# tests 215`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-24-lookb.result.md`, in this format:
```
# Result: B2-24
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
1. `git add tracker/command-center/check.js tracker/src/app/tracker.css tracker/dist/eveniunt-tracker.html tracker/site/index.html tracker/site/sw.js`
2. `git commit -m "B2-24: the Tracker in the look-B checks" -m "Brief: docs/tracker-move/vibe-jobs/B2-24-lookb.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-24-lookb.result.md && git commit -m "B2-24: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.
