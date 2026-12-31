'use strict';
// Portable assertions; run from the checkout with node cosmic/tests/core.test.js.
function run(C,B,CS,upstream,template,core,app,missionSource,gatherSource,gatherCode,fisherSource,profiles,patchNote){
  let passed=0;
  function check(name,fn){try{fn();passed++;}catch(e){throw new Error(name+': '+e.message);}}
  function eq(a,b){if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(JSON.stringify(a)+' != '+JSON.stringify(b));}
  function rejects(fn){let threw=false;try{fn();}catch{threw=true;}eq(threw,true);}
  const built=B.build(upstream,template,core,app,missionSource,gatherSource,gatherCode,fisherSource,profiles,patchNote);
  const appearance=B.extract(built,'cosmic-appearance');
  check('authoritative appearance extraction and syntax',()=>{new Function(appearance);const source=B.extract(upstream,'app');const a=source.indexOf('  var THEMES = ['),b=source.indexOf('  S.look = (function',a);eq(appearance.includes(source.slice(a,b)),true);const t=new Function(source.slice(a,b)+';return THEMES;')();eq(t.length,21);eq(new Set(t.map(x=>x[0])).size,21);});
  const data=JSON.parse(B.extract(built,'cosmic-data'));
  const catalog=C.catalog(data);
  const fake=Object.keys(data.cosmic).map(id=>({id:Number(id),job:catalog.byRecipe.get(Number(id)).job,name:'Test',expert:false,level:1,rlvl:0}));
  const fields={level:100,craftsmanship:5800,control:5600,cp:750,manipulation:true,initialQuality:0};
  const row=fake.find(r=>r.id===38200);
  const req=C.request(data,row,fields);
  check('package copies exact pinned code',()=>{for(const k of ['raphael-glue','raphael-wasm','engine'])eq(B.extract(built,k),B.extract(upstream,k));});
  check('no production save or external assets',()=>{eq(/<script[^>]+src=|<link[^>]+href=/i.test(built),false);eq(built.includes('id="save"'),false);});
  check('pinned data counts',()=>{eq(Object.keys(data.cosmic).length,1584);const counts={};for(const m of Object.values(data.cosmic)){counts[m.planet]=(counts[m.planet]||0)+1;eq(Number.isInteger(m.ssh),true);}eq(counts,{'sinus-ardorum':520,phaenna:480,oizys:304,auxesia:280});});
  check('pinned crafting mission coverage and known links',()=>{
    eq(catalog.byId.size,1240);eq(catalog.byRecipe.size,1584);
    const counts={};for(const m of catalog.byId.values())counts[m.planet]=(counts[m.planet]||0)+1;
    eq(counts,{'sinus-ardorum':400,phaenna:360,oizys:240,auxesia:240});
    const m=catalog.byId.get(1);eq([m.name,m.gold,m.silver,m.recipes,m.objectives[0].items[0].quantity],['Multi-purpose Fiberboard',2400,1200,[36165],3]);
    eq(catalog.byId.get(10).recipes,[36174,36175]);
    eq(data.missionSource.blob,B.MISSION_BLOB);
  });
  check('standalone excludes unused narrative briefings and preserves every other crafting field',()=>{
    const pinned=JSON.parse(missionSource).missions;
    eq(pinned.length,1240);eq(pinned.every(m=>typeof m.text==='string'&&m.text.length>0),true);
    eq(data.missions.every(m=>!Object.hasOwn(m,'text')),true);
    eq(data.missions,pinned.map(({text:unusedBriefing,...mission})=>mission));
    eq(data.missions.reduce((n,m)=>n+m.objectives.length,0),1368);
  });
  check('catalog rejects missing, duplicate, mismatched and dangling links',()=>{
    const ms=data.missions, m=ms[0];
    for(const bad of [ms.slice(1),[...ms,m],[{...m,recipes:[...m.recipes,m.recipes[0]]},...ms.slice(1)],
      [{...m,planet:'phaenna'},...ms.slice(1)],[{...m,previousMission:999999},...ms.slice(1)]])
      rejects(()=>C.catalog({...data,missions:bad}));
    rejects(()=>C.inventory(data,[{...fake[0],job:(fake[0].job+1)%8},...fake.slice(1)]));
  });
  check('inventory excludes non-Cosmic recipes',()=>eq(C.inventory(data,[...fake,{id:35829,job:0,name:'Outside'}]).length,1584));
  check('missing or duplicate ID fails closed',()=>{rejects(()=>C.inventory(data,fake.slice(1)));rejects(()=>C.inventory(data,[...fake,fake[0]]));});
  check('expert flags checked during inventory load',()=>{
    const expert={...fake[0],expert:true,rlvl:0};
    eq(C.inventory(data,[expert,...fake.slice(1)]).length,1584);
    rejects(()=>C.inventory(data,[{...expert,rlvl:800},...fake.slice(1)]));
  });
  check('all 1584 exact material lists and fail-closed joins',()=>{
    const recipes=JSON.parse(missionSource).recipes, names=new Set();
    eq(Object.keys(data.materials).length,1584);
    for(const [id,r] of Object.entries(recipes)){
      const m=catalog.byRecipe.get(Number(id)),row={id:+id,itemId:r.itemId,job:r.job,missionId:m.id,stellarMission:m.id,ingredients:[]};
      const mat=C.recipeMaterials(data,row,m);
      eq(mat.output,r.itemId);eq(mat.quantity,1);
      eq(mat.ingredients.map(({item,amount})=>({item,amount})),r.ingredients);
      for(const i of mat.ingredients)names.add(i.item);
    }
    eq(names.size,143);
    const m=catalog.byRecipe.get(36175),row={id:36175,itemId:48283,job:0,missionId:m.id,stellarMission:m.id,ingredients:[{itemId:48287,amount:2,hqable:true}]};
    eq(C.recipeMaterials(data,row,m).ingredients,[{item:48287,name:'Heavy-duty Pulp',amount:2,hqable:true}]);
    rejects(()=>C.recipeMaterials(data,{...row,itemId:1},m));
    rejects(()=>C.recipeMaterials(data,{...row,ingredients:[{itemId:48287,amount:3,hqable:true}]},m));
    const d=catalog.byRecipe.get(36676),dual={id:36676,itemId:47221,job:3,missionId:d.id,stellarMission:d.id,ingredients:[]};
    eq(C.recipeMaterials(data,dual,d).ingredients.map(i=>[i.item,i.amount]),[[45928,7],[48233,1]]);
  });
  check('synced normal crafting accepts mission minimum and withholds scaled tiers',()=>{
    const r={id:36175,job:0,level:100,maxLevelScaling:100,expert:false,ingredients:[]};
    const low=C.request(data,r,{...fields,level:50});
    eq(low.stats.level,50);
    eq(C.setTarget(low,data.cosmic[36175],{maxQuality:1360},'auto').targetQuality,1360);
    rejects(()=>C.setTarget(low,data.cosmic[36175],{maxQuality:1360},'1'));
    rejects(()=>C.request(data,r,{...fields,level:49}));
    rejects(()=>C.request(data,{...r,maxLevelScaling:0},{...fields,level:50}));
    rejects(()=>C.request(data,{...r,id:38200,expert:true},{...fields,level:90}));
  });
  check('target and tier selection',()=>{eq(C.setTarget(req,data.cosmic[38200],{maxQuality:26300},'auto').targetQuality,22360);eq(C.setTarget(req,data.cosmic[38200],{maxQuality:26300},'1').targetQuality,13150);eq(C.setTarget(req,data.cosmic[36165],{maxQuality:2000},'auto').targetQuality,2000);rejects(()=>C.setTarget(req,data.cosmic[36165],{maxQuality:2000},'3'));});
  check('stat validation and non-Cosmic rejection',()=>{for(const cp of ['',0,2001,'1e2','12.5',' 700 ','700\n','\t700'])rejects(()=>C.request(data,row,{...fields,cp}));rejects(()=>C.request(data,{id:35829},fields));});
  check('HQ starts at entered quality; bridge bound enforced',()=>{const hq=C.request(data,{...row,ingredients:[{hqable:true}]},{...fields,initialQuality:500});eq(hq.initialQuality,500);rejects(()=>C.setTarget(hq,data.cosmic[38200],{maxQuality:100},'full'));});
  const settings={maxProgress:100,maxQuality:1000,maxDurability:40,maxCp:750,baseProgress:100,baseQuality:100,jobLevel:100,initialQuality:300,targetQuality:500};
  const bridge={
    actions:()=>[{key:'BasicSynthesis',name:'Basic Synthesis'}],
    simulate:()=>({settings,steps:[{progress:120,quality:300,durability:30,cp:750}]}),
    macros:()=>[{text:'/ac "Basic Synthesis" <wait.3>',duration:3}]
  };
  check('normal replay does not double-count initial quality',()=>{const v=C.evaluate(bridge,CS,data,row,{...req,targetQuality:500},[0],false);eq([v.complete,v.normalOk,v.quality],[true,false,300]);});
  check('normal replay can reach its target',()=>{const v=C.evaluate(bridge,CS,data,row,{...req,targetQuality:300},[0],false);eq([v.complete,v.normalOk],[true,true]);});
  check('expert replay with actual pinned JS simulator, one synthesis',()=>{
    const v=C.evaluate(bridge,CS,data,{...row,expert:true},{...req,targetQuality:300},[0],false);
    eq(v.sample,{n:3000,hits:3000,finished:3000});
    const fail=C.evaluate(bridge,CS,data,{...row,expert:true},{...req,targetQuality:500},[0],false);
    eq(fail.sample,{n:3000,hits:0,finished:3000});
  });
  check('expert multi-action replay resolves both renamed actions and specialist-independent buffs',()=>{
    const keys=['Reflect','WasteNot2','TrainedPerfection','MasterMend','BasicSynthesis'];
    const acts=keys.map(key=>({key,name:key}));
    const st={...settings,maxQuality:5000,maxDurability:80,initialQuality:0};
    const steps=keys.map((_,i)=>({progress:i===4?120:0,quality:300,durability:30,cp:558}));
    const multi={...bridge,actions:()=>acts,simulate:()=>({settings:st,steps}),
      macros:()=>[{text:keys.map(k=>'/ac "'+k+'" <wait.3>').join('\n')}]};
    const v=C.evaluate(multi,CS,{...data,condFlags:{...data.condFlags,0:15}},
      {...row,expert:true,rlvl:0},{...req,targetQuality:300},[0,1,2,3,4],false);
    eq(v.sample,{n:3000,hits:3000,finished:3000});
    const fail=C.evaluate(multi,CS,{...data,condFlags:{...data.condFlags,0:15}},
      {...row,expert:true,rlvl:0},{...req,targetQuality:301},[0,1,2,3,4],false);
    eq(fail.sample,{n:3000,hits:0,finished:3000});
    const bad={...multi,actions:()=>acts.map((a,i)=>i===1?{...a,key:'UnmappedAction'}:a)};
    eq(C.evaluate(bad,CS,data,{...row,expert:true,rlvl:0},{...req,targetQuality:300},[0,1,2,3,4],false).sample.finished,0);
  });
  check('illegal action, empty or oversized macro rejected',()=>{rejects(()=>C.evaluate(bridge,CS,data,row,req,[99],false));rejects(()=>C.evaluate({...bridge,simulate:()=>({settings,steps:[{error:'bad'}]})},CS,data,row,req,[0],false));rejects(()=>C.evaluate({...bridge,macros:()=>[{text:Array(16).fill('/ac "Basic Synthesis" <wait.3>').join('\n')}]},CS,data,row,req,[0],false));});
  const gm={exports:{}};new Function('module',B.extract(built,'gather-core'))(gm);const G=gm.exports;
  const gd=JSON.parse(B.extract(built,'gather-data')),validate=g=>G.validate(g,data.missions);
  check('gathering inventory coverage and dual mission identity',()=>{
    const v=validate(gd);eq(v.counts,[[54,54,52],[45,45,45],[30,30,30],[30,30,30]]);
    eq([v.byId.size,v.dual,v.union],[475,16,1699]);
    const m=v.byId.get(361);eq([m.name,m.gold,m.timeLimitSec,m.objectives[0].items[0]],['Hub Vicinity Survey',1700,600,{slot:0,info:366,item:48635,quantity:25}]);
    eq([v.byId.get(496).craftJob,v.byId.get(1699).objectives.length,v.byId.get(1699).special],['CRP',2,true]);
    eq(G.filter(gd.missions,'phaenna','FSH','').length,45);
    eq(G.filter(gd.missions,'','','mission #361').map(m=>m.id),[361]);
    eq(G.filter(gd.missions,'auxesia','MIN','mission 361').length,0);
  });
  check('gathering fail-closed reconciliation and malformed objectives',()=>{
    const ms=gd.missions,m=ms[0];
    const bad=x=>rejects(()=>validate({...gd,missions:x}));
    bad(ms.slice(1));bad([...ms,m]);bad([{...m,planet:'auxesia'},...ms.slice(1)]);
    bad([{...m,gold:1},...ms.slice(1)]);bad([{...m,objectives:[]},...ms.slice(1)]);
    bad([{...m,objectives:[{...m.objectives[0],items:[]}]},...ms.slice(1)]);
    bad([{...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,BronzeScore:'0'}}]},...ms.slice(1)]);
    bad(ms.map(x=>x.id===496?{...x,craftJob:'BSM'}:x));
    rejects(()=>validate({...gd,source:{commit:'wrong'}}));
  });
  check('all source names and inferred objective labels reconcile',()=>{
    eq(Object.keys(gd.enrichment.items).length,193);eq(Object.keys(gd.enrichment.places).length,77);
    eq([gd.enrichment.items[48635],gd.enrichment.places[5220]],['Lunar Meteorite','The Cosmoor']);
    for(const m of gd.missions)for(const o of m.objectives)eq(G.objectiveKind(o,m.job)==='unknown',false);
    const o=validate(gd).byId.get(361).objectives[0];
    eq(G.objectiveKind(o,'MIN'),'limited quantity');eq(G.objectiveKind({...o,raw:{...o.raw,MissionType:99}},'MIN'),'unknown');
    eq(G.objectiveKind(o,'FSH'),'unknown');eq(G.guidance(o,'FSH').calculator,false);
    for(const bad of [{...gd.enrichment,items:{}},{...gd.enrichment,places:{...gd.enrichment.places,5220:''}},{...gd.enrichment,items:{...gd.enrichment.items,999999:'extra'}}])rejects(()=>validate({...gd,enrichment:bad}));
    rejects(()=>validate({...gd,source:{...gd.source,sheets:{...gd.source.sheets,Item:'wrong'}}}));
  });
  check('yield action comparison, no GP regeneration or score assumptions',()=>{
    eq(G.yieldPlans(500,4,3),{single:{uses:4,cost:400,extra:12},node:{uses:1,cost:500,extra:8}});
    eq(G.yieldPlans(499,6,1),{single:{uses:4,cost:400,extra:4},node:null});
    eq(G.yieldPlans(0,1,2),{single:{uses:0,cost:0,extra:0},node:null});
    eq(G.yieldPlans('600','6','1'),{single:{uses:6,cost:600,extra:6},node:{uses:1,cost:500,extra:12}});
    for(const a of [['',4,2],[500,0,2],[500,4,4],[-1,4,2],['5e2',4,2],[500,4,2.5],[true,4,2]])rejects(()=>G.yieldPlans(...a));
  });
  check('fisher reconciliation against the pinned fishing spot source',()=>{
    const fd=JSON.parse(B.extract(built,'fisher-data'));
    eq(fd.source.sheets.FishingSpot,'288b46bf688f3e203a69e3d6470081921db70f6d');
    const vF=G.validateFisher(fd,gd,data.missions);
    eq(vF.counts,{spots:192,places:35,fish:738,fshMissions:157,fshMissionsWithRequiredFish:29,requiredFish:32,requiredMatched:32});
    eq(vF.byPlace.get(5208).length,9);
    eq(vF.pool.get(5208).has(45701),true);
    eq(fd.spots.find(s=>s.id===10033).fish,[]);
    eq(fd.spots.find(s=>s.id===10045).fish,[45699,45700,45701]);
  });
  check('fisher name coverage and exact-ID target spot lookup',()=>{
    const fd=JSON.parse(B.extract(built,'fisher-data')),v=G.validateFisher(fd,gd,data.missions),by=validate(gd).byId;
    eq(fd.source.sheets.Item,'7ba78567b60c763375f2f0596119cd5aff149229');
    eq(Object.keys(fd.names).length,738);
    eq([fd.names[45699],fd.names[45700],fd.names[45701],fd.names[52235]],['Bluemoon Loach','Lunar Raiamas','Cobalt Eel','Auxesian Cabomba']);
    eq(G.requiredSpots(by.get(453),v),[{slot:0,item:45701,quantity:2,spots:[10045]}]);
    eq(G.requiredSpots(by.get(1699),v),[{slot:0,item:52235,quantity:4,spots:[10230]}]);
    eq(G.requiredSpots(by.get(361),v),[]);
    const targets=gd.missions.flatMap(m=>G.requiredSpots(m,v));eq(targets.length,32);eq(targets.every(x=>x.spots.length===1),true);
    const duplicateNames=Object.values(fd.names);eq(new Set(duplicateNames).size<duplicateNames.length,true);
  });
  check('fisher fails closed on unpinned, malformed or incomplete spot data',()=>{
    const fd=JSON.parse(B.extract(built,'fisher-data'));
    const f=x=>rejects(()=>G.validateFisher(x,gd,data.missions));
    f({...fd,source:{...fd.source,commit:'wrong'}});
    f({...fd,spots:[...fd.spots,fd.spots[0]]});
    f({...fd,spots:fd.spots.map(s=>s.id===10051?{...s,fish:[...s.fish,45699]}:s)});
    f({...fd,spots:fd.spots.filter(s=>s.placeNameId!==5208)});
    f({...fd,spots:fd.spots.map(s=>s.id===10045?{...s,fish:s.fish.filter(x=>x!==45701)}:s)});
    f({...fd,placeBounds:[[0,1]]});
    f({...fd,source:{...fd.source,sheets:{...fd.source.sheets,Item:'wrong'}}});
    const missing={...fd.names};delete missing[45701];f({...fd,names:missing});
    f({...fd,names:{...fd.names,999999:'extra'}});
    f({...fd,names:{...fd.names,45699:' '}});
    f({...fd,names:{...fd.names,45701:'Wrong fish'}});
    f({...fd,names:{...missing,999999:'replacement'}});
  });
  check('score ladder reports source bronze sums and medal thresholds',()=>{
    const by=validate(gd).byId;
    eq(G.scoreLadder(by.get(361)),{bronze:[{slot:0,score:0}],bronzeSum:0,silver:1550,gold:1700});
    eq(G.scoreLadder(by.get(496)),{bronze:[{slot:0,score:900}],bronzeSum:900,silver:1800,gold:2700});
    eq(G.scoreLadder(by.get(1699)),{bronze:[{slot:0,score:0},{slot:1,score:0}],bronzeSum:0,silver:0,gold:0});
  });
  check('required pace is source arithmetic over the source time limit',()=>{
    const by=validate(gd).byId;
    eq(G.pace(by.get(361)),[{slot:0,quantity:25,perMinute:2.5}]);
    eq(G.pace(by.get(453)),[{slot:0,quantity:2,perMinute:0.07}]);
    eq(G.pace({timeLimitSec:0,objectives:by.get(361).objectives}),[]);
  });
  check('per-item pace retains separate quantities in multi-item objectives',()=>{
    const by=validate(gd).byId,m=by.get(367);
    eq(G.pace(m),[{slot:0,quantity:25,perMinute:2.5}]);
    eq(G.itemPace(m),[{slot:0,item:48649,quantity:10,perMinute:1},{slot:0,item:48650,quantity:15,perMinute:1.5}]);
    eq(G.itemPace({...m,timeLimitSec:0}),[]);
  });
  check('mission-specific community observations are restricted to exact matching IDs and fields',()=>{
    const by=validate(gd).byId,m=by.get(887),n=by.get(929);
    eq(G.observedScoreModel(m),{bronze:2050,silver:2350,gold:2850,boon:200,chain:[0,50,100,150,300,500,700,900,1100],wikiRevision:1056518});
    eq(G.observedScoreModel(n).wikiRevision,1056539);
    eq(gd.missions.filter(x=>G.observedScoreModel(x)).map(x=>x.id).sort((a,b)=>a-b),[370,371,372,377,378,379,386,394,396,401,415,416,417,422,423,424,430,431,439,441,446,887,888,892,893,900,904,905,912,915,929,930,934,935,942,946,947,954,957]);
    for(const x of [by.get(361),by.get(453),{...m,id:929},{...m,gold:2800},{...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,BronzeScore:2049}}]}]){
      eq(G.observedScoreModel(x),null);rejects(()=>G.observedScorePlan(x,0,0));
    }
  });
  check('conditional score scenarios use current score and bounded fresh chains',()=>{
    const by=validate(gd).byId,m=by.get(887),n=by.get(929);
    eq(G.observedScorePlan(m,2050,4),{gap:800,boonsOnly:4,chainPoints:300,gapAfterChain:500});
    eq(G.observedScorePlan(n,'2051','8'),{gap:799,boonsOnly:4,chainPoints:1100,gapAfterChain:0});
    eq(G.observedScorePlan(m,3000,0),{gap:0,boonsOnly:0,chainPoints:0,gapAfterChain:0});
    eq(G.observedScorePlan(m,2849,1),{gap:1,boonsOnly:1,chainPoints:50,gapAfterChain:0});
    for(const args of [['',1],[1,''],[-1,1],[0,9],[0,-1],[1,1.5],['2e3',0],['1\n',0],[true,0],[Number.MAX_SAFE_INTEGER+1,0]])rejects(()=>G.observedScorePlan(m,...args));
  });
  check('new chain observations retain independent exact identities',()=>{
    const by=validate(gd).byId;
    for(const [id,rev,gold] of [[379,1056266,3550],[417,1056280,3550],[912,1056531,2850],[954,1056552,2850]]){
      const m=by.get(id);eq([G.observedScoreModel(m).wikiRevision,G.observedScoreModel(m).gold],[rev,gold]);
      eq(G.observedScorePlan(m,gold-1100,8),{gap:1100,boonsOnly:6,chainPoints:1100,gapAfterChain:0});
      eq(G.observedScoreModel({...m,planet:'auxesia'}),null);
      eq(G.observedScoreModel({...m,objectives:[{...m.objectives[0],todo:999}]}),null);
    }
    eq(G.observedScoreModel(by.get(424)).wikiRevision,1056287);
  });
  check('collectability range is conditional and rejects unsupported tiers and missions',()=>{
    const by=validate(gd).byId,m=by.get(916),n=by.get(958);
    eq(gd.missions.filter(x=>G.observedCollectModel(x)).map(x=>x.id),[894,896,899,913,916,936,938,941,955,958]);
    eq(G.observedCollectModel(m).item,'Glass Agate');eq(G.observedCollectModel(n).item,'Slumpbloom');
    eq(G.observedCollectPlan(m,0,900),{gap:900,minPoints:70,maxPoints:100,fewest:9,most:13});
    eq(G.observedCollectPlan(n,899,350),{gap:1,minPoints:10,maxPoints:10,fewest:1,most:1});
    eq(G.observedCollectPlan(n,800,899),{gap:100,minPoints:30,maxPoints:30,fewest:4,most:4});
    eq(G.observedCollectPlan(n,900,1000),{gap:0,minPoints:70,maxPoints:100,fewest:0,most:0});
    for(const args of [[0,349],[0,1001],[0,899.5],['',900],[true,900],[0,'900\n'],[-1,900]])rejects(()=>G.observedCollectPlan(m,...args));
    for(const x of [by.get(397),{...m,job:'BTN'},{...m,timeLimitSec:599}]){eq(G.observedCollectModel(x),null);rejects(()=>G.observedCollectPlan(x,0,900));}
  });
  check('reduction arithmetic keeps output quantity separate from actual score',()=>{
    const by=validate(gd).byId,m=by.get(951);
    eq(gd.missions.filter(x=>G.observedReductionModel(x)).map(x=>x.id),[433,909,921,951,963]);
    eq(G.observedReductionModel(m),{item:'Spongos Glioaether',itemId:47412,required:25,points:50,wikiRevision:1025177});
    eq(G.observedReductionPlan(m,1250,25),{gap:350,quantityGap:0,scoreItems:7,additional:7});
    eq(G.observedReductionPlan(m,1600,20),{gap:0,quantityGap:5,scoreItems:0,additional:5});
    eq(G.observedReductionPlan(m,1599,25),{gap:1,quantityGap:0,scoreItems:1,additional:1});
    eq(G.observedReductionPlan(m,1700,32),{gap:0,quantityGap:0,scoreItems:0,additional:0});
    for(const args of [[0,''],[0,-1],[0,1.5],['1e3',25],[0,true]])rejects(()=>G.observedReductionPlan(m,...args));
    for(const x of [by.get(361),by.get(388),{...m,objectives:[{...m.objectives[0],items:[{...m.objectives[0].items[0],item:47381}]}]}]){
      eq(G.observedReductionModel(x),null);rejects(()=>G.observedReductionPlan(x,0,0));
    }
  });
  check('exact optical reduction models and conditional observed batches',()=>{
    const by=validate(gd).byId;
    for(const [id,item,itemId,revision] of [[921,'Aether Potash',47383,1053822],[963,'Ventweed Ash',47414,1053814]]){
      const m=by.get(id);
      eq(G.observedReductionModel(m),{item,itemId,required:30,points:50,wikiRevision:revision});
      eq(G.observedReductionPlan(m,1500,30),{gap:1000,quantityGap:0,scoreItems:20,additional:20});
      eq(G.reductionBatchPlan(m,1500,30,2,7),{target:20,batches:3,inputsNeeded:6,includesScore:true});
      eq(G.reductionBatchPlan(m,2500,50,2,7),{target:0,batches:0,inputsNeeded:0,includesScore:true});
      for(const bad of [{...m,timeLimitSec:600},{...m,gold:1600},{...m,objectives:[{...m.objectives[0],items:[{...m.objectives[0].items[0],quantity:25}]}]}]){
        eq(G.observedReductionModel(bad),null);rejects(()=>G.reductionBatchPlan(bad,0,0,2,7));
      }
      for(const [i,o] of [[0,7],[2,0],[1.5,7],[2,-1],['',7],[true,7],[2,10000]])rejects(()=>G.reductionBatchPlan(m,0,0,i,o));
    }
    for(const id of [1282,1310,1612,1640]){
      const m=by.get(id);eq(G.observedReductionModel(m),null);
      eq(G.reductionBatchPlan(m,1500,20,2,3),{target:5,batches:2,inputsNeeded:4,includesScore:false});
      eq(G.reductionBatchPlan(m,0,25,2,3),{target:0,batches:0,inputsNeeded:0,includesScore:false});
    }
    rejects(()=>G.reductionBatchPlan(by.get(361),0,0,2,7));
  });
  check('Sinus reduction expansion and batch consistency across all supported reduction rows',()=>{
    const by=validate(gd).byId;
    eq(G.observedReductionModel(by.get(433)),{item:'Goldeye Nectar',itemId:48677,required:25,points:50,wikiRevision:1017754});
    eq(G.observedReductionPlan(by.get(433),1250,25),{gap:700,quantityGap:0,scoreItems:14,additional:14});
    for(const id of [433,909,951,921,963,388,399,444,1282,1310,1612,1640]){
      const m=by.get(id),n=G.observedReductionModel(m);
      rejects(()=>G.reductionBatchPlan(m,500,2,1,3));
      if(n)rejects(()=>G.reductionBatchPlan(m,149,3,1,3));
      const v=G.reductionBatchPlan(m,n?150:0,3,1,3);eq(v.includesScore,Boolean(n));eq(v.batches,Math.ceil(v.target/3));
    }
    for(const [id,time,place,item] of [[388,600,5220,48639],[399,180,5234,48673],[444,180,5236,48722]]){
      const m=by.get(id);eq(G.missionProgressModel(m).itemId,item);eq(G.missionProgressModel(m).time,time);
      eq(G.reductionBatchPlan(m,0,20,2,5),{target:5,batches:1,inputsNeeded:2,includesScore:false});
      eq(G.missionProgressModel({...m,placeNameId:place+1}),null);
    }
    for(const id of [1308,1638]){const m=by.get(id);eq(G.missionProgressModel(m).kind,'quantity and collectability');eq(G.missionProgressPlan(m,1000,60,{batchPoints:100}).batches,4);eq(G.missionProgressModel({...m,gold:1371}),null);}
  });
  check('chain-only and boon-only observations do not invent missing scoring components',()=>{
    const by=validate(gd).byId;
    for(const id of [888,930]){
      const m=by.get(id);eq(G.observedScorePlan(m,0,7),{gap:850,boonsOnly:null,chainPoints:900,gapAfterChain:0});
      eq(G.observedScorePlan(m,150,6),{gap:700,boonsOnly:null,chainPoints:700,gapAfterChain:0});
      rejects(()=>G.observedScorePlan(m,0,9));eq(G.observedScoreModel({...m,id:892}),null);
    }
    for(const id of [905,947,372]){
      const m=by.get(id);eq(G.observedScorePlan(m,m.gold-401),{gap:401,boonsOnly:3,chainPoints:null,gapAfterChain:null});
      rejects(()=>G.observedScorePlan(m,0,0));rejects(()=>G.observedScorePlan(m,''));
      eq(G.observedScoreModel({...m,timeLimitSec:599}),null);
    }
    eq(G.observedScoreModel(by.get(385)),null);
  });
  check('distinct collectability tiers and Miner reduction match their own observations',()=>{
    const by=validate(gd).byId;
    for(const id of [913,955]){
      const m=by.get(id);
      for(const [c,min,max] of [[150,1,1],[299,1,1],[300,10,10],[899,10,10],[900,30,40],[1000,30,40]]){
        const v=G.observedCollectPlan(m,0,c);eq([v.minPoints,v.maxPoints],[min,max]);
      }
      eq(G.observedCollectPlan(m,0,900),{gap:140,minPoints:30,maxPoints:40,fewest:4,most:5});
      rejects(()=>G.observedCollectPlan(m,0,149));eq(G.observedCollectModel({...m,id:916}),null);
    }
    const m=by.get(909);eq(G.observedReductionModel(m),{item:'Ironquartz Sand',itemId:47381,required:25,points:50,wikiRevision:1025133});
    eq(G.observedReductionPlan(m,1250,25),{gap:350,quantityGap:0,scoreItems:7,additional:7});
    eq(G.observedReductionModel({...m,objectives:[{...m.objectives[0],items:[{...m.objectives[0].items[0],info:1169}]}]}),null);
  });
  check('mission progress models cover exact Phaenna, Oizys and Auxesia identities',()=>{
    const by=validate(gd).byId;
    eq(gd.missions.filter(x=>G.missionProgressModel(x)).map(x=>x.id).sort((a,b)=>a-b),[388,399,444,980,987,995,1001,1280,1282,1308,1310,1322,1324,1325,1327,1610,1612,1638,1640,1652,1654,1655,1657]);
    for(const [id,rev] of [[980,1056569],[987,1025216],[995,1025225],[1001,1025226],[1280,1196800],[1282,1196801],[1310,1198968],[1322,1196777],[1324,1196779],[1325,1196782],[1327,1196781],[1610,1334757],[1612,1334759],[1640,1334775],[1652,1334250],[1654,1334251],[1655,1334255],[1657,1334256]]){
      const m=by.get(id);eq(G.missionProgressModel(m).revision,rev);
      for(const x of [{...m,placeNameId:0},{...m,timeLimitSec:1},{...m,job:m.job==='BTN'?'MIN':'BTN'},{...m,gold:1},{...m,objectives:[{...m.objectives[0],todo:999}]}])eq(G.missionProgressModel(x),null);
    }
    eq(G.missionProgressModel(by.get(1329)),null);eq(G.missionProgressModel(by.get(951)),null);
    const m=by.get(1282);eq(G.missionProgressModel({...m,objectives:[{...m.objectives[0],items:[{...m.objectives[0].items[0],item:52062}]}]}),null);
    const f=by.get(1325);eq(G.missionProgressModel({...f,objectives:[{...f.objectives[0],raw:{...f.objectives[0].raw,RequiredFishVariety:3}}]}),null);
  });
  check('manual progress arithmetic distinguishes additive, largest, variety and reduction',()=>{
    const by=validate(gd).byId,p=(id,...args)=>G.missionProgressPlan(by.get(id),...args);
    eq(p(1322,1000,120,{batchPoints:200}),{gap:500,seconds:120,bait:null,varietyGap:null,quantityGap:null,batches:3,pointsPerMinute:250,outputsPerMinute:null});
    eq(p(1657,1000,60,{batchPoints:300}).batches,6);
    eq(p(1610,1369,7,{}).pointsPerMinute,8.58);
    eq(p(1280,1370,0,{}).pointsPerMinute,null);
    eq(p(1324,2000,60,{bait:2}),{gap:1690,seconds:60,bait:2,varietyGap:null,quantityGap:null,batches:null,pointsPerMinute:null,outputsPerMinute:null});
    eq(p(1655,3000,120,{bait:5,variety:1}).varietyGap,1);
    eq(p(1325,4000,0,{bait:0,variety:2}).varietyGap,0);
    eq(p(1282,1500,60,{outputs:20}),{gap:100,seconds:60,bait:null,varietyGap:null,quantityGap:5,batches:null,pointsPerMinute:100,outputsPerMinute:5});
    eq(p(1612,1600,30,{outputs:20}).quantityGap,5);
    eq(p(1612,1500,0,{outputs:30}).outputsPerMinute,null);
    for(const [id,score,secs,extra] of [[1324,0,1,{bait:6}],[1324,0,1,{bait:1,batchPoints:100}],[1325,0,1,{bait:21,variety:0}],[1325,0,1,{bait:1}],[1325,0,1,{bait:1,variety:-1}],[1282,0,601,{outputs:0}],[1282,0,1,{outputs:0,batchPoints:50}],[1322,0,1,{batchPoints:0}],[1322,0,1,{bait:1}],[1322,0,1,{unknown:1}],[1322,'',1,{}],[1322,0,'',{}],[1322,0,1801,{}],[1322,0,1.5,{}],[1322,0,1,null],[361,0,1,{}]])rejects(()=>p(id,score,secs,extra));
  });
  check('Phaenna collectability observations and limited bait are separate constraints',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data')),p=(id,...args)=>G.fishRangePlan(by.get(id),fd,...args);
    eq(p(987,0,47525,false),{gap:3000,minPoints:0,maxPoints:0,fewest:null,most:null});
    eq(p(987,500,47528,true),{gap:2500,minPoints:1000,maxPoints:1200,fewest:3,most:3});
    eq(p(987,0,47529,false),{gap:3000,minPoints:1000,maxPoints:1000,fewest:3,most:3});
    eq(p(976,0,47460,false),{gap:2750,minPoints:null,maxPoints:null,fewest:null,most:null});
    eq(p(976,0,47462,false),{gap:2750,minPoints:20,maxPoints:200,fewest:14,most:138});
    eq(p(976,500,47463,true),{gap:2250,minPoints:1200,maxPoints:1300,fewest:2,most:2});
    eq(G.fishScoreModel(by.get(987),fd).fish[4].slice(5),[1,1,'18 - 33s',true]);
    eq(G.fishScoreModel(by.get(976),fd).fish[2].slice(5),[2,3,'12-19s',true]);
    eq(G.missionProgressPlan(by.get(987),1000,120,{bait:5,batchPoints:500}),{gap:2000,seconds:120,bait:5,varietyGap:null,quantityGap:null,batches:4,pointsPerMinute:1000,outputsPerMinute:null});
    rejects(()=>G.missionProgressPlan(by.get(987),0,120,{bait:16}));
    rejects(()=>p(987,0,47463,true));rejects(()=>p(976,0,47529,true));
    const m=by.get(987);eq(G.fishScoreModel({...m,objectives:[{...m.objectives[0],textId:122}]},fd),null);
  });
  check('Phaenna additional observations and limited bait respect mission boundaries',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data')),p=(id,...args)=>G.fishRangePlan(by.get(id),fd,...args);
    eq(p(980,0,47490,false),{gap:2000,minPoints:0,maxPoints:0,fewest:null,most:null});
    eq(p(980,0,47494,true),{gap:2000,minPoints:2000,maxPoints:2120,fewest:1,most:1});
    eq(p(982,0,47502,true),{gap:2500,minPoints:null,maxPoints:null,fewest:null,most:null});
    eq(p(982,0,47504,true),{gap:2500,minPoints:1500,maxPoints:1600,fewest:2,most:2});
    eq(p(995,0,47643,true),{gap:5680,minPoints:1000,maxPoints:2200,fewest:3,most:6});
    eq(p(995,5680,47638,false),{gap:0,minPoints:0,maxPoints:0,fewest:0,most:0});
    eq(G.fishQuantityPlan(by.get(1000),fd,0,47619,true),{gap:15000,points:3000,additional:5});
    eq(G.fishScoreModel(by.get(1000),fd).fish[2][1],'Navy Coelacanths');
    eq(G.fishScoreModel(by.get(1000),fd).fish[1][1],'Soda-lime Sunrise');
    for(const [id,max,time] of [[980,12,1800],[995,10,360],[1001,10,1800]]){
      const m=by.get(id);eq(G.missionProgressPlan(m,0,time,{bait:max}).bait,max);
      rejects(()=>G.missionProgressPlan(m,0,time,{bait:max+1}));
      rejects(()=>G.missionProgressPlan(m,0,time+1,{bait:max}));
    }
    rejects(()=>p(995,0,47529,true));rejects(()=>G.fishQuantityPlan(by.get(1000),fd,0,47581,true));
    eq(G.fishScoreModel(by.get(1000),{...fd,names:{...fd.names,47615:'Float Cloud'}}),null);
  });
  check('Fisher numerical models match exact missions and source spot item IDs',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data'));
    eq(gd.missions.filter(m=>G.fishScoreModel(m,fd)).map(m=>m.id).sort((a,b)=>a-b),[468,475,476,483,968,971,973,976,980,982,987,989,995,1000,1001,1004,1322,1324,1327,1328,1336,1346,1652,1657,1658,1666]);
    for(const [id,spot] of [[980,10123],[982,10125],[995,10139],[1000,10144],[976,10119],[987,10130],[1004,10150],[1666,10217],[468,10060],[475,10067],[1001,10147],[1327,10170],[1657,10208],[483,10075],[968,10111],[971,10114],[973,10116],[989,10132],[1322,10165],[1324,10167],[1328,10171],[1652,10203],[1658,10209]]){
      const m=by.get(id);eq(G.fishScoreModel(m,fd).spot,spot);
      for(const x of [{...m,placeNameId:0},{...m,gold:1},{...m,timeLimitSec:1},{...m,id:1654},{...m,objectives:[{...m.objectives[0],todo:999}]}])eq(G.fishScoreModel(x,fd),null);
      const s=fd.spots.find(s=>s.id===spot),bad={...fd,spots:fd.spots.map(x=>x===s?{...s,fish:s.fish.slice(1)}:x)};
      eq(G.fishScoreModel(m,bad),null);
      eq(G.fishScoreModel(m,{...fd,names:{...fd.names,[s.fish[0]]:'Wrong'}}),null);
    }
    eq(G.fishScoreModel(by.get(1654),fd),null);
  });
  check('Fisher per-fish scenario arithmetic and distinct species bait tracking',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data')),m=by.get(1322),n=by.get(1652),v=by.get(483);
    eq(G.fishQuantityPlan(m,fd,300,50098,true),{gap:1200,points:600,additional:2});
    eq(G.fishQuantityPlan(n,fd,301,52103,false),{gap:1199,points:150,additional:8});
    eq(G.fishQuantityPlan(n,fd,1500,52104,true).additional,0);
    for(const args of [[0,52104,true],[0,50098,'true'],['',50098,true],[0,50098,1]])rejects(()=>G.fishQuantityPlan(m,fd,...args));
    eq(G.fishVarietyPlan(v,fd,[45804,45805,45806,45807],0,1),{points:4000,gap:2000,requiredVarietyGap:0,missing:[45808,45809],noListedBait:[45808]});
    eq(G.fishVarietyPlan(v,fd,[45804,45805,45806,45807,45808,45809],0,0).gap,0);
    for(const args of [[[45804,45804],1,1],[[45759],1,1],[[],11,0],[[],0,''],[null,0,0]])rejects(()=>G.fishVarietyPlan(v,fd,...args));
    eq(G.fishLargestPlan(by.get(1324),fd,'36.89'),{points:3689,gap:1,targetIlms:'36.90'});
    eq(G.fishLargestPlan(by.get(1324),fd,'36.90').gap,0);
    for(const size of ['','-1','36.901','1e2','36.90\n',36.9])rejects(()=>G.fishLargestPlan(by.get(1324),fd,size));
    rejects(()=>G.fishLargestPlan(by.get(1654),fd,'36.90'));
  });
  check('new Fisher observations preserve missing hook evidence and exact bait',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data'));
    eq(G.fishScoreModel(by.get(973),fd).bait,'Cosmoworm');
    eq(G.fishScoreModel(by.get(1328),fd).fish[0].slice(5),[null,null,'6-12']);
    eq(G.fishScoreModel(by.get(989),fd).fish[4].slice(5),[2,3,'18-31s',true]);
    eq(G.fishQuantityPlan(by.get(968),fd,300,47433,true),{gap:1200,points:600,additional:2});
    eq(G.fishQuantityPlan(by.get(973),fd,401,47451,true),{gap:1599,points:600,additional:3});
    eq(G.fishQuantityPlan(by.get(989),fd,0,47539,true).additional,4);
    eq(G.fishQuantityPlan(by.get(1328),fd,0,50122,true).additional,3);
    eq(G.fishQuantityPlan(by.get(1658),fd,0,52128,true).additional,3);
    rejects(()=>G.fishQuantityPlan(by.get(968),fd,0,47448,true));
    eq(G.fishLargestPlan(by.get(971),fd,'36.89'),{points:3689,gap:1,targetIlms:'36.90'});
    rejects(()=>G.fishQuantityPlan(by.get(971),fd,0,47440,true));
  });
  check('reported Fisher endpoints preserve unknown and zero without infinite catches',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data')),p=(id,...args)=>G.fishRangePlan(by.get(id),fd,...args);
    eq(p(468,0,45763,true),{gap:4500,minPoints:1500,maxPoints:1600,fewest:3,most:3});
    eq(p(468,0,45762,false),{gap:4500,minPoints:30,maxPoints:300,fewest:15,most:150});
    eq(p(468,0,45759,false),{gap:4500,minPoints:0,maxPoints:0,fewest:null,most:null});
    eq(p(468,4500,45759,false).most,0);
    eq(p(475,0,45794,false),{gap:7700,minPoints:null,maxPoints:null,fewest:null,most:null});
    eq(p(475,0,45798,true),{gap:7700,minPoints:1200,maxPoints:1200,fewest:7,most:7});
    eq(p(1001,0,47584,true),{gap:2000,minPoints:550,maxPoints:1210,fewest:2,most:4});
    eq(p(1327,0,50117,true),{gap:2750,minPoints:1200,maxPoints:1300,fewest:3,most:3});
    eq(p(1657,0,52122,true),{gap:2750,minPoints:1000,maxPoints:1090,fewest:3,most:3});
    for(const args of [[468,'',45763,true],[468,0,45763,1],[468,0,45798,true],[483,0,45804,true],[1654,0,52122,true]])rejects(()=>p(...args));
    rejects(()=>G.fishQuantityPlan(by.get(475),fd,0,45798,true));
    const copy=G.fishScoreModel(by.get(468),fd);copy.fish[4][3][0]=1;eq(p(468,0,45763,true).minPoints,1500);
  });
  check('mission-specific action evidence distinguishes restriction, observation and unknown',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data'));
    eq(gd.missions.filter(m=>G.fishActionModel(m,fd)).map(m=>m.id).sort((a,b)=>a-b),[485,509,510,1338]);
    for(const [id,item,dh,th] of [[485,45814,1,1],[509,45922,1,1],[510,45928,4,7]]){
      const m=by.get(id),a=G.fishActionModel(m,fd);
      eq(a.fish.find(x=>x.item===item).identicalCast,'reported restricted');
      eq([a.fish.find(x=>x.item===item).doubleHook,a.fish.find(x=>x.item===item).tripleHook],[dh,th]);
      eq(a.fish[0].identicalCast,'unknown');
      for(const x of [{...m,placeNameId:0},{...m,timeLimitSec:1},{...m,craftJob:'BTN'},{...m,gold:1},{...m,objectives:[{...m.objectives[0],todo:999}]}])eq(G.fishActionModel(x,fd),null);
      eq(G.fishActionModel(m,{...fd,names:{...fd.names,[item]:'Wrong'}}),null);
      eq(G.fishActionModel(m,{...fd,spots:fd.spots.map(s=>s.id===a.spot?{...s,fish:s.fish.slice(1)}:s)}),null);
    }
    const m=by.get(1338),a=G.fishActionModel(m,fd);
    eq(a.intuition,{target:50173,prerequisite:50171,quantity:2,seconds:360});
    eq(a.sizeNote,50172);eq(a.fish.at(-1).tripleHook,6);eq(a.fish.at(-1).identicalCast,'unknown');
    a.intuition.quantity=9;eq(G.fishActionModel(m,fd).intuition.quantity,2);
    eq(G.identicalCastStatus(true),'reported possible');eq(G.identicalCastStatus(false),'reported restricted');eq(G.identicalCastStatus(undefined),'unknown');
    eq(G.fishScoreModel(by.get(1004),fd).fish.at(-1)[8],false);eq(G.fishScoreModel(by.get(1666),fd).fish.at(-1)[8],true);
  });
  check('conditional equal-score action comparisons do not extrapolate to nonadditive or collectability objectives',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data')),p=(id,...args)=>G.fishActionComparison(by.get(id),fd,...args);
    eq(p(1004,0,47673,true),{single:{count:1,points:10000,batches:5},doubleHook:null,tripleHook:null});
    eq(G.fishScoreModel(by.get(1004),fd).fish.at(-1).slice(5,7),[1,1]);
    eq(p(1004,0,47669,false).doubleHook,{count:2,points:200,batches:215});
    eq(p(1004,0,47669,false).tripleHook,null);
    eq(p(1666,0,52168,true),{single:{count:1,points:1400,batches:2},doubleHook:{count:2,points:2800,batches:1},tripleHook:{count:3,points:4200,batches:1}});
    eq(p(1666,2500,52168,false).tripleHook.batches,0);
    for(const args of [[1338,0,50173,true],[510,0,45928,true],[1327,0,50117,true],[1004,0,52168,true],[1666,'',52168,true],[1666,0,52168,1]])rejects(()=>p(...args));
  });
  check('exact mission-specific intuition models and manual progress',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data'));
    eq(gd.missions.filter(m=>G.fishIntuitionModel(m,fd)).map(m=>m.id).sort((a,b)=>a-b),[472,495,986,999,1005,1006,1338,1675,1677]);
    const m=by.get(1677),v=G.fishIntuitionModel(m,fd);
    eq([v.target,v.seconds,v.prerequisites.map(p=>[p.item,p.quantity])],[52231,90,[[52226,2],[52228,1],[52230,1]]]);
    eq(G.fishIntuitionPlan(m,fd,{52226:1,52228:1,52230:0},'45'),{gaps:[{item:52226,remaining:1},{item:52228,remaining:0},{item:52230,remaining:1}],requirementsMet:false,reportedDuration:90,observedRemaining:45});
    eq(G.fishIntuitionPlan(m,fd,{52226:3,52228:1,52230:1},0).requirementsMet,true);
    eq(G.fishIntuitionPlan(by.get(495),fd,{45905:3,45903:1}).reportedDuration,null);
    eq(G.fishIntuitionModel(by.get(1675),fd).seconds,null);
    for(const [id,seconds] of [[986,220],[999,160],[1005,420],[1006,300],[1338,360]])eq(G.fishIntuitionModel(by.get(id),fd).seconds,seconds);
    for(const counts of [{52226:1},{52226:-1,52228:1,52230:1},{52226:'',52228:1,52230:1},{52226:1,52228:1,52230:1,52214:1}])rejects(()=>G.fishIntuitionPlan(m,fd,counts));
    rejects(()=>G.fishIntuitionPlan(m,fd,{52226:1,52228:1,52230:1},91));
    rejects(()=>G.fishIntuitionPlan(by.get(495),fd,{45905:3,45903:1},1));
    for(const altered of [{...m,placeNameId:0},{...m,objectives:m.objectives.slice(1)},{...m,timeLimitSec:1},{...m,name:'Other'}])eq(G.fishIntuitionModel(altered,fd),null);
    eq(G.fishIntuitionModel(m,{...fd,names:{...fd.names,52226:'Wrong'}}),null);
    eq(G.fishIntuitionModel(m,{...fd,spots:fd.spots.map(s=>s.id===10228?{...s,fish:s.fish.slice(1)}:s)}),null);
    v.prerequisites[0].quantity=99;eq(G.fishIntuitionModel(m,fd).prerequisites[0].quantity,2);
    eq(G.fishIntuitionModel(by.get(1676),fd),null);
  });
  check('Master completion minima are independent of medal thresholds and exact to mission/pool',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data'));
    eq(gd.missions.filter(m=>G.fishMasterModel(m,fd)).map(m=>m.id).sort((a,b)=>a-b),[1675,1676,1677]);
    for(const [id,minimum,spot] of [[1675,10000,10226],[1676,8000,10227],[1677,30000,10228]]){
      const m=by.get(id);
      eq([m.gold,m.silver,G.fishMasterModel(m,fd).minimum,G.fishMasterModel(m,fd).spot],[0,0,minimum,spot]);
      eq(G.fishMasterPlan(m,fd,String(minimum-1)),{minimum,gap:1});
      eq(G.fishMasterPlan(m,fd,minimum+1),{minimum,gap:0});
      for(const score of ['',-1,0.5,' 1',Number.MAX_SAFE_INTEGER+1])rejects(()=>G.fishMasterPlan(m,fd,score));
      for(const altered of [{...m,id:0},{...m,gold:1},{...m,placeNameId:0},{...m,objectives:m.objectives.slice(1)}])eq(G.fishMasterModel(altered,fd),null);
      eq(G.fishMasterModel(m,{...fd,spots:fd.spots.map(s=>s.id===spot?{...s,fish:s.fish.slice(1)}:s)}),null);
      const item=fd.spots.find(s=>s.id===spot).fish[0];eq(G.fishMasterModel(m,{...fd,names:{...fd.names,[item]:'Wrong'}}),null);
    }
    rejects(()=>G.fishMasterPlan(by.get(1338),fd,0));
  });
  check('Master milestones use exact raw stage signature and separate corroboration',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data'));
    for(const [id,first,second,ids] of [[1675,10000,40000,[4,5]],[1676,8000,30500,[20,21]],[1677,30000,150000,[18,19]]]){
      const m=by.get(id),at=score=>G.fishMasterStages(m,fd,score);
      eq(at(first-1).next,1);eq(at(first-1).canComplete,false);
      eq(at(first).next,2);eq(at(first).canComplete,true);
      eq(at(second-1).stages[1].gap,1);eq(at(second).next,null);eq(at(second+1).stages[1].gap,0);
      eq(at(0).stages.map(s=>s.rawRecoveryId),ids);
      eq(at(0).stages.map(s=>s.rawMultiplierAfter),[150,200]);
      eq(at(0).stages.map(s=>s.reportedBonus),id===1676?[{seconds:240,gp:700,dutyUses:1,multiplierAfter:1.5},{seconds:360,gp:700,dutyUses:1,multiplierAfter:2}]:[null,null]);
      for(const [key,value] of [['Unknown18',999],['Unknown19',999],['TemporaryAction',999],['TemporaryActionCount',999]]){
        const altered={...m,objectives:m.objectives.map((o,i)=>i===1?{...o,raw:{...o.raw,[key]:value}}:o)};
        eq(G.fishMasterStages(altered,fd,0),null);
      }
      for(const score of ['',-1,0.5,' 1',Number.MAX_SAFE_INTEGER+1])rejects(()=>at(score));
    }
    eq(G.fishMasterStages(by.get(1338),fd,0),null);
  });
  check('six exact land Master milestones, bonuses and manual progress',()=>{
    const by=validate(gd).byId;
    eq(gd.missions.filter(m=>G.landMasterStages(m,0)).map(m=>m.id).sort((a,b)=>a-b),[1619,1620,1621,1647,1648,1649]);
    for(const [id,first,second,rec,uses] of [[1619,2250,7500,12,0],[1620,6000,17100,14,0],[1621,2500,6250,16,2],[1647,2250,7500,12,0],[1648,6000,17100,14,0],[1649,2500,6250,16,2]]){
      const m=by.get(id),at=score=>G.landMasterStages(m,score);
      eq(at(0).stages.map(s=>s.threshold),[first,second]);
      eq(at(first-1).next,1);eq(at(first-1).canComplete,false);eq(at(first).next,2);eq(at(first).canComplete,true);eq(at(second-1).stages[1].gap,1);eq(at(second).next,null);eq(at(second+1).stages[1].gap,0);
      eq(at(0).stages.map(s=>s.recoveryId),[rec,rec+1]);
      eq(at(0).stages.map(s=>s.reportedBonus),[{seconds:60,gp:1000,dutyUses:uses,multiplierAfter:1.5},{seconds:120,gp:1000,dutyUses:uses,multiplierAfter:2}]);
      for(const bad of ['',-1,0.5,' 1',Number.MAX_SAFE_INTEGER+1])rejects(()=>at(bad));
      for(const altered of [{...m,job:'FSH'},{...m,id:1675},{...m,gold:1},{...m,timeLimitSec:1},{...m,objectives:m.objectives.slice(1)},{...m,raw:{...m.raw,Unknown2:'False'}}])eq(G.landMasterStages(altered,0),null);
      for(const key of ['Unknown18','Unknown19','TemporaryAction','TemporaryActionCount','Unknown11','Unknown10','MapMarker','BronzeScore','MissionType']){
        const altered={...m,objectives:m.objectives.map((o,i)=>i===1?{...o,raw:{...o.raw,[key]:999}}:o)};
        eq(G.landMasterStages(altered,0),null);
      }
      at(0).stages[0].reportedBonus.gp=1;eq(at(0).stages[0].reportedBonus.gp,1000);
    }
    eq(G.landMasterStages(by.get(361),0),null);
  });
  check('land Master observed-gain estimates stop at milestone boundaries and require exact identity',()=>{
    const by=validate(gd).byId;
    for(const id of [1619,1620,1621,1647,1648,1649]){
      const m=by.get(id),[a,b]=G.landMasterStages(m,0).stages.map(x=>x.threshold),p=(before,score)=>G.landMasterObservedPlan(m,before,score);
      eq(p(0,100),{next:1,gap:a-100,gain:100,repeats:Math.ceil((a-100)/100)});
      eq(p(a,a+100),{next:2,gap:b-a-100,gain:100,repeats:Math.ceil((b-a-100)/100)});
      eq(p(b-2,b-1),{next:2,gap:1,gain:1,repeats:1});
      eq(p('',b),{next:null,gap:0,gain:null,repeats:null});
      for(const args of [[a-1,a],[0,a+1],[100,100],[101,100],['',100],[-1,100],[0,0.5],[0,' 100'],[0,Number.MAX_SAFE_INTEGER+1]])rejects(()=>p(...args));
      rejects(()=>G.landMasterObservedPlan({...m,gold:1},0,100));
    }
    rejects(()=>G.landMasterObservedPlan(by.get(361),0,100));
  });
  check('Hollow Harbor and Moros exact numerical observations and negative identity cases',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data'));
    eq(G.fishRangePlan(by.get(476),fd,0,45803,true),{gap:15000,minPoints:2500,maxPoints:2900,fewest:6,most:6});
    eq(G.fishRangePlan(by.get(476),fd,0,45799,false),{gap:15000,minPoints:0,maxPoints:0,fewest:null,most:null});
    eq(G.fishQuantityPlan(by.get(1336),fd,0,50162,true),{gap:3800,points:1200,additional:4});
    eq(G.fishRangePlan(by.get(1346),fd,0,50219,true),{gap:35000,minPoints:5000,maxPoints:6000,fewest:6,most:7});
    eq(G.fishRangePlan(by.get(1346),fd,0,50218,true).minPoints,null);
    for(const [id,item] of [[476,45803],[1336,50162],[1346,50219]]){
      const m=by.get(id),v=G.fishScoreModel(m,fd);eq(G.fishScoreModel({...m,timeLimitSec:1},fd),null);
      eq(G.fishScoreModel(m,{...fd,names:{...fd.names,[item]:'Wrong'} }),null);
      eq(G.fishScoreModel(m,{...fd,spots:fd.spots.map(s=>s.id===v.spot?{...s,fish:s.fish.slice(1)}:s)}),null);
    }
  });
  check('Master bait observations distinguish blank, dash and reported values with exact mission pool',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data'));
    eq(gd.missions.filter(m=>G.fishMasterBaitModel(m,fd)).map(m=>m.id).sort((a,b)=>a-b),[1675,1676,1677]);
    const a=G.fishMasterBaitModel(by.get(1675),fd);eq([a.initial,a.fish[0].refinedObservation,a.fish[4].refinedObservation],[3,'-',null]);
    eq(G.fishMasterBaitModel(by.get(1676),fd).fish[1].refinedObservation,'6-8');
    const m=by.get(1677),v=G.fishMasterBaitModel(m,fd);eq([v.initial,v.fish[5].item,v.fish[5].refinedObservation],[6,52231,'15-20']);
    v.fish[5].refinedObservation='fake';eq(G.fishMasterBaitModel(m,fd).fish[5].refinedObservation,'15-20');
    eq(G.fishMasterBaitModel({...m,gold:1},fd),null);
    eq(G.fishMasterBaitModel(m,{...fd,names:{...fd.names,52231:'Wrong'}}),null);
  });
  check('relationships list same-location missions and shared source items',()=>{
    const by=validate(gd).byId;
    const r=G.relations(by.get(361),gd.missions);
    eq(r.samePlace.length,34);
    eq(r.samePlace.slice(0,4),[362,363,364,365]);
    eq(r.sharedItems,[[48635,[362,363,365,393]]]);
    const e=G.relations(by.get(539),gd.missions);
    eq([e.samePlace.length,e.sharedItems.every(x=>x[1].length===0)],[0,true]);
  });
  check('mission GP budgets and exact fish target comparisons',()=>{
    const by=validate(gd).byId,fd=JSON.parse(B.extract(built,'fisher-data'));
    const a=G.missionBudget(by.get(361),600,100);
    eq([a.spendable,a.reserveMet,a.actions.find(x=>x.name==="King's Yield II").affordable],[500,true,true]);
    eq(G.missionBudget(by.get(361),599,100).actions.find(x=>x.name==="King's Yield II").shortfall,1);
    eq(G.missionBudget(by.get(433),199,0).actions.find(x=>x.name==='Scrutiny').affordable,false);
    eq(G.missionBudget(by.get(1336),700,100).actions.find(x=>x.name==='Triple Hook').shortfall,100);
    eq(G.missionBudget(by.get(1336),0,50).reserveMet,false);
    for(const m of gd.missions){const v=G.missionBudget(m,1000,0);eq(v.actions.every(x=>x.affordable),true);}
    for(const v of ['',-1,' 100',0.1,100000])rejects(()=>G.missionBudget(by.get(361),v,0));
    const fish=G.fishTargetComparison(by.get(1336),fd,0,true).find(x=>x.item===50162);eq([fish.higher,fish.lower],[4,4]);
    const zero=G.fishTargetComparison(by.get(476),fd,0,false).find(x=>x.item===45799);eq([zero.higher,zero.lower],[null,null]);
    rejects(()=>G.fishTargetComparison({...by.get(1336),gold:1},fd,0,true));rejects(()=>G.fishTargetComparison(by.get(361),fd,0,true));
  });
  check('manual expert guide uses observed condition, costs, outcomes and failure guard',()=>{
    const st=C.guideSettings(data,{...row,expert:true},req,{...settings,maxProgress:1000,maxQuality:2000,initialQuality:0},false);
    st.condFlag=2047;
    const init=CS.initialState(st);
    rejects(()=>C.guideState(CS,st,init,'6'));
    const s=C.guideAdvance(CS,st,C.guideState(CS,st,init,'0'),'Reflect','success');
    eq([s.quality,s.iq,s.cp,s.durability],[300,2,744,30]);
    const opts=C.guideOptions(CS,st,C.guideState(CS,st,s,'6'),1800);
    eq(opts.options.find(o=>o.key==='Manipulation').cp,48);
    eq(opts.options.some(o=>o.key==='MaterialMiracle'||o.key==='HeartAndSoul'),false);
    const centered=C.guideState(CS,st,s,'4');
    eq(C.guideOptions(CS,st,centered,1800).options.find(o=>o.key==='RapidSynthesis').rate,75);
    const failed=C.guideAdvance(CS,st,centered,'RapidSynthesis','failure');
    eq([failed.progress,failed.durability,failed.cp],[0,20,744]);
    rejects(()=>C.guideAdvance(CS,st,centered,'BasicSynthesis','failure'));
    rejects(()=>C.guideAdvance(CS,st,centered,'MaterialMiracle','success'));
    rejects(()=>C.guideState(CS,{...st,condFlag:1},s,'6'));
    const low={...s,durability:5,cp:0};
    const risk=C.guideOptions(CS,st,low,1800);
    eq(risk.options.find(o=>o.key==='BasicSynthesis').risk,'craft failure possible');
    eq(risk.recommended===null||!risk.options.find(o=>o.key===risk.recommended).risk,true);
    const finish=C.guideOptions(CS,st,{...low,progress:999,quality:1800},1800);
    eq(finish.recommended,'BasicSynthesis');
    rejects(()=>C.guideSettings(data,row,req,settings,false));
  });
  const P=new Function('module',B.extract(built,'cosmic-profiles')+';return module.exports;')({exports:{}});
  const index=P.catalog(data.missions,JSON.parse(gatherSource).missions);
  check('Cosmic save exact identities and unsupported medals',()=>{
    eq(index.size,1699);eq(P.medals(index.get(496)),['bronze','silver','gold']);eq(P.medals(index.get(536)),[]);
    rejects(()=>P.validate({...P.empty(),app:'eveniunt-completionist-tracker'},index));
    rejects(()=>P.validate({...P.empty(),version:6},index));
    rejects(()=>P.catalog([data.missions[0]],[{...data.missions[0],name:'different'}]));
  });
  check('Cosmic profiles isolate jobs and exact completion; round trip',()=>{
    let raw=null;const storage={getItem:k=>{eq(k,P.KEY);return raw;},setItem:(k,v)=>{eq(k,P.KEY);raw=v;}};
    const db=P.store(storage,index);db.create('One');const one=db.active().id;
    const c={level:100,craftsmanship:5000,control:4900,cp:600,manipulation:true,heartAndSoul:false,quickInnovation:false,cosmicTool:false};
    db.saveStats('CRP',c);db.saveStats('MIN',{level:100,gathering:5000,perception:4800,gp:900});db.record(496,'gold');db.record(536,null);
    rejects(()=>db.record(536,'gold'));rejects(()=>db.record(999999,'gold'));rejects(()=>db.saveStats('CRP',{...c,cp:'600'}));rejects(()=>db.create('one'));
    db.create('Two');eq(db.active().missions,{});eq(db.active().stats,{});db.record(496,'silver');db.switch(one);
    eq(db.active().missions,{'496':{medal:'gold'},'536':{medal:null}});eq(db.active().stats.CRP,c);
    const reopened=P.store(storage,index);eq(reopened.read(),db.read());const backup=db.export();
    rejects(()=>db.import(JSON.stringify({...db.read(),version:6})));eq(db.export(),backup);
    rejects(()=>db.import(backup.replace('"relic": {}','"relic": {"points":1}')));eq(db.export(),backup);
    db.record(496,'unrecorded');eq(db.active().missions,{'536':{medal:null}});rejects(()=>reopened.record(1,'gold'));db.import(backup);eq(db.active().missions['496'],{medal:'gold'});
  });
  check('All eleven jobs retain distinct stats and relic observations across characters and backups',()=>{
    let raw=null;const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};
    const db=P.store(storage,index);db.create('First');const first=db.active().id;
    const jobs=[...P.craftJobs,...P.gatherJobs];eq(jobs.length,11);
    const stats={},relic={};
    for(const [i,job] of jobs.entries()){
      const s=P.craftJobs.includes(job)?{level:90+i,craftsmanship:5000+i,control:4800+i,cp:600+i,manipulation:true,heartAndSoul:false,quickInnovation:false,cosmicTool:false}:{level:100,gathering:5000+i,perception:4800+i,gp:900+i};
      const r={stage:i,data:[i,null,0,null,null,null,null]};
      db.saveStats(job,s);db.saveRelic(job,r);stats[job]=s;relic[job]=r;
    }
    eq(db.active().stats,stats);eq(db.active().relic,relic);
    db.create('Second');const second=db.active().id;
    eq(db.active().stats,{});eq(db.active().relic,{});
    db.saveStats('CRP',{...stats.CRP,cp:750});db.saveRelic('CRP',{stage:19,data:Array(7).fill(0)});
    const backup=db.export();
    db.switch(first);eq(db.active().stats,stats);eq(db.active().relic,relic);
    db.import(backup);eq(db.active().id,second);eq(db.active().stats.CRP.cp,750);
    eq(db.active().relic.CRP.stage,19);
    const reopened=P.store(storage,index);reopened.switch(first);
    eq(reopened.active().stats,stats);eq(reopened.active().relic,relic);
  });
  check('Central stats batch and selected character copy are atomic and preserve unrelated records',()=>{
    let raw=null;const db=P.store({getItem:()=>raw,setItem:(k,v)=>{raw=v;}},index);
    db.create('Source');const source=db.active().id,c={level:100,craftsmanship:5000,control:4800,cp:600,manipulation:true,heartAndSoul:false,quickInnovation:false,cosmicTool:false};
    const g={level:100,gathering:5000,perception:4800,gp:900};
    db.saveStatsBatch(P.craftJobs,c);db.saveStatsBatch(P.gatherJobs,g);eq(Object.keys(db.active().stats).length,11);
    const before=db.export();rejects(()=>db.saveStatsBatch(['CRP','MIN'],c));eq(db.export(),before);
    rejects(()=>db.saveStatsBatch(['CRP','CRP'],c));eq(db.export(),before);
    db.create('Target');db.record(496,'gold');db.saveRelic('CRP',{stage:1,data:Array(7).fill(null)});
    db.saveStats('BSM',{...c,cp:700});db.copyStats(source,['CRP','FSH']);
    eq(db.active().stats,{BSM:{...c,cp:700},CRP:c,FSH:g});eq(db.active().missions,{'496':{medal:'gold'}});eq(db.active().relic.CRP.stage,1);
    const after=db.export();rejects(()=>db.copyStats(source,['MIN','XYZ']));eq(db.export(),after);rejects(()=>db.copyStats(db.active().id,['BSM']));eq(db.export(),after);
    db.saveStats('CRP',{...c,cp:650});db.switch(source);eq(db.active().stats.CRP,c);
  });
  check('Cosmic save refuses corrupted storage and failed writes',()=>{
    let raw='broken';const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};
    const db=P.store(storage,index);eq(db.blocked(),true);rejects(()=>db.create('No'));eq(raw,'broken');db.import(JSON.stringify(P.empty()));eq(db.blocked(),false);
    const denied=P.store({getItem:()=>null,setItem:()=>{throw Error('denied');}},index);rejects(()=>denied.create('No'));eq(denied.read(),P.empty());
  });
  check('Cosmic relic stage targets, unknowns, job and character isolation, v1 migration',()=>{
    eq(P.stages.length,20);eq(P.stages[8].requirements,[2800,2900,2300,1500,null,null,null]);
    eq(P.stages[13].requirements,[4700,4700,4700,4000,1500,null,null]);
    eq(P.stages[19].requirements,[9500,9500,9500,9500,5600,2700,1600]);
    let raw=null;const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};
    const db=P.store(storage,index);db.create('One');const id=db.active().id;
    db.record(496,'gold');const legacy={...db.read(),version:1,characters:db.read().characters.map(({availability,contexts,lodestone,...p})=>p)};delete legacy.archived;raw=JSON.stringify(legacy);
    const migrated=P.store(storage,index);eq(migrated.read().version,5);eq(migrated.active().missions,{'496':{medal:'gold'}});
    const v={stage:1,data:[250,null,0,null,null,null,null]};migrated.saveRelic('CRP',v);
    eq(P.relicProgress(v).remaining,[250,null,null,null,null,null,null]);
    rejects(()=>migrated.saveRelic('invalid',v));rejects(()=>migrated.saveRelic('MIN',{...v,stage:20}));rejects(()=>migrated.saveRelic('MIN',{...v,data:[1]}));
    rejects(()=>migrated.saveRelic('MIN',{...v,data:[-1,null,null,null,null,null,null]}));
    migrated.saveRelic('MIN',{stage:19,data:[null,null,null,null,null,null,null]});
    eq(P.relicProgress(migrated.active().relic.MIN).next,null);eq(P.tierBonus(migrated.active().relic,0,'CRP'),50);
    migrated.create('Two');eq(migrated.active().relic,{});migrated.switch(id);eq(migrated.active().relic.CRP,v);
    migrated.rename('Renamed');eq(migrated.active().name,'Renamed');rejects(()=>migrated.rename('Two'));
    eq(P.store(storage,index).read(),migrated.read());const backup=migrated.export();migrated.clearRelic('CRP');eq(migrated.active().relic.CRP,undefined);migrated.import(backup);eq(migrated.active().relic.CRP,v);
    rejects(()=>db.export());rejects(()=>db.rename('Stale'));eq(P.store(storage,index).active().name,'Renamed');
    rejects(()=>P.decode(JSON.stringify({...migrated.read(),version:1}),index));
  });
  check('Availability observations migrate v2 and isolate exact character and job identities',()=>{
    let raw=null;const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};
    const db=P.store(storage,index);db.create('One');const id=db.active().id;
    db.record(496,'gold');db.saveRelic('MIN',{stage:1,data:Array(7).fill(null)});
    const old=db.read(),{archived,...oldShape}=old;raw=JSON.stringify({...oldShape,version:2,characters:old.characters.map(({availability,contexts,lodestone,...p})=>p)});
    const next=P.store(storage,index);eq(next.read().version,5);eq(next.active().availability,{});eq(next.active().missions,old.characters[0].missions);eq(next.active().relic,old.characters[0].relic);
    const jobs=index.get(496).jobs;eq(jobs.length,2);
    next.observe(496,jobs[0],'available',123);next.observe(496,jobs[1],'missing-action',456);
    rejects(()=>next.observe(496,[...P.craftJobs,...P.gatherJobs].find(j=>!jobs.includes(j)),'available',123));
    rejects(()=>next.observe(496,jobs[0],'fabricated',123));
    next.create('Two');eq(next.active().availability,{});next.switch(id);
    eq(next.active().availability,{[jobs[0]+':496']:{status:'available',observedAt:123},[jobs[1]+':496']:{status:'missing-action',observedAt:456}});
    const backup=next.export();next.observe(496,jobs[0],'unknown',789);eq(next.active().availability[jobs[0]+':496'],undefined);eq(next.active().missions['496'],{medal:'gold'});
    next.import(backup);eq(P.store(storage,index).active().availability,next.active().availability);
    rejects(()=>db.export());
  });
  check('Eight-active-character roster migrates legacy overflow without losing any record',()=>{
    const jobs=index.get(496).jobs,st={level:100,gathering:5000,perception:4800,gp:900};
    const chars=Array.from({length:50},(_,i)=>({id:'c'+(i+1),name:'Legacy '+i,stats:{MIN:st},missions:{'496':{medal:'gold'}},relic:{MIN:{stage:i%20,data:Array(7).fill(null)}},availability:{[jobs[0]+':496']:{status:'available',observedAt:i}}}));
    let raw=JSON.stringify({app:P.TAG,version:3,active:'c50',characters:chars});const original=raw;
    const db=P.store({getItem:()=>raw,setItem:(k,v)=>{raw=v;}},index);
    eq(raw,original);const migratedChars=chars.map(p=>({...p,contexts:{},lodestone:null}));eq(db.read().characters,migratedChars);eq(P.roster(db.read()).map(x=>x.id),['c1','c2','c3','c4','c5','c6','c7','c50']);eq(db.read().archived.length,42);
    rejects(()=>db.create('Too many'));rejects(()=>db.restore('c8'));rejects(()=>db.switch('c8'));eq(raw,original);
    db.archive('c50');eq(db.active().id,'c1');db.restore('c8');eq(db.active(),migratedChars[7]);eq(db.read().characters,migratedChars);
    const backup=db.export();const stale=P.store({getItem:()=>raw,setItem:(k,v)=>{raw=v;}},index);
    db.archive('c8');rejects(()=>stale.restore('c50'));rejects(()=>db.create('Total limit'));
    for(const id of P.roster(db.read()).map(x=>x.id))db.archive(id);
    eq(db.active(),null);eq(db.read().characters,migratedChars);eq(db.read().archived.length,50);
    db.restore('c50');eq(db.active(),migratedChars[49]);db.import(backup);eq(db.active(),migratedChars[7]);
    for(const archived of [['c99'],['c8','c8'],['c8'],[]])rejects(()=>P.validate({...db.read(),archived},index));
    const denied=P.store({getItem:()=>raw,setItem:()=>{throw Error('quota');}},index);const before=denied.read();rejects(()=>denied.archive('c8'));eq(denied.read(),before);
  });
  check('Observed context, Lodestone and explicit Atelier backup copy do not add bonuses or conflate identities',()=>{
    let raw=null;const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;}},db=P.store(storage,index);
    db.create('Cosmic first');db.create('Cosmic target');const target=db.active().id;
    const st={level:100,craftsmanship:5000,control:4800,cp:600,manipulation:true,heartAndSoul:false,quickInnovation:false,cosmicTool:true};
    db.saveStats('CRP',st);db.record(496,'gold');db.saveRelic('CRP',{stage:1,data:Array(7).fill(null)});
    const context=P.emptyContext('CRP');context.permanent.cp=180;context.equipped.cp=580;context.food='Food (measured)';context.basis='buffed';db.saveContext('CRP',context);
    eq(db.active().stats.CRP,st);db.saveLodestone('12345678');eq(db.active().lodestone,'12345678');
    rejects(()=>db.saveLodestone('https://example.com'));rejects(()=>db.saveContext('CRP',{...context,basis:'made-up'}));
    const {cosmicTool,...row}=st,backup=JSON.stringify({app:'eveniunt-command-center',kind:'backup',v:1,save:{chars:[{id:'c1',name:'Atelier source'}],modules:{atelier:{v:1,chars:{c1:{stats:{j0:{...row,cp:570},j1:{...row,cp:9999}},food:{id:42,hq:true},potion:null,cosmicTool:true}},unassigned:{stats:{j2:row}}}}}});
    const source=P.atelierCandidates(backup)[0];eq(Object.keys(source.rows),['CRP']);eq(source.invalid,['BSM']);eq(source.rows.CRP.cosmicTool,false);
    const before=db.export();rejects(()=>db.importAtelier(backup,'c2',['CRP']));rejects(()=>db.importAtelier(backup,'c1',['BSM']));eq(db.export(),before);
    db.importAtelier(backup,'c1',['CRP']);eq(db.active().id,target);eq(db.active().stats.CRP,{...st,cp:570,cosmicTool:false});eq(db.active().contexts.CRP.equipped.cp,570);eq(db.active().contexts.CRP.permanent.cp,180);eq(db.active().contexts.CRP.food,'Atelier configured item #42 HQ');eq(db.active().missions,{'496':{medal:'gold'}});eq(db.active().relic.CRP.stage,1);eq(db.active().lodestone,'12345678');
    db.switch('c1');eq(db.active().stats,{});eq(db.active().contexts,{});db.switch(target);
    const current=db.read(),legacy={...current,version:4,characters:current.characters.map(({contexts,lodestone,...p})=>p)};
    const migrated=P.validate(legacy,index);eq(migrated.version,5);eq(migrated.characters[1].stats,current.characters[1].stats);eq(migrated.characters[1].contexts,{});eq(migrated.archived,current.archived);
    const saved=db.export(),restored=P.store({getItem:()=>saved,setItem:()=>{}},index);eq(restored.read(),db.read());
  });
  check('All twenty relic stages and bonus boundaries',()=>{
    const expected=[[null,null,null,null,null,null,null],[200,null,null,null,null,null,null],[500,null,null,null,null,null,null],[700,300,null,null,null,null,null],[1000,800,null,null,null,null,null],[1300,1200,500,null,null,null,null],[1700,1700,1100,null,null,null,null],[2200,2300,1700,700,null,null,null],[2800,2900,2300,1500,null,null,null],[3000,3000,3000,2000,null,null,null],[3450,3400,3250,2250,100,null,null],[3900,3800,3650,2650,400,null,null],[4300,4300,4150,3200,900,null,null],[4700,4700,4700,4000,1500,null,null],[5500,5500,5500,4300,1800,null,null],[6300,6300,6300,5500,2550,600,null],[7100,7100,7100,7100,3150,1600,null],[7900,7900,7900,7900,3950,1900,null],[8700,8700,8700,8700,4750,2300,600],[9500,9500,9500,9500,5600,2700,1600]];
    eq(P.stages.map(s=>s.requirements),expected);
    for(let i=0;i<19;i++){
      const target=expected[i+1],v={stage:i,data:target.map(n=>n===null?null:n+1)};
      eq(P.relicProgress(v).remaining,target.map(n=>n===null?null:0));
      eq(P.relicProgress({stage:i,data:Array(7).fill(null)}).remaining,Array(7).fill(null));
      eq(P.relicProgress({stage:i,data:Array(7).fill(0)}).remaining,target);
    }
    const jobs=[...P.craftJobs,...P.gatherJobs];
    for(const [tier,end] of [8,13,16,19].entries())for(let n=0;n<=10;n++){
      const observations=Object.fromEntries(jobs.slice(0,n+1).map(j=>[j,{stage:end,data:Array(7).fill(null)}]));
      eq(P.tierBonus(observations,tier,jobs[0]),n>=5?150:n>=3?100:n>=1?50:0);
      eq(P.tierBonus({CRP:{stage:end-1,data:Array(7).fill(null)}},tier,'MIN'),0);
    }
  });
  check('mission decision support uses exact evidence and preserves unknowns',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m]));
    eq(G.fishPriority(by.get(1666),fd,true).targets.map(t=>t.item),[52168]);
    eq(G.fishPriority(by.get(476),fd,false).targets.map(t=>t.item),[45803]);
    eq(G.fishPriority(by.get(483),fd,false),null);
    eq(G.fishPriority({...by.get(1666),gold:1},fd,false),null);
    const h=G.fishHookDecision(by.get(1666),fd,0,52168,true,800,200);
    eq(h.options.map(x=>[x.name,x.remaining,x.affordable,x.saves]),[['Hook',1100,true,0],['Double Hook',0,true,1100],['Triple Hook',0,false,1100]]);
    eq(G.fishHookDecision(by.get(1004),fd,0,47673,false,999,0).options.length,1);
    rejects(()=>G.fishHookDecision(by.get(476),fd,0,45803,false,500,0));
    rejects(()=>G.fishHookDecision(by.get(1666),fd,0,52168,true,'',0));
    const m=by.get(361),i=m.objectives[0].items[0];
    eq(G.landQuantityDecision(m,0,i.item,i.quantity,1,500,3,2).options.map(x=>[x.cost,x.remaining]),[[0,0],[0,0],[500,0]]);
    const gap=Math.min(i.quantity,5);
    eq(G.landQuantityDecision(m,0,i.item,i.quantity-gap,1,500,3,2).options.map(x=>[x.cost,x.remaining]),[[0,Math.max(0,gap-3)],[Math.ceil(Math.max(0,gap-3)/2)*100,0],[500,0]]);
    rejects(()=>G.landQuantityDecision(m,0,999999,0,1,500,3,2));
    rejects(()=>G.landQuantityDecision(m,0,i.item,0,0,500,3,2));
    for(const mission of gd.missions){const v=G.fishPriority(mission,fd,false);if(v){eq(v.targets.every(t=>t.points>0),true);eq(v.targets.every(t=>G.fishScoreModel(mission,fd).fish.some(row=>row[0]===t.item)),true);}}
  });

  check('Fisher speed routes use exact objectives, pool and explicit reported remaining-time thresholds',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m]));
    const expected=[[453,10045,[[45701,2]],1510,1530,270],[967,10110,[[47430,2]],1460,1530,270],[1321,10164,[[50095,2]],1460,1530,270],[1651,10202,[[52101,2]],1460,1530,270],[481,10073,[[45870,1]],160,200,100],[1005,10151,[[47661,1]],280,420,180],[1347,10190,[[50225,1]],100,250,350],[1669,10220,[[52184,1]],1110,1250,550],[1672,10223,[[52200,1],[52201,1]],250,400,250]];
    for(const [id,spot,targets,silver,gold,elapsed] of expected){
      const m=by.get(id),v=G.fishSpeedModel(m,fd);
      eq([v.spot,v.targets.map(t=>[t.item,t.quantity]),v.silverRemaining,v.goldRemaining,v.goldElapsed],[spot,targets,silver,gold,elapsed]);
      eq(v.steps.length>=2,true);eq(v.sources.length>=2,true);
      for(const bad of [{...m,gold:1},{...m,job:'MIN'},{...m,previousMission:999},{...m,timeLimitSec:1},{...m,raw:{...m.raw,WKSMissionSupplyItem:'0'}},{...m,objectives:[{...m.objectives[0],items:m.objectives[0].items.map(i=>({...i,quantity:i.quantity+1}))}]}])eq(G.fishSpeedModel(bad,fd),null);
      eq(G.fishSpeedModel(m,{...fd,spots:fd.spots.map(x=>x.id===spot?{...x,fish:x.fish.slice(1)}:x)}),null);
      eq(G.fishSpeedModel(m,{...fd,names:{...fd.names,[targets[0][0]]:'Wrong fish'}}),null);
      eq(G.fishSpeedModel(m,{...fd,source:{...fd.source,commit:'wrong'}}),null);
    }
    eq(gd.missions.filter(m=>G.fishSpeedModel(m,fd)).map(m=>m.id).sort((a,b)=>a-b),expected.map(x=>x[0]).sort((a,b)=>a-b));
    eq(G.fishSpeedModel(by.get(1666),fd),null);
  });
  check('advanced Fisher mission decisions reconcile bait, objective, spot and deadline',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m]));
    const expected=[[454,10046,45947,999,null,null,0],[456,10048,45948,999,null,null,0],[457,10049,45949,5,null,null,0],[459,10051,45949,999,null,null,0],[461,10053,45950,999,null,null,0],[462,10054,45949,999,null,null,0],[465,10057,45952,999,null,null,0],[471,10063,45956,999,null,null,0],[478,10070,45958,999,null,null,0],[479,10071,45964,10,null,null,0],[966,10109,47681,5,null,null,0],[981,10124,47687,999,null,null,0],[990,10133,47695,999,null,null,0],[1329,10172,50235,12,null,null,0],[1331,10174,50234,999,null,null,0],[1334,10177,50239,15,null,null,0],[1337,10180,50245,999,null,null,0],[1659,10210,52241,12,null,null,0],[1661,10212,52240,999,null,null,0],[1664,10215,52246,20,null,null,0],[1667,10218,52244,999,null,null,0],[1668,10219,52244,10,null,null,0],[473,10065,45958,10,null,null,0],[991,10134,47693,15,null,null,0],[1339,10182,50241,10,null,null,0],[1342,10185,50244,999,null,null,0],[452,10044,45947,5,null,null,0],[969,10112,47682,999,150,null,0],[972,10115,47683,999,260,null,0],[1326,10169,50233,999,null,null,0],[1340,10183,50248,999,null,null,0],[974,10117,47684,20,null,null,0],[1325,10168,50233,20,null,null,0],[1655,10206,52239,20,null,null,0],[1670,10221,52245,10,null,null,0],[1333,10176,50240,999,290,null,1],[1663,10214,52244,999,510,null,1],[1665,10216,52246,999,300,22,3],[1673,10224,52243,999,165,26,2],[1330,10173,50238,999,null,null,0],[1660,10211,52242,999,null,null,0],[1654,10205,52238,5,null,null,0],[1344,10187,50244,10,null,null,0],[1343,10186,50249,999,null,null,0],[451,10043,45947,999,110,5,0],[458,10050,45949,999,260,null,0],[470,10062,45955,999,250,13,0],[474,10066,45958,999,315,18,0],[965,10108,47681,999,120,5,0],[988,10131,47692,999,290,15,0],[1320,10163,50230,999,100,5,0],[1332,10175,50237,999,230,12,3],[1335,10178,50243,999,300,22,3],[1345,10188,50243,999,240,48,3],[1650,10201,52236,999,100,5,0],[1662,10213,52241,999,230,12,3],[460,10052,45949,20,null,null,0],[1341,10184,50241,999,null,null,1],[1656,10207,52239,999,null,null,0],[1671,10222,52245,999,null,null,0],[1674,10225,52243,999,null,null,0],[970,10113,47682,999,null,null,0],[975,10118,47685,999,null,null,0],[979,10122,47687,999,null,null,0],[985,10128,47690,999,null,null,0],[992,10135,47695,999,null,null,0],[508,10088,45961,999,null,null,0],[511,10091,45959,999,null,null,0]];
    for(const [id,spot,bait,count,elapsed,quantity,uses] of expected){
      const m=by.get(id),v=G.fishMissionDecision(m,fd);
      eq([v.spot,v.bait.item,v.bait.count,v.deadline?.goldElapsed??null,v.quantity,v.multihookUses],[spot,bait,count,elapsed,quantity,uses]);
      eq(v.steps.length>=2,true);eq(v.sources.length,id===1342?3:2);
      eq(G.fishMissionDecision({...m,gold:m.gold+1},fd),null);
      eq(G.fishMissionDecision({...m,raw:{...m.raw,WKSMissionSupplyItem:'0'}},fd),null);
      eq(G.fishMissionDecision({...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,RequiredFishQuantity:99}}]},fd),null);
      eq(G.fishMissionDecision(m,{...fd,spots:fd.spots.map(x=>x.id===spot?{...x,fish:x.fish.slice(1)}:x)}),null);
      eq(G.fishMissionDecision(m,{...fd,names:{...fd.names,[fd.spots.find(x=>x.id===spot).fish[0]]:'wrong'}}),null);
      eq(G.fishMissionDecision(m,{...fd,source:{...fd.source,commit:'wrong'}}),null);
    }
    eq(gd.missions.filter(m=>G.fishMissionDecision(m,fd)).map(m=>m.id).sort((a,b)=>a-b),expected.map(x=>x[0]).sort((a,b)=>a-b));
    for(const id of [966,981,990,1329,1331,1334,1337,1659,1661,1664,1667,1668,473,991,1339,1342,452,969,972,1326,1340,451,458,470,474,965,988,1320,1332,1335,1345,1650,1662]){const m=by.get(id),o=m.objectives[0];eq(G.fishMissionDecision({...m,objectives:[{...o,raw:{...o.raw,TemporaryActionCount:o.raw.TemporaryActionCount+1}}]},fd),null);eq(G.fishMissionDecision({...m,objectives:[{...o,raw:{...o.raw,TemporaryAction:999}}]},fd),null);}
    eq(G.fishMissionDecision(by.get(361),fd),null);
    eq(G.fishMissionDecision(by.get(1672),fd),null);
  });
  check('conditional Fisher size and action advice stays objective-specific',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m])),G2={exports:{}};new Function('module',gatherCode)(G2);const a=G2.exports;
    const d=id=>a.fishMissionDecision(by.get(id),fd), has=(id,s)=>eq(d(id).steps.join(' ').includes(s),true);
    has(452,'best individual fish');has(452,'synchronization');has(969,'two different species');eq(d(969).variety,undefined);
    eq(d(972).targets.map(x=>[x.item,x.quantity]),[[47446,1],[47447,1]]);
    has(1326,'live accumulated score');has(1340,'560 GP plus 50 GP');has(474,'No Stellar Action Multihook');has(988,'400 GP');has(988,'not apply the 18-second cue to Chum');has(1345,'2500 GP');
    eq(d(988).sources[0].endsWith('oldid=1506820'),true);eq(d(1662).sources[0].endsWith('oldid=1334259'),true);
    eq(d(464),null);
  });
  check('limited bait variety checklist and prior speed bait IDs',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m]));
    for(const id of [974,1325,1655]){
      const m=by.get(id),ids=G.fishMissionDecision(m,fd).variety.pool.map(x=>x.item);
      eq(G.fishLimitedVarietyPlan(m,fd,[],20,0).minimumGap,2);
      eq(G.fishLimitedVarietyPlan(m,fd,ids,0,3000).goldGap,1000);
      eq(G.fishLimitedVarietyPlan(m,fd,ids.slice(0,2),18,4000).missing.length,2);
      rejects(()=>G.fishLimitedVarietyPlan(m,fd,[ids[0],ids[0]],20,0));
      rejects(()=>G.fishLimitedVarietyPlan(m,fd,[999999],20,0));
      rejects(()=>G.fishLimitedVarietyPlan(m,fd,[],21,0));
      rejects(()=>G.fishLimitedVarietyPlan(m,fd,[],'',0));
    }
    rejects(()=>G.fishLimitedVarietyPlan(by.get(1670),fd,[],10,0));
    for(const [id,item] of [[453,45947],[481,45964],[967,47681],[1005,47695],[1321,50230],[1347,50239],[1651,52236],[1669,52243],[1672,52245]])eq(G.fishSpeedModel(by.get(id),fd).supply.item,item);
  });

  check('sequential and critical delivery routes reconcile exact identities and live inputs',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m]));
    const expected=[[463,10055,[45735,45736,45737,45738],[45949,45950],"variety",500],[467,10059,[45754,45755,45756,45757,45758],[45953],"largest",null],[484,10076,[45841,45842,45843,45844,45845,45846],[45959],"specified",230],[486,10078,[45847,45848,45849,45850,45851],[45959,45960],"variety",180],[487,10079,[45877,45878,45879,45880,45881,45882],[45961],"score",null],[997,10141,[47567,47568,47569,47570,47571,47572],[47692],"specified",300],[1002,10148,[47626,47627,47628,47629,47630,47631],[47694],"largest",null],[542,10092,[45935,45936,45937],[45966],"delivery",null],[543,10093,[45938,45939],[45967],"delivery",null],[544,10096,[45945,45946],[45966],"delivery",null],[1037,10153,[47674,47675],[47702],"delivery",null],[1038,10154,[47676,47677],[47702],"delivery",null],[1039,10155,[47678,47679,47680],[47703],"delivery",null],[1368,10191,[50226,50227],[50251],"delivery",null],[1369,10192,[50228,50229],[50250],"delivery",null],[1698,10229,[52232,52233],[52253],"delivery",null],[1699,10230,[52234,52235],[52253],"delivery",null]];
    for(const [id,spot,pool,bait,kind,deadline] of expected){
      const m=by.get(id),v=G.fishSequenceModel(m,fd);
      eq([v.spot,v.pool.map(p=>p.item),v.baits.map(b=>b.item),v.kind,v.deadline?.goldElapsed??null],[spot,pool,bait,kind,deadline]);
      eq(G.fishSequenceModel({...m,previousMission:999},fd),null);
      eq(G.fishSequenceModel({...m,raw:{...m.raw,WKSMissionSupplyItem:'0'}},fd),null);
      eq(G.fishSequenceModel({...m,objectives:m.objectives.map(o=>({...o,raw:{...o.raw,TemporaryAction:99}}))},fd),null);
      eq(G.fishSequenceModel(m,{...fd,spots:fd.spots.map(s=>s.id===spot?{...s,fish:s.fish.slice().reverse()}:s)}),null);
      eq(G.fishSequenceModel(m,{...fd,source:{...fd.source,commit:'wrong'}}),null);
      if(kind==='variety'){eq(G.fishSequenceProgress(m,fd,pool,0).gap,0);rejects(()=>G.fishSequenceProgress(m,fd,[pool[0],pool[0]],0));}
      else if(kind==='delivery'){eq(G.fishSequenceProgress(m,fd,99,0).deliveryPending,true);eq(G.fishSequenceProgress(m,fd,99,0,true).deliveryPending,false);rejects(()=>G.fishSequenceProgress(m,fd,0,1,true));eq(G.fishSequenceModel({...m,objectives:m.objectives.slice(0,1)},fd),null);}
      else eq(G.fishSequenceProgress(m,fd,0,m.timeLimitSec).gap,kind==='specified'?m.objectives[0].items[0].quantity:m.gold);
      rejects(()=>G.fishSequenceProgress(m,fd,kind==='variety'?[]:0,m.timeLimitSec+1));
    }
    eq(gd.missions.filter(m=>G.fishSequenceModel(m,fd)).map(m=>m.id).sort((a,b)=>a-b),[...expected.map(x=>x[0]),455,466,469,977,978,983,1323,1653,477,480,482,488,489,490,491,492,493,494,984,994,996,998].sort((a,b)=>a-b));
    eq(G.fishSequenceModel(by.get(1003),fd),null);
  });

  check('advanced land routes: source identity and conditional live decisions',()=>{
    const gd=JSON.parse(gatherSource),by=new Map(gd.missions.map(m=>[m.id,m]));
    const expected=[[1284,42060,0,[50427],4800],[1285,42060,0,[50372],6400],[1286,42060,0,[50373],10800],[1289,42060,0,[50375],7400],[1290,42060,0,[50376],11400],[1291,41307,2,[50375,50378],1750],[1312,42060,0,[50395],4800],[1313,42060,0,[50396],6400],[1314,42060,0,[50392],10800],[1317,42060,0,[50398],7400],[1318,42060,0,[50399],11400],[1319,41307,2,[50398,50401],1750],[1614,42060,0,[52054],10800],[1642,42060,0,[52076],10800]];
    for(const [id,action,uses,targets,gold] of expected){
      const m=by.get(id),v=G.landRouteModel(m);
      eq([v.action,v.uses,v.targets.map(t=>t.item),v.gold],[action,uses,targets,gold]);
      eq(G.landRouteModel({...m,previousMission:999}),null);
      eq(G.landRouteModel({...m,placeNameId:999}),null);
      eq(G.landRouteModel({...m,objectives:m.objectives.map(o=>({...o,raw:{...o.raw,TemporaryAction:99}}))}),null);
      const live={score:0,seconds:v.time,gp:350,reserve:100,integrity:1,dutyReady:true,...(action===42060?{chance:90,boon:50,chain:4,quick:false}:{uses:2})};
      const p=G.landRoutePlan(m,live);eq([p.gap,p.spendable],[gold,250]);
      eq(p.actions.find(a=>a.cost===300).affordable,false);
      if(action===42060){
        eq(p.actions.some(a=>a.name==='Greater Reach'),true);
        eq(G.landRoutePlan(m,{...live,quick:true}).actions.some(a=>a.name==='Greater Reach'),false);
        eq(G.landRoutePlan(m,{...live,boon:0}).actions.some(a=>a.name.includes('Gift')),false);
        eq(p.actions.some(a=>a.name.includes('Gift')),v.kind!=='chains');
        if(v.kind==='boons')eq(G.landRoutePlan(m,{...live,chain:0}).actions.some(a=>a.cost===300),true);
        if(v.kind==='chains')eq(G.landRoutePlan(m,{...live,chain:0}).actions.some(a=>a.cost===300),false);
      }else{
        eq(p.actions.some(a=>a.name.includes('Standard')),false);
        eq(G.landRoutePlan(m,{...live,integrity:2}).actions.some(a=>a.name.includes('Standard')),true);
        rejects(()=>G.landRoutePlan(m,{...live,uses:3}));
      }
      eq(G.landRoutePlan(m,{...live,score:gold}).actions,[]);
      eq(G.landRoutePlan(m,{...live,seconds:0}).actions,[]);
      rejects(()=>G.landRoutePlan(m,{...live,gp:''}));
      rejects(()=>G.landRoutePlan(m,{...live,seconds:v.time+1}));
    }
    eq(gd.missions.filter(m=>G.landRouteModel(m)&&!G.landRouteModel(m).output).map(m=>m.id),[...expected.map(x=>x[0]),442,896,919,938,961].sort((a,b)=>a-b));
  });


  check('reduction and critical land delivery distinguish output, score and turn-in',()=>{
    const gd=JSON.parse(gatherSource),by=new Map(gd.missions.map(m=>[m.id,m]));
    for(const [id,input,output] of [[1282,50379,50381],[1310,50402,50404],[1612,52060,52062],[1640,52082,52084]]){
      const m=by.get(id),v=G.landRouteModel(m);
      eq([v.targets[0].item,v.output.item,v.output.quantity,v.uses],[input,output,25,2]);
      const live={score:1600,seconds:60,gp:300,reserve:100,integrity:2,uses:1,dutyReady:true,outputs:24};
      const p=G.landRoutePlan(m,live);eq([p.gap,p.quantityGap,p.targetsMet],[0,1,false]);
      eq(p.actions.some(a=>a.name.includes('Standard')),true);
      eq(G.landRoutePlan(m,{...live,outputs:25}).actions,[]);
      eq(G.landRoutePlan(m,{...live,outputs:25,score:1599}).targetsMet,false);
      rejects(()=>G.landRoutePlan(m,{...live,outputs:''}));
      eq(G.landRouteModel({...m,objectives:m.objectives.map(o=>({...o,items:o.items.map(i=>({...i,quantity:24}))}))}),null);
    }
    const ids=[536,537,538,539,540,541,1031,1032,1033,1034,1035,1036,1364,1365,1366,1367,1694,1695,1696,1697];
    for(const id of ids){const m=by.get(id),v=G.landDeliveryModel(m);
      eq([v.item,v.name,v.quantity,v.time],[m.objectives[0].items[0].item,gd.enrichment.items[m.objectives[0].items[0].item],16,1200]);
      eq(G.landDeliveryProgress(m,15,100,20,false).phase,'gather');
      eq(G.landDeliveryProgress(m,15,20,20,false).phase,'travel reserve reached');
      eq(G.landDeliveryProgress(m,16,100,20,false).phase,'deliver');
      eq(G.landDeliveryProgress(m,16,0,20,false).phase,'expired');
      eq(G.landDeliveryProgress(m,16,100,20,true).deliveryPending,false);
      rejects(()=>G.landDeliveryProgress(m,15,100,20,true));
      rejects(()=>G.landDeliveryProgress(m,16,1201,0,false));
      eq(G.landDeliveryModel({...m,objectives:m.objectives.slice(0,1)}),null);
      eq(G.landDeliveryModel({...m,special:false}),null);
    }
    eq(gd.missions.filter(m=>G.landDeliveryModel(m)).map(m=>m.id),ids);
  });


  check('sequential entry routes and independent limited-bait variety score',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m]));
    for(const [id,spot,bait,kind] of [[488,10080,[45960],"score"],[489,10081,[45963],"score"],[490,10082,[45964],"largest"],[491,10083,[45965,45963],"limited variety"],[492,10084,[45964],"largest"],[996,10140,[47694],"largest"],[998,10142,[47693],"largest"]]){
      const m=by.get(id),v=G.fishSequenceModel(m,fd);
      eq([v.spot,v.baits.map(b=>b.item),v.kind],[spot,bait,kind]);
      eq(G.fishSequenceModel({...m,previousMission:123456},fd),null);
      eq(G.fishSequenceModel({...m,raw:{...m.raw,WKSMissionSupplyItem:'0'}},fd),null);
      eq(G.fishSequenceModel(m,{...fd,spots:fd.spots.map(p=>p.id===spot?{...p,fish:p.fish.slice().reverse()}:p)}),null);
      if(kind==='limited variety'){
        const live={caught:v.pool.slice(0,4).map(p=>p.item),score:5000,bait:[5,7]};
        const p=G.fishSequenceProgress(m,fd,live,50);eq([p.gap,p.goldGap,p.bait],[0,1000,[5,7]]);
        rejects(()=>G.fishSequenceProgress(m,fd,{...live,bait:[13,7]},50));
        rejects(()=>G.fishSequenceProgress(m,fd,{...live,score:''},50));
        rejects(()=>G.fishSequenceProgress(m,fd,{...live,caught:[v.pool[0].item,v.pool[0].item]},50));
      }else eq(G.fishSequenceProgress(m,fd,0,m.timeLimitSec).gap,m.gold);
    }
  });

  check('Unidentified Aquatic Specimens quantity and timed species route',()=>{
    const G={exports:{}};new Function('module',gatherCode)(G);const a=G.exports,d=JSON.parse(gatherSource),f=JSON.parse(fisherSource),m=d.missions.find(x=>x.id===493),n=d.missions.find(x=>x.id===494);
    const v=a.fishSequenceModel(m,f),w=a.fishSequenceModel(n,f);
    eq([v.kind,v.requiredQuantity,v.spot,v.baits[0].item,v.deadline.goldElapsed],['quantity',18,10085,45963,160]);
    eq([w.kind,w.minimumVariety,w.spot,w.baits[0].item,w.deadline.goldElapsed,w.predecessor],['variety',6,10086,45964,280,493]);
    eq(a.fishSequenceProgress(m,f,16,81),{gap:2,goldTimeRemaining:1});eq(a.fishSequenceProgress(m,f,18,79),{gap:0,goldTimeRemaining:-1});
    eq(a.fishSequenceProgress(n,f,w.pool.slice(0,5).map(p=>p.item),230).gap,1);
    eq(a.fishSequenceProgress(n,f,w.pool.map(p=>p.item),229).goldTimeRemaining,-1);
    rejects(()=>a.fishSequenceProgress(m,f,-1,80));rejects(()=>a.fishSequenceProgress(n,f,[w.pool[0].item,w.pool[0].item],230));
    eq(a.fishSequenceModel({...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,RequiredFishQuantity:17}}]},f),null);
    eq(a.fishSequenceModel({...n,previousMission:492},f),null);
  });
  check('standalone readable software and font license notices',()=>{
    eq(built.includes('id="cosmic-licenses"'),true);
    for(const phrase of ['Apache License','TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION','SIL OPEN FONT LICENSE Version 1.1','Copyright 2020 The Fraunces Project Authors','Copyright 2020 Braille Institute of America','Copyright 2017 IBM Corp.','Copyright 2019 The Big Shoulders Project Authors (https://github.com/xotypeco/big_shoulders)','Copyright 2020 The Cinzel Project Authors','Distribution rights for extracted game data'])eq(built.includes(phrase),true);
  });
  check('Sinus sequential land chains and boons use independent exact identities',()=>{
    const G={exports:{}};new Function('module',gatherCode)(G);const a=G.exports,d=JSON.parse(gatherSource);
    for(const [id,prev,item,name,info,kind,rev] of [[394,393,48649,'Lunar Earth Fragment',380,'chain',1007034],[396,395,48654,'Lunar Yellow Copper Ore',385,'boon',1007035],[439,438,48681,'Coraleaf',412,'chain',1007068],[441,440,48705,'Moonglory Log',436,'boon',1007067]]){
      const m=d.missions.find(x=>x.id===id),v=a.observedScoreModel(m);
      eq([v.target,v.predecessor,v.wikiRevision],[{item,name,info},prev,rev]);
      if(kind==='chain'){eq(a.observedScorePlan(m,1850,8),{gap:1100,boonsOnly:null,chainPoints:1100,gapAfterChain:0});rejects(()=>a.observedScorePlan(m,1850,9));}
      else{eq(a.observedScorePlan(m,4999),{gap:401,boonsOnly:3,chainPoints:null,gapAfterChain:null});rejects(()=>a.observedScorePlan(m,4999,0));}
      for(const changed of [{...m,previousMission:0},{...m,placeNameId:0},{...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,TemporaryAction:1}}]}])eq(a.observedScoreModel(changed),null);
    }
  });
  check('three-minute exact collectable routes, weather identity and observed score bands',()=>{
    const G={exports:{}};new Function('module',gatherCode)(G);const a=G.exports,d=JSON.parse(gatherSource);
    for(const [id,prev,item,name,bronze,silver,place,todo,marker,lot,special,link,rev] of [[442,441,48701,"Mycophlox Scales",800,900,5222,134,18,"0","0","EX%2B%3A_High-grade_Energization_Materials_III_%28Botanist%29",null],[896,null,47371,"Soda Vitrilith",700,1000,5305,600,53,"0","15","EX%2B%3A_Hyper-refractive_Lenses",1025135],[919,918,47375,"Glass Jasper",700,1000,5308,623,60,"12","0","EX%2B%3A_Geothermal_Survey_%28Miner%29",null],[938,null,47402,"Myrrhine Leaf",700,1000,5319,642,64,"0","16","EX%2B%3A_Ultrathin_Lenses",1025179],[961,960,47406,"Ventweed",700,1000,5308,665,71,"12","0","EX%2B%3A_Geothermal_Survey_%28Botanist%29",null]]){
      const m=d.missions.find(x=>x.id===id),v=a.landRouteModel(m);
      eq([v.targets,v.predecessor,v.bronze,v.silver,v.gold,v.time,v.action,v.uses],[[{item,name}],prev,bronze,silver,1200,180,41307,2]);
      const live={score:1000,seconds:60,gp:300,reserve:100,integrity:2,uses:1,dutyReady:true};
      const p=a.landRoutePlan(m,live);eq([p.gap,p.spendable],[200,200]);
      eq(p.actions.some(x=>x.name.includes('Standard')),true);
      eq(a.landRoutePlan(m,{...live,integrity:1}).actions.some(x=>x.name.includes('Standard')),false);
      eq(a.landRoutePlan(m,{...live,seconds:0}).actions,[]);
      eq(a.landRoutePlan(m,{...live,score:1200}).actions,[]);
      rejects(()=>a.landRoutePlan(m,{...live,uses:3}));
      for(const bad of [{...m,previousMission:9999},{...m,placeNameId:0},{...m,raw:{...m.raw,WKSMissionLotterySpecialCond:'999'}},{...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,TemporaryActionCount:1}}]}]){
        eq(a.landRouteModel(bad),null);eq(a.observedCollectModel(bad),null);
      }
      if(rev){eq(a.observedCollectModel(m).wikiRevision,rev);eq(a.observedCollectPlan(m,1000,900),{gap:200,minPoints:70,maxPoints:100,fewest:2,most:3});rejects(()=>a.observedCollectPlan(m,1000,349));}
      else eq(a.observedCollectModel(m),null);
    }
    eq(built.includes('Copyright 2026 SplitzHappen'),true);
  });
  check('five exact Fisher size and quantity routes',()=>{
    const G={exports:{}};new Function('module',gatherCode)(G);const a=G.exports,d=JSON.parse(gatherSource),f=JSON.parse(fisherSource);
    for(const [id,kind,spot,item,count,quota,deadline] of [[477,'largest',10069,45959,15,null,null],[480,'quantity',10072,45962,999,18,1550],[482,'largest',10074,45958,999,null,null],[984,'quantity',10127,47688,999,17,1440],[994,'score',10138,47697,999,null,null]]){
      const m=d.missions.find(x=>x.id===id),v=a.fishSequenceModel(m,f);
      eq([v.kind,v.spot,v.baits[0].item,v.baits[0].count,v.requiredQuantity,v.deadline?.goldRemaining??null],[kind,spot,item,count,quota,deadline]);
      eq(a.fishSequenceModel({...m,placeNameId:0},f),null);eq(a.fishSequenceModel({...m,raw:{...m.raw,WKSMissionSupplyItem:'0'}},f),null);
      eq(a.fishSequenceModel(m,{...f,spots:f.spots.map(s=>s.id===spot?{...s,fish:s.fish.slice(1)}:s)}),null);
      if(quota){eq(a.fishSequenceProgress(m,f,quota-2,deadline+1),{gap:2,goldTimeRemaining:1});eq(a.fishSequenceProgress(m,f,quota,deadline-1),{gap:0,goldTimeRemaining:-1});}
      else eq(a.fishSequenceProgress(m,f,m.gold-1,1),{gap:1,seconds:1});
      rejects(()=>a.fishSequenceProgress(m,f,-1,1));rejects(()=>a.fishSequenceProgress(m,f,0,m.timeLimitSec+1));
    }
    eq(a.fishSequenceModel(d.missions.find(x=>x.id===1003),f),null);
  });
  check('Expanded acceptance: all relic columns, jobs, tiers and isolated storage',()=>{
    const jobs=[...P.craftJobs,...P.gatherJobs],levels=[10,30,55,150,290,430,560,690,720,725,730,735,740,750,755,760,765,770,775,780];
    eq(P.stages.map(s=>s.il),levels);
    const tierFor=i=>i<=8?'Novice':i<=13?'Intermediate':i<=16?'Advanced':'Expert';
    let cells=0,bonusCases=0;
    for(const [i,stage] of P.stages.entries()){
      eq(stage.tier,tierFor(i));
      for(let col=0;col<7;col++){
        const target=P.stages[i+1]?.requirements[col]??null;
        for(const observed of [null,0,Math.max(0,(target??1)-1),(target??0)+1,Number.MAX_SAFE_INTEGER]){
          const data=Array(7).fill(null);data[col]=observed;
          const result=P.relicProgress({stage:i,data});
          eq(result.next,P.stages[i+1]??null);
          eq(result.remaining,i===19?null:Array.from({length:7},(_,k)=>k!==col||target===null||observed===null?null:Math.max(0,target-observed)));
          cells++;
        }
      }
    }
    eq(cells,700);
    for(const [tier,end] of [8,13,16,19].entries())for(const excluded of jobs)for(let count=0;count<=10;count++){
      const others=jobs.filter(j=>j!==excluded);
      const observations=Object.fromEntries(others.map((j,i)=>[j,{stage:i<count?end:end-1,data:Array(7).fill(null)}]));
      observations[excluded]={stage:19,data:Array(7).fill(null)};
      eq(P.tierBonus(observations,tier,excluded),count>=5?150:count>=3?100:count>=1?50:0);
      bonusCases++;
    }
    eq(bonusCases,484);
    const makeStorage=()=>{let raw=null,denyRead=false,denyWrite=false;return {getItem(){if(denyRead)throw Error('read denied');return raw;},setItem(k,v){eq(k,P.KEY);if(denyWrite)throw Error('write denied');raw=v;},denyRead(v){denyRead=v;},denyWrite(v){denyWrite=v;}};};
    const storage=makeStorage(),db=P.store(storage,index),expect=[];
    for(let char=0;char<2;char++){
      db.create('Synthetic '+char);const id=db.active().id,stats={},relic={};
      for(const [i,job] of jobs.entries()){
        const n=char*20+i;
        const st=P.craftJobs.includes(job)?{level:100,craftsmanship:5000+n,control:4800+n,cp:600+n,manipulation:true,heartAndSoul:!!char,quickInnovation:false,cosmicTool:false}:{level:100,gathering:5000+n,perception:4800+n,gp:900+n};
        const obs={stage:(n+char)%20,data:[n,null,0,n+1,null,n+2,0]};
        db.saveStats(job,st);db.saveRelic(job,obs);stats[job]=st;relic[job]=obs;
      }
      db.record(496,char?'silver':'gold');expect.push({id,stats,relic});
    }
    const backup=db.export(),other=makeStorage(),restored=P.store(other,index);restored.import(backup);
    for(const x of expect){restored.switch(x.id);eq(restored.active().stats,x.stats);eq(restored.active().relic,x.relic);}
    eq(db.active().id,expect[1].id);eq(restored.active().missions['496'].medal,'silver');
    const stale=P.store(storage,index);db.rename('Current');
    for(const fn of [()=>stale.export(),()=>stale.rename('Stale'),()=>stale.import(backup),()=>stale.saveRelic('FSH',{stage:19,data:Array(7).fill(0)})])rejects(fn);
    eq(db.active().name,'Current');
    const before=db.export();
    storage.denyWrite(true);rejects(()=>db.rename('Denied'));eq(db.read().characters[1].name,'Current');
    storage.denyWrite(false);eq(db.export(),before);
    storage.denyRead(true);rejects(()=>db.export());rejects(()=>db.import(backup));const unreadable=P.store(storage,index);eq(unreadable.blocked(),true);rejects(()=>unreadable.import(backup));
    storage.denyRead(false);eq(db.export(),before);
    for(const invalid of ['{',JSON.stringify({...P.empty(),version:6}),JSON.stringify({...P.empty(),app:'eveniunt-completionist-tracker'})]){rejects(()=>db.import(invalid));eq(db.export(),before);}
    const legacy=JSON.parse(backup);legacy.version=1;delete legacy.archived;for(const ch of legacy.characters){ch.relic={};delete ch.availability;delete ch.contexts;delete ch.lodestone;}
    const migrated=P.store(makeStorage(),index);migrated.import(JSON.stringify(legacy));eq(migrated.read().version,5);
    for(const x of expect){migrated.switch(x.id);eq(migrated.active().stats,x.stats);eq(migrated.active().relic,{});}
  });
  check('Fusingway disputed-pool count-only guidance',()=>{
    const G={exports:{}};new Function('module',gatherCode)(G);const a=G.exports,d=JSON.parse(gatherSource),f=JSON.parse(fisherSource),m=d.missions.find(x=>x.id===1003);
    eq(a.fusingwayModel(m,f),{quantity:21,time:360,predecessor:1002,bait:'Fused Larva',baitItem:47699,reportedDeadline:{silverRemaining:45,goldRemaining:90,revision:1053848}});
    eq(a.fishSequenceModel(m,f),null);
    for(const [n,seconds,gap] of [[0,360,21],[20,1,1],[21,0,0],[22,2,0],[20,90,1],[21,90,0],[21,89,0],[21,45,0],[21,44,0]])eq(a.fusingwayProgress(m,f,n,seconds),{gap,seconds,goldMargin:seconds-90,silverMargin:seconds-45});
    for(const [n,seconds] of [['',10],[1,''],[-1,10],[1,361],[1,1.5]])rejects(()=>a.fusingwayProgress(m,f,n,seconds));
    for(const bad of [{...m,id:1002},{...m,previousMission:0},{...m,timeLimitSec:361},{...m,raw:{...m.raw,WKSMissionSupplyItem:'0'}},{...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,RequiredFishQuantity:20}}]}])eq(a.fusingwayModel(bad,f),null);
    eq(a.fusingwayModel(m,{...f,source:{...f.source,commit:'wrong'}}),null);
  });
  check('limited-bait targeting and collectability decisions distinguish lure eligibility from catch certainty',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),M={exports:{}};new Function('module',gatherCode)(M);
    const d=id=>M.exports.fishMissionDecision(gd.missions.find(x=>x.id===id),fd);
    for(const [id,terms] of [[473,['Lunar Academician','Skipping Star','460 GP','550 GP','760 GP']],[991,['Cobalt Horn','260 GP gross','not that it will bite']],[1339,['Elongated Cameroceras','230/260 GP','two Angler']],[1342,['Marine Magnet','Stellar Hookset','accumulated collectability score']]])for(const term of terms)eq(d(id).steps.join(' ').includes(term),true);
    eq(d(1342).multihookUses,0);eq(d(473).goldScore,3500);eq(d(991).goldScore,14060);eq(d(1339).goldScore,14790);
  });
  check('I52 bounded score and bite observations, distinct mooch stages, conflicting source withheld',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),d=id=>M.exports.fishMissionDecision(gd.missions.find(x=>x.id===id),fd),has=(id,s)=>eq(d(id).steps.join(' ').includes(s),true);
    for(const id of [966,981,990,1329,1331,1334,1337,1659,1661,1664,1667,1668]){has(id,'Chum status are not established');eq(d(id).sources[1].includes('docs.google.com/spreadsheets/d/'),true);}
    has(966,'1000 GP gross');has(981,'11200–11720');has(990,'2500–3000');has(1329,'12 bait');has(1331,'2300–2500');has(1334,'On the mooch');has(1337,'3000–3600');has(1659,'2400 GP gross');has(1661,'only 800');has(1664,'overlaps');has(1667,'three can fall short');has(1668,'11230–11540');eq(d(993),null);
  });
  check('Sinus spreadsheet strategies and one-catch scenario distinguish best from accumulated score',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m])),M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports;
    for(const id of [454,456,457,459,461,462,465,471,478,479]){const m=by.get(id),v=A.fishMissionDecision(m,fd);eq(v.scoreMode,id===457?'best':'sum');eq(v.sources[1].includes('18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU'),true);eq(v.steps[2].includes('Chum status are not established'),true);const o=m.objectives[0];eq(A.fishMissionDecision({...m,objectives:[{...o,raw:{...o.raw,TemporaryActionCount:o.raw.TemporaryActionCount+1}}]},fd),null);}
    const m=by.get(457),n=by.get(479),p=(x,s,b,c)=>A.fishObservedCatchPlan(x,fd,s,b,c);
    eq(p(m,3000,4,1000),{mode:'best',remainingBait:4,currentGap:690,projected:3000,projectedGap:690});
    eq(p(m,3000,4,4000).projectedGap,0);eq(p(n,1200,3,1500).projected,2700);eq(p(n,1200,0,1500).projected,null);
    eq(p(n,1200,0,1500).projectedGap,null);rejects(()=>p(m,0,6,1));rejects(()=>p(m,'',1,1));rejects(()=>p(m,0,-1,1));rejects(()=>p(n,Number.MAX_SAFE_INTEGER,1,1));rejects(()=>p(by.get(966),0,1,1));
    eq(A.fishMissionDecision(by.get(462),fd).steps[1].includes('20 or 200'),false);eq(A.fishMissionDecision(by.get(462),fd).steps[1].includes('30 or 300'),false);
  });

  check('I54 remaining Oizys and Auxesia and Sinus variety decisions',()=>{
    const gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m])),M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports;
    for(const id of [460,1341,1656,1671,1674]){const m=by.get(id),v=A.fishMissionDecision(m,fd);eq(v.sources[1].includes('docs.google.com'),true);eq(A.fishMissionDecision({...m,gold:m.gold+1},fd),null);const o=m.objectives[0];eq(A.fishMissionDecision({...m,objectives:[{...o,raw:{...o.raw,TemporaryActionCount:o.raw.TemporaryActionCount+1}}]},fd),null);}
    for(const id of [455,466,469,1323,1653]){const m=by.get(id),v=A.fishSequenceModel(m,fd);eq(v.sources[1].includes('docs.google.com'),true);eq(A.fishSequenceModel({...m,gold:m.gold+1},fd),null);}
    eq(A.fishSequenceModel(by.get(455),fd).deadline.goldElapsed,120);
    eq(A.fishSequenceModel(by.get(469),fd).deadline.goldElapsed,190);
    eq(A.fishSequenceModel(by.get(466),fd).baits.map(b=>b.count),[6,6]);
    eq(A.fishSequenceModel(by.get(1323),fd).minimumVariety,2);
    eq(A.fishSequenceProgress(by.get(455),fd,[45705],1679).goldTimeRemaining,-1);
    const multi=A.fishSequenceProgress(by.get(466),fd,{caught:[45749,45752],bait:[3,5],score:2000},1500);
    eq([multi.gap,multi.goldGap,multi.bait,multi.missing.length],[1,3000,[3,5],3]);
    rejects(()=>A.fishSequenceProgress(by.get(466),fd,{caught:[45749],bait:[7,5],score:1000},1500));
    rejects(()=>A.fishSequenceProgress(by.get(466),fd,{caught:[45749,45749],bait:[3,5],score:1000},1500));
    eq(A.fishMissionDecision(by.get(1341),fd).multihookUses,1);
    eq(A.fishObservedCatchPlan(by.get(1341),fd,0,1,15000).projectedGap,0);
    eq(A.fishObservedCatchPlan(by.get(1671),fd,0,1,61170).projectedGap,0);
    eq(A.fishObservedCatchPlan(by.get(1674),fd,10000,0,12000).projected,null);
    const v=A.fishLimitedVarietyPlan(by.get(460),fd,[45723],19,1000);
    eq([v.minimumGap,v.goldGap,v.missing.length],[1,3000,3]);
    rejects(()=>A.fishLimitedVarietyPlan(by.get(460),fd,[45723,45723],18,1000));
    rejects(()=>A.fishLimitedVarietyPlan(by.get(460),fd,[45723],21,1000));
    eq(A.fishMissionDecision(by.get(464),fd),null);eq(A.fishMissionDecision(by.get(993),fd),null);
  });
  check('I55 Phaenna observed score and timed species routes',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=new Map(gd.missions.map(m=>[m.id,m]));
    for(const id of [970,975,979,985,992]){const m=by.get(id),v=A.fishMissionDecision(m,fd);eq(v.scoreMode,'sum');eq(v.steps.at(-1).includes('Chum status are not established'),true);eq(A.fishObservedCatchPlan(m,fd,100,1,200).projected,300);eq(A.fishObservedCatchPlan(m,fd,100,0,200).projected,null);const o=m.objectives[0];eq(A.fishMissionDecision({...m,objectives:[{...o,raw:{...o.raw,TemporaryActionCount:1}}]},fd),null);}
    for(const [id,spot,elapsed,baits] of [[977,10120,340,[47684,47685]],[978,10121,240,[47686]],[983,10126,400,[47686,47689]]]){const m=by.get(id),v=A.fishSequenceModel(m,fd);eq([v.spot,v.deadline.goldElapsed,v.baits.map(b=>b.item)],[spot,elapsed,baits]);eq(A.fishSequenceModel({...m,gold:m.gold+1},fd),null);eq(A.fishSequenceModel(m,{...fd,spots:fd.spots.map(s=>s.id===spot?{...s,fish:s.fish.slice(1)}:s)}),null);}
    eq(A.fishSequenceProgress(by.get(977),fd,[47464,47465],1459).goldTimeRemaining,-1);
    eq(A.fishSequenceProgress(by.get(978),fd,2,1560),{gap:1,goldTimeRemaining:0});
    rejects(()=>A.fishSequenceProgress(by.get(983),fd,[47505,47505],1400));
    rejects(()=>A.fishSequenceProgress(by.get(983),fd,[999],1400));
    eq(A.fishSequenceProgress(by.get(983),fd,[47505,47506,47507,47508],1400).gap,0);
    eq(A.fishMissionDecision(by.get(985),fd).steps.join(' ').includes('5600?'),false);
    eq(A.fishMissionDecision(by.get(993),fd),null);eq(A.fishSequenceModel(by.get(1003),fd),null);
  });
  check('I55 exact dual Fisher crafting recipe handoff',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),db=JSON.parse(missionSource);
    for(const [id,recipe,fish,amount,job] of [[508,36672,45917,7,'BSM'],[511,36684,45934,1,'CUL']]){
      const m=gd.missions.find(x=>x.id===id),v=A.fishMissionDecision(m,fd);
      eq([v.craft.recipe,v.craft.job,v.craft.ingredients],[recipe,job,[{item:fish,amount},{item:48233,amount:1}]]);
      eq(v.craft.ingredients,db.recipes[recipe].ingredients);eq(db.missions.find(x=>x.id===id).recipes,[recipe]);
      eq(v.scoreMode,undefined);eq(A.fishMissionDecision({...m,craftJob:'ARM'},fd),null);
      eq(A.fishMissionDecision({...m,raw:{...m.raw,WKSMissionRecipe:'0'}},fd),null);
      rejects(()=>A.fishObservedCatchPlan(m,fd,0,1,900));
      const copy=A.fishMissionDecision(m,fd);copy.craft.ingredients[0].amount=99;eq(A.fishMissionDecision(m,fd).craft.ingredients[0].amount,amount);
    }
  });
  check('I56 basic land score target, isolation and conditional arithmetic',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource);
    for(const [id,item,name,kind,rev,b,s,gold] of [[370,48644,"Lunar Cobalt Ore","chains",1056257,650,850,1050],[371,48644,"Lunar Cobalt Ore","boons",1056258,1800,2000,2600],[377,48654,"Lunar Yellow Copper Ore","chains",1056264,650,850,1050],[378,48654,"Lunar Yellow Copper Ore","boons",1056265,1800,2000,2600],[386,48649,"Lunar Earth Fragment","boons",1007033,2800,4000,5200],[415,48681,"Coraleaf","chains",1056278,650,850,1050],[416,48681,"Coraleaf","boons",1056279,1800,2000,2600],[422,48693,"Blue Mycophlox Log","chains",1056285,650,850,1050],[423,48705,"Moonglory Log","boons",1056286,1800,2000,2600],[430,48680,"Red Spider Fungus","chains",1007050,1750,2350,2950],[431,48689,"Red Mycophlox Log","boons",1007049,2800,4000,5200]]){
      const m=gd.missions.find(x=>x.id===id),o=m.objectives[0],v=A.observedScoreModel(m);
      eq([v.target,v.wikiRevision,v.bronze,v.silver,v.gold,v.predecessor],[{item,name},rev,b,s,gold,null]);
      eq(gd.enrichment.items[item],name);
      eq(A.observedScorePlan(m,gold-401,kind==='chains'?4:undefined),{gap:401,boonsOnly:kind==='boons'?3:null,chainPoints:kind==='chains'?300:null,gapAfterChain:kind==='chains'?101:null});
      for(const bad of [{...m,placeNameId:0},{...m,previousMission:1},{...m,timeLimitSec:599},{...m,objectives:[{...o,raw:{...o.raw,TemporaryAction:1}}]}]){eq(A.observedScoreModel(bad),null);rejects(()=>A.observedScorePlan(bad,0,0));}
      v.target.name='changed';eq(A.observedScoreModel(m).target.name,name);
      rejects(()=>A.observedScorePlan(m,0,kind==='chains'?9:0));
    }
    eq(A.observedScoreModel(gd.missions.find(x=>x.id===385)),null);
  });
  check('I57 Phaenna basic land score target, isolation and conditional arithmetic',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource);
    for(const [id,item,name,kind,rev,b,s,gold] of [[892,47358,"Phainosilicate","chains",1056522,650,750,850],[893,47358,"Phainosilicate","boons",1056523,1400,1600,2000],[900,47359,"Silver Vitrilith","boons",1025127,2800,3400,4000],[904,47362,"Pegmatite","chains",1056528,650,750,850],[934,47389,"Myrrhine","chains",1056543,650,750,850],[935,47389,"Myrrhine","boons",1056544,1400,1600,2000],[942,47390,"Distempered Grass","boons",1025171,2800,3400,4000],[946,47393,"Faceted Bluegrass","chains",1025156,650,750,850]]){
      const m=gd.missions.find(x=>x.id===id),o=m.objectives[0],v=A.observedScoreModel(m);
      eq([v.target,v.wikiRevision,v.bronze,v.silver,v.gold,v.predecessor],[{item,name},rev,b,s,gold,null]);
      eq(gd.enrichment.items[item],name);
      eq(A.observedScorePlan(m,gold-401,kind==='chains'?4:undefined),{gap:401,boonsOnly:kind==='boons'?3:null,chainPoints:kind==='chains'?300:null,gapAfterChain:kind==='chains'?101:null});
      for(const bad of [{...m,placeNameId:0},{...m,previousMission:1},{...m,timeLimitSec:599},{...m,objectives:[{...o,raw:{...o.raw,TemporaryAction:1}}]}]){eq(A.observedScoreModel(bad),null);rejects(()=>A.observedScorePlan(bad,0,0));}
      v.target.name='changed';eq(A.observedScoreModel(m).target.name,name);
      rejects(()=>A.observedScorePlan(m,0,kind==='chains'?9:0));
    }
    eq(A.observedScoreModel(gd.missions.find(x=>x.id===385)),null);
  });
  check('I58 active-chain marginal arithmetic and independent live actions',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource);
    const by=id=>gd.missions.find(m=>m.id===id),m=by(892),b=by(893);
    eq(A.marginalChainPlan(m,300,4,2),{gap:550,active:4,additional:2,points:400,remaining:150});
    eq(A.marginalChainPlan(m,300,0,2).points,100);
    eq(A.marginalChainPlan(m,1100,8,0).points,0);
    for(const args of [[299,4,1],[300,4,5],[0,9,0],[0,0,-1],['',0,0],[0,0,1.5]])rejects(()=>A.marginalChainPlan(m,...args));
    rejects(()=>A.marginalChainPlan(b,0,0,1));rejects(()=>A.marginalChainPlan(by(385),0,0,1));
    const live={score:100,seconds:60,gp:400,reserve:100,integrity:3,maximum:4,chance:80,boon:60,vision:true,gift1:true,gift2:true,restore:true,wise:true};
    const v=A.chainBoonDecision(b,live);
    eq(v.options.map(a=>[a.cost,a.attempts,a.chance,a.boon]),[[0,3,80,60],[100,3,95,60],[50,3,80,70],[100,3,80,90],[150,3,80,100],[300,4,80,60],[0,4,80,60]]);
    eq(v.options[0].expectedBoons,1.44);eq(v.options[0].uninterrupted,null);
    eq(A.chainBoonDecision(m,live).options.map(a=>a.cost),[0,100,300,0]);
    eq(A.chainBoonDecision(by(385),live).gap,2850);
    eq(A.chainBoonDecision(b,{...live,gp:0,wise:false}).options.length,1);
    eq(A.chainBoonDecision(b,{...live,integrity:4}).options.some(a=>a.attempts>4),false);
    eq(A.chainBoonDecision(b,{...live,boon:0}).options.some(a=>a.name.includes('Gift')),false);
    eq(A.chainBoonDecision(b,{...live,chance:0}).options.length,1);
    eq(A.chainBoonDecision(b,{...live,seconds:0}).options,[]);
    eq(A.chainBoonDecision(b,{...live,score:2000}).options,[]);
    eq(A.chainBoonDecision(b,{...live,integrity:0}).options,[]);
    for(const bad of [{...live,wise:'true'},{...live,maximum:2},{...live,chance:101},{...live,extra:1},{...live,score:''}])rejects(()=>A.chainBoonDecision(b,bad));
    rejects(()=>A.chainBoonDecision(by(1620),live));
  });
  check('I59 exact collectability tables and bounded node comparisons',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),by=id=>gd.missions.find(m=>m.id===id);
    for(const [id,item,rev] of [[894,'Soda Vitrilith',1056524],[899,'Copper Vitrilith',1025126],[936,'Myrrhine Leaf',1056545],[941,'Display Acanecia',1025170]]){
      const m=by(id),v=A.observedCollectModel(m);
      eq([v.item,v.wikiRevision],[item,rev]);eq(A.observedCollectModel({...m,placeNameId:0}),null);
      v.tiers[0][2]=999;eq(A.observedCollectModel(m).tiers[0][2],id===894||id===936?1:10);
    }
    const live={score:100,seconds:60,gp:400,reserve:100,integrity:3,maximum:4,rating:700,collect:true,restore:true,wise:true,scour:900,brazenLow:800,brazenHigh:1000,meticulous:850,scrutinyScour:1000,priming:false,duty:false};
    const v=A.collectAppraisalDecision(by(899),live);
    eq(v.options.map(x=>[x.count,x.cost,x.points]),[[3,0,[90,90]],[4,300,[120,120]],[4,0,[120,120]],[2,0,[140,200]],[2,0,[60,200]],[2,0,[60,60]],[3,0,[90,90]],[2,200,[140,200]],[3,300,[210,300]],[3,0,[210,300]]]);
    eq(A.collectAppraisalDecision(by(373),live).options.every(x=>x.points===null),true);
    eq(A.collectAppraisalDecision(by(899),{...live,rating:349,scour:'',brazenLow:'',brazenHigh:'',meticulous:'',scrutinyScour:''}).options[0].points,null);
    eq(A.collectAppraisalDecision(by(899),{...live,integrity:1}).options.map(x=>x.count),[1,2,2,1,1]);
    eq(A.collectAppraisalDecision(by(899),{...live,integrity:4}).options.some(x=>x.count>4),false);
    eq(A.collectAppraisalDecision(by(899),{...live,gp:0}).options.every(x=>x.cost===0),true);
    eq(A.collectAppraisalDecision(by(899),{...live,score:700}).options,[]);
    eq(A.collectAppraisalDecision(by(899),{...live,seconds:0}).options,[]);
    for(const bad of [{...live,brazenLow:1000,brazenHigh:800},{...live,scour:699},{...live,maximum:2},{...live,collect:'true'},{...live,score:''}])rejects(()=>A.collectAppraisalDecision(by(899),bad));
    const buffed=A.collectAppraisalDecision(by(899),{...live,focusScour:1000,priming:true,duty:true,dutyBrazen:1000});
    eq(buffed.options.filter(x=>x.name.includes('Priming')).map(x=>[x.cost,x.count]),[[100,2],[100,3]]);
    eq(buffed.options.find(x=>x.name.startsWith('Collector')).points,[140,200]);
    eq(buffed.options.find(x=>x.name.startsWith('Stellar Standard + Brazen')).points,[140,200]);
    rejects(()=>A.collectAppraisalDecision(by(894),{...live,duty:true}));
    const lower=A.collectAppraisalDecision(by(899),{...live,rating:900,scour:1000,brazenLow:900,brazenHigh:1000,meticulous:1000,scrutinyScour:1000});
    eq(lower.options[0].points,[210,300]);
    eq(lower.options.find(x=>x.name==='Scour then Collect').points,[140,200]);
    rejects(()=>A.collectAppraisalDecision(by(892),live));
  });

  check('I60 mixed ordinary and collectable comparisons remain conditional',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),by=id=>gd.missions.find(m=>m.id===id);
    const ids=gd.missions.filter(m=>A.mixedLandModel(m)).map(m=>m.id);
    eq(ids,[389,392,404,434,437,449,917,922,959,964,1280,1291,1308,1319,1610,1638]);
    for(const id of [1621,1649,899,892])eq(A.mixedLandModel(by(id)),null);
    const m=by(389);
    eq(A.mixedLandModel(m).ordinaryPoints,10);
    eq(A.mixedLandModel({...m,objectives:[{...m.objectives[0],items:[{quantity:25}]}]}),null);
    const l={score:100,seconds:60,gp:600,reserve:100,ordinary:true,ordinaryItem:'Lunar Durium Ore',ordinaryIntegrity:3,ordinaryMaximum:4,baseYield:2,chance:80,ordinaryPoints:'',bountiful:true,bonus:3,nodeYield:true,vision:true,ordinaryRestore:true,ordinaryWise:true,collect:true,collectItem:'Lunar Durium Sand',collectIntegrity:3,collectMaximum:4,rating:700,currentPoints:40,scour:900,scourPoints:50,scrutiny:1000,scrutinyPoints:100,meticulous:850,meticulousPoints:45,collectRestore:true,collectWise:true,duty:true,dutyBrazen:1000,dutyPoints:100};
    const v=A.mixedLandDecision(m,l),find=name=>v.options.find(o=>o.name===name);
    eq([find('Ordinary gathering').conditionalPoints,find('Ordinary gathering').expectedPoints],[60,48]);
    eq(find('Bountiful Yield II').conditionalPoints,150);
    eq(find('King’s Yield II').conditionalPoints,120);
    eq(find('Collect now').conditionalPoints,120);
    eq(find('Scour then Collect').conditionalPoints,100);
    eq(find('Scrutiny + Scour then Collect').conditionalPoints,200);
    eq(find('Meticulous then Collect: integrity preserved').count,3);
    eq(v.mandatoryQuantity,null);
    eq(A.mixedLandDecision(m,{...l,gp:0}).options.every(o=>o.cost===0),true);
    eq(A.mixedLandDecision(m,{...l,ordinaryIntegrity:4,collectIntegrity:4}).options.some(o=>o.name.includes('Wise')||o.name.includes('Solid Reason')),false);
    eq(A.mixedLandDecision(m,{...l,collectIntegrity:1}).options.some(o=>o.name.includes('Scour')),false);
    eq(A.mixedLandDecision(m,{...l,ordinaryPoints:11}).conflict,true);
    eq(A.mixedLandDecision(m,{...l,ordinaryPoints:11}).options.filter(o=>o.kind==='ordinary').every(o=>o.conditionalPoints===null),true);
    eq(A.mixedLandDecision(by(392),{...l,currentPoints:'',scourPoints:'',scrutinyPoints:'',meticulousPoints:'',dutyPoints:''}).options.every(o=>o.conditionalPoints===null),true);
    eq(A.mixedLandDecision(m,{...l,ordinary:false,collect:false}).options,[]);
    eq(A.mixedLandDecision(m,{...l,seconds:0}).options,[]);
    eq(A.mixedLandDecision(m,{...l,score:1680}).options,[]);
    rejects(()=>A.mixedLandDecision(m,{...l,duty:false}));
    rejects(()=>A.mixedLandDecision(m,{...l,collectMaximum:2}));
    rejects(()=>A.mixedLandDecision(m,{...l,scour:699}));
    rejects(()=>A.mixedLandDecision(by(1621),l));
    const b={before:100,after:160,ordinary:6,collectables:0,rating:'',integrity:3,gp:0,isolated:true,item:'Lunar Durium Ore'};
    eq(A.mixedObservedBatch(m,b).rate,10);
    eq(A.mixedObservedBatch(m,{...b,collectables:1,rating:900}).rate,null);
    eq(A.mixedObservedBatch(m,{...b,ordinary:0,collectables:2,rating:900,item:'Lunar Durium Sand'}).rate,30);
    eq(A.mixedObservedBatch(m,{...b,ordinary:0,collectables:2}).rate,null);
    eq(A.mixedObservedBatch(m,{...b,isolated:false}).rate,null);
    rejects(()=>A.mixedObservedBatch(m,{...b,after:99}));
    eq(A.mixedLandDecision(m,{...l,ordinaryItem:'Lunar Durium Sand',ordinaryPoints:100,collectItem:'Lunar Durium Ore'}).options.every(o=>o.conditionalPoints===null),true);
    eq(A.mixedObservedBatch(m,{...b,item:'Lunar Durium Sand'}).rate,null);
    eq(A.mixedObservedBatch(m,{...b,item:''}).rate,null);
  });

  check('I61 reduction deadlines, quantity, hypothetical and observed economics',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),by=id=>gd.missions.find(m=>m.id===id);
    const ids=gd.missions.filter(m=>A.reductionDecisionModel(m)).map(m=>m.id);eq(ids.length,34);
    eq(ids.filter(id=>A.reductionDecisionModel(by(id)).revision!==null).length,22);
    const m=by(381),v=A.reductionDecisionModel(m);eq([v.required,v.silverSeconds,v.goldSeconds,v.points],[10,440,460,null]);
    eq(A.reductionDecisionModel(by(436)).goldSeconds,130);
    eq(A.reductionDecisionModel(by(405)).points,null);eq(A.reductionDecisionModel(by(433)).points,50);
    eq(A.reductionDecisionModel({...m,timeLimitSec:599}),null);eq(A.reductionDecisionModel(by(1621)),null);
    const l={seconds:500,reserveTime:5,score:0,produced:2,gp:400,reserve:100,inputs:3,rating:900,outputs:8,cost:300,integrity:3,remaining:4,gather:10,reduce:10,travel:5,available:true};
    const x=A.reductionScenario(m,l);eq([x.feasible,x.remainingQuantity,x.secondsAfter,x.goldTime,x.scoreGap],[true,0,470,true,null]);
    eq(A.reductionScenario(m,{...l,gather:30}).goldTime,false);
    eq(A.reductionScenario(m,{...l,cost:301}).feasible,false);eq(A.reductionScenario(m,{...l,available:false}).feasible,false);eq(A.reductionScenario(m,{...l,integrity:5}).feasible,false);
    eq(A.reductionScenario(by(433),{...l,seconds:100,score:1500}).remainingScore,50);
    eq(A.reductionScenario(by(388),{...l,seconds:100}).remainingScore,null);
    rejects(()=>A.reductionScenario(m,{...l,inputs:0}));rejects(()=>A.reductionScenario(m,{...l,rating:1001}));
    const b={inputs:4,rating:900,outputs:12,before:100,after:700,gather:12,reduce:12,travel:6,gp:200,integrity:4,isolated:true};
    const y=A.reductionObservation(by(433),b);eq([y.outputsPerInput,y.outputsPerMinute,y.scorePerOutput,y.scoreConflict],[3,24,50,false]);
    eq(A.reductionObservation(by(433),{...b,after:699}).scoreConflict,true);
    eq(A.reductionObservation(m,b).scorePerOutput,null);
    eq(A.reductionObservation(m,{...b,isolated:false}).outputsPerInput,null);
    eq(A.reductionObservation(m,{...b,outputs:0}).outputsPerInput,0);
    rejects(()=>A.reductionObservation(m,{...b,after:99}));rejects(()=>A.reductionObservation(m,{...b,inputs:0}));
  });

  check('I62 exact supply resolution and dual recipe resources',()=>{
    const gm=JSON.parse(gatherSource).missions,fd=JSON.parse(fisherSource),by=id=>gm.find(m=>m.id===id);
    const dual=gm.filter(m=>m.craftJob).map(m=>C.dualModel(m,catalog.byId.get(m.id)));
    eq(dual.map(m=>m.id),Array.from({length:16},(_,i)=>496+i));
    eq(dual.map(m=>m.recipe),[36669,36673,36675,36671,36677,36679,36678,36680,36683,36670,36674,36681,36672,36682,36676,36684]);
    eq(dual.map(m=>m.ingredients[0].count),[9,9,9,9,9,9,9,9,9,9,9,9,7,1,7,1]);
    eq(dual.filter(m=>m.points).map(m=>m.id),[496,505,508,509]);
    eq(data.missions.reduce((sum,m)=>sum+C.normalizedSupply(m).length,0),1244);
    eq(C.normalizedSupply(catalog.byId.get(508)),[
      {info:313,item:45961,name:'Freshwater Arthrolure',count:999},
      {info:455,item:48233,name:'Cosmic Container',count:20}]);
    eq(dual.every(m=>m.ingredients[1].item===48233&&m.ingredients[1].count===1&&m.outputQuantity===1),true);
    for(const m of dual.filter(m=>m.gatherJob==='FSH'))eq(fd.spots.some(s=>s.placeNameId===by(m.id).placeNameId&&s.fish.includes(m.ingredients[0].item)),true);
    const c=catalog.byId.get(496),m=by(496),model=dual[0];
    for(const supply of [[],[{item:48233,count:20}],[{item:455,count:0}],[{item:455,count:21}],[{item:455,count:20},{item:455,count:20}]])rejects(()=>C.normalizedSupply({...c,supply}));
    eq(C.dualModel({...m,raw:{...m.raw,WKSMissionRecipe:'363'}},c),null);
    eq(C.dualModel({...m,objectives:undefined},c),null);
    eq(C.dualModel(m,{...c,recipes:[36669,36670]}),null);
    eq(C.dualModel(m,{...c,supply:[{item:455,count:15}]}),null);
    const input={stock:{48648:27,48233:3},desired:3,score:0,seconds:1200,medal:'gold'};
    const plan=C.dualPlan(model,input);
    eq([plan.maxCrafts,plan.outputItems,plan.withinStock,plan.gap,plan.scoreForQuality.nq.crafts,plan.scoreForQuality.hq.crafts,plan.scoreForQuality.hq.withinStock],[3,3,true,2700,9,3,true]);
    eq(C.dualPlan(model,{...input,stock:{48648:26,48233:20}}).ingredients[0].additional,1);
    eq(C.dualPlan(model,{...input,stock:{48648:27,48233:0}}).limiting,[48233]);
    eq(C.dualPlan(model,{...input,stock:{48648:0,48233:0}}).maxCrafts,0);
    eq(C.dualPlan(model,{...input,score:1800}).scoreForQuality.hq.crafts,1);
    eq(C.dualPlan(model,{...input,score:2701}).scoreForQuality.hq.crafts,0);
    eq(C.dualPlan(model,{...input,seconds:0}).expired,true);
    eq(C.dualPlan({...model,outputQuantity:2},input).outputItems,6);
    eq(C.dualPlan(dual[1],{...input,stock:{48641:27,48233:3}}).scoreForQuality,null);
    for(const bad of [{stock:{48648:27}},{stock:{48648:27,48233:3,1:1}},{stock:{48648:-1,48233:3}},{stock:{48648:27,48233:''}},{score:1.5},{desired:0},{seconds:1201},{medal:'unknown'}])rejects(()=>C.dualPlan(model,{...input,...bad}));
  });

  check('I63 exact and conditional chain / boon observation',()=>{
    const G={exports:{}};new Function('module',gatherCode)(G);const A=G.exports;
    const gm=JSON.parse(gatherSource).missions,by=id=>gm.find(m=>m.id===id);
    const ids=[385,401,446,915,957,1267,1271,1275,1276,1295,1299,1303,1304,1597,1601,1605,1606,1615,1625,1629,1633,1634,1643];
    eq(gm.filter(m=>A.chainI63Model(m)).map(m=>m.id).sort((a,b)=>a-b),ids);
    eq(ids.filter(id=>A.observedScoreModel(by(id))),[401,446,915,957]);
    eq(A.chainI63Model({...by(915),timeLimitSec:599}),null);
    eq(A.chainI63Model(by(401)).conflict,true);eq(A.chainI63Model(by(1615)).duty,42060);
    eq(A.observedScorePlan(by(915),4200).boonsOnly,2);
    for(const [id,rev,name,prev] of [[401,1007061,'Lunar Purpurite',402],[446,1007055,'Mycophos Sclerotium',447]]){
      const x=by(id),model=A.observedScoreModel(x);
      eq(model,{bronze:5800,silver:7000,gold:7950,boon:200,chain:[0,50,100,150,300,500,700,900,1100],wikiRevision:rev,targetName:name,predecessor:prev,timerConflict:true});
      eq(A.observedScorePlan(x,7650,4),{gap:300,boonsOnly:2,chainPoints:300,gapAfterChain:0});
      eq(A.marginalChainPlan(x,7650,3,1),{gap:300,active:3,additional:1,points:150,remaining:150});
      eq(A.observedScoreModel({...x,timeLimitSec:600}),null);
      eq(A.observedScoreModel({...x,previousMission:0}),null);
      eq(A.observedScoreModel({...x,gold:7949}),null);
      eq(A.chainEventObservation(x,{before:7650,after:7800,active:3,next:4,success:true,boon:false,isolated:true,modified:false}).conflict,false);
      eq(A.chainEventObservation(x,{before:7650,after:7801,active:3,next:4,success:true,boon:false,isolated:true,modified:false}).conflict,true);
    }
    const m=by(1276),v={before:100,after:350,active:3,next:4,success:true,boon:true,isolated:true,modified:false},live={score:2500,seconds:30,active:3,medal:'gold'};
    let x=A.chainObservationComparison(m,[v],live);eq([x.gap,x.events[0].event,x.events[0].delta,x.next[0].remaining],[350,'combined',250,100]);
    eq(A.chainObservationComparison(m,[v],{...live,active:4}).next,[null]);
    eq(A.chainObservationComparison(m,[v],{...live,seconds:0}).next,[null]);
    eq(A.chainObservationComparison(m,[v],{...live,medal:'silver'}).gap,0);
    eq(A.chainObservationComparison(m,[v,{...v,after:351}],live).conflict,true);
    eq(A.chainObservationComparison(m,[v,{...v,before:'100'}],live).duplicate,true);
    eq(A.chainObservationComparison(m,[v,{...v,after:351}],live).next,[null,null]);
    eq(A.chainEventObservation(m,{...v,modified:true}).key,null);
    eq(A.chainEventObservation(m,{...v,isolated:false}).key,null);
    eq(A.chainEventObservation(m,{...v,after:100,success:false,boon:false,next:0}).delta,0);
    rejects(()=>A.chainEventObservation(m,{...v,after:99}));rejects(()=>A.chainEventObservation(m,{...v,next:5}));rejects(()=>A.chainEventObservation(m,{...v,success:false}));rejects(()=>A.chainEventObservation(m,{...v,before:''}));
    eq(A.chainEventObservation(by(915),{...v,active:0,next:0,after:300}).conflict,false);
    eq(A.chainEventObservation(by(915),{...v,active:0,next:0}).conflict,true);
    rejects(()=>A.chainEventObservation(by(1620),v));rejects(()=>A.chainObservationComparison(m,[v],{...live,medal:'invalid'}));
  });

  check('I72 exact mission bounded observed sequence',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gm=JSON.parse(gatherSource).missions,by=id=>gm.find(m=>m.id===id);
    eq(gm.filter(A.chainSequenceSupported).map(m=>m.id).sort((a,b)=>a-b),[385,1267,1271,1275,1276,1295,1299,1303,1304,1597,1601,1605,1606,1615,1625,1629,1633,1634,1643]);
    const v={before:100,after:350,active:3,next:4,success:true,boon:true,isolated:true,modified:false},w={...v,before:350,after:450,active:4,next:5,boon:false},live={score:2500,seconds:30,active:3,medal:'gold'},m=by(1276);
    const plan=(obs,l=live,n=4,c=true)=>A.chainSequencePlan(m,obs,l,n,c);
    eq(plan([v,w]).steps.map(s=>[s.points,s.remaining,s.active]),[[250,100,4],[100,0,5]]);
    eq(plan([v,w]).stop,'target reached');eq(plan([v],live).stop,'missing transition');
    eq(plan([v,w],live,1).remaining,100);eq(plan([v,w],live,1).stop,'integrity limit');
    eq(plan([v,w],live,0).stop,'no integrity');eq(plan([v,w],live,4,false).steps,[]);
    eq(plan([v,w],{...live,seconds:0}).stop,'expired');
    eq(plan([v,w,{...v,after:351}]).stop,'conflict');eq(plan([v,w,v]).stop,'duplicate');
    eq(plan([{...v,modified:true}]).steps,[]);eq(plan([{...v,isolated:false}]).steps,[]);
    eq(plan([v,w],{...live,active:2}).steps,[]);
    rejects(()=>A.chainSequencePlan({...m,gold:2849},[v],live,4,true));rejects(()=>plan([v],live,-1));rejects(()=>plan([v],live,1.5));
    const boon={...v,active:0,next:0},bl={...live,active:0,score:1000};
    const bp=A.chainSequencePlan(by(1271),[boon],bl,4,true);eq(bp.steps.map(s=>s.remaining),[750,500,250,0]);
    const cap=A.chainSequencePlan(by(1271),[{...boon,after:101}],{...bl,score:0},9,true);eq([cap.steps.length,cap.stop,cap.remaining],[8,'scenario cap',1992]);
    rejects(()=>A.chainSequencePlan(by(1271),[boon],{...bl,active:1},4,true));
    rejects(()=>plan(Array(9).fill(v)));
  });

  check('I64 mission identities and exact batch observation comparisons',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),by=id=>gd.missions.find(m=>m.id===id);
    eq(gd.missions.filter(m=>A.collectI64Model(m)).map(m=>m.id).sort((a,b)=>a-b),[373,380,389,390,392,397,402,404,418,425,434,435,437,447,449,917,922,959,964,1279,1307,1609,1637]);
    eq(A.collectI64Model({...by(373),timeLimitSec:599}),null);
    const v={"kind":"collectable","item":"Lunar Copper Sand","before":10,"after":30,"ordinary":0,"collectables":2,"rating":900,"integrity":3,"gp":200,"isolated":true,"sameRating":true,"modified":false,"repeat":true},live={"medal":"gold","score":100,"seconds":30,"gp":300,"reserve":100};
    const x=A.collectI64Compare(by(373),[v],live);
    eq([x.gap,x.batches[0].average,x.next[0].remaining],[40,10,20]);
    eq(A.collectI64Compare(by(373),[v,{...v,after:31}],live).next,[null,null]);
    eq(A.collectI64Compare(by(373),[v,{...v,after:31}],live).conflict,true);
    eq(A.collectI64Compare(by(373),[v,v],live).duplicate,true);
    for(const l of [{...live,seconds:0},{...live,gp:299},{...live,medal:'bronze'}])eq(A.collectI64Compare(by(373),[v],l).next,[null]);
    for(const q of [{...v,sameRating:false},{...v,modified:true},{...v,item:'wrong'},{...v,repeat:false},{...v,rating:''}])eq(A.collectI64Compare(by(373),[q],live).next,[null]);
    eq(A.collectI64Compare(by(373),[{...v,rating:0}],live).batches[0].rating,0);
    eq(A.collectI64Compare(by(373),[{...v,rating:1000}],live).batches[0].rating,1000);
    eq(A.collectI64Compare(by(373),[v,{...v,rating:1000,after:40}],live).conflict,false);
    eq(A.collectI64Compare(by(389),[{...v,kind:'ordinary',item:'Lunar Durium Ore',ordinary:2,collectables:0,rating:null,after:31}],live).conflict,true);
    eq(A.collectI64Compare(by(389),[{...v,kind:'mixed',ordinary:2}],live).batches[0].average,null);
    eq(A.collectI64Compare(by(373),[v,{...v,collectables:1,after:21}],live).conflict,true);
    eq(A.collectI64Compare(by(373),[v,{...v,collectables:1,after:20}],live).conflict,false);
    eq(A.collectI64Compare(by(389),[{...v,item:'Lunar Durium Ore'}],live).conflict,true);
    const node={score:100,seconds:30,gp:300,reserve:100,integrity:3,maximum:4,rating:700,collect:true,restore:false,wise:false,scour:900,brazenLow:800,brazenHigh:1000,meticulous:900,scrutinyScour:1000,priming:false,duty:false};
    const matches=A.collectI64ActionMatches(by(373),[v],live,node,'48652');
    for(const target of [undefined,'','48657','Lunar Copper Sand',48652])eq(A.collectI64ActionMatches(by(373),[v],live,node,target),[]);
    eq(A.collectI64Model({...by(373),objectives:[{...by(373).objectives[0],raw:{...by(373).objectives[0].raw,Unknown10:373}}]}),null);
    eq(A.collectI64Model(by(380)).items,A.collectI64Model(by(397)).items);
    eq(A.collectI64Model(by(380)).targets.collectable.id,48657);eq(A.collectI64Model(by(397)).targets.collectable.id,48658);
    eq(A.collectI64Model(by(1307)).targets.collectable,{id:50400,name:'Crooked Cedar Vine',collectable:true});
    eq(matches.map(a=>[a.name,a.points,a.remaining]),[['Scour then Collect',20,20],['Meticulous then Collect: integrity spent',20,20]]);
    eq(A.collectI64ActionMatches(by(373),[v],live,{...node,integrity:1},'48652'),[]);
    eq(A.collectI64ActionMatches(by(373),[v,{...v,after:31}],live,node,'48652'),[]);
    const pricey={...node,gp:9999,scour:'',meticulous:'',scrutinyScour:900};
    eq(A.collectI64ActionMatches(by(373),[v],{...live,gp:299},pricey,'48652'),[]);
    const ordinary={...v,kind:'ordinary',item:'Lunar Durium Ore',ordinary:2,collectables:0,rating:null};
    const mixedNode={score:100,seconds:30,gp:300,reserve:100,ordinary:true,collect:false,ordinaryItem:'Lunar Durium Ore',ordinaryIntegrity:1,ordinaryMaximum:4,baseYield:2,chance:80,bountiful:false,nodeYield:false,vision:false,ordinaryRestore:false,ordinaryWise:false,collectRestore:false,collectWise:false,duty:false};
    eq(A.collectI64ActionMatches(by(389),[ordinary],live,mixedNode,'').map(x=>[x.name,x.points]),[['Ordinary gathering',20]]);
    eq(A.collectI64ActionMatches(by(389),[ordinary],live,{...mixedNode,ordinaryPoints:11},''),[]);


    for(const q of [{...v,rating:1001},{...v,after:9},{...v,integrity:1},{...v,collectables:0},{...v,ordinary:1}])rejects(()=>A.collectI64Compare(by(373),[q],live));
  });
  check('I65 exact dual synthesis observations and bounded scenarios',()=>{
    const all=gd.missions.filter(m=>m.craftJob).map(m=>C.dualModel(m,catalog.byId.get(m.id)));
    eq(all.map(m=>m.id),Array.from({length:16},(_,i)=>496+i));
    eq(Object.keys(C.dualReviewRevisions).map(Number),all.map(m=>m.id));
    eq(all.filter(m=>m.points).map(m=>m.id),[496,505,508,509]);
    const m=all[1],fields={stock:{48641:18,48233:3},desired:3,score:900,seconds:150,medal:'gold'};
    const nq={mission:497,recipe:36673,output:47096,outcome:'nq',before:0,after:300,seconds:20,isolated:true,repeat:true};
    const hq={...nq,outcome:'hq',before:300,after:1200,seconds:60};
    const v=C.dualSynthesisCompare(m,fields,[nq,hq],30);
    eq(v.events.map(x=>x.delta),[300,900]);
    eq(v.scenarios.map(x=>[x.crafts,x.totalSeconds,x.withinStock,x.withinTime,x.possibleCrafts]),[[6,120,false,true,2],[2,120,true,true,2]]);
    eq(v.scenarios[0].missing,[{item:48641,count:36},{item:48233,count:3}]);
    eq(C.dualSynthesisCompare(m,fields,[nq,{...nq,before:300,after:700}]).conflict,true);
    eq(C.dualSynthesisCompare(m,fields,[nq,nq]).scenarios,[]);
    eq(C.dualSynthesisCompare(m,fields,[{...hq,isolated:false}]).scenarios,[]);
    eq(C.dualSynthesisCompare(m,fields,[{...hq,repeat:false}]).scenarios,[]);
    eq(C.dualSynthesisCompare(m,fields,[{...hq,outcome:'failed'}]).scenarios,[]);
    eq(C.dualSynthesisCompare(m,fields,[{...nq,after:0}]).scenarios,[]);
    eq(C.dualSynthesisCompare(m,{...fields,seconds:0},[hq]).scenarios,[]);
    eq(C.dualSynthesisCompare(m,{...fields,score:2700},[hq]).scenarios,[]);
    eq(C.dualSynthesisCompare(m,fields,[hq],150).scenarios[0].withinTime,false);
    const known=all[0],kf={...fields,stock:{48648:27,48233:3}};
    eq(C.dualSynthesisCompare(known,kf,[{...nq,mission:496,recipe:36669,output:46858,after:301}]).conflict,true);
    for(const bad of [{...nq,recipe:0},{...nq,mission:496},{...nq,output:1},{...nq,before:400},{...nq,seconds:0},{...nq,isolated:'true'}])rejects(()=>C.dualSynthesisCompare(m,fields,[bad]));
  });
  check('I66 duty source reconciliation and live-state boundaries',()=>{
    const counts={};for(const [id,meta] of Object.entries(data.cosmic)){
      const n=Number(id),m=catalog.byRecipe.get(n),d=C.craftDuty(data,{id:n},m);
      const k=d.action||'none';counts[k]=(counts[k]||0)+1;eq(d.charges,meta.mm||meta.ssh);
    }
    eq(counts,{none:976,MaterialMiracle:424,StellarSteadyHand:184});
    const r={...fake.find(x=>x.id===36183),expert:false},m=catalog.byRecipe.get(r.id);
    eq(C.craftDuty(data,r,m).charges,3);
    rejects(()=>C.craftDuty(data,r,{...m,objectives:[{...m.objectives[0],specialActionCharges:2}]}));
    rejects(()=>C.craftDuty(data,r,catalog.byId.get(1)));
    const st=C.snapshotSettings(data,r,req,{...settings,maxProgress:1000,maxQuality:2000,initialQuality:0},false);
    const v={confirm:true,step:2,progress:100,quality:0,durability:40,cp:750,iq:0,condition:6,mmSeconds:20,ssh:0,combo:0,tp:'unused',inno:0,vene:0,gs:0,wn:0,manip:0,mume:0,fa:0,exped:0};
    const x=C.snapshotCompare(CS,st,v,1800);
    eq(x.options.find(o=>o.key==='BasicTouch').cp,9);
    eq(x.options.find(o=>o.key==='BasicTouch').success.cp,741);
    const p=x.options.find(o=>o.key==='BasicTouch').proposedSuccess;
    eq([p.step,p.cp,p.iq,p.combo,p.condition,p.mmSeconds,p.confirm],[3,741,1,1,'','',false]);
    rejects(()=>C.snapshotCompare(CS,st,p,1800));
    const next=C.snapshotCompare(CS,st,{...p,confirm:true,condition:0,mmSeconds:0},1800);
    eq(next.condition,'Normal');
    const rapid=x.options.find(o=>o.key==='RapidSynthesis');
    eq(rapid.proposedFailure.progress,v.progress);eq(rapid.proposedFailure.confirm,false);
    eq(rapid.proposedFailure.mmSeconds,'');eq(rapid.proposedFailure.condition,'');
    eq(x.options.find(o=>o.key==='BasicTouch').proposedFailure,null);
    eq(x.options.find(o=>o.key==='BasicTouch').tags.includes('Quality'),true);
    eq(x.options.some(o=>o.key==='MaterialMiracle'||o.key==='StellarSteadyHand'),false);
    eq(C.snapshotCompare(CS,st,{...v,condition:4},1800).options.find(o=>o.key==='RapidSynthesis').rate,75);
    const fail=C.snapshotCompare(CS,st,{...v,condition:4,durability:1},1800).options.find(o=>o.key==='RapidSynthesis');eq(fail.failure.outcome,'craft failure');eq(fail.proposedFailure,null);eq(fail.tags.includes('Failure risk'),true);
    const win=C.snapshotCompare(CS,st,{...v,condition:0,progress:999,quality:1800,durability:1},1800);eq(win.finish.includes('BasicSynthesis'),true);eq(win.options.find(o=>o.key==='BasicSynthesis').proposedSuccess,null);
    for(const bad of [{confirm:false},{mmSeconds:46},{mmSeconds:0},{ssh:1},{progress:1000},{quality:2001},{cp:751},{durability:0},{step:1},{iq:11},{combo:4},{tp:''},{inno:7}]){
      try{C.snapshotCompare(CS,st,{...v,...bad},1800);}catch{continue;}throw Error('Accepted invalid snapshot '+JSON.stringify(bad));
    }
    rejects(()=>C.snapshotSettings(data,fake.find(x=>x.id===36165),req,settings,false));
  });
  check('I68 conditional two-action target finishes without transition predictions',()=>{
    const st={maxProgress:1000,maxQuality:2000,maxDurability:60,maxCp:750,baseProgress:100,baseQuality:100,level:100,
      startQuality:0,manipulation:true,expert:false,condFlag:15,condModel:'teamcraft',specialist:false,mmCharges:0,sshCharges:0,
      duty:{action:'MaterialMiracle'},disabled:{MaterialMiracle:true,StellarSteadyHand:true,TrainedEye:true}};
    const v={confirm:true,step:2,progress:880,quality:1700,durability:20,cp:18,iq:0,condition:0,mmSeconds:20,ssh:0,combo:0,tp:'unused',inno:0,vene:0,gs:0,wn:0,manip:0,mume:0,fa:0,exped:0};
    const compare=(s={},f={})=>C.snapshotCompare(CS,{...st,...s},{...v,...f},1800);
    const find=(x,key)=>x.options.find(o=>o.key===key);
    const x=compare(),touch=find(x,'BasicTouch');
    eq(x.conditionalFinish.includes('BasicTouch'),true);
    eq(touch.finishAfter.find(f=>f.condition==='Normal'),{condition:'Normal',key:'BasicSynthesis',name:'Basic Synthesis',cp:0,durability:0,quality:1800});
    eq(touch.proposedSuccess.confirm,false);eq(touch.proposedSuccess.mmSeconds,'');
    eq(find(x,'RapidSynthesis').finishAfter,[]);
    eq(find(compare({},{durability:10}),'BasicTouch').finishAfter,[]);
    eq(find(compare({},{cp:17}),'BasicTouch'),undefined);
    const deficit=find(compare({},{progress:850}),'BasicTouch').finishAfter;
    eq(deficit.some(f=>f.condition==='Normal'),false);
    eq(deficit.some(f=>f.condition==='Malleable'),true);
    eq(find(compare({},{progress:850,mmSeconds:0}),'BasicTouch').finishAfter.some(f=>f.condition==='Malleable'),false);
    eq(find(compare({duty:{action:'StellarSteadyHand'}},{mmSeconds:0,ssh:3}),'BasicTouch').finishAfter,[]);
    eq(find(compare({},{quality:1800,progress:999}),'BasicSynthesis').finishAfter,[]);
    const noStep=find(compare({},{quality:1800,progress:999,condition:6}),'FinalAppraisal');
    eq(noStep.finishAfter,[]); // appraisal prevents the next synthesis from ending the craft.
    const same=find(compare({},{quality:1800,progress:999,condition:6}),'Observe');
    eq(same.finishAfter.some(f=>f.condition==='Normal'),true);
    eq(find(compare({},{quality:1800,progress:999,condition:6,step:9999}),'Observe').finishAfter,[]);
  });
  check('I69 bounded resource witnesses and non-infeasibility boundaries',()=>{
    const st={maxProgress:1000,maxQuality:2000,maxDurability:60,maxCp:750,baseProgress:100,baseQuality:100,level:100,
      startQuality:0,manipulation:true,expert:false,condFlag:15,condModel:'teamcraft',specialist:false,mmCharges:0,sshCharges:0,
      duty:{action:'MaterialMiracle'},disabled:{MaterialMiracle:true,StellarSteadyHand:true,TrainedEye:true}};
    const v={confirm:true,step:2,progress:760,quality:1700,durability:30,cp:18,iq:0,condition:0,mmSeconds:20,ssh:0,combo:0,tp:'unused',inno:0,vene:0,gs:0,wn:0,manip:0,mume:0,fa:0,exped:0};
    const compare=(f={},s={})=>C.snapshotCompare(CS,{...st,...s},{...v,...f},1800);
    const find=(x,key)=>x.options.find(o=>o.key===key);
    const r=find(compare(),'BasicTouch').reservation;
    eq([r.startingCp,r.startingDurability,r.horizon],[0,20,2]);
    eq(r.target.actions.map(a=>a.key),['BasicSynthesis','BasicSynthesis']);
    eq([r.target.cp,r.target.durability,r.target.quality,r.target.shortfall],[0,0,1800,0]);
    eq(r.target.actions.map(a=>a.condition),['Normal','Normal']);
    eq(r.tested<=r.limit,true);
    const low=find(compare({quality:1600}),'BasicTouch').reservation;
    eq(low.target,null);eq(low.progress.shortfall,100);
    const no=find(compare({durability:20}),'BasicTouch').reservation;
    eq(no.target,null);eq(no.progress,null);
    eq(find(compare(),'RapidSynthesis').reservation,null);
    eq(find(compare({mmSeconds:0,ssh:3},{duty:{action:'StellarSteadyHand'}}),'BasicTouch').reservation,null);
    eq(find(compare({step:9999}),'BasicTouch').reservation,null);
    eq(find(compare({progress:999,quality:1800}),'BasicSynthesis').reservation,null);
    const exhausted=find(compare({cp:750,durability:60,progress:1,quality:0}),'Innovation').reservation;
    eq(exhausted.tested<=600,true);
    // A real action still requires reconciliation; no next condition is proposed.
    const first=find(compare(),'BasicTouch').proposedSuccess;
    eq(first.confirm,false);eq(first.condition,'');
    const a=find(compare({condition:6,cp:50}),'FinalAppraisal').reservation;
    if(a.progress)eq(a.progress.actions[0].condition,'Pliant');
    const excellent=find(compare({condition:2,progress:880,quality:1700,cp:18,durability:20}),'BasicTouch').reservation;
    eq(excellent.target.actions[0].condition,'Poor');
    const finisher=find(compare({quality:1000,progress:880,iq:10,cp:100,durability:20,mmSeconds:0}),'GreatStrides').reservation;
    eq(finisher.target.actions.map(a=>a.key),['ByregotsBlessing','BasicSynthesis']);
    eq(finisher.target.shortfall,0);
    const exhaustedEngine={...CS,legalActions:(state,settings)=>Array.from({length:40},()=>CS.A.Observe)};
    const capped=C.snapshotCompare(exhaustedEngine,st,{...v,cp:750},1800).options[0].reservation;
    eq([capped.tested,capped.limited,capped.progress,capped.target],[600,true,null,null]);
  });
  check('I70 explicit alternative MM scenario and optional observed duty charges',()=>{
    const st={maxProgress:1000,maxQuality:2000,maxDurability:60,maxCp:750,baseProgress:100,baseQuality:100,level:100,
      startQuality:0,manipulation:true,expert:false,condFlag:15,condModel:'teamcraft',specialist:false,mmCharges:0,sshCharges:0,
      duty:{action:'MaterialMiracle',charges:4},disabled:{MaterialMiracle:true,StellarSteadyHand:true,TrainedEye:true}};
    const v={confirm:true,step:2,progress:880,quality:1700,durability:30,cp:27,iq:0,condition:0,mmSeconds:20,ssh:0,combo:0,tp:'unused',inno:0,vene:0,gs:0,wn:0,manip:0,mume:0,fa:0,exped:0};
    const cmp=(f={},s={})=>C.snapshotCompare(CS,{...st,...s},{...v,...f},1900);
    const pick=x=>x.options.find(o=>o.key==='BasicTouch');
    const base=pick(cmp()),x=cmp({scenarioCondition:6,observedCharges:0}),o=pick(x);
    eq(x.observedCharges,0);eq(cmp().observedCharges,null);eq(cmp({observedCharges:4}).observedCharges,4);
    eq(o.success,base.success);eq(o.reservation,base.reservation);eq(o.reservation.target,null);
    eq(o.alternateReservation.scenario,'Pliant');
    eq(o.alternateReservation.target.actions.map(a=>a.condition),['Pliant','Pliant']);
    eq(o.alternateReservation.target.cp,0);eq(o.alternateReservation.target.shortfall,0);
    eq(o.alternateReservation.tested<=600,true);eq(o.proposedSuccess.observedCharges,'');
    eq(o.proposedSuccess.scenarioCondition,0);eq(o.proposedSuccess.confirm,false);
    eq(pick(cmp({scenarioCondition:0})).alternateReservation,null);
    eq(cmp({scenarioCondition:6}).options.find(a=>a.key==='RapidSynthesis').alternateReservation,null);
    for(const f of [{observedCharges:5},{observedCharges:-1},{observedCharges:1.5},{scenarioCondition:2},{scenarioCondition:6,mmSeconds:0}])rejects(()=>cmp(f));
    const ssh=cmp({mmSeconds:0,ssh:3,observedCharges:1},{duty:{action:'StellarSteadyHand',charges:2}});
    eq(ssh.observedCharges,1);eq(pick(ssh).reservation,null);
    const noduty=cmp({mmSeconds:0},{duty:{action:null,charges:0}});
    eq(noduty.observedCharges,null);rejects(()=>cmp({mmSeconds:0,observedCharges:0},{duty:{action:null,charges:0}}));
  });
  check('I73 Resonance Damping exact 1000 rating and ordinary score evidence',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),by=id=>gd.missions.find(m=>m.id===id);
    for(const [id,ordinary,collectable] of [[922,'Volcanic Glass','Glass Jasper'],[964,'Ventweed Root','Ventweed']]){
      const m=by(id),model=A.mixedLandModel(m);
      eq([model.ordinaryItem,model.ordinaryPoints,model.reportedCollect.item,model.reportedCollect.rating,model.reportedCollect.points],[ordinary,10,collectable,1000,100]);
      eq(A.mixedLandModel({...m,gold:1751}),null);
      const l={score:0,seconds:60,gp:600,reserve:100,ordinary:true,ordinaryItem:ordinary,ordinaryIntegrity:3,ordinaryMaximum:4,baseYield:2,chance:80,ordinaryPoints:'',bountiful:true,bonus:3,nodeYield:true,vision:true,ordinaryRestore:true,ordinaryWise:true,collect:true,collectItem:collectable,collectIntegrity:3,collectMaximum:4,rating:999,currentPoints:'',scour:1000,scourPoints:'',scrutiny:1000,scrutinyPoints:'',meticulous:999,meticulousPoints:'',collectRestore:true,collectWise:true,duty:true,dutyBrazen:1000,dutyPoints:''};
      const plan=x=>A.mixedLandDecision(m,{...l,...x}),opt=(p,n)=>p.options.find(a=>a.name===n);
      const v=plan({});
      eq(v.reportedGold,{onlyOrdinary:175,onlyMaxRating:18,mixedMaxRating:17,mixedOrdinary:5});
      eq([opt(v,'Ordinary gathering').conditionalPoints,opt(v,'Ordinary gathering').expectedPoints],[60,48]);
      eq(opt(v,'Collect now').conditionalPoints,null);eq(opt(v,'Scour then Collect').conditionalPoints,200);
      eq(opt(v,'Scrutiny + Scour then Collect').conditionalPoints,200);
      eq(opt(plan({collectItem:''}),'Scour then Collect').conditionalPoints,null);
      eq(opt(plan({collectItem:ordinary}),'Scour then Collect').conditionalPoints,null);
      eq(opt(plan({ordinaryItem:collectable}),'Ordinary gathering').conditionalPoints,null);
      const bad=plan({scourPoints:90});eq(bad.conflict,true);eq(bad.reportedGold,null);
      eq(opt(bad,'Scour then Collect').conditionalPoints,null);eq(opt(bad,'Scrutiny + Scour then Collect').conditionalPoints,null);
      eq(plan({ordinaryPoints:11}).reportedGold,null);
      const max=plan({rating:1000,meticulous:1000});eq(opt(max,'Collect now').conditionalPoints,300);
      eq(opt(plan({gp:100}),'Scrutiny + Scour then Collect'),undefined);
      eq(plan({seconds:0}).reportedGold,null);eq(plan({seconds:0}).options,[]);
      eq(plan({score:1750}).options,[]);eq(plan({score:1749}).reportedGold,{onlyOrdinary:1,onlyMaxRating:1,mixedMaxRating:0,mixedOrdinary:1});
      const obs={kind:'collectable',item:collectable,before:0,after:100,ordinary:0,collectables:1,rating:1000,integrity:1,gp:0,isolated:true,sameRating:true,modified:false,repeat:true};
      const live={medal:'gold',score:100,seconds:60,gp:600,reserve:100};
      eq(A.collectI64Compare(m,[obs],live).conflict,false);eq(A.collectI64Compare(m,[{...obs,after:99}],live).conflict,true);
      eq(A.collectI64Compare(m,[{...obs,rating:999,after:99}],live).conflict,false);
    }
    eq(A.mixedLandModel(by(917)).reportedCollect,undefined);eq(A.mixedLandModel(by(959)).reportedCollect,undefined);
  });
  check('I75 individually named historical dual-job HQ route without inferred points',()=>{
    const gm=JSON.parse(gatherSource).missions,expected=[497,498,499,500,501,502,503,504,506,507];
    eq(gm.filter(m=>C.dualReportedRoute(m,catalog.byId.get(m.id))).map(m=>m.id),expected);
    for(const id of expected){
      const m=gm.find(x=>x.id===id),c=catalog.byId.get(id),route=C.dualReportedRoute(m,c),model=C.dualModel(m,c);
      eq([route.id,route.recipe,route.output,route.hqCrafts,route.recordedPatch],[id,model.recipe,model.output,3,'7.21']);
      eq(route.materials.map(x=>[x.item,x.count,x.supplied]),[[model.ingredients[0].item,27,false],[48233,3,true]]);
      eq(model.points,null);
      eq(C.dualPlan(model,{stock:{[model.ingredients[0].item]:27,48233:3},score:0,seconds:1200,desired:3,medal:'gold'}).scoreForQuality,null);
      eq(C.dualReportedRoute({...m,name:m.name+'!'},c),null);
      eq(C.dualReportedRoute(m,{...c,recipes:[0]}),null);
      eq(C.dualReportedRoute({...m,gold:2699},c),null);
    }
  });
  check('I76 localized Fisher evidence remains conditional and identity gated',()=>{
    const a={exports:{}};new Function('module',gatherCode)(a);const G=a.exports,d=JSON.parse(gatherSource),f=JSON.parse(fisherSource),by=id=>d.missions.find(x=>x.id===id);
    eq(d.missions.filter(m=>G.fisherLocalizedModel(m,f)).map(m=>m.id),[464,993,1003]);
    for(const [id,spot] of [[464,10056],[993,10137],[1003,10149]]){
      const m=by(id);eq(G.fisherLocalizedModel(m,f).spot,spot);
      for(const bad of [{...m,name:m.name+'!'}, {...m,job:'MIN'}, {...m,gold:m.gold-1},{...m,raw:{...m.raw,WKSMissionSupplyItem:'0'}}])eq(G.fisherLocalizedModel(bad,f),null);
      eq(G.fisherLocalizedModel(m,{...f,source:{...f.source,commit:'wrong'}}),null);
      eq(G.fisherLocalizedModel(m,{...f,spots:f.spots.filter(s=>s.id!==spot)}),null);
    }
    for(const [n,t,gap] of [[2,1610,1],[3,1610,0],[3,1609,0],[3,1550,0],[3,1549,0],[3,0,0]])eq(G.fisherLocalizedProgress(by(464),f,n,t),{gap,seconds:t,mainGoldMargin:t-1610,historyGoldMargin:t-1550,silverMargin:t-1560});
    for(const [n,t] of [[0,1800],[799,20],[800,10],[3199,1],[3200,0],[3201,0]])eq(G.fisherLocalizedProgress(by(993),f,n,t),{goldGap:Math.max(0,3200-n),silverGap:Math.max(0,800-n),seconds:t});
    for(const [n,t] of [['',1],[1,''],[-1,2],[2,1801],[1.5,2]])rejects(()=>G.fisherLocalizedProgress(by(993),f,n,t));
    rejects(()=>G.fisherLocalizedProgress(by(1003),f,21,90));
    eq(G.fishMissionDecision(by(993),f),null);eq(G.fishSequenceModel(by(1003),f),null);
  });
  check('I77 pinned mixed target roles, missing Auxesia identities and exact references',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),by=id=>gd.missions.find(m=>m.id===id);
    const expected=[[389,378,48663,48664],[392,380,48644,48647],[404,404,48663,48666],[434,395,48710,48711],[437,397,48681,48685],[449,418,48717,48713],[917,502,47369,47374],[922,505,47370,47375],[959,525,47400,47405],[964,528,47401,47406],[1280,912,50369,50377],[1291,914,50375,50378],[1308,924,50428,50400],[1319,926,50398,50401],[1610,1193,52051,52058],[1638,1208,52073,52080]];
    for(const [id,ref,o,c] of expected){const m=by(id),v=A.mixedLandModel(m);eq([v.targets.ordinary.id,v.targets.collectable.id],[o,c]);eq(v.targets.ordinary.collectable,false);eq(v.targets.collectable.collectable,true);eq(v.items,[v.targets.ordinary.name,v.targets.collectable.name]);eq(A.mixedLandModel({...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,Unknown10:ref+1}}]}),null);eq(A.mixedLandModel({...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,Unknown10:0}}]}),null);}
    const m=by(1638),v=A.mixedLandModel(m);eq(v.items,['Copycube Stalk','Rainbow Copycube Flowers']);eq(v.ordinaryPoints,null);eq(v.reportedCollect,undefined);
    const l={score:0,seconds:60,gp:0,reserve:0,ordinary:true,ordinaryItem:'Copycube Stalk',ordinaryIntegrity:2,ordinaryMaximum:2,baseYield:2,chance:100,ordinaryPoints:10,bountiful:false,nodeYield:false,vision:false,ordinaryRestore:false,ordinaryWise:false,collect:true,collectItem:'Rainbow Copycube Flowers',collectIntegrity:2,collectMaximum:2,rating:1000,currentPoints:50,collectRestore:false,collectWise:false,duty:false};
    eq(A.mixedLandDecision(m,l).options.map(o=>o.conditionalPoints),[40,100]);eq(A.mixedLandDecision(m,{...l,ordinaryItem:'Rainbow Copycube Flowers',collectItem:'Copycube Stalk'}).options.map(o=>o.conditionalPoints),[null,null]);eq(A.mixedLandDecision(m,{...l,ordinaryPoints:'',currentPoints:''}).options.map(o=>o.conditionalPoints),[null,null]);
    eq(A.mixedLandModel(by(404)).targets.collectable.id===A.mixedLandModel(by(389)).targets.collectable.id,false);
  });
  check('I78 evaluated identities',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const G=M.exports,gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=id=>gd.missions.find(m=>m.id===id);
    const expected={"373":[370,48652],"380":[373,48657],"390":[379,48671],"397":[399,48658],"402":[403,48665],"418":[387,48692],"425":[390,48696],"435":[396,48720],"447":[417,48712],"1279":[911,50377],"1307":[923,50400],"1609":[1192,52058],"1637":[1207,52080]};
    for(const [id,[group,item]] of Object.entries(expected)){const m=by(+id),v=G.collectI64Model(m);eq([v.evaluationRef,v.targets.collectable.id],[group,item]);}
    for(const m of gd.missions.filter(m=>m.craftJob)){const v=C.dualModel(m,catalog.byId.get(m.id));eq(v.evaluationRef,m.objectives[0].raw.Unknown10);eq(C.dualModel({...m,objectives:[{...m.objectives[0],raw:{...m.objectives[0].raw,Unknown10:0}}]},catalog.byId.get(m.id)),null);}
    eq(G.fisherLocalizedModel(by(993),fd).evaluated.map(x=>x.id),[47612,47613]);for(const id of [464,1003])eq(G.fisherLocalizedModel(by(id),fd).evaluated,undefined);
    for(const [id,todo,group,items] of [[1621,1768,1198,[52057,52059]],[1649,1802,1213,[52079,52081]]]){const v=G.landMasterStages(by(id),0);eq(v.evaluationObjectives.map(o=>[o.todo,o.group,o.items.map(x=>x.id)]),[0,1,2].map(i=>[todo+i,group,items]));}
  });
  check('I79 explicit isolated Fisher and Master item observations',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const G=M.exports,gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource),by=id=>gd.missions.find(m=>m.id===id);
    const f={item:'47612',rating:'880',before:'100',after:'200',isolation:'isolated',bait:'Manual bait',bite:'strong',hookset:'Precise Hookset',actionState:'Patience active',repeat:'no',seconds:'10',gp:''};
    const observe=o=>G.fisherCatchObservation(by(993),fd,o);
    for(const item of [47612,47613]){const v=observe({...f,item});eq([v.attributedSpecies.id,v.rating,v.speciesDelta,v.gp,v.group],[item,880,100,null,901]);eq(v.actionState,'Patience active');eq(v.repeat,'no');}
    for(const isolation of ['compound','uncertain']){const v=observe({...f,isolation});eq([v.attributedSpecies,v.speciesDelta,v.delta],[null,null,100]);}
    eq(observe({...f,before:200,after:200,gp:'0'}).speciesDelta,0);
    for(const b of [{item:''},{item:47655},{rating:0},{rating:1.2},{after:99},{isolation:''},{bait:''},{bite:''},{hookset:''},{actionState:''},{repeat:''},{seconds:1801},{gp:-1}])rejects(()=>observe({...f,...b}));
    for(const id of [464,1003])rejects(()=>G.fisherCatchObservation(by(id),fd,f));
    rejects(()=>G.fisherCatchObservation({...by(993),gold:1},fd,f));
    rejects(()=>G.fisherCatchObservation(by(993),{...fd,source:{...fd.source,commit:'wrong'}},f));
    for(const [id,todo,group,ordinary,collectable] of [[1621,1768,1198,52057,52059],[1649,1802,1213,52079,52081]]){
      const m=by(id),o={todo,item:ordinary,mode:'quantity',amount:4,before:0,after:100,isolation:'isolated'},go=v=>G.landMasterItemObservation(m,v);
      eq([go(o).attributedTarget.id,go(o).group,go(o).amount,go(o).itemDelta],[ordinary,group,4,100]);
      for(const [stage,before,after] of [[0,2498,2499],[1,2500,2501],[2,6250,6251]]){
        const v=go({...o,todo:todo+stage,item:collectable,mode:'collectability',amount:999,before,after});eq([v.todo,v.endingTodo,v.attributedTarget.id,v.itemDelta],[todo+stage,todo+stage,collectable,1]);
      }
      for(const [before,after,start,end] of [[2499,2500,0,1],[6249,6250,1,2],[0,6250,0,2]]){
        const v=go({...o,todo:todo+start,before,after});eq([v.crossedMilestone,v.endingTodo,v.attributedTarget,v.itemDelta],[true,todo+end,null,null]);
      }
      for(const isolation of ['compound','uncertain'])eq(go({...o,isolation}).itemDelta,null);
      for(const b of [{todo:''},{todo:todo+1},{item:''},{item:collectable},{mode:'collectability'},{amount:0},{after:-1},{isolation:''}])rejects(()=>go({...o,...b}));
      rejects(()=>G.landMasterItemObservation({...m,gold:1},o));
    }
    rejects(()=>G.landMasterItemObservation(by(1619),{todo:1762,item:52057}));
  });
  check('I80 exact Phaenna historical reduction scenarios',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),by=id=>gd.missions.find(m=>m.id===id);
    const ids=[891,909,920,921,933,951,962,963];
    eq(gd.missions.filter(m=>A.reductionReportedModel(m)).map(m=>m.id).sort((a,b)=>a-b),ids);
    for(const id of ids){const m=by(id),v=A.reductionReportedModel(m);eq([v.rating,v.normal,v.double],[1000,[2,4],8]);eq(A.reductionReportedModel({...m,timeLimitSec:999}),null);}
    eq(A.reductionReportedModel(by(918)),null);eq(A.reductionReportedModel(by(960)),null);
    const b={held:12,produced:0,score:0,confirmed:true};
    const speed=A.reductionReportedPlan(by(891),b);eq([speed.target,speed.scoreGap,speed.scenarios.map(x=>x.doubleNeeded)],[45,null,[4,0]]);
    const timed=A.reductionReportedPlan(by(921),{...b,held:10});eq([timed.target,timed.quantityGap,timed.scoreGap,timed.scenarios.map(x=>x.doubleNeeded)],[50,30,2500,[5,3]]);
    eq(A.reductionReportedPlan(by(909),{...b,held:3}).scenarios.map(x=>x.doubleNeeded),[null,null]);
    eq(A.reductionReportedPlan(by(909),{...b,held:0,produced:32,score:1600}).scenarios.map(x=>x.doubleNeeded),[0,0]);
    eq(A.reductionReportedPlan(by(909),{...b,produced:25,score:1250}).target,7);
    for(const bad of [{confirmed:false},{held:''},{held:-1},{held:1.5},{produced:-1},{score:-1}])rejects(()=>A.reductionReportedPlan(by(909),{...b,...bad}));
    rejects(()=>A.reductionReportedPlan(by(918),b));
  });
  check('I81 Red Alert exact mission, variant and destination',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource),fd=JSON.parse(fisherSource);
    const expected=[[536,"Astromagnetic Storm",2,12.2,20.1],[537,"Astromagnetic Storm",1,19.7,16.6],[538,"Meteor Showers",1,17.1,25.7],[539,"Meteor Showers",2,31.3,4.4],[540,"Sporing Mist",2,23.5,17.3],[541,"Sporing Mist",1,34.6,23.5],[542,"Astromagnetic Storm",2,12.2,20.1],[543,"Astromagnetic Storm",1,19.7,16.6],[544,"Sporing Mist",2,23.5,17.3],[1031,"Thunderstorms",2,9.2,11.2],[1032,"Annealing Winds",1,26.3,7.4],[1033,"Glass Rain",2,24.6,31.4],[1034,"Thunderstorms",2,24.9,17.3],[1035,"Annealing Winds",1,11.2,6.2],[1036,"Annealing Winds",2,21.7,28.3],[1037,"Annealing Winds",1,26.3,7.4],[1038,"Annealing Winds",2,29.6,22.2],[1039,"Glass Rain",1,32.5,34.2],[1364,"Bubble Bloom",1,14.1,39],[1365,"Gale-force Winds",2,8.2,12.3],[1366,"Bubble Bloom",1,10.1,24.6],[1367,"Gale-force Winds",2,19,20.5],[1368,"Bubble Bloom",1,14.1,39],[1369,"Gale-force Winds",1,24.1,20.2],[1694,"Auroral Flare",2,27.4,21.6],[1695,"Floracane",1,14.1,30],[1696,"Auroral Flare",1,20.7,28.5],[1697,"Floracane",2,14.4,25.9],[1698,"Auroral Flare",1,8.3,27.2],[1699,"Floracane",1,16.7,11.3]];
    eq(gd.missions.filter(m=>A.redAlertDeliveryModel(m,fd)).map(m=>m.id),expected.map(x=>x[0]));
    for(const [id,w,v,x,y] of expected){
      const m=gd.missions.find(m=>m.id===id),n=A.redAlertDeliveryModel(m,fd);
      eq([n.weather,n.variant,n.x,n.y],[w,v,x,y]);
      eq(A.redAlertNavigation(m,fd,w,v).applicable,true);
      eq(A.redAlertNavigation(m,fd,w,3-v).applicable,false);
      eq(A.redAlertNavigation(m,fd,'wrong',v).applicable,false);
      eq(A.redAlertNavigation(m,fd,null,null).applicable,false);
      for(const bad of [{name:'wrong'},{planet:'wrong'},{job:'wrong'},{special:false},{timeLimitSec:1},{objectives:m.objectives.slice(0,1)},{objectives:[m.objectives[0],{...m.objectives[1],raw:{...m.objectives[1].raw,MapMarker:-1}}]}])eq(A.redAlertDeliveryModel({...m,...bad},fd),null);
      if(m.job==='FSH')eq(A.redAlertDeliveryModel(m,{...fd,source:{...fd.source,commit:'wrong'}}),null);
    }
    const get=id=>A.redAlertDeliveryModel(gd.missions.find(m=>m.id===id),fd);
    eq([get(536).transport.y,get(536).transport.alternate],[21.4,'21.8, 21.3']);
    eq([get(1699).transport.x,get(1699).transport.y],[27,28.5]);
    eq([get(1037).alternate,get(1038).alternate,get(1039).alternate],['26.4, 7.5','29.6, 22.1','32.5, 34.1']);
    eq(get(542).alternate,null);eq(get(542).cast,'15.8, 19.3');
  });
  check('I82 indexed chain and boon tables remain separate from revision-pinned models',()=>{
    const M={exports:{}};new Function('module',gatherCode)(M);const A=M.exports,gd=JSON.parse(gatherSource);
    const chain=[385,1267,1295,1597,1615,1625,1643],boon=[1271,1275,1299,1303,1601,1605,1629,1633],ids=[...chain,...boon,1634].sort((a,b)=>a-b);
    eq(gd.missions.filter(A.indexedScoreModel).map(m=>m.id).sort((a,b)=>a-b),ids);
    for(const id of ids){
      const m=gd.missions.find(x=>x.id===id),o=m.objectives[0],v=A.indexedScoreModel(m);
      eq([v.bronze,v.silver,v.gold],[o.raw.BronzeScore,m.silver,m.gold]);eq(v.combined,id===1634);eq(A.observedScoreModel(m),null);
      eq(v.source.startsWith('https://ff14.huijiwiki.com/wiki/'),true);
      if(v.chain){eq(v.incremental,[0,50,50,50,150,200,200,200,200]);eq(v.chain,[0,50,100,150,300,500,700,900,1100]);
        for(let i=0;i<=8;i++)for(let j=0;j<=8-i;j++)eq(A.indexedScorePlan(m,v.chain[i],'gold',i,j).points,v.chain[i+j]-v.chain[i]);
        rejects(()=>A.indexedScorePlan(m,299,'gold',4,1));rejects(()=>A.indexedScorePlan(m,300,'gold',4,5));rejects(()=>A.indexedScorePlan(m,0,'gold',0));
        v.chain[1]=999;eq(A.indexedScoreModel(m).chain[1],50);
      }else{eq(v.incremental,null);rejects(()=>A.indexedScorePlan(m,0,'gold',0,1));}
      if(v.boon){eq(v.boon,200);eq(['bronze','silver','gold'].map(k=>A.indexedScorePlan(m,0,k).boonsOnly),id===1634?[11,12,15]:[7,8,10]);}
      else eq(A.indexedScorePlan(m,0,'gold').boonsOnly,null);
      for(const bad of [{name:m.name+' '},{job:m.job==='MIN'?'BTN':'MIN'},{timeLimitSec:599},{gold:m.gold+1},{objectives:[{...o,raw:{...o.raw,BronzeScore:1}}]}]){
        eq(A.indexedScoreModel({...m,...bad}),null);rejects(()=>A.indexedScorePlan({...m,...bad},0,'gold'));
      }
      for(const bad of ['',-1,1.5,'1e2'])rejects(()=>A.indexedScorePlan(m,bad,'gold'));
      rejects(()=>A.indexedScorePlan(m,0,'platinum'));
    }
    const m=gd.missions.find(x=>x.id===1634);eq(A.indexedScorePlan(m,300,'gold',4,2),{gap:2550,boonsOnly:13,points:400,remaining:2150});
    eq(A.indexedScorePlan(m,3000,'gold'),{gap:0,boonsOnly:0,points:null,remaining:null});
    eq(A.indexedScoreModel(gd.missions.find(x=>x.id===1276)),null);
    const trailing=gd.missions.find(x=>x.id===1625);eq(trailing.name.endsWith(' '),true);eq(A.indexedScoreModel({...trailing,name:trailing.name.trim()}),null);
  });
  return {passed,buildCharacters:built.length};
}
if(typeof module!=='undefined')module.exports=run;
if(typeof require!=='undefined'&&require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
  const B=require('../build'),C=require('../src/core');
  const upstream=read('../crafting/atelier/dist/eveniunt-atelier.html');
  const bytes=Buffer.from(upstream);
  const actual=require('node:crypto').createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(actual!==B.SOURCE_BLOB)throw new Error('Unpinned upstream source');
  const engine={exports:{}};new Function('module',B.extract(upstream,'engine'))(engine);
  const missionSource=read('../crafting/data/cosmic-db.json'), mb=Buffer.from(missionSource);
  if(require('node:crypto').createHash('sha1').update('blob '+mb.length+'\0').update(mb).digest('hex')!==B.MISSION_BLOB)throw new Error('Unpinned mission source');
  const gatherSource=read('data/gathering.json'),gb=Buffer.from(gatherSource);
  if(require('node:crypto').createHash('sha1').update('blob '+gb.length+'\0').update(gb).digest('hex')!==B.GATHER_BLOB)throw Error('Unpinned gathering source');
  const fisherSource=read('data/fisher.json'),fb=Buffer.from(fisherSource);
  if(require('node:crypto').createHash('sha1').update('blob '+fb.length+'\0').update(fb).digest('hex')!==B.FISHER_BLOB)throw Error('Unpinned fisher source');
  const patch=require('./patch-reconciliation.test')(require('../tools/patch-reconciliation'),require('../data/patch-reconciliation.json'),JSON.parse(missionSource),JSON.parse(gatherSource),JSON.parse(fisherSource));
  const result=run(C,B,engine.exports,upstream,read('src/companion.html'),read('src/core.js'),read('src/app.js'),missionSource,gatherSource,read('src/gathering.js'),fisherSource,read('src/profiles.js'),patch.note);
  const auditFixtureGroups=require('./evaluation-audit.test')(require('../tools/evaluation-audit'));
  if(auditFixtureGroups!==8)throw Error('Unexpected source-audit fixture count');
  console.log({...result,passed:result.passed+2,auditFixtureGroups,patchSheets:patch.sheets});
}
