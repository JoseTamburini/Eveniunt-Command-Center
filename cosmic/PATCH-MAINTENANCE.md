# Patch reconciliation and maintenance

Reviewed English data: [7.57h1 baseline](https://github.com/xivapi/ffxiv-datamining/commit/44948e4cda5846eab0baa9872122a888fcc4f1b1) and [7.58h1 review](https://github.com/xivapi/ffxiv-datamining/commit/5d45773d35a859bf2ea25c20616554cb508bc5ae). The [complete compare](https://github.com/xivapi/ffxiv-datamining/compare/44948e4cda5846eab0baa9872122a888fcc4f1b1...5d45773d35a859bf2ea25c20616554cb508bc5ae) spans three commits and 205 files. Both English CSV trees were returned untruncated. All 65 WKS sheets and selected support sheets total 94: 92 unchanged blob identities. Action.csv changes only row 48565 (Unmooring Melody); Item.csv adds contents to rows 46786, 51268, 52661 (minion, gift, story-skip). The comparison patches, not separately downloaded full changed CSVs, are the evidence. The build verifies those changed IDs do not intersect actual referenced Cosmic item or numeric mission action identities. The pinned baseline remains the actual source; no source version relabeling.

| Evidence area | Classification | Disposition |
|---|---|---|
| Mission, recipe, gathering, fishing, WKS relic source sheets | Verified | Selected blob identities unchanged; no empirical formula conclusion. |
| Item and action deltas | Verified (comparison scope) | Changed rows assessed; existing embedded catalog identity overlap checked during build. |
| Gathering yield, scoring, bite windows, collectability, relic and specialist effects | Conditional / requires player observation | Existing bounded models and observed inputs retained; new empirical pass pending. |
| Solver/dependency currency | Unverified | Existing pinned Raphael/Atelier preserved pending separate dependency compatibility adjudication. |
| Lodestone effective stats | Unverified | Identity-only reference; manual effective values remain authoritative. |

## Repeatable maintenance

1. Resolve upstream game-data commit and English CSV tree SHA. Download the complete nonrecursive English CSV tree JSON using GitHub Git Trees API (no truncation). Keep commit, tree and comparison URLs.
2. Run `node cosmic/tools/patch-reconciliation.js path/to/tree.json`. Nonzero means a selected sheet changed, disappeared, or a new WKS sheet appeared. This is a drift detector, not approval of a new patch. Even a compatible tree requires official patch-note and empirical review.
3. Compare changed rows in their own ID namespaces; assess additions/deletions and impact on exact mission/recipe/item/fish/action joins, relic effects and solver assumptions. Do not use name-only joins or silently replace source pins. If the comparison is truncated, obtain full source files and compute exact diffs.
4. Update the manifest, revision-bound dispositions and validation only with evidence. Rebuild source data if required, run dedicated and general CI, verify archives and actual gameplay where evidence is missing. Never change production baseline or published site as part of this development review.

M4 is not complete: one bounded empirical research pass and targeted follow-up, actual dependency assessment, remaining data updates where warranted and Lodestone feasibility adjudication remain. This first implementation makes patch provenance visible offline and checks drift reproducibly.
