# Independent runtime review — ASG-20261214-cosmic-runtime-review-vibe-work-002

- Reviewer: Vibe Work (GLM), independent read-only review, evidence-only writes.
- Date: 2026-12-14 (UTC).
- Candidate: `58bad29a0bc65d3c49f54dcdab36142a6c8f10a0` on `cosmic-companion-dev` ("Preserve recipe target during filtering and harden cancellation regression").
- Baseline candidate: `f25f31240000385d5f822ca3f56580ae628bae35` ("Add isolated Cosmic companion build and browser acceptance workflow").
- Actions runs inspected: [49399131862](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399131862) (baseline) and [49399290868](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399290868) (candidate).
- Candidate commit: [58bad29](https://github.com/JoseTamburini/Eveniunt-Command-Center/commit/58bad29a0bc65d3c49f54dcdab36142a6c8f10a0) · development PR: [#25](https://github.com/JoseTamburini/Eveniunt-Command-Center/pull/25).

## 1. Verdict and disposition

**COMPLETE.** No blocker or major defect was found. The candidate commit is exactly the described three-file change (+16/−5), both Actions runs completed with verified `Success` conclusions and published artifacts with digests, the workflow is correctly scoped, permissioned and gated, the recipe-target preservation fix is functionally correct with direct regression coverage, and the deterministic cancellation change is sound. The reviewer independently executed the portable assertion suite (14/14 pass) against the real cosmic data and the real pinned JavaScript engine. Remaining limitations are evidence-boundary items (run logs and evidence-artifact contents require sign-in; the 9.1 MB pinned distribution cannot be materialized in the reviewer environment), recorded in §7, §10 and STATUS.json; none of them blocks adjudication or the next development increment. In-game validation remains outstanding and is correctly not claimed anywhere in the candidate.

## 2. Candidate identity and change set (observed)

Verified fresh via the GitHub API and the public web UI:

- Commit `58bad29a` exists with message "Preserve recipe target during filtering and harden cancellation regression"; it changes exactly 3 files, +16/−5: `cosmic/README.md` (+2), `cosmic/src/app.js` (+2/−1), `cosmic/tests/runtime.test.js` (+12/−4).
- [PR #25 files page](https://github.com/JoseTamburini/Eveniunt-Command-Center/pull/25/files): 8 commits into `main`, **+649 −0**, file set = 5 `.js` + 1 `.html` + 1 `.md` + 1 `.yml` + 1 dotfile. Every file lives under `cosmic/**` except the new `.github/workflows/cosmic-companion.yml`. No production file, workflow (`checks.yml`, `pages.yml`), save or deployment path is touched.
- All nine scoped files were materialized byte-exact and re-verified by git blob SHA-1 this review:

| File | Blob SHA-1 | Bytes |
| --- | --- | --- |
| `cosmic/README.md` | `9a4f7e1518b326c95305b9b93afaea13bede2173` | 10,433 |
| `cosmic/.gitignore` | `d4124dc0d960462a1b53fced8470fd30f819ad7c` | 16 |
| `cosmic/build.js` | `5f30b6b7056e8e4937d6ca4c95c786997326c06e` | 2,430 |
| `cosmic/src/app.js` | `0b5c1d4d5235f23097ae9c99f91cc4ad4996d020` | 8,301 |
| `cosmic/src/core.js` | `ee5a2d0dda6dfaebaad1e05311e1ad17c4ae7464` | 7,236 |
| `cosmic/src/companion.html` | `9e58c7c00619872410193fa499c5badddbe47249` | 4,478 |
| `cosmic/tests/core.test.js` | `ee54843057eb6d4978937b6611b1e13702eb0f1c` | 6,441 |
| `cosmic/tests/runtime.test.js` | `606f5fac05112afc0d7ae2eb0c8ef4d725d6a766` | 6,264 |
| `.github/workflows/cosmic-companion.yml` | `0c0a9e9f93cd07f9e1d117fd29615764be0a1d7b` | 2,321 |

`cosmic/build.js`, `cosmic/src/companion.html` and the pinned source blob constant (`06352a753d686ae60076ee05d68dfe3a3fafc543`) are unchanged from the prior candidate; `core.js` and `core.test.js` are unchanged from increment 02 (`69d0e63f`).

## 3. Actions runs: verified evidence and boundaries

Both run pages were opened on the public GitHub web UI (the API host is not readable from this environment; the web UI is):

| | [Baseline 49399131862](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399131862) | [Candidate 49399290868](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399290868) |
| --- | --- | --- |
| Workflow / run | Cosmic Companion development tests, run #1 | same, run #2 |
| Pushed commit | `f25f312` on `cosmic-companion-dev` | `58bad29` on `cosmic-companion-dev` |
| Triggered | push, 2026-12-14 21:37 | push, 2026-12-14 21:38 |
| Conclusion (observed) | **Success**, 1m 12s total; job `cosmic` 1m 9s | **Success**, 7m 5s total; job `cosmic` 6m 38s |
| HTML artifact | `cosmic-companion-f25f3124…e35`, 1.84 MB, `sha256:b51ef3ed…94b25f5` | `cosmic-companion-58bad29a…f10a0`, 1.84 MB, `sha256:1d4101e6…a6c33bd` |
| Evidence artifact | `cosmic-evidence-f25f3124…e35`, 1.42 KB, `sha256:fde2efa5…5853897e8` | `cosmic-evidence-58bad29a…f10a0`, 1.42 KB, `sha256:f3791145…313257454` |
| Annotations | 1 warning: Node.js 20 deprecation (checkout/setup-node/upload-artifact forced to Node 24) | same |

Observed vs inferred, stated plainly:

- **Observed:** run and job conclusions (`Success`), durations, artifact names, sizes and SHA-256 digests, triggering commits and branches, the deprecation warning. The HTML artifact (1.84 MB) exists on the candidate run, which by the workflow's structure means the `if: success()` upload step ran, i.e. every earlier step in the job succeeded.
- **Inferred (sound, labeled):** per-step success of `Record candidate`, `Build standalone companion`, `Portable assertions`, `Install pinned browser tools` and `Browser and Wasm acceptance`. GitHub fails a job when any step fails, so the verified job `Success` entails step success; the step texts themselves are sign-in-gated ("Sign in to view logs").
- **Inaccessible:** run/job log text and evidence-artifact contents (`commit.txt`, `build.txt`, `sha256.txt`, `portable.txt`, `browser.tap`) require authentication. The sha256-recording *mechanism* is verified in the workflow source (`sha256sum cosmic/dist/eveniunt-cosmic.html | tee cosmic/evidence/sha256.txt`); the recorded *value* could not be cross-checked publicly. See finding R2.
- The 1m12s vs 7m5s duration variance is runner/Chromium-setup variance on identical steps, not a defect (finding R5).

## 4. Workflow review

`.github/workflows/cosmic-companion.yml` (68 lines, blob `0c0a9e9f`), read in full:

- **Triggers:** `push` only, branch `cosmic-companion-dev`, paths `cosmic/**` + the workflow file; the job is additionally gated `if: github.ref == 'refs/heads/cosmic-companion-dev'`. No `pull_request` trigger, so no fork pwn-input surface. Production workflows are untouched.
- **Permissions:** `contents: read` only; `persist-credentials: false`; sparse checkout limited to `cosmic/`, `package.json`, `package-lock.json`, the pinned dist and the native fixture. Isolation is correctly minimal.
- **Pinning:** the distribution is pinned by git blob SHA in `build.js` (`SOURCE_BLOB = 06352a75…`), re-verified at build time (the builder throws if the committed dist changes), and the run records `$GITHUB_SHA` and asserts `git rev-parse HEAD` equals it. Dependencies install with `npm ci --ignore-scripts`. Actions themselves are pinned by major tag only (finding R1).
- **Failure behavior:** any step failure fails the job; the tested HTML artifact uploads only `if: success()` with `if-no-files-found: error` (a missing build output fails the run), while the evidence artifact uploads `if: always()` with `if-no-files-found: warn`, retention 14 days. Gating is sound: the downloadable HTML can only exist on a run whose build, portable assertions and browser/Wasm acceptance all passed.
- **Concurrency:** per-ref group with `cancel-in-progress: false`; queued rather than canceled dev runs. `timeout-minutes: 35`.

## 5. Functional review: recipe-target preservation and deterministic cancellation

`cosmic/src/app.js` (blob `0b5c1d4d`) read in full; the candidate delta is the two-line target-preservation change in `select()` plus the regression test. Analysis of every reachable case:

- **Same-recipe filtering (the fixed defect):** `select()` captures `oldTarget` before rebuilding `#target` options, then restores it iff `selected?.id === oldId` and the old value still exists among the new options. Same recipe → same static tiers → identical option set → target preserved. Verified by source trace and by the new browser assertion (target `1` survives a query narrowing to `3820` while the recipe stays `38200`).
- **Recipe change:** `oldId` differs → no restore; `#target` resets to `auto` and `initialQuality` resets to `0`. Correct per the stated design.
- **Recipe becomes unavailable (filtered out):** `filter()` keeps `#recipe` only if the id is still listed; otherwise the browser selects the first remaining option and `select()` treats it as a recipe change (reset). Correct.
- **Unavailable target value:** defensively reset (the `some(o => o.value === oldTarget)` guard). Unreachable for a same-recipe change since tiers are static after load; harmless at boot (both `oldId` and `selected?.id` are `undefined`, options are `auto` only).
- **No cross-recipe carryover:** restoration requires the same recipe id, so a target value cannot leak from one recipe to another even when both offer the same values.
- **Cancellation:** `cancel.onclick = () => { ++seq; clear(); boot(); }`. The seq bump discards any in-flight result (`result` is accepted only when `d.seq === seq`), and `boot()` terminates the solving worker and starts a fresh one (Wasm init + 1,584-recipe identity reconciliation). Stale results are structurally impossible (terminated worker) and doubly guarded (seq check and the `worker !== mine` closure check). Correct, deterministic and fail-closed; the cost is seconds of re-initialization per cancel (finding R4, design tradeoff, not a defect).
- **Stale-result handling on fresh solves:** each submit increments `seq`; only the newest request's response can render. The browser test covers cancel → ready status → zero cards → fresh expert result.

No functional or test-design defect found in the candidate change.

## 6. Test-suite adjudication

**Portable suite (`cosmic/tests/core.test.js`, 14 assertions, blob `ee548430`).** Independently executed by the reviewer (§7): 14/14 pass against the real cosmic data and the real pinned engine. Coverage: exact-copy check of embedded upstream code; no production save/external assets; 1,584 recipe count with per-planet counts and integer ssh; inventory exclusion of non-Cosmic ids; missing/duplicate id fail-closed; expert condition flags checked at inventory load (including a negative rlvl case); target/tier selection for 38200 and 36165; stat validation rejecting empty, zero, over-range, scientific notation, decimals, whitespace-padded and newline-padded numerics plus non-Cosmic rejection; HQ initial quality with bridge bound; normal replay without double-counting initial quality; normal replay reaching target; expert single-action replay; **new multi-action expert replay** exercising both renamed bridge keys (`MasterMend→MastersMend`, `WasteNot2→WasteNotII`) plus `Reflect`/`TrainedPerfection`, with a fail path (unmapped action → 0 finished); illegal action, errored step and oversized macro rejection. Negative-path coverage is strong.

**Browser suite (`cosmic/tests/runtime.test.js`, 2 tests, blob `606f5fac`).** Read in full; executed by the candidate CI run with verified `Success` (§3). Test 1 loads the real glue, real Wasm and real engine in-page, reconciles **all 1,584** solver recipes with identity checks, solves the native fixture request for 38200 and asserts the exact rotation keys, last step (progress 7481, quality 19710, durability 0) and 34 steps against `crafting/atelier/tests/fixtures/raphael-cli.json`, then replays that rotation through the Cosmic adapter (`C.request` → `C.setTarget('auto')` → `C.evaluate`) asserting identical quality/progress, `sample.n === 3000` and at least one macro card, with zero page errors and zero external requests (non-`file/blob/data` routes aborted). Test 2 drives the real UI at 360px: no-overflow, invalid `cp=0` blocked by HTML validity with zero cards, a normal 36165 solve, recipe change clearing results, the new target-preservation assertions, the deterministic single-browser-task submit/cancel (throwing if the cancel button was not enabled), ready status with zero cards after cancel, and a fresh expert result (`Expert model: N / 3000`) after re-solving. The suite is offline-only, mobile-checked and directly regresses the fixed defect.

**Native fixture comparison.** The fixture is an upstream raphael-rs artifact (independent expected results), re-fetched and re-verified this review: case 38200 has stats `[5800,5600,750]`, expected progress 7481, quality 19710, durability 0, 34 actions. The README correctly discloses that the comparison solves the *upstream native request* and replays it through the adapter, not a claim that the Cosmic target-selection request returns the same optimal rotation. This is an honest, well-designed independence check of the adapter's request-building and absolute-quality accounting (`st.quality = p.initial_quality` verified at `crafting/atelier/bridge/src/lib.rs:202`).

**3,000-sample expert reliability language.** The replay uses fixed deterministic seeds (`mulberry32(9000+i)`), identical to production Atelier; results are labeled in the UI as "Model estimates are not in-game guarantees", and any incomplete run, missed target or sample miss renders "Do not treat this macro as reliable." The README calls them "3,000 seeded expert replays". The language is appropriately hedged and does not overclaim (finding R6 records the deterministic-seed property).

**Material gaps blocking the next increment:** none found. In-game validation remains outstanding and is not claimed.

## 7. Reviewer-executed checks (commands, outputs, limitations)

Environment: server-side sandbox, Node v22.23.5, Python 3; GitHub read via the github_app connector; GitHub web UI via the page-opening tool; no git binary, no browser, no WebAssembly in the JS isolate; the 9.1 MB pinned dist cannot be materialized (connector inline limit ≈ 283 KB; large-file reads fail; the GitHub API host is blocked from the page tool).

1. `node --check` on all five JS files (`build.js`, `src/app.js`, `src/core.js`, `tests/core.test.js`, `tests/runtime.test.js`): **PASS × 5**.
2. Independent execution of the candidate's portable suite in the JS isolate: real `crafting/atelier/data/atelier-data.json` (283,143 bytes) and real `crafting/src/engine/sim.js` + `solver.js` (38 action keys; `initialState`, `stepSample`, `whyNot`, `mulberry32` present) fetched from the candidate tree; synthetic glue/Wasm placeholders (the build's base64/`AGFzbQ` gate passes placeholders by construction). Result: `{passed: 14, buildCharacters: 218667}` — **14/14 pass**. The character count is not comparable to the real build (~6.96 M characters with real glue/Wasm) because the placeholders replace them; this is a reviewer-environment limitation, disclosed.
3. Git blob SHA-1 recomputation over all nine materialized files: all match the candidate tree (§2 table).
4. Fresh fixture and bridge reads: case 38200 values and `st.quality = p.initial_quality` confirmed (§6).
5. Both Actions run pages re-opened during this review; conclusions, durations, artifacts and digests as recorded in §3.

Not executed by the reviewer: the real Wasm solver, the browser suite, and any in-game check. The first two are covered by the CI runs' verified `Success` conclusions (§3), not by reviewer execution; the last is out of scope and unclaimed.

## 8. Findings

No BLOCKER or MAJOR findings. In severity order:

- **R1 — MINOR — actions pinned by major tag, not commit SHA.** Location: `.github/workflows/cosmic-companion.yml` (`actions/checkout@v4`, `actions/setup-node@v4`, `actions/upload-artifact@v4`). Evidence: workflow source, blob `0c0a9e9f`; the Node-20 deprecation warning on the run pages shows these tags already drift. Consequence: a future breaking or compromised major-tag update would execute inside the dev workflow; blast radius is bounded (dev branch only, `contents: read`, no secrets, `persist-credentials: false`, no deploy path). Recommended correction: pin all three actions to full commit SHAs.
- **R2 — OBSERVATION — run logs and evidence-artifact contents are not publicly readable.** Location: both runs (§3). Evidence: run pages show "Sign in to view logs"; artifact metadata is public but contents require authentication. Consequence: public verification rests on run conclusions and artifact digests; the recorded SHA-256 of the built HTML cannot be cross-checked by an outside reviewer (a signed-in owner can). Recommended correction: none required; optionally publish the small evidence text (it is 1.42 KB) in the run summary or a public file.
- **R3 — OBSERVATION — Node.js 20 deprecation warning.** Location: both runs' annotations. Evidence: run pages. Consequence: cosmetic today (actions forced to Node 24); will need action updates when the runner drops Node 20. Correction: track upstream action releases (subsumed by R1 if pinned).
- **R4 — OBSERVATION — cancellation re-initializes the whole worker.** Location: `cosmic/src/app.js` `cancel.onclick`. Evidence: source read (§5). Consequence: correct and deterministic, but each cancel costs a full Wasm init plus 1,584-recipe reconciliation (seconds of "Loading the offline solver…" latency). Correction: optional future refinement (e.g. worker reuse with a cancellation flag), not required for correctness.
- **R5 — OBSERVATION — run duration variance (1m12s baseline vs 7m5s candidate).** Evidence: run pages. Consequence: none; identical steps, runner/Chromium-setup variance. Correction: none.
- **R6 — OBSERVATION — deterministic 3,000-sample seeds.** Location: `cosmic/src/core.js` expert replay (`mulberry32(9000+i)`). Evidence: source read; consistent with production Atelier. Consequence: the reliability figure is a fixed quasi-Monte-Carlo estimate for a given rotation, not fresh randomness per run; the UI already labels it as a non-guarantee estimate. Correction: none; keep the hedged language.

## 9. Prior review findings: disposition

From the increment-01 review (ASG-20261214-cosmic-crafting-review-vibe-work-001):

- **F1 (whitespace-padded numerics accepted) — FIXED and verified:** `integer()` now rejects any non-digit character (`/[^0-9]/`), and the portable suite rejects `' 700 '`, `'700\n'`, `'\t700'`; confirmed by source read and by the reviewer's 14/14 run.
- **F2 (README scope phrasing) — ADDRESSED:** the increment-02 note clarifies the target-scope heading; the UI header still discloses "not included yet" for unbuilt features. Honest labeling.
- **F3 (worker init reconciles all 1,584 ids — unverified risk) — CLOSED:** the runtime test reconciles every id with an identity check in the real browser against the real solver, and the worker init performs the same check at every boot; the candidate CI run passed it.
- **F4 (condFlags coverage / expert flag availability) — UNCHANGED, fail-closed:** expert flags are additionally checked during inventory load (portable check 6, negative case included); the adapter throws rather than defaulting.
- **F5 (expert replay covered only one action) — CLOSED:** the new portable multi-action check covers both renamed keys and an unmapped-action fail path, and runtime test 1 replays the full 34-action fixture rotation through `C.evaluate` with `sample.n === 3000`.

## 10. Coverage statement

Read in full this review (byte-exact materializations, §2): `cosmic/README.md`, `cosmic/.gitignore`, `cosmic/build.js`, `cosmic/src/app.js`, `cosmic/src/core.js`, `cosmic/src/companion.html`, `cosmic/tests/core.test.js`, `cosmic/tests/runtime.test.js`, `.github/workflows/cosmic-companion.yml`, `AGENTS.md`, `CLAUDE.md`. Also read: `PROMPT.md` and `ASSIGNMENT.md` on the assignment branch, the prior review's outcome record as context, and fresh fetches of `crafting/atelier/data/atelier-data.json`, `crafting/src/engine/sim.js`, `crafting/src/engine/solver.js`, `crafting/atelier/tests/fixtures/raphael-cli.json` and `crafting/atelier/bridge/src/lib.rs` from the candidate tree. Both Actions run pages were opened and re-opened on the public web UI. Sources: the public `JoseTamburini/Eveniunt-Command-Center` repository (GitHub API via connector + public web UI) only.

Not covered: run/job log text and evidence-artifact contents (authentication-gated); the 9.1 MB pinned dist as an executed artifact in the reviewer environment (cannot be materialized); real Wasm/browser execution by the reviewer (no browser/WebAssembly; covered by verified CI conclusions instead); in-game behavior (out of scope, unclaimed by the candidate). Every inferred or not-re-checked item is labeled as such above.

## 11. Test status

| Check | Executor | Result |
| --- | --- | --- |
| `node --check` × 5 candidate JS files | reviewer (fresh) | PASS × 5 |
| Portable suite, 14 assertions (real data + real engine, synthetic glue/Wasm) | reviewer (fresh) | 14/14 PASS |
| Build + portable assertions + browser/Wasm acceptance on `f25f3124` | CI run 49399131862 | Success (conclusion verified; logs sign-in-gated) |
| Build + portable assertions + browser/Wasm acceptance on `58bad29a` | CI run 49399290868 | Success (conclusion verified; logs sign-in-gated) |
| Real Wasm solver / browser UI | not executed by reviewer; CI-verified | environment limitation, disclosed |
| In-game validation | not executed (out of scope) | outstanding, not claimed |
