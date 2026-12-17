# B1a: the facts file for the Tracker build, part 1

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Create `docs/tracker-move/build-1-facts.md` holding the output of the commands of steps 2 to 15, copied exactly, and change no other file.

## 2. Why
The Tracker's move into look B needs facts about the code today before anything is built. You only run commands and copy their output. The orchestrator reads the file and decides what the facts mean. Do not interpret, do not decide, do not fix anything.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-1`. Base commit: `a78937f1ee2c686c704f77774afee4d822b2d429`.
- Run: `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor a78937f1ee2c686c704f77774afee4d822b2d429 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may create only: `docs/tracker-move/build-1-facts.md` and `docs/tracker-move/vibe-jobs/B1a-facts.result.md`.
- Everything else is forbidden. In particular do not change `tracker/`, `crafting/`, any `dist/` or `site/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package.json`, `package-lock.json`. `npm run build` may rewrite built files: if `git status --porcelain` shows any file changed by it, do NOT commit it; run `git checkout -- .` after copying the names, and report them (that is a finding).

## 6. Facts
- Build command: `npm run build` (from the repository root). Unit tests: `npm run test:unit`. Browser tests: `npm run test:browser`. They need the browser of step 0c.
- The Tracker source is `tracker/src/app/ui.js`, its core is `tracker/src/core/*.js`, the checks are `tracker/command-center/check.js` with evidence in `tracker/command-center/evidence/checks.json`.
- The data file is `tracker/data/tracker-data.json`: an object with `meta` and `sections`; each section has `id`, `t`, `area`, `g` (groups); each group has `t` and `e` (entries).

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output.
2. Run `npm run build`, then `git status --porcelain`. Expected: the build ends without an error and `git status --porcelain` prints nothing. If it prints file names, copy them into the facts file under the heading "Build changed files", run `git checkout -- .`, and go on. If the facts file does not exist yet, create it now with the first heading "Base" (step 15's content is filled at the end).
3. Run `npm run test:unit 2>&1 | tail -n 15`. Copy the output under the heading "Unit tests". Expected: no line starting `not ok` or `fail`; if there is one, copy it and still go on.
4. Run `npm run test:browser 2>&1 | tail -n 30`. Copy the output under "Browser tests". It takes several minutes. Same rule as step 3.
5. Run `node -e "const m=require('./tracker/command-center/evidence/checks.json');const ids=m.results.map(c=>c.id);console.log(['C196','C197','C198','C199','C200','C201','C202','C240','C245','C246','C247','C248'].map(i=>i+':'+ids.includes(i)).join(' '))"`. Copy the output under "Check ids". Expected: one line with twelve items; the orchestrator expects `C196` to `C202` and `C240` true and `C245` to `C248` false, but you only copy what is printed. If it throws, copy the error and go on.
6. Run `node -e "const d=require('./tracker/data/tracker-data.json');let e=0;const big=[];for(const s of d.sections){const en=s.g.reduce((a,x)=>a+x.e.length,0);e+=en;big.push([s.id,s.g.length,en])};big.sort((a,b)=>b[1]-a[1]);console.log('sections',d.sections.length,'entries',e);console.log('most groups',JSON.stringify(big.slice(0,5)));const m=d.sections.find(s=>s.id==='mounts');console.log('mounts groups',m.g.length,'has xp',JSON.stringify(m).includes('\"xp\"'))"`. Copy the output under "Data counts". Expected: three lines starting `sections`, `most groups`, `mounts groups`.
7. Run `grep -n "migrateAliases" tracker/src/app/ui.js | cut -c1-200`. Copy under "migrateAliases". Then run `sed -n '1,40p' tracker/src/app/ui.js | cut -c1-200` and copy under "ui.js top". Then run `grep -n "function boot\|boot(\|DOMContentLoaded\|loadState" tracker/src/app/ui.js | cut -c1-200` and copy under "boot lines".
8. Run `grep -n "HOSTED\|IN_CC" tracker/src/app/ui.js | cut -c1-200`. Copy under "HOSTED lines". Then run `grep -n "dist\|single\|HOSTED\|file:" tracker/command-center/build.js | cut -c1-200 | head -40`. Copy under "build.js lines".
9. Run `grep -rl "countGone" tracker crafting --include=*.html --include=*.js --exclude-dir=node_modules --exclude-dir=data`. Copy under "Files that embed model.js". Then run `grep -rl "countLimited" tracker crafting --include=*.html --include=*.js --exclude-dir=node_modules --exclude-dir=data`. Copy under "Files with the settings list".
10. Run `grep -n "validateState\|threeWay\|applyMerge\|SETTINGS" tracker/tests/core.test.js | cut -c1-200 | head -40`. Copy under "core.test.js lines".
11. Run `grep -n "settings\|Settings\|Appearance\|transfer code\|load-backup" tracker/tests/ui.test.js | cut -c1-200 | head -60`. Copy under "ui.test.js settings lines".
12. Run `grep -n "Settings\|#settings\|openSettings\|data-tab" tracker/command-center/check.js | cut -c1-200 | head -60`. Copy under "check.js settings lines".
13. Run `grep -rn "#settings" tracker/src tracker/command-center/src tracker/tests tracker/command-center/check.js | cut -c1-200`. Copy under "Links to #settings".
14. Run `grep -n "redirect\|origin\|file:\|protocol\|HOSTED\|location" tracker/src/core/cloud.js | cut -c1-200 | head -40`. Copy under "cloud.js return address". Then run `grep -n "HOSTED\|file:" tracker/src/app/ui.js | grep -i "cloud\|sign\|sync" | cut -c1-200`. Copy under "ui.js cloud and HOSTED".
15. Run `git rev-parse HEAD` and write its output under "Base".

## 8. Do not
- Do not interpret, summarise or decide: copy output only. Do not edit any source, test or check. Do not commit built files.
- No personal names, e-mail addresses, private paths, keys or tokens in the file. If the output of a command contains a path starting with `/home/` or `/workspace/`, replace the directory part with `<repo>`.
- Never merge, never push to `main`, never force-push. Never edit a test or check to make it pass; never report a step you did not run.

## 9. Worked example (the shape of the facts file)
```
# Facts for build part 1
## Base
<hash>
## Build changed files
none
## Unit tests
<last 15 lines>
```
...and so on, one heading per step, in the order of steps 2 to 15. Each heading is followed by a fenced block holding the output exactly as printed, or the word `none` when the output is empty. The file holds exactly these 19 headings: Base, Build changed files, Unit tests, Browser tests, Check ids, Data counts, migrateAliases, ui.js top, boot lines, HOSTED lines, build.js lines, Files that embed model.js, Files with the settings list, core.test.js lines, ui.test.js settings lines, check.js settings lines, Links to #settings, cloud.js return address, ui.js cloud and HOSTED.

## 10. Acceptance (run in this order)
1. `grep -c '^## ' docs/tracker-move/build-1-facts.md` -> `19`.
2. `git status --porcelain` -> only `?? docs/tracker-move/build-1-facts.md` (and the result file after it is written).
3. `grep -c '/home/\|/workspace/' docs/tracker-move/build-1-facts.md` -> `0`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, steps 3 and 4 are written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 printed `BASE_OK`.
- [ ] Every step 2 to 15 has its heading and its output in the facts file (19 headings).
- [ ] Only `docs/tracker-move/build-1-facts.md` and the result file were created; no built file is committed.
- [ ] No personal data, key or token, no private path.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix. A failing test in step 3 or 4 is NOT a reason to stop: copy it and go on (it is a finding).

## 13. Result file
`docs/tracker-move/vibe-jobs/B1a-facts.result.md`, in this format:
```
# Result: B1a
Status: DONE | DONE-NOT-RUN | ESCALATE
Head commit: <full hash of the work commit>
Files changed: docs/tracker-move/build-1-facts.md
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
1. `git add docs/tracker-move/build-1-facts.md`
2. `git commit -m "B1a: record the facts for the Tracker build" -m "Brief: docs/tracker-move/vibe-jobs/B1a-facts.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B1a-facts.result.md && git commit -m "B1a: record the result"`
5. `git push origin claude/tracker-build-1`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-1` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B1a: record the result`; only the facts file and the result file changed; it re-runs `npm run build` and sees no file change; it reads each heading's output against the command and decides what the facts mean (migrateAliases on load, the single-file flag, the files that embed the core, cloud sign-in from the single file).
