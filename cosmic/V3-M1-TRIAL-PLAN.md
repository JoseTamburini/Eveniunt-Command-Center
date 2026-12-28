# Cosmic Companion 3.0 | Milestone 1 | Next offline trial

21 December 2026 · Owner feedback on [the previous trial](https://github.com/JoseTamburini/Eveniunt-Command-Center/pull/28#issuecomment-7875125928)

Build and deliver a working revision of cosmic/prototype/Eveniunt-V3.html on cosmic-companion-v3-dev, draft PR #28. Extend cosmic/prototype/test.cjs. Read cosmic/V3-PLAN.md for scope. Preserve intervening changes, dedicated pages, character setup, shared stats, GP entry, search, crafting, guest recovery and offline operation. Keep V2 frozen. Stop for owner evaluation after delivery. No Milestone 2, independent acceptance, merge, deployment, publication or game interaction.

## Appearance

Replace the palette buttons with two labeled dropdowns. Sort all 21 styles alphabetically by display name. Keep style identity stable across sorting and reload. Mode offers Dark and Light. Preview both immediately, Apply persists both, Cancel restores the saved appearance and both controls. Respect existing System saves until explicitly changed, showing the effective mode. Test cancel, navigation and reload.

## Gathering reference

Cover every Fisher, Miner and Botanist mission available in the trial. Use semantic tables with keyboard-operable headers. Keep the objective, Gold threshold when known, character, current resources and short strategy easy to find. Put the table and expanded numbered guide on the mission page. Keep supporting detail collapsible. Use sticky headings for long tables and contained horizontal scrolling on narrow screens.

- Fisher shows every available fish, tug with legend, observed cast-to-bite window in seconds, required bait or mooch, special conditions and separate normal and large points or ranges where applicable. Verify species-specific requirements. Label mission bait separately when species requirements are unknown. Preserve elapsed-time highlighting of every matching window, including endpoints and overlaps. Never imply a guaranteed identification.
- Fisher defaults to ascending numeric window start, then end, fish name A–Z, then bait. Keep distinct overlapping windows visible. Put unknown windows last.
- Miner and Botanist show gatherable names, relevant chances, boon, points, collectability tiers, quantities required, collected and remaining as applicable. Default to item name A–Z where timing does not apply. Distinguish objective items from inputs and by-products.
- Every displayed column cycles ascending, descending, default. Expose the direction visually and to assistive technology. Include Reset sorting. Compare numbers, percentages, tug strength and range bounds by value. Use stable ties and keep missing values last in both directions. Retain sort through filtering and progress changes. Never force targets to the top.

## Gold priorities and progress

Tint the full row, add a left border and a text badge. Gold means Required, green means Recommended, neutral means Optional, subdued with a check means Completed for satisfied requirements. Use Unknown when evidence is insufficient. Preserve readability across all styles, modes, hover, focus and simultaneous time matches. Required means indispensable to Gold. For score alternatives explain why a target is efficient and show viable substitutes. Do not imply that the highest single reward is always best.

Offer All targets (default), Gold targets only (active required and recommended), Remaining targets only (hide completed). Combine with sorting and bite highlighting. Show an empty state with a way back. Accept manual, validated mission progress. Recompute remaining quantities and score, badges and advice when progress or relevant resources change. Prevent double counting, negative remaining totals and leakage across missions or characters. Allow corrections and reset. Keep repeatable scoring targets available while useful. Identify when Gold is reached.

## How to achieve Gold

Keep a short recommendation and add an expanded, ordered, mission-specific walkthrough for all three jobs. Explain what to do first, what to repeat, when to switch or stop and how to recover. Adapt to the actual scoring rule, saved stats, current GP and supplied time or attempts where supported.

- Fisher covers bait and preparation, opening cast, priority fish, windows and tugs, hook choices and GP recovery, special mechanics, score or quantity checkpoints and fallback catches. Address limited bait, size, variety, intuition, mooching or collectability only where relevant.
- Miner and Botanist cover preparation, opening node, ordered actions, node bonuses, integrity, GP spending and recovery, applicable boon, chain, quantity or collectability mechanics, checkpoints and recovery after misses.

Use existing evidence and attribution first. Verify gaps against reliable sources. Distinguish observations, calculations, unknowns, inapplicable fields and genuine zeros. Never invent values, rotations, mandatory targets or guaranteed outcomes. Give usable conditional steps where evidence ends. Report coverage and gaps by job and mission ID. Avoid generic filler and fictional data in live recommendations.

## Verification and delivery

Check all trial entries for rendering and coverage. Exercise different scoring rules for each job, ties, overlapping windows, missing data, filters, progress corrections, theme persistence, keyboard access and regression paths. Test the delivered offline HTML at 360×800, 390×844, 1366×768 and 1920×1080. Check all style/mode combinations for legibility. Verify the exact packaged file opens without network access.

Use connected GitHub, guarded fast-forward writes and the existing draft PR. Verify remote SHA and paths, inspect dedicated and combined CI, and distinguish actual local and remote results from pending or unrun checks. Deliver a directly downloadable standalone HTML with a short trial checklist using real mission IDs for all three jobs, expected behavior and known limitations. A source link alone is insufficient. Owner usability approval remains pending.
