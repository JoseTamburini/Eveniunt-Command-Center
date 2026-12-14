# Eveniunt Cosmic Exploration Companion

Development home for a standalone, offline Final Fantasy XIV companion. This is a new, isolated module, not a replacement for Atelier or the Command Center.

## Target scope

- Sinus Ardorum, Phaenna, Oizys and Auxesia; all eight crafting and three gathering jobs.
- A Cosmic-only crafting interface reusing the corrected Atelier/Raphael solver, including stat inputs, normal and expert macros, expert reliability checks and adaptive guidance.
- A complete mission inventory, original actionable Miner, Botanist and Fisher strategies, Gold or highest applicable completion criteria, and supported minimum and comfortable stat recommendations.
- Character-specific stats, mission completion and relic progression; local storage isolated from the production shared save until integration is reviewed.
- A standalone single HTML distribution, built from maintainable source, with a future hosted route. No game automation, unnecessary network requests or telemetry.

## Development boundaries

Work in this branch and directory. Read the repository's current AGENTS.md, CLAUDE.md and relevant state before changes. Preserve existing production code, build and deploy workflows, and saves. Use the existing review and release process. Do not merge or deploy without the owner's approval. No personal data, credentials, private coordination records or unauthorized third-party content in this public repository.

ChatGPT is the sole developer. Prefer Vibe Work (GLM 5.3) for independent, bounded read-only reviews with publication-safe evidence retained in this public repository. The Cosmic Companion is independent of Continuity: keep all future review packages, findings, execution logs and adjudications under `cosmic/reviews/` on dedicated review branches in this repository. Pin the exact candidate commit; reviewers may write review evidence only and must never modify implementation. Exclude personal information, credentials and private records. Historical review outcomes are summarized in the checkpoints below; no external coordination repository is required. The reviewer cannot modify implementation. Use Vibe Code only if a required review needs capabilities that Work cannot demonstrate and the applicable authorization permits it. Do not use Codex without subsequent owner authorization.

## Evidence and acceptance

Pin game-data and dependency versions, reconcile all mission IDs, and retain field-level provenance for numerical claims. Treat unknown mechanics, stats and fish bite windows as unknown; do not invent guarantees. Distinguish mission inventory completeness from strategy, stat and validation coverage. Preserve raw source values when normalizing date-converted fishing windows. Keep normal and Chum casting timers on the same reference sound map (normal cues 6, 9, 12, 14, 16, 18, 20, 22, 25, 28, 31, 34 seconds; nominal Chum cues 4, 5, 7, 8, 10, 11, 12, 13, 15, 17, 19, 20 seconds); validate macro syntax, sequencing and timing assumptions. Respect source acquisition, licensing and attribution requirements.

Use independent expected results, regression and negative tests, offline/browser checks, mobile usability checks, save/import safety checks and actual gameplay observations where necessary. Report unexecuted tests and uncertainty. Review accepted fixes on the actual deliverable. Never claim an incomplete build is a complete companion.

## Roadmap

1. Working Cosmic-only Atelier foundation.
2. Canonical mission inventory and data contract.
3. Miner/Botanist mechanics and Fisher mechanics/timers.
4. Four-planet mission strategies, supported stats and completion tracking.
5. UI, persistence, offline packaging, independent review and fixes.
6. Standalone release candidate; future hosted integration separately reviewed.

Develop in small, testable increments. Process large artifacts programmatically or in bounded chunks; do not dump them into chat context. Save and verify useful work early; maintain a concise next-action record in this file or a dedicated state file. If a tool or context limit prevents completion, checkpoint completed work and document the exact remaining step.

## Current checkpoint (2026-12-14, increment 01)

Status: source implementation of the offline Cosmic-only crafting prototype, **not a validated release**. The Vibe Work capability probe was adjudicated successfully: pinned public source reads, remote evidence publication and Python arithmetic were demonstrated; exact-head evidence-integrity checks passed. Large artifact transfer, browser execution, Rust/Wasm builds and actual gameplay correctness were not tested.

Source baseline: `a83d4843767e4c4a5e188c32355af30e10a85b50` (main at setup). Atelier fix PR #19, merge `883243c270de5c5310629e56d1a768dcf4ae61b2`. The exact committed Atelier distribution blob `06352a753d686ae60076ee05d68dfe3a3fafc543` is pinned in the builder. Datamining `44948e4c`, Raphael `723b17e`. Prior checks are baseline evidence only.

Implemented: separate HTML template, core adapter, offline worker, recipe filters (planet, crafting job, class, name/ID), effective stats, tier/full-quality target, Raphael macro generation, normal-condition simulation and 3,000 seeded expert replays using the existing simulator. Macro replay does not use Material Miracle; Cosmic tool Good bonus is an explicit expert-model option. No persistence, shared save, network service, adaptive guide or gathering support. Recipe quality tiers are not medals. The 1,584 source recipe IDs are not a canonical mission inventory.

From the checkout, run `node cosmic/build.js` then open `cosmic/dist/eveniunt-cosmic.html`. Run `node cosmic/tests/core.test.js`. The builder verifies the Git blob hash and embeds exact upstream glue/Wasm/engine. The distribution was generated programmatically (6962901 characters) but its large-blob publication failed; the generated file is temporarily ignored rather than checked in. Do not treat the source as an independently runnable, tested browser build.

Fresh evidence: 12 portable checks executed in the connector JavaScript isolate using the actual pinned metadata and JavaScript simulator, with synthetic recipe/bridge records for adapter tests. Source syntax compiled. No browser/Wasm execution: the isolate has no WebAssembly, and the exact large upstream blob could not be materialized into the browser-enabled local runtime. No full repository suites run locally. Source-level review checked the Rust bridge contract; the adapter uses absolute simulation quality rather than adding initial quality twice, and looks up each pinned recipe ID directly rather than relying on search visibility. Independent review has not yet occurred.

Next: verify the build in a browser-enabled checkout, independently review the adapter and its normal/expert behavior with Vibe Work, reconcile live solver IDs against metadata, check a representative normal Cosmic recipe and expert 38200 against the pinned bridge/native fixture, check offline operation, cancellation and phone layout, fix findings and publish a verified distribution through a supported large-file path. Keep all production functionality and workflows untouched. Only then extend adaptive guidance or inventory.


## Current checkpoint (2026-12-14, increment 02)

Independent source review of increment 01: PARTIAL, no confirmed blocker or major defect; the reviewer independently passed 12 synthetic adapter checks but could not run the actual build/test commands or browser. The implementation now rejects whitespace-padded numeric inputs (including trailing line breaks), checks every expert condition flag during inventory load, checks exact solver recipe identity, and extends the portable suite with a multi-action expert replay covering both renamed action keys and negative paths. Retain fail-closed behavior; live database reconciliation is still required. The target-scope heading clarifies planned features.

Fresh developer evidence: 14 portable assertions passed in the connector JavaScript isolate against the actual fetched pinned Atelier HTML (not placeholder glue/Wasm); generated 6963274 characters in memory. This exercises the real embedded JS engine and adapter but does not execute the Wasm binary or browser. The exact pinned file could not be transferred to the browser-enabled local runtime; the public raw-file retrieval failed. The new browser acceptance suite is syntax-checked, not executed. Existing production CI does not execute Cosmic tests. No release or distribution publication claim.

Next: from a browser-enabled checkout run `node cosmic/build.js && node cosmic/tests/core.test.js && node --test cosmic/tests/runtime.test.js`. The runtime suite covers exact database identity/condition flags, native expert fixture 38200, normal 36165, offline 360px UI, invalid stats, cancellation and fresh results. Fix any observed failure; record actual outputs. The fixture comparison uses the upstream native request, not a claim that the Cosmic target-selection request must return the same optimal rotation. Publish the verified standalone HTML through a supported artifact path before calling this usable. In-game validation remains separate. Do not merge, deploy, or modify production paths.

## Increment 03: dedicated development validation

Owner authorized a Cosmic-only Actions workflow on this branch. Pushes changing Cosmic sources or its dedicated workflow trigger a standalone build, portable assertions, and real Chromium/Wasm acceptance. No production build, deployment, shared save or paid service is involved. The public runner uploads the standalone HTML only on successful acceptance and uploads diagnostic evidence even on failure; artifacts are retained for 14 days. Exact candidate and SHA-256 are recorded in the evidence. Check the run conclusion before using the HTML. Until the first successful run is verified, the browser and distribution acceptance remain pending.

Source inspection during increment 03 found a UI defect: changing a search filter while retaining the same recipe reset its chosen quality target to automatic. Preserve the target for the same recipe and reset it only on a recipe change or unavailable target. Add browser coverage for this case and make the cancellation regression deterministic (submission and cancellation in one browser task). Browser acceptance of these changes is pending until the candidate run is inspected.

### Verified development evidence

Baseline candidate `f25f31240000385d5f822ca3f56580ae628bae35`: [Actions run 49399131862](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399131862) completed successfully. Standalone build 6,963,293 bytes; 14/14 portable assertions; 2/2 browser acceptance tests, including 1,584 real solver recipe identities, fixture 38200 (34 actions, progress 7,481, quality 19,710), offline UI and 360px cancellation/fresh results. Expert fixture replay completed 3,000/3,000 samples but reached the selected target in only 731/3,000; this is not an in-game probability guarantee or a reliable macro. Both artifact ZIPs were retrieved from GitHub. The extracted HTML SHA-256 matched the published evidence: `398457bbc4cc5c08b17b30a5b08fcb45c977a035fcd9a5aa073c57597851ddeb`. [HTML artifact](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399131862/artifacts/16812103624), [evidence artifact](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399131862/artifacts/16812788069).

Follow-up implementation candidate `58bad29a0bc65d3c49f54dcdab36142a6c8f10a0`: 14 portable assertions independently rerun in the connector isolate with pinned upstream data and engine; actual GitHub build and portable steps passed. [Retest run 49399290868](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399290868) is the authoritative source for browser and artifact status; do not equate the successful baseline with this changed candidate. Review package: `cosmic-review/ASG-20261214-cosmic-runtime-review-vibe-work-002`, `cosmic/reviews/ASG-20261214-cosmic-runtime-review-vibe-work-002/`. Independent review not yet executed. No release, gameplay validation or production deployment.


## Increment 04: runtime review adjudication and crafting mission inventory

The independent review [REPORT.md](https://github.com/JoseTamburini/Eveniunt-Command-Center/blob/b56a5080e9a2aec491b4c0591c6c7ee63a2de593/cosmic/reviews/ASG-20261214-cosmic-runtime-review-vibe-work-002/results/REPORT.md) and STATUS.json were retrieved at review head `b56a5080e9a2aec491b4c0591c6c7ee63a2de593`. The single reviewer commit changes only the two permitted evidence files. The reviewer reported COMPLETE, no blocker/major, but the assignment explicitly requires logs, artifact contents and recorded hash verification; adjudicate PARTIAL for the independent evidence scope, accept the substantive source findings and do not claim independent browser execution. The developer retrieved actual candidate job logs: build 6,963,416 bytes, 14/14 portable assertions, 2/2 Chromium/Wasm tests, 1,584 reconciled recipes; recorded HTML SHA-256 `a68b23370e921f9485a41f8f08f63a3575fe4d64756fe70a2e695eaedecb1c03`. Expert fixture 38200: 731/3,000 reached target, 3,000/3,000 completed. Both run and job conclusions and artifact metadata confirmed successful. [Candidate HTML artifact](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399290868/artifacts/16812839155); [evidence](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/49399290868/artifacts/16812424619). The candidate ZIP contents were not re-hashed in this increment. R1 accepted: pin the three Actions to the exact revisions observed in the successful run; R2 developer logs supplement reviewer access limitations; R3 remains a dependency-upgrade issue, no upgrade attempted; R4 retain worker restart as correct cancellation; R5 duration variance is not a demonstrated defect, cause unverified; R6 fixed-seed estimate is not a probability guarantee (not established quasi-Monte-Carlo). No further independent review of the new code yet.

New functionality: embed the existing pinned crafting mission database (Git blob `a5d7945311e9bb843674d9218fbd9c275f9a4f78`, datamining commit `44948e4cda5846eab0baa9872122a888fcc4f1b1`). Its 1,240 crafting mission IDs link exactly once to each of 1,584 recipe IDs, with counts 400/360/240/240 across the four planets. Retain raw mission records and source metadata. Reconcile links, duplicate/missing IDs, planet/class and job at solver startup; browse by mission name, exact mission ID (e.g. mission 10), recipe name/ID and existing filters; select mission, see objectives/items, raw medal score thresholds, time and predecessor, select linked recipe and solve. Zero values are not interpreted as a guarantee or a complete medal rule; source supply records are retained but not presented as reliable consumable recommendations. No claim of gathering coverage, complete mission strategy, all game missions, verified unlocks or gameplay validity. No tracking or persistence yet.

Next: inspect the actual increment-04 Cosmic workflow, fix any failures and verify the artifact before offering the new version. Then independently review the catalog against source and expand gathering mission acquisition/provenance. Do not merge or deploy.

Developer portable execution: 16/16 assertions with the actual pinned Atelier HTML and crafting mission source fetched from the current remote base, using the connector JS isolate (no local browser/Wasm). Generated HTML 8320930 characters in memory. Five JS source/test files syntax-compiled. Actual CI result pending.
