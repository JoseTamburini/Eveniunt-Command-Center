// Independent adversarial tests for the gathering/fisher data and plan functions,
// executed against the real pinned gathering.json and fisher.json.
'use strict';
const { G, gatherDoc, fisherDoc, gather, craft, check, eq, rejects } = require('./lib');

const v = G.validate(gatherDoc, craft);
const F = G.validateFisher(fisherDoc, gatherDoc, craft);
const by = v.byId;

check('A1 real pinned gathering data passes full reconciliation', () => {
  eq(v.counts, [[54, 54, 52], [45, 45, 45], [30, 30, 30], [30, 30, 30]]);
  eq(v.byId.size, 475); eq(v.dual, 16); eq(v.union, 1699);
});

check('A2 real pinned fisher data passes full reconciliation', () => {
  eq(F.counts, { spots: 192, places: 35, fish: 738, fshMissions: 157, fshMissionsWithRequiredFish: 29, requiredFish: 32, requiredMatched: 32 });
});

// Independent data audit beyond the module's own validate(): things validate() does not check.
check('A3 all 32 required-fish targets resolve to exactly one source spot', () => {
  const targets = gather.flatMap(m => G.requiredSpots(m, F));
  eq(targets.length, 32);
  eq(targets.every(t => t.spots.length === 1), true);
});

check('A4 fisher display names contain duplicates (distinct item IDs share names)', () => {
  const names = Object.values(fisherDoc.names);
  eq(names.length, 738);
  eq(new Set(names).size < names.length, true);
});

check('A5 every FSH mission place has at least one source spot row', () => {
  const fsh = [...by.values()].filter(m => m.job === 'FSH');
  eq(fsh.length, 157);
  eq(fsh.every(m => (F.byPlace.get(m.placeNameId) || []).length >= 1), true);
});

check('A6 enrichment name coverage is exact (193 items, 77 places)', () => {
  eq(Object.keys(gatherDoc.enrichment.items).length, 193);
  eq(Object.keys(gatherDoc.enrichment.places).length, 77);
});

check('A7 no gathering mission has an empty name or zero-id', () => {
  eq(gather.every(m => typeof m.name === 'string' && m.name.trim() && m.id > 0), true);
});

check('A8 previousMission chains never cycle (walk to root)', () => {
  for (const m of by.values()) {
    let cur = m, steps = 0;
    while (cur.previousMission !== null) { cur = by.get(cur.previousMission); steps++; if (steps > 500) throw new Error('cycle at ' + m.id); }
  }
});

// ---- plan-function arithmetic: novel edge cases not asserted in core.test.js ----
check('B1 yieldPlans rejects out-of-range and non-whole inputs', () => {
  rejects(() => G.yieldPlans(100000, 4, 2));
  rejects(() => G.yieldPlans(500, 100, 2)); // attempts > 99
  eq(G.yieldPlans(99999, 99, 3).single.uses, 99);
  eq(G.yieldPlans(500, 4, 3).node.extra, 8); // 2*attempts
});

check('B2 observedScorePlan clamps at/above gold and rejects chain > 8', () => {
  const m = by.get(887);
  eq(G.observedScorePlan(m, 9999, 0).gap, 0);
  eq(G.observedScorePlan(m, 2850, 8).boonsOnly, 0);
  rejects(() => G.observedScorePlan(m, 0, 9));
});

check('B3 observedCollectPlan boundaries at tier edges', () => {
  const m = by.get(913); // lowest reported band starts at 150
  eq(G.observedCollectPlan(m, 0, 150).minPoints, 1);     // first tier inclusive
  rejects(() => G.observedCollectPlan(m, 0, 149));       // below lowest reported band
  eq(G.observedCollectPlan(m, 0, 1000).maxPoints, 40);   // top of range
  rejects(() => G.observedCollectPlan(m, 0, 1001));
  const n = by.get(916); // distinct mission, lowest band 350
  rejects(() => G.observedCollectPlan(n, 0, 349));
  eq(G.observedCollectPlan(n, 0, 350).minPoints, 10);
});

check('B4 observedReductionPlan never returns negative gaps', () => {
  const m = by.get(951);
  eq(G.observedReductionPlan(m, 9999, 25), { gap: 0, quantityGap: 0, scoreItems: 0, additional: 0 });
  eq(G.observedReductionPlan(m, 1700, 0).quantityGap, 25);
});

check('B5 reductionBatchPlan requires outputs consistent with entered totals', () => {
  const m = by.get(921);
  rejects(() => G.reductionBatchPlan(m, 1500, 30, 2, 31)); // more batch outputs than produced
  eq(G.reductionBatchPlan(m, 1500, 30, 3, 30).batches, 1);
});

check('B6 missionProgressPlan rejects seconds above the source limit and unknown extras', () => {
  const m = by.get(1322); // source limit 1800 seconds
  rejects(() => G.missionProgressPlan(m, 0, 1801, {}));
  rejects(() => G.missionProgressPlan(m, 0, 1, { bogus: 1 }));
  eq(G.missionProgressPlan(m, 0, 120, {}).pointsPerMinute, 750); // gap-derived pace: 1500 gap / 120 s
});

check('B7 fishQuantityPlan/rangePlan reject non-member fish and wrong missions', () => {
  const m = by.get(1322);
  rejects(() => G.fishQuantityPlan(m, fisherDoc, 0, 999999, true));
  rejects(() => G.fishRangePlan(by.get(361), fisherDoc, 0, 45763, true));
});

check('B8 fishLargestPlan accepts zero and two decimals only', () => {
  const m = by.get(1324);
  eq(G.fishLargestPlan(m, fisherDoc, '0').points, 0);
  eq(G.fishLargestPlan(m, fisherDoc, '36.9').points, 3690);
  rejects(() => G.fishLargestPlan(m, fisherDoc, '36.905'));
  rejects(() => G.fishLargestPlan(m, fisherDoc, '-0.01'));
});

check('B9 fishVarietyPlan counts only distinct member species and caps bait at reported supply', () => {
  const m = by.get(483);
  rejects(() => G.fishVarietyPlan(m, fisherDoc, [45804, 45804], 10, 10)); // repeated selection rejected
  const r = G.fishVarietyPlan(m, fisherDoc, [45804, 45805], 10, 10);
  eq(r.points, 2000);
  rejects(() => G.fishVarietyPlan(m, fisherDoc, [45804], 11, 10));
});

check('B10 fishIntuitionPlan rejects counts beyond prerequisites and seconds beyond duration', () => {
  const m = by.get(1677);
  rejects(() => G.fishIntuitionPlan(m, fisherDoc, { 52226: 1, 52228: 1, 52230: 1 }, 91));
  eq(G.fishIntuitionPlan(m, fisherDoc, { 52226: 2, 52228: 1, 52230: 1 }, 90).requirementsMet, true);
});

check('B11 fishMasterPlan/landMasterStages clamp and reject non-integers', () => {
  const m = by.get(1677);
  eq(G.fishMasterPlan(m, fisherDoc, 1e15).gap, 0);
  rejects(() => G.fishMasterPlan(m, fisherDoc, Number.MAX_SAFE_INTEGER + 1));
  const L = by.get(1621);
  eq(G.landMasterStages(L, 6250).next, null);
  rejects(() => G.landMasterStages(L, 0.5));
});

check('B12 landMasterObservedPlan rejects cross-stage batches and non-monotonic pairs', () => {
  const m = by.get(1621);
  rejects(() => G.landMasterObservedPlan(m, 2499, 2501)); // crosses objective 1
  rejects(() => G.landMasterObservedPlan(m, 3000, 2500)); // decreasing
  eq(G.landMasterObservedPlan(m, 2500, 2600).next, 2);
});

check('B13 missionBudget reserve semantics and per-action independence', () => {
  const m = by.get(361);
  const r = G.missionBudget(m, 400, 500);
  eq(r.spendable, 0); eq(r.reserveMet, false);
  eq(G.missionBudget(m, 1000, 0).actions.every(a => a.affordable), true);
  rejects(() => G.missionBudget(m, '0x100', 0));
});

check('B14 fishTargetComparison reports null for zero-score observations', () => {
  const rows = G.fishTargetComparison(by.get(476), fisherDoc, 0, false);
  const zero = rows.find(x => x.item === 45799);
  eq(zero.higher, null); eq(zero.lower, null);
});

check('B15 filter exact-ID search and case-insensitive name search', () => {
  eq(G.filter(gather, '', '', 'MISSION #361').map(m => m.id), [361]);
  eq(G.filter(gather, '', '', 'hub vicinity survey').map(m => m.id), [361, 406]); // NOTE: two missions share this exact name
  eq(G.filter(gather, '', '', 'hub vicinity').length, 6);                    // substring matches 6 missions
  eq(G.filter(gather, 'auxesia', 'MIN', '').length, 30);
});

// ---- fail-closed mutation tests against the REAL data (novel mutations) ----
check('C1 validate rejects a tampered objective quantity', () => {
  const doc = JSON.parse(JSON.stringify(gatherDoc));
  doc.missions[0].objectives[0].items[0].quantity += 1;
  rejects(() => G.validate(doc, craft));
});

check('C2 validate rejects a swapped place name id', () => {
  const doc = JSON.parse(JSON.stringify(gatherDoc));
  const other = doc.missions.find(m => m.placeNameId !== doc.missions[0].placeNameId);
  doc.missions[0].placeNameId = other.placeNameId;
  rejects(() => G.validate(doc, craft));
});

check('C3 validateFisher rejects a spot moved outside the pinned place bounds', () => {
  const doc = JSON.parse(JSON.stringify(fisherDoc));
  doc.spots[0].placeNameId = 1; // far outside the Cosmic fishing place intervals
  rejects(() => G.validateFisher(doc, gatherDoc, craft));
  // Scope note: a spot moved to a DIFFERENT valid fishing place is not detectable,
  // because place attribution is itself the source data under validation; ground
  // truth for that mapping rests on the pinned source blob hash, not this check.
});

check('C4 validateFisher rejects a duplicated fish across spots', () => {
  const doc = JSON.parse(JSON.stringify(fisherDoc));
  const a = doc.spots.find(s => s.fish.length), b = doc.spots.find(s => s.id !== a.id && s.fish.length);
  doc.spots.find(s => s.id === b.id).fish.push(a.fish[0]);
  rejects(() => G.validateFisher(doc, gatherDoc, craft));
});

check('C5 validate rejects craft/gather overlap on a non-dual mission', () => {
  const badCraft = craft.map(c => c.id === 361 ? { ...c, id: 361 } : c);
  // 361 is gathering-only; adding it to craft creates an unexpected overlap
  const withOverlap = [...craft.filter(c => c.id !== 1698), { id: 361, name: 'X', job: 0, planet: 'sinus-ardorum', silver: 1, gold: 2 }];
  rejects(() => G.validate(gatherDoc, withOverlap));
});

console.log(JSON.stringify(require('./lib').summary('gathering-adv'), null, 1));
