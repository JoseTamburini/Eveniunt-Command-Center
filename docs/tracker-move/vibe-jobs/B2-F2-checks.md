# B2-F2: review fixes O5, O6, O7 (the tests and the check C245 must catch what they promise)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
An outside review of part 2a found that three of our guards could pass while the thing they guard is broken: (O5) the navigation save test never taps the bottom bar's Search button; (O6) the find-box focus test still passes when filtering is switched off, because an unfiltered list is not empty; (O7) the check C245 looks only at the first percent, the first row of ticks and the first Index lines, so later ones can be hidden or too narrow without it noticing. This job strengthens them, and adds to C245 a long character name on the narrowest phone (320 px), the Search button, the Index sheet's lines, the name column at 150 px and up to 860 px, and five more broken-copy cases. Two of the new rules are not met by today's build (Undo is 34 px wide, the name column is 109 to 120 px at 701 to 720 px with eight characters): C245 must fail on exactly six results after this job, by design. The next job (B2-F3) fixes the build and C245 passes then.

## 2. Why
Part of the Tracker move into the new look, part 2a. The review is recorded in `docs/tracker-move/review-2a-adjudication.md`; the owner chose to fix everything it asked for. Tests first, seen failing: this job shows two guards catching a deliberately broken copy and the check failing on the six results the next job repairs.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2`. Base commit: `78811a1dd26b304f22d008e73823bb1a75527898`.
- Run: `git fetch origin claude/tracker-build-2 && git checkout claude/tracker-build-2 && git pull --ff-only && git merge-base --is-ancestor 78811a1dd26b304f22d008e73823bb1a75527898 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.
- Then run `git log --format=%s | grep -c "B2-F1: record the result"`. Expected: `1` (the job B2-F1 is done). Anything else: ESCALATE (step 0).

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `tracker/command-center/check.js`, `tracker/tests/tracker-safety-view.test.js`, `tracker/tests/tracker-safety-focus.test.js`; in steps 6 and 8 the built file `tracker/dist/eveniunt-tracker.html` is changed on purpose and then restored with `git checkout`; and create no new file besides the result file; and `docs/tracker-move/vibe-jobs/B2-F2-checks.result.md`.
- Everything else is forbidden, in particular `tracker/src/core/` (above all `save.js`), `tracker/src/app/one-look.css`, `tracker/src/app/shared.css`, `tracker/src/app/live.js`, every other test file, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`.

## 6. Facts
- The check is run alone with `CHECK_ONLY=C245`; it writes `tracker/command-center/evidence/checks-only.json`, which is deleted and never committed. It takes about one minute.
- The patch changes only the three allowed files. It adds no backslash escapes. The check's count of results rises from 49 to 59.
- On today's build C245 FAILS, on exactly these six results: `status 390`, `status 360`, `status long name 320`, `columns 701 x8`, `columns 720 x8`, `columns 768 x8`. That is the point of this job (tests first); the next job repairs them. A pass, or any other failing result, is an ESCALATE.
- The two edited test files pass on today's build (the Search click and the filter assertions hold). Steps 6 and 8 each break a copy of the built file on purpose and expect the test to fail, then restore it.
- The navigation test file has 6 tests (`# pass 6`); the focus test file has 4 (`# pass 4`).
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:` and lists the files), then 0. Run it twice; the second run must exit 0 and change nothing.
- Run all commands from the repository root.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0. Then run `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium` (about 3 minutes, passwordless `sudo`; wait, do not interrupt), then run the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9A exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
3. Run `git status --porcelain | sort`. Expected exactly these three lines: ` M tracker/command-center/check.js`, ` M tracker/tests/tracker-safety-focus.test.js`, ` M tracker/tests/tracker-safety-view.test.js`. Then run `node --check tracker/command-center/check.js; echo "exit $?"`. Expected `exit 0`.
4. Run `cd tracker && node tests/tracker-safety-view.test.js > run.log 2>&1; node tests/tracker-safety-focus.test.js >> run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/run.log | cut -c1-60`. Expected: ten `ok` lines, `# pass 6`, `# fail 0`, `# pass 4`, `# fail 0`. Any `not ok`: ESCALATE with `grep -A8 "error:" tracker/run.log | head -40`. Then `rm tracker/run.log`.
5. Break a copy so that the bottom bar's Search button writes the save: run the python block of section 9B. Expected output: `BROKEN SEARCH`.
6. Run `cd tracker && node tests/tracker-safety-view.test.js > run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/run.log | cut -c1-80`. Expected exactly one `not ok`, the line `not ok 5 - TR-D2 navigation at 360`, with `# pass 5` and `# fail 1`. Then `rm tracker/run.log` and run `git checkout -- tracker/dist/eveniunt-tracker.html`.
7. Break a copy so that the find box no longer filters: run the python block of section 9C. Expected output: `BROKEN FIND`.
8. Run `cd tracker && node tests/tracker-safety-focus.test.js > run.log 2>&1; cd ..`, then `grep -E "^(not )?ok|^# (pass|fail)" tracker/run.log | cut -c1-80`. Expected: `not ok 2 - TR-D3 at 1440` and `not ok 4 - TR-D3 at 360` (the two find-box tests), `# pass 2`, `# fail 2`. Then `rm tracker/run.log` and run `git checkout -- tracker/dist/eveniunt-tracker.html`. Then `git status --porcelain | sort`: expected the three lines of step 3 only.
9. Run `cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 1`. Then `grep -A2 "^FAIL C245" tracker/c245.log | grep -o '"failing":.*"det"' | head -1`. Expected exactly this one line: `"failing":["status 390","status 360","status long name 320","columns 701 x8","columns 720 x8","columns 768 x8"],"count":59,"errors":[],"det"`. A different list: ESCALATE with the whole `FAIL` line (first 1500 characters). Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
10. Run `git status --porcelain | sort`. Expected exactly the three lines of step 3 (restore any picture with `git checkout -- <path>`).

## 8. Do not
- Do not change anything outside section 5. Do not edit a built file by hand: only `npm run build` writes them.
- Do not weaken or skip a test to make it pass. Do not commit a log or a picture.
- Copy code blocks exactly, character by character; do not retype, reformat or "fix" them, and do not change any backslash.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. The patch (run from the repository root)
```bash
python3 - <<'PYEOF'
import io
def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, s): io.open(p, 'w', encoding='utf-8', newline='').write(s)
def once(s, a, b):
    assert s.count(a) == 1, 'not found exactly once: ' + a[:70]
    return s.replace(a, b)

# ---------------- the check C245 (O7) ----------------
p = 'tracker/command-center/check.js'
s = rd(p)
# the rail: every Index line shown, every percent shown (not only the first); a one-character dash marks a section with nothing to count
s = once(s, """.test(fpc.textContent) };""", """.test(fpc.textContent), shownLines: [...document.querySelectorAll('#side .nav-link.ol-ix')].filter(shown).length, allPc: [...document.querySelectorAll('#side .nav-link .pc, #side .nav-folder > summary .pc')].every((e) => shown(e) && (/^[0-9]+%$/.test(e.textContent) || e.textContent.length === 1)) };""")
s = once(s, """m.lines > 20 && m.pc && m.fpc;""", """m.lines > 100 && m.shownLines === m.lines && m.pc && m.fpc && m.allPc;""")
# the status line: width of Undo, and no clipping; up to two lines on a phone
s = once(s, """btnH: Math.round(b.getBoundingClientRect().height), link: b.classList.contains('ol-btn-q'), text: t.textContent };""", """btnH: Math.round(b.getBoundingClientRect().height), btnW: Math.round(b.getBoundingClientRect().width), clipped: t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1, link: b.classList.contains('ol-btn-q'), text: t.textContent };""")
s = once(s, """m.h >= 40 && m.h <= 64 && m.bw <= m.vw - 20 && m.line === 'underline' && m.border === '0px' && m.link && m.btnH >= (w <= 700 ? 40 : 36) &&""", """m.h >= 40 && m.h <= (w <= 700 ? 100 : 64) && !m.clipped && m.bw <= m.vw - 20 && m.line === 'underline' && m.border === '0px' && m.link && m.btnH >= (w <= 700 ? 40 : 36) && m.btnW >= (w <= 700 ? 40 : 0) &&""")
# the columns: every row, not only the first; the name column keeps 150 px up to 860 px
s = once(s, """const cols = [...row.querySelectorAll(':scope > .c')].map(w), ticks = [...row.querySelectorAll('.tk')].map((t) => t.getBoundingClientRect());""", """const cols = [...document.querySelectorAll('.er')].flatMap((r) => [...r.querySelectorAll(':scope > .c')]).map(w), ticks = [...document.querySelectorAll('.er .tk')].map((t) => t.getBoundingClientRect());""")
s = once(s, """return { n: cols.length,""", """return { n: row.querySelectorAll(':scope > .c').length,""")
s = once(s, """const colsGood = (m, n) => m.n === n && m.ov >= 36 && m.cols >= 36 && m.tickW >= 36 && m.tickH >= 36 && m.head >= 36 && m.name >= 100 && m.wide <= 0;""", """const colsGood = (m, n, w) => m.n === n && m.ov >= 36 && m.cols >= 36 && m.tickW >= 36 && m.tickH >= 36 && m.head >= 36 && m.name >= (w <= 860 ? 150 : 100) && m.wide <= 0;""")
s = once(s, """const m = await colsM(page); const k = 'columns ' + w + ' x' + n; ck[k] = colsGood(m, n); if (!ck[k]) det[k] = m;""", """const m = await colsM(page); const k = 'columns ' + w + ' x' + n; ck[k] = colsGood(m, n, w); if (!ck[k]) det[k] = m;""")
s = once(s, """async (p) => colsGood(await colsM(p), 8));""", """async (p) => colsGood(await colsM(p), 8, 701));""")
# the phone: the Search button puts the cursor in the search box; every line of the Index sheet is shown
s = once(s, """        if (w !== 700) {
          const sm = await statusM(page);""", """        await page.click('[data-bar="search"]'); ck['search ' + w] = await page.evaluate(() => document.activeElement.id === 'q');
        if (w === 360) { await page.click('[data-bar="index"]'); await page.waitForTimeout(150); ck['sheet links 360'] = await sheetLinksShown(page); await page.click('#tr-sheet .tr-close'); }
        if (w !== 700) {
          const sm = await statusM(page);""")
s = once(s, """      const colsM = async (page) => {""", """      const sheetLinksShown = (page) => page.evaluate(() => { document.querySelectorAll('#tr-sheet details').forEach((d) => { d.open = true; }); const all = [...document.querySelectorAll('#tr-sheet .nav-link.ol-ix')]; return all.length > 100 && all.every((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none'); });
      const colsM = async (page) => {""")
# a long character name on the narrowest phone: the status line may wrap, but never clips and Undo stays 40 x 40
s = once(s, """      { // the status line on a computer""", """      { // the status line on the narrowest phone, with a long character name
        const { ctx, page, errors } = await openTr(320, 2, true);
        const sm = await statusM(page); ck['status long name 320'] = statusGood(sm, 320) && sm.text.includes('Character Number 1'); if (!ck['status long name 320']) det['status long name 320'] = sm;
        await done(ctx, errors, 'status long name 320');
      }
      { // the status line on a computer""")
# seen failing on copies: later Index lines hidden, later percents hidden, a dead Search button, later tick columns narrowed, hidden sheet lines
s = once(s, """      await broken('sheet', 360, 2,""", """      await broken('rail links', 1440, 2, '#side .nav-link:nth-of-type(n+3) { display: none !important; }', async (p) => railGood(await railM(p)));
      await broken('rail percents', 1440, 2, '#side .nav-link:nth-of-type(n+3) .pc { display: none !important; }', async (p) => railGood(await railM(p)));
      await broken('search', 360, 2, '[data-bar="search"] { pointer-events: none !important; }', async (p) => { await p.click('[data-bar="home"]'); await p.click('[data-bar="search"]', { force: true, noWaitAfter: true }).catch(() => {}); return p.evaluate(() => document.activeElement.id === 'q'); });
      await broken('later ticks', 701, 8, '.er + .er .tk { width: 20px !important; min-width: 0 !important; }', async (p) => colsGood(await colsM(p), 8, 701));
      await broken('sheet links', 360, 2, '#tr-sheet .nav-link:nth-of-type(n+3) { display: none !important; }', async (p) => { await p.click('[data-bar="index"]'); await p.waitForTimeout(150); return sheetLinksShown(p); });
      await broken('sheet', 360, 2,""")
s = once(s, """Object.keys(ck).length === 49 &&""", """Object.keys(ck).length === 59 &&""")
wr(p, s)

# ---------------- the navigation save guard (O5) ----------------
p = 'tracker/tests/tracker-safety-view.test.js'
s = rd(p)
s = once(s, """    if (phone) {
      // the sheet opened and closed three ways""", """    if (phone) {
      // the Search button of the bottom bar
      await page.click('[data-bar="search"]');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'q', 'the Search button puts the cursor in the search box');
    }
    if (phone) {
      // the sheet opened and closed three ways""")
wr(p, s)

# ---------------- the find box really filters (O6) ----------------
p = 'tracker/tests/tracker-safety-focus.test.js'
s = rd(p)
s = once(s, """    assert.ok(await page.locator('.er').count() > 0, 'the list is filtered by the whole text');""", """    const rows = await page.locator('.er').allTextContents();
    assert.ok(rows.length > 0 && rows.length < total, 'the list is filtered by the whole text: ' + rows.length + ' of ' + total);
    assert.ok(rows.some((t) => t.toLowerCase().includes('choc')), 'a row with the typed text in its name is left');
    await page.fill('#find', 'zzzqqq');
    await page.waitForTimeout(500);
    assert.equal(await page.locator('.er').count(), 0, 'a word that matches nothing leaves no rows');""")
s = once(s, """    await show(page, 'mounts');
    await page.click('#find');
    await page.keyboard.type('cho');""", """    await show(page, 'mounts');
    const total = await page.locator('.er').count();
    await page.click('#find');
    await page.keyboard.type('cho');""")
wr(p, s)
print('PATCHED')
PYEOF
```

### 9B. Break a copy: the Search button writes the save
```bash
python3 - <<'PYEOF'
import io
p = 'tracker/dist/eveniunt-tracker.html'
s = io.open(p, encoding='utf-8').read()
a = "else if (w === 'search') { closeSheet(false);"
assert s.count(a) == 1, 'not found exactly once'
io.open(p, 'w', encoding='utf-8', newline='').write(s.replace(a, "else if (w === 'search') { ST.updated = Date.now() + 1; ET.saveState(ST, true); closeSheet(false);"))
print('BROKEN SEARCH')
PYEOF
```

### 9C. Break a copy: the find box no longer filters
```bash
python3 - <<'PYEOF'
import io
p = 'tracker/dist/eveniunt-tracker.html'
s = io.open(p, encoding='utf-8').read()
a = "UI.find = e.target.value; renderLedger();"
assert s.count(a) == 1, 'not found exactly once'
io.open(p, 'w', encoding='utf-8', newline='').write(s.replace(a, "UI.find = ''; renderLedger();"))
print('BROKEN FIND')
PYEOF
```

## 10. Acceptance (run in this order)
1. `git status --porcelain | sort` -> exactly three lines: ` M tracker/command-center/check.js`, ` M tracker/tests/tracker-safety-focus.test.js`, ` M tracker/tests/tracker-safety-view.test.js`.
2. `grep -c "sheetLinksShown" tracker/command-center/check.js` -> `3`.
3. `grep -c "status long name 320" tracker/command-center/check.js` -> `2`.
4. `git diff --name-only -- tracker/src tracker/dist tracker/site package.json crafting .github .claude` -> no output.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran (`BROWSER_OK`). If the browser did not start, say so and use `DONE-NOT-RUN`.
- [ ] Step 0 printed `BASE_OK` and the count `1`; step 2 printed `PATCHED`.
- [ ] Step 4 showed ten `ok` and `# pass 6`, `# pass 4`.
- [ ] Step 6 showed exactly one `not ok` (the 360 navigation test) on the broken copy, and the copy was restored.
- [ ] Step 8 showed the two find-box tests `not ok` on the broken copy, and the copy was restored.
- [ ] Step 9 showed `exit 1`, exactly the six failing results, `"count":59`, `"errors":[]`.
- [ ] Only the three files of acceptance 1 are changed; no picture, log, evidence file or `package-lock.json`.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B2-F2-checks.result.md`, in this format:
```
# Result: B2-F2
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
1. `git add tracker/command-center/check.js tracker/tests/tracker-safety-view.test.js tracker/tests/tracker-safety-focus.test.js`
2. `git commit -m "B2-F2: the review fixes for the tests and the check C245" -m "Brief: docs/tracker-move/vibe-jobs/B2-F2-checks.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-F2-checks.result.md && git commit -m "B2-F2: record the result"`
5. `git push origin claude/tracker-build-2`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2` and push again. Never push elsewhere; never force. Show the output of the push.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 of this section and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the work steps, run every acceptance command again (acceptance 1 then prints nothing, which is correct), and write the result file with `Head commit:` = that commit's hash. A result file from an earlier run may exist (for example an ESCALATE); overwrite it.

## 15. Verification by the orchestrator
Claude checks: the head subject `B2-F2: record the result`; only the three files changed; the patched files are byte-identical to the patch applied on the base; the same six results fail on a rebuilt copy of the base; the two broken-copy proofs fail the new tests and not the old ones; `tracker/src/core/save.js` is untouched.

