# B1b: safety test TR-D1 (a save written by today's build loads equal)

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
Add three new files and one line in `package.json` so that a fixture save written by today's code is loaded again and every field is compared, and one tick is shown to round-trip.

## 2. Why
The Tracker is about to be restyled. These tests prove that the player's saved data (ticks, "does not apply" marks, level values, availability choices and the five settings) loads exactly as before, so later changes cannot silently lose data. The test only reads and compares; it changes no source.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-build-1`. Base commit: `2c0ad838ef4ad6544a00a561265d5bbfa22aaf3b`.
- Run: `git fetch origin claude/tracker-build-1 && git checkout claude/tracker-build-1 && git pull --ff-only && git merge-base --is-ancestor 2c0ad838ef4ad6544a00a561265d5bbfa22aaf3b HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the branch head may be later than the base). If the clone is shallow and the command fails, run `git fetch --unshallow --no-tags origin` once and run it again. Anything else, or no 40-character hash in the command above: ESCALATE (step 0). Do not continue.

## 4. Read first
Nothing. Every fact you need is below.

## 5. Allowed and forbidden paths
- You may create only: `tracker/tests/fixtures/make-tr-d1.js`, `tracker/tests/fixtures/tr-d1-backup.json`, `tracker/tests/tracker-safety.test.js`, `docs/tracker-move/vibe-jobs/B1b-tr-d1.result.md`.
- You may change only: `package.json` (one line, step 6).
- Everything else is forbidden, in particular `tracker/src/`, `tracker/command-center/`, `tracker/data/`, every `dist/` and `site/`, `crafting/`, `.claude/`, `.github/`, `CLAUDE.md`, `docs/STATE.md`, `package-lock.json`.

## 6. Facts
- The core code is loaded into a global `ET` by requiring the files of `tracker/src/core/`. `ET.exportFile(state)` makes the text of a backup file, `ET.importFile(text)` reads it back into a checked state.
- A backup file holds `save.modules.tracker` with `ticks`, `excl`, `vals`, `avail` and `settings`, and `save.chars`.
- The five settings the Tracker keeps today are `countLimited`, `countGone`, `countUnknown`, `links`, `gold`. Their defaults are false, false, false, true, true. The fixture sets each away from its default.
- Run all commands from the repository root. Unit tests are run by `npm run test:unit` from the root; that script `cd`s into `tracker/` and runs the test files there.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Run `git status --porcelain`. Expected: no output.
2. Create the file `tracker/tests/fixtures/make-tr-d1.js` with exactly the code of section 9A.
3. Run `node tracker/tests/fixtures/make-tr-d1.js`. Expected: the single line `wrote tr-d1-backup.json`. Then run `wc -c tracker/tests/fixtures/tr-d1-backup.json`. Expected: a number between 400 and 900. Then run `grep -c '"links":false' tracker/tests/fixtures/tr-d1-backup.json`. Expected: `1`.
4. Create the file `tracker/tests/tracker-safety.test.js` with exactly the code of section 9B.
5. Run `node tracker/tests/tracker-safety.test.js 2>&1 | grep -E "^# (tests|pass|fail)"`. Expected: `# tests 3`, `# pass 3`, `# fail 0`.
6. In `package.json` replace the exact text `node tests/one-look.test.js && cd ../crafting` by `node tests/one-look.test.js && node tests/tracker-safety.test.js && cd ../crafting`. Expected: `grep -c "tracker-safety.test.js" package.json` prints `1`. Change nothing else in the file.
7. Prove the test can fail. Run `cp tracker/tests/fixtures/tr-d1-backup.json /tmp/tr-d1-backup.keep && sed -i 's/"links":false/"links":true/' tracker/tests/fixtures/tr-d1-backup.json && node tracker/tests/tracker-safety.test.js 2>&1 | grep -E "^# (pass|fail)"; cp /tmp/tr-d1-backup.keep tracker/tests/fixtures/tr-d1-backup.json`. Expected: `# fail` followed by a number of at least 1 (copy both lines into the result file), and the fixture is restored. Then run `grep -c '"links":false' tracker/tests/fixtures/tr-d1-backup.json`. Expected: `1`.
8. Run `npm run test:unit > /tmp/unit.log 2>&1; echo "exit $?"; grep -c "TR-D1" /tmp/unit.log`. Expected: `exit 0`, then a number of at least `3`.
9. Run `git status --porcelain`. Expected exactly these four lines (order may differ): ` M package.json`, `?? tracker/tests/fixtures/make-tr-d1.js`, `?? tracker/tests/fixtures/tr-d1-backup.json`, `?? tracker/tests/tracker-safety.test.js`.

## 8. Do not
- Do not change any file under `tracker/src/`, any built file, or any other test. Do not change the fixture by hand (it is written by the generator; step 7 restores it exactly).
- Do not weaken a test or delete an assertion to make it pass. If a test fails in step 5 or 8, stop and escalate with the exact output.
- No personal names, e-mail addresses, private paths, keys or tokens.
- Never merge, never push to `main`, never force-push. Never report a step you did not run.

## 9. Code to copy exactly
### 9A. `tracker/tests/fixtures/make-tr-d1.js`
```js
'use strict';
// One-off generator: writes the TR-D1 fixture from today's code. Run: node tracker/tests/fixtures/make-tr-d1.js
const path = require('path');
const fs = require('fs');
const CORE = path.join(__dirname, '..', '..', 'src', 'core');
const DATA = path.join(__dirname, '..', '..', 'data', 'tracker-data.json');
const OUT = path.join(__dirname, 'tr-d1-backup.json');
for (const f of ['save', 'model', 'codec', 'merge', 'ffxivcollect', 'cloud', 'links', 'storage']) require(path.join(CORE, f + '.js'));
const ET = globalThis.ET;
const idx = ET.indexData(JSON.parse(fs.readFileSync(DATA, 'utf8')));
const keysOf = (sid) => ET.sectionKeys(idx.sections.find((s) => s.id === sid));
const mounts = keysOf('mounts'), minions = keysOf('minions'), levels = keysOf('levels');
const st = ET.newState(['Tamsin Reed', 'Joss Marlowe']);
ET.setTick(st, 'c1', mounts[0], true);
ET.setTick(st, 'c1', mounts[1], true);
ET.setTick(st, 'c2', mounts[1], true);
ET.setTick(st, 'c2', minions[0], true);
ET.setExcluded(st, 'c2', mounts[2], true);
ET.setValue(st, 'c1', levels[0], 100, idx.byKey.get(levels[0]).e);
ET.setValue(st, 'c2', levels[1], 71, idx.byKey.get(levels[1]).e);
ET.setAvailability(st, mounts[3], 'ok');
ET.setAvailability(st, mounts[4], 'x');
st.settings = { countLimited: true, countGone: true, countUnknown: true, links: false, gold: false };
fs.writeFileSync(OUT, ET.exportFile(st) + '\n');
console.log('wrote ' + path.basename(OUT));
```
### 9B. `tracker/tests/tracker-safety.test.js`
```js
'use strict';
// Safety net for the Tracker's move into look B, build part 1 (TR-D1). Run: node tests/tracker-safety.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const CORE = path.join(__dirname, '..', 'src', 'core');
for (const f of ['save', 'model', 'codec', 'merge', 'ffxivcollect', 'cloud', 'links', 'storage']) require(path.join(CORE, f + '.js'));
const ET = globalThis.ET;
const IDX = ET.indexData(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'tracker-data.json'), 'utf8')));

const FIXTURE = path.join(__dirname, 'fixtures', 'tr-d1-backup.json');
const TEXT = fs.readFileSync(FIXTURE, 'utf8');
const DOC = JSON.parse(TEXT);
const SAVED = DOC.save.modules.tracker;
const FIELDS = ['ticks', 'excl', 'vals', 'avail', 'settings'];
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((n) => [n, x[n]])) : x));
// the names of the fields of a loaded state that differ from what the fixture file holds
function differences(st) {
  const out = FIELDS.filter((f) => canon(st[f]) !== canon(SAVED[f]));
  if (canon(st.chars.map((c) => [c.id, c.name])) !== canon(DOC.save.chars.map((c) => [c.id, c.name]))) out.push('chars');
  return out;
}

test('TR-D1 a save written by the base build loads with every field equal', () => {
  const st = ET.importFile(TEXT);
  assert.deepEqual(differences(st), []);
  // the five settings the Tracker keeps today are each set away from their default in the fixture
  assert.deepEqual(SAVED.settings, { countLimited: true, countGone: true, countUnknown: true, links: false, gold: false });
  assert.deepEqual(st.settings, SAVED.settings);
  assert.equal(st.chars.length, 2);
});

test('TR-D1 the check can fail: a copy with one tick dropped, one setting flipped or one availability dropped is caught', () => {
  const dropTick = ET.importFile(TEXT); delete dropTick.ticks.c1[Object.keys(dropTick.ticks.c1)[0]];
  assert.deepEqual(differences(dropTick), ['ticks']);
  const flip = ET.importFile(TEXT); flip.settings.links = true;
  assert.deepEqual(differences(flip), ['settings']);
  const dropAvail = ET.importFile(TEXT); delete dropAvail.avail[Object.keys(dropAvail.avail)[0]];
  assert.deepEqual(differences(dropAvail), ['avail']);
});

test('TR-D1 one tick round-trips through a saved file and every other field stays equal', () => {
  const st = ET.importFile(TEXT);
  const key = ET.sectionKeys(IDX.sections.find((s) => s.id === 'mounts'))[5];
  assert.ok(!SAVED.ticks.c1[key]);
  const before = Object.keys(st.ticks.c1).length;
  ET.setTick(st, 'c1', key, true);
  const back = ET.importFile(ET.exportFile(st));
  assert.equal(Object.keys(back.ticks.c1).length, before + 1);
  assert.ok(back.ticks.c1[key]);
  for (const f of ['excl', 'vals', 'avail', 'settings']) assert.equal(canon(back[f]), canon(SAVED[f]), f);
});
```

## 10. Acceptance (run in this order)
1. `node tracker/tests/tracker-safety.test.js 2>&1 | grep -E "^# (tests|pass|fail)"` -> `# tests 3`, `# pass 3`, `# fail 0`.
2. `node tracker/tests/fixtures/make-tr-d1.js && node tracker/tests/tracker-safety.test.js 2>&1 | grep -E "^# (pass|fail)"` -> `# pass 3`, `# fail 0` (the generator can be run again; its output still passes).
3. `git diff --name-only` -> exactly `package.json`.
4. `git status --porcelain | grep -c '??'` -> `3` (before the result file is created).

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, nothing in this job needs it; say so.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 printed `BASE_OK`.
- [ ] The two code files are the code of section 9, byte for byte.
- [ ] Step 7 showed at least one failure and the fixture was restored.
- [ ] `npm run test:unit` exited 0.
- [ ] Only the allowed paths changed. No personal data, key or token.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only the result file. Do not guess a fix.

## 13. Result file
`docs/tracker-move/vibe-jobs/B1b-tr-d1.result.md`, in this format:
```
# Result: B1b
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
1. `git add package.json tracker/tests/fixtures/make-tr-d1.js tracker/tests/fixtures/tr-d1-backup.json tracker/tests/tracker-safety.test.js`
2. `git commit -m "B1b: add safety test TR-D1 and its fixture" -m "Brief: docs/tracker-move/vibe-jobs/B1b-tr-d1.md" -m "Status: DONE"`
3. Write the result file with `Head commit:` = the output of `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/B1b-tr-d1.result.md && git commit -m "B1b: record the result"`
5. `git push origin claude/tracker-build-1`. If it is refused because the branch moved, run `git pull --no-rebase origin claude/tracker-build-1` and push again. Never push elsewhere; never force.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only paths allowed in section 5, the work is already committed by an earlier run: skip the file-creating steps and commit steps 1 and 2, run every acceptance command again (acceptance 3 and 4 then print nothing and `0`, which is correct), and write the result file with `Head commit:` = that commit's hash.

## 15. Verification by the orchestrator
Claude checks: the head subject `B1b: record the result`; only the allowed paths changed; the two code files are byte-identical to section 9; the fixture passes and a broken copy fails; `npm run test:unit` exits 0; `tracker/src/` is untouched.
