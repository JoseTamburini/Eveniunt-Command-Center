# Result: T1b2
Status: ESCALATE
Head commit: none (escalate path: no work commit; only this result file is committed)
Files changed: docs/tracker-move/tools/parts.mjs
docs/tracker-move/mockups/parts.html
docs/tracker-move/vibe-jobs/T1b2-header-fix.result.md

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor a073d4f5f03ef96f357dfe9fbc9c9820d2b4dd37 HEAD && echo BASE_OK` ->
```
M	docs/tracker-move/tools/parts.mjs
Your branch is up to date with 'origin/claude/tracker-look-b'.
   4ab04e6..982cc56  cosmic-companion-dev -> origin/cosmic-companion-dev
Already up to date.
BASE_OK
```
0b: ran `npm ci` ->
```
found 0 vulnerabilities
npm notice
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
NPM_CI_EXIT=0
node_modules/playwright/package.json
```
0b: ran `npx playwright install chromium` ->
```
|■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■| 100% of 114.3 MiB
Chrome Headless Shell 153.0.8010.12 (playwright chromium-headless-shell v1243) downloaded to /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243
PW_INSTALL_EXIT=0
=== porcelain ===
 M docs/tracker-move/mockups/parts.html
 M docs/tracker-move/tools/parts.mjs
```
1: re-run case, ran `grep -c 'class="ol-menu"' docs/tracker-move/tools/parts.mjs` and `grep -c 'aria-label="Command Center" hidden' docs/tracker-move/tools/parts.mjs` ->
```
ol-menu: 1
nav-hidden: 0
```
1 to 3: skipped, because step 1 printed `1` and `0` (the two edits are already in the working tree from the earlier run).
4: ran `node docs/tracker-move/tools/make-mock.mjs` ->
```
wrote parts.html
make-mock: 1 pages
```
5: ran the three `grep -c` commands on `docs/tracker-move/mockups/parts.html` ->
```
1
1
0
```
6: ran `node docs/tracker-move/tools/verify.mjs parts --widths=1440,1024,720,360` ->
```
  - [pid=1451] exception while trying to kill process: Error: kill ESRCH
[pid=1451] <process did exit: exitCode=127, signal=null>
  - <will force kill>
  - [pid=1451] starting temporary directories cleanup
  - [pid=1451] finished temporary directories cleanup
Node.js v22.24.0
VERIFY_EXIT=1
```
The first lines of that same output were:
```
browserType.launch: Target page, context or browser has been closed
Browser logs:
<launched> pid=1451
[pid=1451][err] /home/appuser/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell: error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file: No such file or directory
```

## Acceptance
`node docs/tracker-move/tools/make-mock.mjs` ->
```
wrote parts.html
make-mock: 1 pages
```
`sha1sum docs/tracker-move/mockups/* > /tmp/t1b2-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1b2-a.txt -` -> no output (the generator is deterministic)
The three `grep` commands of step 5 ->
```
1
1
0
```
`node docs/tracker-move/tools/verify.mjs parts --widths=1440,1024,720,360` -> FAIL, no `OK` lines and no `verify: 4 OK, 0 FAIL`; the browser cannot start: `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file`, launch exit code 127.
`git diff --name-only` ->
```
docs/tracker-move/mockups/parts.html
docs/tracker-move/tools/parts.mjs
```

## Self-check
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] Only the two edits of steps 2 and 3 were made in `parts.mjs`.
- [ ] Acceptance 1 to 5 gave exactly the expected output.
- [x] No other file changed. No personal name, e-mail address, private path, key or token was written.

## Cannot meet
Acceptance 4 and step 6: `verify.mjs parts --widths=1440,1024,720,360` cannot produce its four `OK` lines because the Playwright Chromium binary will not start in this container. `npm ci` and `npx playwright install chromium` both succeeded, so the module and the browser are present; what is missing is a system library, `libglib-2.0.so.0`, which is not installed in the image. The job's header change is in place and every check that does not need a browser passes.

## Notes
The re-run case applied: the working tree kept the two header edits from the earlier run (`ol-menu` present, ` hidden` gone), so steps 1 to 3 were skipped and no new edit was made this time. Step 0b behaved as described, installed the Playwright module and the headless Chromium build, and touched no tracked file: `git status --porcelain` lists only the two allowed files, with no `package-lock.json` change, so the `git checkout package-lock.json` fallback was not needed.
The generator is deterministic and the regenerated page carries one `class="ol-menu"`, one `<span>Main menu</span>` and no hidden navigation tag, so the delivered HTML is correct as far as grep can tell.
The blocker is the container image, not the change: the bundled `chrome-headless-shell` needs `libglib-2.0.so.0` and the other libraries Playwright expects from the host, and the image does not provide them. I did not install system packages, because that is a host-level change outside this brief and no fix was to be guessed. Following section 12, this escalation commit contains only this result file; the two allowed-file edits are still in the working tree, uncommitted and not discarded, ready to be committed together with a passing verify run once the browser can start.
