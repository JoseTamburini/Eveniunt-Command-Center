# Teamcraft parity fixtures (Lists)

Read only by `tests/lists-parity.test.js` and `tools/lists-parity.js`; never by the app. See `docs/lists-rebuild-spec.md`, section 3.

| File | What it is |
| --- | --- |
| `items.json` | The item set (48 entries), chosen by rule from `data/lists.json` by `node tools/lists-parity.js items`: id, name, amounts 1, 3 and 10, the reason. `hq` and `coll` mark a wanted-item variant. Also the rule groups with the minimum and the count found, and the names the documents give that `lists.json` lacks. |
| `pinned.json` | Teamcraft's data files at commit `70429e21` (the Teamcraft commit of our data stamp), rows trimmed to the closure of the set. |
| `current.json` | The same files at commit `10df8f61`, the head of Teamcraft's default branch `staging` on 2026-11-30. |
| `differences.json` | The ledger: one entry per difference (key, test, item, field, ours, theirs, class, proof, fixed by). A class is one of `ours`, `teamcraft`, `choice`, `age`; empty until classed (work item P3). |

Source: FFXIV Teamcraft (MIT), `libs/data/src/lib/json/<name>.json` on `raw.githubusercontent.com`. Each snapshot records, per file,
its address (and, if a file could not be fetched, that it is absent: the test then reports the field as not compared, never as
equal). The closure is the items of the set, every ingredient of every Teamcraft recipe of those items, the parts of the two
workshop projects, and the currencies of the shops that give any of them. Rows keep Teamcraft's key names; recipes drop the
crafting-simulator numbers, monsters keep only their base id and the maps they appear on, npcs keep the name and position.
`pinned.json` and `current.json` together stay under 600 kB (the test checks it).

Regenerate (needs the network; the test never does): `node tools/lists-parity.js fetch [--cache DIR]`, then
`node tools/lists-parity.js report --write` (keeps the classes already given).

Findings of the rules, said plainly: in our data no item has gil sellers at different prices and no gil offer gives more than 1, so
the "merchant" group takes the items with the most sellers and a pack in another currency. "Mythril Bolt" is not in `lists.json`.
Teamcraft's walk takes, for an item with several recipes, the first recipe in the file (unverified assumption; ours takes the
lowest level). Not compared, because the fetched files do not hold them: zone names (only the consistency of our names against
Teamcraft's zone ids is checked), folklore book names (only whether a book is needed), fishing windows and weather, and project
phases (LP-10).
