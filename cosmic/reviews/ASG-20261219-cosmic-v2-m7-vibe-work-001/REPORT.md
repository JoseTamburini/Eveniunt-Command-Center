# Independent acceptance review report

**Assignment:** ASG-20261219-cosmic-v2-m7-vibe-work-001
**Reviewer:** Vibe Work powered by GLM 5.3 (independent, READ_ONLY)
**Candidate:** `fc2858d1dc5649a49919a42f3de021805bf76be9` (tree `d02321b2a62a53bf2e212f5fac8aa97f4d4631fa`)
**Main baseline:** `7790d5505e95f8aa860a7b6ef819f4324974d3a9` (ancestor of the candidate, verified)
**Benchmark control:** `25733442ec05be6b395c98c1f308cb7e2a579e4b` (ancestor of the candidate, verified)
**Original 2.0 baseline:** `e2eee2adea524c6e811b9a8ff924e72a0bab9b2a` (per PR #25 history)
**Review date:** 2026-12-19

## Verdict

**PARTIAL** — every check this environment could execute independently passed, and both exact-candidate CI runs are confirmed green on the pinned commit, but this review environment could not execute the pinned Playwright browser/Wasm suite, the full standalone build, the portable suite, or the archive downloads (see Limitations). No material defect was found. The candidate's own disclosures were accurate everywhere they could be checked.

## 1. Identity, tree and ancestry verification

- Candidate commit `fc2858d` read directly from GitHub: message "Build Companion navigation into the Command Center and preserve exact shell bytes during staging", authored 2026-12-19T15:08:10Z. It changes exactly 5 paths (`cosmic/V2-CHECKPOINT.md`, `cosmic/tools/stage-site.js`, `tracker/command-center/site/index.html`, `tracker/command-center/site/sw.js`, `tracker/command-center/src/index.html`).
- All 38 files fetched from the candidate tree and reconstructed locally were verified byte-exact: 27 git blob SHA-1s recomputed locally match GitHub's tree entries with zero mismatches (including `cosmic/src/gathering.js` 534,159 bytes, `cosmic/tests/runtime.test.js` 184,944 bytes, `cosmic/data/gathering.json` 712,406 bytes, `cosmic/README.md` 319,381 bytes, `docs/STATE.md` 59,937 bytes).
- Main baseline `7790d550` confirmed present in the candidate's ancestry on `cosmic-companion-dev` (found within the branch commit list). Control `25733442` confirmed as the 5th commit below the candidate tip, matching the checkpoint's "test-only revision as the unchanged application control".
- Evidence branch `cosmic-review/ASG-20261219-cosmic-v2-m7-vibe-work-001` head was `9850fec6f3b1031d7fc5d94a89f5412dd7142fdf` ("Pin Cosmic 2.0 Milestone 7 read-only review and evidence scope"), whose parent is the candidate `fc2858d`. The assignment directory contained only `ASSIGNMENT.md` (blob `ec1cb5caa493e76c0418d0656a8b9901a7b51ac7`), unchanged by this review.

## 2. Independent execution record (this environment)

| Check | Result |
|---|---|
| 24 M5 gathering benchmark cases (4 destinations × MIN/BTN/FSH × GP 500/800) run in Node against candidate `src/gathering.js` + pinned data | **All 24 reproduced.** Internal budget cross-check (app selection vs independent sort by remaining-then-cost) passed on every row. `#468` correctly range-only (ordinary 12–113, large 3–3, no GP effect). FSH picks Double Hook at 500 GP / Triple Hook at 800 GP; land rows remaining 1 (500 GP) / 0 (800 GP); every cost respects the 100 GP reserve. Values match the CI browser assertions exactly. |
| `checkBudgets` assertions (landBudget edge cases, bestSpend, rotationCache reuse/LRU/12-entry limit) | **Passed** (executed as part of the benchmark harness). |
| Evaluation-audit fixture groups (`cosmic/tests/evaluation-audit.test.js` against `cosmic/tools/evaluation-audit.js`) | **8/8 groups passed** in Node, matching the "8 audit fixture groups" CI claim. |
| Save-model probe suite written independently for this review (18 checks against `cosmic/src/profiles.js` via its exported API): 8-active limit, 50-record limit, archive/restore guards, v1/v3/v4→v5 migration, availability validated against exact mission/job pairs, stale-write refusal, blocked-storage refusal with explicit-import recovery, setItem denial, backup round trip, malformed/future-save rejection, batch/copy stats, invalid stats, character switching isolation, duplicate names, context validation, Lodestone validation | **18/18 passed.** |
| Staging tool (`cosmic/tools/stage-site.js`) exercised with synthetic inputs: 8 staged files, manifest (scope `./`, standalone display, 2 icons), return nav, download link, cc-panel injection, deferred `save.js`/`shared.js`, standalone file copied byte-unchanged, deterministic SHA-256 sw cache key, scope-relative URLs, query stripping, scope→index rewrite, missing homepage link refused | **All passed.** |
| Data verification: 475 gathering missions, unique IDs, planet bounds (sinus-ardorum 361–544 ×160, phaenna 881–1039 ×135, oizys 1264–1369 ×90, auxesia 1594–1699 ×90, zero bound violations), jobs MIN 159 / BTN 159 / FSH 157 | **Verified.** Provenance pinned to xivapi/ffxiv-datamining `44948e4cda5846eab0baa9872122a888fcc4f1b1` with per-sheet blob SHAs in `cosmic/data/gathering.json` and `fisher.json`. |
| Crafting catalog constants: 143 material names in `cosmic/build.js`; 1,584-recipe and 1,240-mission counts enforced by build/test code; 1,699 distinct identity union asserted by the browser test | **Source-verified** (the counts are enforced by `build.js` L74, `gathering.js` `validate()` "Crafting count changed" and runtime test `counts [1240,475,1699]`); not independently re-executed because `crafting/data/cosmic-db.json` could not be transferred (see Limitations). |
| Syntax check of all 20 cosmic source/test/tool files (`node --check` + Function-parse of browser scripts) | **All pass.** |
| C16 fix verification: companion link present in both `tracker/command-center/src/index.html` L74 and built `site/index.html` L72; `site/sw.js` BUILD key `5ac581dc61f3`; `stage-site.js` L13 now refuses to stage when the link is missing and no longer rewrites the shell after build | **Verified at the pinned commit.** |

## 3. CI inspection (runs 50502927204 and 50502929525)

Both runs were inspected through the authenticated GitHub API, not status badges:

- **Run 50502927204** ("Cosmic Companion development tests" #131, head `fc2858d`): job `cosmic` (155830046959) success 15:08:32–15:11:53Z; job `verify-archives` (155831208162) success 15:12:00–15:12:03Z. The `verify-archives` job logic (reviewed in `.github/workflows/cosmic-companion.yml`) requires: exactly one unexpired `cosmic-companion-<sha>` and one `cosmic-evidence-<sha>` artifact for this run and commit; downloaded ZIP SHA-256 equal to GitHub's artifact digest; no duplicate/damaged members; companion ZIP containing exactly `eveniunt-cosmic.html`; evidence `commit.txt` equal to the candidate SHA; `sha256.txt` equal to the extracted HTML digest; build size line matching HTML byte length; and TAP counts with `tests == pass > 0` and zero fail/cancelled/skipped/todo. Skipped tests cannot count as passes under this gate.
- **Run 50502929525** ("Checks" #569, head `fc2858d`): job `checks` (155830054346) success 15:08:21–16:11:18Z, one warning (Node.js 20 deprecation notice from a third-party action). This is the combined regression run the PR cites as 251/251 including C16.
- The source contains 115 `check()` portable groups plus 2 summary assertions = the claimed 117 portable groups, and exactly 68 `test()` blocks in `runtime.test.js` = the claimed 68 browser/Wasm tests. The claims are structurally consistent with the pinned source and with the workflow's own enforcement.
- **Not independently reproduced:** the artifact ZIPs could not be downloaded and re-hashed by this reviewer (GitHub artifact downloads and step logs require an authenticated session this toolset does not expose). Archive integrity is therefore confirmed only through the green `verify-archives` job plus workflow-code review, not through independent hashing.

## 4. Findings

**No material defect found.** Minor observations, none blocking:

1. **[Low/observation] Hosted offline cache excludes the standalone download.** `cosmic/tools/stage-site.js` L26–27 caches `index.html`, `save.js`, `shared.js`, the manifest and both icons, but not `eveniunt-cosmic.html`, while the hosted nav offers that file as a download (`stage-site.js` L17). A user who first visits the hosted page offline cannot fetch the standalone copy (the hosted app itself is cached and works offline). Design choice, not data loss; disposition: owner decision, no change required for acceptance.
2. **[Low/cosmetic] Raw JSON.parse error text on malformed backup import.** `cosmic/src/profiles.js` `decode()` (L186) wraps only the size/type check; invalid JSON surfaces the browser's raw `SyntaxError` message instead of the friendlier "Cosmic save is too large or invalid." The save is still refused (fail-closed), and the UI shows the message via the existing catch. Cosmetic only.
3. **[Information] M5 benchmarks are fixed-input sensitivity and replay checks.** The gather benchmarks vary only synthetic GP/reserve inputs against pinned mission data, and the craft benchmark's `solveMs` measures solver response to input changes on one CI machine. They do not measure live gameplay reliability, end-to-end latency, or cross-machine speedup. The checkpoint and PR body state this explicitly ("modeled results", "no measured live gain or cross-machine speedup"); the claim and the evidence match.

## 5. Milestone coverage against the original 2.0 baseline

Compared with `e2eee2a` (original 2.0 baseline) via the branch history, checkpoint record and pinned source:

- **M1 (appearance/theme parity):** THEMES, Atelier single-theme import/export, malformed-appearance recovery, custom-boundary contrast and keyboard containment all present (`src/companion.html` L627/L712/L750; runtime tests "V2 reciprocal Atelier interchange…" and "V2 custom boundary colors…"). Covered.
- **M2 (searchable selectors, typed identities):** `CosmicSearch` inline module with typed mission/recipe/item/fish/location matching, bare-numeric partial native-value match (the historical `3820`→`38200` regression is guarded by both the match logic at `src/companion.html` L499–L508 and the regression test), eligibility gates and unknown-unlock filters. Covered.
- **M3 (central stats, roster, migration):** central editor, compatible-job batch saves, cross-character copy, 8-active/50-record roster with archive/restore, v1–v4 migration, contexts, Lodestone reference, Atelier import with stale-read and delayed-lock guards. Covered and independently probed (18/18).
- **M4 (patch reconciliation):** `cosmic/data/patch-reconciliation.json` (94 sheets, 92 unchanged, Action+Item changed, 7.57h1→7.58h1), `tools/patch-reconciliation.js` drift checker, PATCH-MAINTENANCE.md with #1698 guidance and corrected source dates. Covered (fixture-audit groups re-executed; full `verify()` needs the unavailable `cosmic-db.json`).
- **M5 (benchmarks):** `rotationCache` (`src/core.js` L129–145, 12-entry LRU, reuse only successful rotations), `refine` (L147–179, disjoint 256-trial pilot at seeds 21,000+, confirmation on the original 3,000 seeds 9,000–11,999, legal-rotation/duration/card guards), `bestSpend`/`landBudget` (`src/gathering.js` L7401–L7415). All 24 gathering cases independently reproduced. Covered at source level; the 6 crafting cases are CI-verified only (Wasm not executable here).
- **M6 (hosting):** `stage-site.js`, `shared.js` guarded transfers (identity/Lodestone checks at `src/shared.js` L50, L53, L66; revision and snapshot guards at L54–L56; `cosmic-previous-<id>` backup at L58), `hosted.js` subpath/offline/transfer test, `pages.yml` staging steps, and the C16 correction in `fc2858d` itself. Covered at source/staging level; browser execution CI-verified only.

Historical review findings reconciliation: M1 single-theme export, malformed-JSON recovery and low-contrast accents; M2 Fisher locator ambiguity and the bare-numeric regression; M3 stale file-read replacement and delayed-confirmation bytes; M4 #1698 dates; M6 C16 shell mutation — each has both a code change and a pinned regression test in the candidate, verified in the fetched source.

Unreachable UI / unsupported observations / unavailable game data / demonstrated errors are consistently distinguished in the UI text and docs: availability filters return no invented classifications; gathering stat gates are explicitly unknown; Material Miracle is not simulated; collectability-to-reduction yields and Master reward conversions remain unset; the historical CI failures (d988fac browser failures, I79/I81 locator collisions, C16) are demonstrated errors with fixes pinned by tests, and the current candidate's runs are green.

## 6. Limitations (checks not executed by this reviewer)

1. `npm ci --ignore-scripts` and the pinned Playwright Chromium install: **blocked** (sandbox forbids package installation; no browser available).
2. `node cosmic/build.js`: **blocked** — requires the pinned 9,134,805-byte `crafting/atelier/dist/eveniunt-atelier.html` (blob `06352a75…`) and 2,859,653-byte `crafting/data/cosmic-db.json` (blob `a5d79453…`); the available GitHub transfer path caps at ~1 MB per file and the sandbox has no direct network access. A locally present atelier HTML on the reviewer's machine is an older, unpinned version (8,982,584 bytes) and was not used.
3. `node cosmic/tests/core.test.js` (full portable suite): **blocked** by the same two pinned inputs.
4. `node --test cosmic/tests/runtime.test.js` (68 browser/Wasm tests, including the 6 crafting benchmark cases and the M6 hosted test): **blocked** (no Playwright/Chromium; no built dist).
5. Artifact ZIP downloads, independent SHA-256 re-hashing and step-log reading for runs 50502927204 / 50502929525: **blocked** (authenticated-only endpoints not exposed by the available toolset).
6. Live GitHub Pages hosting, physical-device, Safari and live gameplay validation: **not executed** (READ_ONLY review; never claimed by the candidate). C26b real push delivery remains unavailable in automated environments per `docs/STATE.md`, as the PR discloses.

## 7. Residual risks

- Browser/Wasm behavior, the 6 crafting benchmark cases, theme parity in a real browser, offline service-worker behavior in a real browser, and archive byte integrity rest on the green exact-candidate CI (whose enforcement code was reviewed and is strict) rather than on this reviewer's own execution.
- The 1,240/1,584 crafting catalog counts are enforced by the candidate's own build/test code and asserted by its browser tests, but were not re-derived from `cosmic-db.json` here.
- Modeled expert results (e.g. #38200 at 750/770 CP: 19,710/20,570 Normal quality, 731/1,429 of 3,000 seeded trials reaching target) are simulation outputs; no live reliability claim is made or verified.

## 8. Publication

`REPORT.md` and `STATUS.json` published as one commit on `cosmic-review/ASG-20261219-cosmic-v2-m7-vibe-work-001` on top of assignment head `9850fec`, exactly two changed paths, no other writes. Result commit, parent and paths verified after push and recorded in STATUS.json.
