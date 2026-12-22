# Outside review of part 2a, round 2 (the fixes only): prompt for Codex

Prepared 2026-12-22. **Do not send yet:** job B2-F4 changes the code; the head commit below is re-pinned after it. Review a fixed commit, not the moving branch tip.

## What to review

Repository `JoseTamburini/Eveniunt-Command-Center`, draft pull request 27, branch `claude/tracker-build-2`.
Head to review: `1a385e7796ac69045301a7119597cd0b1cbacc0e`. Round 1 reviewed `bb829b565094837888cf3de15d56405bb6cbe156`;
review only what changed between the two (later commits on the branch change documents only).

Read first: `CLAUDE.md` and `docs/tracker-move/review-2a-adjudication.md` (your round 1 findings and the rulings).

Fix commits: `78811a1` (O8, machine paths and a model name in documents), `f7fe35b` (S1, S2, S3, S4, O2),
`d2c9c67` (O5, O6, O7: tests and check C245), `9b4ad1d` (O3, O4: layout).

## What to check

1. For each of S1, S2, S3, S4 and O2 to O8: is it fixed? Reproduce it the way you found it.
2. For each new or changed test and each new C245 result: does it fail without its fix?
3. Did a fix break anything? In particular: a redraw writing the save or the device record; `inert` left on the page,
   bar, footer or status line after the Index sheet closes by any route (Close, Escape, outside tap, resize across
   700/701, a view change, another window's save); focus lost or stolen after a redraw; layout at 320 to 1440 px with
   1, 2 and 8 characters.
4. `tracker/src/core/` must be unchanged, and a second `npm run build` must leave the working tree unchanged.

## Already known (report only if you disagree with the ruling or find it is worse)

- O1 (header search drops typed text after a pause) is not part of 2a.
- The status line may wrap to two lines (owner's ruling); Undo must be at least 40 x 40 px on a phone.
- O3: the owner tried a narrower rail and chose the full-width one (job B2-F4). With eight characters the name column is
  109 to 123 px from 701 to 768 px wide: an accepted exception, never under 100 px.
- "the model ran the cases asked for, within the time limit" (Lists model test) depends on machine speed, and "hosted
  site: cloud sync signs in once (gate 1E)" is flaky. Neither may be edited.

## How to run it

```bash
npm ci && npx playwright install --with-deps chromium
npm run build          # twice: the second run must change nothing
npm run test:unit
npm run test:browser   # about 15 minutes
(cd tracker && CHECK_ONLY=C245 PORT=18418 node command-center/check.js)
```

Browser runs rewrite tracked pictures: restore them with `git checkout -- <path>` and do not commit them. Delete
`tracker/command-center/evidence/checks-only.json` after a `CHECK_ONLY` run.

## What to return

A verdict (pass or fail); one line per round 1 finding (fixed, not fixed, or partly fixed, with how you checked); then
any new findings ranked blocking, serious, ordinary, each with file and line, what fails, how you reproduced it and the
fix in one sentence. Say what you ran and what you could not check. Do not include personal data. Post the result as a
comment on pull request 27. Change no file.
