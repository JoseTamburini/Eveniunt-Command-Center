# B2-30: check C246, the windows and the empty page (part 2b, plan job 29)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Check C246 also shows that every window closes by button, outside tap and Escape except the one for unreadable data, has one main action (48 px and full width on a phone), and that the page with no characters is the full empty state. Only the check changes: no app code. The app already passes, so the new part is proved by seven spoiled copies that it must catch.

## 2. Why
Job 29 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `1efd909bddbaee2c0f2d9c48c63de96540c92317`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor 1efd909bddbaee2c0f2d9c48c63de96540c92317 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK`. If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only `tracker/command-center/check.js`, and create `docs/tracker-move/vibe-jobs/B2-30-windows.result.md`.
- Everything else is forbidden.

## 6. Facts
- `CHECK_ONLY=C246` runs the one check. It takes several minutes (up to ten). It passes before and after the change.
- No built file changes: `npm run build` must exit 0 and change nothing.
- Run all commands from the repository root. Wait for each command; do not interrupt it.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci`. Expected: exit code 0. Then `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium`, then the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9 exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
3. Run `cd tracker && CHECK_ONLY=C246 PORT=18418 node command-center/check.js > c246.log 2>&1; echo "exit $?"; cd ..; tail -1 tracker/c246.log`. Expected `exit 0` and `1/1 passed; evidence/checks-only.json written`. Anything else: ESCALATE with `grep -A3 "^FAIL C246" tracker/c246.log | cut -c1-900 | head -30`.
4. Run `node -e "const d=require('./tracker/command-center/evidence/checks-only.json').results[0].detail; console.log(d.closing.length, d.hurt.map(x=>x.count>0).join(' '))"`. Expected exactly: `0 true true true true true true true`.
5. Run `rm tracker/c246.log tracker/command-center/evidence/checks-only.json`, then `npm run build > build.log 2>&1; echo "exit $?"; rm build.log`. Expected `exit 0`.
6. Run `git status --porcelain`. Expected exactly one line: ` M tracker/command-center/check.js`. If a picture (`.png` or `.jpg`) is also listed, restore it with `git checkout -- <path>`.

## 8. Do not
- Do not change any other check, test or source file. Do not weaken or remove any part of C246.
- Copy the code block exactly, character by character.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. The patch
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
s = once(s, """      record('C246', 'The Tracker in look B, rows (hosted page""", """      // the windows and the empty page: every window closes by its button, a tap outside and Escape, except the one for unreadable data;
      // one main action each, 48 px high and full width on a phone; with no characters the page is the full empty state (E1)
      const shut = (page) => page.waitForFunction(() => !document.querySelector('#dlg').open, null, { timeout: 3000 }).then(() => true).catch(() => false);
      const settingsAt = async (page, tab) => { await page.click('[data-act="settings"]'); await page.click('#dlg [data-tab="' + tab + '"]'); };
      const SAVE = JSON.stringify({ version: '1.0.5', 'starting-class': '', custom: {}, 'bookmarked-groups': [], 'bookmarked-tasks': [], overall: { character: { 'mount-guide': { 1: 'Y' } } } });
      const toImport = async (page) => { await settingsAt(page, 'data'); await page.setInputFiles('#desk-files', { name: 'Sheet Hero (World) - FFXIV Completionist.json', mimeType: 'application/json', buffer: Buffer.from(SAVE) }); await page.waitForSelector('#do-import'); };
      const WINDOWS = {
        settings: (page) => settingsAt(page, 'count'),
        'fill links': async (page) => { await settingsAt(page, 'count'); await page.click('#fill-links'); },
        import: toImport,
        report: async (page) => { await toImport(page); await page.click('#do-import'); await page.waitForSelector('text=Import finished'); },
        disagreement: async (page) => {
          await page.evaluate(() => { const t = window.__tracker; t.ST.chars[0].lodestone = '12345678'; t.ST.ticks.c1[t.IDX.sections.find((x) => x.id === 'mounts').groups[0].keys[3]] = 1; t.render(); });
          await settingsAt(page, 'online'); await page.click('#fc-now'); await page.waitForSelector('#apply', { timeout: 15000 });
        }
      };
      const sheetMeter = (page, w) => page.evaluate((w) => {
        const d = document.querySelector('#dlg'), main = [...d.querySelectorAll('.ol-btn-p')], out = [];
        if (main.length !== 1) out.push(main.length + ' main actions');
        else if (w <= 700) { const b = main[0].getBoundingClientRect(); if (b.height < 47.5 || b.width < d.clientWidth - 48) out.push('main action ' + Math.round(b.width) + 'x' + Math.round(b.height) + ' is not 48 px and full width'); }
        return out;
      }, w);
      const windows = async (w, only, spoil) => {
        const { ctx, errors } = await context({ serviceWorkers: 'block', viewport: { width: w, height: w > 700 ? 1000 : 800 } });
        await ctx.route(/ffxivcollect[.]com/, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: r.request().url().endsWith('/mounts/owned') ? '[{"id":1}]' : r.request().url().endsWith('/owned') ? '[]' : '{}' }));
        const page = await ctx.newPage(), out = [];
        page.on('dialog', (d) => d.accept());
        const apply = async () => { if (spoil) await page.evaluate(spoil); };
        const ways = async (name, reopen) => {
          for (const way of ['button', 'outside', 'Escape']) {
            await reopen();
            await page.waitForSelector('#dlg[open]');
            await page.waitForTimeout(300);
            await apply();
            for (const x of await sheetMeter(page, w)) out.push(name + ': ' + x);
            if (way === 'button') await page.locator('#dlg [data-close]').first().click({ timeout: 3000 }).catch(() => {});
            else if (way === 'outside') await page.mouse.click(4, 4);
            else await page.keyboard.press('Escape');
            if (!(await shut(page))) { out.push(name + ': does not close by ' + way); await page.evaluate(() => document.querySelector('#dlg').close()); }
          }
        };
        await page.goto(TR);
        await page.waitForSelector('#dlg[open]', { timeout: 30000 });
        const notice = page.locator('button:has-text("Got it")');
        let first = true;
        if (!only || only === 'first run') await ways('first run', async () => { if (first) { first = false; return; } await page.click('#start-setup'); });
        else { await page.click('#dlg [data-close]'); }
        if (await notice.count()) await notice.first().click();
        if (!only || only === 'empty page') {
          await apply();
          const e1 = await page.evaluate(() => {
            const q = (s) => document.querySelectorAll('#page .tr-empty ' + s), deco = q('.tr-deco')[0];
            const o = [];
            if (q('.ol-kick').length !== 1 || q('h1').length !== 1 || q('.tr-empty-s').length !== 1) o.push('no kicker, headline and sentence');
            if (q('.tr-steps li').length < 1 || q('.tr-steps li').length > 3) o.push('steps ' + q('.tr-steps li').length);
            if (q('.ol-btn-p').length !== 1) o.push(q('.ol-btn-p').length + ' main actions');
            if (!deco || deco.getAttribute('aria-hidden') !== 'true' || deco.textContent.trim()) o.push('decoration is read aloud or says something');
            if (document.documentElement.scrollWidth > innerWidth) o.push('scrolls sideways');
            return o;
          });
          for (const x of e1) out.push('empty page: ' + x);
        }
        if (!only || Object.keys(WINDOWS).includes(only) || only === 'unreadable') {
          await page.click('#start-setup'); await page.selectOption('#nchars', '2'); await page.click('#go'); await page.waitForSelector('.ov-table');
          await page.waitForTimeout(6500);
          await page.evaluate(() => { const t = window.__tracker; const k = [...t.IDX.byKey].find(([x, h]) => h.e.n === 'The Ultimate Weapon' && x.startsWith('quests-msq-'))[0]; t.ST.ticks.c1[k] = 1; t.render(); });
          for (const [name, go] of Object.entries(WINDOWS)) if (!only || only === name) await ways(name, () => go(page));
          if (!only || only === 'unreadable') {
            await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('eveniunt-command-center', 1); r.onsuccess = () => { const t = r.result.transaction('save', 'readwrite'); const st = t.objectStore('save'); const g = st.get('main'); g.onsuccess = () => { const d = g.result; d.modules.tracker.ticks = 'broken'; st.put(d, 'main'); }; t.oncomplete = res; }; }));
            await page.reload();
            await page.waitForSelector('#dl-bad', { timeout: 30000 });
            await page.waitForTimeout(300);
            await apply();
            for (const x of await sheetMeter(page, w)) out.push('unreadable: ' + x);
            if (await page.locator('#dlg [data-close]').count()) out.push('unreadable: has a Close button');
            await page.mouse.click(4, 4); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
            if (!(await page.locator('#dlg[open] #dl-bad').count())) out.push('unreadable: can be dismissed');
          }
        }
        await ctx.close();
        errAll.push(...real(errors));
        return out;
      };
      const closing = [];
      for (const w of [1440, 360]) for (const x of await windows(w)) closing.push(w + ' ' + x);
      const HURT = [
        { name: 'two main actions', width: 1440, only: 'first run', spoil: () => { document.querySelector('#dlg .tr-win').insertAdjacentHTML('beforeend', '<button type="button" class="ol-btn-p">Also</button>'); } },
        { name: 'dead button', width: 1440, only: 'first run', spoil: () => { document.querySelectorAll('#dlg [data-close]').forEach((b) => b.removeAttribute('data-close')); } },
        { name: 'outside tap dead', width: 1440, only: 'first run', spoil: () => { window.addEventListener('click', (e) => { if (e.target.id === 'dlg') e.stopImmediatePropagation(); }, true); } },
        { name: 'Escape dead', width: 1440, only: 'first run', spoil: () => { window.addEventListener('keydown', (e) => { if (e.key === 'Escape') e.preventDefault(); }, true); } },
        { name: 'narrow phone action', width: 360, only: 'first run', spoil: () => { document.querySelector('#dlg .ol-btn-p').style.cssText = 'width:auto;min-height:36px;height:36px;justify-self:start'; } },
        { name: 'decoration read aloud', width: 1440, only: 'empty page', spoil: () => { document.querySelector('#page .tr-deco').removeAttribute('aria-hidden'); } },
        { name: 'rescue dismissed', width: 1440, only: 'unreadable', spoil: () => { document.querySelector('#dlg').showModal = () => {}; } }
      ];
      const hurt = [];
      for (const b of HURT) hurt.push({ name: b.name, count: (await windows(b.width, b.only, b.spoil)).length });

      record('C246', 'The Tracker in look B, rows (hosted page""")
s = once(s, """and only the ticked character moves; each rule is seen failing on a broken copy',""", """and only the ticked character moves; every window closes by button, outside tap and Escape except the one for unreadable data, with one main action (48 px and full width on a phone), and the page with no characters is the full empty state (E1); each rule is seen failing on a broken copy',""")
s = once(s, """&& spoilt.every((b) => b.count >= 1) && errAll.length === 0, { violations: bad.slice(0, 8), broken, apart: apart.slice(0, 8), spoilt, seen,""", """&& spoilt.every((b) => b.count >= 1) && closing.length === 0 && hurt.length === 7 && hurt.every((b) => b.count >= 1) && errAll.length === 0, { violations: bad.slice(0, 8), broken, apart: apart.slice(0, 8), spoilt, closing: closing.slice(0, 12), hurt, seen,""")
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance
1. `grep -c "const windows = async" tracker/command-center/check.js` -> `1`.
2. `git status --porcelain` -> the one line of step 6.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 printed `BASE_OK`; step 0c printed `BROWSER_OK`.
- [ ] Step 2 printed `PATCHED`; step 3 showed `1/1 passed`; step 4 showed the expected line.
- [ ] Only `check.js` is changed.
- [ ] No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
Wherever a command's output shows the full folder of the repository, write `<repository-root>` in its place (the repository is public).
`docs/tracker-move/vibe-jobs/B2-30-windows.result.md`, in this format:
```
# Result: B2-30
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
1. `git add tracker/command-center/check.js`
2. `git commit -m "B2-30: check C246, the windows" -m "Brief: docs/tracker-move/vibe-jobs/B2-30-windows.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-30-windows.result.md && git commit -m "B2-30: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.
