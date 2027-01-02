# B2-26: check C246, the figures agree (part 2b, plan job 25)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Check C246 also shows that the band's figure, the names strip and the column heads say the same, after a change of character and after a tick. Only the check changes: no app code. The app already agrees, so the new part is proved by four spoiled copies that it must catch.

## 2. Why
Job 25 of `docs/tracker-move/build-plan-2.md`.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-2b`. Base commit: `b280d316aff770b7822e13736b5504bb32f3179a`.
- Run: `git fetch origin claude/tracker-build-2b && git checkout claude/tracker-build-2b && git pull --ff-only && git merge-base --is-ancestor b280d316aff770b7822e13736b5504bb32f3179a HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK`. If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only `tracker/command-center/check.js`, and create `docs/tracker-move/vibe-jobs/B2-26-agree.result.md`.
- Everything else is forbidden.

## 6. Facts
- `CHECK_ONLY=C246` runs the one check. It takes a few minutes. It passes before and after the change.
- No built file changes: `npm run build` must exit 0 and change nothing.
- Run all commands from the repository root. Wait for each command; do not interrupt it.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci`. Expected: exit code 0. Then `npx playwright install chromium`. Expected: exit code 0. If `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, run `npx playwright install --with-deps chromium`, then the node command again. Anything else: ESCALATE.
1. Run `git status --porcelain`. Expected: no output.
2. Run the patch of section 9 exactly as written (the whole block from `python3 - <<'PYEOF'` to the line `PYEOF`). Expected output: `PATCHED`. Any error: ESCALATE.
3. Run `cd tracker && CHECK_ONLY=C246 PORT=18418 node command-center/check.js > c246.log 2>&1; echo "exit $?"; cd ..; tail -1 tracker/c246.log`. Expected `exit 0` and `1/1 passed; evidence/checks-only.json written`. Anything else: ESCALATE with `grep -A3 "^FAIL C246" tracker/c246.log | cut -c1-900 | head -30`.
4. Run `node -e "const d=require('./tracker/command-center/evidence/checks-only.json').results[0].detail; console.log(d.apart.length, d.spoilt.map(x=>x.name+':'+(x.count>0)).join(' '))"`. Expected exactly: `0 band:true strip:true column head:true other cell:true`.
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
s = once(s, """      record('C246', 'The Tracker in look B, rows (hosted page""", """      // agreement: the band's figure, the names strip and the column heads say the same, after a change of character and after a tick
      const figures = () => {
        const text = (sel) => [...document.querySelectorAll(sel)].map((e) => e.textContent.trim());
        const strip = text('#charbar .tr-who-pct'), on = [...document.querySelectorAll('#charbar button[data-solo]')].findIndex((b) => b.getAttribute('aria-pressed') === 'true');
        const heads = [...document.querySelectorAll('#page .lh')].map((h) => [...h.querySelectorAll('.c .pc')].map((e) => e.textContent.trim()));
        return { strip, on, huge: text('.tr-huge b')[0], heads };
      };
      const disagree = (f) => {
        const out = [];
        if (f.strip.length !== 2 || !(f.on >= 0)) out.push('no strip of two characters with one pressed');
        else if (f.huge !== f.strip[f.on]) out.push('band ' + f.huge + ' is not the pressed cell ' + f.strip[f.on]);
        if (!f.heads.length) out.push('no column head');
        for (const h of f.heads) if (h.join() !== f.strip.join()) out.push('column head ' + h.join(' ') + ' is not the strip ' + f.strip.join(' '));
        return out;
      };
      const agreement = async (w, spoil) => {
        const { ctx, errors } = await context({ serviceWorkers: 'block', viewport: { width: w, height: w > 700 ? 1000 : 800 } });
        const page = await ctx.newPage(), out = [];
        await page.goto(TR);
        await page.waitForSelector('#dlg[open]', { timeout: 30000 });
        await page.selectOption('#nchars', '2'); await page.click('#go'); await page.waitForSelector('.ov-table');
        const notice = page.locator('button:has-text("Got it")'); if (await notice.count()) await notice.first().click();
        const step = async (what) => {
          await page.waitForTimeout(700);
          if (spoil && spoil.at === what) await page.evaluate(spoil.dom);
          const f = await page.evaluate(figures);
          for (const x of disagree(f)) out.push(what + ': ' + x);
          return f;
        };
        await step('overview');
        await list(page, 'mounts');
        await page.locator('#ledger .gh .c0').nth(1).click();
        await step('list');
        await page.click('#charbar button[data-solo="c2"]');
        const before = await step('after the toggle');
        if (before.on !== 1) out.push('the toggle did not press the second character');
        await page.locator('#ledger .er:not(.x) .tk[data-c="c2"]').first().click();
        const after = await step('after a tick');
        if (after.strip[1] === before.strip[1]) out.push("the ticked character's cell did not move");
        if (after.strip[0] !== before.strip[0]) out.push("the other character's cell moved");
        await ctx.close();
        errAll.push(...real(errors));
        return out;
      };
      const apart = [];
      for (const w of [1440, 360]) for (const x of await agreement(w)) apart.push(w + ' ' + x);
      const SPOILT = [
        { name: 'band', at: 'after a tick', dom: () => { document.querySelector('.tr-huge b').textContent = '99%'; } },
        { name: 'strip', at: 'after the toggle', dom: () => { document.querySelector('#charbar .tr-who-pct').textContent = '99%'; } },
        { name: 'column head', at: 'list', dom: () => { const h = document.querySelectorAll('#page .lh'); h[h.length - 1].querySelector('.c .pc').textContent = '99%'; } },
        { name: 'other cell', at: 'after a tick', dom: () => { document.querySelector('#charbar .tr-who-pct').textContent = '98%'; document.querySelectorAll('#page .lh .c:first-of-type .pc').forEach((e) => { e.textContent = '98%'; }); } }
      ];
      const spoilt = [];
      for (const b of SPOILT) spoilt.push({ name: b.name, count: (await agreement(1440, b)).length });

      record('C246', 'The Tracker in look B, rows (hosted page""")
s = once(s, """figures only in the data face (T2); each rule is seen failing on a broken copy',""", """figures only in the data face (T2); the band figure, the names strip and the column heads agree after a change of character and after a tick, and only the ticked character moves; each rule is seen failing on a broken copy',""")
s = once(s, """&& broken.every((b) => b.count >= 1) && errAll.length === 0, { violations: bad.slice(0, 8), broken, seen,""", """&& broken.every((b) => b.count >= 1) && apart.length === 0 && spoilt.length === 4 && spoilt.every((b) => b.count >= 1) && errAll.length === 0, { violations: bad.slice(0, 8), broken, apart: apart.slice(0, 8), spoilt, seen,""")
wr(p, s)
print('PATCHED')
PYEOF
```

## 10. Acceptance
1. `grep -c "const agreement = async" tracker/command-center/check.js` -> `1`.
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
`docs/tracker-move/vibe-jobs/B2-26-agree.result.md`, in this format:
```
# Result: B2-26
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
2. `git commit -m "B2-26: check C246, the figures agree" -m "Brief: docs/tracker-move/vibe-jobs/B2-26-agree.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B2-26-agree.result.md && git commit -m "B2-26: record the result"`
5. `git push origin claude/tracker-build-2b`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-2b` and push again. Never push elsewhere; never force. Show the output of the push.
