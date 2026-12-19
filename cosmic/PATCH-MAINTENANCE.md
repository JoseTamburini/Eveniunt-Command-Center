# Patch reconciliation and maintenance

Reviewed English data: [7.57h1 baseline](https://github.com/xivapi/ffxiv-datamining/commit/44948e4cda5846eab0baa9872122a888fcc4f1b1) and [7.58h1 review](https://github.com/xivapi/ffxiv-datamining/commit/5d45773d35a859bf2ea25c20616554cb508bc5ae). The [complete compare](https://github.com/xivapi/ffxiv-datamining/compare/44948e4cda5846eab0baa9872122a888fcc4f1b1...5d45773d35a859bf2ea25c20616554cb508bc5ae) spans three commits and 205 files. Both English CSV trees were returned untruncated. All 65 WKS sheets and selected support sheets total 94: 92 unchanged blob identities. Action.csv changes only row 48565 (Unmooring Melody); Item.csv adds contents to rows 46786, 51268, 52661 (minion, gift, story-skip). The comparison patches, not separately downloaded full changed CSVs, are the evidence. The build verifies those changed IDs do not intersect actual referenced Cosmic item or numeric mission action identities. The pinned baseline remains the actual source; no source version relabeling.

| Evidence area | Classification | Disposition |
|---|---|---|
| Mission, recipe, gathering, fishing, WKS relic source sheets | Verified | Selected blob identities unchanged; no empirical formula conclusion. |
| Item and action deltas | Verified (comparison scope) | Changed rows assessed; existing embedded catalog identity overlap checked during build. |
| Gathering yield, scoring, bite windows, collectability, relic and specialist effects | Conditional / requires player observation | Existing bounded models and observed inputs retained; see field evidence below. |
| Solver/dependency currency | Verified for tested paths | Retain embedded solver. See comparison below. |
| Lodestone effective stats | Unverified for automatic import | Identity-only reference; manual effective values remain authoritative. |

## Repeatable maintenance

1. Resolve upstream game-data commit and English CSV tree SHA. Download the complete nonrecursive English CSV tree JSON using GitHub Git Trees API (no truncation). Keep commit, tree and comparison URLs.
2. Run `node cosmic/tools/patch-reconciliation.js path/to/tree.json`. Nonzero means a selected sheet changed, disappeared, or a new WKS sheet appeared. This is a drift detector, not approval of a new patch. Even a compatible tree requires official patch-note and empirical review.
3. Compare changed rows in their own ID namespaces; assess additions/deletions and impact on exact mission/recipe/item/fish/action joins, relic effects and solver assumptions. Do not use name-only joins or silently replace source pins. If the comparison is truncated, obtain full source files and compute exact diffs.
4. Update the manifest, revision-bound dispositions and validation only with evidence. Rebuild source data if required, run dedicated and general CI, verify archives and actual gameplay where evidence is missing. Never change production baseline or published site as part of this development review.

## Field evidence review, 2026-12-18

Verified means corroborated within the stated source or test scope. Conditional advice depends on the specified context. Conflicting observations remain separate. Unverified values stay unset. Requires player observation means the client must supply the missing state. On each patch, recheck exact IDs, effects and conditions before changing flags or rates.

- **Verified, research only.** [Official 7.51 notes](https://na.finalfantasyxiv.com/lodestone/topics/detail/f2e3faea7dd6fecf3f1b66a2a4c30892684d2938) distinguish research acquisition from equipment. **Conditional** [i720 tool descriptions](https://ffxiv.consolegameswiki.com/wiki/Cosmic_Tools_(IL_720)) support start-to-finish reward eligibility and the three job effects shown in the relic editor. No extrapolation to every version, additive probability or assumed GP refund.
- **Conditional, Auxesia #1698.** [Auxesian Core](https://ffxiv.gamerescape.com/wiki/Auxesian_Core) matches item 52233, mission, coordinates and bait 52253 by name. Reported !! and Powerful Hookset supplement the existing route. No unique identification, yield or bite-time claim. Perchsplorer names span multiple IDs. Conflicting sound reports remain excluded. Normal and Chum timings require separate observed casts by spot, bait and mooch state.
- **Conditional, all four destinations.** [Gathering guide](https://www.icy-veins.com/ffxiv/cosmic-exploration) distinguishes scoring by collectability from reduction output. Aiming for 1000 on reduction does not establish a guaranteed yield. Retain exact mission tables, separate speed and count objectives, and observed quantities, chains, boon and score deltas. Requires player observation for unmeasured drops and proc rates.
- **Conditional, crafting.** [Expert guide](https://thiria.com/expert/guide/) supports recipe-specific condition sets. Keep recipe/action joins, current condition, observed charges and specialist availability separate. No deterministic Material Miracle schedule. Enter effective totals once after gear, food and medicine changes. Lodestone links identify a profile only. No verified offline source for simultaneous job-specific buffs, action availability and current resources. No scraping or inferred totals.
- **Verified, source comparison.** [Raphael pin to v0.29.3](https://github.com/KonaeAkira/raphael-rs/compare/723b17ea7d1a719bba212944ebd357fe36b4ac08...9311b0d262259bd8db727fbec2dfd08ff453b87b) adds one commit, seven files (localization, GUI manifest and lockfile), no solver or simulator source change. Preserve the tested Atelier blob. This does not certify a rebuilt bridge or every transitive dependency.

For new observations preserve patch, destination, mission, exact item, active tool and buffs, action sequence, before/after resources, score and sample size. Reconcile disagreement before promoting guidance. Rerun identity negatives, browser/Wasm and combined regression, then verify both archives against the candidate.
