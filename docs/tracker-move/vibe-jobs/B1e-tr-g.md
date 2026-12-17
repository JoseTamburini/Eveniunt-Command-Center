# B1e: unit tests TR-G1, TR-G2, TR-G4 for "Keep the game's order" (seen failing on today's code)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Add one new unit test file for the saved setting `gameOrder` ("Keep the game's order"). Run it on today's code and show that it FAILS there (5 of 6 tests), then show that it PASSES (6 of 6) on a scratch copy of the code with a two-line fix applied. The repository's real code is not changed, and the new file is NOT added to `package.json` yet (it would fail `npm run test:unit` until the fix lands in the next job).

## 2. Why
Today the Tracker throws away the setting "Keep the game's order" whenever a save is checked, and the cross-device merge does not know it. That is the fault the first pull request fixes. A test must fail first on today's code, so we know it really detects the fault, and pass on the fixed code. Test 6 (TR-G4) shows what an older Tracker tab does with a newer save: it loses only that one switch and nothing else.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-1`. Base commit: `3051481d5620f472b5b04e747d4c7a1d6fbae7e3`.
- Run: `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor 3051481d5620f472b5b04e747d4c7a1d6fbae7e3 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may create only: `tracker/tests/tracker-gameorder.test.js`, `docs/tracker-move/vibe-jobs/B1e-tr-g.result.md`. The scratch folder `/tmp/g1` (outside the repository) is yours to create and delete.
- You may change nothing else. In particular NOT `package.json`, NOT `tracker/src/`, NOT any built copy, NOT `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`.

## 6. Facts
- Today `tracker/src/core/model.js` line 101 builds the settings of a checked state from five names only: `countLimited`, `countGone`, `countUnknown`, `links`, `gold`. `tracker/src/core/merge.js` has a list `SETTINGS` of the same five names (near line 10). A sixth name, `gameOrder`, is in neither, so it is dropped on every check and ignored by every merge.
- The fix (done in a later job, NOT here) adds `gameOrder: s.gameOrder === true` to line 101 and `'gameOrder'` to `SETTINGS`. In this job the fix is applied only to a scratch copy in step 5.
- The test file loads the core code by `require` of `tracker/src/core/*.js` relative to its own folder, and reads `tracker/data/tracker-data.json`. So a scratch tree with the same shape (`/tmp/g1/src/core`, `/tmp/g1/data`, `/tmp/g1/tests`) can run the same file against changed code.
- Run all commands from the repository root unless a step says otherwise.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output.
2. Create the file `tracker/tests/tracker-gameorder.test.js` with exactly the code of section 9A.
3. Run `cd tracker && node tests/tracker-gameorder.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-90; cd ..`. Expected exactly: `not ok 1`, `not ok 2`, `not ok 3`, `not ok 4`, `not ok 5`, `ok 6`, `# pass 1`, `# fail 5` (each line ends with the test name; copy all eight lines into the result file). If the result differs, stop and ESCALATE: do not edit the test to match.
4. Make the scratch tree: `rm -rf /tmp/g1 && mkdir -p /tmp/g1/tests /tmp/g1/data /tmp/g1/src && cp -r tracker/src/core /tmp/g1/src/core && cp tracker/data/tracker-data.json /tmp/g1/data/ && cp tracker/tests/tracker-gameorder.test.js /tmp/g1/tests/`. Expected: no output.
5. Apply the two-line fix to the scratch copy only: run `sed -i "s/gold: s.gold !== false };/gold: s.gold !== false, gameOrder: s.gameOrder === true };/" /tmp/g1/src/core/model.js` and `sed -i "s/const SETTINGS = \['countLimited', 'countGone', 'countUnknown', 'links', 'gold'\];/const SETTINGS = ['countLimited', 'countGone', 'countUnknown', 'links', 'gold', 'gameOrder'];/" /tmp/g1/src/core/merge.js`. Then run `grep -c "gameOrder: s.gameOrder === true" /tmp/g1/src/core/model.js` and `grep -c "'gold', 'gameOrder'" /tmp/g1/src/core/merge.js`. Expected: `1` and `1`.
6. Run `cd /tmp/g1 && node tests/tracker-gameorder.test.js 2>&1 | grep -E "^(not )?ok|^# (pass|fail)" | cut -c1-90; cd -`. Expected exactly: `ok 1` to `ok 6`, `# pass 6`, `# fail 0` (copy all into the result file). If it differs, stop and ESCALATE with the exact output.
7. Run `git status --porcelain`. Expected exactly one line: `?? tracker/tests/tracker-gameorder.test.js`. Run `git diff --stat -- tracker/src package.json | wc -l`. Expected: `0`.
8. Run `rm -rf /tmp/g1`.

## 8. Do not
- Do not change `tracker/src/`, `package.json`, or any built file. The fix is applied to the scratch copy only.
- Do not weaken a test or edit it to make step 3 or 6 match; the numbers there are the proof.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/tracker-gameorder.test.js`
```js
'use strict';
// "Keep the game's order" (TR-G1, TR-G2, TR-G4) at the level of the saved data. Run: cd tracker && node tests/tracker-gameorder.test.js
// Before the fix, TR-G1 and TR-G2 fail (the setting is thrown away when a save is checked and is not merged);
// TR-G4 passes before and after. The page itself is tested by TR-G3 in the browser test of this build.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const CORE = path.join(__dirname, '..', 'src', 'core');
for (const f of ['save', 'model', 'codec', 'merge', 'ffxivcollect', 'cloud', 'links', 'storage']) require(path.join(CORE, f + '.js'));
const ET = globalThis.ET;

const copy = (x) => JSON.parse(JSON.stringify(x));
// a checked state with the switch set to `value` (undefined: no gameOrder key at all, as an older build writes it)
function stateWith(value) {
  const st = ET.newState(['Tamsin Reed', 'Joss Marlowe']);
  if (value === undefined) delete st.settings.gameOrder; else st.settings.gameOrder = value;
  return st;
}

test('TR-G1 a save with gameOrder true keeps it when checked; a missing one reads as false', () => {
  const on = ET.validateState(copy(stateWith(true)));
  assert.strictEqual(on.settings.gameOrder, true);
  const missing = ET.validateState(copy(stateWith(undefined)));
  assert.strictEqual(missing.settings.gameOrder, false);
  const junk = ET.validateState(Object.assign(copy(stateWith(true)), { settings: { gameOrder: 'yes' } }));
  assert.strictEqual(junk.settings.gameOrder, false, 'only the value true counts');
  // the five settings that were there before are untouched by the new one
  assert.deepEqual(Object.assign({}, on.settings, { gameOrder: undefined }), { countLimited: false, countGone: false, countUnknown: false, links: true, gold: true, gameOrder: undefined });
});

test('TR-G1 the switch survives a backup file written and read back', () => {
  const st = stateWith(true);
  const back = ET.importFile(ET.exportFile(st));
  assert.strictEqual(back.settings.gameOrder, true);
});

const merge = (base, local, remote, choices) => {
  const res = ET.threeWay(ET.portable(base), ET.portable(local), ET.portable(remote));
  const st = ET.applyMerge(copy(local), res, choices || {});
  return { res, st };
};

test('TR-G2 a change made on one side only is taken, in either direction', () => {
  const off = stateWith(false), on = stateWith(true);
  let r = merge(off, on, off);
  assert.deepEqual(r.res.conflicts, []);
  assert.strictEqual(r.st.settings.gameOrder, true, 'turned on here only');
  r = merge(off, off, on);
  assert.deepEqual(r.res.conflicts, []);
  assert.strictEqual(r.st.settings.gameOrder, true, 'turned on there only');
  r = merge(on, off, on);
  assert.deepEqual(r.res.conflicts, []);
  assert.strictEqual(r.st.settings.gameOrder, false, 'turned off here only');
});

test('TR-G2 both sides turning it on is no conflict', () => {
  const off = stateWith(false), on = stateWith(true);
  const r = merge(off, on, on);
  assert.deepEqual(r.res.conflicts, []);
  assert.strictEqual(r.st.settings.gameOrder, true);
});

test('TR-G2 a copy from an older build (no gameOrder key) against a new change: asked, and either choice is kept', () => {
  const off = stateWith(false), on = stateWith(true), older = stateWith(undefined);
  const res = ET.threeWay(ET.portable(off), ET.portable(on), ET.portable(older));
  assert.deepEqual(res.conflicts.map((c) => [c.id, c.local, c.remote]), [['s|gameOrder', 'true', null]]);
  assert.strictEqual(ET.applyMerge(copy(on), res, { 's|gameOrder': 'local' }).settings.gameOrder, true, 'keeping this device keeps the switch');
  assert.strictEqual(ET.applyMerge(copy(on), res, {}).settings.gameOrder, true, 'with no answer nothing is dropped');
});

// today's line 101 of src/core/model.js, kept here as it is, so the test still shows what an older tab does after the fix
const oldSettings = (s) => ({ countLimited: s.countLimited === true, countGone: s.countGone === true, countUnknown: s.countUnknown === true, links: s.links !== false, gold: s.gold !== false });

test('TR-G4 an older build checking a save with gameOrder true loses only that switch', () => {
  const st = stateWith(true);
  const idx = ET.indexData(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'tracker-data.json'), 'utf8')));
  const k = ET.sectionKeys(idx.sections.find((s) => s.id === 'mounts'))[0];
  ET.setTick(st, 'c1', k, true);
  st.settings.countGone = true; st.settings.links = false;
  const older = copy(st);
  older.settings = oldSettings(older.settings);
  assert.strictEqual(older.settings.gameOrder, undefined, 'the older build drops the new switch');
  assert.deepEqual(older.ticks, st.ticks);
  assert.deepEqual(older.excl, st.excl);
  assert.deepEqual(older.vals, st.vals);
  assert.deepEqual(older.avail, st.avail);
  assert.deepEqual(older.chars, st.chars);
  const kept = Object.assign({}, st.settings); delete kept.gameOrder;
  assert.deepEqual(older.settings, kept, 'every other setting is equal');
});
```

## 10. Acceptance (run in this order)
1. `cd tracker && node tests/tracker-gameorder.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; cd ..` -> `# tests 6`, `# pass 1`, `# fail 5` (the repository code is unfixed, so the failures are the point).
2. `git diff --name-only` -> no output (before the result file is created).
3. `git status --porcelain | grep -c '??'` -> `1`.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0 printed `BASE_OK`. Steps 0b and 0c ran (this job needs no browser; say so if 0c failed).
- [ ] The test file is the code of section 9A, byte for byte.
- [ ] Step 3 printed 5 `not ok` and 1 `ok` (on today's code).
- [ ] Step 6 printed 6 `ok` (on the scratch copy with the fix).
- [ ] `tracker/src/` and `package.json` are unchanged. No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B1e-tr-g.result.md`, in this format:
```
# Result: B1e
Status: DONE | DONE-NOT-RUN | ESCALATE
Head commit: <full hash of the work commit>
Files changed: <one per line>
## Steps
<n>: ran `<command>` -> <last 8 lines of output, verbatim>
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
1. `git add tracker/tests/tracker-gameorder.test.js`
2. `git commit -m "B1e: add game-order tests TR-G1, TR-G2, TR-G4 (failing on today's code)" -m "Brief: docs/tracker-move/vibe-jobs/B1e-tr-g.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B1e-tr-g.result.md && git commit -m "B1e: record the result"`
5. `git push origin claude/tracker-build-1`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-1` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again (acceptance 3 and 4 then print nothing and `0`, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B1e: record the result`; only the test file and the result file were added; the test file is byte-identical to section 9A; 5 fail and 1 passes on today's code; 6 pass with the two-line fix on a scratch copy; `tracker/src/` and `package.json` are untouched.
