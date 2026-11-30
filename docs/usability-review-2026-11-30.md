# Usability review: the Atelier against Raphael, Lists against Teamcraft (2026-11-30)

**Why.** The owner tried to use Lists, found it unusable and went back to Teamcraft, and asked for both crafting modules to
be tested against the tools players already use: the Atelier against Raphael (raphael-xiv.com), Lists against FFXIV
Teamcraft (ffxivteamcraft.com).

**How.** Two hands-on tests, one per pair, played as a first-time player doing the same real tasks with the same items in
both apps, at 1440 x 1000 and 390 x 844, driven through a browser (Chromium, Playwright). Our modules ran from the built
site in this repository (the same files that are published). Raphael and Teamcraft ran live; Teamcraft as an anonymous
guest, with its ad script stubbed (a blocked ad host crashed its page routing) and its analytics left blocked. The main
blocker (A1) was reproduced a second time, separately. The testers recorded page text and timings, not pictures.

**Limits.** Same-family testing: Claude models tested Claude-built modules, so this is not an independent audit.
Teamcraft could not be checked on the phone or after a reload (it drew no page in a second tab). Nothing was tried in the
game itself (pasting a macro, gathering). Firefox, Safari and a real phone were not used.

## Verdict

- **Atelier:** the solver is as good as Raphael's (same rotations for every input tried), but **the form loses what you
  type**, so a player can copy a macro made for the wrong stats without being told. Two more faults make it slow or
  confusing. Fixable without touching the solver.
- **Lists:** finishes every task and holds the same data as Teamcraft (same 27 materials, same crafts and counts for the
  test items), but is **slower to work from**: it opens on closed sections, drops the cursor after every edit, hides
  prices and makes one wrong route claim. Teamcraft is not better everywhere (its adding is clumsier, it needs an online
  account, it is slow here), but it lets you see everything and type amounts quickly, which is what a list is for.
- **Gap to close with the owner:** the tester found Lists slow but usable; the owner found it unusable. What stopped the
  owner may be something a first-time test does not hit (a long list, the phone, a sync, master books). See the
  probable sync fault (S1) below, which could lose progress.

## Atelier against Raphael

Same input, same result: Archeo Kingdom Partisan 29 steps, 52% HQ (quality 12,659) in both; with HQ food and medicine 34
steps, 89%; Control 5000, 64%; the collectable Rarefied Claro Walnut Fishing Rod, tier 3 in 20 steps; the Cosmic EX+
Hardened Survey Plank, 83%. First solve 13.6 to 16.7 s in Raphael, 10 to 20 s in ours. First macro: 8 steps in Raphael,
10 in ours (two inputs silently failed).

| # | What happens | Why it matters | Cause | Fix | Severity, size |
| --- | --- | --- | --- | --- | --- |
| A1 | Typing stats: after a change, moving to the next field loses what you type there (typed 5000, 4900, 650; Control stayed 4800). The first click on Solve after typing does nothing. | A macro for the wrong stats, with no warning. | Any stat change rebuilds the whole crafter pane, inputs and Solve button included (`crafting/atelier/src/atelier.js` 1259, 761, 769). The tests set stats with a synthetic event (`crafting/atelier/tests/atelier.test.js` 33). | Update the value as it is typed; refresh only the boosted-stats line and the targets, never the inputs or Solve. A test that clicks, types into three fields in a row and clicks Solve once. | Blocks the task; small to medium |
| A2 | "Active job only" is ticked by default: a Blacksmith recipe searched on Carpenter shows "0 recipes found". After unticking, picking it keeps Carpenter's stats. | The player thinks the recipe is missing, or solves with the wrong job. | Default filter; `selectRecipe` (1232) never changes the job. | Search all jobs while text is typed; picking a recipe switches to its job. | Slows, can mislead; small |
| A3 | Below the target, two extra full solves run in the background (about 40 s), also on normal recipes and on results from history; a stat change does not stop them, so the next solve waits (37.6 s against Raphael's 13.5 s). The message says "the macro still does not become reliable" on a normal recipe. | Long waits and a wrong warning. | `escalate` (552); only `S.solving` is cancelled (475); message at 892. | Run it only for expert recipes, or on a button; stop the worker whenever a setting changes. | Slows; small |
| A4 | Expert verdict contradicts itself: the macro reaches the target "in 21% of simulated crafts", the live guide "at least ~4%", and the macro is still "Not recommended". | The player cannot tell what to use. | 873 | Recommend the guide only when its estimate beats the macro. | Confuses; small |
| A5 | Any stat change clears the result and brings back the intro text. Raphael keeps the old result with "Some parameters have changed since last solve". | The player loses the reference while adjusting. | `configChanged` sets the result to nothing (1259). | Keep the result, marked out of date, until the next solve. | Polish; small |
| A6 | Numbers out of range are clamped silently (CP typed as 650620 became 2000 and gave a 100% macro). | A typo gives a false result. | Field limits | Say "CP is at most 2000" beside the field; do not solve until fixed. | Can mislead; small |
| A7 | Phone: the search box sits under the Command Center notice (y 477); Solve at y 1315; the first macro card at y 1765 after the jump to the Macro tab. | Long scrolls for the main path. | Layout | Search first; Solve in a fixed bar (as the look rules already plan); land on the first macro card. | Slows on phone; medium (part of the Atelier look move) |

**Ours is better at:** remembering results (a repeat solve after a reload takes 0.4 s; Raphael solves again, 13.7 s);
food and medicine labelled "HQ" in words; Cosmic missions grouped by planet and class; crafter configs paste both ways
with Raphael; macro cards copy as 15 lines with the split, waits and order clear.

## Lists against Teamcraft

| Task | Teamcraft | Ours |
| --- | --- | --- |
| First list (one endgame craft) | About 9 actions, 28 to 40 s: search page, icon-only "+", "Pick a list" panel, New list, name, Submit, then open it from a pop-up. No setup. | About 10 actions, page ready in 2.4 s. No setup (uses "No character" and North America prices). |
| Add two items, change a quantity | Back to the search page for each; quantity only grows by adding again; no edit box found. | One add box; quantity in the row's details. Better. |
| What to do first | Every panel open: crystals, timed nodes, gathering by zone, drops, pre-crafts by tier, items; alarm with countdown, "See on map", folklore and venture icons on rows. | Four closed sections on every visit; gathering by zone with the nearest aetheryte and timed windows; crafts by job in order. |
| Record progress | A number box on every row: type, Enter, next. | Works, but the cursor is lost after every entry; a partial amount needs the row opened (phone). |
| One item done | Only the "x1" disappears; no word. | Still says "WANTED"; "Finished" reads like a status, not a button. Both weak. |
| A material's price | No price for a guest; a link to Universalis. Currency totals kept apart. | Only rows in an open "Buy on the market" section get a price; currencies summed into one number. |
| Phone, reopen | Not tested (no page in a second tab or after reload). | No sideways scroll; list and progress survive reload; the Undo bar never leaves (156 px of 844 covered with the tab bar). |

| # | What happens | Cause | Fix | Severity, size |
| --- | --- | --- | --- | --- |
| L1 | "To get" opens as four closed sections on every visit; nothing to work from until each is opened. Teamcraft opens all. | `tracker/command-center/src/lists/lists.js` 14 (`open: {}`), 846 | Open all by default; remember per list what the player closed. | Slows every task; small |
| L2 | The cursor is dropped after every edit, so typing several amounts needs a click each; no always-visible amount box. Teamcraft has one per row. | Every edit redraws the page (same pattern as A1). | Keep focus across a redraw (or redraw only the row); an amount box on each row at rest from 701 px, Enter saves and moves on. | Slows the core task; medium |
| L3 | Prices load only for rows in an open "Buy on the market" section. | `lists.js` 858 | Fetch prices for every tradable row (within the price service's limit) and show them in the row's details; total each currency separately. | Task fails; medium |
| L4 | A finished item (have 1 of 1) still says "WANTED"; "Finished" reads like a status. | Row state | Show it done when have reaches need; name the button for what it does ("Mark done"). | Confuses; small |
| L5 | Adding: Enter does nothing; the typed name stays after adding, so a second click adds it twice; the "Amount" box is easy to read as the list's quantity. | `lists.js` 1443, 1388 to 1391 | Enter adds; clear the box after adding; label "Amount to add". | Slows; small |
| L6 | "Chosen: on your route in The Rak'tika Greatwood" for Wind Crystal when nothing else goes there. | `tracker/command-center/src/lists/engine.js` 576 labels any spot but the first "on your route"; 549 to 551 count every possible spot. | Say "on your route" only when another stop of the list is in that zone; otherwise name the spot plainly. Add a map link per spot, as Teamcraft does. | Misleads; small |
| L7 | "116 TO EARN" adds tomestones, gemstones and scrips into one number; a craft marked made with nothing typed is accepted with a jargon warning; a reload returns to "Your lists", not the open list. | Head totals; craft rule; routing | One figure per currency; plain wording; reopen the last list. | Polish; small |
| L8 | Phone: the Undo bar stays (92 px); rows drop coordinates and have/need; a timed row reads "open now, in about 5 min, Teamcraft" ("closes" lost; "Teamcraft" unexplained). | Phone layout | Let the bar fade after a few seconds; keep "closes", the coordinates and have/need on the row; say "window from Teamcraft data" once per screen. | Slows on phone; small |

**Copy from Teamcraft:** everything open at first; an amount box on every row; an alarm with a countdown on timed
nodes; a map link per spot; folklore and venture marks on gathering rows; currency totals kept apart.
**Deliberately not:** icon-only buttons; adding items from a separate search page; a dozen header tools; an online
account in the way of a local list.

## Across both modules

- **One cause behind A1 and L2:** a change redraws the whole pane, which destroys the field the player is typing in. One
  rule fixes both: a redraw never replaces the field that has focus (or only the changed part is redrawn), and every
  module gets a browser test that types into several fields in a row with real clicks and keys.
- **S1, probable data loss (found earlier, not run):** with no characters, a sync from Settings or Home may replace
  unsynced Lists, Atelier and Submersibles changes with the cloud's (`tracker/command-center/src/settings.js` 294,
  `tracker/src/core/merge.js` 38 to 40). If it happens, a player's ticked progress disappears, which would make Lists
  feel unusable on its own.

## The owner's answer (2026-11-30)

**What stopped the owner:** "Information was wrong, things were not connected between each other. ... I was expecting a
Teamcraft-like usability, with a revamped UI (which you def delivered) but it's clunky and no idea how it is supposed to
work because for me it does not." This is more than the slowdowns above: the first-time test did not hit wrong
information beyond L6 (the route claim) and one source choice (Sungilt Aethersand offered as a scrip trade where
Teamcraft shows a timed node), and it did not judge whether the parts read as connected.

**Decision: fold the fixes into the look moves.** Each module's fixes go into its own look-move pull request, in the
owner's order: Lists first (L1 to L8, plus the owner's points), then the Atelier (A1 to A7), then the Tracker, Home and
Settings, and Submersibles. The Atelier's lost-stats fault (A1) stays in the live app until its move.

**What the Lists move must answer, from the owner's words:**
1. **A Teamcraft-like way of working.** A player who knows Teamcraft can use it without instructions: add items, see
   everything to gather, buy and craft at once, type amounts on the row, and watch the rest of the list follow.
2. **Connected.** Every row shows what it feeds and what it needs: an intermediate links to its materials and to the item
   it is for; typing what you have, gathered or crafted updates every row it touches, visibly; a finished item says so
   and its rows follow.
3. **Right information.** Before the move, collect the owner's examples of wrong information and check every source
   choice and every claim the screens make (route, windows, prices, sources) against the game data and Teamcraft; each
   one found gets a test.
4. **Says how it works.** The first screen says in one or two lines what the list does and what to do next; nothing
   needs guessing.
