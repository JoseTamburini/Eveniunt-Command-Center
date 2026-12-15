# Result: T1b2
Status: DONE
Head commit: 8552c39503057231f918e506fa5e095555529656
Files changed: docs/tracker-move/tools/parts.mjs
docs/tracker-move/mockups/parts.html
docs/tracker-move/vibe-jobs/T1b2-header-fix.result.md

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor a073d4f5f03ef96f357dfe9fbc9c9820d2b4dd37 HEAD && echo BASE_OK` ->
```
M	docs/tracker-move/tools/parts.mjs
Your branch is up to date with 'origin/claude/tracker-look-b'.
Already up to date.
BASE_OK
```
0b: ran `npm ci` ->
```
added 2 packages, and audited 3 packages in 1s

found 0 vulnerabilities
NPM_CI_EXIT=0
node_modules/playwright/package.json
```
0b: ran `npx playwright install chromium` ->
```
PW_EXIT=0
```
0c: ran `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"` ->
```
    '  - [pid=1927] finished temporary directories cleanup',
    '  - [pid=1927] <gracefully close end>'
  ]
}

Node.js v22.24.0
BROWSER_EXIT=1
```
0c: failed with `error while loading shared libraries: libglib-2.0.so.0`, so ran `npx playwright install-deps chromium` once (it did not say permission denied, so no `sudo` was needed) ->
```
Setting up xserver-common (2:21.1.16-1.3+deb13u4) ...
Setting up xvfb (2:21.1.16-1.3+deb13u4) ...
Processing triggers for man-db (2.13.1-1) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
DEPS_EXIT=0
```
0c: ran the node `BROWSER_OK` command again ->
```
BROWSER_OK
BROWSER_EXIT=0
```
1: re-run case, ran `grep -c 'class="ol-menu"' docs/tracker-move/tools/parts.mjs` and `grep -c 'aria-label="Command Center" hidden' docs/tracker-move/tools/parts.mjs` ->
```
ol-menu: 1
nav-hidden: 0
```
1 to 3: skipped, because step 1 printed `1` and `0` (the two edits were already in the working tree from an earlier run).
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
OK parts 1440
OK parts 1024
OK parts 720
OK parts 360
verify: 4 OK, 0 FAIL
VERIFY_EXIT=0
```

## Acceptance
1. `node docs/tracker-move/tools/make-mock.mjs` ->
```
wrote parts.html
make-mock: 1 pages
```
2. `sha1sum docs/tracker-move/mockups/* > /tmp/t1b2-a.txt && node docs/tracker-move/tools/make-mock.mjs >/dev/null && sha1sum docs/tracker-move/mockups/* | diff /tmp/t1b2-a.txt -` -> no output (the generator is deterministic)
3. The three `grep` commands of step 5 ->
```
1
1
0
```
4. `node docs/tracker-move/tools/verify.mjs parts --widths=1440,1024,720,360` ->
```
OK parts 1440
OK parts 1024
OK parts 720
OK parts 360
verify: 4 OK, 0 FAIL
ACC4_EXIT=0
```
5. `git diff --name-only` ->
```
docs/tracker-move/mockups/parts.html
docs/tracker-move/tools/parts.mjs
```

## Self-check
- [x] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [x] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [x] Step 0 printed `BASE_OK`.
- [x] Only the two edits of steps 2 and 3 were made in `parts.mjs`.
- [x] Acceptance 1 to 5 gave exactly the expected output.
- [x] No other file changed. No personal name, e-mail address, private path, key or token was written.

## Cannot meet
none

## Notes
Step 0c needed its one allowed attempt: the first browser launch died with `error while loading shared libraries: libglib-2.0.so.0: cannot open shared object file`, `npx playwright install-deps chromium` then completed with exit code 0 without asking for permission, and the second launch printed `BROWSER_OK`. Because the browser starts, no step of this job is NOT RUN and the status is DONE: step 6 and acceptance 4 both ran here and gave four `OK` lines and `verify: 4 OK, 0 FAIL`.
The re-run case applied, so the two header edits were not touched again this time: the working tree carried them from the earlier run, with `class="ol-menu"` present once in `parts.mjs` and no ` hidden` on the navigation tag. The regenerated page shows one `class="ol-menu"`, one `<span>Main menu</span>` and no hidden navigation, and regenerating twice produced byte-identical mock-ups.
The dependency work touched no tracked file: `git status --porcelain` lists only the two allowed files, so no `package-lock.json` restore was needed and `node_modules` stayed out of the commit. The commit holds two lines changed in `docs/tracker-move/tools/parts.mjs` and the matching two replacements in `docs/tracker-move/mockups/parts.html`, nothing else.
