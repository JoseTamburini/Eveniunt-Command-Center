# Independent adversarial test suite (supporting evidence)

These four files are the reviewer-authored, independently written adversarial test
suite executed during ASG-20261214-cosmic-final-acceptance-vibe-work-004. They are
**not** the developer's test suite and share no code with
`cosmic/tests/core.test.js` or `cosmic/tests/runtime.test.js`.

- `lib.js` — harness: loads the candidate's `cosmic/src/{profiles,gathering,core}.js`
  and the pinned `cosmic/data/{gathering,fisher}.json`, reconstructs a structurally
  valid 1,240-entry synthetic crafting inventory from the real gathering data
  (the real `cosmic-db.json` could not be materialized in the reviewer's offline
  environment), and provides tiny assertion helpers.
- `gathering-adv.test.js` — 28 checks: full reconciliation of the real pinned
  gathering/fisher data, plan-function boundary arithmetic, fail-closed mutation
  tests against real data.
- `profiles-adv.test.js` — 27 checks: save decode/validate, v1 migration,
  production-save and future-version rejection, malformed JSON, oversized saves,
  stale write/export guards, readback verification, storage denial, character/job/
  relic isolation, 20 stages / 7 columns / tier ends / tierBonus boundaries,
  unknown-vs-zero, and the `mount()` Web Locks paths (granted, unavailable,
  SecurityError fallback, other errors, busy serialization, canceled/accepted
  restore, export-during-save) through a minimal fake DOM.
- `core-adv.test.js` — 8 checks: synthetic-catalog validation, inventory guards,
  request/setTarget bounds, evaluate guards, manual-guide condition guards.

## How to run

From the repository root (any OS with Node 18+):

```bash
node cosmic/reviews/ASG-20261214-cosmic-final-acceptance-vibe-work-004/evidence/gathering-adv.test.js
node cosmic/reviews/ASG-20261214-cosmic-final-acceptance-vibe-work-004/evidence/profiles-adv.test.js
node cosmic/reviews/ASG-20261214-cosmic-final-acceptance-vibe-work-004/evidence/core-adv.test.js
```

Or from any other location: `COSMIC_REPO=/path/to/checkout node <suite>.js`.

## Recorded results (reviewer environment: Node v22.23.5, offline sandbox)

Executed 2026-12-15 against the byte-exact candidate sources of
`03d39c1ea3095971cf243ca42615bcfde78ae4c9`:

```json
{ "label": "gathering-adv", "passed": 28, "failed": 0, "failures": [] }
{ "label": "profiles-adv",  "passed": 27, "failed": 0, "failures": [] }
{ "label": "core-adv",      "passed": 8,  "failed": 0, "failures": [] }
```

Total: 63 of 63 assertions passed, zero failures, zero skips.

Notes on suite limitations (disclosed, not hidden):
- The crafting inventory passed to `gathering.validate`/`profiles.catalog` is
  synthetic except for the 16 dual missions; the real crafting mission inventory
  (`cosmic-db.json`) could not be fetched in the reviewer's environment. The
  synthetic array reproduces the true ID partition (1,699 − 475 + 16 = 1,240).
- `core-adv` uses a synthetic catalog; the real crafting data was validated only
  through the developer's CI suite (Cosmic run 49455842706, success).
- The fake-DOM mount tests exercise the Web Locks code paths in
  `profiles.js#mount` but are not a substitute for the CI Chromium two-page
  stale-write test in `runtime.test.js`.
