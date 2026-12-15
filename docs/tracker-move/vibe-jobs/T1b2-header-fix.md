# T1b2: the header shows the Main menu button and the app navigation

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
The header in `docs/tracker-move/tools/parts.mjs` gets the "Main menu" button before the wordmark and its navigation shown, so every mock-up page has the house header.

## 2. Why
House rule M1: one header on every page with a "Main menu" button (icon and word), the wordmark, the page's tools and, from 701 px, the app's pages with the current one underlined. In the real Tracker a script adds the button and unhides the navigation; the static mock-up pages run no such script, so today they show neither. This is a fault in the job text, not in your earlier work.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `a073d4f5f03ef96f357dfe9fbc9c9820d2b4dd37`.
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor a073d4f5f03ef96f357dfe9fbc9c9820d2b4dd37 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK`. If you see anything else, or if the text `a073d4f5f03ef96f357dfe9fbc9c9820d2b4dd37` is still in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing else. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may change only: `docs/tracker-move/tools/parts.mjs`, and regenerate (by running the generator) `docs/tracker-move/mockups/parts.html`.
- You may create only: `docs/tracker-move/vibe-jobs/T1b2-header-fix.result.md`.
- Everything else is forbidden, in particular `tracker/`, `crafting/`, every `dist/` and `site/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `docs/tracker-move-spec.md`, `docs/tracker-move/mockups/tracker-mock.css`.

## 6. Facts
- The header text lives in `docs/tracker-move/tools/parts.mjs` in a constant `HEADER` (a JavaScript template string between backticks, starting with `<header class="ol-hdr" data-ol-hdr><div class="ol-hdr-in"><a class="ol-mark" href="#/" data-act="home"`).
- The Main menu button markup, copied exactly from the Atelier's approved mock-up, is this single line (no line breaks):
  `<a class="ol-menu" href="#"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 3 12l6 6"/><rect x="12" y="5" width="4" height="4"/><rect x="17" y="5" width="4" height="4"/><rect x="12" y="11" width="4" height="4"/><rect x="17" y="11" width="4" height="4"/></svg><span>Main menu</span></a>`
- The navigation element in `HEADER` is `<nav class="ol-nav switcher" aria-label="Command Center" hidden>`. The word ` hidden` at the end of that tag makes it invisible.
- The shared style sheet `tracker/command-center/site/one-look.css` already styles `.ol-menu` and `.ol-nav`; you do not write any CSS.

## 7. Steps
0. Run the base check of section 3. Expected: `BASE_OK`.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. **Re-run case.** If `grep -c 'class="ol-menu"' docs/tracker-move/tools/parts.mjs` prints `1` and `grep -c 'aria-label="Command Center" hidden' docs/tracker-move/tools/parts.mjs` prints `0`, the two edits of steps 2 and 3 are already in your working tree from an earlier run of this job: skip steps 1 to 3 and go to step 4. Otherwise continue with the next line.
1b. Open `docs/tracker-move/tools/parts.mjs`. Find the exact text `<div class="ol-hdr-in"><a class="ol-mark"` (it occurs once, inside `HEADER`). Expected: exactly one match (check with `grep -c 'ol-hdr-in"><a class="ol-mark"' docs/tracker-move/tools/parts.mjs`, which prints `1`).
2. Replace that text by `<div class="ol-hdr-in">` + the Main menu line of section 6 + `<a class="ol-mark"`. That is: insert the Main menu line between `<div class="ol-hdr-in">` and `<a class="ol-mark"`. Change nothing else on that line.
3. Find the exact text `aria-label="Command Center" hidden>` (once). Replace it with `aria-label="Command Center">` (delete the word ` hidden` and the space before it). Expected: `grep -c 'aria-label="Command Center" hidden' docs/tracker-move/tools/parts.mjs` prints `0`.
4. Run `node docs/tracker-move/tools/make-mock.mjs`. Expected: two lines, `wrote parts.html` and `make-mock: 1 pages`.
5. Run `grep -c 'class="ol-menu"' docs/tracker-move/mockups/parts.html`. Expected: `1`. Run `grep -c '<span>Main menu</span>' docs/tracker-move/mockups/parts.html`. Expected: `1`. Run `grep -c 'class="ol-nav switcher" aria-label="Command Center" hidden' docs/tracker-move/mockups/parts.html`. Expected: `0`.
6. Run `node docs/tracker-move/tools/verify.mjs parts --widths=1440,1024,720,360`. Expected: four `OK` lines and `verify: 4 OK, 0 FAIL`.

## 8. Do not
- Do not change any other part, any class name, any other file, or the style sheet.
- Do not add a script to the page. Do not retype the Main menu line: copy it from section 6.
- Do not weaken `verify.mjs` or skip a failing check.

## 9. Skeleton
Not needed: the whole change is the two edits of steps 2 and 3. After step 2 the start of `HEADER` reads: `<header class="ol-hdr" data-ol-hdr><div class="ol-hdr-in"><a class="ol-menu" href="#">…Main menu</span></a><a class="ol-mark" href="#/" data-act="home" …`.

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/make-mock.mjs` -> `wrote parts.html` and `make-mock: 1 pages`.
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1b2-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1b2-a.txt -` -> no output (the generator is deterministic).
3. The three `grep` commands of step 5 -> `1`, `1`, `0`.
4. `node docs/tracker-move/tools/verify.mjs parts --widths=1440,1024,720,360` -> four `OK` lines, then `verify: 4 OK, 0 FAIL`.
5. `git diff --name-only` before committing -> exactly `docs/tracker-move/mockups/parts.html` and `docs/tracker-move/tools/parts.mjs`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 printed `BASE_OK`.
- [ ] Only the two edits of steps 2 and 3 were made in `parts.mjs`.
- [ ] Acceptance 1 to 5 gave exactly the expected output.
- [ ] No other file changed. No personal name, e-mail address, private path, key or token was written.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/T1b2-header-fix.result.md`, in this format:
```
# Result: T1b2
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
1. `git add docs/tracker-move/tools/parts.mjs docs/tracker-move/mockups/parts.html`
2. `git commit -m "T1b2: show the Main menu button and the app navigation in the header" -m "Brief: docs/tracker-move/vibe-jobs/T1b2-header-fix.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1b2-header-fix.result.md && git commit -m "T1b2: record the result"`
5. `git push origin claude/tracker-look-b`. Expected: the push succeeds. Never push elsewhere; never force.

## 15. Verification by the orchestrator
Claude checks: the branch head's subject is `T1b2: record the result`; the commit named in "Head commit" exists and its parent is the base or a later commit on the branch; `git diff --name-only <base>..HEAD` lists only the two allowed files and the result file; it re-runs acceptance 3 and 4 itself, and looks at screenshots of `parts.html` at 1440 and 360 px to see the Main menu button and, at 1440 px, the navigation.
