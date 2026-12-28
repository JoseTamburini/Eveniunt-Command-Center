# Eveniunt Cosmic Exploration Companion 3.0

**19 December 2026 · Design and delivery plan · Implementation has not started**

The player should be able to select a character, find the mission on screen in FFXIV and see what to do next within seconds. The first deliverable is a working prototype the owner can try without a walkthrough. Full interface implementation begins only after the owner approves that prototype.

## Starting point and freeze

| Record | Value |
| --- | --- |
| V2.0 source snapshot | [5a21070d4766a6676d82588266f6b6f5271eac6c](https://github.com/JoseTamburini/Eveniunt-Command-Center/commit/5a21070d4766a6676d82588266f6b6f5271eac6c) |
| V2.0 tree | `3d1fc7a9255c73fd649dcbb8e9861d9ddde41080` |
| Frozen reference | `cosmic-companion-v2-frozen` |
| Retired development line | `cosmic-companion-dev`, [draft PR #25](https://github.com/JoseTamburini/Eveniunt-Command-Center/pull/25) |
| V2.0 standalone HTML | 10,041,353 bytes, SHA-256 `dffb3172d18cad4b976239c50a272a8942d907cf490efeec22e29046838f0472` |
| V3.0 development | `cosmic-companion-v3-dev` |
| Main when planning began | `7790d5505e95f8aa860a7b6ef819f4324974d3a9` |

V2.0 is frozen as a technical reference. It passed the [Companion suite](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/50527851295) and [combined checks](https://github.com/JoseTamburini/Eveniunt-Command-Center/actions/runs/50527856263). Its independent reports retained PARTIAL verdicts. The owner could not use the interface comfortably and the production website was never published. The earlier personal-use acceptance does not establish usability or publication. Do not advance either V2 branch, merge PR #25 or ship V2. Use the commit above if a branch ever moves.

Retain the solver, validated calculations, exact identities, evidence, licenses and migration support. The starting inventory is 1,240 crafting missions, 1,584 recipes and 475 gathering missions across four destinations. Some missions overlap. Reconcile against source IDs before changing counts. Preserve known limitations and distinguish simulated results from live observations.

## What must change

The V2 workbook measured 5,874 pixels tall at 1366 × 768 before a mission was selected. Settings opened on appearance controls. The main statistics editor was collapsed below another editor. In V3 each activity has its own address, heading, controls and history entry. Only the active activity occupies the content area. Scrolling is appropriate for mission details, long lists and documentation. A player must never scroll through one job to reach another.

Use the Command Center and Atelier visual language. Keep the active character, destination and navigation visible, with a compact mobile alternative. Preserve selections across pages and reloads. Never silently reuse another character's stats, live mission input or solver result. Use relative links under the Pages project subpath and local routes such as `#/fishing` for the single-file edition. Back, Forward, direct links, reload and keyboard navigation must work in both editions. Exclude character names and private stats from URLs.

| Page | First useful action |
| --- | --- |
| Home | Choose a character or resume a recent mission. Show missing setup with a direct link. |
| Crafting | Search by recipe or mission, see effective stats and generate copyable macro cards alongside the target and replay result. |
| Expert Crafting | Enter the observed condition and gauges, compare legal next actions and see what threatens completion. |
| Mining | Select the objective item and enter available GP, reserve, attempts and live yield. |
| Botany | See the botanist actions, remaining quantity and cheapest suitable option for the selected objective. |
| Fishing | Find the exact fish, location, bait, relevant hook choices, score gap and next step. Mark unknown information at the point of use. |
| Relic Tools | Compare the eleven jobs across Sinus Ardorum, Phaenna, Oizys and Auxesia for the active character. |
| Characters | Create, switch, archive or restore a character and edit all job stats directly. |
| Settings | Preview themes and manage preferences, backups and recovery. |
| Help | Search task-based instructions and return to the same mission without losing inputs. |

## Seven milestones

### 1. Interactive prototype and owner evaluation

Build a separate runnable prototype on the V3 branch. A player must be able to try it offline without a server or installation. Keep synthetic profiles in an isolated store with a reset control. Do not read or write real V2 or Command Center saves. Label mock calculations and unfinished interactions. Use actual mission names and IDs from pinned data. Include all ten navigable pages with representative content, plus working end-to-end paths for the following tasks.

1. Start with no profile. Create a character, enter Fisher stats, save, change pages and return to verify persistence.
2. Select Phaenna, open Fishing, type a mission name or ID, and see the relevant bait, location and first action where documented. Change current GP and see the recommendation or explanation change.
3. Enter shared crafter stats, override one job, open a recipe and inspect a clearly identified sample rotation. Switch characters and confirm the prior result disappears.
4. Preview a theme visually, cancel it, then apply another. Return to the previous mission without losing selection.
5. Skip onboarding, recover from missing stats through the mission page, use Back and resume after reload.

Test at 360 × 800, 390 × 844, 1366 × 768 and a larger desktop width. Record failures, clicks, scrolling and time to actionable guidance. Proposed usability target for a returning player with saved stats and destination: reach the correct guidance in three selections plus typing, within ten seconds, excluding solver runtime. Treat this as a design target until the owner evaluates it. Never substitute automated timing for the owner's experience.

Deliver the working prototype, short trial tasks without click-by-click answers, screenshots, test evidence, known placeholders and a direct request for approval or corrections. Pause here. If the owner struggles with a task, revise and retest the prototype before proceeding. Do not treat silence or CI success as approval.

### 2. Navigation, character management and data safety

Implement the approved layout and shared navigation. Provide a visible Characters page with one editable table for eight crafters and one for three gatherers. Show full job names alongside abbreviations. Crafter fields are level, Craftsmanship, Control and maximum CP. Gatherer fields are level, Gathering, Perception and maximum GP. Place action unlocks and specialist options on each applicable job. Identify missing, invalid, changed and saved values with text as well as color.

Support applying values to compatible jobs, individual exceptions and copying from another character. Preview which values will be overwritten. Require an explicit save and show which character and jobs were updated. Explain effective totals, food and gear without double counting. Keep maximum GP separate from live GP. Preserve eight active profiles, archives, optional Lodestone references and backup recovery. Never infer equipment or stats from a link.

Test legacy saves and V2 exports using synthetic fixtures. Preserve identifiers, progress, stats, job flags, relics and archived records. Keep an untouched backup and a recovery path. Refuse stale writes, incompatible saves and mismatched identities. Test concurrent tabs, quota denial, cancellation and malformed imports. Never auto-migrate production data during a prototype or test.

### 3. Crafting and expert crafting

Connect the existing solver to the active profile. Keep recipe search, materials, effective inputs, quality target and rotation together. Distinguish a complete craft from one that reaches target. Preserve level scaling, specialist restrictions, macro line limits, copy controls, cancellation and actionable failure messages. Provide a direct path from an unreliable expert rotation to manual guidance. Invalidate outdated results on job, recipe, profile or input changes.

Reproduce the six fixed cases, including expert #38200 at 750 and 770 CP. Compare action legality, duration, quality, completion, modeled hits and target. Explain material differences. Never count input sensitivity as a demonstrated gameplay improvement.

### 4. Mining, botany and fishing

Connect each page to the full catalog. Keep mission search, current objective, actionable advice and the next required observation together. Show prerequisites and evidence limits near the recommendation. Include quantity, collectability, boon, chain, reduction, delivery, dual missions, timed objectives and fishing mechanics where supported. Do not invent rates or imply guaranteed medals. Preserve return navigation between linked crafting and gathering objectives.

Reconcile the 475 mission IDs, test all 24 fixed scenarios, range-only #468, reserve boundaries, missing observations and conflicting evidence. Exercise real selection paths for every job on each destination.

### 5. Relic tools, settings, onboarding and help

Provide a per-character relic progress view with links to relevant missions. Show visual theme cards with readable names and live previews. Give light, dark and system mode clear labels. Put raw color values, overrides, font size and contrast in Advanced. Include Apply, Cancel and Restore defaults. Preserve supported theme interchange and accessible contrast.

Offer skippable onboarding for character creation, job stats, appearance and the first mission. Let a player return to incomplete steps. Put short explanations beside unfamiliar inputs and keep the searchable manual inside the app. Demonstrate backup, restore and recovery without requiring a separate document.

### 6. Hosted integration, offline distribution and usability

Stage the real Pages layout locally under `/Eveniunt-Command-Center/cosmic/companion/`. Preserve the homepage and return links, four existing guides, shared-save boundaries and cache isolation. Build the homepage link into the shell so staging leaves tested shell bytes intact. Verify installation, worker updates, offline relaunch, optional download caching, storage denial and standalone operation with all network access blocked.

Repeat the prototype tasks with real calculations. Test keyboard focus, zoom, readable contrast, mobile touch, landscape, narrow screens and large text. Record browser versions and distinguish emulation from physical-device evidence. Include a fresh-user trial with the owner before shipping. A failed core task reopens the affected page. Do not describe a staged URL as live.

### 7. Independent acceptance, delivery and publication

Pin the exact candidate, tree, base, PR, test runs and artifacts. Use Vibe Work with GLM 5.3 for independent review. If its environment cannot run required checks, disclose the gap immediately and seek the applicable owner authorization for a focused Vibe Code follow-up. Previous one-shot authorizations do not automatically renew. Keep implementation read-only for reviewers. Verify remotely published evidence and adjudicate all material findings. Report reviewer verdicts separately from developer acceptance.

Run the complete dedicated and combined suites. Verify actual logs, counts, omissions, archive SHA-256, ZIP CRC, candidate identity and extracted HTML bytes. Provide a private ZIP with instructions, attribution and standalone HTML, plus a separate HTML download. Preserve the previous backup and document rollback.

Obtain explicit owner shipping authorization before merge, deployment or production publication. After authorization, verify the actual production URL, navigation from the live Command Center, direct links, hosted save/restore, downloadable HTML and offline relaunch. Record the deployed SHA and live evidence. Until those checks pass, report publication as pending even if the offline build is accepted.

## Repository workflow and completion evidence

- Read AGENTS.md, CLAUDE.md, docs/STATE.md, cosmic/README.md and this plan at the verified ref. Use the GitHub connector first. Verify main and branch heads before writing. Preserve unrelated changes and use guarded non-force updates. Do not use Continuity.
- Start a new draft PR for V3 implementation against current main. Its initial comparison will include the unmerged V2 foundation. Show the V3-only delta separately against the frozen commit. Do not retarget PR #25.
- The current dedicated workflow filters both its push trigger and job condition to cosmic-companion-dev. Adapt both for the V3 branch and add prototype checks without relaxing existing suites. Verify that intended checks actually ran. Never use the deployment workflow for development testing.
- Keep one checkpoint per milestone with candidate, paths, user tasks exercised, local and remote evidence, known limitations and next decision. Distinguish implementation, owner usability approval, independent review, offline delivery and verified live publication.
- Scope ends with the seven milestones above. Fix demonstrated defects and failed user tasks. No game automation, process interaction, paid services or new feature programme is implied.
