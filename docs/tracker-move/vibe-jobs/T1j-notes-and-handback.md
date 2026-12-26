# T1j: the picture notes and the hand-back

Standard: `docs/vibe-brief-standard.md` (this brief follows it; you do not need to read it).

## 1. Goal
`node docs/tracker-move/tools/notes.mjs` writes `docs/tracker-move/pictures/notes.md`: every picture's figures, every
"Cannot meet" from jobs T1a to T1i, one bold-test sentence per picture, and a hand-back of at most 15 lines.

## 2. Why
The owner decides from the pictures and these notes whether the Tracker's new look is approved (the gate before any
Tracker code changes). The reviewer checks the notes against the pictures.

## 3. Repository, branch, base
- Repository: Eveniunt Command Center. Branch: `claude/tracker-look-b`. Base commit: `bce7564c7e3526e1bd79389d88b8207608b4e169` (a commit the orchestrator chose).
- Run: `git checkout claude/tracker-look-b && git pull --ff-only && git merge-base --is-ancestor bce7564c7e3526e1bd79389d88b8207608b4e169 HEAD && echo BASE_OK`
- Expected: the single word `BASE_OK` (the base commit is part of the branch; the branch head may be later than the base, which is normal). If you see anything else, or if the command above contains no 40-character commit hash (for example a word in capital letters with underscores instead): ESCALATE (step 0). Do not continue.

## 4. Read first
- `docs/tracker-move/vibe-jobs/T1a-fixture-and-verify.result.md` to `T1i-shoot-and-measure.result.md`: their "Cannot
  meet" and "Notes" sections (`notes.mjs` copies "Cannot meet" itself; you read Notes for the hand-back).
- Do not open the pictures: the orchestrator judges them.

## 5. Allowed and forbidden paths
- Create: `docs/tracker-move/tools/notes.mjs`, `docs/tracker-move/pictures/notes.md`,
  `docs/tracker-move/vibe-jobs/T1j-notes-and-handback.result.md`.
- Everything else is forbidden: do not re-shoot pictures, do not change pages, CSS, tools or earlier result files.

## 6. Facts
- Bold test (design rules, section 12, rule 6): one plain sentence per picture saying what a player sees first. It starts
  `bold: ` when the screen reads as look B at a glance (the huge figure, the inverted band, the 2 px chapter rules, the
  ledger), or `still tame: ` followed by what makes it look plain. Example: `bold: the 96 px 80% in the dark band and
  five numbered chapters fill the first screen.`
- If you cannot open or view PNG pictures, every sentence is exactly `not judged: the builder could not view the picture`.
  Never write a sentence about a picture you did not see.
- Limits to quote in the notes: C6 chapter head at least 64 px open, 48 px closed (44 px on a phone), 2 px rule; C7 2 px
  ledger rule, rows touching, a dotted leader at least 24 px from 701 px; C8 huge figure at least 96 px (52 px on a
  phone), band at most 24 px under the header, a block 44 px high; T7 row figures IBM Plex Mono 600 at 15 to 20 px; P3a
  first row at most 273 px under the header and 3 rows in view on a phone; P4 at 1440 x 1000 rows at most 64 px and 8 in
  view; A6 controls 36 x 36 px from 701 px, 40 px high on a phone; P2 opened row at most 360 px on a phone; P1 no
  sideways scroll.
- Not drawn in this step (say so in the notes): a section's expansion layer; Live (second pull request); the status
  line; a "does not apply" mark (no fixture entry has one); the opened row with eight characters; closing a window by a
  tap outside or by Escape (the pages are static).
- Hand-back content, at most 15 lines: what was drawn (16 pages, 33 pictures); what was measured and what was not; every
  "Cannot meet"; any name or total the data did not have (from the result files' Notes, for example section or entry
  totals that differ from 150 and 48,652); the phone first-row figures and any fallback applied; a closing line "Commit:
  the T1j work commit; its hash is in the T1j result file." Plain sentences, no jargon, no personal names.

## 7. Steps
0. Run the base check of section 3.
0b. Run `npm ci` in the repository root. Expected: exit code 0, and `ls node_modules/playwright/package.json` prints that path. Then run `npx playwright install chromium`. Expected: exit code 0. (Without this, the checker stops with "Cannot find module .../node_modules/playwright".) `npm ci` changes no tracked file; if `git status --porcelain` lists `package-lock.json`, run `git checkout package-lock.json`.
0c. Check that the browser starts: run `node -e "require('playwright').chromium.launch().then(b=>b.close()).then(()=>console.log('BROWSER_OK'))"`. Expected: `BROWSER_OK`. If it fails with `error while loading shared libraries`, the system libraries are missing: run `npx playwright install --with-deps chromium`. This asks for the administrator password with `sudo` (passwordless in this sandbox), installs about 97 packages and takes about 3 minutes: wait for it, do not interrupt it. Expected: exit code 0. Then run the node command again. Expected: `BROWSER_OK`. Do NOT set up any proxy, relay or network workaround: the mock-up pages are local files and open no outside connection, and `verify.mjs` blocks every outside request. Never write a proxy address, user name or password anywhere. If the browser still does not start after this, do not stop: every step and every acceptance line of this job that runs `verify.mjs` or a screenshot script is **NOT RUN**. Write `NOT RUN (browser cannot start in this sandbox)` for each of them in the result file, set `Status: DONE-NOT-RUN` instead of DONE, copy the exact error into Notes (with any proxy address, user name or password removed), and carry on with every step that needs no browser. The orchestrator then runs the browser checks itself.
1. Create `docs/tracker-move/tools/notes.mjs` with exactly the code of section 9.
2. Do NOT open or view any picture (a session that views all 33 pictures runs out of room). In `notes.mjs`, replace the
   two lines `const BOLD = {` and `};` (the next line after it) by exactly this code, on one block:
   ```
   const BOLD = {};
   for (const k of Object.keys(M)) { const m = M[k]; BOLD[k] = 'not judged: the builder did not view the picture; measured: huge figure ' + (m.hugeText || 'none') + ', band ' + m.bandHeight + ' px, first row ' + m.firstRowFromHeader + ' px under the header, ' + m.rowsInView + ' rows in view.'; }
   ```
   Expected: `grep -c "const BOLD" docs/tracker-move/tools/notes.mjs` prints `1`. The orchestrator judges the pictures itself.
3. Run: `node docs/tracker-move/tools/notes.mjs`. Expected: `notes: 33 pictures, 0 without a sentence, 0 hand-back lines`.
4. Open `docs/tracker-move/pictures/notes.md` and read the sections "Cannot meet" and "Details of failing figures". Then
   fill `HANDBACK` in `notes.mjs` with the lines of section 6 (at most 15 strings, each one plain sentence).
5. Run: `node docs/tracker-move/tools/notes.mjs`. Expected: `notes: 33 pictures, 0 without a sentence, <n> hand-back lines`
   with n between 5 and 15.
6. Run the acceptance (section 10), write the result file, commit and push (section 14 uses the hand-back as the commit message).

## 8. Do not
- Do not change a figure, a "Cannot meet" or a limit in the notes by hand; `notes.mjs` writes them from the files.
- Do not open or view any picture.
- Do not re-run `shoot.mjs` or `make-mock.mjs`; do not change any page, CSS or tool other than `notes.mjs`.
- No personal names, e-mail addresses, private paths, keys or tokens. Never merge, never push to `main`, never force-push.
- Never edit a test, check or rule to make it pass; never report a step you did not run.

## 9. Skeleton: `docs/tracker-move/tools/notes.mjs` (copy exactly, then fill BOLD and HANDBACK in steps 2 and 4)

```js
// Writes docs/tracker-move/pictures/notes.md from measures.json and the T1 job results: node docs/tracker-move/tools/notes.mjs
// Figures come from measures.json (shoot.mjs); "Cannot meet" comes from the job result files; BOLD and HANDBACK are written by the builder.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const PIC = path.join(ROOT, 'docs', 'tracker-move', 'pictures'), JOBS = path.join(ROOT, 'docs', 'tracker-move', 'vibe-jobs');
const M = JSON.parse(fs.readFileSync(path.join(PIC, 'measures.json'), 'utf8'));
// One sentence per picture: "bold: <what a player sees first>", "still tame: <what>", or "not judged: the builder could not view the picture".
const BOLD = {
};
// The hand-back: at most 15 plain sentences.
const HANDBACK = [
];
const RULES = ['C6', 'C7', 'C8', 'T7', 'K9', 'P3a'];
const v = (m, r) => m.meter[r].violations;
const cannot = fs.readdirSync(JOBS).filter((f) => /^T1[a-ik]-.*\.result\.md$/.test(f)).sort().map((f) => {
  const t = fs.readFileSync(path.join(JOBS, f), 'utf8'), x = /## Cannot meet\n([\s\S]*?)(\n## |$)/.exec(t);
  return [f.slice(0, 3), x ? x[1].trim() : 'section missing in the result file'];
});
const out = [
  '# Tracker mock-up pictures: notes (work item T1)', '',
  'Made with `node docs/tracker-move/tools/make-mock.mjs`, then `node docs/tracker-move/tools/shoot.mjs`, then `node docs/tracker-move/tools/notes.mjs` (Chromium, device scale 1, viewport only). Pages: `docs/tracker-move/mockups/*.html`. Game names and totals come from `tracker/data/tracker-data.json`; characters, ticks, levels and typed text are examples. Every page says: "Mock-up. Figures are examples. This app reads nothing from the game."', '',
  'C6, C7, C8, T7, K9 and P3a are counted by the look-B meter of checks C197 to C202, read out of `tracker/command-center/check.js` at run time with the map `ledger .tr-ledger, row .tr-row, fig .tr-fig, lead .tr-lead, huge .tr-huge > b`. `check.js` was not changed and the checks themselves were not run on these pages. A count of 0 is a pass.', '',
  'Limits: C6 chapter head at least 64 px open, 48 px closed (44 px on a phone), 2 px rule; C7 2 px ledger rule, rows touching, a dotted leader at least 24 px from 701 px; C8 huge figure at least 96 px (52 px on a phone), band at most 24 px under the header, a block 44 px high; T7 row figures IBM Plex Mono 600 at 15 to 20 px; P3a first row at most 273 px under the header and 3 rows in view on a phone; P4 at 1440 x 1000 rows at most 64 px and 8 in view; A6 controls 36 x 36 px from 701 px, 40 px high on a phone; P2 opened row at most 360 px on a phone; P1 no sideways scroll.', '',
  '## Figures per picture', '',
  '| Picture | C6 | C7 | C8 | T7 | K9 | P3a | first row (px) | rows in view | tallest row | opened row | A2 max | A6 failures | sideways | strip: height, cells, all inside, scrolls, clipped |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
];
for (const [k, m] of Object.entries(M)) {
  const s = m.strip;
  out.push('| `' + k + '.png` | ' + RULES.map((r) => v(m, r)).join(' | ') + ' | ' + m.firstRowFromHeader + ' | ' + m.rowsInView + ' | ' + m.rowMax + ' | ' + (m.openedHeights.join(', ') || '-') + ' | ' + m.a2Max + ' | ' + m.a6Count + ' | ' + m.sideways + ' | ' +
    (s ? s.height + ', ' + s.cells + ', ' + s.allInsideBand + ', ' + s.scrollsInside + ', ' + s.pctClipped : '-') + ' |');
}
out.push('', '## Details of failing figures', '');
for (const [k, m] of Object.entries(M)) {
  const bad = RULES.filter((r) => v(m, r)).map((r) => r + ': ' + m.meter[r].first.join('; '));
  if (m.a6Count) bad.push('A6: ' + m.a6Failures.join('; '));
  if (m.sheet && m.sheet.primaries !== 1) bad.push('window has ' + m.sheet.primaries + ' main actions');
  if (bad.length) out.push('- `' + k + '`: ' + bad.join(' / '));
}
out.push('', '## Not drawn', '', '- A section\'s expansion layer; Live (second pull request); the status line; a "does not apply" mark (no fixture entry has one); the opened row with eight characters; closing a window by a tap outside or by Escape (the pages are static).', '');
out.push('## Cannot meet (from the job results)', '');
for (const [j, t] of cannot) out.push('- ' + j + ': ' + t.replace(/\n+/g, '; '));
out.push('', '## Bold test, one sentence per picture', '');
for (const k of Object.keys(M)) out.push('- `' + k + '.png`: ' + (BOLD[k] || 'MISSING'));
out.push('', '## Hand-back', '', ...HANDBACK.map((h) => '- ' + h));
fs.writeFileSync(path.join(PIC, 'notes.md'), out.join('\n') + '\n');
console.log('notes: ' + Object.keys(M).length + ' pictures, ' + Object.keys(M).filter((k) => !BOLD[k]).length + ' without a sentence, ' + HANDBACK.length + ' hand-back lines');
```

## 10. Acceptance (run in this order)
1. `node docs/tracker-move/tools/notes.mjs` -> `notes: 33 pictures, 0 without a sentence, <n> hand-back lines`, n from 5 to 15.
2. `grep -c 'MISSING' docs/tracker-move/pictures/notes.md` -> `0`.
3. `grep -c '^- T1[a-ik]: ' docs/tracker-move/pictures/notes.md` and `ls docs/tracker-move/vibe-jobs/ | grep -cE '^T1[a-ik]-.*\.result\.md$'` -> the same number twice (9 if T1k is not finished yet, 10 if it is; the file `T1b2-...` is not counted by either).
4. `node docs/tracker-move/tools/notes.mjs >/dev/null && git diff --stat docs/tracker-move/pictures/notes.md` -> no output
   after the first commit, or run before committing: `sha1sum docs/tracker-move/pictures/notes.md`, run notes.mjs again,
   `sha1sum` again -> the same hash twice.
5. `git status --porcelain` -> only `?? docs/tracker-move/tools/notes.mjs`, `?? docs/tracker-move/pictures/notes.md` and
   the result file.

## 11. Self-check (copy into the result file and tick)
- [ ] Step 0c ran. If the browser did not start, every browser step is written as NOT RUN with the exact error and the status is DONE-NOT-RUN.
- [ ] Step 0b ran `npm ci` and `npx playwright install chromium` with exit code 0.
- [ ] Step 0 showed the base hash and `T1i: record the result`.
- [ ] `notes.mjs` is the code of section 9 with only `BOLD` (step 2 code) and `HANDBACK` filled; no picture was opened.
- [ ] I viewed every picture I wrote a sentence for, or every sentence is "not judged: ...".
- [ ] The hand-back has at most 15 lines and names every "Cannot meet".
- [ ] Acceptance 1 to 5 gave the expected output.
- [ ] Only allowed paths changed. No personal data, keys or tokens.

## 12. When stuck
Stop. In the result file write `Status: ESCALATE`, the step number, the exact command and its exact output. Commit only
the result file. Do not guess a fix. If a result file of T1a to T1i is missing, ESCALATE (acceptance 3 shows it).

## 13. Result file
`docs/tracker-move/vibe-jobs/T1j-notes-and-handback.result.md`, exactly in this format:
```
# Result: T1j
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
<copied from notes.md, or "none">
## Notes
<plain sentences, or "none">
```

## 14. Commit
1. Write the commit message to `/tmp/t1j-msg.txt`: line 1 `T1j: write the picture notes and hand-back`, a blank line,
   the hand-back lines (the same text as `HANDBACK`, one per line), a blank line, `Brief: docs/tracker-move/vibe-jobs/T1j-notes-and-handback.md`,
   `Status: DONE`.
2. `git add docs/tracker-move/tools/notes.mjs docs/tracker-move/pictures/notes.md && git commit -F /tmp/t1j-msg.txt`
3. Write the result file with `Head commit:` = `git log -1 --format=%H`.
4. `git add docs/tracker-move/vibe-jobs/T1j-notes-and-handback.result.md && git commit -m "T1j: record the result"`
5. `git push origin claude/tracker-look-b`. Never push elsewhere; never force. Do not open a pull request.

**Re-run rule.** If `git log --format=%s -n 10` already shows the work commit named in step 2 and `git show --name-only --format= <that commit>` lists only the allowed files of section 5, the work is already committed by an earlier run: skip the work steps that change files and skip steps 1 and 2 above, run every acceptance command again, and write the result file with `Head commit:` = that commit's hash. An empty `git diff` is then correct.

## 15. Verification by the orchestrator
Claude checks: head subject `T1j: record the result`; only the allowed paths changed; it re-runs acceptance 1 to 3; it
compares the "Cannot meet" list with every T1 result file; it reads five bold-test sentences against their pictures.
Then the Opus reviewer checks the pages against the design rules and the spec (a same-family review of work built by
another family); the owner decides from the pictures.
