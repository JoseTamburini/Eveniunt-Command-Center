# B2-25: check C246, the rows (part 2b, plan job 24)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
A new check, C246, measures the Tracker's rows (actions per row, tap sizes, fields at rest, row heights, rows in view), and the screens pass it. The shared saving code (`tracker/src/core/`) is not changed. The check comes first and is seen failing.

## 2. Why
Job 24 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `ebb4be53af680b027090293bda7d483d2157dfac`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor ebb4be53af680b027090293bda7d483d2157dfac HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK`. If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only `tracker/command-center/check.js`, `tracker/src/app/tracker.css`, the rebuilt copies `tracker/dist/eveniunt-tracker.html`, `tracker/site/index.html`, `tracker/site/sw.js`, and create `docs/tracker-move/vibe-jobs/B2-25-rows.result.md`.
- Everything else is forbidden, above all `tracker/src/core/` and every test file.

## 6. Facts
- With only the check patch, C246 fails (`0/1 passed`): some controls are under the tap size. With both patches it passes (`1/1 passed`).
- The checks C197 to C202 and C245 pass today and must still pass: `7/7 passed`. Together they take several minutes.
- `npm run build` exits with code 1 the first time a built file really changes (it says `DIFFERENT:`), then 0.
- The twenty-eight Tracker browser test files give `# tests 215` and `# pass 215`. They take several minutes. The known flaky test ("hosted site: cloud sync signs in once (gate 1E)"): if it alone fails, run the command once more and report both results; never edit it.
- Run all commands from the repository root. Wait for each command; do not interrupt it.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci`. Expected: exit code 0. Then `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium`, then the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9A exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`.
3. Run `cd tracker && CHECK_ONLY=C246 PORT=18418 node command-center/check.js > lb.log 2>&1; echo "exit $?"; cd ..`, then `grep -E "^(PASS|FAIL) C|passed" tracker/lb.log | cut -c1-40`. Expected: `exit 1`, `FAIL C246`, `0/1 passed`. Anything else: ESCALATE with the output.
4. Run the patch of section 9B exactly as written. Expected output: `PATCHED`.
5. Run `npm run build > build1.log 2>&1; echo "exit $?"; tail -1 build1.log | cut -c1-250`. Expected: `exit 1` and a last line starting `DIFFERENT:`. Then `npm run build > build2.log 2>&1; echo "exit $?"`. Expected `exit 0`. Then `rm build1.log build2.log`.
6. Run the command of step 3 again. Expected: `exit 0`, `PASS C246`, `1/1 passed`. A `FAIL`: ESCALATE with `grep -A3 "^FAIL" tracker/lb.log | cut -c1-900 | head -30`. Then `rm tracker/lb.log tracker/command-center/evidence/checks-only.json`.
7. Run `cd tracker && CHECK_ONLY=C197,C198,C199,C200,C201,C202,C245 PORT=18418 node command-center/check.js > c245.log 2>&1; echo "exit $?"; cd ..`. Expected `exit 0` and `tail -1 tracker/c245.log` gives `7/7 passed; evidence/checks-only.json written`. Then `rm tracker/c245.log tracker/command-center/evidence/checks-only.json`.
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
s = once(s, """      void server;
    });

  } finally {""", """      void server;
    });

    // ── C246 (look B, part 2b, rows; docs/tracker-move/build-plan-2.md, job 24) The hosted Tracker, two new characters, at 1,440 and 360 px: the Overview, a list, the level list, the search page and an opened row.
    //    A1 at most one primary in a row, the band, the toolbar or a chapter head; A2 a row has at most the tick group (counted as one) and one opener; A6 every control at least 36 px (phone: 40 px high);
    //    F1 the only fields at rest are the two searches and the level fields; P4 at 1,440 no row at rest over 64 px and at least 8 rows in view on a list and on the search page; P2 on a phone no row over 96 px,
    //    an opened row at most 360 px; T2 the data face holds figures only. The shared header's module links are not measured here (C240 measures the header). Each rule is seen failing on a broken copy.
    await guard('C246', async () => {
      const server = await start(PORT5), TR = ROOT5 + 'tracker/', seen = {}, bad = [], errAll = [];
      const meter = () => {
        const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; };
        const all = (sel, root) => [...(root || document).querySelectorAll(sel)].filter(vis);
        const W = innerWidth, CTL = 'button, a[href], input, select, textarea, summary, [role=button]';
        const V = { A1: [], A2: [], A6: [], F1: [], P4: [], P2: [], T2: [] };
        const word = (e) => (e.textContent || e.getAttribute('aria-label') || e.id || e.className || e.tagName).trim().slice(0, 24);
        for (const s of all('.tr-row, .ol-slab, .bar.tr-tools, .gh')) if (all('.ol-btn-p', s).length > 1) V.A1.push(word(s) + ': ' + all('.ol-btn-p', s).length + ' primaries');
        for (const r of all('.tr-row')) {
          const c = all(CTL, r).concat(r.matches(CTL) ? [r] : []), ticks = c.filter((x) => x.matches('.tk, .lvl')), n = c.length - ticks.length + (ticks.length ? 1 : 0);
          if (n > 2) V.A2.push(word(r) + ': ' + n + ' controls');
        }
        for (const x of all(CTL)) {
          if (x.closest('.ol-hdr nav')) continue;
          const b = x.getBoundingClientRect();
          if (W <= 700 ? b.height < 39.5 : (b.width < 35.5 || b.height < 35.5)) V.A6.push(word(x) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height));
        }
        for (const e of all('input:not([type=checkbox]):not([type=radio]), select, textarea')) if (!(e.id === 'q' || e.id === 'find' || e.classList.contains('lvl'))) V.F1.push(word(e) + ' is a field at rest');
        for (const r of all('.tr-row')) { const h = r.getBoundingClientRect().height, max = W > 700 ? 64 : 96; if (h > max + 0.5) (W > 700 ? V.P4 : V.P2).push(word(r) + ' row ' + Math.round(h) + ' px'); }
        for (const d of all('.det')) { const h = d.getBoundingClientRect().height; if (W <= 700 && h > 360) V.P2.push('opened row ' + Math.round(h) + ' px'); }
        for (const e of all('body *')) {
          const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('').trim();
          if (!own || getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '') !== 'IBM Plex Mono') continue;
          if ((own.length > 1 && !/[0-9]/.test(own)) || e.closest('label, select, h1, h2, h3')) V.T2.push(e.tagName + ' "' + own.slice(0, 20) + '" in the data face');
        }
        const hb = document.querySelector('.ol-hdr').getBoundingClientRect().bottom;
        V.inView = all('.tr-row').filter((r) => { const b = r.getBoundingClientRect(); return b.top >= hb - 0.5 && b.bottom <= innerHeight + 0.5; }).length;
        return V;
      };
      const list = async (page, sid) => { await page.evaluate((s) => window.__tracker.setView('sec', s), sid); await page.waitForSelector('#ledger .gh'); await page.locator('#ledger .gh .c0').first().click(); await page.waitForSelector('#ledger .er'); };
      const SCREENS = {
        overview: async () => {},
        section: (page) => list(page, 'mounts'),
        levels: (page) => list(page, 'levels'),
        search: async (page) => { if (!(await page.locator('#q').isVisible())) await page.click('[data-bar="search"]'); await page.fill('#q', 'chocobo'); await page.waitForSelector('#page h1:has-text("chocobo")'); },
        opened: async (page) => { await list(page, 'mounts'); await page.locator('#ledger .er .c0').nth(1).click(); await page.waitForSelector('.det .tr-states'); }
      };
      const look = async (name, w, css, dom) => {
        const { ctx, errors } = await context({ serviceWorkers: 'block', viewport: { width: w, height: w > 700 ? 1000 : 800 } });
        const page = await ctx.newPage();
        await page.goto(TR);
        await page.waitForSelector('#dlg[open]', { timeout: 30000 });
        await page.selectOption('#nchars', '2'); await page.click('#go'); await page.waitForSelector('.ov-table');
        const notice = page.locator('button:has-text("Got it")'); if (await notice.count()) await notice.first().click();
        await SCREENS[name](page);
        if (css) await page.addStyleTag({ content: css });
        if (dom) await page.evaluate(dom);
        await page.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(700);
        const V = await page.evaluate(meter);
        await ctx.close();
        errAll.push(...real(errors));
        return V;
      };
      for (const w of [1440, 360]) for (const name of Object.keys(SCREENS)) {
        const V = await look(name, w);
        seen[name + ' ' + w] = { inView: V.inView };
        for (const rule of ['A1', 'A2', 'A6', 'F1', 'P4', 'P2', 'T2']) if (V[rule].length) bad.push({ rule, screen: name, width: w, first: V[rule].slice(0, 3), count: V[rule].length });
        if (w === 1440 && (name === 'section' || name === 'search') && V.inView < 8) bad.push({ rule: 'P4', screen: name, width: w, first: ['only ' + V.inView + ' rows in view'] });
      }
      const BROKEN = [
        { rule: 'A1', width: 1440, dom: () => { document.querySelector('.tr-row').insertAdjacentHTML('beforeend', '<button class="ol-btn-p">One</button><button class="ol-btn-p">Two</button>'); } },
        { rule: 'A2', width: 360, dom: () => { document.querySelector('.tr-row').insertAdjacentHTML('beforeend', '<button style="min-width:40px;min-height:40px">x</button><button style="min-width:40px;min-height:40px">y</button>'); } },
        { rule: 'A6', width: 1440, css: '.er.tr-row .c0{align-self:center!important;min-height:0!important;height:20px!important}' },
        { rule: 'F1', width: 360, dom: () => { document.querySelector('.bar.tr-tools').insertAdjacentHTML('beforeend', '<select style="height:40px"><option>all</option></select>'); } },
        { rule: 'P4', width: 1440, css: '.er.tr-row{min-height:80px!important}' },
        { rule: 'P2', width: 360, css: '.det{min-height:400px!important}', screen: 'opened' },
        { rule: 'T2', width: 1440, css: '.er .tr-name{font-family:var(--f-data)!important}' }
      ];
      const broken = [];
      for (const b of BROKEN) { const V = await look(b.screen || 'section', b.width, b.css, b.dom); broken.push({ rule: b.rule, count: V[b.rule].length }); }
      record('C246', 'The Tracker in look B, rows (hosted page, real data, 1,440 and 360 px: Overview, a list, the level list, search and an opened row): at most one primary (A1), a tick group and one opener per row (A2), every control at least 36 px and 40 px high on a phone (A6), only purpose fields at rest (F1), rows at most 64 px with 8 in view at 1,440 (P4), rows at most 96 px and an opened row at most 360 px on a phone (P2), figures only in the data face (T2); each rule is seen failing on a broken copy',
        bad.length === 0 && broken.length === 7 && broken.every((b) => b.count >= 1) && errAll.length === 0, { violations: bad.slice(0, 8), broken, seen, errors: errAll.slice(0, 3) });
      void server;
    });

  } finally {""")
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

/* ---- tap sizes (A6): the name of a row opens it over the whole row, and no control is under size ---- */
.er.tr-row .c0 { align-self: stretch; align-content: center; }
.er.tr-row:not(.tr-has-fig) .c0 { min-height: 44px; }
.tr-rail button, .tr-rail a, .tr-rail summary { min-height: 36px; }
.ol-hdr [data-act="settings"] { min-height: 36px; }
@media (max-width: 700px) {
  .er.tr-row.tr-has-fig { padding-bottom: 0; }
  .er.tr-row.tr-has-fig .c0 { box-sizing: border-box; min-height: 40px; padding-top: 0; margin-bottom: -1px; }
  .ol-hdr [data-act="settings"], .ol-hdr .search input, .ol-hdr .clock { min-height: 40px; }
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
- [ ] Step 3 showed `0/1 passed` before the screens changed.
- [ ] Step 6 showed `1/1 passed`; step 7 `7/7 passed`.
- [ ] Step 8 showed `# tests 215`, `# fail 0` (or the flaky test passed on its re-run, both results reported).
- [ ] Only the files of acceptance 1 are changed.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-25-rows.result.md`, in this format:
```
# Result: B2-25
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
2. `git commit -m "B2-25: check C246, the rows" -m "Brief: docs/tracker-move/vibe-jobs/B2-25-rows.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-25-rows.result.md && git commit -m "B2-25: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.
