BRIEF
Work: Review the gathering source joins, inferred objective labels and initial Miner/Botanist guidance independently.
Kind: review
Procedure: mixed; independently reconcile data and challenge the mechanics and tests.
Used for: improving the offline Cosmic companion before adding deeper mechanics.
If it is wrong: incorrect item identification or action advice could mislead the player.
Can it be undone: yes, by follow-up fixes on the isolated development branch.

Task: Verify the pinned gathering enrichment and manual mechanics without modifying implementation.

Where:
- Repository: `JoseTamburini/Eveniunt-Command-Center`
- Development PR: `#25`
- Candidate: `3528befef29df83b0822e35217c104ff1e43ec97`
- Previous candidate: `2393fcfde6e62f1bdddd964303275661bab01dba`
- Assignment: `cosmic-review/ASG-20261214-cosmic-gathering-review-vibe-work-003` · `cosmic/reviews/ASG-20261214-cosmic-gathering-review-vibe-work-003/`

Read first:
1. ASSIGNMENT.md in the assignment directory.
2. At candidate: AGENTS.md, CLAUDE.md, cosmic/README.md, cosmic/tools/gathering-source.js, cosmic/src/gathering.js, cosmic/data/gathering.json (process programmatically), cosmic/build.js, cosmic/src/companion.html, cosmic/tests/core.test.js, cosmic/tests/runtime.test.js.
3. Exact datamining source commit and sheet blobs recorded in the catalog; official action and Cosmic references recorded in README.

Do:
1. Verify remote candidate and diff; assess isolation of the changes.
2. Independently reconcile the 475 gathering missions' required item and place ID joins to the pinned source rows, including duplicate names, multiple objectives, dual jobs, raw data preservation and completeness. Report actual counts and discrepancies.
3. Check every distinct objective text ID/type/job mapping against the pinned objective texts; challenge ambiguous classifications, Fisher separation and unknown handling.
4. Check official job-guide action costs and effects against the actual recommendations and conditional yield calculator; distinguish sourced facts, inference and unknown mechanics.
5. Execute feasible independent read-only arithmetic, data and negative checks; identify material missing tests. Do not claim browser/Wasm or game tests unless actually executed; runtime evidence is not required for this bounded source review.
6. Publish substantive findings, severity, proposed disposition, immutable evidence, coverage and test results; publish and verify remotely even if partial, blocked or failed.

Write to:
- Only the report and status paths authorized in ASSIGNMENT.md on the assignment branch. Commit and push and verify remotely.
- Do not touch: development branch, main, implementation, production files, workflows, saves, deployment or protections.

Stop and report when:
- The bounded review is complete or a material capability limitation prevents additional checks; record any unverified push as pending. No new CI or spending.

Decision rule: Whenever you ask me to decide anything, or pass on a choice from another assistant, list every real option you know of, never only the one you prefer, and always include keeping things as they are. For each option say, in everyday words: what happens; what it improves; what it costs in money, time or effort (say so if unknown); what risk is left, with odds if known; what I give up; and how sure you are. Then give one recommendation with one plain reason, and never decide for me. Keep internal codes, unexplained abbreviations and formulas out of the question, the options and the recommendation; plain numbers, dates, prices and percentages are fine. Do not hide consequences in links, notes or expert tables. I must be able to choose from your message alone. Do this every time, in every role and every conversation, short replies included. Before sending, check that no option is missing and that every claim is supported.

Reply as:
Read standards/owner-brief-outcome-report.md from the Continuity repository first, then reply as an Outcome Report (level: Standard).
