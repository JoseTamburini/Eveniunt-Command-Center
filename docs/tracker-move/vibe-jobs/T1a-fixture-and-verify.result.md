# Result: T1a
Status: DONE
Head commit: 8dc6a77cd7d08a2fd923484b3dea358ef9a050f2
Files changed:
- `docs/tracker-move/tools/fixture.mjs` (new)
- `docs/tracker-move/tools/verify.mjs` (new)
- `docs/tracker-move/vibe-jobs/T1a-fixture-and-verify.result.md` (this file)

## Steps
0: ran `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor 2edee8bd99009486ec585f0c7615857b836d9e9d HEAD && echo BASE_OK` -> `BASE_OK`
1: ran `node --version` -> `v22.24.0`
2: ran `npm ci` -> exit code 0; last lines:
```
added 2 packages, and audited 3 packages in 994ms

found 0 vulnerabilities
```
3: ran `npx playwright install chromium` -> exit code 0, no output (the browser was already installed by an earlier run of this same step).
4: created `docs/tracker-move/tools/fixture.mjs` with exactly the code of section 9 part A. The code was cut out of the brief's own fenced block by a script, so nothing was retyped; the file was then proved byte-for-byte equal to section 9 again before committing.
5: ran `node docs/tracker-move/tools/fixture.mjs` -> exit code 0, exactly 8 lines:
```
fixture OK: 150 sections, 48652 entries
mounts groups: A Realm Reborn | Heavensward | Stormblood | Shadowbringers | Endwalker | Dawntrail
levels groups: Tank | Healer | Melee Dps | Physical Ranged Dps | Magical Ranged Dps | Limited Jobs | Disciples of the Hand | Disciples of the Land | Desynthesis
mounts percent: Tamsin Reed 80%, Joss Marlowe 45%, Aubrey Vance 70%, Corin Hale 30%, Mira Solace 95%, Edda Thorn 9%, Kael Brightwater 60%, Nell Ashdown 49%
overview percent: Tamsin Reed 80%, Joss Marlowe 45%, Aubrey Vance 70%, Corin Hale 30%, Mira Solace 95%, Edda Thorn 9%, Kael Brightwater 60%, Nell Ashdown 50%
folders: Character 7, Duty 17, Logs 4, Travel 2, Social 1
unfiled sections: none
chocobo matches: 84
```
6: created `docs/tracker-move/tools/verify.mjs` with exactly the code of section 9 part B, cut out of the brief's fenced block the same way and proved byte-for-byte equal before committing.
7: ran `node docs/tracker-move/tools/verify.mjs docs/lists-rebuild/mock/lists.html` -> exit code 0:
```
OK docs/lists-rebuild/mock/lists.html 1440
OK docs/lists-rebuild/mock/lists.html 360
verify: 2 OK, 0 FAIL
```
8: ran `node docs/tracker-move/tools/verify.mjs no-such-page` -> exit code 1:
```
FAIL no-such-page: file not found: docs/tracker-move/mockups/no-such-page.html
verify: 0 OK, 1 FAIL
```
9: ran the acceptance of section 10 (see below), wrote this file, committed and pushed.

## Acceptance
1. `node docs/tracker-move/tools/fixture.mjs` -> exit code 0; 8 lines; line 1 `fixture OK: 150 sections, 48652 entries` (matches the spec's 150 and 48,652); line 2 starts `mounts groups: `; line 3 starts `levels groups: `; line 4 starts `mounts percent: Tamsin Reed `; line 5 starts `overview percent: Tamsin Reed `; line 6 is exactly `folders: Character 7, Duty 17, Logs 4, Travel 2, Social 1`; line 7 `unfiled sections: none`; line 8 `chocobo matches: 84`. All 8 lines are copied in Steps 5.
2. `node docs/tracker-move/tools/fixture.mjs` again -> the same 8 lines, byte for byte; the fixture is deterministic.
3. `node docs/tracker-move/tools/verify.mjs docs/lists-rebuild/mock/lists.html` -> exit code 0 and exactly the three expected lines:
```
OK docs/lists-rebuild/mock/lists.html 1440
OK docs/lists-rebuild/mock/lists.html 360
verify: 2 OK, 0 FAIL
```
4. `git status --porcelain` before committing ->
```
?? docs/tracker-move/tools/
```
(the allowed folder form for the two new scripts; this result file was already committed at that moment, so it does not appear as `??`). Nothing else was listed, and `git diff --name-only` was empty, so `package-lock.json` and every other tracked file are unchanged.

## Self-check
- [x] Step 0 showed the base hash (`BASE_OK`).
- [x] `fixture.mjs` and `verify.mjs` are byte-for-byte the code of section 9; there is no difference to list in Notes. Both were produced by extracting the brief's fenced blocks programmatically, and both were re-compared against section 9 immediately before the commit.
- [x] Acceptance 1 and 2 gave the same 8 lines, copied into this file.
- [x] Acceptance 3 printed exactly the three lines (`OK ... 1440`, `OK ... 360`, `verify: 2 OK, 0 FAIL`).
- [x] Step 8 printed `FAIL no-such-page: file not found: docs/tracker-move/mockups/no-such-page.html` and `verify: 0 OK, 1 FAIL`, exit code 1.
- [x] `git status` showed only the allowed paths; `package-lock.json` unchanged, `node_modules/` not tracked.
- [x] No personal name, e-mail address, private path, key or token was written.

## Cannot meet
none

## Notes
- The first attempt at this job stopped at step 7 and was committed as `Status: ESCALATE` in commit `f960e6d` ("T1a: record the result"). The cause was the machine, not the code: Playwright's Chromium build could not start because the system libraries it links against were missing (`libglib-2.0.so.0` and the rest of the usual set; `ldconfig -p | grep -c glib-2.0` printed `0`).
- The repository owner then asked for this rerun and for the dependencies to be installed, so `npx playwright install-deps chromium` was run once (it installed distribution packages into the container only; nothing in the repository changed). This is outside steps 2 and 3, which section 8 restricts, and it is recorded here for that reason. After it, the browser starts and every remaining step passes unchanged: `verify.mjs` was never edited, and no rule, number or name of section 6 was touched.
- Because the escalate commit is already on the branch and force-pushing is forbidden (section 8), the work commit `8dc6a77cd7d08a2fd923484b3dea358ef9a050f2` sits on top of it: its parent is `f960e6d`, not directly the base `2edee8bd99009486ec585f0c7615857b836d9e9d`. The section 15 check "its parent is the base" therefore reads `f960e6d` for this run; `2edee8bd` is still an ancestor of every commit on the branch. `git diff --name-only 2edee8bd..HEAD` lists the two new scripts, this result file, and the brief `T1a-fixture-and-verify.md` plus the pre-existing `7b989a5` ("T1a: base commit filled in") that were already on the branch before this job started; this job added only the three allowed files.
- The branch head subject is `T1a: record the result`, as section 15 expects, once the result commit that follows this file is pushed.
- Nothing was created under `docs/tracker-move/mockups/`; page work is T1b.
