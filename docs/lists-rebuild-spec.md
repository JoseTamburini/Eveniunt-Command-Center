# Lists rebuild: Teamcraft parity, the working model and the move to look B (spec)

Written 2026-11-30 for one pull request on branch `claude/lists-rebuild`. Plan only: nothing was built, run or fetched.

**Read:** `CLAUDE.md`, `docs/usability-review-2026-11-30.md`, `docs/lists-research.md`, `docs/design-rules.md`,
`docs/lists-look-v2.md`, `docs/lists-spec.md` (headings, sections 10 and 11), `docs/STATE.md` (the Lists entries),
`tracker/data/SOURCES.md`, `src/lists/engine.js` and `store.js` (all), `src/lists/lists.js` (lines 1 to 18, 138 to 187, 405
to 540, 625 to 890, 914 to 933, 1020 to 1038, 1086 to 1104, 1186 to 1300, 1380 to 1507), `tracker/src/core/save.js` (the
Lists checker, 141 to 190), `tracker/tests/bourse-replies.test.js`, the test titles of `tracker/tests/lists-*.test.js`, the
check titles C150 to C202, DR1 and LV2 and the look-B page list (`check.js` 9017 to 9026), the first lines of
`tracker/tools/lists-data.py`.
**Not read:** `lists.css`, `index.html`, the bodies of the checks and tests, `one-look.css`, `prices.js` beyond its batch
rule, `docs/lists-look-spec.md`, `docs/lists-redteam.md`, the body of `lists-data.py`.
**Not verified by me:** that the Teamcraft hosts answer from this session (the brief says so); the exact addresses of
Teamcraft's files (section 3 names them from memory; work item P0 checks them first).

## 1. Goal and constraints

- **Goal (owner, 2026-11-30):** Lists is "at least the same as Teamcraft but fixing each and every problem people have
  with Teamcraft", with "a similar aesthetics UI as it is now". The owner's four points: a Teamcraft-like way of working,
  connected rows, right information, and a screen that says how it works.
- The owner supplies no examples: wrong information is found by comparing our output with Teamcraft's (section 3).
- One pull request: the fixes and the move of Lists to look B (`docs/design-rules.md`: C6, C7, C8, T7, K9, P3a, checks
  C197 to C202).
- Offline-first, public, GitHub Pages. The app never reads or automates the game; stock is typed. No invented figure: a
  figure the data lacks is shown as unknown, with its source said (rule S5).
- **The save does not change.** `save.js` is not edited, so no other app needs a new copy. Everything new that must be
  remembered is device-only (decision D6). If an item finds it needs a save field, it stops and escalates: a `save.js`
  change needs the Tracker, the Command Center and the Atelier rebuilt together (`CLAUDE.md`).
- Every hook a check reads (`data-act`, `data-f`, `data-sec`, `data-lk`, `data-key`, `data-st`, `window.__lists`) stays,
  unless the item that changes it also changes the check.

## 2. Decisions (rejected alternatives after "Not:")

- **D1 Teamcraft's answer comes from its public data files, saved in the repository; a small live-site capture
  cross-checks our reading of them.** Not: driving the live site for every item (slow, breaks with their page, needed an
  ad stub in the review); not: no live layer (then "Teamcraft's answer" is only our reading of their files).
- **D2 Two snapshots: `pinned` (the Teamcraft commit of our data stamp, `70429e21`) and `current` (the files as served
  on the capture day).** `pinned` separates our faults from data age; `current` shows what a player sees in Teamcraft
  today. Not: one snapshot (a patch difference would look like our bug, or hide one).
- **D3 Counts are compared against an independent walk of Teamcraft's own recipe file**, with our engine set to
  "craft first" (`order: 'craft gather vendor trade market'`), because Teamcraft always crafts what has a recipe. Our
  default order (merchant first, owner requirement 1 of 2026-11-22) is checked separately as a deliberate choice. Not:
  comparing with our default order (every merchant-sold intermediate would differ by design).
- **D4 Every difference is a ledger entry with a class** (`ours`, `teamcraft`, `choice`, `age`); the test fails on a
  difference that is not in the ledger, on a ledger entry that no longer occurs, and, at the end of the pull request, on
  any open `ours` entry. Not: a report nobody must answer.
- **D5 The whole page is still redrawn after an edit, but a redraw puts back the focused field, its typed text, its
  caret and the scroll position.** Not: redrawing single rows (a rewrite of a 1,500-line page that about 45 checks
  read); not: leaving the phone as it is.
- **D6 What the page remembers about itself (closed sections per list, the last open list and tab, alarms) is kept on
  this device** in one `localStorage` entry, `eveniunt-lists-ui`. Not: a new `prefs` field in the save (an older copy of
  `save.js` in another app would strip it, and a folded section is not something to sync or to ask about).
- **D7 "Done" is worked out, never stored:** a row is done when what is typed covers its need. The wanted item's own
  `done` flag (already in the save) stays the player's "Mark done". Not: a new done field.
- **D8 Done rows stay on the screen, marked done, until "Hide completed".** Today a To get row disappears when its need
  is covered (`getTab` drops `short === 0`), so the row under the cursor vanishes. Not: keeping the disappearance.
- **D9 Links between rows are computed by one new pure engine function from the plan** (`LISTS.links`), not stored and
  not worked out in the page. Not: page-side walking of recipes (untestable in Node).
- **D10 Sources the plan cannot count (aetherial reduction, monster drops, retainer ventures, desynthesis, duties,
  voyages) become a new data table shown on the row; they are not new ways in the save.** The save's list of ways is
  fixed in `save.js`. Not: new `by` values (a `save.js` change). Whether reduction counts as gathering in the order of
  ways is the owner's (Q6).
- **D11 "On your route" is said only when another row's chosen spot is in that zone;** a spot that loses its support
  falls back to the item's first spot. Not: rewording only (the spot would still be chosen for a route that is not there).
- **D12 Enter in an amount box saves and moves to the next row's amount box (Teamcraft's "type, Enter, next"); on the
  last row it stays. Tab saves too.** Focus is never dropped. Not: Enter keeping the same box (one more key per row).
- **D13 The look move comes before the behaviour items**, so no screen is styled twice; the mock-ups are approved before
  either. Not: behaviour first (every new part restyled a second time).
- **D14 No claim of parity is added to the app or the README.** Where the data comes from is said in
  `tracker/data/SOURCES.md` only, as for every other source. Not: "matches Teamcraft" on the page (a public claim).

## 3. The parity harness (work item P1; the first thing built)

**The item set** (`tracker/tests/fixtures/teamcraft/items.json`), chosen by rule from `tracker/data/lists.json` so that
nothing is invented, plus the items the documents already name. Each entry: item id, name, amounts `[1, 3, 10]`, the
reason it is in the set.

| Group | Rule (ties: lowest item id) | At least |
| --- | --- | --- |
| Deep trees | per crafting job (8), the recipe with the most distinct items in its tree | 8 |
| Multi-yield | recipes with yield above 1 that are an ingredient of another set item's tree; and two as the wanted item | 4 |
| Collectables | recipes with flag 8, one per two jobs | 4 |
| HQ needs | two deep-tree items again with `hq` on the wanted item | 2 |
| Timed, legendary, ephemeral, hidden | one gathered item per node-name group (name rows 5 to 8, 13 to 16, 9 to 12), one with `hidden` 1, one with a folklore book | 5 |
| Fishing, spearfishing | two rod fish (one with a window in `tracker/data/fish-tracker.json`), one teeming-waters fish, one swimming-shadows fish | 4 |
| Merchant | two items with several gil sellers at different prices; one sold in a pack (`gives` above 1) | 3 |
| Scrip, tomestone, other trades | one item per currency kind: a crafter scrip, a gatherer scrip, a tomestone, a Grand Company seal trade with a rank, a two-currency trade | 5 |
| Crystals | covered by the trees; one cluster wanted directly | 1 |
| Not plannable today | items of a tree whose way is `other` and that are not currencies (drops, reduction): the three most used | 3 |
| Projects | one submarine part and one airship part (`projects`), all phases | 2 |
| Named in the documents | Archeo Kingdom Partisan, Rarefied Claro Walnut Fishing Rod, Wind Crystal, Sungilt Aethersand, Skysteel Ingot, Shark-class Bow, Adamantite Ore, Mythril Bolt, Carnage Sword (each only if its name is in `lists.json`; a missing one is reported, never replaced by a guess) | up to 9 |

**Teamcraft's side.** `tracker/tools/lists-parity.js fetch` (run by hand, needs the network; the test never does) reads,
for the closure of the item set only, from the Teamcraft repository through `raw.githubusercontent.com`, at commit `70429e21` (`pinned`) and at the
head of Teamcraft's default branch `staging` on the capture day (`current`; the commit is recorded, `10df8f61` on
2026-11-30, found with `git ls-remote`): `recipes`, `shops`, `npcs`, `nodes`, `gathering-items`,
`fishing-spots`, `fishing-sources`, `spearfishing-sources`, `aetherytes`, `reduction`, `drop-sources`, `monsters`,
`venture-sources`, `desynth`, `instance-sources`, `voyage-sources`, `fate-sources`, `quest-sources`, and Teamcraft's
per-item source summary ("extracts") only if the live site's hashed CDN file can be named reliably (P0: the site
loads `cdn.ffxivteamcraft.com/assets/extracts/extracts.<hash>.json`, 28 MB, hash changing per release; the plain data
files are not on the CDN under their names, so the repository is the source). It writes `pinned.json` and `current.json` (rows trimmed to the
closure, keys kept as Teamcraft names them, the commit or the capture date and each file's address inside), at most
600 kB together. A file that cannot be fetched is recorded as absent with its address; the test then reports that field
as "not compared", never as equal.

**The live layer** (work item P2): six items (one per risk: shared multi-yield intermediate, collectable, timed node,
scrip trade, merchant, drop) made into a list on the live site as a guest, the way the review did; saved as
`live-<date>.json` holding only item ids, amounts and the panel each row sat in. It must equal the walk of
`current.json`; if it does not, our reading of Teamcraft's files is wrong and the walk is corrected before anything else.

**The test** `tracker/tests/lists-parity.test.js` (offline; added to `test:unit` in `package.json`):

| Id | Compares | Our side |
| --- | --- | --- |
| LP-1 | fixtures are whole: every set item present, only allowed keys, no personal data; a doctored copy fails (control) | fixtures |
| LP-2 | every material and its amount, at 1, 3 and 10 | `LISTS.plan`, craft-first order, empty stock |
| LP-3 | crafts per intermediate, yields, and that our order makes every material before its craft | `plan.order`, `lines[].crafts` |
| LP-4 | every kind of source Teamcraft offers for each row against the kinds we offer | `LISTS.waysFor`, `gather`, `sellers`, `trades`, the new `sources` (P4) |
| LP-5 | each gathering spot: job, level, zone, X and Y (within 0.1), node kind, window hours and length, folklore, hidden | `gather`, `nodeNames` |
| LP-6 | fishing and spearfishing spots; time, weather and bait where either side has them | `gather`, the new fish facts (P4) |
| LP-7 | every gil seller: name, zone, position, price; the cheapest | `sellers`, `npcs` |
| LP-8 | every trade: currencies, amounts, what it gives, the seller | `trades`, `LISTS.offersFor` |
| LP-9 | crystals by kind | plan lines with the crystal flag |
| LP-10 | project phases and supply amounts, if Teamcraft's files hold them; otherwise "not compared" | `projects`, `store.phaseSteps` |
| LP-11 | the default order: totals and ways for the set, each difference from LP-2 explained by a `choice` entry | `LISTS.plan`, default order |
| LP-12 | `pinned` against `current`: every difference is an `age` entry | fixtures |
| LP-13 | the ledger: nothing unlisted, nothing stale, every `teamcraft` entry has a proof, no open `ours` entry (switched on in P13) | `differences.json` |

**The ledger** `tracker/tests/fixtures/teamcraft/differences.json`: one entry per difference: item, field, ours,
theirs, class, proof, fixed by. `ours`: our bug; gets a failing test and a fix (P3). `teamcraft`: their bug; the proof
names the game sheet and row at the pinned commit, or the issue in `docs/lists-research.md`. `choice`: deliberate; the
proof names the owner decision or rule. `age`: our pin is older; no fix in this pull request (Q7). A Claude tier
proposes classes; the orchestrator has the reviewer tier read every `teamcraft` and `choice` entry before P13 (a
same-family review, said as such).

**Known before the harness runs** (read in the code and data notes, to be confirmed by it): our data holds no source
other than recipe, gil merchant, trade, gathering node and market (`lists-data.py` reads seven Teamcraft files), so
drops, reduction, ventures and duties show "No way to get this is known"; merchants have a zone but no position; fish
carry no window, weather or bait; the route claim counts zones a row could use, not the ones chosen (`engine.js` 549 to
551, 576).

## 4. The working model

**What a Teamcraft player finds without instructions.**

| Expectation | Ours after this work | Item |
| --- | --- | --- |
| Everything open at first | A list opens on To get with every section open; a section the player closes stays closed for that list on this device. Large lists: Q2 | P8 |
| An amount box on each row | From 701 px every To get and Wanted row has its have box at rest; Enter saves and goes to the next box; typed text is never lost by a redraw. Phone: Q3 | P8 |
| Adding without leaving the list | The add box is in the list head on all three views; Enter adds the first match; the box clears and keeps the cursor; "Amount to add" | P8 |
| Done states | A covered row stays, reads "done" in the ink role; a wanted item covered reads "ready" with "Mark done"; "Hide completed" hides both | P8, P12 |
| Prices on rows | Every row that can be sold on the market shows its price in the opened row, market rows at rest; unknown is said | P10 |
| Separate currency totals | One figure per currency under the answer band and on the "Currencies to earn" head; no sum across currencies | P10 |
| Alarm with a countdown | Timed rows count down to the minute on the row and in a "Timed now and next" line at the top of To get. A sound or flash: Q4 | P11 |
| A map link per spot | Every spot in the opened row has "Show position". Its form: Q5 | P11 |
| Folklore and venture marks | Folklore is already on the spot line; ventures come with the sources table | P4, P11 |

**Connected.** `LISTS.links(data, plan)` gives, per plan line, `feeds` (the craft lines and wanted items it is for,
with the amount each takes) and `needs` (its material lines, or its currency lines for a trade).
- At rest, the facts line of a row ends with one short link: "for Mythril Ingot" or "for 3 crafts" on a material;
  "2 of 5 materials ready" on a craft.
- Opened, the row lists "Used in" and "Made from", each entry a text link with its need, have and state; a link opens
  that row, changing view when needed, and puts the focus on it.
- After an edit the status line says what followed, in words: "Changed what you have of Iron Ore. 3 rows followed: Iron
  Ingot, Iron Rivets, Carnage Sword." Rows whose figures changed carry the word "updated" until the next edit. No
  animation (rule P7).
- A done wanted item says so and its rows follow: its materials become done or leave the counts, by the engine's
  existing rules.

**Says how it works.** No extra box: each chapter head's italic line (rule C6) carries one instruction. To get: "Type
what you have on a row; everything that needs it follows." To craft: "In order: each craft comes after the crafts that
make its materials." Wanted: "What this list is for. Add items above; mark one done when you hold it." The empty state
keeps its three numbered steps (rule E1). "You type what you have. This app never reads the game." stays once per
screen (W5).

**Phone, 360 to 390 px.** Rows keep need and have, the coordinates and "closes" (L8); "window length from Teamcraft
data" is said once per screen; the status line folds away 6 seconds after the last change (kept while it has focus) and
"Undo last change" stays in List settings; no sideways scroll.

## 5. Every known problem: the fix or the proof

Tests named `replay`, `LE-`, `ST-` are in `tracker/tests/lists-engine.test.js` and `lists-store.test.js`; C-numbers are
browser checks in `check.js`. "New" checks take the next free ids; the builder reports the ids used.

| Problem | Status | Pinned by |
| --- | --- | --- |
| #983 multi-yield totals | already fixed | `replay #983`, LE-3, C171; LP-2 adds real items |
| #2971 removing a finished item | already fixed | `replay #2971`, LE-5, LE-13 |
| #1721 used-up materials still "acquired" | already fixed | `replay #1721`, LE-CE2 |
| #559 trades not one for one | already fixed | `replay #559`, LE-8; LP-8 on real trades |
| #2896 crafted collectables | already fixed | `replay #2896`, LE-7, C169 |
| #3113 required HQ lost on copy | fixed for a copy; sharing is not built (blueprint phase 7) | `replay #3113` |
| #40, #39 | already fixed | `replay #40 and #39`, ST-1 |
| #1119 buy or gather per list | already fixed, per character (owner Q4 of 2026-11-22) | C150, C163, LE-18 |
| #543 prefer the merchant when cheaper than crafting | partly: merchant first, "Craft it instead". Fix: the opened row shows the merchant price beside the market cost of the materials when all are priced | LE-17, C161; new check in P10 |
| #2479 ignore tribal vendors | open: the pinned shop file marks no allied-society seller. P4 looks for a marker in Teamcraft's files; found: an "allied society" word on the seller and a list setting; not found: escalate | new test in P4, or the escalation |
| #2951, #2622 ignore vendor items | already fixed: "I have enough of this" and the order of ways | C163, LE-R18 |
| KupoTradeMaster (craft or buy per row) | already fixed | C162, C163 |
| #922, #1196, #2400 slow large lists | fixed while sections were closed; opening all changes this: Q2 and the new 500-item check | C154 restated in P8 |
| #1336, #2064 splitting and combining | already fixed (combined view) | C152 |
| #576 stale lists after a patch | already fixed | C157, C170, `lists-patch.test.js` |
| Lists lost without an account | lists live in the shared save with backup and sync; the probable sync fault S1 is not part of this work (section 8) | `lists-model.test.js` (devices) |
| #277, #1661 shared lists damaged | not applicable: no shared editing | none |
| #2269 project phases | already fixed | C151, C187, ST-R4; LP-10 |
| #675 hide completed | already fixed; now also covers done To get rows | C153; new check in P8 |
| Layout system confuses | one view, no layout editor; the instruction lines | new check in P12 |
| List from a crafting-log tier | already fixed | C164 |
| #1909 recipe finder adds crafted items back | not applicable: there is no recipe finder | none |
| Inventory read from the game, and its bugs | not copied, by rule; entry made fast instead | new check in P8 (L2) |
| L1 closed sections | fix | new check in P8 |
| L2 lost cursor, no amount box | fix (D5, D12) | new check in P8: real clicks and keys into three boxes in a row |
| L3 prices only in one open section | fix | new check in P10; C166 and C155 keep passing |
| L4 "WANTED" on a finished item; "Finished" as a button | fix | new check in P12 |
| L5 adding | fix | new check in P8 |
| L6 wrong route claim, no map link | fix (D11) | new engine test LE-R2f in P5; C178 and C192 keep passing; map in P11 |
| L7 one "to earn" sum; jargon on an uncovered craft; reload goes to Your lists | fix | new checks in P10, P12, P8 |
| L8 phone: Undo bar, lost coordinates and "closes", unexplained "Teamcraft" | fix | new check in P12 at 360 and 390 px |
| Sungilt Aethersand as a scrip trade | fix: the row shows reduction and its timed node; which way the plan picks: Q6 | LP-4; new test in P4 |
| Wrong information not yet known | found by P1, fixed in P3 | LP-1 to LP-13 |

## 6. The look (this section is the move's look spec, `docs/design-rules.md` section 12 step 1)

Today's Lists look is kept (count blocks, slash, ledgers, job icons, stamps) and moved to look B. Each screen is added
to `LOOKB_MOVED` in `check.js`, so C197 to C202 measure it at 1440 and 360, default light and Azure Dragoon dark.

| Screen | Its one idea | Answer band (C8): huge figure; blocks | Chapters (C6) and ledgers (C7) |
| --- | --- | --- | --- |
| Your lists | every list with what is left on it | lists; ready, in progress, done | one chapter per character; a list is a row with its left-to-get figure |
| To get | what to fetch, by where | rows left to get; open now, later, done | one chapter per way (merchant, crystals, gather, trade, market, currencies, other, not typed, left over); zone and seller sub-heads stay |
| To craft | crafts in order | crafts left; can make now, waiting, done | one chapter per job block, numbered in crafting order |
| Wanted | what the list is for | items wanted; ready, to do, done | one chapter, one ledger |
| Combined view | several lists against one stock | as To get and To craft | as To get and To craft |
| From the crafting log | a log page's missing recipes | missing recipes; none | one chapter |
| Sheets (new list, settings, order of ways, prices), empty states | unchanged in form | none (not module screens in the sense of C8) | shared parts only (M6) |

Rules that apply to every row: T7 (the figure is the data face 600 at 15 to 20 px; the count block is the row's state
block and may keep the display face), C7 (dotted leader from the name to the figure from 701 px), K9 (a row and its
block take one state role: green `ol-r-back` a node open now or a craft that can be made now; blue `ol-r-out` a node
that opens later; amber `ol-r-idle` a craft waiting for materials or a price an hour old; hatched `ol-r-locked` no known
way or a book not ticked; ink `ol-r-slab` done or no state; red `ol-r-bad` a failed price fetch). The kinds (craft,
gather, merchant, market) stay as a word and an icon and no longer colour a row or a block, so
`docs/lists-colour-roles.md` and its generator change in P7. Also A1, A2, A6, F1 to F5, S1, S2, P1, P2, P2a, P3a, P4, P8.

**Purpose fields at rest (F1):** the add search and "Amount to add" in the list head; the have box on a row.
**Departures that need the owner:** P6 against "everything open" (Q2); A2 against a have box at rest on a phone (Q3).
If the mock-ups measure the phone's first row below 273 px with the add box in the head (P3a), that is a third, asked
with the measured figure before P7 starts.

## 7. Work items, in build order

Every item: on `claude/lists-rebuild`; only the files named plus the built copies `npm run build` rewrites, committed
with the source; never merge or push to `main`; report what ran and what did not. **Acceptance for every builder item
unless it says otherwise:** `npm run build` twice (the second changes nothing), `npm run test:unit`, `npm run
test:browser`, `npm run check`. Sizes: S up to 150 changed lines, M up to 500, L more.

**P0. Baseline and addresses (Haiku clerk; S).** Files: none. Steps: `npm ci`, `npm run build`, `npm run test:unit`;
note from `tracker/command-center/evidence/checks.json` whether C150 to C202, DR1 and LV2 pass. Fetch only the response
status and size of: `https://raw.githubusercontent.com/ffxiv-teamcraft/ffxiv-teamcraft/70429e214dc952be23114df514a18223dc429449/libs/data/src/lib/json/recipes.json`
and the same path for `reduction`, `drop-sources`, `venture-sources`, `voyage-sources`; then find where
`cdn.ffxivteamcraft.com` serves the same files and the per-item "extracts" file, by reading the live site's own
requests. Acceptance: a table of address, status, size; `git status` clean. Escalate if: a check fails before any
change; `recipes.json` is not at the pinned commit; the CDN serves none of the files.

**P1. The parity harness (Sonnet builder; L).** Files: `tracker/tools/lists-parity.js` (new: `items`, `fetch`,
`report`), `tracker/tests/fixtures/teamcraft/` (`README.md`, `items.json`, `pinned.json`, `current.json`,
`differences.json`), `tracker/tests/lists-parity.test.js`, `package.json` (`test:unit`), `tracker/data/SOURCES.md` (one
paragraph, as the Universalis one). Steps: section 3. The tool sends a generic client name, nothing about this project.
Downloads go to the scratch folder, never the repository; only the trimmed files are committed. LP-13's "no open `ours`
entry" is written but switched off by one named constant until P13. Acceptance: `node --test
tracker/tests/lists-parity.test.js` passes offline; the control in LP-1 fails a doctored copy; `node
tracker/tools/lists-parity.js report` prints every difference with its class empty. Escalate if: fewer than 30 items
meet the rules; a fixture passes 600 kB; our plan cannot be made craft-first without an engine change.

**P2. The live cross-check (Sonnet builder; M).** Files: `tracker/tests/fixtures/teamcraft/live-<date>.json`,
`lists-parity.test.js` (one test, LP-14). Steps: section 3, "The live layer"; a guest session, the ad script stubbed as
in the review, no account, nothing typed that names this project. Acceptance: LP-14 passes, or the walk was corrected
and LP-2 rerun. Escalate if: the site cannot be driven in two attempts (then the pull request says the live layer is
missing, and every `teamcraft` ledger entry is marked "checked against their files only").

**P3. Triage and our-bug fixes (Sonnet builder; M to L, by the count found).** Files: `differences.json`; for each
`ours` entry the file at fault (`tracker/tools/lists-data.py`, `tracker/data/lists.json`, `engine.js`) and
`lists-data.test.js` or `lists-engine.test.js`. Steps: class every difference by section 3's rules; per `ours` entry: a
failing test first, the fix, the entry's "fixed by". Entries answered by P4 or P5 name that item. Acceptance: no
difference without a class; every fixed entry gone from `report`. Escalate if: more than 25 `ours` entries remain after
P4 and P5 (plan again); a fix changes a plan total that LE-1 to LE-19 or the model test pins; a class is unclear.

**P4. Data: sources, merchant positions, fish facts (Sonnet builder; L).** Files: `tracker/tools/lists-data.py`,
`tracker/data/lists.json`, `tracker/tests/lists-data.test.js`, `tracker/data/SOURCES.md`, `command-center/build.js`
only if the page data needs the new tables passed through. Steps: from the pinned Teamcraft files add `sources`
`{item: {reduce: [item...], drop: [[monster, zone]...], venture: [kind...], desynth: [item...], duty: [name...],
voyage: 1}}` for items of the file only, at most six entries per kind plus a count of the rest; add X and Y to each
named seller in `npcs`; add per fish its time, weather and bait from `tracker/data/fish-tracker.json` (already pinned);
look for an allied-society marker (#2479). Each new table gets a stop rule and a count in `SOURCES.md`. Acceptance:
`python3 -I tools/lists-data.py --cache <scratch>` then `node tests/lists-data.test.js`; R6-1 pins unchanged; LP-4, LP-6
and LP-7 lose their entries. Escalate if: `lists/data.js` passes the 1.5 MB budget (say what could be trimmed, do not
raise it); a file is missing at the pin; the recipe count stop fires.

**P5. Engine: links, the route claim, currency totals (Sonnet builder; M).** Files: `engine.js`,
`tracker/tests/lists-engine.test.js`. Steps: `LISTS.links(data, plan)` (D9); `LISTS.chosenSpot` by D11 (choose as
today, then drop to the first spot every row whose zone holds no other row's chosen spot, repeating until nothing
changes; `why` only when `route` is above 0); `LISTS.currencyTotals(data, plan, sums)` giving one figure per currency
item. Pure, no clock, input unchanged. Acceptance: new tests LE-L1 (links both ways on a three-level tree, a trade and
a must-craft item), LE-R2f (the Wind Crystal case: a zone another item could use but did not choose gives the first
spot and no claim), LE-C1; LE-R2a to LE-R2e and LE-R7a pass unchanged. Escalate if: LE-R2a to c cannot hold with D11.

**P6. Mock-ups for the owner (Sonnet builder; M). Gate: nothing from P7 on starts before the owner approves.** Files:
`docs/lists-rebuild/mock/` (one static page per changed screen: Your lists, To get, To craft, Wanted, an opened To get
row with links, sources, price and position, the timed line, the phone's row), loading the site's fonts, `one-look.css`
and theme script, with real names from `lists.json` and example figures labelled as examples; screenshots at 1440 light
and 360 and 390 dark; beside each the measured figures of C6, C7, C8, T7, P2, P3a, A2. Draw Q1's two forms, Q3's forms
and Q5's forms so the owner chooses from pictures. Acceptance: the pages open from the file system; the figures are in
the hand-back; the bold test sentence per picture. Escalate if: a screen cannot meet a rule (list rule and measure).

**P7. Lists into look B, behaviour unchanged (Sonnet builder; L).** Files: `src/lists/lists.css`, `lists.js` (markup
only), `check.js` (`LOOKB_MOVED`, DR1 and LV2 where a measured figure is replaced by a look-B one),
`tracker/tests/lists-roles.test.js`, `tools/lists-roles.js` and `docs/lists-colour-roles.md` (K9). Steps: section 6, as
approved in P6. Acceptance: C197 to C202 pass with the Lists screens in the count; C196 (drift) passes; every C150 to
C195 passes; pictures regenerated. Escalate if: a check must lose an assertion rather than change a figure.

**P8. Entry that keeps up (Sonnet builder; L).** Files: `lists.js`, `lists.css`, `check.js`. Steps: D5 (focus, typed
text, caret and scroll restored after every redraw, keyed by row and field); D12; the have box at rest from 701 px (and
on the phone as Q3 was answered); all sections open, the closed ones and the last list, view and step remembered (D6;
a private window simply forgets); a list opens on To get; D8; the add box in the head of all three views, Enter adds
the first match, the box clears and keeps the cursor, "Amount to add"; Q2's answer. Acceptance: new checks: three have
boxes typed in a row with real keys and one click, all three saved; a reload returns to the same list and view; a
closed section stays closed; Enter adds once and a second Enter adds nothing; a covered row stays and reads done; 500
wanted items meet Q2's budget. Escalate if: restoring focus breaks C195; a save in flight loses a typed value.

**P9. Connected rows (Sonnet builder; M).** Files: `lists.js`, `lists.css`, `check.js`. Steps: section 4 "Connected",
from `LISTS.links`. Acceptance: new check on real data: typing stock on a material changes the figures of its craft and
of the wanted item without a reload, the status line names them, each "Used in" link lands on its row with the focus
there, at 1440 and 360; P2 and P4 row heights hold. Escalate if: the facts line no longer fits 96 px on the phone.

**P10. Prices and currencies (Sonnet builder; M).** Files: `lists.js`, `lists.css`, `check.js`. Steps: ask the price
service for every row of the shown plan that can be sold on the market (its own batches of 100 and 15-minute rule
unchanged); price in the opened row, at rest on market rows; the #543 line; one figure per currency. Acceptance: new
checks with the stand-in service: a gather row shows its price with every section state; three currencies show three
figures and no sum; C155, C166, C174, C179, C191 pass. Escalate if: a list needs more than 10 batches in one attempt.

**P11. Sources, spots and time (Sonnet builder; M).** Files: `lists.js`, `lists.css`, `check.js`. Steps: the sources of
P4 on the opened row, in words with their kind; fish time, weather and bait; merchant position; "Show position" as Q5
was answered; the "Timed now and next" line; the countdown; the alarm as Q4 was answered; the plan's choice as Q6 was
answered. Acceptance: new checks at a fixed clock: Sungilt Aethersand names its reduction source and that item's node
and window; a drop names the monster and zone; no row of the item set says "No way to get this is known" unless the
ledger says the data has none. Escalate if: a source needs a figure the data lacks (show "amount varies", never a number).

**P12. Words and states (Sonnet builder; S).** Files: `lists.js`, `check.js`. Steps: the chapter lines of section 4;
L4 ("ready", "Mark done", "Not done"); L7 (the uncovered-craft sentence in plain words: "You recorded more crafts than
the materials you typed cover. Check what you have."); L8. Acceptance: new checks at 1440, 360 and 390. Escalate if: a
check quotes a sentence that must change (change the check in the same item and say so).

**P13. The gate (Sonnet builder; S).** Files: `lists-parity.test.js` (the constant), `differences.json`, the evidence
pictures. Steps: switch on "no open `ours` entry"; run every suite; one bold-test sentence per picture; list every
difference between the built screens and the approved mock-ups. Acceptance: all suites pass. Escalate if: an `ours`
entry is still open.

**P14. Built copies and leftovers (Haiku clerk; S).** Files: none. Steps: `npm run build` twice, `git status`; search
the diff for personal names, addresses, private paths, keys. Acceptance: clean. Escalate if: anything is found.

Records in `docs/STATE.md` and the ship decision are the orchestrator's and the owner's.

## 8. Risks, what cannot be tested here, and the first thing to verify

- **First: P0's addresses.** If Teamcraft's recipe file is not where section 3 expects, D1 falls back to the live site
  for counts and P1 is planned again.
- The `pinned` snapshot comes from the files our own data was built from, so for gathering and merchants it tests our
  tool, not Teamcraft's truth; only `current` and the live layer are independent. Teamcraft itself can be wrong; a
  `teamcraft` class needs game-sheet proof.
- We do not know what the owner saw as wrong. The harness covers 30 to 50 items; the owner's cases may be outside them.
- Opening everything and fetching every price make large lists heavier; Q2 and P8's 500-item check carry this.
- The data file is near its size budget; the sources table may not fit (P4 escalates).
- The window length is still Teamcraft's figure, unproved against the game's sheet; it stays labelled.
- S1 (a sync with no characters may replace unsynced Lists changes) is not fixed here; it can still lose progress.
- Reviews of this work by Claude tiers are same-family, not independent.
- **Cannot be tested here:** the game itself (a node really open, a price really paid); Teamcraft on a phone or after a
  reload; Firefox, Safari and a real phone; the live price service (a stand-in is used); a sound or a notification
  prompt on a real device.

## 9. Owner questions (not decided here)

**Q1. One page or three views.** Teamcraft shows everything to gather, buy and craft on one page.
- A. Keep the three views (To get, To craft, Wanted), open on To get, with links that jump between rows of different
  views. Cost: none beyond this plan. Risk: materials and crafts are still on separate screens. Fairly sure it works.
- B. One page per list: wanted items, then everything to get, then the crafts, as chapters; the side rail jumps to a
  chapter. Closest to Teamcraft. Cost: about two more builder items and about 45 checks reworked. Risk: long page on a
  phone; more to go wrong in one pull request.
- C. Keep things as they are (three views, opening on Wanted, no links). No cost; the owner's "not connected" stays.
- Recommendation: A, with both drawn in the mock-ups so the choice is made from pictures.

**Q2. Everything open, and large lists.** A house rule says long content starts closed, for speed.
- A. Open everything, but a section with more than 40 rows shows 40 and "Show all N". Cost: small. Risk: little.
- B. Open everything always. Cost: none. Risk: a 500-item list may be slow; not measured yet.
- C. Keep things as they are: every section closed on every visit. No cost; the review's first complaint stays.
- Recommendation: A. It changes rule P6 to "long means more than 40 rows".

**Q3. Typing an amount on a phone row.** A house rule allows one button and the row's opener on a phone row.
- A. The have figure on the row is itself a small number box (no minus and plus); "Have all" moves into the opened row.
  One tap to type. Cost: small; changes rule A2 for Lists rows. Risk: a tight row at 360 px; drawn first.
- B. Both the box and "Have all" at rest. Fastest. Risk: crowded; likely breaks the 96 px row.
- C. Keep things as they are: open the row, then type. No cost; the slow phone entry stays.
- Recommendation: A.

**Q4. Alarms.** An earlier decision left alarms to a later Gathering module.
- A. Countdown only, plus the "Timed now and next" line. No cost beyond this plan. Risk: you must look at the page.
- B. A as well as an "Alarm" switch on a timed row: a short tone and a flash when its node opens, only while Lists is
  open, kept on this device. Cost: one small item. Risk: browsers may mute sound until you click once.
- C. B plus browser notifications when the tab is in the background. Cost: one more item; asks for a permission. Risk:
  unreliable on phones.
- D. Keep things as they are: the next window in words, updated every 15 seconds.
- Recommendation: B.

**Q5. "Show position" for a spot.** Teamcraft shows the game's map with a marker.
- A. A small drawn square of the zone's grid with the spot and the nearest aetheryte marked, from the coordinates.
  Works offline, no game artwork. Cost: small. Risk: no landmarks, so it shows direction and distance only.
- B. A link that opens Teamcraft's own map page in a new tab. Cost: tiny. Risk: needs a connection; sends players out
  of the app, which you ruled against for the Tracker's information windows.
- C. The game's real maps inside the app. Cost: large (dozens of megabytes, Square Enix artwork in a public
  repository). Risk: size and rights.
- D. Keep things as they are: coordinates in words.
- Recommendation: A.

**Q6. Items that come from aetherial reduction (the Sungilt Aethersand case).** Today the plan trades scrips for them.
- A. Treat reduction as gathering: the plan sends you to the timed node of the item you reduce, says "amount per
  reduction varies", and the scrip trade is one tap away. Cost: one small engine item. Risk: the plan cannot count how
  many to gather.
- B. Keep the scrip trade as the plan and show the reduction source on the row. Cost: none beyond this plan.
- C. Keep things as they are: scrip trade, no mention of reduction.
- Recommendation: A, because your order of ways puts gathering before other-currency trades.

**Q7. If the comparison shows our game data is older than Teamcraft's** (ours is 7.57h1 of 2026-10-20).
- A. Refresh every module's game data in a separate pull request after this one. Cost: one data round (the checklist in
  `SOURCES.md`). Risk: until then newer items differ from Teamcraft.
- B. Refresh inside this pull request. Cost: the same round, and a much larger pull request to review.
- C. Keep things as they are: no refresh planned; the differences stay listed as "data age".
- Recommendation: A.

**First item to run:** P0.

## 10. Owner decisions and amendments (2026-11-30)

- **Q1:** A, three views (To get, To craft, Wanted), opening on To get, linked between rows. Both layouts are not drawn;
  the mock-ups show A.
- **Q2 to Q7:** the owner accepted every recommendation: Q2 A (open; 40 rows per section, then "Show all N"; rule P6
  reads "long means more than 40 rows" for Lists); Q3 A (the phone row's have figure is the box; "Have all" in the
  opened row; rule A2 amended for Lists rows); Q4 B (countdown and an Alarm switch, tone and flash while Lists is open,
  device-only); Q5 A (a drawn zone grid, offline); Q6 A (reduction planned as gathering, the scrip trade one tap away);
  Q7 A (a data refresh, if needed, in a separate pull request after this one).
- **P0 result:** build twice clean, unit tests pass, C150 to C196, DR1 and LV2 pass in the committed evidence (C197 to
  C202 not yet in it). The five data files are at the pinned commit on `raw.githubusercontent.com` (recipes 13.6 MB,
  reduction, drop, venture and voyage sources). The CDN does not serve the plain files by name; `current` therefore
  reads the repository's default branch at a recorded commit (section 3 amended).

## 11. After triage (P3, 2026-11-30): amendments and the recipe-choice item

**Owner decision, several recipes:** when an item has more than one recipe, Lists shows all of them and the player
chooses; neither a fixed first-recipe rule (Teamcraft) nor a fixed lowest-level rule (ours) is right. Until the player
chooses, the lowest-level recipe stays the default. The save already holds the choice (`targets[].recipe` for a wanted
item, `ways[].recipe` per owner and item for an intermediate; `tracker/src/core/save.js` 144 to 145), so `save.js` does
not change.

**P3 result:** 658 differences, ours 400 (all P4: seller positions 220, missing source kinds 168, fish facts 10, FATE
2), teamcraft 52 (node kind), choice 206 (workshop parts as projects 82, trade-currency lines 33, the merchant-first
default 20, merged unnamed nodes 71), age 0.

**P4 additions:** a `fate: [[name, zone, level]...]` source kind from `fate-sources`; per fish also hookset and tug,
and for spearfishing speed and shadow size where the pinned files have them; and **verify the 52 `teamcraft` node-kind
entries against the game's own gathering-point sheets** (not only Teamcraft's files): an entry stays `teamcraft` only
with a sheet row cited in `proof`; otherwise it becomes `ours` and is fixed in P4.

**P4b, project totals (Sonnet builder; S), after P4:** a parity test LP-15: for each workshop part in the set, the sum of
our project phases' materials (empty stock, every phase) equals Teamcraft's total for the part's recipe. If it does not,
the `choice` entries for that part become `ours` and are fixed. Files: `lists-parity.test.js`, `engine.js` only if a fix
is needed.

**P5a, recipe choice (Sonnet builder; M), after P5:** engine: `LISTS.recipesFor(data, item)` returns every recipe with job,
level, yield and ingredients, and a flag for recipes whose ingredients equal another's; `LISTS.plan` uses
`targets[].recipe` for a wanted item and `ways[owner.item].recipe` for an intermediate when set, else the lowest level.
Screen (in P8 to P12, drawn in P6): a row whose item has more than one recipe shows "N recipes" and a picker (job, level,
ingredients, "same ingredients as …"); the choice is saved per owner as above and the whole list updates at once.
Tests: add Titanium Ingot, Titanium Nugget and Darksteel Nugget (several recipes, seen live in P2) to the parity set;
LE-RC1: choosing each recipe in turn changes the totals to that recipe's walk; LE-RC2: an unknown or removed recipe id
falls back to the default and is kept as stored (never deleted). A browser check in P13 picks a recipe and reads the
totals.

Stored in ways[owner.item].recipe only (decided 2026-12-01): one recipe per owner and item across lists; targets[].recipe unchanged.

## 12. Mock-ups approved (owner, 2026-12-01)

- **The P6 mock-ups are approved** (`docs/lists-rebuild/mock/`, pictures in `docs/lists-rebuild/pictures/`). P7 on may
  start. Where a picture shows a section closed, that was only to bring an example row into view: in the app every
  section opens by default (Q2).
- **Phone exception P3b (owner):** on a 360 x 800 phone, Lists' To get with the "Timed now and next" line may start its
  first row up to 330 px below the header, with 3 rows at rest in view; without the line, P3a (273 px) applies. P7 writes
  P3b into `docs/design-rules.md` beside P3a and makes check C202 apply 330 px to that screen only when the line is
  shown; C202's broken copy must still fail.
- **The chapters' instruction line on the phone** (P6 finding 2): the shared stylesheet hides a chapter's italic line on
  phones, and restyling it from Lists would break rule M6. Decided: Lists shows its one-line instruction as its own
  module element directly under the first chapter head on the phone (layout, not a restyle of a shared part); the
  shared `ol-chap` stays unchanged.
- **Zone and seller sub-heads** (finding 3): rows are sorted by zone with the zone in the facts line, as drawn.
- **Aetheryte positions** (finding 4): P11 adds the aetheryte coordinates from Teamcraft's pinned `aetherytes.json` to
  the Lists data so the position grid marks the real aetheryte; until then the grid is not shown.
- **Wording:** a gatherable node that is always up reads "Gather"; a timed node open now reads "Open"; one word each,
  same green role (P12).
- **Phone exception P3c (owner, 2026-12-01):** while Lists shows its patch notice (once per game patch, until "OK, noted"), the phone's first row may start up to 313 px below the header, with 3 rows at rest in view. Check: DR1, which applies 313 px only on a screen where the `.patch-notice` element is shown and fails a notice-less screen whose first row starts at 297 px.
- **Opened Lists row on a phone up to 480 px (owner, 2026-12-01):** amends P2 and P2a for Lists (written as P2b in `docs/design-rules.md`): an opened row may be up to 480 px (was 360; P2a's 430 px for 5 or more crafters is superseded); P2a's 140 px at rest stays. DR1, C186, C209 and C213 measure 480 px; DR1's broken copy fails above it.
- **Opened Lists row on a phone raised to 600 px (owner, 2026-12-01):** raised from 480 after the fold and 3-name cap left Mastodon Leather at 583 px and Windspath Water at 485 px; every phone row type has the 'More for this item' fold; Used in and Made from show 3 names then 'and N more'. DR1, C186, C209 and C213 measure 600 px; DR1's broken copy pushes a drawer past 600 px and must still fail.
- **P13 result (2026-12-01):** "no open `ours` entry" is switched on and passes: open `ours` = 0 (261 ledger entries, 209 `choice`, 52 `teamcraft`), and the parity tool re-run leaves `differences.json` unchanged. `npm run build` twice changed nothing; `npm run test:unit` passes (parity test included); `npm run test:browser` passes (36, 22 and 9 tests, 0 failing); `npm run check` 228 of 228 passed, 1 not run (C26b, the browser's push service cannot be reached from the session). The built screens were shot against all 11 mock-ups at 1440 px light and 360 px dark (`docs/lists-rebuild/built/`, with `notes.md`): 15 unintended differences (U1 to U15) are listed there and none is fixed.
- **Rulings on the built screens against the mock-ups (2026-12-01).** Four are the owner's, two the orchestrator's.
  - Q1, List settings (owner): the list's name is the control, with a small gear after it, at every width; the bordered
    "List settings" button goes.
  - Q2, crafters (owner): both. Job and level in words at rest ("Blacksmith 50", as drawn) and the small job icon beside
    the words at rest. Every crafter stays listed in the opened row and in the picker. Closed phone rows stay at most 96 px.
  - Q3, "Trades need" line (orchestrator ruling): shown only on the "Trade for a currency" and "Currencies to earn" chapter heads.
  - Q4, minus and plus (owner): kept at rest on desktop rows (from 701 px), beside the single have box with "of N". A phone
    shows the box only, with minus / plus and "Have all" in the opened row. "Have all" leaves the closed desktop row (it
    goes in the opened row), as drawn. Rule F5 stands, no amendment.
  - Q5, "last opened" on Your lists rows (orchestrator ruling): keep "made <date>" from the save; the save is not changed.
  - Q6, totals (owner): the band and the rail count rows, as drawn; unit totals ("383 to get, 49 to craft") move to each
    view's tab line and to List settings. The summed "to earn" figure is removed everywhere; each currency is one figure.
  These replace the recommendations of the match-the-mock-ups spec, section 6, where they differ.
