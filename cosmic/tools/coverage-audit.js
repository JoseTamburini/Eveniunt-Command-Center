'use strict';
// Recompute the historical coverage union without promoting partial guidance to exact Gold validation.
function audit(G,C,gd,fd,db){
  G.validate(gd,db.missions);G.validateFisher(fd,gd,db.missions);
  const land=["observedScoreModel","observedCollectModel","observedReductionModel","missionProgressModel","landMasterStages","landRouteModel","landDeliveryModel","reductionDecisionModel"],fish=["fishScoreModel","fishActionModel","fishIntuitionModel","fishMasterModel","fishSpeedModel","fishMissionDecision","fishSequenceModel","missionProgressModel"];
  const qtyKinds=['limited quantity','speed quantity','timed quantity','gather and deliver'];
  const cm=new Map(db.missions.map(m=>[m.id,m])),ids=new Set();
  if(gd.missions.length!==475||cm.size!==db.missions.length)throw Error('Unexpected inventory');
  const rows=gd.missions.map(m=>{
    if(ids.has(m.id))throw Error('Duplicate mission');ids.add(m.id);
    const isFish=m.job==='FSH',kinds=m.objectives.map(o=>G.objectiveKind(o,m.job));
    const models=(isFish?fish:land).filter(k=>G[k](m,k==='landMasterStages'?0:fd));
    const dual=C.dualModel(m,cm.get(m.id));
    if(m.craftJob&&!dual)throw Error('Missing dual model '+m.id);
    const qty=!isFish&&m.objectives.some((o,i)=>qtyKinds.includes(kinds[i])&&o.items.some(x=>x.quantity>0));
    if(!isFish&&dual?.points)models.push('dualModel.points');
    const aids=['chainI63Model','collectI64Model','mixedLandModel','fusingwayModel','fisherLocalizedModel'].filter(k=>G[k](m,fd));
    if(G.redAlertDeliveryModel(m,fd))aids.push('redAlertNavigation');
    if(G.reductionReportedModel(m))aids.push('reductionReportedPlan');
    if(G.fisherLocalizedModel(m,fd)?.evaluated)aids.push('fisherCatchObservation');
    if(G.landMasterStages(m,0)?.evaluationObjectives)aids.push('landMasterItemObservation');
    if(dual)aids.push('dualModel');
    const historical=C.dualReportedRoute(m,cm.get(m.id));
    if(historical)aids.push('dualReportedRoute');
    if(G.chainSequenceSupported(m))aids.push('chainSequencePlan');
    if(G.indexedScoreModel(m))aids.push('indexedScorePlan');
    const counted=qty||models.length>0;
    const issues=[];
    if(!counted){
      if(kinds.some(k=>k.includes('chain')||k.includes('boon')))issues.push('mission-specific chain/boon point conversion; verify isolated score deltas by chain length and boon status');
      if(kinds.some(k=>k.includes('collectability')))issues.push('item-specific rating-to-score conversion; record isolated catches or collections with exact rating and score delta');
      if(kinds.includes('quantity and collectability'))issues.push('separate ordinary quantity and collectability score conversions; isolate each exact item');
      if(dual&&!dual.points)issues.push('NQ/HQ score conversion; record isolated exact-recipe synthesis outcomes');
      if(!aids.length)issues.push('mission-specific actionable model missing');
    }
    if(G.indexedScoreModel(m))issues.push('indexed mission-specific Chinese community score table; separate conditional arithmetic, direct source revision and actual event validation outstanding');
    if(historical)issues.push('Historical player report (7.21) names this mission and three HQ crafts as a completion route; current-patch medal, isolated HQ/NQ score, mixed-quality and time feasibility still unverified');
    if(G.chainSequenceSupported(m))issues.push('conditional open-node sequence from isolated matching observations; exact conversion, action/timing feasibility and empirical Gold still unverified');
    if([401,446].includes(m.id))issues.push('timer conflict: pinned 180 seconds, community patch history 600; confirm current timer and reported score table in game');
    if([922,964].includes(m.id)&&G.mixedLandModel(m)?.reportedCollect)issues.push('player-reported 10 per ordinary item and 100 at exactly 1000 collectability; live item/mode confirmation, lower ratings, current-patch score verification and Gold route feasibility still outstanding');
    if(m.id===397)issues.push('exact collectability table withheld; do not transfer another mission table');
    if(m.id===464)issues.push('Gold time threshold conflict: wiki main table 26:50 remaining versus history 25:50; confirm live target; three Prismatic Fish and Cosmolarva corroborated');
    if(m.id===993)issues.push('bait conflict: sheet Ch. Worm versus pinned supply chain and wiki Freshwater Arthrolure; confirm actual bait and collectability points');
    if(m.id===1003)issues.push('fish pool conflict: source spot lists Garnet Seahorse versus wiki Specious Shark; wiki revision 1053848 reports Silver 45s and Gold 90s remaining; conditional deadline arithmetic only, confirm actual eligible catch pool and live medal timer');
    if(G.fisherLocalizedModel(m,fd))issues.push(m.id===464?'historical Double Hook/Surface Slap route and competing deadline margins; live timer and target yield unresolved':m.id===993?'localized reports provide historical species score examples and strong-bite strategy; exact rating conversion, live bait and Gold feasibility unresolved':'localized report supports candidate Garnet Seahorse/Vent Impesctor multihook route; live pool, yield and bite windows unresolved');
    if(G.fisherLocalizedModel(m,fd)?.evaluated)issues.push('manual exact-species isolated catch observation; bait, repeat-catch effects and numerical rating conversion remain unverified');
    if(G.landMasterStages(m,0)?.evaluationObjectives)issues.push('manual starting-objective and exact-item observation; cross-milestone and compound attribution withheld; stage-specific scoring and recovery remain unverified');
    if(kinds.some(k=>k.includes('reduction')))issues.push('reduction outcome by input rating and timing not empirically established for every mission');
    if(kinds.includes('delivery')||kinds.some(k=>k.includes('deliver')))issues.push('route duration and completion not empirically verified');
    return {id:m.id,planet:m.planet,job:m.job,name:m.name,kinds,bronze:m.objectives.map(o=>o.raw.BronzeScore),silver:m.silver,gold:m.gold,seconds:m.timeLimitSec,models,quantityCalculator:qty,conditionalAids:aids,counted,issues,...(G.mixedLandModel(m)?.targets?{evaluationTargets:G.mixedLandModel(m).targets}:G.collectI64Model(m)?.targets?{evaluationTargets:G.collectI64Model(m).targets}:{}),...(dual?{evaluatedRecipeOutput:{recipe:dual.recipe,item:dual.output,group:dual.evaluationRef}}:{}),...(G.fisherLocalizedModel(m,fd)?.evaluated?{evaluatedFish:G.fisherLocalizedModel(m,fd).evaluated}:{}),...(G.landMasterStages(m,0)?.evaluationObjectives?{evaluationObjectives:G.landMasterStages(m,0).evaluationObjectives}:{}),empiricalGold:'not established by this audit'};
  });
  const summary={};
  for(const r of rows){const a=summary[r.planet]??={land:0,landModels:0,landQuantity:0,landCounted:0,fish:0,fishCounted:0,broader:0};if(r.job==='FSH'){a.fish++;a.fishCounted+=Number(r.counted);}else{a.land++;a.landModels+=Number(r.models.length>0);a.landQuantity+=Number(r.quantityCalculator);a.landCounted+=Number(r.counted);}a.broader+=Number(r.counted||r.conditionalAids.length>0);}
  return {sourceCommit:gd.source.commit,method:'Historical model / quantity union; includes partial delivery, source-reported and resource decisions. Not complete strategy, empirical Gold, or optimality. Conditional aids are distinct. Per-mission issues are a minimum evidence ledger, not exhaustive capability acceptance.',summary,rows};
}
module.exports=audit;
if(require.main===module){const fs=require('node:fs'),path=require('node:path'),read=p=>JSON.parse(fs.readFileSync(path.join(__dirname,p),'utf8'));const out=audit(require('../src/gathering'),require('../src/core'),read('../data/gathering.json'),read('../data/fisher.json'),read('../../crafting/data/cosmic-db.json'));console.log(JSON.stringify(out,null,2));}
