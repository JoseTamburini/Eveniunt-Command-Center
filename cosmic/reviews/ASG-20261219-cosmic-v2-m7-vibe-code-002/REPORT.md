# Focused independent follow-up review

**Assignment:** ASG-20261219-cosmic-v2-m7-vibe-code-002  
**Reviewer:** Vibe Code, actual model `mistral-5-0-flash` (independent, READ_ONLY)  
**Candidate:** `5a21070d4766a6676d82588266f6b6f5271eac6c` (tree `3d1fc7a9255c73fd649dcbb8e9861d9ddde41080`)  
**Original reviewed parent:** `fc2858d1dc5649a49919a42f3de021805bf76be9`  
**Main baseline:** `7790d5505e95f8aa860a7b6ef819f4324974d3a9`  
**Original review:** [REPORT.md](https://github.com/JoseTamburini/Eveniunt-Command-Center/blob/ea4bce1cc79923d81ecc73d921e3d1edc2fe556e/cosmic/reviews/ASG-20261219-cosmic-v2-m7-vibe-work-001/REPORT.md) and [STATUS.json](https://github.com/JoseTamburini/Eveniunt-Command-Center/blob/ea4bce1cc79923d81ecc73d921e3d1edc2fe556e/cosmic/reviews/ASG-20261219-cosmic-v2-m7-vibe-work-001/STATUS.json), plus PR #25 comment 7871720249  
**Review date:** 2026-12-19  
**Environment:** Debian 13, Node `v22.24.0`, npm `10.9.9`, Playwright `1.63.0`, Chromium `153.0.8010.12`

GLM 5.3 was not available within this session's existing model access. No model switch, other agent, Codex, Continuity, paid add-on, or added paid usage was used.

## Verdict

**PARTIAL** — every focused candidate check passed on its valid run after environment prerequisites were supplied, both current artifact ZIPs and the parent evidence ZIP were independently downloaded and verified, and no material defect was found. The initial environment failures are recorded below. PARTIAL rather than PASS because general GitHub Actions run `50527856263` was still `in_progress` at the evidence cutoff: its Command Center step had not finished and its final log was unavailable. Local C16 passed independently, but that does not substitute for the pending general-CI result. C26b real push delivery also remains unrun. This is not authority to approve shipment.

## 1. Identity, assignment and delta verification

| Claim | State | Fresh evidence |
|---|---|---|
| Exact candidate, tree and parent | **Verified-true** | Git object inspection returned candidate `5a21070d4766a6676d82588266f6b6f5271eac6c`, tree `3d1fc7a9255c73fd649dcbb8e9861d9ddde41080`, sole parent `fc2858d1dc5649a49919a42f3de021805bf76be9`. |
| PR and branch identity | **Verified-true** | PR #25 is open draft, head `cosmic-companion-dev` at the exact candidate and base `main` at `7790d5505e95f8aa860a7b6ef819f4324974d3a9`; the baseline is an ancestor (exit 0). |
| Evidence branch starting point | **Verified-true** | Remote `cosmic-review/ASG-20261219-cosmic-v2-m7-vibe-code-002` head was `79288dcc74085ff999e0b8a07d99d604b71380d4` before publication, whose parent is the candidate. |
| Entire three-file delta | **Verified-true** | The complete diff was read: exactly `cosmic/src/profiles.js`, `cosmic/tools/stage-site.js`, and `cosmic/tests/hosted.js`; 28 insertions and 3 deletions. No other source or test path changed. |
| Genuine full inputs | **Verified-true** | `crafting/atelier/dist/eveniunt-atelier.html` is 9,134,805 bytes, blob `06352a753d686ae60076ee05d68dfe3a3fafc543`, SHA-256 `ebd995d15e6bf506ea2cc7359834f9086a5f83729cbb308fcaefe69061b11050`; `crafting/data/cosmic-db.json` is 2,859,653 bytes, blob `a5d7945311e9bb843674d9218fbd9c275f9a4f78`, SHA-256 `db6c9ff88c7eba66bdff188d1a829b5be1eeb223eb460a9f6d8063cc60be2309`. The pinned builder accepted both; no older substitute was used. |
| Prior covered scope | **Verified-true** | The previous REPORT and STATUS were read before testing. This follow-up reuses that scope and does not reopen the entire M1–M6 review. |

Immutable candidate: [commit `5a21070d…`](https://github.com/JoseTamburini/Eveniunt-Command-Center/commit/5a21070d4766a6676d82588266f6b6f5271eac6c). Assignment: [ASSIGNMENT.md at `79288dcc…`](https://github.com/JoseTamburini/Eveniunt-Command-Center/blob/79288dcc74085ff999e0b8a07d99d604b71380d4/cosmic/reviews/ASG-20261219-cosmic-v2-m7-vibe-code-002/ASSIGNMENT.md).

## 2. Independent execution record

All builds and test profiles ran in isolated disposable checkouts. Repository source was not edited.

| Command or probe | Exit | Fresh result |
|---|---:|---|
| `node --version` / `npm --version` | 0 | `v22.24.0` / `10.9.9`. |
| `npm ci --ignore-scripts` | 0 | Two packages installed from the repository lockfile; zero vulnerabilities reported. |
| `npx --no-install playwright install chromium` | 0 | Chromium/Chrome for Testing `153.0.8010.12` installed. |
| `sudo apt-get update`; `sudo /usr/bin/node node_modules/playwright/cli.js install-deps chromium` | 0 / 0 | Environment-only runtime prerequisites installed after the initial browser launch failure below; no repository dependency changed. |
| `node cosmic/build.js` | 0 | `Built cosmic/dist/eveniunt-cosmic.html (10041353 bytes)`; SHA-256 `dffb3172d18cad4b976239c50a272a8942d907cf490efeec22e29046838f0472`. |
| `node cosmic/tests/core.test.js` | 0 | `passed: 117`, `buildCharacters: 10039462`, `auditFixtureGroups: 8`, `patchSheets: 94`. |
| `node --test cosmic/tests/runtime.test.js` — initial attempt | 1 | **Environment failure, not a candidate assertion result:** Chromium lacked `libglib-2.0.so.0` and other runtime libraries. TAP recorded 68 tests, 0 pass, 68 fail, all in the browser-launch hook; preserved separately. |
| `node --test cosmic/tests/runtime.test.js` — after runtime prerequisites | 0 | **68/68 passed**, 0 failed, 0 cancelled, 0 skipped, 0 todo; `duration_ms 158636.677657`. |
| `CHECK_ONLY=C16 npm run check` — initial attempt | 2 | Environment port `3030` was already in use; no C16 result was produced. |
| `PORT=18418 CHECK_ONLY=C16 npm run check` | 0 | **C16 passed, 1/1.** 1,327 files copied; root/Tracker/Atelier/Cosmic byte checks true; 80 worker files with none missing; 20 local links with none broken; shell and Tracker workers controlled their pages; no browser errors. |
| Independent parent/candidate/denied Chromium probes | 0 each | Reproduced both parent defects, verified the candidate offline bytes and friendly error, and injected a real Chromium `Cache.add` `QuotaExceededError` for only the optional download. Details in section 3. |
| Independent synthetic backup probe | 0 | Malformed and schema imports preserved exact existing bytes; valid backup restored character, stats, mission medal and availability into both the same and a fresh store. |
| Independent data-count probe | 0 | 1,240 crafting missions, 1,584 recipes in both source representations, 475 gathering missions, 1,699 distinct mission IDs, and 94 patch sheets. |

The initial failed operations are retained in this record; the successful reruns do not erase them.

## 3. Specific fixes tested independently of the added assertions

The probes used separate parent and candidate builds, a local staged copy under `/Eveniunt-Command-Center/`, synthetic profiles only, and a loopback server. They did not call `cosmic/tests/hosted.js`.

| Check | Parent `fc2858d…` | Candidate `5a21070…` | Disposition |
|---|---|---|---|
| Online visit, worker control, then offline standalone fetch | Standalone was absent from Cache Storage; offline fetch failed with `TypeError: Failed to fetch`; workbook still opened. | Offline fetch returned HTTP 200, exactly 10,041,353 bytes, SHA-256 `dffb3172d18cad4b976239c50a272a8942d907cf490efeec22e29046838f0472`, byte-identical to the standalone local build; workbook reopened offline. | **Verified-true fix.** |
| Optional extra-copy storage denial | Not applicable to the old worker. | Injecting `QuotaExceededError` into `Cache.add` for only `eveniunt-cosmic.html` left `index.html` cached and the download uncached. The workbook reopened offline with `1584 Cosmic recipes loaded from the pinned solver.` and a controlled page. Offline download correctly remained unavailable in this denial case. | **Verified-true graceful degradation.** Real hardware quota pressure was not tested. |
| Malformed JSON message | Chromium surfaced raw `Unexpected end of JSON input`. | Chromium surfaced `The backup is not valid JSON. Choose the original backup file or paste its complete contents.` | **Verified-true fix.** |
| Existing data after malformed import | Not needed to establish the new behavior. | Exact stored bytes and snapshot were unchanged. | **Verified-true.** |
| Schema error distinction | Not needed to establish the new behavior. | Valid JSON `null` produced `Unsupported or invalid Cosmic save.`, distinct from the malformed-JSON message; exact stored bytes and snapshot were unchanged. | **Verified-true.** |
| Valid backup restore | Parent baseline built successfully for control. | After an intervening synthetic rename, the valid backup restored `Synthetic A`, craftsmanship 500, mission 1 Gold and availability `available`; a fresh store also restored the same document. | **Verified-true.** |

Relevant immutable source locations: [`profiles.js` L116–L120](https://github.com/JoseTamburini/Eveniunt-Command-Center/blob/5a21070d4766a6676d82588266f6b6f5271eac6c/cosmic/src/profiles.js#L116-L120), [`stage-site.js` L37–L56](https://github.com/JoseTamburini/Eveniunt-Command-Center/blob/5a21070d4766a6676d82588266f6b6f5271eac6c/cosmic/tools/stage-site.js#L37-L56), and the added assertions in [`hosted.js` L54–L72](https://github.com/JoseTamburini/Eveniunt-Command-Center/blob/5a21070d4766a6676d82588266f6b6f5271eac6c/cosmic/tests/hosted.js#L54-L72). The parser catch wraps only `JSON.parse`; validation remains outside it. The worker's required `addAll` remains outside the optional `add` catch.

## 4. Data, benchmarks and performance boundaries

- **Data counts independently re-derived:** 1,240 crafting missions; 1,584 recipes in `cosmic-db.json` and 1,584 in the full Atelier `atelier-data`; 475 gathering missions; 1,240 + 475 = 1,699 distinct mission IDs with each input ID unique; 94 patch sheets.
- **Six crafting and 24 gathering outputs:** the local run matched both parent evidence artifact `17315671782` from run `50502927204` and current evidence artifact `17324754937` after excluding only timing fields (`solveMs`, `duration_ms`, `renderMs`). Counts were 6/6 and 24/24 in every comparison.
- **Modeled hits, not live reliability:** recipe 38200 produced seeded samples of 731/3,000 hits at 750 CP and 1,429/3,000 at 770 CP, with quality 19,710/20,570 against target 22,360 and `normalOk:false`. These are fixed synthetic model outputs, not observed game success rates.
- **Macro replay and cache:** all six crafting rows reported `repeatReused:true`; repeated cached actions were identical, refined replay completed, and quality/sample results did not regress. The 24 gathering rows are fixed-input GP/reserve models. Mission 468 correctly remains range-only (ordinary 12–113, large 3–3) with no inferred GP effect.
- **Measured performance only on this machine:** local crafting `solveMs` ranged from 96.8 to 13,423.1 ms and the browser file took 158,636.677657 ms. These timings vary by machine and do not establish cross-machine speedup, end-to-end latency, or live gameplay reliability.

## 5. GitHub Actions and independent archive verification

### Workflow and logs

- [Run `50527851295`](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/50527851295), **success**, exact candidate SHA. Authenticated job logs were read for `cosmic` job `155907431723` and `verify-archives` job `155908507072`. They record Node `v22.24.0`, the 10,041,353-byte build, 117 portable groups, 68/68 browser tests with zero fail/cancelled/skipped/todo, both artifact upload digests, and independent fresh-runner CRC/digest/evidence checks.
- [Run `50527856263`](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/50527856263), **in_progress**, exact candidate SHA at the cutoff. Setup, checkout, Node installation, browser tools, built-copy parity, unit tests, tuning, and Tracker/Atelier/Cosmic browser tests were marked success. `Command Center checks` remained in progress and evidence upload/post steps pending. `gh run view --job 155907446897 --log` returned that logs become available only when the job completes. Therefore no final general-CI or CI-C16 claim is made. The separate local C16 pass above is explicitly labeled local evidence.
- **C16 source inspected:** [`check.js` L567–L637](https://github.com/JoseTamburini/Eveniunt-Command-Center/blob/5a21070d4766a6676d82588266f6b6f5271eac6c/tracker/command-center/check.js#L567-L637) assembles the published layout in scratch space, checks byte identity and links, and opens the shell/Cosmic/Tracker in Chromium. The candidate homepage link is present at `tracker/command-center/src/index.html:74` and `tracker/command-center/site/index.html:72`.
- **Unavailable push check inspected:** [`check.js` L1056](https://github.com/JoseTamburini/Eveniunt-Command-Center/blob/5a21070d4766a6676d82588266f6b6f5271eac6c/tracker/command-center/check.js#L1056) explicitly skips C26b because the browser maker's push service is unreachable from the session. No real push delivery was attempted or inferred.

### Actual ZIP bytes

Downloads used authenticated GitHub artifact endpoints and were read in memory without automatic extraction. CRC was checked by reading every member; names were checked for duplicates.

| Artifact | Independent result |
|---|---|
| App `17325128778` | ZIP 2,687,233 bytes; SHA-256 `962a37b4142a861194916c174403fea2c6f0be04ed11cab5a9525b59b46712eb`, exactly matching GitHub metadata and the assignment. One member only, `eveniunt-cosmic.html`; no duplicate names; CRC passed. |
| Evidence `17324754937` | ZIP 5,851 bytes; SHA-256 `c71b19fad3ef0d922c8c00cc2d9e534f97d5759d50a98973212b3bf39fb72887`, exactly matching metadata and the assignment. Six expected members; no duplicates; CRC passed. |
| HTML inside app ZIP | 10,041,353 bytes; SHA-256 `dffb3172d18cad4b976239c50a272a8942d907cf490efeec22e29046838f0472`. **Byte-for-byte equal to the local candidate build.** |
| Candidate evidence contents | `commit.txt` is the exact candidate; `build.txt` and `sha256.txt` match the HTML; `portable.txt` reports 117/8/94; `browser.tap` reports tests 68, pass 68, fail/cancelled/skipped/todo all zero; `node.txt` is `v22.24.0`. |
| Parent evidence `17315671782` | ZIP SHA-256 `def8de7f55b469c835ddfb5e81161d718c7008598d0f1a7b25ff62a1350e3b9f`, matching metadata; CRC passed and no duplicates. Used only for the parent benchmark comparison. |

## 6. Findings and residual risks

**No material defect found in the focused three-file delta.** The previous review's two low observations—missing offline standalone caching and raw malformed-JSON parser text—were reproduced on the parent and verified fixed on the candidate.

Residual risks are not hidden as passes:

1. General run `50527856263` may finish successfully or fail after this report's cutoff; its final result is **unchecked-with-reason** because it was still running.
2. When the optional standalone cache write is denied, that download requires network access; the workbook remains available offline. This is the documented graceful-degradation path at `stage-site.js` L43–L46, not a newly discovered data-loss defect.
3. Real device quota pressure, live Pages, Safari/Firefox, physical devices, real push delivery, and live gameplay reliability were not tested.
4. Benchmark hits and timings remain modeled/replay/local-machine evidence only.

## 7. Coverage statement and publication

**Checked fresh:** the pinned assignment; previous REPORT/STATUS/comment; exact Git objects and PR refs; the complete three-file diff; full pinned inputs; local build, portable and browser/Wasm suites; independent parent/candidate/denied browser probes; synthetic backup round trips; data counts and benchmark comparisons; local C16; authenticated workflow jobs/logs; actual current and parent artifact ZIP bytes and metadata.

**Not rechecked:** the previous review's entire M1–M6 scope, which the assignment says to reuse. **Not completed:** final general-CI status/log and real push C26b, for the reasons above. No live reliability inference is made.

Publication is restricted to one guarded non-force commit on `cosmic-review/ASG-20261219-cosmic-v2-m7-vibe-code-002`, based on `79288dcc74085ff999e0b8a07d99d604b71380d4`, changing only this `REPORT.md` and `STATUS.json`. `ASSIGNMENT.md` must remain unchanged. Remote SHA, parent and the exact two-path diff are verified after push; immutable result links and the single PR #25 evidence comment identify the resulting commit.

---

# ⚖️ The Stress Test

## 🏛️ The Council

- **⚔️ Adversary:** The strongest objection is that a PASS would outrun the still-running general Checks job and could mistake environment-hook failures for product failures. The draft adopts PARTIAL and labels the initial Chromium and port failures as environmental; it does not claim final general CI. A second objection, that the worker hides all caching failures, was rejected because required `addAll` is outside the catch and the denial probe proved the core workbook survives.
- **🔍 Fact-Checker:** Candidate/tree/parent, PR refs, input sizes, command exits, 117/8/94, 68/68, data counts, benchmark counts, C16, artifact membership/CRC and every SHA-256 were traced to fresh local output, authenticated GitHub metadata/logs, or actual ZIP bytes. General CI is labeled pending; timing and modeled hits are labeled by type; no final CI-C16 or live reliability claim appears.
- **🎓 Domain Expert:** Reviewed the service-worker install/fetch paths and backup decode/commit boundaries. Required core caching is fail-closed, only the optional standalone `Cache.add` is best-effort, JSON parsing errors are separated from schema validation, and decode fails before commit. Real quota hardware and push delivery remain outside the evidence.
- **✍️ Editor:** Removed promotional wording and ambiguous “passed” claims, distinguished initial failures from reruns, and kept the verdict, evidence and limitations direct. No severity inflation or unsupported literature/product claim is used.
- **👤 Audience:** The owner can identify the exact candidate, see what was independently executed versus merely reported by CI, find the two resolved low observations, and understand why the disposition is PARTIAL and what remains open.
- **👑 President's ruling:** Two same-model passes completed. Pass 1 narrowed the verdict to valid reruns and the parent evidence ZIP actually checked; pass 2 recomputed the principal hashes/counts and found no material issue. Adopt PARTIAL and the explicit pending-CI limitation; reject both a shipment-approval interpretation and the claim that the initial environment failures are candidate regressions. No material code change is recommended from this read-only review.

## 🔮 Pre-Mortem

- **General CI later fails:** plausible and open; the report preserves the pending state rather than guessing, and the owner can reassess against the final run.
- **A real browser quota implementation behaves differently from the injected denial:** lower likelihood but open on physical devices; Chromium did execute the actual `Cache.add` rejection path, while hardware pressure remains untested.
- **The same-model self-review misses a defect:** possible and open; the assignment prohibited other agents, so no cross-model council occurred.
- **Publication targets the wrong commit or paths:** low likelihood and covered by pre-push head guards plus post-push remote SHA, parent, assignment-blob and exact two-path verification.
- **Residual risk:** final general CI, real push, physical-device quota behavior and live gameplay remain unresolved. The council was a same-model structured self-review, not an independent external or cross-model check.
