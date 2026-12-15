# Targeted independent acceptance follow-up — Cosmic Exploration Companion

- **Assignment:** ASG-20261215-cosmic-targeted-acceptance-vibe-work-005
- **Reviewer:** Vibe Work (GLM 5.3), independent acceptance reviewer; not the implementation developer
- **Exact implementation candidate:** [`e3d70610d99ef66a66cb901c54f2f28a7929d714`](https://github.com/JoseTamburini/Eveniunt-Command-Center/commit/e3d70610d99ef66a66cb901c54f2f28a7929d714) (head of `cosmic-companion-dev`, "Cosmic increment 33: strengthen canceled restore and all-job acceptance evidence", 2026-12-15T04:06:03Z)
- **Previously reviewed candidate:** `03d39c1ea3095971cf243ca42615bcfde78ae4c9` (increment 32, review 004)
- **Main baseline:** `a83d4843767e4c4a5e188c32355af30e10a85b50` (verified unchanged)
- **Development PR:** [#25](https://github.com/JoseTamburini/Eveniunt-Command-Center/pull/25) (open draft, base `main`, head = candidate)
- **Assignment package commit:** `2bb38d52d317944135d284638f0f119bf1747f10` (head of the authorized review branch; adds exactly the four package files, 60 insertions, nothing else)
- **Previous review 004 immutable publication:** `8dec5b76769ecdeaca5887e2050f9919b2d1486a` (branch head verified; 004 evidence untouched by this review)
- **Review date:** 2026-12-15
- **Verdict:** **PARTIAL** (targeted scope; see §13)

This review is READ_ONLY with respect to all implementation, source data, production functionality, workflows and existing review evidence. Publication is confined to `REPORT.md`, `STATUS.json` and the `evidence/` directory of this assignment on branch `cosmic-review/ASG-20261215-cosmic-targeted-acceptance-vibe-work-005`. Assignment 004, its branch and its evidence were not modified. No merge, deployment, PR approval or release declaration.

---

## 1. Repository, candidate, package and previous-review verification (independently verified)

All verified through the GitHub API and byte-exact file retrieval at the pinned SHAs:

- `cosmic-companion-dev` head = candidate `e3d7061`; `main` head = `a83d484` (unchanged). PR #25: open, draft, base `main` at `a83d484`, head `e3d7061`, 43 commits, 16 changed files.
- Authorized review branch head = package commit `2bb38d52`; its diff adds exactly `ASSIGNMENT.md`, `PROMPT.md`, `DEVELOPER-EVIDENCE.md`, `STATUS.json` (60 insertions, no other paths). All four were read in full.
- Review 004's branch head = `8dec5b76`, matching the immutable publication SHA named in this assignment's package. 004's `REPORT.md`, `STATUS.json` and evidence (`ADV-TESTS.md`, `lib.js`, `profiles-adv.test.js`, plus structure scans of `core-adv.test.js` and `gathering-adv.test.js`) were read at that commit.
- Exact delta `03d39c1 → e3d7061`: exactly two commits, `ed31fa4` ("adjudicate independent review and expand accessibility checks": `cosmic/README.md` +9, `cosmic/tests/runtime.test.js` +50/−2) and `e3d7061` (`cosmic/README.md` +5, `cosmic/tests/core.test.js` +21, `cosmic/tests/runtime.test.js` +14/−2). No `cosmic/src/**`, `cosmic/data/**`, `cosmic/build.js`, workflow or non-Cosmic path changed. The developer's delta claim is verified.
- Developer adjudication ([PR #25 comment 7722987298](https://github.com/JoseTamburini/Eveniunt-Command-Center/pull/25#issuecomment-7722987298)) and the increment 33 README checkpoint (read via the two commits' patches) were read in full.

## 2. The D25 asynchronous harness defect: diagnosis, reproduction, correction (independently executed)

**Diagnosis.** In 004's `evidence/profiles-adv.test.js`, `withGlobals` installs mocked globals and restores them in a synchronous `finally`. Every D-check from D20 to D26 is an `async` callback passed to `withGlobals`; the first `await` inside such a test suspends the callback, the `finally` restores the real Node globals immediately, and everything after that point in the test body runs against the restored globals. `profiles.js#mount` reads `root.localStorage` once at mount time (captured), but reads `root.navigator` and `root.confirm` lazily at operation time. In D25 the first suspension is the `await` on the create handler, so both import clicks ran after restoration.

**Reproduction (reviewer-executed, byte-exact candidate code).** Check T1 of [`evidence/targeted-restore.test.js`](evidence/targeted-restore.test.js) re-runs the exact 004 D25 pattern with the original synchronous-finally harness against the byte-exact candidate `profiles.js`, with call counters added. Observed:

- The "canceled" import made **zero** `confirm` calls. The import handler threw on the restored global (`root.confirm` does not exist in Node), was caught, and reported `Import refused: root.confirm is not a function`. The persisted bytes were unchanged because the operation crashed before touching them, so 004's assertion `api.active().name === 'Original'` passed **vacuously**.
- The "accepted" import then ran with the test's own `globalThis.confirm = () => true` assignment and, because the restored Node `navigator` has no `locks` property, took the lock-free fallback path: **one** lock request in total (the create), zero for the restore.

This reproduces, independently and exactly, what the developer reported in the increment 33 checkpoint. 004's D25 was a false pass: it exercised no confirmation dialog on the cancel path and no Web Locks on the restore path.

**Correction.** [`evidence/lib-corrected.js`](evidence/lib-corrected.js) replaces the harness: `withGlobals` is `async` and awaits the callback before restoring (restoration still runs in `finally`, so rejections restore too); async checks execute strictly serially; any failure forces exit code 1; unhandled rejections fail the run. [`evidence/harness-selftest.js`](evidence/harness-selftest.js) proves the failure semantics: one passing check plus one deliberately failing check exits 1 (recorded in [`evidence/OUTPUTS.md`](evidence/OUTPUTS.md)).

**Genuine re-verification (reviewer-executed).** With the corrected harness, against the byte-exact candidate module and a distinct backup (two characters, stats, relic and mission records):

- **T2, canceled restore:** exactly one confirmation dialog, genuinely answered "no"; no lock request for the canceled import; persisted bytes byte-identical before and after; active character and status unchanged (a cancel is silent: no error is reported).
- **T3, accepted restore:** a second genuine dialog; the restore goes through Web Locks (create + restore = 2 requests, 2 grants, lock name = save key); persisted bytes become exactly the backup's compact JSON; the backup's own active character is restored as active; status `Cosmic backup imported.`; an independent fresh `store()` over the same bytes reads the restored save back deep-equal, including stats, relic and mission records.
- **T4, negative control (missing confirmation):** with no `confirm` function installed at all, the import fails closed (refused and surfaced), bytes unchanged. A hypothetical app change that skipped confirmation would change the bytes and fail this class of check.
- **T5, negative control (bypassed locking):** with the lock unavailable during an accepted import, the restore is refused (`Not saved: Another page is saving. Try again or reload.`), bytes and active character unchanged; and T3's lock-count assertion (2 requests) detects a silent lock bypass in the happy path.

No product defect was found: the candidate's cancel/confirm/lock/restore behavior is correct under genuine test conditions. The defect was in the 004 reviewer harness, and its evidence remains immutable by design.

## 3. D20–D27 reassessment (which prior checks were genuine)

- **D20, D21, D22, D23, D24, D26 — genuine, now re-verified under the corrected harness (T6a–T6f).** Although these checks ran partially after global restoration, every operation that executed after restoration used only captured references: the storage object is captured at `mount()` time, the DOM elements belong to the fake document, and the busy flag lives in the closure. Tracing each check plus instrumented re-execution confirms the original outcomes with the expected lock counts (D20: 1 request/1 granted; D21: 1/0, write refused; D22: SecurityError fallback write; D23: refused; D24: busy serialization, the refused second attempt never reaches the lock; D26: export refused during the in-flight save, then succeeds).
- **D25 — false pass**, per §2. This is the only false positive in the 004 suite.
- **D27 — synchronous**, unaffected by the async defect; re-verified (T6g).
- **gathering-adv (28 checks) and core-adv (8 checks):** verified by direct source inspection at `8dec5b76` to contain zero `async`/`await` constructs and no global mocking; they are unaffected by the harness defect.

**Correction to 004's coverage claim:** the recorded "63 of 63 assertions passed" should be read as **62 genuine passes plus 1 vacuous pass (D25)**. The behavior D25 claimed to verify is now genuinely verified by this review (§2).

## 4. All eleven jobs (independently executed; corrects 004's D8 claim)

004's D8 exercised only CRP and MIN stat shapes, while the 004 report claimed "stats validation per job (all 11 jobs)". That claim was overstated. [`evidence/all-jobs.test.js`](evidence/all-jobs.test.js) closes the gap on the exact candidate, all passing:

- **J1, per-job field semantics for all eleven jobs** (CRP BSM ARM GSM LTW WVR ALC CUL MIN BTN FSH): each job accepts exactly its own valid shape (craft: level/craftsmanship/control/cp + four booleans; gather: level/gathering/perception/gp) and rejects the other family's fields, extra fields, missing fields, non-boolean flags and negative GP; unknown jobs throw.
- **J2, two characters with distinguishable valid job-specific records:** all eleven jobs' stats and relic records saved per character with distinct values; no cross-job leakage (each job's record is exactly its own), no cross-character leakage (each character's eleven-job set is intact after switching), mission records isolated.
- **J3, persistence and reload:** every job's data is present in the raw persisted bytes; a fresh `store()` over the same bytes reads everything back identically.
- **J4, backup restoration and unknown-versus-zero:** export/import round trip restores all eleven jobs exactly; unknown (`null`) stays unknown and zero yields full remaining through the round trip, verified per job through `relicProgress` (known values subtracted from the next stage's targets).
- **J5, mount()-level UI paths:** the gather editor saves MIN then BTN through the real element handlers without leakage, and `api.saveCraft('CRP', …)` writes craft stats; four lock requests, four grants.

**Data provenance, explicitly distinguished:** `profiles.js` is the byte-exact candidate module (git blob `fa51711d30f9c1161c4bbeefd26ab442329cffc2`, re-verified immediately before execution by [`evidence/verify-inputs.sh`](evidence/verify-inputs.sh)); `gathering.json` and `fisher.json` are the real pinned candidate data (blobs `e7db8a2b…`, `8bcd2f3a…`, verified). The crafting inventory is synthetic with the true ID partition (1,699 − 475 + 16 = 1,240), as in 004, because the real 2.9 MB `cosmic-db.json` is not transportable through this reviewer's tools. The two characters are synthetic fixtures. The tested behaviors (save semantics, isolation, locks, dialogs, restore) are catalog-content-independent; catalog-dependent validation remains covered by 004's real-data gathering suite and by CI.

## 5. Build-input identity and the extracted-HTML question

Every input to `cosmic/build.js` is git-blob-identical between the previously reviewed candidate and the exact candidate:

| Build input | Blob SHA-1 (both candidates) |
| --- | --- |
| `crafting/atelier/dist/eveniunt-atelier.html` (9,134,805 B) | `06352a753d686ae60076ee05d68dfe3a3fafc543` (= `SOURCE_BLOB`) |
| `crafting/data/cosmic-db.json` (2,859,653 B) | `a5d7945311e9bb843674d9218fbd9c275f9a4f78` (= `MISSION_BLOB`) |
| `cosmic/data/gathering.json` (712,406 B) | `e7db8a2b640d18618720685c74194b370aac7846` (= `GATHER_BLOB`) |
| `cosmic/data/fisher.json` (32,055 B) | `8bcd2f3a83ff912302932c005c7aa52e550484f7` (= `FISHER_BLOB`) |
| `cosmic/src/{profiles,core,app,gathering}.js`, `companion.html`, `build.js` | identical at both SHAs |

`build.js` is deterministic string substitution with no timestamps or randomness. Identical inputs plus a deterministic build therefore produce a byte-identical standalone HTML at both candidates. **This independently corroborates, from verified git facts plus code reading, the developer's claim that the extracted HTML (9,225,292 bytes, SHA-256 `74a70fcf865b50cd06ceaf4b7da85fe9ba752c24aa14137fb7e89f4264617879`) is byte-identical between the two candidates.** The absolute hash value itself remains CI/developer-corroborated: this reviewer could not download the artifacts or run the build (§7), so it is not an independently recomputed figure. Identical archive sizes (2,150,073 bytes for both candidates' HTML ZIPs) are noted but, per the assignment, are not treated as proof.

## 6. Exact-candidate CI inspection (independently inspected; not executed by this reviewer)

- [Run 49460312309](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49460312309) ("Cosmic Companion development tests", run 37, push of `e3d7061`): **completed, success**. [Job 152255452526](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49460312309/job/152255452526): all steps concluded success, including "Build standalone companion", "Portable assertions", "Browser and Wasm acceptance" and both artifact uploads.
- Artifacts, verified through the public artifacts API (names, sizes, digests, run and head-SHA binding, not expired): [HTML 16841554979](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49460312309/artifacts/16841554979), 2,150,073 bytes, `sha256:c2e634adab9991320c0ecafdcc1d2cd1e539f2cb5242dc3f224c6cbf7092ed28`; [evidence 16842540416](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49460312309/artifacts/16842540416), 1,719 bytes, `sha256:2a742c35fbf219b88bd2c2cbb4734a02b665a8014df32d6c7cf0e6e42fb7f55c`. Both match the developer's claims exactly. The previously reviewed candidate's artifacts were likewise corroborated: 16839704382 (2,150,073 bytes, `sha256:176d3884…`) and 16840630199 (1,609 bytes, `sha256:f1d2f189…`), bound to run 49455842706 at head `03d39c1`.
- **Assertion counts verified in the byte-exact test sources** (not copied from claims): `core.test.js` contains exactly 61 `check(…)` calls, including the new "All eleven jobs retain distinct stats and relic observations across characters and backups"; its runner throws on the first failure, so the "Portable assertions" step's success implies all 61 passed in CI. `runtime.test.js` contains 5 direct tests plus the `for (const width of [320,360,768,1440])` loop = **9 browser/Wasm tests**, matching the claim, including the strengthened canceled/accepted restore (distinct live record so a broken cancel cannot look correct, dialog-type assertions on both paths, post-cancel export verification) and the responsive/keyboard coverage added by `ed31fa4`.
- The workflow definition was read: build → portable assertions → pinned Playwright install → browser/Wasm acceptance → artifact upload, matching the observed steps.
- **Not directly readable by this reviewer:** raw CI log text and the evidence ZIP contents (`commit.txt`, `sha256.txt`, `portable.txt`, `browser.tap`). The logs and artifact-download endpoints require authenticated access; the exact refusals are recorded in §7. The step-level conclusions above come from the public jobs API, which is authoritative for pass/fail but not for log detail.

## 7. Capability limits (exact attempts recorded)

- **Artifact ZIP download** (`…/actions/artifacts/16841554979/zip` and the other three): refused — the endpoint does not allow unauthenticated automated access. No archive bytes were obtained; no archive or extracted-HTML hash was independently computed.
- **CI job logs** (`…/actions/jobs/152255452526/logs`): same refusal.
- **`cosmic-db.json` (2.9 MB) and `eveniunt-atelier.html` (9.1 MB):** the contents connector reports "too large to display"; raw fetch truncates at ~32,793 characters; the git-blob base64 route also refused these sizes. Consequently `node cosmic/build.js` and `node cosmic/tests/core.test.js` both fail in the materialized byte-exact checkout at the missing pinned Atelier dist (`ENOENT … eveniunt-atelier.html`), and the full portable suite is CI-only for this reviewer.
- **Browser/Wasm suite:** Playwright/Chromium not installed and not installable offline; `node --test cosmic/tests/runtime.test.js` fails at `Cannot find module 'playwright'`. CI-only.
- These are the same capability classes as 004's F-007, restated for this environment with exact errors.

## 8. General Checks run 49460318607

[Run 49460318607](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49460318607) ("Checks", pull_request event, head `e3d7061`, job 152255513838) was **still `in_progress` at this reviewer's final observation, 2026-12-15T04:24:55Z, taken immediately before publication** (queried repeatedly from 04:16Z). Completed steps: checkout, setup-node, install check tools, "Built copies are up to date", unit tests, tuning re-derivation — all success. "Browser tests (Tracker, Atelier, Cosmic guides)" was running (since 04:10:09Z); "Command Center checks" and "Keep the check evidence" were pending. Per the assignment, this is reported as pending with the last observation; no conclusion is inferred and no earlier run is substituted. The final observation is recorded in `STATUS.json`.

## 9. Reassessment of assignment 004 findings

- **F-001 (stale PR body) — still open.** The PR #25 body still names `3528bef…` as "Current candidate" (verified 2026-12-15). Required before merge; the developer's adjudication comment partially supersedes it but the body itself remains stale.
- **F-002 (viewport/keyboard coverage) — code-level fix verified, with CI execution.** The four responsive/keyboard tests at 320/360/768/1440 px are present in the byte-exact `runtime.test.js` (keyboard traversal to anchors, focus-visible ring assertions, expansion, search, overflow checks at each width) and the CI job ran 9 browser/Wasm tests successfully. Physical-device, assistive-technology and other-browser validation remain open, as all sides disclose.
- **F-003, F-004, F-005 — unchanged.** No action required for release beyond what 004 recorded; the delta did not touch data, validation or workflows.
- **F-006 (extracted-HTML hash) — still open in this environment, strengthened.** Artifact download remains impossible here; the build-input identity proof (§5) now corroborates the byte-identity claim from verified git facts, but the hash itself stays CI/developer-corroborated.
- **F-007 (local execution) — still open** for build/portable/browser suites (§7). This review's corrected-harness execution adds independent, byte-exact coverage of the save module's restore/dialog/lock behavior and all-eleven-job semantics.
- **F-008 — superseded by §8** for the new candidate: run 49460318607 pending at last observation.

## 10. Findings of this targeted review

Severity scale: Critical/High/Medium/Low/Info. "Block" answers whether the finding should block the intended release.

### TF-001 — Low — 004 D25 was a false pass (reviewer-harness defect, confirmed by independent reproduction)
- **Affected behavior:** assignment 004's evidence, not the product. 004's D25 recorded "canceled restore leaves the save untouched, accepted restore replaces it" as a verified Web Locks/dialog behavior; in fact the cancel path exercised no dialog (the import crashed on the restored `root.confirm`) and the accept path bypassed Web Locks.
- **Evidence:** T1 reproduction with call counters ([evidence/OUTPUTS.md](evidence/OUTPUTS.md)); matches the developer's increment 33 reproduction.
- **Correction:** 004's "63 passing" reads as 62 genuine + 1 vacuous. The underlying product behavior is now genuinely verified (T2/T3) and is correct. 004's evidence remains immutable by design.
- **Block:** no (product correct; coverage claim corrected).

### TF-002 — Low — 004's all-eleven-jobs coverage claim was overstated (coverage correction, confirmed)
- 004's D8 tested CRP/MIN only; the 004 report claimed per-job validation for all 11 jobs. Closed by independent execution (§4, all passing). No product defect found.
- **Block:** no.

### TF-003 — Info — Canceled import is silent (observation, not a defect)
- After a "no" answer the import handler returns without updating the status line; the dialog itself is the only feedback. Verified in T2 (status remains `Character created.`). Design choice; noted for awareness.
- **Block:** no.

### TF-004 — Info — Artifact and CI-log access requires authentication (capability limit, recorded)
- Exact refusals in §7. Same class as F-006/F-007; keeps the extracted-HTML hash and evidence-file contents developer/CI-corroborated for this reviewer.
- **Block:** no.

**No new product defect was found within the targeted scope.** The corrected harness, the genuine restore/dialog/lock re-verification and the all-eleven-job suite all pass against the byte-exact candidate module.

## 11. Evidence classification

- **Independently executed (this reviewer, byte-exact inputs):** §2 (T1–T5), §3 (T6a–T6g), §4 (J1–J5) — 17 reviewer assertions, all passing, plus the exit-code selftest; §1 and §5 git-fact verification (blob SHAs, deltas, package ancestry).
- **Independently inspected (not executed here):** §6 CI run/job/step conclusions and artifact metadata via the public API; workflow definition; assertion counts in byte-exact test sources.
- **Developer-only evidence (corroborated where possible, not independently reproduced):** extracted-HTML hash `74a70fcf…` and byte count; evidence-ZIP contents; the developer's own artifact download/hashing; increment 33's claims (its D25 reproduction matches this reviewer's independent reproduction exactly).
- **Inference (labeled):** byte-identical HTML between candidates (from verified input identity + deterministic build); "step success ⟹ all 61 portable checks passed in CI" (from the runner's fail-hard semantics, verified in source).
- **Unchecked:** artifact/archive bytes; CI log text; in-game gameplay; physical-device/assistive-technology usability; the General Checks conclusion (pending at last observation).

## 12. Would further independent review reduce the remaining uncertainty?

In an environment with authenticated artifact download and browser execution, yes: a one-time artifact download and hash would close F-006, and a local Chromium/Wasm run would convert §6's CI inspection into independent execution. In this environment, no: the remaining gaps are capability-bound, and the targeted behavioral questions (D25, D20–D27, D8/all-jobs) are now answered with independent execution on byte-exact candidate code. A repeat of this review in a similarly offline environment would add nothing material.

## 13. Verdict: PARTIAL (targeted scope)

**Accepted:** the targeted questions are answered. The 004 D25 false pass is confirmed, reproduced and corrected; under a sound harness the candidate's canceled and accepted restoration behave correctly, with genuine confirmation dialogs, mandatory Web Locks, byte-identical persistence/readback and fail-closed negative controls. D20–D24, D26 and D27 were genuine and are re-verified with instrumentation; gathering-adv and core-adv were synchronous and unaffected. The all-eleven-job gap in 004's D8 claim is closed by independent execution across two characters, with correct field semantics, isolation, persistence, reload, backup restoration and unknown-versus-zero behavior. The exact delta is verified and confined to documentation and tests; all build inputs are blob-identical to the previously reviewed candidate, so the built HTML is byte-identical by verified inference. The exact-candidate CI run succeeded with all steps green, its artifacts' metadata matches the developer's claims exactly, and the 61 portable assertions and 9 browser/Wasm tests are verified present in the byte-exact sources with fail-hard semantics. No new product defect was found.

**Why not PASS:** the targeted assignment also asked for independent artifact download and hashing, local execution of the pinned build, portable suite and browser/Wasm acceptance, and the General Checks conclusion. Artifact and log access requires authentication this reviewer does not have; the 9.1 MB and 2.9 MB build inputs are not transportable through this reviewer's tools; Playwright is not installable offline; and run 49460318607 was still in progress at the last observation. Those items remain open on capability grounds, so a full independent pass is not available and the verdict is PARTIAL.

This review does not approve PR #25, merge or deploy anything, or declare release readiness; those decisions belong to the owner.

---

## 14. Publication record

- Substantive publication commit: `26f466bf71486d418d4942d695b3caed67a619ab` ("Publish targeted independent Cosmic acceptance follow-up 005 (PARTIAL)"), adding exactly the eight authorized paths below.
- Byte-exactness correction: `32cae149d892c68262fbd99d977ebb2b3f8a86ea` ("Restore trailing newlines in published 005 review files"), touching only the same eight paths (8 additions, 8 deletions).
- Verification: at `32cae149`, all eight published files were fetched back from the remote and confirmed byte-identical to the reviewed local evidence by SHA-256 comparison. Commit ancestry verified: `32cae149` → `26f466bf` → package commit `2bb38d52` → candidate `e3d7061`; the changed paths of both publication commits are confined to this assignment's directory.
- Published paths: `REPORT.md`, `STATUS.json`, `evidence/{lib-corrected.js, targeted-restore.test.js, all-jobs.test.js, harness-selftest.js, verify-inputs.sh, OUTPUTS.md}`.
- This publication-record amendment is the branch head; the substantive publication is the two commits named above.
- Assignment 004, its branch and evidence, `main`, `cosmic-companion-dev`, shared saves and workflows were not modified. The original package files remain immutable except `STATUS.json`, as authorized.
