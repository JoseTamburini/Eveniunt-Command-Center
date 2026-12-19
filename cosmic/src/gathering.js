/* Source-backed gathering inventory; no automation or stat/medal predictions. */
(function(root){
'use strict';
const planets=['sinus-ardorum','phaenna','oizys','auxesia'],jobs=['MIN','BTN','FSH'];
const labels=['Sinus Ardorum','Phaenna','Oizys','Auxesia'];
const bounds=[544,1039,1369,1699],expected=[[54,54,52],[45,45,45],[30,30,30],[30,30,30]];
const sourceCommit='44948e4cda5846eab0baa9872122a888fcc4f1b1';
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const fisherSheet='288b46bf688f3e203a69e3d6470081921db70f6d';
const itemSheet='7ba78567b60c763375f2f0596119cd5aff149229';
const fisherBounds=[[5206,5236],[5286,5319],[5408,5431],[5537,5566]];

// Interpret pinned WKSMissionText + MissionType; these are not official enum names.
const kinds={
  103:['limited quantity',1],104:['speed quantity',8],105:['timed quantity',1],
  106:['chains',3],107:['boons',4],108:['chains and boons',5],109:['collectability',1],
  110:['speed reduction',8],111:['quantity and collectability',1],112:['timed reduction',1],
  113:['fish variety speed',8],114:['specified fish speed',8],115:['fish speed',8],
  116:['fish variety limited bait',9],117:['largest fish limited bait',7],118:['fish collectability limited bait',1],
  119:['fish size',6],120:['largest fish',7],121:['fish quantity and size',1],122:['fish collectability',1],
  139:['gather and deliver',10],141:['fish and deliver',10],144:['delivery',10],
  312:['timed quantity',1],313:['chains or boons',5],314:['quantity and collectability',1],
  315:['fish quantity and size',1],316:['fish collectability',1],317:['fish size',6]
};
for(let i=123;i<=138;i++)kinds[i]=['dual crafting',1];
function objectiveKind(o,job){
  const a=kinds[o?.textId];if(!a||a[1]!==o.raw?.MissionType||!jobs.includes(job))return 'unknown';
  if(a[0]==='dual crafting')return (o.textId<=128?'MIN':o.textId<=134?'BTN':'FSH')===job?a[0]:'unknown';
  if(a[0]==='delivery')return a[0];
  const fish=a[0].includes('fish');return fish===(job==='FSH')?a[0]:'unknown';
}
const quantityKinds=['limited quantity','speed quantity','timed quantity','gather and deliver'];
function guidance(o,job){
  const kind=objectiveKind(o,job);
  if(kind==='unknown')return {kind,advice:'No validated strategy for this objective.',calculator:false};
  if(job==='FSH')return {kind,advice:kind.includes('collectability')?'Activate Collect before casting; the mission grades collectability. Bait, hooksets and bite windows are not validated.':kind==='delivery'?'Follow the in-game delivery marker after completing the preceding objective.':kind==='dual crafting'?'Catch the mission supplies, then switch to the indicated crafting job and use the linked crafting mission. Exact fishing strategy is unverified.':'Fisher strategy is not validated. Do not apply Miner/Botanist node advice.',calculator:false};
  const min=job==='MIN',yieldAction=min?"King's Yield II":"Blessed Harvest II",single=min?'Bountiful Yield II':'Bountiful Harvest II',gift=min?"Mountaineer's Gift II":"Pioneer's Gift II",restore=min?'Solid Reason':'Ageless Words',vision=min?'Sharp Vision II':'Field Mastery II';
  let advice;
  if(quantityKinds.includes(kind))advice='Check the displayed gathering chance and remaining attempts. If chance is low but nonzero, consider '+vision+' (100 GP) before spending on yield. Compare '+single+' (100 GP per attempt) with '+yieldAction+' (500 GP for the node). Use '+restore+' (300 GP) only when an extra attempt is usable. Recheck the mission quantity and timer.';
  else if(['chains','boons','chains and boons','chains or boons'].includes(kind))advice='Read the mission chat score after each action. For chains, prioritize reliable successful gathers; for boons, inspect the boon chance and consider '+gift+' (100 GP; not effective at 0% boon chance). More items per attempt are not necessarily more scoring events.';
  else if(['collectability','quantity and collectability','speed reduction','timed reduction'].includes(kind))advice='Inspect the collectable window: use Scrutiny (200 GP) before a suitable appraisal if needed; leave integrity for Collect. '+restore+' (300 GP) can restore one integrity when usable.'+(kind.includes('reduction')?' Then perform Stellar Reduction and count the resulting required items, not merely the collected inputs.':' Check the displayed collectability and actual mission score.');
  else if(kind==='delivery')advice='Finish the preceding objective and follow the in-game delivery marker. The location name is not a verified coordinate.';
  else if(kind==='dual crafting')advice='Gather the mission supplies, then switch to the indicated crafting job and use the linked crafting mission. Reserve time for synthesis; exact supply and quality strategy is unverified.';
  else advice='No validated strategy for this objective.';
  return {kind,advice,calculator:quantityKinds.includes(kind)};
}
// GP costs are official level-100 action costs, not a rotation or stat threshold.
// Select only objective-relevant candidates; the live action state is authoritative.
function missionBudget(m,gp,reserve){
  if(!m||!jobs.includes(m.job)||!Array.isArray(m.objectives)||!m.objectives.length)throw Error('Invalid mission');
  gp=observedWhole(gp,99999);reserve=observedWhole(reserve,99999);
  const ks=m.objectives.map(o=>objectiveKind(o,m.job)),has=p=>ks.some(p);
  const actions=new Map(),add=(name,cost)=>actions.set(name,cost);
  if(m.job==='FSH'){
    if(has(k=>k.includes('fish')||k==='dual crafting')){
      add('Chum',100);add('Identical Cast',350);add('Surface Slap',200);
      if(has(k=>k.includes('size')||k.includes('collectability'))){
        add('Patience',200);add('Patience II',560);add('Precision Hookset',50);add('Powerful Hookset',50);add('Prize Catch',200);
      }
      if(has(k=>k.includes('quantity')||k.includes('speed')||k==='dual crafting')){add('Double Hook',400);add('Triple Hook',700);}
    }
  }else{
    const min=m.job==='MIN';
    if(has(k=>quantityKinds.includes(k)||k==='dual crafting'||k.includes('chain')||k.includes('boon'))){
      add(min?'Sharp Vision II':'Field Mastery II',100);
      if(has(k=>quantityKinds.includes(k)||k==='dual crafting')){add(min?'Bountiful Yield II':'Bountiful Harvest II',100);add(min?"King's Yield II":'Blessed Harvest II',500);}
      if(has(k=>k.includes('boon')))add(min?"Mountaineer's Gift II":"Pioneer's Gift II",100);
    }
    if(has(k=>k.includes('collectability')||k.includes('reduction')))add('Scrutiny',200);
    if(actions.size)add(min?'Solid Reason':'Ageless Words',300);
  }
  return {spendable:Math.max(0,gp-reserve),reserveMet:gp>=reserve,actions:[...actions].map(([name,cost])=>({name,cost,affordable:gp>=reserve&&gp-reserve>=cost,shortfall:Math.max(0,reserve+cost-gp)}))};
}
function fishTargetComparison(m,fisher,score,large){
  const model=fishScoreModel(m,fisher);
  if(!model||!['quantity','range'].includes(model.mode)||typeof large!=='boolean')throw Error('No matching additive score observations');
  score=observedWhole(score);
  return model.fish.map(f=>{
    const v=model.mode==='quantity'?fishQuantityPlan(m,fisher,score,f[0],large):fishRangePlan(m,fisher,score,f[0],large);
    return {item:f[0],name:f[1],higher:model.mode==='quantity'?v.additional:v.fewest,lower:model.mode==='quantity'?v.additional:v.most,identicalCast:identicalCastStatus(f[8])};
  });
}
// Each entry is independently matched to its own community mission page, not inferred
// from a similar mission. Source fields match the pinned inventory; numbers remain observations.
const scoreRows={
  394:["sinus-ardorum","MIN","EX: Hub Vicinity Gathering II",5,86,1750,2350,2950,1007034,"chains",true,false],
  396:["sinus-ardorum","MIN","EX: High-grade Energization Materials II",5,88,2800,4200,5400,1007035,"boons",false,true],
  439:["sinus-ardorum","BTN","EX: Hub Vicinity Gathering II",5,131,1750,2350,2950,1007068,"chains",true,false],
  441:["sinus-ardorum","BTN","EX: High-grade Energization Materials II",5,133,2800,4200,5400,1007067,"boons",false,true],
  372:['sinus-ardorum','MIN','Additional Meteoric Deposits',2,64,2450,2850,3550,1056259,'chains and boons',false,true],
  424:['sinus-ardorum','BTN','Energization Materials',3,116,2450,2850,3550,1056287],
  888:['phaenna','MIN','Millefiorite Collection',1,592,650,750,850,1056519,'chains',true,false],
  930:['phaenna','BTN','Glass Helix Collection',1,634,650,750,850,1056540,'chains',true,false],
  905:['phaenna','MIN','Lens Development Materials',2,609,1400,1600,2000,1056529,'boons',false,true],
  947:['phaenna','BTN','Blue Glass Finish',2,651,1400,1600,2000,1025157,'boons',false,true],
  379:['sinus-ardorum','MIN','Energization Materials',3,71,2450,2850,3550,1056266],
  417:['sinus-ardorum','BTN','Branch Collection',2,109,2450,2850,3550,1056280],
  887:['phaenna','MIN','Material Collection Evaluation',3,591,2050,2350,2850,1056518],
  929:['phaenna','BTN','Material Collection Evaluation',3,633,2050,2350,2850,1056539],
  912:['phaenna','MIN','Sustained Productivity Evaluation',2,616,2050,2350,2850,1056531],
  954:['phaenna','BTN','Sustained Productivity Evaluation',2,658,2050,2350,2850,1056552]
};
// Exact sequential land objectives; item identities are from the respective mission observations, matched to the pinned Item and WKSItemInfo sheets.
const sequentialScoreRows={
  "394": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "EX: Hub Vicinity Gathering II",
      5,
      5226,
      600,
      393,
      2350,
      2950,
      "0",
      [
        [
          0,
          86,
          106,
          "Achieve the target score within the time limit.\nSuccessful chains will be scored.",
          3,
          1750,
          0,
          0,
          0,
          0,
          6,
          []
        ]
      ]
    ],
    "item": 48649,
    "name": "Lunar Earth Fragment",
    "info": 380
  },
  "396": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "EX: High-grade Energization Materials II",
      5,
      5221,
      600,
      395,
      4200,
      5400,
      "0",
      [
        [
          0,
          88,
          107,
          "Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",
          4,
          2800,
          0,
          0,
          0,
          0,
          7,
          []
        ]
      ]
    ],
    "item": 48654,
    "name": "Lunar Yellow Copper Ore",
    "info": 385
  },
  "439": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "EX: Hub Vicinity Gathering II",
      5,
      5220,
      600,
      438,
      2350,
      2950,
      "0",
      [
        [
          0,
          131,
          106,
          "Achieve the target score within the time limit.\nSuccessful chains will be scored.",
          3,
          1750,
          0,
          0,
          0,
          0,
          15,
          []
        ]
      ]
    ],
    "item": 48681,
    "name": "Coraleaf",
    "info": 412
  },
  "441": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "EX: High-grade Energization Materials II",
      5,
      5222,
      600,
      440,
      4200,
      5400,
      "0",
      [
        [
          0,
          133,
          107,
          "Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",
          4,
          2800,
          0,
          0,
          0,
          0,
          20,
          []
        ]
      ]
    ],
    "item": 48705,
    "name": "Moonglory Log",
    "info": 436
  }
};
const collectRows={
  913:['phaenna','MIN','Geological Materials',2,617,100,120,140,1056532,'Glass Agate',[[150,299,1,1],[300,899,10,10],[900,1000,30,40]]],
  955:['phaenna','BTN','Fungi Survey',2,659,100,120,140,1056553,'Slumpbloom',[[150,299,1,1],[300,899,10,10],[900,1000,30,40]]],
  916:['phaenna','MIN','EX: Conductive Core Materials',5,620,700,800,900,1025141,'Glass Agate'],
  958:['phaenna','BTN','EX: Mutated Fungi Survey',5,662,700,800,900,1025186,'Slumpbloom']
};
const reductionRows={
  433:['sinus-ardorum','BTN','EX: Alchemical Refinement Materials',5,125,0,1750,1950,1017754,'Goldeye Nectar',408,48677],
  909:['phaenna','MIN','EX: Alchemical Refinement Materials',5,613,0,1350,1600,1025133,'Ironquartz Sand',1138,47381],
  951:['phaenna','BTN','EX: Alchemical Refinement Materials',5,655,0,1350,1600,1025177,'Spongos Glioaether',1169,47412],
  921:['phaenna','MIN','EX+: Optical Noise Reduction Research',6,625,0,2000,2500,1053822,'Aether Potash',1140,47383,180,30],
  963:['phaenna','BTN','EX+: Optical Noise Reduction Research',6,667,0,2000,2500,1053814,'Ventweed Ash',1171,47414,180,30]
};
function matchesObservation(m,row,kind,time=600){
  const o=m?.objectives?.[0];
  return Boolean(row&&m.planet===row[0]&&m.job===row[1]&&m.name===row[2]&&m.levelGroup===row[3]&&
    m.timeLimitSec===time&&m.silver===row[6]&&m.gold===row[7]&&m.objectives.length===1&&
    o?.slot===0&&o.todo===row[4]&&objectiveKind(o,m.job)===kind&&o.raw.BronzeScore===row[5]);
}
// Basic land scoring observations: exact pinned mission identity and community-reported target/score.
const basicScoreRows={
  "892": {"identity":["phaenna","MIN","Iridescent Vitrilith Collection",3,5305,600,null,750,850,"0",[[0,596,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,650,0,0,0,0,53,[]]]],"target":{"item":47358,"name":"Phainosilicate"},"kind":"chains","revision":1056522},
  "893": {"identity":["phaenna","MIN","Cosmoliner Conduction Materials",3,5305,600,null,1600,2000,"0",[[0,597,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,53,[]]]],"target":{"item":47358,"name":"Phainosilicate"},"kind":"boons","revision":1056523},
  "900": {"identity":["phaenna","MIN","Alloy Procurement",4,5303,600,null,3400,4000,"0",[[0,604,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,2800,0,0,0,0,54,[]]]],"target":{"item":47359,"name":"Silver Vitrilith"},"kind":"boons","revision":1025127},
  "904": {"identity":["phaenna","MIN","Pegmatite Ore Collection",2,5306,600,null,750,850,"0",[[0,608,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,650,0,0,0,0,56,[]]]],"target":{"item":47362,"name":"Pegmatite"},"kind":"chains","revision":1056528},
  "934": {"identity":["phaenna","BTN","Microscopic Flora",3,5319,600,null,750,850,"0",[[0,638,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,650,0,0,0,0,64,[]]]],"target":{"item":47389,"name":"Myrrhine"},"kind":"chains","revision":1056543},
  "935": {"identity":["phaenna","BTN","Cosmoliner Conduction Materials",3,5319,600,null,1600,2000,"0",[[0,639,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,64,[]]]],"target":{"item":47389,"name":"Myrrhine"},"kind":"boons","revision":1056544},
  "942": {"identity":["phaenna","BTN","Glass Ingot Materials",4,5303,600,null,3400,4000,"0",[[0,646,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,2800,0,0,0,0,65,[]]]],"target":{"item":47390,"name":"Distempered Grass"},"kind":"boons","revision":1025171},
  "946": {"identity":["phaenna","BTN","Faceted Bluegrass",2,5306,600,null,750,850,"0",[[0,650,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,650,0,0,0,0,67,[]]]],"target":{"item":47393,"name":"Faceted Bluegrass"},"kind":"chains","revision":1025156},
  "370": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "Sustained Productivity Review",
      2,
      5230,
      600,
      null,
      850,
      1050,
      "0",
      [
        [
          0,
          62,
          106,
          "Achieve the target score within the time limit.\nSuccessful chains will be scored.",
          3,
          650,
          0,
          0,
          0,
          0,
          4,
          []
        ]
      ]
    ],
    "target": {
      "item": 48644,
      "name": "Lunar Cobalt Ore"
    },
    "kind": "chains",
    "revision": 1056257
  },
  "371": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "Material Collection Appraisal",
      2,
      5230,
      600,
      null,
      2000,
      2600,
      "0",
      [
        [
          0,
          63,
          107,
          "Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",
          4,
          1800,
          0,
          0,
          0,
          0,
          4,
          []
        ]
      ]
    ],
    "target": {
      "item": 48644,
      "name": "Lunar Cobalt Ore"
    },
    "kind": "boons",
    "revision": 1056258
  },
  "377": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "Lunar Yellow Copper Ore",
      3,
      5221,
      600,
      null,
      850,
      1050,
      "0",
      [
        [
          0,
          69,
          106,
          "Achieve the target score within the time limit.\nSuccessful chains will be scored.",
          3,
          650,
          0,
          0,
          0,
          0,
          7,
          []
        ]
      ]
    ],
    "target": {
      "item": 48654,
      "name": "Lunar Yellow Copper Ore"
    },
    "kind": "chains",
    "revision": 1056264
  },
  "378": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "Technique Appraisal",
      3,
      5232,
      600,
      null,
      2000,
      2600,
      "0",
      [
        [
          0,
          70,
          107,
          "Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",
          4,
          1800,
          0,
          0,
          0,
          0,
          9,
          []
        ]
      ]
    ],
    "target": {
      "item": 48654,
      "name": "Lunar Yellow Copper Ore"
    },
    "kind": "boons",
    "revision": 1056265
  },
  "386": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "Meteoric Deposits",
      4,
      5226,
      600,
      null,
      4000,
      5200,
      "0",
      [
        [
          0,
          78,
          107,
          "Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",
          4,
          2800,
          0,
          0,
          0,
          0,
          6,
          []
        ]
      ]
    ],
    "target": {
      "item": 48649,
      "name": "Lunar Earth Fragment"
    },
    "kind": "boons",
    "revision": 1007033
  },
  "415": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "Sustained Productivity Review",
      2,
      5220,
      600,
      null,
      850,
      1050,
      "0",
      [
        [
          0,
          107,
          106,
          "Achieve the target score within the time limit.\nSuccessful chains will be scored.",
          3,
          650,
          0,
          0,
          0,
          0,
          15,
          []
        ]
      ]
    ],
    "target": {
      "item": 48681,
      "name": "Coraleaf"
    },
    "kind": "chains",
    "revision": 1056278
  },
  "416": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "Material Collection Appraisal",
      2,
      5220,
      600,
      null,
      2000,
      2600,
      "0",
      [
        [
          0,
          108,
          107,
          "Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",
          4,
          1800,
          0,
          0,
          0,
          0,
          15,
          []
        ]
      ]
    ],
    "target": {
      "item": 48681,
      "name": "Coraleaf"
    },
    "kind": "boons",
    "revision": 1056279
  },
  "422": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "Blue Fiber Collection Appraisal",
      3,
      5222,
      600,
      null,
      850,
      1050,
      "0",
      [
        [
          0,
          114,
          106,
          "Achieve the target score within the time limit.\nSuccessful chains will be scored.",
          3,
          650,
          0,
          0,
          0,
          0,
          18,
          []
        ]
      ]
    ],
    "target": {
      "item": 48693,
      "name": "Blue Mycophlox Log"
    },
    "kind": "chains",
    "revision": 1056285
  },
  "423": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "Technique Appraisal",
      3,
      5222,
      600,
      null,
      2000,
      2600,
      "0",
      [
        [
          0,
          115,
          107,
          "Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",
          4,
          1800,
          0,
          0,
          0,
          0,
          20,
          []
        ]
      ]
    ],
    "target": {
      "item": 48705,
      "name": "Moonglory Log"
    },
    "kind": "boons",
    "revision": 1056286
  },
  "430": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "Fungi Collection",
      4,
      5220,
      600,
      null,
      2350,
      2950,
      "0",
      [
        [
          0,
          122,
          106,
          "Achieve the target score within the time limit.\nSuccessful chains will be scored.",
          3,
          1750,
          0,
          0,
          0,
          0,
          14,
          []
        ]
      ]
    ],
    "target": {
      "item": 48680,
      "name": "Red Spider Fungus"
    },
    "kind": "chains",
    "revision": 1007050
  },
  "431": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "Fiber Collection Appraisal",
      4,
      5227,
      600,
      null,
      4000,
      5200,
      "0",
      [
        [
          0,
          123,
          107,
          "Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",
          4,
          2800,
          0,
          0,
          0,
          0,
          17,
          []
        ]
      ]
    ],
    "target": {
      "item": 48689,
      "name": "Red Mycophlox Log"
    },
    "kind": "boons",
    "revision": 1007049
  }
};
// I63: individually reconciled community sources; no cross-mission extrapolation.
const chainI63Rows={"385":{"identity":["sinus-ardorum","MIN","Lunar Chromite Ore",4,5220,600,null,2350,2950,"0",[[0,77,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,1750,0,0,0,0,3,[]]]],"revision":1004629},"401":{"identity":["sinus-ardorum","MIN","EX+: Fine-grade Air Filter Materials III",6,5234,180,402,7000,7950,"0",[[0,93,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,5800,0,0,0,0,11,[]]]],"revision":1007061,"conflict":true},"446":{"identity":["sinus-ardorum","BTN","EX+: Fine-grade Air Filter Materials III",6,5236,180,447,7000,7950,"0",[[0,138,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,5800,0,0,0,0,22,[]]]],"revision":1007055,"conflict":true},"915":{"identity":["phaenna","MIN","EX: Glass-fusing Materials",5,5306,600,898,4000,4600,"0",[[0,619,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,2800,0,0,0,0,58,[]]]],"revision":1025140,"target":"Tinquartz","boon":200},"957":{"identity":["phaenna","BTN","EX: Phaenna Glass",5,5306,600,940,4000,4600,"0",[[0,661,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,2800,0,0,0,0,69,[]]]],"revision":1025185,"target":"Carnival Grass","boon":200},"1267":{"identity":["oizys","MIN","Oizys Agate Rush",1,5408,600,null,750,850,"0",[[0,1116,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,650,0,0,0,0,113,[]]]],"revision":1197522},"1271":{"identity":["oizys","MIN","Antigravity Distribution Survey",2,5408,600,null,1600,2000,"0",[[0,1120,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,115,[]]]],"revision":1197535},"1275":{"identity":["oizys","MIN","Aetheric Distribution Survey",3,5419,600,null,1600,2000,"0",[[0,1124,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,117,[]]]],"revision":1197540},"1276":{"identity":["oizys","MIN","Oizys Mining Analysis",3,5419,600,null,2350,2850,"0",[[0,1125,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,2050,0,0,0,0,117,[]]]],"revision":1197542},"1295":{"identity":["oizys","BTN","Regolush Grass Harvest",1,5409,600,null,750,850,"0",[[0,1144,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,650,0,0,0,0,126,[]]]],"revision":1197817},"1299":{"identity":["oizys","BTN","Voyager Distribution Survey",2,5418,600,null,1600,2000,"0",[[0,1148,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,128,[]]]],"revision":1197813},"1303":{"identity":["oizys","BTN","Geometric Flora Distribution Survey",3,5409,600,null,1600,2000,"0",[[0,1152,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,130,[]]]],"revision":1197806},"1304":{"identity":["oizys","BTN","Oizys Harvesting Analysis",3,5409,600,null,2350,2850,"0",[[0,1153,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,2050,0,0,0,0,130,[]]]],"revision":1197805},"1597":{"identity":["auxesia","MIN","Treestone Rush",1,5554,600,null,750,850,"0",[[0,1740,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,650,0,0,0,0,147,[]]]],"revision":1334814},"1601":{"identity":["auxesia","MIN","Arcane Remnant Distribution Survey",2,5564,600,null,1600,2000,"0",[[0,1744,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,149,[]]]],"revision":1334810},"1605":{"identity":["auxesia","MIN","Urban Aethernet Distribution Survey",3,5557,600,null,1600,2000,"0",[[0,1748,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,151,[]]]],"revision":1334765},"1606":{"identity":["auxesia","MIN","Auxesia Mining Analysis",3,5557,600,null,2350,2850,"0",[[0,1749,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,2050,0,0,0,0,151,[]]]],"revision":1334766},"1615":{"identity":["auxesia","MIN","EX: Collection of Oizys-strain Samples",5,5555,600,null,4200,4800,"0",[[0,1758,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,3400,0,0,42060,0,157,[]]]],"revision":1334806},"1625":{"identity":["auxesia","BTN","New Growth Beech Log ",1,5554,600,null,750,850,"0",[[0,1774,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,650,0,0,0,0,160,[]]]],"revision":1334821},"1629":{"identity":["auxesia","BTN","Arcane Remnant Distribution Survey",2,5564,600,null,1600,2000,"0",[[0,1778,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,162,[]]]],"revision":1334817},"1633":{"identity":["auxesia","BTN","Urban Aethernet Distribution Survey",3,5566,600,null,1600,2000,"0",[[0,1782,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,1400,0,0,0,0,164,[]]]],"revision":1334781},"1634":{"identity":["auxesia","BTN","Auxesia Harvesting Analysis",3,5566,600,null,2350,2850,"0",[[0,1783,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,2050,0,0,0,0,164,[]]]],"revision":1334782},"1643":{"identity":["auxesia","BTN","EX: Mineralized Log Collection",5,5555,600,null,4200,4800,"0",[[0,1792,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,3400,0,0,42060,0,170,[]]]],"revision":1334807}};
function chainI63Model(m){
  const row=chainI63Rows[m?.id];
  try{if(!row||JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(row.identity))return null;}catch{return null;}
  return {kind:objectiveKind(m.objectives[0],m.job),revision:row.revision,conflict:!!row.conflict,boon:row.boon??null,target:row.target??null,duty:m.objectives[0].raw.TemporaryAction,charges:m.objectives[0].raw.TemporaryActionCount};
}
// I82: indexed Chinese community tables, not revision-pinned or empirically verified.
const indexedScoreTitles={"385":"连续采集月铬铁矿","1267":"连续采集俄匊斯玛瑙","1271":"调查耐重力资源的分布","1275":"调查以太波形样本的分布","1295":"连续采集拼接草","1299":"调查先驱者研究样本的分布","1303":"调查几何植物样本的分布","1597":"连续采集树泥岩","1601":"调查残存魔法痕迹的分布（采矿工）","1605":"调查都市以太网的分布（采矿工）","1615":"【高难】连续采集俄匊斯系样本","1625":"连续采集萌动山毛榉原木","1629":"调查残存魔法痕迹的分布（园艺工）","1633":"调查都市以太网的分布（园艺工）","1634":"奥克塞西亚环境下的连续采集效果（园艺工）","1643":"【高难】连续采集矿质化原木"};
function indexedScoreModel(m){
  const title=Object.hasOwn(indexedScoreTitles,m?.id)?indexedScoreTitles[m.id]:null;
  const known=title?chainI63Model(m):null;
  if(!known||m.timeLimitSec!==600)return null;
  const chain=known.kind!=='boons',boon=known.kind!=='chains';
  return {bronze:m.objectives[0].raw.BronzeScore,silver:m.silver,gold:m.gold,
    chain:chain?[0,50,100,150,300,500,700,900,1100]:null,
    incremental:chain?[0,50,50,50,150,200,200,200,200]:null,
    boon:boon?200:null,combined:chain&&boon,
    source:'https://ff14.huijiwiki.com/wiki/'+encodeURIComponent('任务:'+title),
    sourceStatus:'indexed community table; direct revision unavailable; not verified in game',duty:known.duty};
}
function indexedScorePlan(m,score,medal,active,additional){
  const model=indexedScoreModel(m);
  if(!model||!['bronze','silver','gold'].includes(medal))throw Error('No matching score scenario or medal');
  score=observedWhole(score);
  const gap=Math.max(0,model[medal]-score);
  let points=null,remaining=null;
  if(active!==undefined||additional!==undefined){
    if(!model.chain)throw Error('No chain table for this mission');
    active=observedWhole(active,8);additional=observedWhole(additional,8-active);
    if(score<model.chain[active])throw Error('Displayed score does not include the entered active chain');
    points=model.chain[active+additional]-model.chain[active];
    remaining=Math.max(0,gap-points);
  }
  // Separate scenarios: no assumption of simultaneous additivity.
  return {gap,boonsOnly:model.boon?Math.ceil(gap/model.boon):null,points,remaining};
}
function observedScoreModel(m){
  const i63=chainI63Model(m);
  // The two Air Filter III pages agree with the pinned 180-second field and
  // medal thresholds, but their patch histories say 600 seconds. Keep the
  // reported score conversions separate from any assertion about the timer.
  if(i63?.conflict&&[401,446].includes(m.id))return {
    bronze:m.objectives[0].raw.BronzeScore,silver:m.silver,gold:m.gold,
    boon:200,chain:[0,50,100,150,300,500,700,900,1100],wikiRevision:i63.revision,
    targetName:m.id===401?'Lunar Purpurite':'Mycophos Sclerotium',
    predecessor:m.previousMission,timerConflict:true
  };
  if(i63?.boon)return {bronze:m.objectives[0].raw.BronzeScore,silver:m.silver,gold:m.gold,boon:i63.boon,chain:null,wikiRevision:i63.revision,targetName:i63.target,predecessor:m.previousMission};
  const basic=basicScoreRows[m?.id];
  if(basic){
    try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(basic.identity))return null;}catch{return null;}
    return {bronze:m.objectives[0].raw.BronzeScore,silver:m.silver,gold:m.gold,boon:basic.kind==='boons'?200:null,chain:basic.kind==='chains'?[0,50,100,150,300,500,700,900,1100]:null,wikiRevision:basic.revision,target:{...basic.target},predecessor:null};
  }
  const r=scoreRows[m?.id];if(!matchesObservation(m,r,r?.[9]||'chains and boons')||m.objectives[0].items.length!==0)return null;
  const seq=sequentialScoreRows[m.id];
  if(seq){try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(seq.identity))return null;}catch{return null;}}
  return {bronze:r[5],silver:m.silver,gold:m.gold,boon:r[11]===false?null:200,chain:r[10]===false?null:[0,50,100,150,300,500,700,900,1100],wikiRevision:r[8],...(seq?{target:{item:seq.item,name:seq.name,info:seq.info},predecessor:m.previousMission}:{})};
}
function observedWhole(v,max=Number.MAX_SAFE_INTEGER){
  if(typeof v==='string'&&(!/^\d+$/.test(v)||v.trim()!==v))throw Error('Enter whole numbers');
  if(typeof v!=='number'&&typeof v!=='string')throw Error('Enter whole numbers');
  const n=Number(v);if(!integer(n)||n>max)throw Error('Input outside observation range');return n;
}
// Fresh uncounted chain only; separate alternatives, no assumption of stacking.
function observedScorePlan(m,score,chain){
  const model=observedScoreModel(m);if(!model)throw Error('No matching mission observation');
  score=observedWhole(score);
  if(!model.chain&&chain!==undefined)throw Error('No reported chain score for this mission');
  const gap=Math.max(0,model.gold-score),chainPoints=model.chain?model.chain[observedWhole(chain,8)]:null;
  return {gap,boonsOnly:model.boon?Math.ceil(gap/model.boon):null,chainPoints,gapAfterChain:chainPoints===null?null:Math.max(0,gap-chainPoints)};
}
// Additional successes only. On a break, re-read the score and reset to zero.
function marginalChainPlan(m,score,active,additional){
  const model=observedScoreModel(m);
  if(!model?.chain)throw Error('No reported chain table for this mission');
  score=observedWhole(score);
  const max=model.chain.length-1;
  active=observedWhole(active,max);additional=observedWhole(additional,max-active);
  if(score<model.chain[active])throw Error('Displayed score does not include the entered active chain');
  const gap=Math.max(0,model.gold-score),points=model.chain[active+additional]-model.chain[active];
  return {gap,active,additional,points,remaining:Math.max(0,gap-points)};
}
// Separate open-node scenarios, not a rotation or a numerical score forecast.
function chainBoonDecision(m,live){
  const kind=m?.objectives?.length===1?objectiveKind(m.objectives[0],m.job):'unknown';
  if(!['MIN','BTN'].includes(m?.job)||!['chains','boons','chains and boons','chains or boons'].includes(kind)||!integer(m.gold)||m.gold===0)throw Error('No applicable single scoring objective');
  if(!live||typeof live!=='object'||Array.isArray(live))throw Error('Invalid live node');
  const fields=['score','seconds','gp','reserve','integrity','maximum','chance','boon','vision','gift1','gift2','restore','wise'];
  if(Object.keys(live).some(k=>!fields.includes(k)))throw Error('Unknown live field');
  for(const k of fields.slice(8))if(typeof live[k]!=='boolean')throw Error('Confirm live action availability');
  const score=observedWhole(live.score),seconds=observedWhole(live.seconds,m.timeLimitSec),gp=observedWhole(live.gp,99999),reserve=observedWhole(live.reserve,99999);
  const maximum=observedWhole(live.maximum,99),n=observedWhole(live.integrity,maximum),p=observedWhole(live.chance,100),q=observedWhole(live.boon,100);
  if(!maximum)throw Error('Enter maximum node integrity');
  const gap=Math.max(0,m.gold-score),spendable=Math.max(0,gp-reserve),min=m.job==='MIN',boons=kind!=='chains',chains=kind!=='boons',options=[];
  // Expected events under fixed chances; boon chance conditional on success.
  const add=(name,cost,attempts,chance,boon)=>{
    if(cost>spendable)return;
    options.push({name,cost,attempts,chance,boon,expectedSuccesses:attempts*chance/100,
      expectedBoons:boons?attempts*chance*boon/10000:null,
      uninterrupted:chains?Math.pow(chance/100,attempts):null});
  };
  if(gap&&seconds&&n){
    add('No action',0,n,p,q);
    if(live.vision&&p>0&&p<100)add(min?'Sharp Vision II':'Field Mastery II',100,n,Math.min(100,p+15),q);
    const gift=min?"Mountaineer's Gift":"Pioneer's Gift";
    if(boons&&p>0&&q>0&&q<100){
      if(live.gift1)add(gift+' I',50,n,p,Math.min(100,q+10));
      if(live.gift2)add(gift+' II',100,n,p,Math.min(100,q+30));
      if(live.gift1&&live.gift2)add(gift+' I + II',150,n,p,Math.min(100,q+40));
    }
    if(p>0&&n<maximum){
      if(live.restore)add(min?'Solid Reason':'Ageless Words',300,n+1,p,q);
      if(live.wise)add('Wise to the World',0,n+1,p,q);
    }
  }
  return {kind,gap,spendable,options};
}

function chainEventObservation(m,v){
  const kind=m?.objectives?.length===1?objectiveKind(m.objectives[0],m.job):'unknown';
  if(!['MIN','BTN'].includes(m?.job)||!['chains','boons','chains and boons','chains or boons'].includes(kind)||!integer(m.gold)||!m.gold)throw Error('No single chain/boon objective');
  if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid observation');
  const keys=['before','after','active','next','success','boon','isolated','modified'];
  if(Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))throw Error('Missing observation field');
  for(const k of keys.slice(4))if(typeof v[k]!=='boolean')throw Error('Confirm event conditions');
  const before=observedWhole(v.before),after=observedWhole(v.after),active=observedWhole(v.active,99),next=observedWhole(v.next,99),chain=kind!=='boons',boons=kind!=='chains';
  if(after<before||(!v.success&&(next!==0||v.boon))||(chain&&v.success&&next!==active+1)||(!chain&&(active!==0||next!==0)))throw Error('Inconsistent score or chain transition');
  const delta=after-before,event=!v.success?'break':chain&&boons&&v.boon?'combined':chain?'chain':v.boon?'boon':'ordinary';
  const comparable=v.isolated&&!v.modified&&v.success;
  const key=comparable?JSON.stringify([kind,event,chain?active:null,chain?next:null,v.boon]):null;
  const model=observedScoreModel(m);let reported=null;
  if(comparable&&event==='boon'&&model?.boon)reported=model.boon;
  if(comparable&&event==='chain'&&model?.chain&&next<model.chain.length)reported=model.chain[next]-model.chain[active];
  return {delta,event,key,reported,conflict:reported!==null&&reported!==delta,break:!v.success,identity:JSON.stringify([before,after,active,next,...keys.slice(4).map(k=>v[k])])};
}
function chainObservationComparison(m,observations,live){
  if(!Array.isArray(observations)||observations.length<1||observations.length>8)throw Error('Enter one to eight observations');
  if(!live||!['bronze','silver','gold'].includes(live.medal))throw Error('Select medal');
  const events=observations.map(v=>chainEventObservation(m,v));
  const score=observedWhole(live.score),seconds=observedWhole(live.seconds,m.timeLimitSec),active=observedWhole(live.active,99);
  const target=live.medal==='bronze'?m.objectives[0].raw.BronzeScore:m[live.medal];
  if(!integer(target)||!target)throw Error('No medal threshold');
  const duplicate=new Set(events.map(e=>e.identity)).size!==events.length;
  const conflict=events.some((e,i)=>e.conflict||events.slice(0,i).some(p=>e.key!==null&&e.key===p.key&&e.delta!==p.delta));
  const gap=Math.max(0,target-score);
  const next=events.map((e,i)=>!conflict&&!duplicate&&seconds>0&&gap>0&&e.key!==null&&
    (objectiveKind(m.objectives[0],m.job)==='boons'||observedWhole(observations[i].active,99)===active)?
    {points:e.delta,remaining:Math.max(0,gap-e.delta)}:null);
  return {target,gap,events,duplicate,conflict,next};
}
// I72: bounded open-node sequence from isolated observations of the exact mission.
function chainSequenceSupported(m){
  return [385,1267,1271,1275,1276,1295,1299,1303,1304,1597,1601,1605,1606,1615,1625,1629,1633,1634,1643].includes(m?.id)&&!!chainI63Model(m);
}
function chainSequencePlan(m,observations,live,integrity,confirmed){
  if(!chainSequenceSupported(m))throw Error('No matching mission sequence model');
  const result=chainObservationComparison(m,observations,live);
  integrity=observedWhole(integrity,99);
  if(typeof confirmed!=='boolean')throw Error('Confirm matching live conditions');
  const steps=[],boonsOnly=objectiveKind(m.objectives[0],m.job)==='boons';
  let remaining=result.gap,active=observedWhole(live.active,99);
  if(boonsOnly&&active!==0)throw Error('Boon-only objective has no scored chain');
  let stop=result.conflict?'conflict':result.duplicate?'duplicate':!remaining?'target reached':!observedWhole(live.seconds,m.timeLimitSec)?'expired':!confirmed?'unconfirmed':!integrity?'no integrity':null;
  if(!stop){
    const limit=Math.min(integrity,8);
    for(let n=0;n<limit&&remaining;n++){
      const candidates=result.events.map((e,i)=>({e,i})).filter(({e,i})=>e.key!==null&&(boonsOnly||Number(observations[i].active)===active));
      // Select largest observed delta, not most likely outcome or optimal action.
      candidates.sort((a,b)=>b.e.delta-a.e.delta||a.i-b.i);
      if(!candidates.length){stop='missing transition';break;}
      const {e,i}=candidates[0];
      if(!Number.isSafeInteger(e.delta)||e.delta<0)throw Error('Invalid score delta');
      remaining=Math.max(0,remaining-e.delta);
      steps.push({observation:i,event:e.event,points:e.delta,remaining,active:boonsOnly?0:active+1});
      if(!boonsOnly)active++;
    }
    stop=stop||(!remaining?'target reached':integrity>8?'scenario cap':'integrity limit');
  }
  return {gap:result.gap,remaining,steps,stop};
}
// I59: individually documented tables; exact source mission signatures.
const collectI59Rows={"894":{"identity":["phaenna","MIN","Fine-grade Processing Materials",3,5305,600,null,120,140,"0",[[0,598,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,100,0,0,0,0,53,[]]]],"item":"Soda Vitrilith","wikiRevision":1056524,"tiers":[[150,299,1,1],[300,899,10,10],[900,1000,30,40]]},"899":{"identity":["phaenna","MIN","Copper Vitrilith Selection",4,5303,600,null,600,700,"0",[[0,603,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,500,0,0,41307,2,54,[]]]],"item":"Copper Vitrilith","wikiRevision":1025126,"tiers":[[350,699,10,10],[700,899,30,30],[900,1000,70,100]]},"936":{"identity":["phaenna","BTN","Fine-grade Processing Materials",3,5319,600,null,120,140,"0",[[0,640,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,100,0,0,0,0,64,[]]]],"item":"Myrrhine Leaf","wikiRevision":1056545,"tiers":[[150,299,1,1],[300,899,10,10],[900,1000,30,40]]},"941":{"identity":["phaenna","BTN","Rare Flora Selection",4,5303,600,null,600,700,"0",[[0,645,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,500,0,0,41307,2,65,[]]]],"item":"Display Acanecia","wikiRevision":1025170,"tiers":[[350,699,10,10],[700,899,30,30],[900,1000,70,100]]}};
function observedCollectModel(m){
  const row=collectI59Rows[m?.id];
  if(row){
    try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(row.identity))return null;}catch{return null;}
    return {item:row.item,wikiRevision:row.wikiRevision,tiers:row.tiers.map(t=>[...t])};
  }
  const extra=landRouteRows[m?.id];
  if(extra?.collectRevision){
    if(!landRouteModel(m))return null;
    return {item:extra.targets[0][1],wikiRevision:extra.collectRevision,tiers:[[350,699,10,10],[700,899,30,30],[900,1000,70,100]]};
  }
  const r=collectRows[m?.id];if(!matchesObservation(m,r,'collectability')||m.objectives[0].items.length!==0)return null;
  return {item:r[9],wikiRevision:r[8],tiers:r[10]||[[350,699,10,10],[700,899,30,30],[900,1000,70,100]]};
}
function observedCollectPlan(m,score,collectability){
  const model=observedCollectModel(m);if(!model)throw Error('No matching collectability observation');
  score=observedWhole(score);collectability=observedWhole(collectability,1000);
  const tier=model.tiers.find(t=>collectability>=t[0]&&collectability<=t[1]);
  if(!tier)throw Error('No reported score at this collectability');
  const gap=Math.max(0,m.gold-score);
  return {gap,minPoints:tier[2],maxPoints:tier[3],fewest:Math.ceil(gap/tier[3]),most:Math.ceil(gap/tier[2])};
}
// Conditional single-node scenarios. Preview inputs are resulting ratings, not stat formulas.
function collectAppraisalDecision(m,live){
  if(!['MIN','BTN'].includes(m?.job)||m.objectives?.length!==1||objectiveKind(m.objectives[0],m.job)!=='collectability'||!integer(m.gold)||!m.gold)throw Error('No applicable collectability objective');
  if(!live||typeof live!=='object'||Array.isArray(live))throw Error('Invalid live appraisal');
  const fields=['score','seconds','gp','reserve','integrity','maximum','rating','collect','restore','wise','scour','brazenLow','brazenHigh','meticulous','scrutinyScour','focusScour','priming','duty','dutyBrazen'];
  if(Object.keys(live).some(k=>!fields.includes(k)))throw Error('Unknown live field');
  for(const k of ['collect','restore','wise','priming','duty'])if(typeof live[k]!=='boolean')throw Error('Confirm action availability');
  const score=observedWhole(live.score),seconds=observedWhole(live.seconds,m.timeLimitSec),gp=observedWhole(live.gp,99999),reserve=observedWhole(live.reserve,99999);
  const maximum=observedWhole(live.maximum,99),n=observedWhole(live.integrity,maximum),rating=observedWhole(live.rating,1000);
  if(!maximum)throw Error('Enter maximum integrity');
  const preview=k=>{const v=live[k];if(v==null||v==='')return null;const x=observedWhole(v,1000);if(x<rating)throw Error('Resulting rating cannot decrease');return x;};
  const scour=preview('scour'),lo=preview('brazenLow'),hi=preview('brazenHigh'),meticulous=preview('meticulous'),scrutiny=preview('scrutinyScour'),focus=preview('focusScour'),dutyBrazen=preview('dutyBrazen');
  if(live.duty&&m.objectives[0].raw.TemporaryAction!==41307)throw Error('No matching Stellar Standard duty action');
  if((lo===null)!==(hi===null)||lo!==null&&lo>hi)throw Error('Enter both ordered Brazen endpoints');
  const table=observedCollectModel(m),gap=Math.max(0,m.gold-score),spendable=Math.max(0,gp-reserve),options=[];
  const add=(name,cost,count,low,high)=>{
    if(cost>spendable||count<1)return;
    // Every integer in the entered interval must be supported; missing tiers are unknown, not zero.
    let points=null;
    if(table){
      let min=Infinity,max=0,complete=true;
      for(let c=low;c<=high;c++){
        const tier=table.tiers.find(t=>c>=t[0]&&c<=t[1]);
        if(!tier){complete=false;break;}
        min=Math.min(min,tier[2]);max=Math.max(max,tier[3]);
      }
      if(complete)points=[min*count,max*count];
    }
    options.push({name,cost,count,low,high,points,remaining:points?[Math.max(0,gap-points[1]),Math.max(0,gap-points[0])]:null});
  };
  if(gap&&seconds&&n){
    if(live.collect)add('Collect now',0,n,rating,rating);
    if(n<maximum&&live.collect){
      if(live.restore)add(m.job==='MIN'?'Solid Reason then Collect':'Ageless Words then Collect',300,n+1,rating,rating);
      if(live.wise)add('Wise to the World then Collect',0,n+1,rating,rating);
    }
    if(n>=2&&rating<1000){
      if(scour!==null)add('Scour then Collect',0,n-1,scour,scour);
      if(lo!==null)add('Brazen then Collect',0,n-1,lo,hi);
      if(meticulous!==null){
        add('Meticulous then Collect: integrity spent',0,n-1,meticulous,meticulous);
        add('Meticulous then Collect: integrity preserved',0,n,meticulous,meticulous);
      }
      if(scrutiny!==null)add('Scrutiny + Scour then Collect',200,n-1,scrutiny,scrutiny);
      if(focus!==null)add('Collector’s Focus + Scour: entered Intuition outcome',100,n-1,focus,focus);
      if(live.priming&&meticulous!==null){
        add('Priming Touch + Meticulous: integrity spent',100,n-1,meticulous,meticulous);
        add('Priming Touch + Meticulous: integrity preserved',100,n,meticulous,meticulous);
      }
      if(live.duty&&dutyBrazen!==null)add('Stellar Standard + Brazen then Collect',0,n-1,dutyBrazen,dutyBrazen);
      if(live.duty&&meticulous!==null){
        add('Stellar Standard + Meticulous: integrity spent',0,n-1,meticulous,meticulous);
        add('Stellar Standard + Meticulous: integrity preserved',0,n,meticulous,meticulous);
      }
    }
    if(n<maximum&&rating<1000&&scour!==null){
      if(live.restore)add((m.job==='MIN'?'Solid Reason':'Ageless Words')+' + Scour then Collect',300,n,scour,scour);
      if(live.wise)add('Wise to the World + Scour then Collect',0,n,scour,scour);
    }
  }
  return {gap,spendable,hasScoreTable:!!table,options};
}

// I60: partial observations and conditional mixed-objective comparisons.
// Listed community targets are not proof of ordinary/collectable mode or node membership.
const mixedRows={"389":{"identity":["sinus-ardorum","MIN","EX: Southwestern Survey",5,5223,600,null,1160,1680,"0",[[0,81,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,10,[]]]],"revision":1007198,"items":["Lunar Durium Ore","Lunar Durium Sand"],"ordinaryPoints":10},"392":{"identity":["sinus-ardorum","MIN","EX+: Supplemental Processing Materials",6,5230,300,null,1310,1680,"0",[[0,84,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,4,[]]]],"revision":1004809,"items":["Lunar Cobalt Ore","Lunar Hardsilver Sand"],"ordinaryPoints":null},"404":{"identity":["sinus-ardorum","MIN","EX+: Folkloric Materials II",6,5223,300,403,1330,1730,"0",[[0,96,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,1010,0,0,41307,2,10,[]]]],"revision":1004812,"items":["Lunar Durium Ore","Lunar Durium Sand"],"ordinaryPoints":null},"434":{"identity":["sinus-ardorum","BTN","EX: Southwestern Survey",5,5233,600,null,1160,1680,"0",[[0,126,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,21,[]]]],"revision":1007197,"items":["Blue Fungus","Green Fungus"],"ordinaryPoints":10},"437":{"identity":["sinus-ardorum","BTN","EX+: Supplemental Processing Materials",6,5220,300,null,1310,1680,"0",[[0,129,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,15,[]]]],"revision":1004815,"items":["Coraleaf","Moonblue Mushroom Spores"],"ordinaryPoints":null},"449":{"identity":["sinus-ardorum","BTN","EX+: Folkloric Materials II",6,5233,300,448,1330,1730,"0",[[0,141,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,1010,0,0,41307,2,21,[]]]],"revision":1004818,"items":["Yellow Fungus","Green Fungus"],"ordinaryPoints":null},"917":{"identity":["phaenna","MIN","EX: Capsule Chasm Survey",5,5317,600,null,1130,1370,"0",[[0,621,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,59,[]]]],"revision":1025134,"items":["Milky Vitrilith","Ironquartz"],"ordinaryPoints":null},"922":{"identity":["phaenna","MIN","EX+: Resonance Damping Materials",6,5308,300,921,1400,1750,"0",[[0,626,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,1000,0,0,41307,2,60,[]]]],"revision":1053823,"items":["Volcanic Glass","Glass Jasper"],"ordinaryPoints":null},"959":{"identity":["phaenna","BTN","EX: Capsule Chasm Survey",5,5307,600,null,1130,1370,"0",[[0,663,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,70,[]]]],"revision":1025178,"items":["Amberina Cupflower","Cupflower Bulb"],"ordinaryPoints":null},"964":{"identity":["phaenna","BTN","EX+: Resonance Damping Materials",6,5308,300,963,1400,1750,"0",[[0,668,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,1000,0,0,41307,2,71,[]]]],"revision":1053816,"items":["Ventweed Root","Ventweed"],"ordinaryPoints":null},"1280":{"identity":["oizys","MIN","Mineral Gravitational Stabilizers",4,5422,600,null,1130,1370,"0",[[0,1129,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,121,[]]]],"revision":1196800,"items":["Anchore","Oizys Alumen"],"ordinaryPoints":null},"1291":{"identity":["oizys","MIN","EX+: Voyager Excavation Research",6,5413,300,1290,1400,1750,"0",[[0,1140,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,1000,0,0,41307,2,125,[]]]],"revision":1202333,"items":["Unruined Relic","Reliqued Earring"],"ordinaryPoints":null},"1308":{"identity":["oizys","BTN","Fibrous Gravitational Stabilizers",4,5409,600,null,1130,1370,"0",[[0,1157,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,132,[]]]],"revision":1197804,"items":["Crooked Cedar Leaf","Crooked Cedar Vine"],"ordinaryPoints":null},"1319":{"identity":["oizys","BTN","EX+: Ruin Sample Procurement",6,5413,300,1318,1400,1750,"0",[[0,1168,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,1000,0,0,41307,2,138,[]]]],"revision":1202334,"items":["Ghost Terrestrianemone Tentacle","Ghost Terrestrianemone Sand"],"ordinaryPoints":null},"1610":{"identity":["auxesia","MIN","Conductive Ore Procurement",4,5556,600,null,1130,1370,"0",[[0,1753,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,153,[]]]],"revision":1334757,"items":["Blue Onionroot Ore","Tricolored Onionroot Ore"],"ordinaryPoints":null},"1638":{"identity":["auxesia","BTN","Conductive Fiber Procurement",4,5560,600,null,1130,1370,"0",[[0,1787,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,990,0,0,41307,2,166,[]]]],"revision":1334773,"items":["Copycube Stalk","Rainbow Copycube Flowers"],"ordinaryPoints":null}};
// Pinned xivapi/ffxiv-datamining 44948e4cda5846eab0baa9872122a888fcc4f1b1: Unknown10 -> evaluation subrows -> WKSItemInfo.Item -> Item flags; no numerical rates or node membership inferred.
const mixedTargetRows={"389":{"ref":378,"ordinary":{"id":48663,"name":"Lunar Durium Ore","collectable":false},"collectable":{"id":48664,"name":"Lunar Durium Sand","collectable":true}},"392":{"ref":380,"ordinary":{"id":48644,"name":"Lunar Cobalt Ore","collectable":false},"collectable":{"id":48647,"name":"Lunar Hardsilver Sand","collectable":true}},"404":{"ref":404,"ordinary":{"id":48663,"name":"Lunar Durium Ore","collectable":false},"collectable":{"id":48666,"name":"Lunar Durium Sand","collectable":true}},"434":{"ref":395,"ordinary":{"id":48710,"name":"Blue Fungus","collectable":false},"collectable":{"id":48711,"name":"Green Fungus","collectable":true}},"437":{"ref":397,"ordinary":{"id":48681,"name":"Coraleaf","collectable":false},"collectable":{"id":48685,"name":"Moonblue Mushroom Spores","collectable":true}},"449":{"ref":418,"ordinary":{"id":48717,"name":"Yellow Fungus","collectable":false},"collectable":{"id":48713,"name":"Green Fungus","collectable":true}},"917":{"ref":502,"ordinary":{"id":47369,"name":"Milky Vitrilith","collectable":false},"collectable":{"id":47374,"name":"Ironquartz","collectable":true}},"922":{"ref":505,"ordinary":{"id":47370,"name":"Volcanic Glass","collectable":false},"collectable":{"id":47375,"name":"Glass Jasper","collectable":true}},"959":{"ref":525,"ordinary":{"id":47400,"name":"Amberina Cupflower","collectable":false},"collectable":{"id":47405,"name":"Cupflower Bulb","collectable":true}},"964":{"ref":528,"ordinary":{"id":47401,"name":"Ventweed Root","collectable":false},"collectable":{"id":47406,"name":"Ventweed","collectable":true}},"1280":{"ref":912,"ordinary":{"id":50369,"name":"Anchore","collectable":false},"collectable":{"id":50377,"name":"Oizys Alumen","collectable":true}},"1291":{"ref":914,"ordinary":{"id":50375,"name":"Unruined Relic","collectable":false},"collectable":{"id":50378,"name":"Reliqued Earring","collectable":true}},"1308":{"ref":924,"ordinary":{"id":50428,"name":"Crooked Cedar Leaf","collectable":false},"collectable":{"id":50400,"name":"Crooked Cedar Vine","collectable":true}},"1319":{"ref":926,"ordinary":{"id":50398,"name":"Ghost Terrestrianemone Tentacle","collectable":false},"collectable":{"id":50401,"name":"Ghost Terrestrianemone Sand","collectable":true}},"1610":{"ref":1193,"ordinary":{"id":52051,"name":"Blue Onionroot Ore","collectable":false},"collectable":{"id":52058,"name":"Tricolored Onionroot Ore","collectable":true}},"1638":{"ref":1208,"ordinary":{"id":52073,"name":"Copycube Stalk","collectable":false},"collectable":{"id":52080,"name":"Rainbow Copycube Flowers","collectable":true}}};
// I73: player-authored report explicitly covers both Resonance Damping missions
// (共振抑制部材の調達, silver 1400, gold 1750, 5 minutes).
// Roles inferred from the mission targets and collectable-only Geothermal Survey.
// Live item and mode must match before applying the reported rate.
const resonanceReport={922:{ordinary:'Volcanic Glass',collectable:'Glass Jasper'},964:{ordinary:'Ventweed Root',collectable:'Ventweed'}};
const resonanceSource='https://jp.finalfantasyxiv.com/lodestone/character/34803420/blog/5657733';
function mixedLandModel(m){
  const r=mixedRows[m?.id];
  if(!r||!['MIN','BTN'].includes(m.job)||m.objectives?.length!==1||objectiveKind(m.objectives[0],m.job)!=='quantity and collectability'||m.objectives[0].items.length||!integer(m.gold)||!m.gold)return null;
  try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(r.identity))return null;}catch{return null;}
  const target=mixedTargetRows[m.id];
  if(!target||m.objectives[0].raw.Unknown10!==target.ref)return null;
  const targets={ordinary:{...target.ordinary},collectable:{...target.collectable}};
  const report=resonanceReport[m.id];
  if(report)return {revision:r.revision,items:[...r.items],targets,ordinaryPoints:10,ordinaryItem:report.ordinary,reportedCollect:{item:report.collectable,rating:1000,points:100,source:resonanceSource,roleSource:'https://ffxiv.consolegameswiki.com/wiki/EX%2B:_Geothermal_Survey_('+(m.job==='MIN'?'Miner':'Botanist')+')'}};
  return {revision:r.revision,items:[...r.items],targets,ordinaryPoints:r.ordinaryPoints,ordinaryItem:r.ordinaryPoints===null?null:r.items[0]};
}
// The observed batch is descriptive. Only isolate a rate for one item type,
// a single collectability rating and no other score sources, confirmed by player.
function mixedObservedBatch(m,b){
  const model=mixedLandModel(m);
  if(!model||!b||typeof b.isolated!=='boolean')throw Error('No matching mixed objective or observation');
  const before=observedWhole(b.before,1e9),after=observedWhole(b.after,1e9),ordinary=observedWhole(b.ordinary,9999),collectables=observedWhole(b.collectables,99);
  const integrity=observedWhole(b.integrity,99),gp=observedWhole(b.gp,99999);
  const rating=b.rating==null||b.rating===''?null:observedWhole(b.rating,1000);
  if(after<before||!ordinary&&!collectables||!integrity||collectables>integrity)throw Error('Invalid observed batch');
  const delta=after-before,count=ordinary||collectables;
  const exact=ordinary?b.item===model.targets.ordinary.name:b.item===model.targets.collectable.name;
  const rate=b.isolated&&exact&&!(ordinary&&collectables)&&(!collectables||rating!==null)?delta/count:null;
  return {delta,ordinary,collectables,rating,integrity,gp,rate,kind:rate===null?null:ordinary?'ordinary':'collectable'};
}

 // I64: source identity only, no unsupported numerical score bands.
 const collectI64Rows={"373":{"identity":["sinus-ardorum","MIN","Water Filter Materials",2,5226,600,null,120,140,"0",[[0,65,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,100,0,0,0,0,6,[]]]],"revision":1056260,"items":["Lunar Copper Sand"]},"380":{"identity":["sinus-ardorum","MIN","Fine-grade Processing Materials",3,5221,600,null,130,150,"0",[[0,72,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,100,0,0,0,0,7,[]]]],"revision":1056267,"items":["Lunar Gold Sand"]},"390":{"identity":["sinus-ardorum","MIN","EX: Precise Lunar Nadir Survey",5,5234,600,null,900,1100,"0",[[0,82,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,800,0,0,41307,2,11,[]]]],"revision":1004613,"items":["Lunar Limonite"]},"397":{"identity":["sinus-ardorum","MIN","EX+: High-grade Energization Materials III",6,5232,180,396,900,1200,"0",[[0,89,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,800,0,0,41307,2,9,[]]]],"revision":1004758,"items":["Lunar Gold Sand"]},"402":{"identity":["sinus-ardorum","MIN","EX: Fine-grade Air Filter Materials II",5,5223,600,400,900,1100,"0",[[0,94,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,800,0,0,41307,2,10,[]]]],"revision":1004657,"items":["Lunar Durium Sand"]},"418":{"identity":["sinus-ardorum","BTN","Water Filter Materials",2,5227,600,null,120,140,"0",[[0,110,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,100,0,0,0,0,17,[]]]],"revision":1056281,"items":["Red Mycophlox Mucilage"]},"425":{"identity":["sinus-ardorum","BTN","Fine-grade Processing Materials",3,5222,600,null,130,150,"0",[[0,117,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,100,0,0,0,0,18,[]]]],"revision":1056288,"items":["Blue Mycophlox Mucilage"]},"435":{"identity":["sinus-ardorum","BTN","EX: Precise Lunar Nadir Survey",5,5236,600,null,900,1100,"0",[[0,127,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,800,0,0,41307,2,22,[]]]],"revision":1004623,"items":["Lunar Shallot"]},"447":{"identity":["sinus-ardorum","BTN","EX: Fine-grade Air Filter Materials II",5,5233,600,445,900,1100,"0",[[0,139,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,800,0,0,41307,2,21,[]]]],"revision":1004658,"items":["Green Fungus"]},"1279":{"identity":["oizys","MIN","Oizys Alumen Procurement",4,5422,600,null,600,700,"0",[[0,1128,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,500,0,0,41307,2,121,[]]]],"revision":1196799,"items":["Oizys Alumen"]},"1307":{"identity":["oizys","BTN","Crooked Cedar Root Procurement",4,5409,600,null,600,700,"0",[[0,1156,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,500,0,0,41307,2,132,[]]]],"revision":1197792,"items":["Crooked Cedar Vine"]},"1609":{"identity":["auxesia","MIN","Tricolored Onionroot Ore Procurement",4,5556,600,null,600,700,"0",[[0,1752,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,500,0,0,41307,2,153,[]]]],"revision":1334756,"items":["Tricolored Onionroot Ore"]},"1637":{"identity":["auxesia","BTN","Rainbow Copycube Flowers Procurement",4,5560,600,null,600,700,"0",[[0,1786,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,500,0,0,41307,2,166,[]]]],"revision":1334772,"items":["Rainbow Copycube Flowers"]}};
 // I78: exact evaluated-item identities from the retained pinned evaluation audit.
 const collectI78Targets={"373":[370,48652],"380":[373,48657],"390":[379,48671],"397":[399,48658],"402":[403,48665],"418":[387,48692],"425":[390,48696],"435":[396,48720],"447":[417,48712],"1279":[911,50377],"1307":[923,50400],"1609":[1192,52058],"1637":[1207,52080]};
 const mixedI64Ids=[389,392,404,434,437,449,917,922,959,964];
 function collectI64Model(m){
   const r=collectI64Rows[m?.id];
   if(r){
     try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(r.identity))return null;}catch{return null;}
     const [ref,id]=collectI78Targets[m.id];
     if(m.objectives[0].raw.Unknown10!==ref)return null;
     return {revision:r.revision,items:[...r.items],kind:'collectability',targets:{collectable:{id,name:r.items[0],collectable:true}},evaluationRef:ref,ordinaryPoints:null,ordinaryItem:null};
   }
   if(!mixedI64Ids.includes(m?.id))return null;
   const v=mixedLandModel(m);
   return v?{revision:v.revision,items:[...v.items],kind:'mixed',targets:v.targets,ordinaryPoints:v.ordinaryPoints,ordinaryItem:v.ordinaryItem,...(v.reportedCollect?{reportedCollect:v.reportedCollect}:{})}:null;
 }
 // A historical batch never establishes a new score tier. Repeat only its exact
 // composition as a conditional scenario, not an inferred per-item conversion.
 function collectI64Compare(m,records,live){
   const model=collectI64Model(m);
   if(!model||!Array.isArray(records)||records.length>2||!live||!['bronze','silver','gold'].includes(live.medal))throw Error('No matching mission or medal');
   const threshold=live.medal==='bronze'?m.objectives[0].raw.BronzeScore:m[live.medal];
   if(!integer(threshold)||!threshold)throw Error('No known medal threshold');
   const score=observedWhole(live.score,1e9),seconds=observedWhole(live.seconds,m.timeLimitSec),gp=observedWhole(live.gp,99999),reserve=observedWhole(live.reserve,99999);
   const gap=Math.max(0,threshold-score),spendable=Math.max(0,gp-reserve);
   const batches=records.map(v=>{
     if(!v||!['ordinary','collectable','mixed'].includes(v.kind)||model.kind==='collectability'&&v.kind!=='collectable'||typeof v.isolated!=='boolean'||typeof v.sameRating!=='boolean'||typeof v.modified!=='boolean'||typeof v.repeat!=='boolean')throw Error('Confirm observation conditions');
     const before=observedWhole(v.before,1e9),after=observedWhole(v.after,1e9),ordinary=observedWhole(v.ordinary,9999),collectables=observedWhole(v.collectables,99),integrity=observedWhole(v.integrity,99),cost=observedWhole(v.gp,99999);
     const rating=v.rating===''||v.rating==null?null:observedWhole(v.rating,1000);
     if(after<before||!integrity||collectables>integrity||v.kind==='ordinary'&&(!ordinary||collectables||rating!==null)||v.kind==='collectable'&&(ordinary||!collectables)||v.kind==='mixed'&&(!ordinary||!collectables))throw Error('Invalid batch counts or rating');
     const item=typeof v.item==='string'?v.item.trim():'';
     const delta=after-before, count=ordinary+collectables;
     const wrongRole=model.kind==='mixed'&&v.kind!=='mixed'&&model.items.includes(item)&&item!==model.targets[v.kind].name;
     const attributable=v.isolated&&!v.modified&&!wrongRole&&v.kind!=='mixed'&&model.items.includes(item)&&(v.kind==='ordinary'||v.sameRating&&rating!==null);
     const reported=model.reportedCollect;
     const sourceConflict=wrongRole||attributable&&(item===model.ordinaryItem&&model.ordinaryPoints!==null&&(v.kind!=='ordinary'||delta!==ordinary*model.ordinaryPoints)||!!reported&&item===reported.item&&(v.kind!=='collectable'||rating===reported.rating&&delta!==collectables*reported.points));
     const key=attributable?JSON.stringify([v.kind,item,rating,ordinary,collectables]):null;
     return {kind:v.kind,item,before,after,delta,ordinary,collectables,rating,integrity,cost,average:attributable?delta/count:null,sourceConflict,key,repeat:v.repeat};
   });
   const [a,b]=batches;
   const duplicate=!!(a&&b&&a.key!==null&&a.key===b.key&&a.before===b.before&&a.after===b.after);
   const comparable=!!(a&&b&&a.key!==null&&b.key!==null&&a.kind===b.kind&&a.item===b.item&&a.rating===b.rating);
   const conflict=batches.some(x=>x.sourceConflict)||!!(comparable&&a.delta*(b.ordinary+b.collectables)!==b.delta*(a.ordinary+a.collectables));
   const next=batches.map(x=>!conflict&&!duplicate&&gap&&seconds&&x.key!==null&&x.repeat&&x.cost<=spendable?{points:x.delta,remaining:Math.max(0,gap-x.delta)}:null);
   return {gap,spendable,batches,duplicate,conflict,next};
 }


 // Match an existing live-node option only to an identical observed outcome.
 // No use of a batch mean as a numerical conversion for a different count.
 function collectI64ActionMatches(m,records,live,node,collectItem){
   const x=collectI64Compare(m,records,live),model=collectI64Model(m);
   if(x.conflict||x.duplicate||!x.gap||!live.seconds)return [];
   const isMixed=model.kind==='mixed';
   const current={...node,score:live.score,seconds:live.seconds,gp:live.gp,reserve:live.reserve};
   if(isMixed&&node.collect&&node.collectItem!==collectItem)return [];
   // Manual confirmation, not a game-side ID read.
   if(!isMixed&&collectItem!==String(model.targets.collectable.id))return [];
   const plan=isMixed?mixedLandDecision(m,current):collectAppraisalDecision(m,current);
   if(plan.conflict)return [];
   const matches=[];
   for(const opt of plan.options){
     const kind=isMixed?opt.kind:'collectable';
     const rating=kind==='ordinary'?null:isMixed?opt.rating:opt.low===opt.high?opt.low:undefined;
     if(rating===undefined)continue;
     const item=kind==='ordinary'?node.ordinaryItem:isMixed?collectItem:model.items[0];
     for(const [i,b] of x.batches.entries()){
       if(b.key===null||!b.repeat||b.kind!==kind||b.item!==item||b.rating!==rating||b.ordinary+b.collectables!==opt.count||opt.conditionalPoints!=null&&opt.conditionalPoints!==b.delta)continue;
       // An observation describes the result, not the chosen action's availability or cost.
       // Those are already bounded by the live plan. No chance-weighted historical prediction.
       matches.push({observation:i,name:opt.name,cost:opt.cost,count:opt.count,rating,points:b.delta,remaining:Math.max(0,x.gap-b.delta)});
     }
   }
   return matches;
 }

function mixedLandDecision(m,l){
  const model=mixedLandModel(m);if(!model||!l||typeof l!=='object')throw Error('No matching single mixed objective');
  const score=observedWhole(l.score,1e9),seconds=observedWhole(l.seconds,m.timeLimitSec),gp=observedWhole(l.gp,99999),reserve=observedWhole(l.reserve,99999);
  const gap=Math.max(0,m.gold-score),spendable=Math.max(0,gp-reserve),options=[];
  for(const k of ['ordinary','collect','bountiful','nodeYield','vision','ordinaryRestore','ordinaryWise','collectRestore','collectWise','duty'])if(typeof l[k]!=='boolean')throw Error('Confirm live action availability');
  const optional=(v,max)=>v==null||v===''?null:observedWhole(v,max);
  const ordinaryInput=optional(l.ordinaryPoints,1e6);
  const known=model.ordinaryPoints!==null&&l.ordinaryItem===model.ordinaryItem?model.ordinaryPoints:null;
  let conflict=known!==null&&ordinaryInput!==null&&known!==ordinaryInput;
  const ordinaryMatches=l.ordinaryItem===model.targets.ordinary.name,collectMatches=l.collectItem===model.targets.collectable.name;
  const roleMismatch=!!(l.ordinary&&!ordinaryMatches||l.collect&&!collectMatches);
  const ordinaryPoints=conflict||!ordinaryMatches?null:known??ordinaryInput;
  const report=model.reportedCollect;
  let collectConflict=false;
  const useReport=!!report&&l.collect&&l.collectItem===report.item;
  const reportedRate=(rating,rate)=>!collectMatches?null:useReport&&rating===report.rating?(collectConflict?null:report.points):rate;
  const add=(name,kind,cost,count,rating,rate,chance,integrity)=>{
    if(cost>spendable||count<1)return;
    const full=rate===null?null:count*rate;
    const expected=full===null||chance===null?null:full*chance/100;
    options.push({name,kind,cost,count,rating,integrity,chance,conditionalPoints:full,expectedPoints:expected,conditionalGap:full===null?null:Math.max(0,gap-full)});
  };
  const min=m.job==='MIN',restore=min?'Solid Reason':'Ageless Words';
  if(l.ordinary){
    const max=observedWhole(l.ordinaryMaximum,99),n=observedWhole(l.ordinaryIntegrity,max),base=observedWhole(l.baseYield,999),chance=observedWhole(l.chance,100),bonus=optional(l.bonus,3);
    if(!max||!base||bonus===0||typeof l.ordinaryItem!=='string'||!l.ordinaryItem.trim())throw Error('Enter ordinary node and item');
    if(gap&&seconds&&n&&chance){
      const emit=(name,cost,count,p=chance,attempts=n)=>add(name,'ordinary',cost,count,null,ordinaryPoints,p,attempts);
      emit('Ordinary gathering',0,n*base);
      if(l.vision&&chance<100)emit(min?'Sharp Vision II':'Field Mastery II',100,n*base,Math.min(100,chance+15));
      if(l.bountiful&&bonus!==null){
        const uses=Math.min(n,Math.floor(spendable/100));
        if(uses)emit(min?'Bountiful Yield II':'Bountiful Harvest II',uses*100,n*base+uses*bonus);
      }
      if(l.nodeYield)emit(min?"King’s Yield II":"Blessed Harvest II",500,n*(base+2));
      if(n<max){
        if(l.ordinaryRestore)emit(restore,300,(n+1)*base,chance,n+1);
        if(l.ordinaryWise)emit('Wise to the World',0,(n+1)*base,chance,n+1);
      }
    }
  }
  if(l.collect){
    const max=observedWhole(l.collectMaximum,99),n=observedWhole(l.collectIntegrity,max),rating=observedWhole(l.rating,1000);
    if(!max)throw Error('Enter maximum collect integrity');
    const enteredNow=optional(l.currentPoints,1e6);
    const previews=[['Scour',0,l.scour,l.scourPoints],['Scrutiny + Scour',200,l.scrutiny,l.scrutinyPoints],['Meticulous',0,l.meticulous,l.meticulousPoints],['Stellar Standard + Brazen',0,l.dutyBrazen,l.dutyPoints]];
    for(const [name,cost,value,points] of previews){
      const v=optional(value,1000),p=optional(points,1e6);
      if(v===null&&p!==null||v!==null&&v<rating)throw Error('Enter valid resulting rating');
      if(name.startsWith('Stellar')&&v!==null&&!l.duty)throw Error('Confirm live duty availability');
    }
    if(l.duty&&m.objectives[0].raw.TemporaryAction!==41307)throw Error('No matching duty action');
    if(useReport){
      collectConflict=[[rating,enteredNow],...previews.map(([, ,v,p])=>[optional(v,1000),optional(p,1e6)])].some(([v,p])=>v===report.rating&&p!==null&&p!==report.points);
      conflict=conflict||collectConflict;
    }
    const now=reportedRate(rating,enteredNow);
    if(gap&&seconds&&n){
      const emit=(name,cost,count,v,p,attempts)=>add(name,'collectable',cost,count,v,p,null,attempts);
      emit('Collect now',0,n,rating,now,n);
      if(n<max){
        if(l.collectRestore)emit(restore+' then Collect',300,n+1,rating,now,n+1);
        if(l.collectWise)emit('Wise to the World then Collect',0,n+1,rating,now,n+1);
      }
      if(n>=2&&rating<1000)for(const [name,cost,value,points] of previews){
        const v=optional(value,1000),p=reportedRate(v,optional(points,1e6));
        if(v===null)continue;
        emit(name+' then Collect'+(name==='Meticulous'?': integrity spent':''),cost,n-1,v,p,n);
        if(name==='Meticulous')emit(name+' then Collect: integrity preserved',cost,n,v,p,n);
      }
    }
  }
  // Arithmetic alternatives only, not a proof of time/GP/node feasibility.
  const reportedGold=report&&!conflict&&!roleMismatch&&seconds?{onlyOrdinary:Math.ceil(gap/model.ordinaryPoints),onlyMaxRating:Math.ceil(gap/report.points),mixedMaxRating:Math.floor(gap/report.points),mixedOrdinary:Math.ceil((gap%report.points)/model.ordinaryPoints)}:null;
  return {gap,spendable,ordinaryPoints,conflict,roleMismatch,mandatoryQuantity:null,options,...(report?{reportedGold}: {})};
}


 // Exact pinned mission identities and separately sourced community medal time cutoffs.
 const reductionDecisionRows={
  "381": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "Stellar Repair Materials",
      3,
      5232,
      600,
      null,
      4400,
      4600,
      "0",
      [
        [
          0,
          73,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          0,
          0,
          9,
          [
            [
              0,
              392,
              48661,
              10
            ]
          ]
        ]
      ]
    ],
    "output": "Moonlit Aethersand",
    "evidence": [
      1056268,
      "Lunar Yellow Quartz",
      440,
      460
    ]
  },
  "388": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "EX: Alchemical Refinement Materials",
      5,
      5220,
      600,
      null,
      1750,
      1950,
      "0",
      [
        [
          0,
          80,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          2,
          [
            [
              0,
              370,
              48639,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Ardorum Aethersand",
    "evidence": null
  },
  "391": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "EX+: Rare Material Extraction",
      6,
      5221,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          83,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          7,
          [
            [
              0,
              392,
              48661,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Moonlit Aethersand",
    "evidence": [
      1017748,
      "Lunar Yellow Quartz",
      90,
      130
    ]
  },
  "399": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "EX+: Fine-grade Water Filter Materials II",
      6,
      5234,
      180,
      398,
      1750,
      2100,
      "0",
      [
        [
          0,
          91,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          11,
          [
            [
              0,
              404,
              48673,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Moonfall Aethersand",
    "evidence": null
  },
  "403": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "EX+: Folkloric Materials I",
      6,
      5223,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          95,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          10,
          [
            [
              0,
              400,
              48669,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Moonblue Aethersand",
    "evidence": [
      1007084,
      "Lunar Blue Quartz",
      90,
      130
    ]
  },
  "405": {
    "identity": [
      "sinus-ardorum",
      "MIN",
      "EX+: Folkloric Materials III",
      6,
      5223,
      180,
      404,
      1800,
      2250,
      "0",
      [
        [
          0,
          97,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          10,
          [
            [
              0,
              400,
              48669,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Moonblue Aethersand",
    "evidence": [
      1007078,
      "Lunar Blue Quartz",
      null,
      null
    ]
  },
  "426": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "Stellar Repair Materials",
      3,
      5222,
      600,
      null,
      4400,
      4600,
      "0",
      [
        [
          0,
          118,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          0,
          0,
          20,
          [
            [
              0,
              440,
              48709,
              10
            ]
          ]
        ]
      ]
    ],
    "output": "Moonglory Glioaether",
    "evidence": [
      1056289,
      "Moonglory Mycelium",
      440,
      460
    ]
  },
  "433": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "EX: Alchemical Refinement Materials",
      5,
      5220,
      600,
      null,
      1750,
      1950,
      "0",
      [
        [
          0,
          125,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          13,
          [
            [
              0,
              408,
              48677,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Goldeye Nectar",
    "evidence": null
  },
  "436": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "EX+: Rare Material Extraction",
      6,
      5222,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          128,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          18,
          [
            [
              0,
              431,
              48700,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Blue Mycelium Glioaether",
    "evidence": [
      1017741,
      "Blue Mycophlox Mycelium",
      90,
      130
    ]
  },
  "444": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "EX+: Fine-grade Water Filter Materials II",
      6,
      5236,
      180,
      443,
      1750,
      2100,
      "0",
      [
        [
          0,
          136,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          22,
          [
            [
              0,
              453,
              48722,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Mycophos Glioaether",
    "evidence": null
  },
  "448": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "EX+: Folkloric Materials I",
      6,
      5233,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          140,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          21,
          [
            [
              0,
              447,
              48716,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Red Fungal Glioaether",
    "evidence": [
      1007083,
      "Red Fungus",
      90,
      130
    ]
  },
  "450": {
    "identity": [
      "sinus-ardorum",
      "BTN",
      "EX+: Folkloric Materials III",
      6,
      5233,
      180,
      449,
      1800,
      2250,
      "0",
      [
        [
          0,
          142,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          21,
          [
            [
              0,
              450,
              48719,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Lilac Fungal Glioaether",
    "evidence": [
      1007076,
      "Lilac Fungus",
      null,
      null
    ]
  },
  "891": {
    "identity": [
      "phaenna",
      "MIN",
      "EX+: Rare Material Extraction",
      6,
      5303,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          595,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          52,
          [
            [
              0,
              1137,
              47380,
              45
            ]
          ]
        ]
      ]
    ],
    "output": "Gold Vitrisand",
    "evidence": [
      1025137,
      "Phainosilicate",
      90,
      130
    ]
  },
  "909": {
    "identity": [
      "phaenna",
      "MIN",
      "EX: Alchemical Refinement Materials",
      5,
      5306,
      600,
      null,
      1350,
      1600,
      "0",
      [
        [
          0,
          613,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          56,
          [
            [
              0,
              1138,
              47381,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Ironquartz Sand",
    "evidence": null
  },
  "918": {
    "identity": [
      "phaenna",
      "MIN",
      "EX: Reflective Materials",
      5,
      5317,
      600,
      910,
      3700,
      4100,
      "0",
      [
        [
          0,
          622,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          59,
          [
            [
              0,
              1139,
              47382,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Mirrorglass Sand",
    "evidence": [
      1025144,
      "Mirrorglass",
      370,
      410
    ]
  },
  "920": {
    "identity": [
      "phaenna",
      "MIN",
      "EX+: Fine-grade Heat-resistant Materials",
      6,
      5308,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          624,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          60,
          [
            [
              0,
              1140,
              47383,
              45
            ]
          ]
        ]
      ]
    ],
    "output": "Aether Potash",
    "evidence": [
      1053821,
      "Pyrophainite",
      90,
      130
    ]
  },
  "921": {
    "identity": [
      "phaenna",
      "MIN",
      "EX+: Optical Noise Reduction Research",
      6,
      5308,
      180,
      920,
      2000,
      2500,
      "0",
      [
        [
          0,
          625,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          60,
          [
            [
              0,
              1140,
              47383,
              30
            ]
          ]
        ]
      ]
    ],
    "output": "Aether Potash",
    "evidence": null
  },
  "933": {
    "identity": [
      "phaenna",
      "BTN",
      "EX+: Rare Material Extraction",
      6,
      5310,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          637,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          63,
          [
            [
              0,
              1168,
              47411,
              45
            ]
          ]
        ]
      ]
    ],
    "output": "Helixseed",
    "evidence": [
      1025181,
      "Helixfruit",
      90,
      130
    ]
  },
  "951": {
    "identity": [
      "phaenna",
      "BTN",
      "EX: Alchemical Refinement Materials",
      5,
      5306,
      600,
      null,
      1350,
      1600,
      "0",
      [
        [
          0,
          655,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          67,
          [
            [
              0,
              1169,
              47412,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Spongos Glioaether",
    "evidence": null
  },
  "960": {
    "identity": [
      "phaenna",
      "BTN",
      "EX: Hyper-aetheroconductivity Research",
      5,
      5307,
      600,
      952,
      3700,
      4100,
      "0",
      [
        [
          0,
          664,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          70,
          [
            [
              0,
              1170,
              47413,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Dried Spongos Ether",
    "evidence": [
      1025187,
      "Yellow Phainospongos",
      370,
      410
    ]
  },
  "962": {
    "identity": [
      "phaenna",
      "BTN",
      "EX+: Fine-grade Heat-resistant Materials",
      6,
      5308,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          666,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          71,
          [
            [
              0,
              1171,
              47414,
              45
            ]
          ]
        ]
      ]
    ],
    "output": "Ventweed Ash",
    "evidence": [
      1053813,
      "Scorched Ventweed",
      90,
      130
    ]
  },
  "963": {
    "identity": [
      "phaenna",
      "BTN",
      "EX+: Optical Noise Reduction Research",
      6,
      5308,
      180,
      962,
      2000,
      2500,
      "0",
      [
        [
          0,
          667,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          71,
          [
            [
              0,
              1171,
              47414,
              30
            ]
          ]
        ]
      ]
    ],
    "output": "Ventweed Ash",
    "evidence": null
  },
  "1281": {
    "identity": [
      "oizys",
      "MIN",
      "Multi-purpose Reductions",
      4,
      5412,
      600,
      null,
      3700,
      4100,
      "0",
      [
        [
          0,
          1130,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          124,
          [
            [
              0,
              1475,
              50382,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Oizys Jasper",
    "evidence": [
      1330237,
      "Raw Oizys Jasper",
      370,
      410
    ]
  },
  "1282": {
    "identity": [
      "oizys",
      "MIN",
      "Oizys Historical Reductions",
      4,
      5409,
      600,
      null,
      1350,
      1600,
      "0",
      [
        [
          0,
          1131,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          123,
          [
            [
              0,
              1474,
              50381,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Gravitosand",
    "evidence": null
  },
  "1287": {
    "identity": [
      "oizys",
      "MIN",
      "EX+: Crucial Initiative Reductions",
      6,
      5409,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          1136,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          123,
          [
            [
              0,
              1474,
              50381,
              45
            ]
          ]
        ]
      ]
    ],
    "output": "Gravitosand",
    "evidence": [
      1196806,
      "Gravitoquartz",
      90,
      130
    ]
  },
  "1309": {
    "identity": [
      "oizys",
      "BTN",
      "Multi-purpose Reductions",
      4,
      5409,
      600,
      null,
      3700,
      4100,
      "0",
      [
        [
          0,
          1158,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          134,
          [
            [
              0,
              1499,
              50404,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Solberyllia Seeds",
    "evidence": [
      1330234,
      "Solberyllia",
      370,
      410
    ]
  },
  "1310": {
    "identity": [
      "oizys",
      "BTN",
      "Oizys Historical Reductions",
      4,
      5409,
      600,
      null,
      1350,
      1600,
      "0",
      [
        [
          0,
          1159,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          134,
          [
            [
              0,
              1499,
              50404,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Solberyllia Seeds",
    "evidence": null
  },
  "1315": {
    "identity": [
      "oizys",
      "BTN",
      "EX+: Rare Alchemical Reductions",
      6,
      5409,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          1164,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          137,
          [
            [
              0,
              1500,
              50405,
              45
            ]
          ]
        ]
      ]
    ],
    "output": "Oizys Agavic Extract",
    "evidence": [
      1197789,
      "Oizys Agavic",
      90,
      130
    ]
  },
  "1611": {
    "identity": [
      "auxesia",
      "MIN",
      "Multi-purpose Reductions",
      4,
      5556,
      600,
      null,
      3700,
      4100,
      "0",
      [
        [
          0,
          1754,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          155,
          [
            [
              0,
              1994,
              52062,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Gold Artichoke Mineral Sand",
    "evidence": [
      1334758,
      "Rare Gold Artichoke Ore",
      370,
      410
    ]
  },
  "1612": {
    "identity": [
      "auxesia",
      "MIN",
      "Precious Metal Reductions",
      4,
      5556,
      600,
      null,
      1350,
      1600,
      "0",
      [
        [
          0,
          1755,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          155,
          [
            [
              0,
              1994,
              52062,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Gold Artichoke Mineral Sand",
    "evidence": null
  },
  "1618": {
    "identity": [
      "auxesia",
      "MIN",
      "EX+: Aether-rich Sample Extraction",
      6,
      5558,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          1761,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          158,
          [
            [
              0,
              1995,
              52063,
              45
            ]
          ]
        ]
      ]
    ],
    "output": "Emeraldstar Aethersand",
    "evidence": [
      1336620,
      "Antumbral Indicolite",
      90,
      130
    ]
  },
  "1639": {
    "identity": [
      "auxesia",
      "BTN",
      "Multi-purpose Reductions",
      4,
      5560,
      600,
      null,
      3700,
      4100,
      "0",
      [
        [
          0,
          1788,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          168,
          [
            [
              0,
              2016,
              52084,
              35
            ]
          ]
        ]
      ]
    ],
    "output": "Hexapuff Seeds",
    "evidence": [
      1334774,
      "Hexapuff Cotton Boll",
      370,
      410
    ]
  },
  "1640": {
    "identity": [
      "auxesia",
      "BTN",
      "Resource Reductions for Research",
      4,
      5560,
      600,
      null,
      1350,
      1600,
      "0",
      [
        [
          0,
          1789,
          112,
          "Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",
          1,
          0,
          0,
          0,
          41307,
          2,
          168,
          [
            [
              0,
              2016,
              52084,
              25
            ]
          ]
        ]
      ]
    ],
    "output": "Hexapuff Seeds",
    "evidence": null
  },
  "1646": {
    "identity": [
      "auxesia",
      "BTN",
      "EX+: Aether-rich Sample Extraction",
      6,
      5558,
      300,
      null,
      900,
      1300,
      "0",
      [
        [
          0,
          1795,
          110,
          "Obtain the specified number of reduced items as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          41307,
          2,
          171,
          [
            [
              0,
              2017,
              52085,
              45
            ]
          ]
        ]
      ]
    ],
    "output": "Indigo Gardenia Glioaether",
    "evidence": [
      1336619,
      "Indigo Gardenia Flower",
      90,
      130
    ]
  }
};
 function reductionDecisionModel(m){
   const r=reductionDecisionRows[m?.id];if(!r)return null;
   try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(r.identity))return null;}catch{return null;}
   const o=m.objectives[0],i=o.items[0],e=r.evidence,prior=observedReductionModel(m);
   return {kind:objectiveKind(o,m.job),required:i.quantity,item:i.item,output:r.output,predecessor:m.previousMission,time:m.timeLimitSec,action:o.raw.TemporaryAction,uses:o.raw.TemporaryActionCount,silver:m.silver,gold:m.gold,revision:e?.[0]??null,input:e?.[1]??null,silverSeconds:e?.[2]??null,goldSeconds:e?.[3]??null,points:prior?.points??null};
 }
// Patch 7.31 historical reports, not a verified distribution or universal reduction law.
const reductionReportedInputs={891:'Phainosilicate',909:'Phaenna Diatomite',920:'Pyrophainite',921:'Pyrophainite',933:'Helixfruit',951:'Blue Phainospongos',962:'Scorched Ventweed',963:'Scorched Ventweed'};
function reductionReportedModel(m){
  if(!Object.hasOwn(reductionReportedInputs,m?.id))return null;
  const v=reductionDecisionModel(m);if(!v||m.planet!=='phaenna'||(v.kind==='timed reduction'&&v.points!==50))return null;
  return {input:reductionReportedInputs[m.id],output:v.output,item:v.item,rating:1000,normal:[2,4],double:8,patch:'7.31',source:'https://jp.finalfantasyxiv.com/lodestone/character/34803420/blog/5657733',required:v.required,points:v.points,kind:v.kind};
}
function reductionReportedPlan(m,b){
  const v=reductionReportedModel(m);if(!v||!b||b.confirmed!==true)throw Error('Confirm exact input and rating 1000');
  const held=observedWhole(b.held,9999),produced=observedWhole(b.produced,99999),score=v.kind==='timed reduction'?observedWhole(b.score,1e9):null;
  const quantityGap=Math.max(0,v.required-produced),scoreGap=score===null?null:Math.max(0,m.gold-score);
  const target=Math.max(quantityGap,scoreGap===null?0:Math.ceil(scoreGap/v.points));
  // Arithmetic on explicit historical scenarios only. No probabilities, bounds or future timing.
  const scenarios=v.normal.map(normal=>{
    const without=held*normal,allDouble=held*v.double;
    return {normal,without,allDouble,doubleNeeded:target>allDouble?null:Math.max(0,Math.ceil((target-without)/(v.double-normal)))};
  });
  return {held,quantityGap,scoreGap,target,scenarios};
}
 // Descriptive observation, not a transferable yield law.
 function reductionObservation(m,b){
   const model=reductionDecisionModel(m);if(!model||!b||typeof b.isolated!=='boolean')throw Error('Invalid reduction observation');
   const n=(k,max)=>observedWhole(b[k],max);
   const inputs=n('inputs',9999),rating=n('rating',1000),outputs=n('outputs',99999),before=n('before',1e9),after=n('after',1e9),gather=n('gather',model.time),reduce=n('reduce',model.time),travel=n('travel',model.time),gp=n('gp',99999),integrity=n('integrity',9999),seconds=gather+reduce+travel;
   if(!inputs||!seconds||seconds>model.time||after<before)throw Error('Invalid batch counts, score or elapsed time');
   const delta=after-before,isolated=b.isolated;
   return {inputs,rating,outputs,delta,seconds,gp,integrity,isolated,outputsPerInput:isolated?outputs/inputs:null,outputsPerMinute:isolated?60*outputs/seconds:null,scorePerOutput:isolated&&model.kind==='timed reduction'&&outputs?delta/outputs:null,scoreConflict:isolated&&model.points!==null&&delta!==outputs*model.points};
 }
 // Explicit hypothetical inputs. Disjoint wall-clock phases; no inferred yield.
 function reductionScenario(m,l){
   const model=reductionDecisionModel(m);if(!model||!l||typeof l.available!=='boolean')throw Error('Invalid reduction scenario');
   const n=(k,max)=>observedWhole(l[k],max);
   const seconds=n('seconds',model.time),reserveTime=n('reserveTime',model.time),score=n('score',1e9),produced=n('produced',99999),gp=n('gp',99999),reserve=n('reserve',99999);
   const inputs=n('inputs',9999),rating=n('rating',1000),outputs=n('outputs',99999),cost=n('cost',99999),integrity=n('integrity',9999),remaining=n('remaining',9999),gather=n('gather',model.time),reduce=n('reduce',model.time),travel=n('travel',model.time);
   const duration=gather+reduce+travel,after=seconds-duration-reserveTime;
   if(!duration||(!inputs&&outputs))throw Error('Invalid hypothetical batch');
   const feasible=l.available&&gp>=reserve&&cost<=gp-reserve&&integrity<=remaining&&after>=0;
   const quantityGap=Math.max(0,model.required-produced),remainingQuantity=Math.max(0,quantityGap-outputs);
   const scoreGap=model.kind==='timed reduction'?Math.max(0,model.gold-score):null;
   const remainingScore=scoreGap!==null&&model.points!==null?Math.max(0,scoreGap-outputs*model.points):null;
   return {feasible,duration,secondsAfter:after,quantityGap,remainingQuantity,scoreGap,remainingScore,
     goldTime:model.goldSeconds===null?null:after>=model.goldSeconds,silverTime:model.silverSeconds===null?null:after>=model.silverSeconds,
     inputs,rating,outputs,cost,integrity};
 }

function observedReductionModel(m){
  const r=reductionRows[m?.id];if(!matchesObservation(m,r,'timed reduction',r?.[12]??600))return null;
  const items=m.objectives[0].items,i=items[0];
  if(items.length!==1||i.slot!==0||i.info!==r[10]||i.item!==r[11]||i.quantity!==(r[13]??25))return null;
  return {item:r[9],itemId:r[11],required:r[13]??25,points:50,wikiRevision:r[8]};
}
function observedReductionPlan(m,score,produced){
  const model=observedReductionModel(m);if(!model)throw Error('No matching reduction observation');
  score=observedWhole(score);produced=observedWhole(produced);
  const gap=Math.max(0,m.gold-score),quantityGap=Math.max(0,model.required-produced),scoreItems=Math.ceil(gap/model.points);
  return {gap,quantityGap,scoreItems,additional:Math.max(quantityGap,scoreItems)};
}
// Independently documented objective, thresholds, time and supplied bait (where
// limited). No fixed points-per-fish, size formula, collectability or yield table.
// Player inputs are scenario assumptions, never community or project measurements.
const progressRows={
  388:['sinus-ardorum','MIN','EX: Alchemical Refinement Materials',5,80,0,1750,1950,1017758,'timed reduction',600,5220,null,370,48639],
  399:['sinus-ardorum','MIN','EX+: Fine-grade Water Filter Materials II',6,91,0,1750,2100,1007082,'timed reduction',180,5234,null,404,48673],
  444:['sinus-ardorum','BTN','EX+: Fine-grade Water Filter Materials II',6,136,0,1750,2100,1007081,'timed reduction',180,5236,null,453,48722],
  1308:['oizys','BTN','Fibrous Gravitational Stabilizers',4,1157,990,1130,1370,1197804,'quantity and collectability',600,5409],
  1638:['auxesia','BTN','Conductive Fiber Procurement',4,1787,990,1130,1370,1334773,'quantity and collectability',600,5560],
  980:['phaenna','FSH','Arthrolure Field Test',3,684,400,1600,2000,1056569,'fish collectability limited bait',1800,5291,12],
  995:['phaenna','FSH','EX+: Stardust Bait Test',6,699,3680,4880,5680,1025225,'fish collectability limited bait',360,5289,10],
  1001:['phaenna','FSH','Lower Soda-lime Float Distribution Survey',4,705,400,1600,2000,1025226,'fish collectability limited bait',1800,5292,10],
  987:['phaenna','FSH','Stardust Bait Test',4,691,600,2400,3000,1025216,'fish collectability limited bait',1800,5287,15],
  1280:['oizys','MIN','Mineral Gravitational Stabilizers',4,1129,990,1130,1370,1196800,'quantity and collectability',600,5422],
  1610:['auxesia','MIN','Conductive Ore Procurement',4,1753,990,1130,1370,1334757,'quantity and collectability',600,5556],
  1282:['oizys','MIN','Oizys Historical Reductions',4,1131,0,1350,1600,1196801,'timed reduction',600,5409,null,1474,50381],
  1612:['auxesia','MIN','Precious Metal Reductions',4,1755,0,1350,1600,1334759,'timed reduction',600,5556,null,1994,52062],
  1310:['oizys','BTN','Oizys Historical Reductions',4,1159,0,1350,1600,1198968,'timed reduction',600,5409,null,1499,50404],
  1640:['auxesia','BTN','Resource Reductions for Research',4,1789,0,1350,1600,1334775,'timed reduction',600,5560,null,2016,52084],
  1322:['oizys','FSH','Foregone Oasis Environmental Survey',1,1395,300,1200,1500,1196777,'fish quantity and size',1800,5425],
  1652:['auxesia','FSH','Timberpond Environmental Survey',1,1807,300,1200,1500,1334250,'fish quantity and size',1800,5537],
  1324:['oizys','FSH','Large Aquatic Life-form Distribution Survey',2,1397,1570,2040,3690,1196779,'largest fish limited bait',1800,5425,5],
  1654:['auxesia','FSH','Large Aquatic Specimen Distribution Survey',2,1809,1570,2040,3690,1334251,'largest fish limited bait',1800,5537,5],
  1325:['oizys','FSH','Oizys Bait Suitability Testing',2,1398,0,3000,4000,1196782,'fish variety limited bait',1800,5426,20],
  1655:['auxesia','FSH','Auxesia Bait Suitability Testing',2,1810,0,3000,4000,1334255,'fish variety limited bait',1800,5538,20],
  1327:['oizys','FSH','Valuable Plains Specimens',2,1400,1000,1200,2750,1196781,'fish collectability',1800,5426],
  1657:['auxesia','FSH','Valuable Southern-central Specimens',2,1812,1000,1200,2750,1334256,'fish collectability',1800,5538]
};
function missionProgressModel(m){
  const r=progressRows[m?.id];
  if(!matchesObservation(m,r,r?.[9],r?.[10])||m.placeNameId!==r[11])return null;
  const o=m.objectives[0],kind=r[9],i=o.items[0],reduction=kind==='timed reduction',variety=kind==='fish variety limited bait';
  if(reduction?o.items.length!==1||i.slot!==0||i.info!==r[13]||i.item!==r[14]||i.quantity!==25:o.items.length!==0)return null;
  if(o.raw.RequiredFishVariety!==(variety?2:0)||o.raw.RequiredFishQuantity!==0)return null;
  return {kind,revision:r[8],time:r[10],gold:r[7],bait:r[12]??null,requiredVariety:variety?2:null,requiredOutput:reduction?25:null,itemId:reduction?r[14]:null,
    additiveScenario:['fish quantity and size','fish collectability','fish collectability limited bait','quantity and collectability'].includes(kind)};
}
// Remaining score and time are arithmetic; optional batch increment is entered by
// the player. Never add scores for largest-fish or variety objectives.
function missionProgressPlan(m,score,seconds,extra){
  const model=missionProgressModel(m);if(!model)throw Error('No matching mission progress model');
  score=observedWhole(score);seconds=observedWhole(seconds,model.time);
  if(!extra||typeof extra!=='object'||Array.isArray(extra))throw Error('Invalid scenario');
  const allowed=['bait','variety','outputs','batchPoints'];
  if(Object.keys(extra).some(k=>!allowed.includes(k)))throw Error('Unknown scenario field');
  const gap=Math.max(0,model.gold-score);
  const get=(key,max,enabled)=>{if(!enabled){if(Object.hasOwn(extra,key))throw Error('Unsupported scenario field');return null;}return observedWhole(extra[key],max);};
  const bait=get('bait',model.bait,model.bait!==null),variety=get('variety',Number.MAX_SAFE_INTEGER,model.requiredVariety!==null),
    outputs=get('outputs',Number.MAX_SAFE_INTEGER,model.requiredOutput!==null);
  let batches=null;
  if(Object.hasOwn(extra,'batchPoints')){
    if(!model.additiveScenario)throw Error('Batch score is unsupported');
    const p=observedWhole(extra.batchPoints);if(!p)throw Error('Batch score must be positive');batches=Math.ceil(gap/p);
  }
  const quantityGap=outputs===null?null:Math.max(0,model.requiredOutput-outputs);
  return {gap,seconds,bait,varietyGap:variety===null?null:Math.max(0,model.requiredVariety-variety),quantityGap,batches,
    pointsPerMinute:seconds===0||(!model.additiveScenario&&model.requiredOutput===null)?null:Math.ceil(gap*6000/seconds)/100,
    outputsPerMinute:seconds===0||quantityGap===null?null:Math.ceil(quantityGap*6000/seconds)/100};
}
// Player-observed batch arithmetic, not a collectability-to-yield model.
function reductionBatchPlan(m,score,produced,inputs,outputs){
  const numerical=observedReductionModel(m),manual=missionProgressModel(m);
  if(!numerical&&manual?.requiredOutput==null)throw Error('No matching reduction mission');
  score=observedWhole(score);produced=observedWhole(produced);
  inputs=observedWhole(inputs,9999);outputs=observedWhole(outputs,9999);
  if(!inputs||!outputs)throw Error('A comparable batch must have positive inputs and outputs');
  if(outputs>produced)throw Error('Observed batch outputs must be included in the current output total');
  if(numerical&&score<outputs*numerical.points)throw Error('Current score must include the reported score from the observed batch');
  const target=numerical?observedReductionPlan(m,score,produced).additional:Math.max(0,manual.requiredOutput-produced);
  const batches=Math.ceil(target/outputs);
  return {target,batches,inputsNeeded:batches*inputs,includesScore:Boolean(numerical)};
}
// Community observations: exact mission and exact named source spot pool.
// Separate from the manual planners, which remain available for live score tracking.
const fishScoreRows={
  980:{identity:['phaenna','FSH','Arthrolure Field Test',3,684,400,1600,2000],place:5291,spot:10123,kind:'fish collectability limited bait',fish:[[47490,'White Starburst',[0,0],[0,0],'!',null,null,'7-9s'],[47491,'Skippingway',[0,0],[0,0],'!!',null,null,'~9s'],[47492,'Glass Coral',[0,0],[0,0],'!',null,null,'12-14s'],[47493,'Sun-purpled Tapestry',[400,500],[1000,1200],'!!',null,null,'14-22s'],[47494,'Lime Impesctor',[1000,1000],[2000,2120],'!!!',null,null,'16 - 27s',true]],bait:'Freshwater Arthrolure',evidence:"Fisherman's Horizon, Phaenna, Western Soda-lime Tributary B5:M11; wiki revision 1056569",mode:'range'},
  982:{identity:['phaenna','FSH','Saltpeter Shore Sunken Resources',3,686,800,1500,2500],place:5293,spot:10125,kind:'fish collectability',fish:[[47500,'Untitled Work No. 288',null,null,'!',null,null,'11 - 14s'],[47501,'Desertingway',null,null,'!',null,null,'~20s'],[47502,'Goldflake Sandfish',null,null,'!!',null,null,null],[47503,'Sandglass Glob',null,null,'!',null,null,'13 - 18s'],[47504,'Prismatic Moraine',[40,400],[1500,1600],'!!',null,null,'16 - 26s',true]],bait:'Dunefishing Arthrolure',evidence:"Fisherman's Horizon, Phaenna, The Prismatic Pull B5:M11; wiki revision 1056571",mode:'range'},
  995:{identity:['phaenna','FSH','EX+: Stardust Bait Test',6,699,3680,4880,5680],time:360,place:5289,spot:10139,kind:'fish collectability limited bait',fish:[[47638,'Frosted Shell',[0,0],[0,0],'!',null,null,'6 - 11s'],[47639,'Untitled Work No. 98',[0,0],[0,0],'!!',null,null,'8 - 13s'],[47640,'Pendantfish',[0,0],[0,0],'!',null,null,'8 - 14s'],[47641,'Amethyst Bijou',[0,0],[0,0],'!!',null,null,'11 - 18s'],[47642,'Frothfish',[640,640],[800,1760],'!!',1,1,'16 - 27s',true],[47643,'Soda-blue Impesctor',[800,800],[1000,2200],'!!!',1,1,'14 - 24s',true]],bait:'Blue Stardust',evidence:"Fisherman's Horizon, Phaenna, Upper Soda-lime Float B12:M19; wiki revision 1025225",mode:'range'},
  1000:{identity:['phaenna','FSH','EX: Elemental-esque River Specimens',5,704,3000,12000,15000],place:5292,spot:10144,kind:'fish quantity and size',fish:[[47614,'Kissing Counterfeit',100,200,'!',null,null,'~9s'],[47615,'Soda-lime Sunrise',100,200,'!!',2,3,'~7s'],[47616,'Navy Coelacanths',200,400,'!!',2,3,'14-16s'],[47617,'Filigree Floret',50,100,'!',null,null,'18-21s'],[47618,'Soda Mocktail',500,1000,'!!',2,3,'16-20s',true],[47619,'Bubbling Impesctor',1500,3000,'!',3,5,'18-21s',true]],bait:'Blue Stardust',evidence:"Fisherman's Horizon, Phaenna, Lower Soda-lime Float B20:M27; wiki revision 1108613 (7.38 pool change; pinned plural Navy Coelacanths)",mode:'quantity'},
  987:{identity:['phaenna','FSH','Stardust Bait Test',4,691,600,2400,3000],place:5287,spot:10130,kind:'fish collectability limited bait',fish:[[47525,'Potash Guppish',[0,0],[0,0],'!',2,3,'8 - 13s'],[47526,'Aurora Shell',[0,0],[0,0],'!!',2,3,'10 - 17s'],[47527,'Untitled Work No. 66',[0,0],[0,0],'!',2,3,'12 - 19s'],[47528,'Imitation Engraver',[500,500],[1000,1200],'!!',1,1,'15 - 26s',true],[47529,'Isosceles Pearl',[1000,1000],[2000,2400],'!!',1,1,'18 - 33s',true]],bait:'Blue Stardust',evidence:"Fisherman's Horizon, Phaenna, West Beaconveil B36:M42; wiki revision 1025216",mode:'range'},
  976:{identity:['phaenna','FSH','Vitrified Freshwater Fish',2,680,1000,1200,2750],place:5288,spot:10119,kind:'fish collectability',fish:[[47460,'Pearl Shell',null,null,'!',2,3,'9-11s'],[47461,'Cobalt Bijou',null,null,'!!',2,3,'13-16s'],[47462,'Bony Wraithfish',[20,200],[1000,1100],'!',2,3,'12-19s',true],[47463,'Emeraldback',[30,300],[1200,1300],'!!',2,3,'15-17s',true]],bait:'Cosmic Crane Fly',evidence:"Fisherman's Horizon, Phaenna, Opalescent Crossing B17:M22; wiki revision 1056565",mode:'range'},
  476:{identity:['sinus-ardorum','FSH','Fine-grade Aquatic Processing Materials',4,33,5000,10000,15000],place:5210,spot:10068,kind:'fish collectability',fish:[[45799,'Moonrock Candy',[0,0],[0,0],'!',1,1,'6 - 10s'],[45800,'Moongill',[0,0],[0,0],'!!',1,1,'7 - 13s'],[45801,'Darkside Bass',[0,0],[0,0],'!!',1,1,'14 - 16s'],[45802,'Lunar Turtle',[0,0],[0,0],'!!',1,1,'17 - 21s'],[45803,'Dark Crowntail Betta',[1250,1250],[2500,2900],'!',1,1,'24 - 29s',false]],bait:'Stellar Salmon Roe',evidence:"Fisherman's Horizon, Sinus Ardorum, Hollow Harbor B28:M34; wiki revision 1025078",mode:'range'},
  1336:{identity:['oizys','FSH','Moros Well Environmental Survey',4,1409,800,3000,3800],place:5429,spot:10179,kind:'fish quantity and size',fish:[[50158,'Moros Scorpion',50,100,'!',null,null,'7 - 14'],[50159,'Moros Crab',100,200,'!',null,null,'13 - 15'],[50160,'Sky Sniffer',150,300,'!!',null,null,'12 - 20'],[50161,'Unmoored Submariner',400,800,'!',null,null,'17 - 20'],[50162,'Moros Horned Viper',600,1200,'!!!',2,3,'17 - 23']],bait:'Pseudocreeper',evidence:"Fisherman's Horizon, Oizys, The Moros Well B5:M11; wiki revision 1196795",mode:'quantity'},
  1346:{identity:['oizys','FSH','EX+: Voyager Relic Survey II',6,1419,10000,22500,35000],time:720,place:5429,spot:10189,kind:'fish collectability',fish:[[50214,'Moros Scorpion',null,null,'!',null,null,'11-12'],[50215,'Pseudomonkfish',null,null,'!!',null,null,'~14'],[50216,'Pseudogecko',null,null,'!',null,null,'14-17'],[50217,'Molten Lamprey',null,null,'!!',null,null,'20-24'],[50218,'Oizyhelix',null,null,'!',null,null,'18-25'],[50219,'Reliqued Vessel',[2500,2500],[5000,6000],'!',null,null,'18-24',false]],bait:'Dunefishing Arthrolure',evidence:"Fisherman's Horizon, Oizys, The Moros Well B28:M35; wiki revision 1211263 (Identical Cast restriction)",mode:'range'},
  1004:{"identity":["phaenna","FSH","EX+: Elemental-esque Saltpeter Shore Specimens",6,708,13000,23000,43000],"time":360,"place":5293,"spot":10150,"kind":"fish quantity and size","fish":[[47668,"Untitled Work No. 288",100,200,"!",null,null,"8 - 14s"],[47669,"Desertingway",100,200,"!",2,null,"9 - 14s"],[47670,"Mosaic Bricklayer",300,600,"!!",2,null,"9 - 13s"],[47671,"Sandglass Slasher",100,200,"!!!",2,null,"17 - 20s"],[47672,"Garbled Gar",1000,2000,"!!",null,null,"14.5 - 17s"],[47673,"Sandwyrm",5000,10000,"!!!",1,1,"17 - 19s",false]],"bait":"Gold Stardust","evidence":"Fisherman's Horizon, Phaenna, The Prismatic Pull B34:M41; wiki revision 1053844","mode":"quantity"},
  1666:{"identity":["auxesia","FSH","Emerald Springs Environmental Survey",4,1821,500,2000,2500],"place":5539,"spot":10217,"kind":"fish quantity and size","fish":[[52164,"Mossy Globule",50,100,"!",2,3,"9-15"],[52165,"Mossy Spongescale",150,200,"!",2,3,"14-16"],[52166,"Family Netweaver",150,300,"!!",2,3,"16-20"],[52167,"Autumn's Garb",500,800,"!!",2,3,"19-24"],[52168,"Eupseudohedron",700,1400,"!!!",2,3,"19-22",true]],"bait":"Red Cosmomaggots","evidence":"Fisherman's Horizon, Auxesia, Emerald Springs B35:M50; wiki revision 1334261","mode":"quantity"},
  468:{"identity":["sinus-ardorum","FSH","Aetherochemical Creatures",3,25,2400,3800,4500],"place":5211,"spot":10060,"kind":"fish collectability","fish":[[45759,"Lunar Scorpion",[0,0],[0,0],"!",1,1,"9 - 15s"],[45760,"Moonwhip",[0,0],[0,0],"!",1,1,"16 - 21s"],[45761,"Polypus Arsenici",[0,0],[0,0],"!!",1,1,"17 - 24s"],[45762,"Eolactoria",[30,300],[800,900],"!",1,1,"17 - 19s",true],[45763,"Raw Lunar Tourmaline",[40,400],[1500,1600],"!!",1,1,"16 - 27s",true]],"bait":"Aetherochem Arthrolure","evidence":"Fisherman's Horizon, Sinus Ardorum, Palus Arsenici B5:M11; wiki revision 1056307","mode":"range"},
  475:{"identity":["sinus-ardorum","FSH","Precise Water Survey",4,32,5500,7200,7700],"place":5211,"spot":10067,"kind":"fish quantity and size","fish":[[45794,"Lunar Scorpion",null,null,"!",1,1,"9 - 14s"],[45795,"Moonwhip",null,null,"!",1,1,"9 - 16s"],[45796,"Polypus Arsenici",[150,150],[300,300],"!!",1,1,"12 - 19s"],[45797,"Broodingway",[400,400],[800,800],"!",1,1,"21 - 30s"],[45798,"Galactic Haze",[600,600],[1200,1200],"!!",1,1,"18 - 30s"]],"bait":"Cosmic Chimera Worm","evidence":"Fisherman's Horizon, Sinus Ardorum, Palus Arsenici B21:M27; wiki revision 1004718","mode":"range"},
  1001:{"identity":["phaenna","FSH","Lower Soda-lime Float Distribution Survey",4,705,400,1600,2000],"place":5292,"spot":10147,"kind":"fish collectability limited bait","fish":[[47579,"Kissing Counterfeit",[0,0],[0,0],"!",null,null,"9 - 11s"],[47580,"Float Cloud",[0,0],[0,0],"!",null,null,"10 - 11s"],[47581,"Navy Coelacanth",[0,0],[0,0],"!!",null,null,"~17s"],[47582,"Untitled Work No. 345",[200,200],[250,550],"!",1,1,"14 - 15s",true],[47583,"Royal Comet Tail",[360,360],[450,990],"!",1,1,"20 - 22s",true],[47584,"Grim Impesctor",[440,440],[550,1210],"!!!",1,1,"22 - 23s",true]],"bait":"Blue Stardust","evidence":"Fisherman's Horizon, Phaenna, Lower Soda-lime Float B28:M35; wiki revision 1025226","mode":"range"},
  1327:{"identity":["oizys","FSH","Valuable Plains Specimens",2,1400,1000,1200,2750],"place":5426,"spot":10170,"kind":"fish collectability","fish":[[50114,"Inverted Skipper",null,null,"!",2,3,"9 - 13"],[50115,"Site Sleeper",null,null,"!!",2,3,"11-17"],[50116,"Megalith Lithoshell",[20,200],[1000,1100],"!",1,1,"4 - 7",true],[50117,"Megalith Bichir",[30,300],[1200,1300],"!!",1,1,"18 - 21",true]],"bait":"Cosmic Crane Fly","evidence":"Fisherman's Horizon, Oizys, Megalithopolis B23:M28; wiki revision 1196781","mode":"range"},
  1657:{"identity":["auxesia","FSH","Valuable Southern-central Specimens",2,1812,1000,1200,2750],"place":5538,"spot":10208,"kind":"fish collectability","fish":[[52120,"Fishform: Modulight",null,null,"!",2,3,"8-13"],[52121,"New Growth Leaffish",null,null,"!!",2,3,"9-17"],[52122,"Gallivanting Croppie",[20,200],[1000,1090],"!",2,3,"4-6"],[52123,"Nervure Stalk",[30,300],[1200,1300],"!!",2,3,"17-19"]],"bait":"Cosmic Crane Fly","evidence":"Fisherman's Horizon, Auxesia, New Growth Tapwaters B24:M29; wiki revision 1334256","mode":"range"},
  968:{"identity":["phaenna","FSH","Bulk Provision Procurement",1,672,300,1200,1500],"place":5286,"spot":10111,"kind":"fish quantity and size","fish":[[47431,"Macrobrachium Phaennense",50,100,"!",2,3,"9 - 16s"],[47432,"Eelsplorer",150,300,"!!",2,3,"8 - 14s"],[47433,"Lehr Salamander",300,600,"!!",2,3,"9 - 17s",true]],"bait":"Cosmobait Ball","evidence":"Fisherman's Horizon, Phaenna, The Lehr B11:M15; wiki revision 1056557","mode":"quantity"},
  973:{"identity":["phaenna","FSH","Fish Paste Ingredients",2,677,400,1600,2000],"place":5286,"spot":10116,"kind":"fish quantity and size","fish":[[47448,"Macrobrachium Phaennense",50,100,"!",2,3,"8 - 14s"],[47449,"Eelsplorer",100,200,"!!",2,3,"9 - 17s"],[47450,"Cosmocaecilian",200,400,"!!",2,3,"14 - 24s"],[47451,"Lehr Carp",300,600,"!",2,3,"17 - 25s"]],"bait":"Cosmoworm","evidence":"Fisherman's Horizon, Phaenna, The Lehr B23:M28; wiki revision 1056562","mode":"quantity"},
  989:{"identity":["phaenna","FSH","Prismatic Pull Distribution Survey",4,693,800,3200,4000],"place":5293,"spot":10132,"kind":"fish quantity and size","fish":[[47535,"Untitled Work No. 288",50,100,"!",null,null,"9-16s"],[47536,"Desertingway",100,200,"!",2,null,"9-12s"],[47537,"Gold Broochback",150,300,"!!",null,null,"12-18s"],[47538,"Nitric Chelid",400,800,"!",null,null,"~26s"],[47539,"Sunken Kite",600,1200,"!!",2,3,"18-31s",true]],"bait":"Dunefishing Arthrolure","evidence":"Fisherman's Horizon, Phaenna, The Prismatic Pull B19:M25; wiki revision 1025218","mode":"quantity"},
  1328:{"identity":["oizys","FSH","Magnetic Horizon Environmental Survey",3,1401,600,2400,3000],"place":5427,"spot":10171,"kind":"fish quantity and size","fish":[[50118,"Inverted Anchovy",50,100,"!",null,null,"6-12"],[50119,"Inverted Barracuda",100,200,"!!",null,null,"12-17"],[50120,"Geras Crab",150,300,"!",null,null,"23-28"],[50121,"Pole Shifter",200,400,"!!",null,null,"23-30"],[50122,"Iron Longnose",500,1000,"!!!",2,3,"22-33",true]],"bait":"Cosmic Lugworm","evidence":"Fisherman's Horizon, Oizys, Magnetic Horizon B5:M11; wiki revision 1196785","mode":"quantity"},
  1658:{"identity":["auxesia","FSH","Sprouting Towerling Environmental Survey",3,1813,600,2400,3000],"place":5539,"spot":10209,"kind":"fish quantity and size","fish":[[52124,"Mossy Globule",50,100,"!",2,3,"8-13"],[52125,"Greatfrond Turtle",100,200,"!!",2,3,"9-17"],[52126,"Towerling Stemling",150,300,"!",2,3,"15-26"],[52127,"Crenicichla Cosmica",200,400,"!!",2,3,"18-28"],[52128,"Timberland Camofin",500,1000,"!!!",2,3,"20-31"]],"bait":"Sticky Larva","evidence":"Fisherman's Horizon, Auxesia, Emerald Springs B5:M11; wiki revision 1334257","mode":"quantity"},
  971:{"identity":["phaenna","FSH","Efficient Aquatic Foodstuffs Procurement",2,675,1570,2040,3690],"place":5286,"spot":10114,"kind":"largest fish limited bait","fish":[[47440,"Macrobrachium Phaennense"],[47441,"Eelsplorer"],[47442,"Dark Expanse Catfish"],[47443,"Light Expanse Catfish"]],"bait":"Cosmic Crane Fly","evidence":"Fisherman's Horizon, Phaenna, The Lehr B17:M22; wiki revision 1056560","mode":"largest"},
  483:{identity:['sinus-ardorum','FSH','Aquatic Inspection I',4,40,0,5000,6000],place:5211,spot:10075,kind:'fish variety limited bait',
    fish:[[45804,'Lunar Scorpion','either','!'],[45805,'Moonwhip','either','!'],[45806,'Lunar Anemone','Cosmic Leech','!'],[45807,'Culter Arsenici','Stellar Worm','!'],[45808,'Lamentorum Regotoise','Stellar Worm','!!'],[45809,'Polypus Sulfuris','Cosmic Leech','!!!']],
    evidence:'Fisherman’s Horizon, Sinus Ardorum, Palus Arsenici B38:F45; Final Fantasy XIV Online Wiki revision 1004716',mode:'variety'},
  1322:{identity:progressRows[1322],place:5425,spot:10165,kind:'fish quantity and size',
    fish:[[50096,'Voyaging Loach',50,100,'!'],[50097,'Inverted Trout',150,300,'!!'],[50098,'Oizytrout',300,600,'!!']],
    evidence:'Fisherman’s Horizon, Oizys, Foregone Oasis B11:M15',mode:'quantity'},
  1652:{identity:progressRows[1652],place:5537,spot:10203,kind:'fish quantity and size',
    fish:[[52102,'Timberpond Skipper',50,100,'!'],[52103,'Highwood Leaffish',150,300,'!!'],[52104,'Pioneering Pondfish',300,600,'!!']],
    evidence:'Fisherman’s Horizon, Auxesia, Timberpond B10:M14',mode:'quantity'},
  1324:{identity:progressRows[1324],place:5425,spot:10167,kind:'largest fish limited bait',
    fish:[[50102,'Voyaging Loach'],[50103,'Inverted Trout'],[50104,'Oizys Catfish'],[50105,'Foregone Sturgeon']],
    evidence:'Fisherman’s Horizon, Oizys, Foregone Oasis B17:M22',mode:'largest'}
};
function fishScoreModel(m,fisher){
  const row=fishScoreRows[m?.id];
  if(!row||!matchesObservation(m,row.identity,row.kind,row.time??1800)||m.placeNameId!==row.place||m.craftJob!==null)return null;
  const o=m.objectives[0];
  if(o.items.length!==0||o.raw.RequiredFishQuantity!==0||o.raw.RequiredFishVariety!==(row.mode==='variety'?4:0))return null;
  if(fisher?.source?.commit!==sourceCommit||fisher.source.sheets?.FishingSpot!==fisherSheet||fisher.source.sheets?.Item!==itemSheet||!Array.isArray(fisher.spots))return null;
  const spots=fisher.spots.filter(s=>s.id===row.spot);
  if(spots.length!==1||spots[0].placeNameId!==row.place||JSON.stringify(spots[0].fish)!==JSON.stringify(row.fish.map(f=>f[0]))||row.fish.some(f=>fisher.names?.[f[0]]!==f[1]))return null;
  return {mode:row.mode,fish:row.fish.map(f=>f.map(v=>Array.isArray(v)?v.slice():v)),spot:row.spot,evidence:row.evidence,bait:row.bait||null};
}

 // Action evidence is independent of the score model, including dual-job and non-additive objectives.
const fishActionRows={
  "485": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "Fine-grade Water Filter Materials I",
      4,
      42,
      4510,
      6500,
      6540
    ],
    "time": 1800,
    "kind": "largest fish",
    "craft": null,
    "place": 5208,
    "spot": 10077,
    "bait": "Lunar Baitbugs",
    "fish": [
      [
        45810,
        "Bluemoon Loach",
        1,
        1
      ],
      [
        45811,
        "Lunar Raiamas",
        1,
        1
      ],
      [
        45812,
        "Preceptor Betta",
        1,
        1
      ],
      [
        45813,
        "Starcrystal Knife",
        1,
        1
      ],
      [
        45814,
        "Bright Cobalt Eel",
        1,
        1,
        false
      ]
    ],
    "evidence": "Fisherman's Horizon, Sinus Ardorum, Westward Hop-print B40:M47; wiki revision 1004715"
  },
  "509": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "EX: Refined Moon Gel",
      5,
      516,
      900,
      1800,
      2700
    ],
    "time": 1200,
    "kind": "dual crafting",
    "craft": "ALC",
    "place": 5208,
    "spot": 10089,
    "bait": "Stellar Salmon Roe",
    "fish": [
      [
        45918,
        "Bluemoon Loach",
        1,
        1
      ],
      [
        45919,
        "Lunar Raiamas",
        1,
        1
      ],
      [
        45920,
        "Preceptor Betta",
        1,
        1
      ],
      [
        45921,
        "Moonlit Carp",
        1,
        1
      ],
      [
        45922,
        "Hopping Lungfish",
        1,
        1,
        false
      ]
    ],
    "evidence": "Fisherman's Horizon, Sinus Ardorum, Westward Hop-print B49:M55; wiki EX: Refined Moon Gel"
  },
  "510": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "EX+: Crystallic Gems",
      6,
      517,
      900,
      1800,
      2700
    ],
    "time": 1200,
    "kind": "dual crafting",
    "craft": "GSM",
    "place": 5211,
    "spot": 10090,
    "bait": "Aetherochem Arthrolure",
    "fish": [
      [
        45923,
        "Lunar Scorpion",
        1,
        1
      ],
      [
        45924,
        "Moonwhip",
        1,
        1
      ],
      [
        45925,
        "Polypus Arsenici",
        1,
        1
      ],
      [
        45926,
        "Darkside Shrimp",
        1,
        1
      ],
      [
        45927,
        "Stardust Octopus",
        1,
        1
      ],
      [
        45928,
        "Raw Moonbright Tourmaline",
        4,
        7,
        false
      ]
    ],
    "evidence": "Fisherman's Horizon, Sinus Ardorum, Palus Arsenici B65:M72; wiki revision 1199542"
  },
  "1338": {
    "identity": [
      "oizys",
      "FSH",
      "Marine Distribution Survey",
      4,
      1411,
      4800,
      5540,
      6290
    ],
    "time": 1800,
    "kind": "largest fish limited bait",
    "craft": null,
    "place": 5427,
    "spot": 10181,
    "bait": "Blooded Baitball",
    "fish": [
      [
        50168,
        "Inverted Anchovy",
        2,
        3
      ],
      [
        50169,
        "Inverted Barracuda",
        2,
        3
      ],
      [
        50170,
        "Geras Trap",
        2,
        3
      ],
      [
        50171,
        "Pseudolumpsucker",
        2,
        3
      ],
      [
        50172,
        "Inverted Brindlebass",
        2,
        3
      ],
      [
        50173,
        "Craggy Sunfish",
        2,
        6
      ]
    ],
    "intuition": {
      "target": 50173,
      "prerequisite": 50171,
      "quantity": 2,
      "seconds": 360
    },
    "sizeNote": 50172,
    "evidence": "Fisherman's Horizon, Oizys, Magnetic Horizon B39:M46; wiki revision 1197822 and Fisher's Intuition table"
  }
};

// Intuition observations are separate from score models and action compatibility.
// Master missions have multiple objective rows and no ordinary medal threshold.
const intuitionRows={
  "472": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "Northward Ecological Survey",
      4,
      5207,
      1800,
      null,
      15800,
      16100,
      [
        [
          0,
          29,
          114,
          8,
          0,
          0,
          0,
          [
            [
              45783,
              1
            ]
          ]
        ]
      ]
    ],
    "spot": 10064,
    "pool": [
      [
        45778,
        "Melancholia"
      ],
      [
        45779,
        "Mooncrystal Perch"
      ],
      [
        45780,
        "Lunar Prismfish"
      ],
      [
        45781,
        "Hopping Goby"
      ],
      [
        45782,
        "Lunar Wolffish"
      ],
      [
        45783,
        "Platinum Bichir"
      ]
    ],
    "target": 45783,
    "prerequisites": [
      {
        "item": 45782,
        "name": "Lunar Wolffish",
        "quantity": 3
      }
    ],
    "seconds": null,
    "evidence": "Fisher’s Intuition wiki revision 1571836; individual mission page"
  },
  "495": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "EX+: Unidentified Aquatic Specimens III",
      6,
      5213,
      480,
      null,
      8000,
      20000,
      [
        [
          0,
          52,
          121,
          1,
          6000,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10087,
    "pool": [
      [
        45901,
        "Lunar Goldfish"
      ],
      [
        45902,
        "Lunar Minnow"
      ],
      [
        45903,
        "Lunar Glassfish"
      ],
      [
        45904,
        "Gleaming Deathworm"
      ],
      [
        45905,
        "Leanchoilia"
      ],
      [
        45906,
        "Harpagofututor"
      ]
    ],
    "target": 45906,
    "prerequisites": [
      {
        "item": 45905,
        "name": "Leanchoilia",
        "quantity": 3
      },
      {
        "item": 45903,
        "name": "Lunar Glassfish",
        "quantity": 1
      }
    ],
    "seconds": null,
    "evidence": "Fisher’s Intuition wiki revision 1571836; individual mission page"
  },
  "986": {
    "identity": [
      "phaenna",
      "FSH",
      "Cultivated Specimen Survey",
      4,
      5286,
      1800,
      null,
      11900,
      13100,
      [
        [
          0,
          690,
          114,
          8,
          0,
          0,
          0,
          [
            [
              47524,
              2
            ]
          ]
        ]
      ]
    ],
    "spot": 10129,
    "pool": [
      [
        47519,
        "Macrobrachium Phaennense"
      ],
      [
        47520,
        "Stellar Skink"
      ],
      [
        47521,
        "Star Crabtain"
      ],
      [
        47522,
        "Lehr Killifish"
      ],
      [
        47523,
        "Doomed Voyager"
      ],
      [
        47524,
        "Bottom-layer"
      ]
    ],
    "target": 47524,
    "prerequisites": [
      {
        "item": 47523,
        "name": "Doomed Voyager",
        "quantity": 2
      }
    ],
    "seconds": 220,
    "evidence": "Fisher’s Intuition wiki revision 1571836; individual mission page; Fisherman’s Horizon Phaenna, The Lehr B36:M43"
  },
  "999": {
    "identity": [
      "phaenna",
      "FSH",
      "EX: Rare Aquatic Resources",
      5,
      5291,
      1800,
      null,
      12100,
      13300,
      [
        [
          0,
          703,
          113,
          8,
          0,
          0,
          5,
          []
        ]
      ]
    ],
    "spot": 10143,
    "pool": [
      [
        47573,
        "White Starburst"
      ],
      [
        47574,
        "Skippingway"
      ],
      [
        47575,
        "Glass Coral"
      ],
      [
        47576,
        "Shallnot Shell"
      ],
      [
        47577,
        "Full-blown Bubble"
      ]
    ],
    "target": 47577,
    "prerequisites": [
      {
        "item": 47576,
        "name": "Shallnot Shell",
        "quantity": 2
      }
    ],
    "seconds": 160,
    "evidence": "Fisher’s Intuition wiki revision 1571836; individual mission page"
  },
  "1005": {
    "identity": [
      "phaenna",
      "FSH",
      "EX+: Elemental-esque Chasm Specimens",
      6,
      5294,
      600,
      null,
      2800,
      4200,
      [
        [
          0,
          709,
          114,
          8,
          0,
          0,
          0,
          [
            [
              47661,
              1
            ]
          ]
        ]
      ]
    ],
    "spot": 10151,
    "pool": [
      [
        47656,
        "Glass Guppish"
      ],
      [
        47657,
        "Nyctichthys"
      ],
      [
        47658,
        "False Tetraform"
      ],
      [
        47659,
        "Capsulette"
      ],
      [
        47660,
        "Glass Nib"
      ],
      [
        47661,
        "Encapsulated Impesctor"
      ]
    ],
    "target": 47661,
    "prerequisites": [
      {
        "item": 47659,
        "name": "Capsulette",
        "quantity": 3
      }
    ],
    "seconds": 420,
    "evidence": "Fisher’s Intuition wiki revision 1571836; individual mission page; Fisherman’s Horizon Phaenna, Capsule Pools B14:M21"
  },
  "1006": {
    "identity": [
      "phaenna",
      "FSH",
      "EX+: Elemental-esque Vent Specimens",
      6,
      5296,
      600,
      null,
      22200,
      22590,
      [
        [
          0,
          710,
          120,
          7,
          16600,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10152,
    "pool": [
      [
        47662,
        "Shearclaw"
      ],
      [
        47663,
        "Bellows Crab"
      ],
      [
        47664,
        "Crimplouse"
      ],
      [
        47665,
        "Confusing Catfusion"
      ],
      [
        47666,
        "Specious Shark"
      ],
      [
        47667,
        "Fused Animus"
      ]
    ],
    "target": 47667,
    "prerequisites": [
      {
        "item": 47666,
        "name": "Specious Shark",
        "quantity": 2
      }
    ],
    "seconds": 300,
    "evidence": "Fisher’s Intuition wiki revision 1571836; individual mission page; Fisherman’s Horizon Phaenna, Fusingway Flow B13:O20; mission wiki pool differs; sheet and pinned pool agree."
  },
  "1338": {
    "identity": [
      "oizys",
      "FSH",
      "Marine Distribution Survey",
      4,
      5427,
      1800,
      null,
      5540,
      6290,
      [
        [
          0,
          1411,
          117,
          7,
          4800,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10181,
    "pool": [
      [
        50168,
        "Inverted Anchovy"
      ],
      [
        50169,
        "Inverted Barracuda"
      ],
      [
        50170,
        "Geras Trap"
      ],
      [
        50171,
        "Pseudolumpsucker"
      ],
      [
        50172,
        "Inverted Brindlebass"
      ],
      [
        50173,
        "Craggy Sunfish"
      ]
    ],
    "target": 50173,
    "prerequisites": [
      {
        "item": 50171,
        "name": "Pseudolumpsucker",
        "quantity": 2
      }
    ],
    "seconds": 360,
    "evidence": "Fisher’s Intuition wiki revision 1571836; individual mission page; Fisherman’s Horizon Oizys, Magnetic Horizon B39:M46"
  },
  "1675": {
    "identity": [
      "auxesia",
      "FSH",
      "Master: Botanifish Diversity Survey",
      6,
      5544,
      240,
      null,
      0,
      0,
      [
        [
          0,
          1830,
          315,
          1,
          10000,
          0,
          0,
          []
        ],
        [
          1,
          1831,
          315,
          1,
          40000,
          0,
          0,
          []
        ],
        [
          2,
          1832,
          315,
          1,
          0,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10226,
    "pool": [
      [
        52214,
        "Topiary Gibal"
      ],
      [
        52215,
        "Botanitrout"
      ],
      [
        52216,
        "Peachpetal Shell"
      ],
      [
        52217,
        "Chlorotic Pike"
      ],
      [
        52218,
        "Riotous Dianthus"
      ],
      [
        52219,
        "Wisteria Jellyfish"
      ]
    ],
    "target": 52219,
    "prerequisites": [
      {
        "item": 52218,
        "name": "Riotous Dianthus",
        "quantity": 3
      }
    ],
    "seconds": null,
    "evidence": "Fisherman’s Horizon Auxesia, Sprouting Cisterns B5:M12; individual mission wiki confirms pool"
  },
  "1677": {
    "identity": [
      "auxesia",
      "FSH",
      "Master: Legendary Botanifish Survey",
      6,
      5544,
      420,
      null,
      0,
      0,
      [
        [
          0,
          1836,
          317,
          6,
          30000,
          0,
          0,
          []
        ],
        [
          1,
          1837,
          317,
          6,
          150000,
          0,
          0,
          []
        ],
        [
          2,
          1838,
          317,
          6,
          0,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10228,
    "pool": [
      [
        52226,
        "Topiary Gibal"
      ],
      [
        52227,
        "Fishform: Nutrigrowth"
      ],
      [
        52228,
        "Drifting Dragon"
      ],
      [
        52229,
        "Auroral Petalfish"
      ],
      [
        52230,
        "Fishform: Aqualevel"
      ],
      [
        52231,
        "Topiary Serpent"
      ]
    ],
    "target": 52231,
    "prerequisites": [
      {
        "item": 52226,
        "name": "Topiary Gibal",
        "quantity": 2
      },
      {
        "item": 52228,
        "name": "Drifting Dragon",
        "quantity": 1
      },
      {
        "item": 52230,
        "name": "Fishform: Aqualevel",
        "quantity": 1
      }
    ],
    "seconds": 90,
    "evidence": "Fisherman’s Horizon Auxesia, Sprouting Cisterns B21:M29; individual mission wiki confirms pool"
  }
};
function intuitionSignature(m){
  return [m.planet,m.job,m.name,m.levelGroup,m.placeNameId,m.timeLimitSec,m.craftJob,m.silver,m.gold,m.objectives.map(o=>[o.slot,o.todo,o.textId,o.raw.MissionType,o.raw.BronzeScore,o.raw.RequiredFishQuantity,o.raw.RequiredFishVariety,o.items.map(i=>[i.item,i.quantity])])];
}

// Exact mission-specific speed routes; factual mechanics summarized in original language.
// Remaining-time medal criteria are independently reported for these nine missions only.
// No assumption about the general score-to-time conversion, catch chance or optimal rotation.
const fishSpeedRows={
  "453": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "Western Water Inspection",
      1,
      5208,
      1800,
      null,
      15100,
      15300,
      "7",
      [
        [
          0,
          10,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              45701,
              2
            ]
          ]
        ]
      ]
    ],
    "spot": 10045,
    "pool": [
      [
        45699,
        "Bluemoon Loach"
      ],
      [
        45700,
        "Lunar Raiamas"
      ],
      [
        45701,
        "Cobalt Eel"
      ]
    ],
    "targets": [
      [
        45701,
        2
      ]
    ],
    "silver": 1510,
    "gold": 1530,
    "patch": "7.3+",
    "bait": "Cosmoth Pupa",
    "steps": [
      "Target !! bites. When Lunar Raiamas is landed, exclude it with Surface Slap (200 GP) and cast again.",
      "After the first Cobalt Eel, reserve 350 GP for Identical Cast and a normal Hook on the repeat; use only if the game permits the action. If short of GP, continue ordinary casts."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Western_Water_Inspection&oldid=1056292",
      "https://ffxiv.gamerescape.com/wiki/Western_Water_Inspection"
    ]
  },
  "481": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "EX+: Palus Arsenici Ecological Survey",
      6,
      5211,
      300,
      null,
      1600,
      2000,
      "35",
      [
        [
          0,
          38,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              45870,
              1
            ]
          ]
        ]
      ]
    ],
    "spot": 10073,
    "pool": [
      [
        45865,
        "Lunar Scorpion"
      ],
      [
        45866,
        "Moonwhip"
      ],
      [
        45867,
        "Polypus Arsenici"
      ],
      [
        45868,
        "Arsenic Flower"
      ],
      [
        45869,
        "Arsenic Salamander"
      ],
      [
        45870,
        "Eyeballingway"
      ]
    ],
    "targets": [
      [
        45870,
        1
      ]
    ],
    "silver": 160,
    "gold": 200,
    "patch": "7.3+",
    "bait": "Cosmic Leech",
    "steps": [
      "The target is a !!! bite, but Arsenic Salamander shares that strength. Favor Ambitious Lure; identify the actual catch before excluding it.",
      "If Polypus Arsenici or Arsenic Salamander is caught, consider Surface Slap (200 GP) before the next cast. Slap is not cumulative across fish; reassess the next bite. Do not spend on multihook merely to increase quantity: only one Eyeballingway is required."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%2B%3A_Palus_Arsenici_Ecological_Survey&oldid=1054219",
      "https://ffxiv.gamerescape.com/wiki/EX%2B%3A_Palus_Arsenici_Ecological_Survey"
    ]
  },
  "967": {
    "identity": [
      "phaenna",
      "FSH",
      "Opalescent Crossing Specimen Survey",
      1,
      5288,
      1800,
      null,
      14600,
      15300,
      "472",
      [
        [
          0,
          671,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              47430,
              2
            ]
          ]
        ]
      ]
    ],
    "spot": 10110,
    "pool": [
      [
        47428,
        "Pearl Shell"
      ],
      [
        47429,
        "Cobalt Bijou"
      ],
      [
        47430,
        "Untitled Work No. 33"
      ]
    ],
    "targets": [
      [
        47430,
        2
      ]
    ],
    "silver": 1460,
    "gold": 1530,
    "patch": "7.31",
    "bait": "Cosmoth Pupa",
    "steps": [
      "For a !! target, favor Ambitious Lure if unlocked. If Cobalt Bijou is caught, spend 200 GP on Surface Slap to narrow the next attempt.",
      "Once Untitled Work No. 33 is in hand, use Identical Cast (350 GP) to pursue the second. Without sufficient GP, fish normally."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Opalescent_Crossing_Specimen_Survey&oldid=1056556",
      "https://ffxiv.gamerescape.com/wiki/Opalescent_Crossing_Specimen_Survey"
    ]
  },
  "1005": {
    "identity": [
      "phaenna",
      "FSH",
      "EX+: Elemental-esque Chasm Specimens",
      6,
      5294,
      600,
      1004,
      2800,
      4200,
      "510",
      [
        [
          0,
          709,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              47661,
              1
            ]
          ]
        ]
      ]
    ],
    "spot": 10151,
    "pool": [
      [
        47656,
        "Glass Guppish"
      ],
      [
        47657,
        "Nyctichthys"
      ],
      [
        47658,
        "False Tetraform"
      ],
      [
        47659,
        "Capsulette"
      ],
      [
        47660,
        "Glass Nib"
      ],
      [
        47661,
        "Encapsulated Impesctor"
      ]
    ],
    "targets": [
      [
        47661,
        1
      ]
    ],
    "silver": 280,
    "gold": 420,
    "patch": "7.31",
    "bait": "Freshwater Arthrolure",
    "steps": [
      "First obtain three Capsulette. Use Ambitious Lure and inspect !! catches. After one Capsulette, Identical Cast plus Double Hook costs 750 GP before lure expenditure; verify that the combined catches actually reach three.",
      "If Nyctichthys is landed instead, Surface Slap followed by Triple Hook on a suitable !! bite is a reported alternative (900 GP before lure expenditure); verify the actual species, yield and Intuition. Do not combine Slap and Identical Cast.",
      "When Fisher’s Intuition activates (reported 7 minutes), use Ambitious Lure to pursue Encapsulated Impesctor, a reported !! bite after 30+ seconds. With only one required target, use ordinary Hook; stop spending on prerequisite fish once the buff is active."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%2B%3A_Elemental-esque_Chasm_Specimens&oldid=1053846",
      "https://ffxiv.gamerescape.com/wiki/EX%2B%3A_Elemental-esque_Chasm_Specimens"
    ]
  },
  "1321": {
    "identity": [
      "oizys",
      "FSH",
      "Megalithopolis Specimen Survey",
      1,
      5426,
      1800,
      null,
      14600,
      15300,
      "1116",
      [
        [
          0,
          1394,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              50095,
              2
            ]
          ]
        ]
      ]
    ],
    "spot": 10164,
    "pool": [
      [
        50093,
        "Inverted Skipper"
      ],
      [
        50094,
        "Site Sleeper"
      ],
      [
        50095,
        "Lithic Megaloach"
      ]
    ],
    "targets": [
      [
        50095,
        2
      ]
    ],
    "silver": 1460,
    "gold": 1530,
    "patch": "7.41",
    "bait": "Cosmoth Pupa",
    "steps": [
      "Take a !! bite first. If it produces Site Sleeper, exclude that fish with Surface Slap (200 GP). With at least 400 additional GP and an eligible next !! bite, Double Hook is reported to yield two Lithic Megaloach; check the actual catch.",
      "If the first catch is Lithic Megaloach, use Identical Cast (350 GP) to pursue the remaining one rather than spend 600 GP on the two-action alternative."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Megalithopolis_Specimen_Survey&oldid=1196784",
      "https://ffxiv.gamerescape.com/wiki/Megalithopolis_Specimen_Survey"
    ]
  },
  "1347": {
    "identity": [
      "oizys",
      "FSH",
      "EX+: Ruin Currents Environmental Survey",
      6,
      5431,
      600,
      1346,
      1000,
      2500,
      "1142",
      [
        [
          0,
          1420,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              50225,
              1
            ]
          ]
        ]
      ]
    ],
    "spot": 10190,
    "pool": [
      [
        50220,
        "Burrow Shrimp"
      ],
      [
        50221,
        "Pseudoturtle"
      ],
      [
        50222,
        "Upside-down Aether Eye"
      ],
      [
        50223,
        "Inverted Carp"
      ],
      [
        50224,
        "Burrow Bolo"
      ],
      [
        50225,
        "Euhedroturtle"
      ]
    ],
    "targets": [
      [
        50225,
        1
      ]
    ],
    "silver": 100,
    "gold": 250,
    "patch": "7.41",
    "bait": "Red Cosmomaggots",
    "steps": [
      "Obtain two individual Burrow Bolo. Use Ambitious Lure until the pointed-shadow notification; community reports place the eligible !! bite around 16–18 seconds. If the cue is absent or a different bite occurs, reset the attempt manually. Do not rely on Double Hook, Triple Hook or Identical Cast for Bolo.",
      "Once Fisher’s Intuition appears (reported 6:20), switch to pursuing the only !!! fish, Euhedroturtle. Chum (100 GP) plus Ambitious Lure can shorten subsequent attempts; if an unwanted !! fish is landed, consider Surface Slap (200 GP). The target is reported near 23 seconds without a Chum-specific observation.",
      "Use ordinary Hook on the eligible !!! bite, and check completion. The time budget for Gold is shorter than the reported Intuition duration, so do not wait for the buff to expire."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%2B%3A_Ruin_Currents_Environmental_Survey&oldid=1251690",
      "https://ffxiv.gamerescape.com/wiki/EX%2B%3A_Ruin_Currents_Environmental_Survey",
      "https://ffxiv.gamerescape.com/wiki/Fishing_Log:The_Subterrain"
    ]
  },
  "1651": {
    "identity": [
      "auxesia",
      "FSH",
      "Timberpond Specimen Survey",
      1,
      5538,
      1800,
      null,
      14600,
      15300,
      "1370",
      [
        [
          0,
          1806,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              52101,
              2
            ]
          ]
        ]
      ]
    ],
    "spot": 10202,
    "pool": [
      [
        52099,
        "Fishform: Modulight"
      ],
      [
        52100,
        "New Growth Leaffish"
      ],
      [
        52101,
        "Auxesian Peacock Bass"
      ]
    ],
    "targets": [
      [
        52101,
        2
      ]
    ],
    "silver": 1460,
    "gold": 1530,
    "patch": "7.51",
    "bait": "Cosmoth Pupa",
    "steps": [
      "Start by taking a !! bite. A New Growth Leaffish catch is the cue to spend 200 GP on Surface Slap. If another !! bite follows and at least 400 GP remain, Double Hook is a reported route to both required bass; actual yield must be checked.",
      "If the first fish is already Auxesian Peacock Bass, spend 350 GP on Identical Cast to pursue the second, or continue normal casts if the action is unavailable."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Timberpond_Specimen_Survey&oldid=1334253",
      "https://ffxiv.gamerescape.com/wiki/Timberpond_Specimen_Survey"
    ]
  },
  "1669": {
    "identity": [
      "auxesia",
      "FSH",
      "EX: Northern-central Specimen Survey",
      5,
      5541,
      1800,
      null,
      11100,
      12500,
      "1388",
      [
        [
          0,
          1824,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              52184,
              1
            ]
          ]
        ]
      ]
    ],
    "spot": 10220,
    "pool": [
      [
        52180,
        "Cosmic Hedgemole Cricket"
      ],
      [
        52181,
        "Fishform: Aquaflow"
      ],
      [
        52182,
        "Sylvan Swell"
      ],
      [
        52183,
        "Resinwhisker"
      ],
      [
        52184,
        "Grand Green Guppy"
      ]
    ],
    "targets": [
      [
        52184,
        1
      ]
    ],
    "silver": 1110,
    "gold": 1250,
    "patch": "7.51",
    "bait": "Red Cosmomaggots",
    "steps": [
      "Activate Fisher’s Intuition by catching three Sylvan Swell (!!). If Fishform: Aquaflow is landed, consider excluding it with Surface Slap (200 GP).",
      "After one Sylvan Swell, a reported shortcut is Identical Cast plus Double Hook (750 GP); confirm the remaining prerequisite count and actual buff rather than assume the yield.",
      "When the buff appears (reported 1:35), prioritize a ! bite using Modest Lure to favor the small-jawed Grand Green Guppy. Ordinary Hook suffices; Precision Hookset is the reported matching hookset if Patience is already active."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%3A_Northern-central_Specimen_Survey&oldid=1334266",
      "https://ffxiv.gamerescape.com/wiki/EX%3A_Northern-central_Specimen_Survey",
      "https://ffxiv.gamerescape.com/wiki/Grand_Green_Guppy"
    ]
  },
  "1672": {
    "identity": [
      "auxesia",
      "FSH",
      "EX+: Full Bloom Fountain Specimen Survey",
      6,
      5541,
      650,
      null,
      2500,
      4000,
      "1391",
      [
        [
          0,
          1827,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              52200,
              1
            ],
            [
              52201,
              1
            ]
          ]
        ]
      ]
    ],
    "spot": 10223,
    "pool": [
      [
        52196,
        "Cosmic Hedgemole Cricket"
      ],
      [
        52197,
        "Fishform: Aquaflow"
      ],
      [
        52198,
        "Sylvan Herald"
      ],
      [
        52199,
        "Chlorotic Pleco"
      ],
      [
        52200,
        "Blooming Characin"
      ],
      [
        52201,
        "Topiary Pirarucu"
      ]
    ],
    "targets": [
      [
        52200,
        1
      ],
      [
        52201,
        1
      ]
    ],
    "silver": 250,
    "gold": 400,
    "patch": "7.51",
    "bait": "Cosmic Honeybee",
    "steps": [
      "Begin with Ambitious Lure and a !! bite. Inspect the catch: if it is not Blooming Characin, consider spending 200 GP on Surface Slap before the next attempt.",
      "After obtaining Blooming Characin, exclude that now-completed species with Surface Slap (200 GP) and favor large-jawed fish with Ambitious Lure. Pursue the !!! Topiary Pirarucu. If Pirarucu is caught first, switch focus to the missing Characin; do not assume a mandatory catch order.",
      "Check both independent item counters. Double/Triple Hook cannot replace the other required species. Avoid unnecessary size actions and keep GP for narrowing the pool and additional casts."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%2B%3A_Full_Bloom_Fountain_Specimen_Survey&oldid=1334267",
      "https://ffxiv.gamerescape.com/wiki/EX%2B%3A_Full_Bloom_Fountain_Specimen_Survey",
      "https://www.youtube.com/watch?v=PYzRAVUr-iI (Fruity Snacks, description only; video not measured)"
    ]
  }
};
function fishSpeedSignature(m){return [m.planet,m.job,m.name,m.levelGroup,m.placeNameId,m.timeLimitSec,m.previousMission,m.silver,m.gold,m.raw?.WKSMissionSupplyItem,m.objectives.map(o=>[o.slot,o.todo,o.textId,o.text,o.raw?.MissionType,o.raw?.BronzeScore,o.raw?.RequiredFishVariety,o.raw?.RequiredFishQuantity,o.items.map(i=>[i.item,i.quantity])])];}
const speedSupplyRows={"453":[7,299,45947,999],"481":[35,316,45964,999],"967":[472,1088,47681,999],"1005":[510,1102,47695,999],"1321":[1116,1646,50230,999],"1347":[1142,1655,50239,999],"1651":[1370,1957,52236,999],"1669":[1388,1964,52243,999],"1672":[1391,1966,52245,999]};
function fishSpeedModel(m,fisher){
  const row=fishSpeedRows[m?.id];
  if(!row||!Array.isArray(m.objectives))return null;
  try{if(JSON.stringify(fishSpeedSignature(m))!==JSON.stringify(row.identity))return null;}catch{return null;}
  if(fisher?.source?.commit!==sourceCommit||fisher.source.sheets?.FishingSpot!==fisherSheet||fisher.source.sheets?.Item!==itemSheet||!Array.isArray(fisher.spots))return null;
  const spots=fisher.spots.filter(s=>s.id===row.spot);
  if(spots.length!==1||spots[0].placeNameId!==m.placeNameId||JSON.stringify(spots[0].fish)!==JSON.stringify(row.pool.map(f=>f[0]))||row.pool.some(([id,n])=>fisher.names?.[id]!==n))return null;
  const [supplyId,infoId,item,count]=speedSupplyRows[m.id];
  if(String(supplyId)!==m.raw.WKSMissionSupplyItem)return null;
  return {supply:{supplyId,infoId,item,count,name:row.bait},spot:row.spot,targets:row.targets.map(([item,quantity])=>({item,quantity,name:fisher.names[item]})),bait:row.bait,patch:row.patch,silverRemaining:row.silver,goldRemaining:row.gold,silverElapsed:m.timeLimitSec-row.silver,goldElapsed:m.timeLimitSec-row.gold,steps:[...row.steps],sources:[...row.sources]};
}
// Increment 38: discrete community routes, exact pinned identities and resolved bait IDs.
const fishDecisionRows={
// Increment 52: bounded community sheet observations, exact mission/supply/pool identities.
"966":{"identity":["phaenna","FSH","Efficient Large Specimen Procurement",1,5287,1800,null,780,1110,"471",[[0,670,117,"Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",7,470,0,0,[]]]],"spot":10109,"pool":[[47425,"Glass Stitcher"],[47426,"Glass Discus"],[47427,"Opal Ammonite"]],"supply":[471,1088,47681,"Cosmoth Pupa",5],"uses":0,"duty":[0,0],"times":null,"steps":["Only the best individual fish counts. The community reports light tugs (!) for Glass Stitcher (8–14 s), Glass Discus (10–16 s) and Opal Ammonite (11–18 s); these overlap and do not establish a best species or reliable rejection rule.","Five bait. If unlocked and available under level sync, Prize Catch costs 200 GP before each cast (1000 GP gross for five). Patience costs 200 GP plus 50 GP per appropriate hookset during its duration; ordinary Hook outside Inefficient Hooking remains an option. Stop when the live best score reaches 1110.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Efficient_Large_Specimen_Procurement&oldid=1056555","https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=1302914181&range=B5:N9"]},
"981":{"identity":["phaenna","FSH","River Basin Large Aquatic Resources",3,5292,1800,null,9240,11100,"486",[[0,685,120,"Catch large fish and achieve the target score within the time limit.\nLargest fish caught will be scored.",7,3930,0,0,[]]]],"spot":10124,"pool":[[47495,"Kissing Counterfeit"],[47496,"Float Cloud"],[47497,"Navy Coelacanth"],[47498,"Iceglass Gar"],[47499,"Moonstone Mora"]],"supply":[486,1094,47687,"Magnelarva",999],"uses":0,"duty":[0,0],"times":null,"steps":["Target Moonstone Mora (!!!, reported 11–19 s); observed ordinary/average points 9600–10550 and large 11200–11720. The observed large range exceeds Gold 11100; it is not a guaranteed minimum. Navy Coelacanth (!!, 16–20 s) has reported large points 7450–7820; Iceglass Gar (!!, 13–14 s) reported average 7490.","Prize Catch before casting; after a confirmed Mora the sheet reports Identical Cast eligibility. Identical Cast + Prize Catch costs 550 GP gross, when available. Only the best individual fish counts; do not sum catches.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=River_Basin_Large_Aquatic_Resources&oldid=1056570","https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=729719685&range=B5:N11"]},
"990":{"identity":["phaenna","FSH","Aquatic Glass Resource Distribution Survey",4,5290,1800,null,7000,10000,"495",[[0,694,122,"Catch collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,2000,0,0,[]]]],"spot":10133,"pool":[[47540,"Glass Dahlia"],[47541,"Fishy Jellyfish"],[47542,"Suspect Skeletonfish"],[47543,"Cobalt Glass Eel"],[47544,"Cast Flowers"]],"supply":[495,1102,47695,"Freshwater Arthrolure",999],"uses":0,"duty":[41278,0],"times":null,"steps":["Enable Collect. Cast Flowers (!!!, 12–16 s) reported average 1250 and large 2500–3000; Suspect Skeletonfish (!, 18–19.5 s) average 500 and large 1000–1200. Other rows lack usable score observations, not proof of zero.","Four Flowers at the observed large low value of 2500 would total 10000; check actual accepted collectability. Prize Catch before casting and Identical Cast after an eligible Flowers catch (reported repeatable); use Stellar Hookset when lit on a promising bite. The raw duty count does not establish availability or unlimited uses.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Aquatic_Glass_Resource_Distribution_Survey&oldid=1025219","https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=718379953&range=B11:N17"]},
"1329":{"identity":["oizys","FSH","Freshwater Arthrolure Testing",3,5428,1800,null,1600,2000,"1124",[[0,1402,118,"Catch collectables with limited bait and achieve the target score.\nCollectability will be scored.",1,400,0,0,[]]]],"spot":10172,"pool":[[50123,"Upside-down Squeaker"],[50124,"Inverted Lungfish"],[50125,"Frayed Wirefish"],[50126,"Captivating Cap"],[50127,"Cameroceras"]],"supply":[1124,1651,50235,"Freshwater Arthrolure",12],"uses":0,"duty":[0,0],"times":null,"steps":["Enable Collect. Captivating Cap (!!, 18–22 s) observed average 400–500, large 1000–1200; Cameroceras (!!!, 19–25 s) average 800–1000, large 2000–2400.","One Cameroceras at the observed large low value, or two Caps at their observed large low value, would reach 2000. With 12 bait, use Prize Catch (200 GP) or Patience II (560 GP plus 50 per correct hookset) if unlocked and affordable; monitor actual bait and accepted score.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Freshwater_Arthrolure_Testing_(Oizys)&oldid=1330704","https://docs.google.com/spreadsheets/d/1WumUzytw2Pon9aTAGn20Wtb5h94nM7qg8CIaVHvghc0/edit#gid=1406651878&range=B5:N11"]},
"1331":{"identity":["oizys","FSH","Valuable Ruin Specimens",3,5428,1800,null,1500,2500,"1126",[[0,1404,122,"Catch collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,800,0,0,[]]]],"spot":10174,"pool":[[50133,"Upside-down Squeaker"],[50134,"Upside-down Minnow"],[50135,"Inverted Tilapia"],[50136,"Oizyshrimp"],[50137,"Oizys Bullion"]],"supply":[1126,1650,50234,"Sticky Larva",999],"uses":0,"duty":[41278,0],"times":null,"steps":["Enable Collect. The sheet's bait header is blank; pinned mission supply and wiki identify Sticky Larva. Reported Oizyshrimp (!!, 16–21 s) large 800–900 and Oizys Bullion (!!!, 17–26 s) large 1500–1600. Ambiguous average cells (30/300 and 40/400) are not interpreted.","One large of each at observed values gives 2300–2500, so that pair can fall short. Two Bullion at observed large low values would give 3000. Prioritize size and use Stellar Hookset when ready; confirm actual accepted collectability.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Valuable_Ruin_Specimens_(Oizys)&oldid=1330780","https://docs.google.com/spreadsheets/d/1WumUzytw2Pon9aTAGn20Wtb5h94nM7qg8CIaVHvghc0/edit#gid=1406651878&range=B12:N18"]},
"1334":{"identity":["oizys","FSH","Red Cosmomaggot Testing",4,5428,1800,null,1600,2000,"1129",[[0,1407,118,"Catch collectables with limited bait and achieve the target score.\nCollectability will be scored.",1,400,0,0,[]]]],"spot":10177,"pool":[[50148,"Upside-down Squeaker"],[50149,"Inverted Lungfish"],[50150,"Magnetic Shell"],[50151,"Pseudogar"],[50152,"Magnetite Skink"]],"supply":[1129,1655,50239,"Red Cosmomaggots",15],"uses":0,"duty":[0,0],"times":null,"steps":["Enable Collect. On Red Cosmomaggots target Magnetic Shell (!, reported 15–19 s), then Mooch the eligible shell. On the mooch, Pseudogar (!!, 13–14 s) observed large 1000–1200 and Magnetite Skink (!!!, 17–20 s) large 2000–2400; do not apply mooch windows to the base cast.","One Skink or two Pseudogar at observed large low values would reach 2000. Prize Catch or Patience II can help obtain a moochable shell when unlocked; use Mooch while eligible, or inspect live Mooch II availability (100 GP, cooldown). Track 15 bait and actual score; no assumed refund on cancellation.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Red_Cosmomaggot_Testing&oldid=1196793","https://docs.google.com/spreadsheets/d/1WumUzytw2Pon9aTAGn20Wtb5h94nM7qg8CIaVHvghc0/edit#gid=1406651878&range=B27:N33"]},
"1337":{"identity":["oizys","FSH","Valuable Marine Specimens",4,5427,1800,null,9000,12000,"1132",[[0,1410,122,"Catch collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,3000,0,0,[]]]],"spot":10180,"pool":[[50163,"Inverted Anchovy"],[50164,"Inverted Barracuda"],[50165,"Oizylouse"],[50166,"Pseudoguitar"],[50167,"Steel Longnose"]],"supply":[1132,1661,50245,"Dark Expanse Squid Strip",999],"uses":0,"duty":[41278,0],"times":null,"steps":["Enable Collect. Pseudoguitar (!!, 16–20 s) reported average 500, large 1000–1200; Steel Longnose (!!!, 16–20 s) average 1500, large 3000–3600. Identical Cast reported for both. Four Longnose at observed large low values would total 12000.","Community suggests Prize Catch or Patience II with Ambitious Lure. Lure costs 10/20/30 GP on successive uses in a cast; it changes eligibility/probability, not certainty. Use Stellar Hookset when ready on a promising bite; confirm actual score and duty readiness.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Valuable_Marine_Specimens&oldid=1197819","https://docs.google.com/spreadsheets/d/1WumUzytw2Pon9aTAGn20Wtb5h94nM7qg8CIaVHvghc0/edit#gid=887843577&range=B32:N38"]},
"1659":{"identity":["auxesia","FSH","Cosmic Tarantula Testing",3,5541,1800,null,1600,2000,"1378",[[0,1814,118,"Catch collectables with limited bait and achieve the target score.\nCollectability will be scored.",1,400,0,0,[]]]],"spot":10210,"pool":[[52129,"Cosmic Hedgemole Cricket"],[52130,"Fishform: Aquaflow"],[52131,"Fatleaf Frog"],[52132,"Trailing Tendril"],[52133,"Roaming Pipira"]],"supply":[1378,1962,52241,"Cosmic Tarantula",12],"uses":0,"duty":[0,0],"times":null,"steps":["Enable Collect. Trailing Tendril (!!, 18–20 s) reported average 400–500, large 1000–1200; Roaming Pipira (!!!, 16–28 s) average 800–1000, large 2000–2400. One large Pipira or two large Tendril at observed low values would reach 2000.","Twelve bait. Prize Catch on all twelve would cost 2400 GP gross; use only affordable casts. Compare Patience II plus correct hooksets; Thaliak's Favor restores 150 GP for three Angler's Art stacks when available. Track accepted score rather than assuming a target.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Cosmic_Tarantula_Testing&oldid=1334262","https://docs.google.com/spreadsheets/d/11SoWf-bPBKDxpFBX1ibQyVE5rVW_PXwItdx9OaPlWmc/edit#gid=392311332&range=B5:O11"]},
"1661":{"identity":["auxesia","FSH","Valuable Ruin Specimens",3,5541,1800,null,1500,2500,"1380",[[0,1816,122,"Catch collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,800,0,0,[]]]],"spot":10212,"pool":[[52139,"Cosmic Hedgemole Cricket"],[52140,"Flourishing Guppy"],[52141,"Cosmic Piraputanga"],[52142,"Green Guppy"],[52143,"Fishform: Aquacleanse"]],"supply":[1380,1961,52240,"Sticky Larva",999],"uses":0,"duty":[41278,0],"times":null,"steps":["Enable Collect. Green Guppy (!, 15–19 s) reported average 30, large 300–900; Fishform: Aquacleanse (!!!, 16–27 s) average 40–400, large 400–1600. The large ranges are wide: two Aquacleanse at the observed low values give only 800, not Gold.","Community suggests Patience II; use the appropriate hookset during Inefficient Hooking and Stellar Hookset when ready on a useful bite. Track the live accumulated collectability score toward 2500; there is no fixed catch count.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Valuable_Ruin_Specimens_(Auxesia)&oldid=1334263","https://docs.google.com/spreadsheets/d/11SoWf-bPBKDxpFBX1ibQyVE5rVW_PXwItdx9OaPlWmc/edit#gid=392311332&range=B12:O18"]},
"1664":{"identity":["auxesia","FSH","Freshwater Arthrolure Testing",4,5541,1800,null,2400,3000,"1383",[[0,1819,118,"Catch collectables with limited bait and achieve the target score.\nCollectability will be scored.",1,600,0,0,[]]]],"spot":10215,"pool":[[52154,"Cosmic Hedgemole Cricket"],[52155,"Fishform: Aquaflow"],[52156,"Eriocaulon Auxesicum"],[52157,"Aquagrapes"],[52158,"Cosmoss"]],"supply":[1383,1967,52246,"Freshwater Arthrolure",20],"uses":0,"duty":[0,0],"times":null,"steps":["Enable Collect. Cosmoss (!, 11–12 s) reported average 1000 and large 2000–2400, but Cosmic Hedgemole Cricket (!, 11–13 s) overlaps. Eriocaulon Auxesicum (!, 6–9 s) and Aquagrapes (!, 16–19 s) report average 100 and large 200–240.","Two Cosmoss at observed large low values would exceed 3000; one observed average 1000 plus one large 2000 would reach it. Twenty bait. Prize Catch before a cast; consider Identical Cast after a confirmed productive target only if the game allows it. Do not treat the overlapping light bite as unique or reject all other bites.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Freshwater_Arthrolure_Testing_(Auxesia)&oldid=1334264","https://docs.google.com/spreadsheets/d/11SoWf-bPBKDxpFBX1ibQyVE5rVW_PXwItdx9OaPlWmc/edit#gid=392311332&range=B19:O25"]},
"1667":{"identity":["auxesia","FSH","Valuable Northern-central Specimens",4,5541,1800,null,8000,10000,"1386",[[0,1822,122,"Catch collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,4000,0,0,[]]]],"spot":10218,"pool":[[52169,"Cosmic Hedgemole Cricket"],[52170,"Fishform: Aquaflow"],[52171,"Stacks Foliafin"],[52172,"Sylvan Strand"],[52173,"Fishform: Aquapure"]],"supply":[1386,1965,52244,"Stellar Salmon Roe",999],"uses":0,"duty":[41278,0],"times":null,"steps":["Enable Collect. Stacks Foliafin (!, 13–15 s on roe) is reported moochable. On the mooch, Sylvan Strand (!!, 32–35 s) reported average 1000 and large 2000–2400; Fishform: Aquapure (!!!, 32–39 s) average 1500 and large 3000–3600.","Four Aquapure at observed large low values would exceed 10000; three can fall short. Use Prize Catch or Patience II for an eligible mooch fish and Stellar Hookset on a promising mooch bite when ready and allowed. Confirm actual accepted score.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Valuable_Northern-central_Specimens&oldid=1334265","https://docs.google.com/spreadsheets/d/11SoWf-bPBKDxpFBX1ibQyVE5rVW_PXwItdx9OaPlWmc/edit#gid=392311332&range=B26:O32"]},
"1668":{"identity":["auxesia","FSH","Aquatic Mechanism Distribution Survey",4,5540,1800,null,4070,4720,"1387",[[0,1823,117,"Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",7,3320,0,0,[]]]],"spot":10219,"pool":[[52174,"Perchsplorer"],[52175,"Nervure Driftwood"],[52176,"Chlorotic Smelt"],[52177,"Barkscale"],[52178,"Nervure Taproot"],[52179,"Orchidelirium Principal"]],"supply":[1387,1965,52244,"Stellar Salmon Roe",10],"uses":0,"duty":[0,0],"times":null,"steps":["Only the best individual fish counts. Target Chlorotic Smelt (!, 10–13 s on roe), then Mooch. Orchidelirium Principal (!!!, 15–18 s on mooch) reported average 6500–7740 and large 11230–11540, both above 4720 at observed values. Nervure Taproot (!!, 15–19 s) large 4090–4300 and Barkscale (!!, 6–8 s) large 3460–3530 are below Gold at those observations.","Ten bait. Patience II costs 560 GP plus 50 per correct hookset; Prize Catch costs 200 GP before casting. Maintain eligibility for Mooch and inspect actual remaining bait and best score. Do not assume mooch timing applies to roe or that cancellation returns bait.","Community bite observations are in seconds; the timing protocol and Chum status are not established. Score ranges are reported observations, not bounds, stat thresholds or a Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Aquatic_Mechanism_Distribution_Survey&oldid=1334269","https://docs.google.com/spreadsheets/d/11SoWf-bPBKDxpFBX1ibQyVE5rVW_PXwItdx9OaPlWmc/edit#gid=1487097737&range=B12:O19"]},
// Increment 51: limited bait and collectability targeting, with community lure eligibility.
"473":{"identity":["sinus-ardorum","FSH","Rare Aquatic Specimens",4,5208,1800,null,3000,3500,"27",[[0,30,118,"Catch collectables with limited bait and achieve the target score.\nCollectability will be scored.",1,1500,0,0,[]]]],"spot":10065,"pool":[[45784,"Bluemoon Loach"],[45785,"Lunar Raiamas"],[45786,"Preceptor Betta"],[45787,"Lunar Academician"],[45788,"Skipping Star"]],"supply":[27,310,45958,"Lunar Fruit Worm",10],"uses":0,"duty":[0,0],"times":null,"steps":["Enable Collect. Community targets: Lunar Academician and Skipping Star (both !!); Lunar Raiamas is a reported frequent unwanted catch. Use Ambitious Lure during a cast when targeting strong jaws.","After landing Lunar Raiamas, consider Surface Slap (200 GP) before a new cast. After a productive eligible target instead, consider Identical Cast (350 GP); it replaces Slap and cannot repeat on consecutive casts. Prize Catch (200 GP) before the next cast makes a large fish, not a guaranteed target or collectability tier.","Gross GP: Slap + Prize Catch + three lure uses = 460 GP; Identical Cast + Prize Catch = 550 GP, without lure on the repeat cast. Patience II + four correct hooksets costs 760 GP before other actions; use Powerful Hookset for the reported !! targets while Inefficient Hooking is active. Compare actual remaining GP and bait, not theoretical regeneration.","Ten bait; track live displayed score after each accepted collectable. If a useful target produces insufficient score, repeat only if the live action is available. No species-specific score conversion or minimum collectability; do not assume cancellation refunds bait."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Rare_Aquatic_Specimens&oldid=1025540","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"991":{"identity":["phaenna","FSH","EX: Red Cosmomaggot Field Test",5,5291,1800,null,5540,14060,"496",[[0,695,117,"Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",7,2360,0,0,[]]]],"spot":10134,"pool":[[47556,"White Starburst"],[47557,"Skippingway"],[47558,"Glass Coral"],[47559,"Blown Bubble"],[47560,"Cobalt Horn"]],"supply":[496,1100,47693,"Red Cosmomaggots",15],"uses":0,"duty":[0,0],"times":null,"steps":["Target Cobalt Horn: community hidden-fish table reports eligibility for its special cue after one Ambitious Lure use. The reported dark-horn cue means the fish is eligible on this cast, not that it will bite or be Gold size.","Prize Catch before casting costs 200 GP; one, two or three lure uses during a cast add 10, 30 or 60 GP total (210, 230 or 260 GP gross). Big-game Fishing costs two Angler’s Art stacks and increases the chance of an especially large specimen, not its guaranteed size.","Only the best individual fish contributes. Keep the live best score and remaining 15-bait supply in view. Stop spending once 14060 is reached; no measured Cobalt Horn size distribution, bite window, bait-saving cancellation or Gold guarantee."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX:_Red_Cosmomaggot_Field_Test&oldid=1025221","https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Ambitious_Lure&oldid=1499108"]},
"1339":{"identity":["oizys","FSH","EX: Large Mutant Distribution Survey",5,5428,1800,null,7390,14790,"1134",[[0,1412,117,"Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",7,3140,0,0,[]]]],"spot":10182,"pool":[[50174,"Upside-down Squeaker"],[50175,"Inverted Lungfish"],[50176,"Pseudosaucer"],[50177,"Iron Thornytooth"],[50178,"Elongated Cameroceras"]],"supply":[1134,1657,50241,"Freshwater Arthrolure",10],"uses":0,"duty":[0,0],"times":null,"steps":["Target Elongated Cameroceras: community hidden-fish table reports its sharp-silhouette cue becomes possible from the second Ambitious Lure use. Two uses cost 30 GP gross; a third costs 30 more. Neither the cue nor the third use guarantees the catch.","For a size-focused cast, Prize Catch plus two/three lure uses costs 230/260 GP gross. Big-game Fishing consumes two Angler’s Art stacks; Thaliak’s Favor instead consumes three to restore 150 GP. Choose based on the live stack balance and available GP; do not count future stacks or restoration above the GP cap.","Only the best individual fish contributes; ten bait. Check whether the current best score reaches 14790 before casting again. No verified bite window, size threshold by species, cancellation refund or success probability."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX:_Large_Mutant_Distribution_Survey_(Oizys)&oldid=1330690","https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Ambitious_Lure&oldid=1499108"]},
"1342":{"identity":["oizys","FSH","EX: Gravitational Sphere Impact",5,5430,1800,null,4000,6000,"1137",[[0,1415,122,"Catch collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,1600,0,0,[]]]],"spot":10185,"pool":[[50191,"Oizykelp"],[50192,"Geras Cloud"],[50193,"Magnetic Needler"],[50194,"Pseudonautilus"],[50195,"Marine Magnet"]],"supply":[1137,1660,50244,"Cosmokrill",999],"uses":0,"duty":[41278,0],"times":null,"steps":["Enable Collect and confirm mission availability (community reports Clear Skies and Development Log 5). Target Marine Magnet: the community hidden-fish table reports its knifelike-form cue becomes possible from the second Ambitious Lure use. Two uses cost 30 GP gross; three cost 60 GP. No guaranteed catch.","Stellar Hookset is the reported duty action: when the live icon is ready, it negates Inefficient Hooking and improves the caught fish rating. Check readiness rather than treating the raw zero use-count as no action or unlimited uses. For other bites during Patience use the appropriate hookset.","Compare 230/260 GP gross for Prize Catch plus two/three lure uses against Patience II (560 GP) plus appropriate 50 GP hooksets and separate lure costs. Use Big-game Fishing only when eligible with two Angler’s Art; do not pre-spend hypothetical stacks.","This is accumulated collectability score, not best individual size. Track the displayed gain from each accepted collectable toward 6000. No verified score conversion, minimum stat or normal/Chum bite window."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX:_Gravitational_Sphere_Impact&oldid=1198652","https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Ambitious_Lure&oldid=1499108","https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Stellar_Hookset&oldid=1334431"]},
// Increment 50: exact supply, spot and objective joins; conditional size and target guidance.
"452":{"identity":["sinus-ardorum","FSH","Large Aquatic Specimens",1,5207,1800,null,630,1280,"6",[[0,9,117,"Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",7,540,0,0,[]]]],"spot":10044,"pool":[[45696,"Melancholia"],[45697,"Hop-shrimp"],[45698,"Blue Cichlid"]],"supply":[6,299,45947,"Cosmoth Pupa",5],"uses":0,"duty":[0,0],"times":null,"steps":["Use Cosmoth Pupa in the marked mission area. Confirm the live supply and objective.","Five bait only; the best individual fish determines score, so do not add catch scores or assume extra small fish help. Bronze 540, Silver 630, Gold 1280.","At the mission's effective level, prioritize successful hooks. If size actions such as Prize Catch or Patience are actually available, use them only as appropriate; under Patience use the eligible hookset. Do not assume level-100 actions survive synchronization.","Track the best live score after each catch. Once Gold is reached, finish as directed; otherwise conserve the remaining bait and accept RNG. No verified species-size ranking or bait-saving cancellation rule."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Large_Aquatic_Specimens&oldid=1056291","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"969":{"identity":["phaenna","FSH","Opalescent Crossing Distribution Survey",1,5288,1800,null,16100,16500,"474",[[0,673,113,"Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,2,0,[]]]],"spot":10112,"pool":[[47434,"Pearl Shell"],[47435,"Cobalt Bijou"],[47436,"Lampwork Cucumber"]],"supply":[474,1089,47682,"Cosmobait Ball",999],"uses":0,"duty":[0,0],"times":[1610,1650],"steps":["Use Cosmobait Ball in the marked mission area. Confirm the live supply and objective.","Catch two different species, not two copies of one fish. Start with ordinary Hook and track which species have registered. Chum costs 100 GP and is optional when available.","The mission is level 10; do not rely on higher-level duplicate suppression or multi-hook actions unless actually available. No verified bite discrimination. Finish within 150 seconds for the reported Gold deadline."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Opalescent_Crossing_Distribution_Survey&oldid=1056558","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"972":{"identity":["phaenna","FSH","West Beaconveil Distribution Survey",2,5287,1800,null,14700,15400,"477",[[0,676,114,"Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,0,[[47446,1],[47447,1]]]]],"spot":10115,"pool":[[47444,"Glass Stitcher"],[47445,"Glass Jellyfish"],[47446,"Untitled Work No. 11"],[47447,"Glass Ribbon-arm"]],"supply":[477,1090,47683,"Cosmic Crane Fly",999],"uses":0,"duty":[0,0],"times":[1470,1540],"steps":["Use Cosmic Crane Fly in the marked mission area. Confirm the live supply and objective.","Catch one Untitled Work No. 11 and one Glass Ribbon-arm. Glass Stitcher and Glass Jellyfish are not the required targets. Once a target registers, switch attention to the missing target.","Use Chum if affordable and unlocked. Do not spend GP on Identical Cast or extra copies of a completed target; no reliable bite distinction or species-specific hook yield is verified. Finish within 260 seconds for the reported Gold deadline."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=West_Beaconveil_Distribution_Survey&oldid=1056561","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1326":{"identity":["oizys","FSH","Large Aquatic Resource Emergency",2,5425,1800,null,20800,26000,"1121",[[0,1399,119,"Achieve the target score within the time limit.\nSize of fish will be scored.",6,5200,0,0,[]]]],"spot":10169,"pool":[[50110,"Voyaging Loach"],[50111,"Inverted Trout"],[50112,"Foregone Goby"],[50113,"Temporal Staff"]],"supply":[1121,1649,50233,"Cosmoworm",999],"uses":0,"duty":[0,0],"times":null,"steps":["Use Cosmoworm in the marked mission area. Confirm the live supply and objective.","The objective scores fish size, not the single largest catch. Track the live accumulated score: Bronze 5200, Silver 20800, Gold 26000. The conversion from fish length to points is not verified.","If available, use Patience with the appropriate hookset to bias large fish; reserve GP for the hookset, not just the initial buff. If unavailable or GP is low, continue ordinary catches and judge actual score gain. No verified species ranking or catch-count requirement."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Large_Aquatic_Resource_Emergency&oldid=1196778","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1340":{"identity":["oizys","FSH","EX: Dune Resource Emergency I",5,5429,1800,null,29600,37000,"1135",[[0,1413,119,"Achieve the target score within the time limit.\nSize of fish will be scored.",6,7400,0,0,[]]]],"spot":10183,"pool":[[50179,"Moros Scorpion"],[50180,"Moros Crab"],[50181,"Inverted Hornhelm"],[50182,"Stygian Pseudomander"],[50183,"Ironsand Lizard"],[50184,"Oddweight Ironsand Lizard"]],"supply":[1135,1664,50248,"Cosmojerky",999],"uses":0,"duty":[0,0],"times":null,"steps":["Use Cosmojerky in the marked mission area. Confirm the live supply and objective.","Track live size-based score: Bronze 7400, Silver 29600, Gold 37000. Do not assume a per-fish conversion or largest-only scoring.","When available, compare actual score gain from ordinary catches with Prize Catch (200 GP) or Patience II (560 GP plus 50 GP per eligible hookset). Big-game Fishing costs two Angler's Art stacks; Thaliak's Favor uses three stacks to restore 150 GP. Preserve GP for hooks; switch to ordinary catches if the budget is exhausted. No verified best species or optimal rotation."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%3A_Dune_Resource_Emergency_I&oldid=1197820","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
// Increment 49: community-reported speed objectives, exact pinned supply and fish pool joins.
"451":{"identity":["sinus-ardorum","FSH","Lunch Emergency",1,5206,1800,null,16700,16900,"5",[[0,8,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,5,[]]]],"spot":10043,"pool":[[45693,"Astacus Lamentorum"],[45694,"Lunar Tilapia"],[45695,"Lunar Blue Guppy"]],"supply":[5,299,45947,"Cosmoth Pupa",999],"uses":0,"duty":[0,0],"times":[1670,1690],"steps":["Fish with Cosmoth Pupa in this mission's marked area. Reported pool: Astacus Lamentorum, Lunar Tilapia, Lunar Blue Guppy. Confirm the live objective and timer before casting.","All fish in the mission pool contribute to the 5-fish quota. Keep casting rather than targeting a particular size. Consider Chum only when unlocked and affordable; without confirmed multihook yields do not assume that a specific species or action will produce more than one fish.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Lunch_Emergency&oldid=1056290","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"458":{"identity":["sinus-ardorum","FSH","Environmental Inspection",2,5206,1800,null,15000,15400,"12",[[0,15,114,"Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,0,[[45717,1],[45718,1]]]]],"spot":10050,"pool":[[45715,"Astacus Lamentorum"],[45716,"Starcrier"],[45717,"Weepingeye"],[45718,"Lunar Eel"]],"supply":[12,301,45949,"Cosmic Crane Fly",999],"uses":0,"duty":[0,0],"times":[1500,1540],"steps":["Fish with Cosmic Crane Fly in this mission's marked area. Reported pool: Astacus Lamentorum, Starcrier, Weepingeye, Lunar Eel. Confirm the live objective and timer before casting.","Only Weepingeye and Lunar Eel count toward the two separate quotas. Catch and identify each; do not spend GP on extra copies of a completed quota. Consider Surface Slap on an unwanted species if eligible and unlocked; it is not a guarantee of either target.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Environmental_Inspection&oldid=1056297","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"470":{"identity":["sinus-ardorum","FSH","Supper Emergency",3,5209,1800,null,15100,15500,"24",[[0,27,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,13,[]]]],"spot":10062,"pool":[[45769,"Star Pleco"],[45770,"Lunar Grass Carp"],[45771,"Macrobrachium Lunaris"],[45772,"Ataxite"]],"supply":[24,307,45955,"Freshwater Arthrolure",999],"uses":0,"duty":[0,0],"times":[1510,1550],"steps":["Fish with Freshwater Arthrolure in this mission's marked area. Reported pool: Star Pleco, Lunar Grass Carp, Macrobrachium Lunaris, Ataxite. Confirm the live objective and timer before casting.","All fish in the mission pool contribute to the 13-fish quota. Keep casting rather than targeting a particular size. Consider Chum only when unlocked and affordable; without confirmed multihook yields do not assume that a specific species or action will produce more than one fish.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Supper_Emergency&oldid=1260973","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"474":{"identity":["sinus-ardorum","FSH","Foodstuff Emergency",4,5210,1800,null,14700,14850,"28",[[0,31,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,18,[]]]],"spot":10066,"pool":[[45789,"Moonrock Candy"],[45790,"Moongill"],[45791,"Darkside Bass"],[45792,"Lunar Sisterscale"],[45793,"Grand Crowntail Betta"]],"supply":[28,310,45958,"Lunar Fruit Worm",999],"uses":0,"duty":[0,0],"times":[1470,1485],"steps":["Fish with Lunar Fruit Worm in this mission's marked area. Reported pool: Moonrock Candy, Moongill, Darkside Bass, Lunar Sisterscale, Grand Crowntail Betta. Confirm the live objective and timer before casting.","Chum on successive casts is a reported RNG-dependent route. Alternatively, ordinary Double Hook or Triple Hook can be used on Grand Crowntail Betta, reported as a weak bite at 20+ seconds; other weak bites overlap. No Stellar Action Multihook is supplied. Confirm Betta by catching it normally first; if eligible, reserve 350 GP for Identical Cast and 700 GP for Triple Hook (1050 total before recovery). Restore GP before recasting if needed, and do not assume a fixed yield or a Chum-adjusted bite window.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Foodstuff_Emergency&oldid=1054281","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"965":{"identity":["phaenna","FSH","Aquatic Foodstuffs",1,5286,1800,null,16500,16800,"470",[[0,669,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,5,[]]]],"spot":10108,"pool":[[47422,"Macrobrachium Phaennense"],[47423,"Eelsplorer"],[47424,"Lehr Brotula"]],"supply":[470,1088,47681,"Cosmoth Pupa",999],"uses":0,"duty":[0,0],"times":[1650,1680],"steps":["Fish with Cosmoth Pupa in this mission's marked area. Reported pool: Macrobrachium Phaennense, Eelsplorer, Lehr Brotula. Confirm the live objective and timer before casting.","All fish in the mission pool contribute to the 5-fish quota. Keep casting rather than targeting a particular size. Consider Chum only when unlocked and affordable; without confirmed multihook yields do not assume that a specific species or action will produce more than one fish.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Aquatic_Foodstuffs_(Phaenna)&oldid=1056554","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"988":{"identity":["phaenna","FSH","Elemental-esque Aquaculture Specimens",4,5288,1800,null,14400,15100,"493",[[0,692,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,15,[]]]],"spot":10131,"pool":[[47530,"Pearl Shell"],[47531,"Cobalt Bijou"],[47532,"Selenium Herring"],[47533,"Codmonaut"],[47534,"Opalite Impesctor"]],"supply":[493,1099,47692,"Blue Stardust",999],"uses":0,"duty":[0,0],"times":[1440,1510],"steps":["Fish with Blue Stardust in this mission's marked area. Reported pool: Pearl Shell, Cobalt Bijou, Selenium Herring, Codmonaut, Opalite Impesctor. Confirm the live objective and timer before casting.","Community revision 1506820 reports three fish from Double Hook (400 GP) at around 3900+ Gathering on Codmonaut (strong tug) or Opalite Impesctor (weak tug), both reported after 18 seconds. Use this only as an unmodified-cast targeting cue, not a verified timing range or minimum stat. Confirm actual identity and yield; if uncertain or GP is low, use ordinary Hook. Chum may change timing; do not apply the 18-second cue to Chum casts.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Elemental-esque_Aquaculture_Specimens&oldid=1506820","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1320":{"identity":["oizys","FSH","Anomaly Impact Aquaculture Survey",1,5425,1800,null,16750,17000,"1115",[[0,1393,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,5,[]]]],"spot":10163,"pool":[[50090,"Voyaging Loach"],[50091,"Inverted Trout"],[50092,"Inverted Whitefish"]],"supply":[1115,1646,50230,"Cosmoth Pupa",999],"uses":0,"duty":[0,0],"times":[1675,1700],"steps":["Fish with Cosmoth Pupa in this mission's marked area. Reported pool: Voyaging Loach, Inverted Trout, Inverted Whitefish. Confirm the live objective and timer before casting.","All fish in the mission pool contribute to the 5-fish quota. Keep casting rather than targeting a particular size. Consider Chum only when unlocked and affordable; without confirmed multihook yields do not assume that a specific species or action will produce more than one fish.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Anomaly_Impact_Aquaculture_Survey&oldid=1196776","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1332":{"identity":["oizys","FSH","Anomaly Adaptation Aquaculture Survey",3,5427,1800,null,15100,15700,"1127",[[0,1405,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,12,[]]]],"spot":10175,"pool":[[50138,"Inverted Anchovy"],[50139,"Inverted Barracuda"],[50140,"Geras Seahorse"],[50141,"Rocky Sunfish"]],"supply":[1127,1653,50237,"Saltwater Arthrolure",999],"uses":3,"duty":[42059,3],"times":[1510,1570],"steps":["Fish with Saltwater Arthrolure in this mission's marked area. Reported pool: Inverted Anchovy, Inverted Barracuda, Geras Seahorse, Rocky Sunfish. Confirm the live objective and timer before casting.","All eligible fish contribute to the 12-fish quota. Inspect the live Multihook button (3 reported uses); combine it with an eligible multi-hook action only when you have confirmed a suitable species and sufficient GP. Confirm actual count after each catch; no fixed species yield is asserted.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Anomaly_Adaptation_Aquaculture_Survey&oldid=1196787","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1335":{"identity":["oizys","FSH","Edible Marine Life Survey",4,5427,1800,null,14300,15000,"1130",[[0,1408,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,22,[]]]],"spot":10178,"pool":[[50153,"Inverted Anchovy"],[50154,"Inverted Barracuda"],[50155,"Vacuum Worm"],[50156,"Pseudocrab"],[50157,"Ancient Oizys Fossil"]],"supply":[1130,1659,50243,"Saltwater Arthrolure",999],"uses":3,"duty":[42059,3],"times":[1430,1500],"steps":["Fish with Saltwater Arthrolure in this mission's marked area. Reported pool: Inverted Anchovy, Inverted Barracuda, Vacuum Worm, Pseudocrab, Ancient Oizys Fossil. Confirm the live objective and timer before casting.","All eligible fish contribute to the 22-fish quota. Inspect the live Multihook button (3 reported uses); combine it with an eligible multi-hook action only when you have confirmed a suitable species and sufficient GP. Confirm actual count after each catch; no fixed species yield is asserted.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Edible_Marine_Life_Survey&oldid=1196788","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1345":{"identity":["oizys","FSH","EX+: Voyager Relic Survey I",6,5430,540,null,2100,3000,"1140",[[0,1418,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,48,[]]]],"spot":10188,"pool":[[50208,"Oizykelp"],[50209,"Geras Cloud"],[50210,"Platinum Coral"],[50211,"Reliqued Bangle"],[50212,"Reliqued Ring"],[50213,"Reliqued Coin"]],"supply":[1140,1659,50243,"Saltwater Arthrolure",999],"uses":3,"duty":[42059,3],"times":[210,300],"steps":["Fish with Saltwater Arthrolure in this mission's marked area. Reported pool: Oizykelp, Geras Cloud, Platinum Coral, Reliqued Bangle, Reliqued Ring, Reliqued Coin. Confirm the live objective and timer before casting.","Reported route: three Reliqued Coin catches using Multihook and Triple Hook together, with 16 fish reported per successful combination. Use Prize Catch before the first two attempts if affordable, and Modest Lure to bias weak bites. Community reports a weak bite around 16–19 seconds; treat that window as a cue, not identification or a measured Chum window. Reliqued Coin is reported ineligible for Identical Cast. Replenish GP with available cordials or Thaliak's Favor between attempts; reserve 700 GP for Triple Hook plus any remaining lure costs. Verify actual catch counts before repeating.","GP planning: the reported three Triple Hooks alone cost 2100 GP across the mission; adding two Prize Catch actions costs 2500 GP before lures. One, two or three lure uses per cast add 10, 30 or 60 GP total. This is gross spend, not required maximum GP; recover between casts only when available, and keep 700 GP for the next Triple Hook. If the actual catch count falls short, check remaining quota, time and duty uses rather than assuming another 16-fish batch.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%2B%3A_Voyager_Relic_Survey_I&oldid=1211252","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1650":{"identity":["auxesia","FSH","Aquaculture Impact Survey",1,5537,1800,null,16750,17000,"1369",[[0,1805,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,5,[]]]],"spot":10201,"pool":[[52096,"Timberpond Skipper"],[52097,"Highwood Leaffish"],[52098,"Prochilodus Cosmica"]],"supply":[1369,1957,52236,"Cosmoth Pupa",999],"uses":0,"duty":[0,0],"times":[1675,1700],"steps":["Fish with Cosmoth Pupa in this mission's marked area. Reported pool: Timberpond Skipper, Highwood Leaffish, Prochilodus Cosmica. Confirm the live objective and timer before casting.","All fish in the mission pool contribute to the 5-fish quota. Keep casting rather than targeting a particular size. Consider Chum only when unlocked and affordable; without confirmed multihook yields do not assume that a specific species or action will produce more than one fish.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Aquaculture_Impact_Survey&oldid=1334249","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1662":{"identity":["auxesia","FSH","Aquatic Flora Distribution Survey",3,5539,1800,null,15100,15700,"1381",[[0,1817,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,12,[]]]],"spot":10213,"pool":[[52144,"Mossy Globule"],[52145,"Greatfrond Turtle"],[52146,"Soil Stirrer"],[52147,"Glade Platter"]],"supply":[1381,1962,52241,"Cosmic Tarantula",999],"uses":3,"duty":[42059,3],"times":[1510,1570],"steps":["Fish with Cosmic Tarantula in this mission's marked area. Reported pool: Mossy Globule, Greatfrond Turtle, Soil Stirrer, Glade Platter. Confirm the live objective and timer before casting.","All eligible fish contribute to the 12-fish quota. Inspect the live Multihook button (3 reported uses); combine it with an eligible multi-hook action only when you have confirmed a suitable species and sufficient GP. Confirm actual count after each catch; no fixed species yield is asserted.","Stop fishing when the live quota is met; complete the mission as required by the game before the reported deadline. Keep time for any required turn-in. No guaranteed Gold result."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Aquatic_Flora_Distribution_Survey&oldid=1334259","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},

"974":{"identity":["phaenna","FSH","Multi-purpose Bait Test",2,5287,1800,null,3000,4000,"479",[[0,678,116,"Catch the specified number of a variety of fish with limited bait.\nGreater variety will earn a higher score.",9,0,2,0,[]]]],"spot":10117,"pool":[[47452,"Glass Stitcher"],[47453,"Glass Discus"],[47454,"Phaenna's Arrow"],[47455,"Boro Bead"]],"supply":[479,1091,47684,"Cosmoworm",20],"uses":0,"times":null,"variety":true,"steps":["Use the supplied Cosmoworm; start by catching and identifying fish without spending GP on size. Mark each distinct species below. The two-type minimum is not the Gold score threshold.","Once a species is checked off, avoid spending GP on Identical Cast or multi-hooks solely for variety. If the most recent catch is a duplicate and Surface Slap is unlocked and eligible, spend 200 GP to exclude that species on the next hook; this does not exclude every previously caught fish.","At level 100, consider Modest or Ambitious Lure only when the bite class of a still-missing species is known from your own observations. Lures cost 10/20/30 GP, not a guaranteed species. With limited bait, prioritize unrecorded species; confirm actual score and bait after each catch."],"sources":["https://ffxiv.consolegameswiki.com/wiki/Multi-purpose_Bait_Test","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1325":{"identity":["oizys","FSH","Oizys Bait Suitability Testing",2,5426,1800,null,3000,4000,"1120",[[0,1398,116,"Catch the specified number of a variety of fish with limited bait.\nGreater variety will earn a higher score.",9,0,2,0,[]]]],"spot":10168,"pool":[[50106,"Inverted Skipper"],[50107,"Site Sleeper"],[50108,"Inverted Aoide"],[50109,"Megalith Axolotl"]],"supply":[1120,1649,50233,"Cosmoworm",20],"uses":0,"times":null,"variety":true,"steps":["Use the supplied Cosmoworm; start by catching and identifying fish without spending GP on size. Mark each distinct species below. The two-type minimum is not the Gold score threshold.","Once a species is checked off, avoid spending GP on Identical Cast or multi-hooks solely for variety. If the most recent catch is a duplicate and Surface Slap is unlocked and eligible, spend 200 GP to exclude that species on the next hook; this does not exclude every previously caught fish.","At level 100, consider Modest or Ambitious Lure only when the bite class of a still-missing species is known from your own observations. Lures cost 10/20/30 GP, not a guaranteed species. With limited bait, prioritize unrecorded species; confirm actual score and bait after each catch."],"sources":["https://ffxiv.consolegameswiki.com/wiki/Oizys_Bait_Suitability_Testing","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1655":{"identity":["auxesia","FSH","Auxesia Bait Suitability Testing",2,5538,1800,null,3000,4000,"1374",[[0,1810,116,"Catch the specified number of a variety of fish with limited bait.\nGreater variety will earn a higher score.",9,0,2,0,[]]]],"spot":10206,"pool":[[52112,"Fishform: Modulight"],[52113,"New Growth Carp"],[52114,"Fishform: Alluviscoop"],[52115,"Verdant Dancer"]],"supply":[1374,1960,52239,"Cosmoworm",20],"uses":0,"times":null,"variety":true,"steps":["Use the supplied Cosmoworm; start by catching and identifying fish without spending GP on size. Mark each distinct species below. The two-type minimum is not the Gold score threshold.","Once a species is checked off, avoid spending GP on Identical Cast or multi-hooks solely for variety. If the most recent catch is a duplicate and Surface Slap is unlocked and eligible, spend 200 GP to exclude that species on the next hook; this does not exclude every previously caught fish.","At level 100, consider Modest or Ambitious Lure only when the bite class of a still-missing species is known from your own observations. Lures cost 10/20/30 GP, not a guaranteed species. With limited bait, prioritize unrecorded species; confirm actual score and bait after each catch."],"sources":["https://ffxiv.consolegameswiki.com/wiki/Auxesia_Bait_Suitability_Testing","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},
"1670":{"identity":["auxesia","FSH","EX: Large Aquatic Organism Distribution Survey",5,5540,1800,null,8870,9610,"1389",[[0,1825,117,"Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",7,3770,0,0,[]]]],"spot":10221,"pool":[[52185,"Perchsplorer"],[52186,"Nervure Driftwood"],[52187,"Fishform: Aquacycle"],[52188,"Ripe Citrusfish"],[52189,"Fishform: Vegiclean"],[52190,"Topiary Carp"]],"supply":[1389,1966,52245,"Cosmic Honeybee",10],"uses":0,"times":null,"steps":["Target Topiary Carp for the largest-fish score. The community route reports that both it and Fishform: Vegiclean can give a ferocious bite. Do not identify the species from the tug alone.","With Prize Catch unlocked and at least 200 GP plus reserve, use it before casting; consider Ambitious Lure during the cast (10, 20, 30 GP). If Vegiclean is caught, consider Surface Slap before another Prize Catch and lure attempt. That sequence costs 410–460 GP before any regeneration, depending on lure uses. Slap is not a guarantee of Carp.","Check the displayed largest-fish score after each catch. Stop when Gold is reached or the live mission requires completion; otherwise preserve bait for another size attempt. Do not use multihook to add largest-fish scores or assume a minimum Perception."],"sources":["https://ffxiv.consolegameswiki.com/wiki/EX:_Large_Aquatic_Organism_Distribution_Survey","https://ffxiv.gamerescape.com/wiki/EX:_Large_Aquatic_Organism_Distribution_Survey"]},
  "1330": {
    "identity": [
      "oizys",
      "FSH",
      "Oceanic Impesctor Research",
      3,
      5427,
      1800,
      null,
      7390,
      12940,
      "1125",
      [
        [
          0,
          1403,
          120,
          "Catch large fish and achieve the target score within the time limit.\nLargest fish caught will be scored.",
          7,
          3140,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10173,
    "pool": [
      [
        50128,
        "Inverted Anchovy"
      ],
      [
        50129,
        "Magnetic Clam"
      ],
      [
        50130,
        "Calciferous Squid"
      ],
      [
        50131,
        "Geras Nautilus"
      ],
      [
        50132,
        "Pseudoshark"
      ]
    ],
    "supply": [
      1125,
      1654,
      50238,
      "Plump Cosmoworm",
      999
    ],
    "times": null,
    "uses": 0,
    "steps": [
      "Only the largest fish determines the score; do not spend GP on increasing the number caught. The community identifies Pseudoshark (!!!) as a promising specimen.",
      "Before casting, reserve 200 GP for Prize Catch to ensure a large catch if the hook succeeds. If the catch is not Pseudoshark or the displayed score is still below 12,940, repeat while GP and time allow. Big-game Fishing is an optional size aid when unlocked and two Angler’s Art stacks are available; it is not a guaranteed maximum."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Oceanic_Impesctor_Research",
      "https://ffxiv.gamerescape.com/wiki/Oceanic_Impesctor_Research"
    ]
  },
  "1333": {
    "identity": [
      "oizys",
      "FSH",
      "Collapsed Tunnel Specimen Survey",
      4,
      5428,
      1800,
      null,
      14400,
      15100,
      "1128",
      [
        [
          0,
          1406,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              50147,
              5
            ]
          ]
        ]
      ]
    ],
    "spot": 10176,
    "pool": [
      [
        50142,
        "Upside-down Squeaker"
      ],
      [
        50143,
        "Inverted Lungfish"
      ],
      [
        50144,
        "Wronghair Catfish"
      ],
      [
        50145,
        "Gravity Core"
      ],
      [
        50146,
        "Pseudomander"
      ],
      [
        50147,
        "Collapsed Sucker"
      ]
    ],
    "supply": [
      1128,
      1656,
      50240,
      "Stellar Salmon Roe",
      999
    ],
    "times": [
      1440,
      1510
    ],
    "uses": 1,
    "steps": [
      "Need five Collapsed Suckers. Seek !!! bites; Pseudomander is a competing catch. If you land Pseudomander, consider Surface Slap (200 GP) before the next cast. If the next bite is suitable and the game offers Multihook, use it with Triple Hook (700 GP) only when affordable.",
      "After landing the actual Collapsed Sucker, the reported repeat route is Identical Cast (350 GP), then Multihook with Double Hook (400 GP). Keep at least 750 GP for this combination before reserving more for other actions. Confirm the observed count; finish with additional ordinary catches if short."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Collapsed_Tunnel_Specimen_Survey",
      "https://ffxiv.gamerescape.com/wiki/Collapsed_Tunnel_Specimen_Survey"
    ]
  },
  "1343": {
    "identity": [
      "oizys",
      "FSH",
      "EX+: Dune Resource Emergency II",
      6,
      5429,
      210,
      null,
      27000,
      31000,
      "1138",
      [
        [
          0,
          1416,
          119,
          "Achieve the target score within the time limit.\nSize of fish will be scored.",
          6,
          12000,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10186,
    "pool": [
      [
        50196,
        "Moros Scorpion"
      ],
      [
        50197,
        "Moros Crab"
      ],
      [
        50198,
        "Moros Egg"
      ],
      [
        50199,
        "Desert Expanse Catfish"
      ],
      [
        50200,
        "Moros Saw"
      ],
      [
        50201,
        "Moros Sandworm"
      ]
    ],
    "supply": [
      1138,
      1665,
      50249,
      "Cosmic Sand Leech",
      999
    ],
    "times": null,
    "uses": 0,
    "steps": [
      "Time-restricted 4:00–7:59 ET mission; only 3:30 to score. Seek Moros Sandworm using Ambitious Lure, but retain other catches to build the live score.",
      "After confirming a useful !!! fish, the reported repeat is Identical Cast (350 GP), Prize Catch (200 GP), then Triple Hook (700 GP). That is 1250 GP total before lures and restoration; check each action at execution, use a cheaper eligible hook or ordinary Hook if necessary. Do not wait for an unaffordable combination. Aim for 31,000 displayed points; no fixed size-to-score formula."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Dune_Resource_Emergency_II",
      "https://ffxiv.gamerescape.com/wiki/EX%2B%3A_Dune_Resource_Emergency_II"
    ]
  },
  "1344": {
    "identity": [
      "oizys",
      "FSH",
      "EX+: Cosmokrill Testing",
      6,
      5427,
      360,
      null,
      4880,
      5680,
      "1139",
      [
        [
          0,
          1417,
          118,
          "Catch collectables with limited bait and achieve the target score.\nCollectability will be scored.",
          1,
          3680,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10187,
    "pool": [
      [
        50202,
        "Inverted Anchovy"
      ],
      [
        50203,
        "Inverted Barracuda"
      ],
      [
        50204,
        "Captivating Clam"
      ],
      [
        50205,
        "Geras Eel"
      ],
      [
        50206,
        "Mirrorshark"
      ],
      [
        50207,
        "Pseudosaurus"
      ]
    ],
    "supply": [
      1139,
      1660,
      50244,
      "Cosmokrill",
      10
    ],
    "times": null,
    "uses": 0,
    "steps": [
      "Clouds mission, six minutes and ten bait. Confirm Collect is active if required by the live mission. Seek !!! bites with Ambitious Lure and use Prize Catch (200 GP) before a cast to favor large collectables.",
      "After a productive confirmed catch, consider Identical Cast (350 GP) and Prize Catch (200 GP), if eligible, to repeat. Use Big-game Fishing (two Angler’s Art stacks) before a cast if available. Keep live collectability score in view; stop once 5,680 is reached. No conversion from fish length or raw collectability to score is assumed."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Cosmokrill_Testing",
      "https://ffxiv.gamerescape.com/wiki/EX%2B%3A_Cosmokrill_Testing"
    ]
  },
  "1654": {
    "identity": [
      "auxesia",
      "FSH",
      "Large Aquatic Specimen Distribution Survey",
      2,
      5537,
      1800,
      null,
      2040,
      3690,
      "1373",
      [
        [
          0,
          1809,
          117,
          "Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",
          7,
          1570,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10205,
    "pool": [
      [
        52108,
        "Timberpond Skipper"
      ],
      [
        52109,
        "Highwood Leaffish"
      ],
      [
        52110,
        "Fishform: Aquaclear"
      ],
      [
        52111,
        "Cosmic Belonesox"
      ]
    ],
    "supply": [
      1373,
      1959,
      52238,
      "Cosmic Crane Fly",
      5
    ],
    "times": null,
    "uses": 0,
    "steps": [
      "Five bait only: maximize individual size rather than number. If unlocked, use Prize Catch (200 GP) before casting and Ambitious Lure during the cast; community guidance favors !! bites.",
      "Check the live score after each catch; Gold is 3,690. Reserve enough GP to use size aids on the remaining bait when possible. Avoid treating a tug as certain identity, and do not assume an unlimited number of missed or canceled casts."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Large_Aquatic_Specimen_Distribution_Survey",
      "https://ffxiv.gamerescape.com/wiki/Large_Aquatic_Specimen_Distribution_Survey"
    ]
  },
  "1660": {
    "identity": [
      "auxesia",
      "FSH",
      "Botanifish Research",
      3,
      5539,
      1800,
      null,
      7390,
      12940,
      "1379",
      [
        [
          0,
          1815,
          120,
          "Catch large fish and achieve the target score within the time limit.\nLargest fish caught will be scored.",
          7,
          3140,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10211,
    "pool": [
      [
        52134,
        "Mossy Globule"
      ],
      [
        52135,
        "Sproutfin"
      ],
      [
        52136,
        "Radial Cichlid"
      ],
      [
        52137,
        "Pseudohedron"
      ],
      [
        52138,
        "Topiary Gar"
      ]
    ],
    "supply": [
      1379,
      1963,
      52242,
      "Gold Starfly Nymph",
      999
    ],
    "times": null,
    "uses": 0,
    "steps": [
      "Seek larger individual fish, not aggregate catch counts. A community approach is Patience II (560 GP) with Ambitious Lure and catching bites with the appropriate hookset (50 GP).",
      "Reserve GP for hooksets and do not combine this approach with ordinary multihooking. If short of GP or the action is locked, use Prize Catch (200 GP) before a cast when available. Retain the best live score; finish at 12,940 or above, not after a fixed number of fish."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Botanifish_Research",
      "https://ffxiv.gamerescape.com/wiki/Botanifish_Research"
    ]
  },
  "1663": {
    "identity": [
      "auxesia",
      "FSH",
      "Emerald Springs Specimen Survey",
      4,
      5539,
      1800,
      null,
      11600,
      12900,
      "1382",
      [
        [
          0,
          1818,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          [
            [
              52153,
              1
            ]
          ]
        ]
      ]
    ],
    "spot": 10214,
    "pool": [
      [
        52148,
        "Mossy Globule"
      ],
      [
        52149,
        "Greatfrond Turtle"
      ],
      [
        52150,
        "Cosmocarp"
      ],
      [
        52151,
        "Netroot Tortoise"
      ],
      [
        52152,
        "Arowana Analog"
      ],
      [
        52153,
        "Topiary Megagar"
      ]
    ],
    "supply": [
      1382,
      1965,
      52244,
      "Stellar Salmon Roe",
      999
    ],
    "times": [
      1160,
      1290
    ],
    "uses": 1,
    "steps": [
      "Seek Arowana Analog using Ambitious Lure on a cast and check the identity of a !!! catch. On a confirmed Arowana Analog, the community route uses Identical Cast followed by Multihook and Double Hook to activate Intuition (750 GP before lures). The required count and duration are not established here.",
      "Once Intuition appears, seek Topiary Megagar with Ambitious Lure and use a live mooch opportunity only if offered. Surface Slap cancels an existing mooch opportunity; do not use it on a fish you intend to mooch. Catch one confirmed Topiary Megagar before the cutoff. If Intuition fails to activate, check live prerequisites rather than assuming success."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Emerald_Springs_Specimen_Survey",
      "https://ffxiv.gamerescape.com/wiki/Emerald_Springs_Specimen_Survey"
    ]
  },
  "1665": {
    "identity": [
      "auxesia",
      "FSH",
      "Aquatic Mechanism Operational Survey",
      4,
      5540,
      1800,
      null,
      14300,
      15000,
      "1384",
      [
        [
          0,
          1820,
          115,
          "Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          22,
          []
        ]
      ]
    ],
    "spot": 10216,
    "pool": [
      [
        52159,
        "Perchsplorer"
      ],
      [
        52160,
        "Nervure Driftwood"
      ],
      [
        52161,
        "Auxesian Marjoram"
      ],
      [
        52162,
        "Fishform: Aquamotion"
      ],
      [
        52163,
        "Nervure Corntail"
      ]
    ],
    "supply": [
      1384,
      1967,
      52246,
      "Freshwater Arthrolure",
      999
    ],
    "times": [
      1430,
      1500
    ],
    "uses": 3,
    "steps": [
      "All fish count toward 22. Keep casting and use ordinary Hook for catches while seeking Fishform: Aquamotion or Nervure Corntail; both are community-reported candidates for a high-yield repeat.",
      "After confirming either candidate, spend 350 GP on Identical Cast and use one Multihook with Triple Hook (700 GP) if both are available and affordable at the actual bite. This is 1050 GP before regeneration or restoration; do not assume you can fund it. If short, consider Double Hook only if eligible, or keep catching. Never assume a fixed yield."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Aquatic_Mechanism_Operational_Survey",
      "https://ffxiv.gamerescape.com/wiki/Aquatic_Mechanism_Operational_Survey"
    ]
  },
  "1673": {
    "identity": [
      "auxesia",
      "FSH",
      "EX+: Western Nervure Cultivation Survey",
      6,
      5540,
      480,
      null,
      2500,
      3150,
      "1392",
      [
        [
          0,
          1828,
          115,
          "Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          26,
          []
        ]
      ]
    ],
    "spot": 10224,
    "pool": [
      [
        52202,
        "Perchsplorer"
      ],
      [
        52203,
        "Nervure Driftwood"
      ],
      [
        52204,
        "Autumn's Wealth"
      ],
      [
        52205,
        "Chlorotic Butterfly"
      ],
      [
        52206,
        "Pileus Corn Dace"
      ],
      [
        52207,
        "Verdant Veil"
      ]
    ],
    "supply": [
      1392,
      1964,
      52243,
      "Red Cosmomaggots",
      999
    ],
    "times": [
      250,
      315
    ],
    "uses": 2,
    "steps": [
      "Clear Skies mission: 26 fish. Use Modest Lure to seek Verdant Veil (reported !!!), but take other bites rather than wasting the short time limit.",
      "On a confirmed Verdant Veil, prioritize one repeat using Identical Cast (350 GP) with Multihook and Triple Hook (700 GP) when affordable at the bite; Double Hook (400 GP) is the cheaper alternative. The reported combined yields are 16 and 10 respectively, not guaranteed at your gathering rating. Keep count and use the second duty action where it can close the actual gap."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Western_Nervure_Cultivation_Survey",
      "https://ffxiv.gamerescape.com/wiki/EX%2B%3A_Western_Nervure_Cultivation_Survey"
    ]
  }
};
// Sinus Ardorum direct spreadsheet observations, reconciled with pinned mission and supply records.
Object.assign(fishDecisionRows,{
"454":{"identity":["sinus-ardorum","FSH","Aquatic Foodstuffs",1,5209,1800,null,1300,1500,"8",[[0,11,121,"Achieve the target score within the time limit.\nNumber and size of fish will be scored.",1,1000,0,0,[]]]],"spot":10046,"pool":[[45702,"Star Pleco"],[45703,"Lunar Axolotl"],[45704,"Lunar Catfish"]],"supply":[8,299,45947,"Cosmoth Pupa",999],"uses":0,"duty":[0,0],"times":null,"scoreMode":"sum","steps":["Lunar Catfish has the highest reported contribution here (300 ordinary / 600 large). The medium-tug Axolotl overlaps it, so do not assume a bite identifies Catfish. At level 10, take eligible catches; use size actions only if actually available.","Reported species observations: Star Pleco: 9–14 s ! (ordinary 50; large 100) · Lunar Axolotl: 8–14 s !! (ordinary 150; large 300) · Lunar Catfish: 10–16 s !! (ordinary 300; large 600). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Aquatic_Foodstuffs_(Sinus_Ardorum)&oldid=1260974","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=853053302&range=A3:R7"]},
"456":{"identity":["sinus-ardorum","FSH","Assorted Alchemical Materials",1,5207,1800,null,5200,5500,"10",[[0,13,119,"Achieve the target score within the time limit.\nSize of fish will be scored.",6,2000,0,0,[]]]],"spot":10048,"pool":[[45708,"Melancholia"],[45709,"High Noontide Oscar"],[45710,"Hopping Fish"]],"supply":[10,300,45948,"Moon Ball",999],"uses":0,"duty":[0,0],"times":null,"scoreMode":"sum","steps":["Hopping Fish has the highest recorded size-score observations. Its 13–18 s medium tug overlaps High Noontide Oscar at 13–14 s; use actual catches and live accumulated score. Take other bites rather than assuming the highest scorer is guaranteed. Confirm level-appropriate actions.","Reported species observations: Melancholia: 8–13 s ! (ordinary 310–710; large 730–770) · High Noontide Oscar: 8–14 s !! (ordinary 470–1080; large 1100–1170) · Hopping Fish: 13–18 s !! (ordinary 1120–2110; large 2250–2350). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Assorted_Alchemical_Materials&oldid=1056295","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=852829229&range=A8:R12"]},
"457":{"identity":["sinus-ardorum","FSH","Big Fish",2,5209,1800,null,2040,3690,"11",[[0,14,117,"Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",7,1570,0,0,[]]]],"spot":10049,"pool":[[45711,"Star Pleco"],[45712,"Lunar Grass Carp"],[45713,"Lover's Staff"],[45714,"Nightscale"]],"supply":[11,301,45949,"Cosmic Crane Fly",5],"uses":0,"duty":[0,0],"times":null,"scoreMode":"best","steps":["Only the best individual fish counts. Large Lunar Grass Carp, Lover's Staff and Nightscale have reported ratings exceeding Gold 3690; large Star Pleco observations fall short. Nightscale has the longest reported window, but skipping early bites can waste limited bait. Prize Catch costs 200 GP if unlocked and available (1000 GP gross across five casts). Patience costs 200 GP plus 50 GP for each appropriate hookset during the buff; check remaining duration and use live action availability.","Reported species observations: Star Pleco: 9–15 s ! (ordinary 1310–2920; large 2960–3120) · Lunar Grass Carp: 9–16 s !! (ordinary 1700–3640; large 3700–3920) · Lover's Staff: 13–23 s !! (ordinary 2210–4700; large 4900–5070) · Nightscale: 24–33 s !! (ordinary 3010–6050; large 7040–7450). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Big_Fish_(Stellar_Mission)&oldid=1056296","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=853053302&range=A15:R20"]},
"459":{"identity":["sinus-ardorum","FSH","Polarized Dyes",2,5208,1800,null,1500,2000,"13",[[0,16,121,"Achieve the target score within the time limit.\nNumber and size of fish will be scored.",1,1000,0,0,[]]]],"spot":10051,"pool":[[45719,"Bluemoon Loach"],[45720,"Lunar Raiamas"],[45721,"Lunar Salmon"],[45722,"Lunar Aetherlouse"]],"supply":[13,301,45949,"Cosmic Crane Fly",999],"uses":0,"duty":[0,0],"times":null,"scoreMode":"sum","steps":["Lunar Aetherlouse has the highest reported contribution (300 ordinary / 600 large); its longer light tug is distinct from the other light species in these observations, not a guaranteed cutoff. Patience and its correct hooksets, if available, can favor large catches; confirm actual score before spending more GP.","Reported species observations: Bluemoon Loach: 8–13 s ! (ordinary 50; large 100) · Lunar Raiamas: 9–16 s !! (ordinary 100; large 200) · Lunar Salmon: 14–24 s !! (ordinary 200; large 400) · Lunar Aetherlouse: 16–25 s ! (ordinary 300; large 600). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Polarized_Dyes&oldid=1056298","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=902894607&range=A9:R14"]},
"461":{"identity":["sinus-ardorum","FSH","Fish Sauce Ingredients",2,5206,1800,null,31000,37000,"15",[[0,18,119,"Achieve the target score within the time limit.\nSize of fish will be scored.",6,20000,0,0,[]]]],"spot":10053,"pool":[[45727,"Astacus Lamentorum"],[45728,"Starcrier"],[45729,"Weeping Cichlid"],[45730,"Yellowcheek"]],"supply":[15,302,45950,"Cosmoworm",999],"uses":0,"duty":[0,0],"times":null,"scoreMode":"sum","steps":["Yellowcheek has the highest reported large size ratings; its medium-tug window overlaps Weeping Cichlid. Favor larger catches if actions are unlocked, but count all live contributions. Avoid treating reported endpoints as guaranteed or refusing all shorter catches.","Reported species observations: Astacus Lamentorum: 8–15 s ! (ordinary 1020–2370; large 2390–2540) · Starcrier: 9–16 s !! (ordinary 1890–4200; large 4250–4510) · Weeping Cichlid: 15–24 s !! (ordinary 2730–4920; large 5590–5890) · Yellowcheek: 21–35 s !! (ordinary 4260–6720; large 7500–7850). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Fish_Sauce_Ingredients&oldid=1056300","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=1399559468&range=A20:R25"]},
"462":{"identity":["sinus-ardorum","FSH","Aquatic Samples",2,5208,1800,null,300,1000,"16",[[0,19,122,"Catch collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,200,0,0,[]]]],"spot":10054,"pool":[[45731,"Bluemoon Loach"],[45732,"Lunar Raiamas"],[45733,"Hopping Star"],[45734,"Blue-peppered Platy"]],"supply":[16,301,45949,"Cosmic Crane Fly",999],"uses":0,"duty":[0,0],"times":null,"scoreMode":"sum","steps":["Reported large Hopping Star (1000–1090) and Blue-peppered Platy (1200–1270) can individually reach Gold 1000 in these observations. Their ordinary/average cells are ambiguous and deliberately omitted. Their tug and time windows overlap other species. Enable collectable fishing as required, favor large catches with eligible actions, and inspect the live score rather than assuming a large catch guarantees Gold.","Reported species observations: Bluemoon Loach: 7.5–13 s ! · Lunar Raiamas: 9–16 s !! · Hopping Star: 13–22 s !! (large 1000–1090) · Blue-peppered Platy: 10–19 s ! (large 1200–1270). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Aquatic_Samples&oldid=1056301","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=902894607&range=A15:R20"]},
"465":{"identity":["sinus-ardorum","FSH","Preserved Foodstuffs",3,5206,1800,null,3500,3700,"19",[[0,22,121,"Achieve the target score within the time limit.\nNumber and size of fish will be scored.",1,3000,0,0,[]]]],"spot":10057,"pool":[[45744,"Astacus Lamentorum"],[45745,"Starcrier"],[45746,"Rainbow Tear"],[45747,"Ammoonite"],[45748,"Lunar Coelacanth"]],"supply":[19,304,45952,"Cosmolarva",999],"uses":0,"duty":[41278,0],"times":null,"scoreMode":"sum","steps":["Lunar Coelacanth is the only reported heavy tug and has the largest recorded contribution. Use Stellar Hookset when lit on a promising bite and follow the actual hookset status; the source does not establish a finite use count. Keep the live score and do not assume a fixed catch yield.","Reported species observations: Astacus Lamentorum: 9–15 s ! (ordinary 50; large 100) · Starcrier: 9–16 s !! (ordinary 100; large 200) · Rainbow Tear: 17–24 s ! (ordinary 150; large 300) · Ammoonite: 17–31 s !! (ordinary 200; large 400) · Lunar Coelacanth: 22–36 s !!! (ordinary 500; large 1000). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Preserved_Foodstuffs&oldid=1056304","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=1399559468&range=A27:R33"]},
"471":{"identity":["sinus-ardorum","FSH","Alchemical Resources",3,5211,1800,null,44000,50000,"25",[[0,28,119,"Achieve the target score within the time limit.\nSize of fish will be scored.",6,35000,0,0,[]]]],"spot":10063,"pool":[[45773,"Lunar Scorpion"],[45774,"Moonwhip"],[45775,"Polypus Arsenici"],[45776,"Wiwaxia"],[45777,"Atopodentatus"]],"supply":[25,308,45956,"Blue Worm",999],"uses":0,"duty":[0,0],"times":null,"scoreMode":"sum","steps":["Atopodentatus has the highest reported large size ratings; medium bites overlap Wiwaxia and Polypus Arsenici. Use size-enhancing actions when available and monitor accumulated score. No unique bite identity or known catch rate.","Reported species observations: Lunar Scorpion: 8–15 s ! (ordinary 1360–2920; large 2960–3110) · Moonwhip: 9–16 s ! (ordinary 1580–3620; large 3710–3910) · Polypus Arsenici: 11–19 s !! (ordinary 2320–3870; large 4070–4310) · Wiwaxia: 12–22 s !! (ordinary 2540–5380; large 5570–5890) · Atopodentatus: 17–29 s !! (ordinary 3380–6980; large 7390–7860). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Alchemical_Resources&oldid=1056310","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=1967276148&range=A10:R16"]},
"478":{"identity":["sinus-ardorum","FSH","EX: Assorted Alchemical Materials",5,5209,1800,null,34000,36000,"32",[[0,35,119,"Achieve the target score within the time limit.\nSize of fish will be scored.",6,30000,0,0,[]]]],"spot":10070,"pool":[[45820,"Star Pleco"],[45821,"Lunar Grass Carp"],[45822,"Moonlit Snakehead"],[45823,"Southeastern Pike"],[45824,"Lunarsword Snook"],[45825,"Lamentorum Garpike"]],"supply":[32,310,45958,"Lunar Fruit Worm",999],"uses":0,"duty":[0,0],"times":null,"scoreMode":"sum","steps":["Lamentorum Garpike has the highest reported large size ratings (9350–9760) and the sheet reports Identical Cast is unavailable for it. Lunarsword Snook is an alternative reported high scorer. Use eligible size actions; don't spend GP on an unavailable repeat or extrapolate a guaranteed catch count.","Reported species observations: Star Pleco: 8–15 s ! (ordinary 1250–2770; large 2970–3130) · Lunar Grass Carp: 9–16 s !! (ordinary 1590–3590; large 3700–3920) · Moonlit Snakehead: 16–20 s ! (ordinary 1430–3300; large 3320–3530) · Southeastern Pike: 13.5–16 s !! (ordinary 1990–4330; large 4430–4710) · Lunarsword Snook: 17.5–21 s !! (ordinary 3330–7070; large 7410–7840) · Lamentorum Garpike: 23–28 s !! (ordinary 4190–9210; large 9350–9760). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX:_Assorted_Alchemical_Materials&oldid=1004710","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=853053302&range=A29:R36"]},
"479":{"identity":["sinus-ardorum","FSH","EX: Aetherial Falls Experiment",5,5214,1800,null,2250,2650,"33",[[0,36,118,"Catch collectables with limited bait and achieve the target score.\nCollectability will be scored.",1,1500,0,0,[]]]],"spot":10071,"pool":[[45831,"Ctenophora Lunaris"],[45832,"Protomyke #721"],[45833,"Argonauta Lunaris"],[45834,"Nadirichthys"],[45835,"Atolla Jellyfish"]],"supply":[33,316,45964,"Cosmic Leech",10],"uses":0,"duty":[0,0],"times":null,"scoreMode":"sum","steps":["Collectable targets are Nadirichthys and Atolla Jellyfish. The latter has higher reported contributions, but both are medium tugs and share the 17-second endpoint. Take eligible collectables and inspect actual score; do not reject bites solely by this cue. Ten bait: Patience II costs 560 GP plus 50 GP per appropriate hookset while active; one activation plus ten hooksets would cost 1060 GP gross if all occurred within its duration. Prize Catch costs 200 GP each, or 2000 GP gross for ten; these are separate budgeting examples, not a guaranteed route. Thaliak's Favor restores 150 GP for three Angler's Art stacks when available.","Reported species observations: Ctenophora Lunaris: 7–12 s ! · Protomyke #721: 7–12 s !! · Argonauta Lunaris: 14–25 s ! · Nadirichthys: 14–17 s !! (ordinary 200; large 400–600) · Atolla Jellyfish: 17–28 s !! (ordinary 500; large 1000–1500). Sheet reports one fish for Double and Triple Hook in every listed row; do not assume a quantity gain.","Community bite observations are in seconds; timing protocol and Chum status are not established. Score observations are not guaranteed bounds, stat requirements or Gold routes."],"sources":["https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX:_Aetherial_Falls_Experiment&oldid=1054211","https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=1599622355&range=A3:R9"]}
});
// I54: bounded species observations; exact single-bait mission records.
Object.assign(fishDecisionRows,{
  "460": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "Southeast Well Ecological Survey",
      2,
      5209,
      1800,
      null,
      3000,
      4000,
      "14",
      [
        [
          0,
          17,
          116,
          "Catch the specified number of a variety of fish with limited bait.\nGreater variety will earn a higher score.",
          9,
          0,
          2,
          0,
          []
        ]
      ]
    ],
    "spot": 10052,
    "pool": [
      [
        45723,
        "Star Pleco"
      ],
      [
        45724,
        "Pinkmoon Cichlid"
      ],
      [
        45725,
        "Lunar Sole"
      ],
      [
        45726,
        "Silver Sturgeon"
      ]
    ],
    "supply": [
      14,
      301,
      45949,
      "Cosmic Crane Fly",
      20
    ],
    "uses": 0,
    "duty": [
      0,
      0
    ],
    "times": null,
    "variety": true,
    "steps": [
      "Twenty bait; two distinct species are required for completion, with displayed Gold 4000. The sheet reports 1000 per distinct species, independently of size; verify actual score rather than assuming this conversion. Use the checklist, avoid repeating a species intentionally, and use Surface Slap only on a confirmed duplicate if unlocked.",
      "Observed Star Pleco 9–15 s !; Pinkmoon Cichlid 9–16 s !; Lunar Sole 9–16 s !!. The sheet calls the fourth fish White Sturgeon, whereas the pinned item and wiki identify Silver Sturgeon; omit its disputed timing. Do not infer a unique species from the overlapping light bites.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Southeast_Well_Ecological_Survey",
      "https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=853053302&range=A9:R14"
    ]
  },
  "1341": {
    "identity": [
      "oizys",
      "FSH",
      "EX: Desert Burrow Environmental Survey",
      5,
      5431,
      1800,
      null,
      12000,
      15000,
      "1136",
      [
        [
          0,
          1414,
          121,
          "Achieve the target score within the time limit.\nNumber and size of fish will be scored.",
          1,
          3000,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10184,
    "pool": [
      [
        50185,
        "Burrow Shrimp"
      ],
      [
        50186,
        "Pseudoturtle"
      ],
      [
        50187,
        "Burrow Clam"
      ],
      [
        50188,
        "Inverted Bass"
      ],
      [
        50189,
        "Pseudosnake"
      ],
      [
        50190,
        "Ruined Relic"
      ]
    ],
    "supply": [
      1136,
      1657,
      50241,
      "Freshwater Arthrolure",
      999
    ],
    "uses": 1,
    "duty": [
      42059,
      1
    ],
    "times": null,
    "scoreMode": "sum",
    "steps": [
      "Ruined Relic is the valuable reported medium-tug target (16–20.5 s; 1250 ordinary, 2500 large). Inverted Bass overlaps (16.5–20 s). Catch a confirmed bass and use Surface Slap if eligible; then prepare Prize Catch and the single Multihook duty action before casting, use Ambitious Lure when available and Triple Hook on the promising medium bite if GP permits. Community route reports six large Relics = 15000, sufficient for Gold if reproduced. Do not assume the yield or target identity; check actual score. Identical Cast reportedly cannot repeat Ruined Relic.",
      "Other reported bites: Burrow Shrimp 6–10 s !; Pseudoturtle 7.5–12.5 s !!; Burrow Clam 14.5–17.5 s !; Pseudosnake 9.5–11 s !!. The first three score 50 ordinary/100 large, Bass and Pseudosnake 100/200. Reserve the single duty use for a promising cast.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/EX:_Desert_Burrow_Environmental_Survey",
      "https://docs.google.com/spreadsheets/d/1WumUzytw2Pon9aTAGn20Wtb5h94nM7qg8CIaVHvghc0/edit#gid=174319827&range=A5:M12"
    ]
  },
  "1656": {
    "identity": [
      "auxesia",
      "FSH",
      "Large Aquatic Specimen Collection",
      2,
      5537,
      1800,
      null,
      20800,
      26000,
      "1375",
      [
        [
          0,
          1811,
          119,
          "Achieve the target score within the time limit.\nSize of fish will be scored.",
          6,
          5200,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10207,
    "pool": [
      [
        52116,
        "Timberpond Skipper"
      ],
      [
        52117,
        "Highwood Leaffish"
      ],
      [
        52118,
        "Stargazy Perch"
      ],
      [
        52119,
        "Timberpond Muskellunge"
      ]
    ],
    "supply": [
      1375,
      1960,
      52239,
      "Cosmoworm",
      999
    ],
    "uses": 0,
    "duty": [
      0,
      0
    ],
    "times": null,
    "scoreMode": "sum",
    "steps": [
      "Favor larger specimens with unlocked size actions and correct hooksets. Timberpond Muskellunge has the highest observed large ratings (7560–7740), followed by Stargazy Perch (5620–5830); shorter medium bites also contribute. Patience II is only an option if unlocked at your actual mission level.",
      "Reported observations: Timberpond Skipper 10–14 s !, ordinary 440–640, large 730–770; Highwood Leaffish 10–18 s !!, 1750–2510/3710–3890; Stargazy Perch 12–19 s !!, ordinary 2850/large 5620–5830; Timberpond Muskellunge 27–29 s !!, ordinary 5690/large 7560–7740. Inspect live accumulated score.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Large_Aquatic_Specimen_Collection",
      "https://docs.google.com/spreadsheets/d/11SoWf-bPBKDxpFBX1ibQyVE5rVW_PXwItdx9OaPlWmc/edit#gid=887843577&range=A21:M26"
    ]
  },
  "1671": {
    "identity": [
      "auxesia",
      "FSH",
      "EX: Large Mutant Distribution Survey",
      5,
      5542,
      1800,
      null,
      48000,
      60000,
      "1390",
      [
        [
          0,
          1826,
          119,
          "Achieve the target score within the time limit.\nSize of fish will be scored.",
          6,
          12000,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10222,
    "pool": [
      [
        52191,
        "Fishform: Alluvimix"
      ],
      [
        52192,
        "Soaking Betta"
      ],
      [
        52193,
        "Fishform: Alluvimark"
      ],
      [
        52194,
        "Indicoresin Trahira"
      ],
      [
        52195,
        "Turquoise Vine"
      ]
    ],
    "supply": [
      1390,
      1966,
      52245,
      "Cosmic Honeybee",
      999
    ],
    "uses": 0,
    "duty": [
      0,
      0
    ],
    "times": null,
    "scoreMode": "sum",
    "steps": [
      "Available during the reported 04:00–07:59 ET window, subject to development unlock. Both community sources report number and size contribute despite the size-only mission text. Turquoise Vine is the valuable reported target: 12–16 s !!, ordinary 12750–14220, large 20390–21610, Double Hook 3 / Triple Hook 5. Community route suggests Prize Catch then Ambitious Lure; the rare cue is “A fluid shadow flits through the water!” Catch and Slap a confirmed Alluvimark if needed, then attempt a promising medium bite with Double Hook if eligible. Three large Vines at the reported low endpoint would total 61170; this is conditional arithmetic, not a guarantee.",
      "Other reported observations: Alluvimix 7–10 s ! (1060–1270/1480–1490); Soaking Betta 8–13 s ! (460–540/960); Alluvimark 11–15 s !! (1570–2900/2950–3130); Indicoresin Trahira 20–24 s !! (1700–3030/3820–3910). Do not treat overlapping windows as unique species.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/EX:_Large_Mutant_Distribution_Survey_(Auxesia)",
      "https://docs.google.com/spreadsheets/d/11SoWf-bPBKDxpFBX1ibQyVE5rVW_PXwItdx9OaPlWmc/edit#gid=2144238074&range=A5:M11"
    ]
  },
  "1674": {
    "identity": [
      "auxesia",
      "FSH",
      "EX+: Stratostone Shores Environmental Survey",
      6,
      5543,
      540,
      null,
      16200,
      18200,
      "1393",
      [
        [
          0,
          1829,
          121,
          "Achieve the target score within the time limit.\nNumber and size of fish will be scored.",
          1,
          8100,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10225,
    "pool": [
      [
        52208,
        "Skylit Petal"
      ],
      [
        52209,
        "Indigo Pulpscale"
      ],
      [
        52210,
        "Sylvan Core"
      ],
      [
        52211,
        "Fishform: Aquameter"
      ],
      [
        52212,
        "Bluebloom"
      ],
      [
        52213,
        "Crabby Indicolite"
      ]
    ],
    "supply": [
      1393,
      1964,
      52243,
      "Red Cosmomaggots",
      999
    ],
    "uses": 0,
    "duty": [
      41278,
      0
    ],
    "times": null,
    "scoreMode": "sum",
    "steps": [
      "Clouds and development unlock required; nine minutes. Crabby Indicolite is the only reported heavy tug and highest contribution (2000 ordinary/4000 large). Community suggests Stellar Hookset on heavy bites when Triple Hook is unaffordable, or Prize Catch before casting and Triple Hook if GP permits. Verify live duty availability and effect; no finite use count established. Bluebloom also has useful points. Compare actual accumulated score.",
      "Reported observations: Skylit Petal 13–15 s ! (50/100); Indigo Pulpscale 7–12 s !! (100/200); Sylvan Core 13–16 s !! (150/300); Fishform: Aquameter 25–32 s ! (100/200); Bluebloom 18–20 s !! (1000/2000); Crabby Indicolite 20–28 s !!! (2000/4000). Sheet reports ordinary Double/Triple yields 2/3; check actual yield.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/EX%2B:_Stratostone_Shores_Environmental_Survey",
      "https://docs.google.com/spreadsheets/d/11SoWf-bPBKDxpFBX1ibQyVE5rVW_PXwItdx9OaPlWmc/edit#gid=1351404642&range=A5:M12"
    ]
  }
});
// Increment 55: Phaenna size and accumulated-score decisions.
Object.assign(fishDecisionRows,{
  "970": {
    "identity": [
      "phaenna",
      "FSH",
      "Large Mutant Cultivated Specimens",
      1,
      5287,
      1800,
      null,
      8000,
      10000,
      "475",
      [
        [
          0,
          674,
          119,
          "Achieve the target score within the time limit.\nSize of fish will be scored.",
          6,
          2000,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10113,
    "pool": [
      [
        47437,
        "Glass Stitcher"
      ],
      [
        47438,
        "Biodome"
      ],
      [
        47439,
        "Roseveil Bijou"
      ]
    ],
    "supply": [
      475,
      1089,
      47682,
      "Cosmobait Ball",
      999
    ],
    "uses": 0,
    "duty": [
      0,
      0
    ],
    "times": null,
    "scoreMode": "sum",
    "steps": [
      "Use the live accumulated size score; the community describes size points as ilms ×100. At level 10, use only unlocked actions; do not assume Prize Catch, Patience, Double Hook or Triple Hook are available. No measured size range or preferred species is established.",
      "Reported bites: Glass Stitcher 8–14 s !; Biodome 8–14 s !!; Roseveil Bijou 13–18 s !!. Overlapping medium bites do not identify a fish. Check the displayed score after each catch.",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Large_Mutant_Cultivated_Specimens&oldid=1056559",
      "https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=1302914181&range=A11:M15"
    ]
  },
  "975": {
    "identity": [
      "phaenna",
      "FSH",
      "Emergency Bulk Provision Procurement",
      2,
      5286,
      1800,
      null,
      20800,
      26000,
      "480",
      [
        [
          0,
          679,
          119,
          "Achieve the target score within the time limit.\nSize of fish will be scored.",
          6,
          5200,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10118,
    "pool": [
      [
        47456,
        "Macrobrachium Phaennense"
      ],
      [
        47457,
        "Eelsplorer"
      ],
      [
        47458,
        "Gymnarchus"
      ],
      [
        47459,
        "Inlay Ray"
      ]
    ],
    "supply": [
      480,
      1092,
      47685,
      "Goocrawler",
      999
    ],
    "uses": 0,
    "duty": [
      0,
      0
    ],
    "times": null,
    "scoreMode": "sum",
    "steps": [
      "Prioritize larger medium-tug fish where possible; Inlay Ray has the highest reported large observations (7420–7730) and Gymnarchus 5690–5860. With live accumulated score, four rays each contributing 7420 would exceed 26000; this is arithmetic, not a catch or yield guarantee. Use size-enhancing actions only when unlocked and affordable.",
      "Reported bites and ordinary/large ratings: Macrobrachium Phaennense 9–15 s ! (880–950/1500–1550); Eelsplorer 9–16 s !! (2040–2460/3840–3880); Gymnarchus 13–23 s !! (4740/5690–5860); Inlay Ray 20–33 s !! (4390/7420–7730).",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Emergency_Bulk_Provision_Procurement&oldid=1056564",
      "https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=858629583&range=A29:M34"
    ]
  },
  "979": {
    "identity": [
      "phaenna",
      "FSH",
      "Central Soda-lime Channel Distribution Survey",
      3,
      5290,
      1800,
      null,
      2400,
      3000,
      "484",
      [
        [
          0,
          683,
          121,
          "Achieve the target score within the time limit.\nNumber and size of fish will be scored.",
          1,
          600,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10122,
    "pool": [
      [
        47485,
        "Glass Dahlia"
      ],
      [
        47486,
        "Fishy Jellyfish"
      ],
      [
        47487,
        "Glass Skeleton"
      ],
      [
        47488,
        "Blue Pane"
      ],
      [
        47489,
        "Crystallized Throwstone"
      ]
    ],
    "supply": [
      484,
      1094,
      47687,
      "Magnelarva",
      999
    ],
    "uses": 0,
    "duty": [
      41278,
      0
    ],
    "times": null,
    "scoreMode": "sum",
    "steps": [
      "Crystallized Throwstone is the sole reported heavy tug and most valuable observed species (500 ordinary/1000 large). The sheet reports Identical Cast eligibility. Try Prize Catch before casting if affordable; check Stellar Hookset availability on a promising heavy bite. Three catches contributing 1000 each would meet 3000; no fixed hook yield or duty-use count is established.",
      "Reported bites and ordinary/large points: Glass Dahlia ~9 s ! (50/100); Fishy Jellyfish ~10 s !! (100/200); Glass Skeleton ~16 s ! (150/300); Blue Pane 22–32 s !! (200/400); Throwstone 20–35 s !!! (500/1000).",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Central_Soda-lime_Channel_Distribution_Survey&oldid=1056568",
      "https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=718379953&range=A4:M10"
    ]
  },
  "985": {
    "identity": [
      "phaenna",
      "FSH",
      "Saltpeter Shore Large Resources",
      3,
      5293,
      1800,
      null,
      32000,
      40000,
      "490",
      [
        [
          0,
          689,
          119,
          "Achieve the target score within the time limit.\nSize of fish will be scored.",
          6,
          8000,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10128,
    "pool": [
      [
        47514,
        "Untitled Work No. 288"
      ],
      [
        47515,
        "Desertingway"
      ],
      [
        47516,
        "Ammochronologist"
      ],
      [
        47517,
        "Polarized Eel"
      ],
      [
        47518,
        "Quicksand Mantaroid"
      ]
    ],
    "supply": [
      490,
      1097,
      47690,
      "Magnebug",
      999
    ],
    "uses": 0,
    "duty": [
      0,
      0
    ],
    "times": null,
    "scoreMode": "sum",
    "steps": [
      "Target Quicksand Mantaroid when possible; large observations 5610–7820 and reported Identical Cast eligibility. Polarized Eel large observations 5630–5860 are also useful. Check the live score rather than assuming the reported values or multihook gains. The ambiguous ordinary Mantaroid range is excluded.",
      "Reported bites: Untitled Work No. 288 8–16 s ! (1530–2850/3020–3130); Desertingway 11–15 s ! (3580/3810); Ammochronologist 12–18 s !! (2470–3100/4160); Polarized Eel 15–22.5 s !! (4140/5630–5860); Quicksand Mantaroid 18–28 s !! (large 5610–7820).",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Saltpeter_Shore_Large_Resources&oldid=1185458",
      "https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=64538036&range=A12:M18"
    ]
  },
  "992": {
    "identity": [
      "phaenna",
      "FSH",
      "EX: Large River Resources",
      5,
      5292,
      1800,
      null,
      22000,
      27500,
      "497",
      [
        [
          0,
          696,
          119,
          "Achieve the target score within the time limit.\nSize of fish will be scored.",
          6,
          5500,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10135,
    "pool": [
      [
        47561,
        "Kissing Counterfeit"
      ],
      [
        47562,
        "Float Cloud"
      ],
      [
        47563,
        "Navy Coelacanth"
      ],
      [
        47564,
        "Obsidian Mussel"
      ],
      [
        47565,
        "Glass Sculptor"
      ],
      [
        47566,
        "Prismatic Cluster"
      ]
    ],
    "supply": [
      497,
      1102,
      47695,
      "Freshwater Arthrolure",
      999
    ],
    "uses": 0,
    "duty": [
      0,
      0
    ],
    "times": null,
    "scoreMode": "sum",
    "steps": [
      "Prismatic Cluster has the highest reported large observations (11260–11660), followed by Glass Sculptor (9380–9390) and Navy Coelacanth (7680–7860). Three Cluster catches at 11260 each would exceed 27500 if those contributions actually register. Use Prize Catch when available; do not assume reported Double/Triple Hook yields also apply to large fish.",
      "Reported bites: Kissing Counterfeit 10–12 s ! (large 2330); Float Cloud 10–14 s ! (550/1110); Navy Coelacanth 18–20 s !! (large 7680–7860); Obsidian Mussel 14–16 s !! (large 3920); Glass Sculptor 18–21 s !! (3990/9380–9390); Prismatic Cluster 23–28 s !! (8510/11260–11660).",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%3A_Large_River_Resources&oldid=1025222",
      "https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=729719685&range=A12:M19"
    ]
  }
});
// I55 dual crafting route; linked to pinned crafting catalog recipe and gathering recipe group.
Object.assign(fishDecisionRows,{
  "508": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "EX: Processed Aquatic Metals",
      5,
      5209,
      1200,
      null,
      1800,
      2700,
      "454",
      [
        [
          0,
          515,
          135,
          "Catch supplies as a fisher and craft items as a blacksmith.\nHigh-quality items will earn a higher score.",
          1,
          900,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10088,
    "pool": [
      [
        45913,
        "Star Pleco"
      ],
      [
        45914,
        "Lunar Grass Carp"
      ],
      [
        45915,
        "Full Moon Catfish"
      ],
      [
        45916,
        "Lunar Longhair"
      ],
      [
        45917,
        "Heavy Ataxite "
      ]
    ],
    "supply": [
      454,
      313,
      45961,
      "Freshwater Arthrolure",
      999
    ],
    "uses": 0,
    "duty": [
      0,
      0
    ],
    "times": null,
    "craft": {
      "job": "BSM",
      "rawLink": "374",
      "recipe": 36672,
      "output": "Survey Ataxite Ingot",
      "ingredients": [
        {
          "item": 45917,
          "amount": 7
        },
        {
          "item": 48233,
          "amount": 1
        }
      ]
    },
    "steps": [
      "Fish for Heavy Ataxite (item #45917), then switch to Blacksmith and find mission #508 or recipe #36672, Survey Ataxite Ingot, in the Crafting tab. Each synthesis requires 7 Heavy Ataxite and 1 Cosmic Container (20 supplied). The pinned crafting recipe and wiki agree on ingredients.",
      "Community observations: Heavy Ataxite 14.5–18 s !!!, Lunar Longhair 9–11.5 s !!!. The sheet reports 4/7 fish with Double/Triple Hook on Heavy Ataxite; wiki reports 7 with Triple Hook and no Identical Cast. Consider Triple Hook on a promising later heavy bite if GP permits; do not assume identification or seven guaranteed fish. Wiki and sheet call another pool member Lunar Catfish, while the pinned catalog says Full Moon Catfish; omit its disputed timing.",
      "Wiki reports 300 points for NQ and 900 for HQ ingots, fish contribute zero. Three HQ ingots would reach 2700, requiring 21 Heavy Ataxite and 3 containers if all three crafts succeed; allow time for job change and synthesis. Use the existing crafting solver with your actual stats; check the live score and turn-in.",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%3A_Processed_Aquatic_Metals&oldid=1004502",
      "https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=853053302&range=A45:O52"
    ]
  },
  "511": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "EX+: Eel Rations",
      6,
      5210,
      1200,
      null,
      1800,
      2700,
      "457",
      [
        [
          0,
          518,
          138,
          "Catch supplies as a fisher and craft items as a culinarian.\nHigh-quality items will earn a higher score.",
          1,
          900,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10091,
    "pool": [
      [
        45929,
        "Moonrock Candy"
      ],
      [
        45930,
        "Moongill"
      ],
      [
        45931,
        "Waxscale"
      ],
      [
        45932,
        "Corydoras Lunaris"
      ],
      [
        45933,
        "Inanity Eel"
      ],
      [
        45934,
        "Hollow Eel"
      ]
    ],
    "supply": [
      457,
      311,
      45959,
      "Lunar Baitbugs",
      999
    ],
    "uses": 0,
    "duty": [
      0,
      0
    ],
    "times": null,
    "craft": {
      "job": "CUL",
      "rawLink": "377",
      "recipe": 36684,
      "output": "Eel Ration",
      "ingredients": [
        {
          "item": 45934,
          "amount": 1
        },
        {
          "item": 48233,
          "amount": 1
        }
      ]
    },
    "steps": [
      "Requires Moon Dust and the reported Gold prerequisites EX+: Loporrit Dietary Improvement III and EX+: Fine-grade Water Filter Materials III. Fish for Hollow Eel (item #45934); then switch to Culinarian and find mission #511 or recipe #36684, Eel Ration, in the Crafting tab. Each synthesis needs 1 Hollow Eel and 1 Cosmic Container (20 supplied). The pinned recipe and wiki agree on ingredients.",
      "Hollow Eel is the sole reported heavy tug, 19.5–23 s; community sheet records 1/1 for Double/Triple Hook, so do not plan around a quantity gain. Moonrock Candy 6–10 s !; Moongill 7.5–13 s !!; Waxscale 10–19 s !!; Corydoras Lunaris 7–11 s !. Sheet and wiki call a different pool member Infinity Eel, pinned source Inanity Eel; omit that disputed bite window.",
      "Use the existing crafting solver with live Culinarian stats. Verify remaining time, synthesis quality, mission score and delivery in game. No independently established NQ/HQ point conversion for this mission; do not transfer #508's conversion.",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%2B%3A_Eel_Rations&oldid=1020317",
      "https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=882693868&range=A48:O55"
    ]
  }
});
function fishMissionDecision(m,fisher){
  const row=fishDecisionRows[m?.id];
  if(!row||!Array.isArray(m.objectives))return null;
  try{if(JSON.stringify(fishSpeedSignature(m))!==JSON.stringify(row.identity))return null;}catch{return null;}
  if(fisher?.source?.commit!==sourceCommit||fisher.source.sheets?.FishingSpot!==fisherSheet||fisher.source.sheets?.Item!==itemSheet||!Array.isArray(fisher.spots))return null;
  const spots=fisher.spots.filter(s=>s.id===row.spot);
  if(spots.length!==1||spots[0].placeNameId!==m.placeNameId||JSON.stringify(spots[0].fish)!==JSON.stringify(row.pool.map(f=>f[0]))||row.pool.some(([id,n])=>fisher.names?.[id]!==n))return null;
  const [supplyId,infoId,item,name,count]=row.supply;
  if(row.craft&&(m.craftJob!==row.craft.job||m.raw?.WKSMissionRecipe!==row.craft.rawLink))return null;
  const objective=m.objectives[0];
  if(row.duty&&(objective.raw?.TemporaryAction!==row.duty[0]||objective.raw?.TemporaryActionCount!==row.duty[1]))return null;
  return {...(row.craft?{craft:{...row.craft,ingredients:row.craft.ingredients.map(i=>({...i}))}}:{}),...(row.scoreMode?{scoreMode:row.scoreMode}:{}),...(row.variety?{variety:{minimum:objective.raw.RequiredFishVariety,pool:row.pool.map(([item,name])=>({item,name}))}}:{}),spot:row.spot,bait:{supplyId,infoId,item,name,count},multihookUses:row.uses,quantity:objective.raw.RequiredFishQuantity||null,targets:objective.items.map(i=>({item:i.item,quantity:i.quantity,name:fisher.names[i.item]})),goldScore:m.gold,silverScore:m.silver,deadline:row.times?{silverRemaining:row.times[0],goldRemaining:row.times[1],goldElapsed:m.timeLimitSec-row.times[1]}:null,steps:[...row.steps],sources:[...row.sources]};
}
// Manual arithmetic only: one prospective catch of the user's entered score.
function fishObservedCatchPlan(m,fisher,score,bait,contribution){
  const model=fishMissionDecision(m,fisher);
  if(!model?.scoreMode)throw Error('No observation planner for this mission');
  const current=observedWhole(score),remainingBait=observedWhole(bait,model.bait.count),next=observedWhole(contribution);
  const projected=remainingBait===0?null:model.scoreMode==='best'?Math.max(current,next):current+next;
  if(projected!==null&&!Number.isSafeInteger(projected))throw Error('Score exceeds safe range');
  return {mode:model.scoreMode,remainingBait,currentGap:Math.max(0,model.goldScore-current),projected,projectedGap:projected===null?null:Math.max(0,model.goldScore-projected)};
}
// Manual species checklist; no inferred variety-to-score or bait-to-catch conversion.
function fishLimitedVarietyPlan(m,fisher,caught,bait,score){
  const model=fishMissionDecision(m,fisher);
  if(!model?.variety||!Array.isArray(caught)||new Set(caught).size!==caught.length||caught.some(id=>!model.variety.pool.some(p=>p.item===id)))throw Error('Invalid mission species');
  const remainingBait=observedWhole(bait,model.bait.count),current=observedWhole(score);
  return {remainingBait,minimumGap:Math.max(0,model.variety.minimum-caught.length),goldGap:Math.max(0,model.goldScore-current),missing:model.variety.pool.filter(p=>!caught.includes(p.item)),allSpeciesSeen:caught.length===model.variety.pool.length};
}

// Sequential, relic-oriented and critical delivery routes. Exact ordered source identities,
// including both delivery objectives, duty actions and required-item info rows.
const fishSequenceRows={"463":{"identity":["sinus-ardorum","FSH","Northwestern Water Inspection",2,5207,1800,null,12500,13000,"17",[[0,20,113,"Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,4,0,0,0,24,[]]]],"spot":10055,"pool":[[45735,"Melancholia"],[45736,"Hopped-on Leaffish"],[45737,"Lunar Discus"],[45738,"Solar Flarefish"]],"baits":[{"supply":17,"info":301,"item":45949,"name":"Cosmic Crane Fly","count":999},{"supply":17,"info":302,"item":45950,"name":"Cosmoworm","count":999}],"kind":"variety","times":[1250,1300],"steps":["All four species in this pool are required; count each once. Start with one supplied bait, then switch to the other when only repeats remain. Exact species-to-bait mapping is unverified.","Do not spend 400/700 GP on Double/Triple Hook for duplicate fish. If unlocked, use Surface Slap (200 GP) on a confirmed repeat, rather than a missing species. Preserve GP for Chum (100 GP) when useful; no verified time window."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/Northwestern_Water_Inspection","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"467":{"identity":["sinus-ardorum","FSH","Absolute Specimen",3,5207,1800,null,5540,6280,"21",[[0,24,120,"Catch large fish and achieve the target score within the time limit.\nLargest fish caught will be scored.",7,3690,0,0,0,0,24,[]]]],"spot":10059,"pool":[[45754,"Melancholia"],[45755,"Mooncrystal Perch"],[45756,"Lunar Prismfish"],[45757,"Gold Hopping Fish"],[45758,"Lunar Bichir"]],"baits":[{"supply":21,"info":305,"item":45953,"name":"Lunar Larva","count":999}],"kind":"largest","times":null,"steps":["Use the live best-fish score, not total catch count. Compare catches in this five-species pool; once a promising fish is identified, prioritize another larger specimen of that species rather than accumulating smaller fish.","Prize Catch (200 GP) before casting can favor large size; consider Patience only if the relevant hooksets are available. Multihook quantity is not a verified way to improve this largest-fish objective. Stop at the live Gold threshold."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/Absolute_Specimen","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"484":{"identity":["sinus-ardorum","FSH","EX: Aquatic Inspection II",5,5209,1800,483,14700,15700,"38",[[0,41,114,"Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,0,0,0,26,[[0,198,45846,1]]]]],"spot":10076,"pool":[[45841,"Star Pleco"],[45842,"Lunar Grass Carp"],[45843,"Moonlit Snakehead"],[45844,"Moonbeam"],[45845,"Moongate Cod"],[45846,"Lunar Sturgeon"]],"baits":[{"supply":38,"info":311,"item":45959,"name":"Lunar Baitbugs","count":999}],"kind":"specified","times":[1470,1570],"steps":["After Aquatic Inspection I, start the Moonbeam → Moongate Cod → Lunar Sturgeon mooch chain. Community route reports Precision Hookset for Moonbeam and Powerful Hookset for Sturgeon when Patience applies.","Keep eligible large Moonbeam or Moongate Cod for Mooch immediately; if Mooch is unavailable, check Mooch II (100 GP, cooldown) rather than casting away a usable chain. Confirm the live hookset for the middle fish; do not assume every tug identifies a target.","Only one Lunar Sturgeon is required. Avoid wasting GP on multihook; finish on the live target confirmation."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%3A_Aquatic_Inspection_II","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"486":{"identity":["sinus-ardorum","FSH","EX: Fine-grade Water Filter Materials II",5,5206,1800,485,15900,16200,"40",[[0,43,113,"Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,5,0,0,0,23,[]]]],"spot":10078,"pool":[[45847,"Astacus Lamentorum"],[45848,"Teardrop Knifefish"],[45849,"Weeping Crab"],[45850,"Silvermoon Tilapia"],[45851,"Weeping Minnow"]],"baits":[{"supply":40,"info":311,"item":45959,"name":"Lunar Baitbugs","count":999},{"supply":40,"info":312,"item":45960,"name":"Stellar Salmon Roe","count":999}],"kind":"variety","times":[1590,1620],"steps":["After Fine-grade Water Filter Materials I, collect each of the five listed species. Switch between the two supplied baits if catches repeat; exact bait partition is unverified.","Use Surface Slap on a confirmed duplicate only if available; multihook adds no new species. Retain GP for a conditional Chum or another Slap; do not use a fixed bite timer. Confirm the next stage appears in game."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%3A_Fine-grade_Water_Filter_Materials_II","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"487":{"identity":["sinus-ardorum","FSH","EX+: Fine-grade Water Filter Materials III",6,5210,270,486,9600,12300,"41",[[0,44,121,"Achieve the target score within the time limit.\nNumber and size of fish will be scored.",1,7900,0,0,41278,0,27,[]]]],"spot":10079,"pool":[[45877,"Moonrock Candy"],[45878,"Moongill"],[45879,"Darkside Bass"],[45880,"Opal Guppy"],[45881,"Harbor Fang"],[45882,"Deepmoon Cabomba"]],"baits":[{"supply":41,"info":313,"item":45961,"name":"Freshwater Arthrolure","count":999}],"kind":"score","times":null,"steps":["After stage II, prepare GP for size and quantity in the short 270-second stage. Stellar Hookset (source action #41278) is available; use only when lit, on a bite worth the rating increase, and follow the live Patience status.","Fruity Snacks' stage III guide description suggests prioritizing the longer light bite for Stellar Hookset; no verified cutoff here. Track actual points from each catch, and use the duty action again only when the game allows. Do not equate a tug or a fixed catch count with Gold."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Fine-grade_Water_Filter_Materials_III","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/","https://www.youtube.com/watch?v=BdmMqGlg_7Y","https://ffxiv.consolegameswiki.com/wiki/Stellar_Hookset"]},"542":{"identity":["sinus-ardorum","FSH","Edible Fish",1,5208,1200,null,0,0,"411",[[0,579,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,25,[[0,289,45937,3]]],[1,580,144,"Deliver items to the designated location.",10,0,0,0,0,0,39,[]]]],"spot":10092,"pool":[[45935,"Bluemoon Loach"],[45936,"Lamentorum Geayi"],[45937,"Moon Bluetail"]],"baits":[{"supply":411,"info":318,"item":45966,"name":"Etheirys Ball","count":999}],"kind":"delivery","times":null,"steps":["Catch 3 Moon Bluetail; Bluemoon Loach or Lamentorum Geayi do not satisfy the objective. Fish at the reported mission location (X/Y 15.8, 19.3); verify the live mission marker.","Use ordinary Hook outside Patience. If unlocked and GP permits, consider Surface Slap (200 GP) on an actually caught non-target; no confirmed multihook yield or unique tug for this objective.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 12.2, 20.1). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"15.8, 19.3","turn":"12.2, 20.1"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Edible_Fish","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"543":{"identity":["sinus-ardorum","FSH","Sunken Drone Salvage",1,5207,1200,null,0,0,"410",[[0,581,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,24,[[0,291,45939,3]]],[1,582,144,"Deliver items to the designated location.",10,0,0,0,0,0,41,[]]]],"spot":10093,"pool":[[45938,"Melancholia"],[45939,"Sunken Drone"]],"baits":[{"supply":410,"info":319,"item":45967,"name":"Freshwater Arthrolure","count":999}],"kind":"delivery","times":null,"steps":["Catch 3 Sunken Drone; Melancholia do not satisfy the objective. Fish at the reported mission location (X/Y 18.6, 15.7); verify the live mission marker.","Community report: Sunken Drone is the only medium tug in this pool, approximately 11–19 seconds without an independently measured timing protocol. Ambitious Lure may help if unlocked. Double/Triple Hook reportedly give no extra drones; use ordinary Hook outside Patience.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 19.7, 16.6). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"18.6, 15.7","turn":"19.7, 16.6"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Sunken_Drone_Salvage","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"544":{"identity":["sinus-ardorum","FSH","Mutated Fish",1,5206,1200,null,0,0,"413",[[0,583,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,23,[[0,297,45945,3]]],[1,584,144,"Deliver items to the designated location.",10,0,0,0,0,0,47,[]]]],"spot":10096,"pool":[[45945,"Moonlight Pleco"],[45946,"Lunastone Pleco"]],"baits":[{"supply":413,"info":318,"item":45966,"name":"Etheirys Ball","count":999}],"kind":"delivery","times":null,"steps":["Catch 3 Moonlight Pleco; Lunastone Pleco do not satisfy the objective. Fish at the reported mission location (X/Y 23.5, 16.0); verify the live mission marker.","Use ordinary Hook outside Patience. If unlocked and GP permits, consider Surface Slap (200 GP) on an actually caught non-target; no confirmed multihook yield or unique tug for this objective.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 23.5, 17.3). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"23.5, 16.0","turn":"23.5, 17.3"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Mutated_Fish","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"997":{"identity":["phaenna","FSH","Hyper-aetheroconductive Materials",4,5290,1800,996,14300,15000,"502",[[0,701,114,"Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,0,0,0,76,[[0,998,47572,3]]]]],"spot":10141,"pool":[[47567,"Glass Dahlia"],[47568,"Fishy Jellyfish"],[47569,"Decorative Disc"],[47570,"Milky Irisfish"],[47571,"Applebrow"],[47572,"Untitled Work No. 765"]],"baits":[{"supply":502,"info":1099,"item":47692,"name":"Blue Stardust","count":999}],"kind":"specified","times":[1430,1500],"steps":["After Precision Lens Development Support, seek Untitled Work No. 765. Community report: medium tug around 13–20 seconds (normal timing, not independently measured), with Double Hook possible.","If target identity is sufficiently likely from live observations, Double Hook (400 GP) may shorten the three-fish objective. Do not assume the reported tug and timing uniquely identify the target or a fixed yield. If a target is landed, consider Identical Cast (350 GP) if eligible; reserve GP for the next hook. Verify count after each catch."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/Hyper-aetheroconductive_Materials","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"1002":{"identity":["phaenna","FSH","EX: Bubble Bursters Distribution Survey",5,5295,1800,1001,13090,29600,"507",[[0,706,120,"Catch large fish and achieve the target score within the time limit.\nLargest fish caught will be scored.",7,5570,0,0,0,0,81,[]]]],"spot":10148,"pool":[[47626,"Bursting Anemone"],[47627,"Bubble Eater"],[47628,"Phainofly Fish"],[47629,"Bubblegazer"],[47630,"Chthonic Tapestry"],[47631,"Chasm Avatar"]],"baits":[{"supply":507,"info":1101,"item":47694,"name":"Stellar Salmon Roe","count":999}],"kind":"largest","times":null,"steps":["After Lower Soda-lime Float Distribution Survey, compare actual size scores for the six listed species. No verified best-species ranking: prioritize the species that gives the best observed rating on your run.","Use Prize Catch before a cast if unlocked and GP permits, or a suitable Patience/hookset combination. Do not add scores from small fish or spend multihook GP solely for quantity. Finish when the live best score reaches the threshold."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%3A_Bubble_Bursters_Distribution_Survey","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"1037":{"identity":["phaenna","FSH","Soup Broth Ingredients",1,5286,1200,null,0,0,"872",[[0,1059,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,72,[[0,1082,47675,4]]],[1,1060,144,"Deliver items to the designated location.",10,0,0,0,0,0,87,[]]]],"spot":10153,"pool":[[47674,"Starfaring Goby"],[47675,"Initiative Trout"]],"baits":[{"supply":872,"info":1109,"item":47702,"name":"Etheirys Ball","count":999}],"kind":"delivery","times":null,"steps":["Catch 4 Initiative Trout; Starfaring Goby do not satisfy the objective. Fish at the reported mission location (X/Y 26.4, 7.5); verify the live mission marker.","Use ordinary Hook outside Patience. If unlocked and GP permits, consider Surface Slap (200 GP) on an actually caught non-target; no confirmed multihook yield or unique tug for this objective.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 26.4, 7.5). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"26.4, 7.5","turn":"26.4, 7.5"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Soup_Broth_Ingredients","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"1038":{"identity":["phaenna","FSH","Oil-extractable Aquatic Life",1,5288,1200,null,0,0,"873",[[0,1061,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,74,[[0,1084,47677,4]]],[1,1062,144,"Deliver items to the designated location.",10,0,0,0,0,0,90,[]]]],"spot":10154,"pool":[[47676,"Faux Cloudfish"],[47677,"Trailing Snailfish"]],"baits":[{"supply":873,"info":1109,"item":47702,"name":"Etheirys Ball","count":999}],"kind":"delivery","times":null,"steps":["Catch 4 Trailing Snailfish; Faux Cloudfish do not satisfy the objective. Fish at the reported mission location (X/Y 29.6, 22.2); verify the live mission marker.","Use ordinary Hook outside Patience. If unlocked and GP permits, consider Surface Slap (200 GP) on an actually caught non-target; no confirmed multihook yield or unique tug for this objective.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 29.6, 22.1). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"29.6, 22.2","turn":"29.6, 22.1"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Oil-extractable_Aquatic_Life","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"1039":{"identity":["phaenna","FSH","Elemental-esque Specimen Acquisition",1,5295,1200,null,0,0,"874",[[0,1063,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,81,[[0,1087,47680,4]]],[1,1064,144,"Deliver items to the designated location.",10,0,0,0,0,0,92,[]]]],"spot":10155,"pool":[[47678,"Bursting Anemone"],[47679,"Midnight Impression"],[47680,"Blue Starburst"]],"baits":[{"supply":874,"info":1110,"item":47703,"name":"Freshwater Arthrolure","count":999}],"kind":"delivery","times":null,"steps":["Catch 4 Blue Starburst; Bursting Anemone or Midnight Impression do not satisfy the objective. Fish at the reported mission location (X/Y 32.5, 34.2); verify the live mission marker.","Use ordinary Hook outside Patience. If unlocked and GP permits, consider Surface Slap (200 GP) on an actually caught non-target; no confirmed multihook yield or unique tug for this objective.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 32.5, 34.1). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"32.5, 34.2","turn":"32.5, 34.1"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Elemental-esque_Specimen_Acquisition","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"1368":{"identity":["oizys","FSH","Iron Coral Collection",1,5427,1200,null,0,0,"1143",[[0,1429,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,146,[[0,1643,50227,4]]],[1,1430,144,"Deliver items to the designated location.",10,0,0,0,0,0,104,[]]]],"spot":10191,"pool":[[50226,"Inverted Anchovy"],[50227,"Iron Coral"]],"baits":[{"supply":1143,"info":1667,"item":50251,"name":"Saltwater Arthrolure","count":999}],"kind":"delivery","times":null,"steps":["Catch 4 Iron Coral; Inverted Anchovy do not satisfy the objective. Fish at the reported mission location (X/Y 14.7, 39.3); verify the live mission marker.","Use ordinary Hook outside Patience. If unlocked and GP permits, consider Surface Slap (200 GP) on an actually caught non-target; no confirmed multihook yield or unique tug for this objective.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 14.1, 39.0). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"14.7, 39.3","turn":"14.1, 39.0"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Iron_Coral_Collection","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"1369":{"identity":["oizys","FSH","Sunken Relic Salvage",1,5426,1200,null,0,0,"1144",[[0,1431,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,140,[[0,1645,50229,4]]],[1,1432,144,"Deliver items to the designated location.",10,0,0,0,0,0,106,[]]]],"spot":10192,"pool":[[50228,"Inverted Skipper"],[50229,"Oizys Rock"]],"baits":[{"supply":1144,"info":1666,"item":50250,"name":"Freshwater Arthrolure","count":999}],"kind":"delivery","times":null,"steps":["Catch 4 Oizys Rock; Inverted Skipper do not satisfy the objective. Fish at the reported mission location (X/Y 23.5, 20.6); verify the live mission marker.","Use ordinary Hook outside Patience. If unlocked and GP permits, consider Surface Slap (200 GP) on an actually caught non-target; no confirmed multihook yield or unique tug for this objective.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 24.1, 20.2). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"23.5, 20.6","turn":"24.1, 20.2"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Sunken_Relic_Salvage","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"1698":{"identity":["auxesia","FSH","Luminescent Aquatic Flora",1,5540,1200,null,0,0,"1413",[[0,1879,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,181,[[0,1954,52233,4]]],[1,1880,144,"Deliver items to the designated location.",10,0,0,0,0,0,186,[]]]],"spot":10229,"pool":[[52232,"Perchsplorer"],[52233,"Auxesian Core"]],"baits":[{"supply":1413,"info":1974,"item":52253,"name":"Freshwater Arthrolure","count":999}],"kind":"delivery","times":null,"steps":["Catch 4 Auxesian Core; Perchsplorer do not satisfy the objective. Fish at the reported mission location (X/Y 8.7, 26.3); verify the live mission marker.","Conditional · Auxesian Core (#52233) is reported on Freshwater Arthrolure with a !! tug. Under Patience or Patience II use Powerful Hookset for that tug. Use ordinary Hook outside Patience. The tug alone does not confirm the species. Consider Surface Slap (200 GP) after catching Perchsplorer if available. Multihook yield is unverified.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 8.3, 27.2). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"8.7, 26.3","turn":"8.3, 27.2"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Luminescent_Aquatic_Flora","https://ffxiv.gamerescape.com/wiki/Auxesian_Core","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"1699":{"identity":["auxesia","FSH","Incense Materials",1,5541,1200,null,0,0,"1414",[[0,1881,141,"Catch the specified number of fish within the time limit.",10,0,0,0,0,0,180,[[0,1956,52235,4]]],[1,1882,144,"Deliver items to the designated location.",10,0,0,0,0,0,190,[]]]],"spot":10230,"pool":[[52234,"Cosmic Hedgemole Cricket"],[52235,"Auxesian Cabomba"]],"baits":[{"supply":1414,"info":1974,"item":52253,"name":"Freshwater Arthrolure","count":999}],"kind":"delivery","times":null,"steps":["Catch 4 Auxesian Cabomba; Cosmic Hedgemole Cricket do not satisfy the objective. Fish at the reported mission location (X/Y 16.7, 12.3); verify the live mission marker.","Use ordinary Hook outside Patience. If unlocked and GP permits, consider Surface Slap (200 GP) on an actually caught non-target; no confirmed multihook yield or unique tug for this objective.","Once the quota is met, stop casting and take the items to the reported turn-in (X/Y 16.7, 11.3). Leave travel time; the catch quota alone does not complete delivery. Verify both objectives in the game."],"location":{"cast":"16.7, 12.3","turn":"16.7, 11.3"},"sources":["https://ffxiv.consolegameswiki.com/wiki/Incense_Materials","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]}};
// Exact sequential entry and continuation routes: pinned supplies and community pools.
Object.assign(fishSequenceRows,{"488":{"identity":["sinus-ardorum","FSH","EX: Coexisting Species I",5,5207,1800,null,12200,12900,"42",[[0,45,121,"Achieve the target score within the time limit.\nNumber and size of fish will be scored.",1,11700,0,0,41278,0,24,[]]]],"spot":10080,"pool":[[45853,"Melancholia"],[45857,"Mooncrystal Perch"],[45854,"Lunar Prismfish"],[45855,"Hopping Flounder"],[45858,"Cobalt Fish"],[45856,"Galactic Flarefish"]],"baits":[{"supply":42,"info":312,"item":45960,"name":"Stellar Salmon Roe","count":999}],"kind":"score","times":null,"steps":["Both catch quantity and size contribute. If Stellar Hookset is lit, consider it for a promising bite; the exact score and duty availability are not predicted.","Check live GP and score before spending on size or quantity. Verify Gold to unlock stage II; individual fish contributions are unknown."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%3A_Coexisting_Species_I","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"489":{"identity":["sinus-ardorum","FSH","EX+: Coexisting Species II",6,5212,300,488,3050,3450,"43",[[0,46,118,"Catch collectables with limited bait and achieve the target score.\nCollectability will be scored.",1,2250,0,0,0,0,29,[]]]],"spot":10081,"pool":[[45883,"Arsenic Axolotl"],[45884,"Sunny Jellyfish"],[45885,"Universal Darkfin"],[45886,"Glimmerfish"],[45887,"Lepopredator"],[45888,"Soliclymenia"]],"baits":[{"supply":43,"info":315,"item":45963,"name":"Cosmic Chimera Worm","count":10}],"kind":"score","times":null,"steps":["Enable Collect before casting. With ten bait and five minutes, check displayed collectability and score after each catch. Do not assume normal catches contribute.","Use size-enhancing actions only when GP and the matching hookset are available. No fish-specific collectability threshold or conversion is known."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Coexisting_Species_II","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"490":{"identity":["sinus-ardorum","FSH","Aetherochemical Samples I",4,5211,1800,null,4830,9240,"44",[[0,47,117,"Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",7,4800,0,0,0,0,28,[]]]],"spot":10082,"pool":[[45815,"Lunar Scorpion"],[45816,"Moonwhip"],[45817,"Polypus Arsenici"],[45818,"Lunar Tadpole"],[45819,"Grand Atopodentatus"]],"baits":[{"supply":44,"info":316,"item":45964,"name":"Cosmic Leech","count":10}],"kind":"largest","times":null,"steps":["Community reports favor Grand Atopodentatus (strong tug) for Gold. Only ten bait are supplied; prioritize large specimens rather than total catch count.","Consider Prize Catch before casting, or Patience with the appropriate hookset. Big-game Fishing is another option when prerequisites are met. Check actual GP; a strong tug is not proof of species or Gold."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/Aetherochemical_Samples_I","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"491":{"identity":["sinus-ardorum","FSH","EX: Aetherochemical Samples II",5,5213,1800,490,5000,6000,"45",[[0,48,116,"Catch the specified number of a variety of fish with limited bait.\nGreater variety will earn a higher score.",9,0,4,0,0,0,30,[]]]],"spot":10083,"pool":[[45859,"Lunar Goldfish"],[45860,"Lunar Minnow"],[45861,"Gleamingray"],[45862,"Lunar Butterfly"],[45863,"Lunar Seagrapes"],[45864,"Fishingway"]],"baits":[{"supply":45,"info":317,"item":45965,"name":"Aetherochem Arthrolure","count":12},{"supply":45,"info":315,"item":45963,"name":"Cosmic Chimera Worm","count":12}],"kind":"limited variety","times":null,"steps":["Community bait observations: Arthrolure can catch Lunar Butterfly and Lunar Seagrapes; Chimera Worm can catch Gleamingray and Fishingway. Lunar Goldfish and Lunar Minnow are reported on both.","Switch to the bait covering an unseen species when repeats dominate. Do not multihook solely to add duplicates. Minimum variety and displayed Gold score are separate checks."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%3A_Aetherochemical_Samples_II","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"492":{"identity":["sinus-ardorum","FSH","EX+: Aetherochemical Samples III",6,5214,300,491,11640,23140,"46",[[0,49,120,"Catch large fish and achieve the target score within the time limit.\nLargest fish caught will be scored.",7,11570,0,0,0,0,31,[]]]],"spot":10084,"pool":[[45889,"Ctenophora Lunaris"],[45890,"Protomyke #721"],[45891,"Argonauta Lunaris"],[45892,"Aetherial Sword"],[45893,"Moon Manta"],[45894,"Nadir Ambulocetus"]],"baits":[{"supply":46,"info":316,"item":45964,"name":"Cosmic Leech","count":999}],"kind":"largest","times":null,"steps":["Only the best specimen determines score. Compare actual best-fish results from the listed pool, not accumulated catch count.","Favor large catches with available size actions and appropriate hooksets; with five minutes, avoid unverified target or bite-window assumptions. No validated best species or size threshold."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Aetherochemical_Samples_III","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"996":{"identity":["phaenna","FSH","Precision Lens Development Support",4,5289,1800,null,5540,7390,"501",[[0,700,120,"Catch large fish and achieve the target score within the time limit.\nLargest fish caught will be scored.",7,2360,0,0,0,0,75,[]]]],"spot":10140,"pool":[[47545,"Frosted Shell"],[47546,"Untitled Work No. 98"],[47547,"Pendantfish"],[47548,"Untitled Work No. 432"],[47549,"Sodiment Licker"],[47550,"Soda-lime Streamer"]],"baits":[{"supply":501,"info":1101,"item":47694,"name":"Stellar Salmon Roe","count":999}],"kind":"largest","times":null,"steps":["Community reports favor a large Soda-lime Streamer (medium tug) for Gold. Use live size and best-fish score; timing is not independently measured.","Prioritize size rather than multihook quantity. Verify Gold before proceeding to Hyper-aetheroconductive Materials."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/Precision_Lens_Development_Support","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"998":{"identity":["phaenna","FSH","EX: Large Aquatic Resources",5,5290,1800,null,5540,7390,"503",[[0,702,120,"Catch large fish and achieve the target score within the time limit.\nLargest fish caught will be scored.",7,2360,0,0,0,0,76,[]]]],"spot":10142,"pool":[[47551,"Glass Dahlia"],[47552,"Fishy Jellyfish"],[47553,"Limingway"],[47554,"Gold Ruby Pansyfin"],[47555,"Sinking Crystascute"]],"baits":[{"supply":503,"info":1100,"item":47693,"name":"Red Cosmomaggots","count":999}],"kind":"largest","times":null,"steps":["Community reports favor a large Sinking Crystascute (strong tug). Use Ambitious Lure while a bite is pending when available; the reported special fish alert is a cue, not proof of a successful catch.","Reserve GP for size enhancement and verify best-fish score. Do not assume a lure activation, tug, or large catch guarantees Gold."],"location":null,"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%3A_Large_Aquatic_Resources","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]}});
Object.assign(fishSequenceRows,{"493":{"identity":["sinus-ardorum","FSH","EX+: Unidentified Aquatic Specimens I",6,5214,240,null,300,800,"47",[[0,50,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,18,0,0,31,[]]]],"spot":10085,"pool":[[45907,"Ctenophora Lunaris"],[45908,"Protomyke #721"],[45909,"Argonauta Lunaris"],[45910,"Aetherial Sword"],[45911,"Macropinna"],[45912,"Deepmoon Seadragon"]],"baits":[{"supply":47,"info":315,"item":45963,"name":"Cosmic Chimera Worm","count":999}],"kind":"quantity","times":[30,80],"steps":["Eighteen fish are required. Favor quantity over size alone. Community observations identify Deepmoon Seadragon as a useful multihook target; its ferocious tug can be confused with Macropinna, so do not spend GP on an unconfirmed target blindly.","Consider Modest Lure, and reserve GP for Triple Hook when the target can be distinguished from your own observations. Check actual fish count after each hook; no fixed yield or bite-time guarantee. Keep a cordial available if permitted.","This is a time-restricted entry mission. Check availability in game; completing Gold can open the next mission. Confirm the actual completion and follow-up availability."],"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Unidentified_Aquatic_Specimens_I","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/","https://www.youtube.com/watch?v=NOM7EKxpTgQ (Fruity Snacks, description only; not measured)"]},"494":{"identity":["sinus-ardorum","FSH","EX+: Unidentified Aquatic Specimens II",6,5211,510,493,1600,2300,"48",[[0,51,113,"Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,6,0,0,0,28,[]]]],"spot":10086,"pool":[[45895,"Lunar Scorpion"],[45896,"Arsenical Proto-hropken"],[45897,"Lunar Oil Eel"],[45898,"Galactic Noise"],[45899,"Onychodictyon"],[45900,"Eolactoria Arsenici"]],"baits":[{"supply":48,"info":316,"item":45964,"name":"Cosmic Leech","count":999}],"kind":"variety","times":[160,230],"steps":["Record each of the six distinct species; duplicates do not fill missing species. Prefer new catches rather than multihooking for quantity.","If a duplicate is caught, consider Surface Slap when available and affordable; it excludes only the last fish, not every recorded species. Use a lure only where you have a live basis to distinguish a missing target.","Watch the live time and species checklist. Confirm mission II is offered after mission I; verify actual completion before attempting mission III."],"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Unidentified_Aquatic_Specimens_II","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]}});
// Mission-specific size and quantity routes.
Object.assign(fishSequenceRows,{"477":{"identity":["sinus-ardorum","FSH","EX: Large Aquatic Specimens",5,5206,1800,null,10240,10260,"31",[[0,34,117,"Catch large fish with limited bait and achieve the target score.\nLargest fish caught will be scored.",7,7730,0,0,0,0,23,[]]]],"spot":10069,"pool":[[45826,"Astacus Lamentorum"],[45827,"Starcrier"],[45828,"Rainbow Tear"],[45829,"Dark Carp"],[45830,"Goldcheek"]],"baits":[{"supply":31,"info":311,"item":45959,"name":"Lunar Baitbugs","count":15}],"kind":"largest","times":null,"steps":["Goldcheek is a community-reported target. A 33–36 second bite window is reported after a rare Ambitious Lure cue; this is not a locally measured window or guaranteed catch. Chum timing is unverified.","With 15 bait, consider Rest before a bite if the cue is absent; check actual bait consumption. Use Prize Catch before casting or Big-game Fishing when eligible. Largest individual fish, not total quantity, matters."],"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%3A_Large_Aquatic_Specimens","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"480":{"identity":["sinus-ardorum","FSH","EX: Foodstuff Emergency",5,5212,1800,null,15300,15500,"34",[[0,37,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,18,0,0,29,[]]]],"spot":10072,"pool":[[45836,"Arsenic Axolotl"],[45837,"Sunny Jellyfish"],[45838,"Universal Darkfin"],[45839,"Etheirys Croppie"],[45840,"Moon Mora"]],"baits":[{"supply":34,"info":314,"item":45962,"name":"Stellar Worm","count":999}],"kind":"quantity","times":[1530,1550],"steps":["Count eligible fish, not species. Consider Double or Triple Hook on confirmed multihook targets and check actual GP and yield. Use ordinary Hook when appropriate.","Community reports Moon Dust availability; verify in game. No species-specific yield or weather forecast is established."],"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%3A_Foodstuff_Emergency","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"482":{"identity":["sinus-ardorum","FSH","EX+: Large Aquatic Specimens",6,5210,240,null,8500,8550,"36",[[0,39,120,"Catch large fish and achieve the target score within the time limit.\nLargest fish caught will be scored.",7,4660,0,0,0,0,27,[]]]],"spot":10074,"pool":[[45871,"Moonrock Candy"],[45872,"Lunar Platyfish"],[45873,"Crenicichla Lunaris"],[45874,"Fullmoon Ray"],[45875,"Lunar Yellowfin"],[45876,"Wayeater"]],"baits":[{"supply":36,"info":310,"item":45958,"name":"Lunar Fruit Worm","count":999}],"kind":"largest","times":null,"steps":["Only the best individual fish contributes. Consider Prize Catch before casting or Big-game Fishing when eligible. Compare displayed score rather than spending GP for quantity.","Four minutes and reported Moon Dust restriction make time important. Verify availability. No target species or minimum Gold size verified."],"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Large_Aquatic_Specimens","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"984":{"identity":["phaenna","FSH","Vitrified Freshwater Fish Observations",3,5288,1800,null,13500,14400,"489",[[0,688,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,17,0,0,74,[]]]],"spot":10127,"pool":[[47510,"Pearl Shell"],[47511,"Cobalt Bijou"],[47512,"Kintsugi Chip"],[47513,"Opalescent Stingship"]],"baits":[{"supply":489,"info":1095,"item":47688,"name":"Cosmic Tarantula","count":999}],"kind":"quantity","times":[1350,1440],"steps":["Community observations identify Opalescent Stingship as a useful Double Hook target on a ferocious bite. Confirm fish identity and actual yield; no minimum stat or yield guaranteed.","Track eligible catches independently of time. Reserve GP for a confirmed productive multihook; ordinary Hook can suffice when the remaining count is small."],"sources":["https://ffxiv.consolegameswiki.com/wiki/Vitrified_Freshwater_Fish_Observations","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]},"994":{"identity":["phaenna","FSH","EX+: Large Saltpeter Shore Resources",6,5293,180,null,29500,34500,"499",[[0,698,119,"Achieve the target score within the time limit.\nSize of fish will be scored.",6,23000,0,0,0,0,79,[]]]],"spot":10138,"pool":[[47632,"Untitled Work No. 288"],[47633,"Desertingway"],[47634,"Sandglass Helm"],[47635,"Reluctant Paperweight"],[47636,"Glass Vajrajaw"],[47637,"Saltpeter Rose"]],"baits":[{"supply":499,"info":1104,"item":47697,"name":"Dunefishing Arthrolure","count":999}],"kind":"score","times":null,"steps":["Size contributes to displayed score, rather than only the best individual fish. Consider Prize Catch or Big-game Fishing when eligible. Check score after each catch.","Community reports 04:00–07:59 Eorzean time availability. Verify the three-minute mission is offered. No species score conversion or optimal rotation verified."],"sources":["https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Large_Saltpeter_Shore_Resources","https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/"]}});
// I54: exact variety and multi-bait routes.
Object.assign(fishSequenceRows,{
  "455": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "Weeping Pool Ecological Survey",
      1,
      5206,
      1800,
      null,
      16600,
      16800,
      "9",
      [
        [
          0,
          12,
          113,
          "Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          2,
          0,
          0,
          0,
          23,
          []
        ]
      ]
    ],
    "spot": 10047,
    "pool": [
      [
        45705,
        "Astacus Lamentorum"
      ],
      [
        45706,
        "Lunar Peacock Bass"
      ],
      [
        45707,
        "Lunar Hemiodus"
      ]
    ],
    "baits": [
      {
        "supply": 9,
        "info": 300,
        "item": 45948,
        "name": "Moon Ball",
        "count": 999
      }
    ],
    "kind": "variety",
    "times": [
      1660,
      1680
    ],
    "steps": [
      "Two different species within 120 seconds for Gold. Reported bite observations: Astacus Lamentorum 9–14 s !; Lunar Peacock Bass 12–21 s !!; Lunar Hemiodus 14–21 s !. Take the first catch, then seek a different species; the two light-tug windows meet. At level 10, do not rely on locked Surface Slap or lures. Duplicates do not advance variety.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "location": null,
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Weeping_Pool_Ecological_Survey",
      "https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=1399559468&range=A8:R12"
    ]
  },
  "466": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "Hollow Harbor Ecological Survey",
      3,
      5210,
      1800,
      null,
      4000,
      5000,
      "20",
      [
        [
          0,
          23,
          116,
          "Catch the specified number of a variety of fish with limited bait.\nGreater variety will earn a higher score.",
          9,
          0,
          3,
          0,
          0,
          0,
          27,
          []
        ]
      ]
    ],
    "spot": 10058,
    "pool": [
      [
        45749,
        "Moonrock Candy"
      ],
      [
        45750,
        "Moongill"
      ],
      [
        45751,
        "Lunar Cabomba"
      ],
      [
        45752,
        "Opal Eel"
      ],
      [
        45753,
        "Lunar Pirarucu"
      ]
    ],
    "baits": [
      {
        "supply": 20,
        "info": 306,
        "item": 45954,
        "name": "Cosmic Tarantula",
        "count": 6
      },
      {
        "supply": 20,
        "info": 307,
        "item": 45955,
        "name": "Freshwater Arthrolure",
        "count": 6
      }
    ],
    "kind": "limited variety",
    "times": null,
    "steps": [
      "Six of each bait; three distinct species for completion and displayed Gold 5000. Reported bait mapping: Tarantula catches Opal Eel (14–25 s !!) and Lunar Pirarucu (17–28 s !!!); Arthrolure catches Moongill (8–13 s !!) and Lunar Cabomba (11–19 s !); Moonrock Candy (6–10 s !) on both. Start with either, switch when its distinct targets are recorded, and preserve the other bait for missing species. Sheet reports 1000 per distinct species, not a guaranteed conversion. Confirm live score; do not multihook duplicates.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "location": null,
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Hollow_Harbor_Ecological_Survey",
      "https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=882693868&range=A10:R16"
    ]
  },
  "469": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "Westward Ecological Survey",
      3,
      5208,
      1800,
      null,
      15500,
      16100,
      "23",
      [
        [
          0,
          26,
          113,
          "Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          4,
          0,
          0,
          0,
          25,
          []
        ]
      ]
    ],
    "spot": 10061,
    "pool": [
      [
        45764,
        "Bluemoon Loach"
      ],
      [
        45765,
        "Leaping Loach"
      ],
      [
        45766,
        "Lunar Bronze Pleco"
      ],
      [
        45767,
        "Starry Stingray"
      ],
      [
        45768,
        "Lunar Lungfish"
      ]
    ],
    "baits": [
      {
        "supply": 23,
        "info": 304,
        "item": 45952,
        "name": "Cosmolarva",
        "count": 999
      },
      {
        "supply": 23,
        "info": 305,
        "item": 45953,
        "name": "Lunar Larva",
        "count": 999
      }
    ],
    "kind": "variety",
    "times": [
      1550,
      1610
    ],
    "steps": [
      "Four distinct species within 190 seconds for Gold. Reported Cosmolarva targets: Leaping Loach 9–16 s !, Starry Stingray 18–23 s !!; Lunar Larva targets: Lunar Bronze Pleco 9–16 s !, Lunar Lungfish 11–16 s !!. Bluemoon Loach occurs on both (7.5–13 s and 8–13 s !). Switch bait to seek missing targets; use Surface Slap on a confirmed duplicate when available, not multihook for variety.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "location": null,
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Westward_Ecological_Survey",
      "https://docs.google.com/spreadsheets/d/18W9anVuP2UzuLcohtJI2T0oULWr5c11Dyxe1YuUD4OU/edit#gid=902894607&range=A22:R28"
    ]
  },
  "1323": {
    "identity": [
      "oizys",
      "FSH",
      "Regular Base Resupply",
      1,
      5426,
      1800,
      null,
      15900,
      16200,
      "1118",
      [
        [
          0,
          1396,
          113,
          "Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          2,
          0,
          0,
          0,
          140,
          []
        ]
      ]
    ],
    "spot": 10166,
    "pool": [
      [
        50099,
        "Inverted Skipper"
      ],
      [
        50100,
        "Site Sleeper"
      ],
      [
        50101,
        "Inverse-eye"
      ]
    ],
    "baits": [
      {
        "supply": 1118,
        "info": 1647,
        "item": 50231,
        "name": "Cosmobait Ball",
        "count": 999
      }
    ],
    "kind": "variety",
    "times": [
      1590,
      1620
    ],
    "steps": [
      "Two distinct species in 180 seconds for Gold. Inverted Skipper 7–14 s !; Site Sleeper 15–21 s !!; Inverse-eye 13–20 s !. Take the first catch, then seek a different species. Use ordinary Hook at level 10; do not assume advanced skills are unlocked.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "location": null,
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Regular_Base_Resupply_(Oizys)",
      "https://docs.google.com/spreadsheets/d/1WumUzytw2Pon9aTAGn20Wtb5h94nM7qg8CIaVHvghc0/edit#gid=1101239857&range=A11:M15"
    ]
  },
  "1653": {
    "identity": [
      "auxesia",
      "FSH",
      "Regular Base Resupply",
      1,
      5538,
      1800,
      null,
      15900,
      16200,
      "1372",
      [
        [
          0,
          1808,
          113,
          "Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          2,
          0,
          0,
          0,
          178,
          []
        ]
      ]
    ],
    "spot": 10204,
    "pool": [
      [
        52105,
        "Fishform: Modulight"
      ],
      [
        52106,
        "New Growth Leaffish"
      ],
      [
        52107,
        "Timberlouse"
      ]
    ],
    "baits": [
      {
        "supply": 1372,
        "info": 1958,
        "item": 52237,
        "name": "Cosmobait Ball",
        "count": 999
      }
    ],
    "kind": "variety",
    "times": [
      1590,
      1620
    ],
    "steps": [
      "Two different species within 180 seconds for Gold. Fishform: Modulight 8–12 s !; New Growth Leaffish 14–20 s !!; Timberlouse 18–21 s !. Catch two distinct species; at level 10, do not depend on Surface Slap unless actually unlocked. No timing guarantee.",
      "Community observations only; timing protocol and Chum status are not established. Check live action eligibility, actual yield and displayed score."
    ],
    "location": null,
    "sources": [
      "https://ffxiv.consolegameswiki.com/wiki/Regular_Base_Resupply_(Auxesia)",
      "https://docs.google.com/spreadsheets/d/11SoWf-bPBKDxpFBX1ibQyVE5rVW_PXwItdx9OaPlWmc/edit#gid=1399451902&range=A11:M15"
    ]
  }
});
// Increment 55: Phaenna timed target and two-bait variety routes.
Object.assign(fishSequenceRows,{
  "977": {
    "identity": [
      "phaenna",
      "FSH",
      "High-silica Environment Observation",
      2,
      5288,
      1800,
      null,
      13800,
      14600,
      "482",
      [
        [
          0,
          681,
          113,
          "Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          3,
          0,
          0,
          0,
          74,
          []
        ]
      ]
    ],
    "spot": 10120,
    "pool": [
      [
        47464,
        "Pearl Shell"
      ],
      [
        47465,
        "Cobalt Bijou"
      ],
      [
        47466,
        "Sandblaster"
      ],
      [
        47467,
        "Opal Shell"
      ]
    ],
    "baits": [
      {
        "supply": 482,
        "info": 1091,
        "item": 47684,
        "name": "Cosmoworm",
        "count": 999
      },
      {
        "supply": 482,
        "info": 1092,
        "item": 47685,
        "name": "Goocrawler",
        "count": 999
      }
    ],
    "kind": "variety",
    "times": [
      1380,
      1460
    ],
    "steps": [
      "Three distinct fish within 340 seconds for the reported Gold cutoff. Cosmoworm reportedly catches Pearl Shell (~10 s !) and Cobalt Bijou (14–18 s !!); Goocrawler catches those (~9 s ! and ~14 s !!) plus Sandblaster (~14 s !!) and Opal Shell (12–14 s !). Start with Goocrawler for all four reported species; switch to Cosmoworm if specifically seeking one of its two reported species. Count distinct species, not duplicates.",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "location": null,
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=High-silica_Environment_Observation&oldid=1056566",
      "https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=1871761469&range=A23:M28"
    ]
  },
  "978": {
    "identity": [
      "phaenna",
      "FSH",
      "Upper Soda-lime Float Distribution Survey",
      3,
      5289,
      1800,
      null,
      14400,
      15600,
      "483",
      [
        [
          0,
          682,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          0,
          0,
          75,
          [
            [
              0,
              910,
              47484,
              3
            ]
          ]
        ]
      ]
    ],
    "spot": 10121,
    "pool": [
      [
        47480,
        "Frosted Shell"
      ],
      [
        47481,
        "Untitled Work No. 98"
      ],
      [
        47482,
        "Pendantfish"
      ],
      [
        47483,
        "Hammerhead Antiblaster"
      ],
      [
        47484,
        "Isosceles Cobalt"
      ]
    ],
    "baits": [
      {
        "supply": 483,
        "info": 1093,
        "item": 47686,
        "name": "Gooey Larva",
        "count": 999
      }
    ],
    "kind": "specified",
    "times": [
      1440,
      1560
    ],
    "steps": [
      "Catch three Isosceles Cobalt within 240 seconds. The reported target is 14–18 s ! and Identical Cast eligible after a confirmed catch. Pendantfish is reported 12–14 s ! and Frosted Shell 6–10 s !; do not treat a boundary bite as certain. Use Identical Cast or Double/Triple Hook only if unlocked, eligible and affordable; confirm actual catch count. Other bites: Untitled Work No. 98 8–13 s !!, Hammerhead Antiblaster 12–22 s !!.",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "location": null,
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Upper_Soda-lime_Float_Distribution_Survey&oldid=1056567",
      "https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=402674705&range=A5:M11"
    ]
  },
  "983": {
    "identity": [
      "phaenna",
      "FSH",
      "Mutant Aquatic Specimen Observations",
      3,
      5287,
      1800,
      null,
      13100,
      14000,
      "488",
      [
        [
          0,
          687,
          113,
          "Catch a variety of fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          4,
          0,
          0,
          0,
          73,
          []
        ]
      ]
    ],
    "spot": 10126,
    "pool": [
      [
        47505,
        "Glass Stitcher"
      ],
      [
        47506,
        "Glass Discus"
      ],
      [
        47507,
        "Isosceles Amethyst"
      ],
      [
        47508,
        "Iceglass Floe"
      ],
      [
        47509,
        "Super Starburst"
      ]
    ],
    "baits": [
      {
        "supply": 488,
        "info": 1093,
        "item": 47686,
        "name": "Gooey Larva",
        "count": 999
      },
      {
        "supply": 488,
        "info": 1096,
        "item": 47689,
        "name": "Freshwater Arthrolure",
        "count": 999
      }
    ],
    "kind": "variety",
    "times": [
      1310,
      1400
    ],
    "steps": [
      "Four distinct fish within 400 seconds. Gooey Larva reportedly catches Glass Discus (12–18 s !) and Iceglass Floe (14–20 s !!). Freshwater Arthrolure reportedly catches Glass Stitcher (9–14 s !), Isosceles Amethyst (12–19 s !) and Super Starburst (11–16 s !!). Neither bait alone covers four reported species; switch after recording its missing targets. Avoid spending GP to multiply duplicates.",
      "Community observations only; timing protocol and Chum status are not established. Confirm live score, catch identity, action eligibility and yield."
    ],
    "location": null,
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Mutant_Aquatic_Specimen_Observations&oldid=1056572",
      "https://docs.google.com/spreadsheets/d/1GMMmgcCXHGOSOlgwe9l-bALM8MAORAROV-pvHdrGJLk/edit#gid=1302914181&range=A29:M35"
    ]
  }
});
function fishSequenceSignature(m){
  return [m.planet,m.job,m.name,m.levelGroup,m.placeNameId,m.timeLimitSec,m.previousMission,m.silver,m.gold,m.raw?.WKSMissionSupplyItem,m.objectives.map(o=>[o.slot,o.todo,o.textId,o.text,o.raw?.MissionType,o.raw?.BronzeScore,o.raw?.RequiredFishVariety,o.raw?.RequiredFishQuantity,o.raw?.TemporaryAction,o.raw?.TemporaryActionCount,o.raw?.MapMarker,o.items.map(i=>[i.slot,i.info,i.item,i.quantity])])];
}
function fishSequenceModel(m,fisher){
  const r=fishSequenceRows[m?.id];if(!r||!Array.isArray(m.objectives))return null;
  try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(r.identity))return null;}catch{return null;}
  if(fisher?.source?.commit!==sourceCommit||fisher.source.sheets?.FishingSpot!==fisherSheet||fisher.source.sheets?.Item!==itemSheet||!Array.isArray(fisher.spots))return null;
  const spots=fisher.spots.filter(s=>s.id===r.spot);
  if(spots.length!==1||spots[0].placeNameId!==m.placeNameId||JSON.stringify(spots[0].fish)!==JSON.stringify(r.pool.map(p=>p[0]))||r.pool.some(([id,n])=>fisher.names?.[id]!==n))return null;
  return {kind:r.kind,spot:r.spot,pool:r.pool.map(([item,name])=>({item,name})),baits:r.baits.map(b=>({...b})),steps:[...r.steps],sources:[...r.sources],location:r.location?{...r.location}:null,predecessor:m.previousMission,minimumVariety:m.objectives[0].raw.RequiredFishVariety||null,requiredQuantity:r.kind==='quantity'?m.objectives[0].raw.RequiredFishQuantity:null,targets:m.objectives[0].items.map(i=>({item:i.item,name:fisher.names[i.item],quantity:i.quantity})),gold:r.kind==='delivery'?null:m.gold,deadline:r.times?{silverRemaining:r.times[0],goldRemaining:r.times[1],goldElapsed:m.timeLimitSec-r.times[1]}:null,time:m.timeLimitSec};
}
// Conditional count and source-reported deadline guidance; disputed fishing pool deliberately excluded.
function fusingwayModel(m,fisher){
  if(m?.id!==1003||!Array.isArray(m.objectives))return null;
  const identity=["phaenna","FSH","EX+: Fusingway Flow Distribution Survey",6,5296,360,1002,450,900,"508",[[0,707,115,"Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",8,0,0,21,0,0,82,[]]]];
  try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(identity))return null;}catch{return null;}
  if(fisher?.source?.commit!==sourceCommit||fisher.source.sheets?.FishingSpot!==fisherSheet||fisher.source.sheets?.Item!==itemSheet)return null;
  return {quantity:21,time:360,predecessor:1002,bait:"Fused Larva",baitItem:47699,reportedDeadline:{silverRemaining:45,goldRemaining:90,revision:1053848}};
}
function fusingwayProgress(m,fisher,catches,seconds){
  const model=fusingwayModel(m,fisher);if(!model)throw Error('Invalid Fusingway mission');
  const gap=Math.max(0,model.quantity-observedWhole(catches)),remaining=observedWhole(seconds,model.time);
  return {gap,seconds:remaining,goldMargin:remaining-model.reportedDeadline.goldRemaining,silverMargin:remaining-model.reportedDeadline.silverRemaining};
}
// Historical localized observations; not counted as exact scoring or current-patch validation.
const localizedFisherRows={
  "464": {
    "identity": [
      "sinus-ardorum",
      "FSH",
      "Hollow Harbor Water Inspection",
      3,
      5210,
      1800,
      null,
      15600,
      16100,
      "18",
      [
        [
          0,
          21,
          114,
          "Catch specified fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          0,
          0,
          0,
          27,
          [
            [
              0,
              95,
              45743,
              3
            ]
          ]
        ]
      ]
    ],
    "spot": 10056,
    "pool": [
      [
        45739,
        "Moonrock Candy"
      ],
      [
        45740,
        "Moongill"
      ],
      [
        45741,
        "Crowntail Betta"
      ],
      [
        45742,
        "Speckled Pike"
      ],
      [
        45743,
        "Prismatic Fish"
      ]
    ],
    "title": "Hollow Harbor: conflicting deadlines and historical route",
    "steps": [
      "Confirm Cosmolarva and three Prismatic Fish. A May 2025 Chinese report describes Double Hook and Surface Slap before the 7.3 timer change. Check live target identity, GP and eligibility; no verified fixed yield.",
      "Wiki main table reports Silver 26:00 and Gold 26:50 remaining; patch history reports Gold 25:50, even shorter than the reported Silver cutoff. Raw thresholds agree with the main table if expressed in tenths of seconds. Neither deadline is independently validated."
    ],
    "sources": [
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Hollow_Harbor_Water_Inspection&oldid=1056303",
      "https://www.mtgames.jp/ff14/cosmic/e/WKS-0464.html",
      "https://ff14.17173.com/content/05032025/093355170.shtml"
    ]
  },
  "993": {
    "identity": [
      "phaenna",
      "FSH",
      "EX: Capsule Pools Distribution Survey",
      5,
      5294,
      1800,
      null,
      800,
      3200,
      "498",
      [
        [
          0,
          697,
          122,
          "Catch collectables and achieve the target score within the time limit.\nCollectability will be scored.",
          1,
          400,
          0,
          0,
          41278,
          0,
          80,
          []
        ]
      ]
    ],
    "spot": 10137,
    "pool": [
      [
        47609,
        "Glass Guppish"
      ],
      [
        47610,
        "Nyctichthys"
      ],
      [
        47611,
        "Five-star Bijou"
      ],
      [
        47612,
        "Capsule Castoff"
      ],
      [
        47613,
        "Capsule Amber"
      ]
    ],
    "title": "Capsule Pools: historical collectable score examples",
    "steps": [
      "Enable Collect. Pinned supply and wiki support Freshwater Arthrolure; earlier spreadsheet lists Ch. Worm. Verify supplied bait before casting.",
      "Japanese reports describe strong (!!) bites around 20 s for Capsule Castoff and 24–25 s for Capsule Amber; approximate historical observations, not verified Chum windows or exclusive cutoffs.",
      "Reported large Castoff scores 800–1150 and large Amber scores 1000–1312; Beautiful Hookset examples 1600 and 2000–2624 respectively, and one 2750 Amber with Big Game Fishing. These are examples, not guaranteed bounds or an exact rating conversion.",
      "Build Angler's Art with large catches; after confirming a target, consider Identical Cast, Prize Catch and Big Game Fishing if eligible and affordable. Alternatively Patience II and Ambitious Lure with the correct hookset under Patience. Confirm live duty action, GP, stacks and score; a low-scoring pair may require another catch."
    ],
    "sources": [
      "https://jp.finalfantasyxiv.com/lodestone/character/48955123/blog/5601104/",
      "https://www.yoidore-rakugaki.blog/2025/09/ff14_6.html",
      "https://jp.finalfantasyxiv.com/lodestone/character/28679781/blog/5589153",
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX:_Capsule_Pools_Distribution_Survey&oldid=1025224"
    ]
  },
  "1003": {
    "identity": [
      "phaenna",
      "FSH",
      "EX+: Fusingway Flow Distribution Survey",
      6,
      5296,
      360,
      1002,
      450,
      900,
      "508",
      [
        [
          0,
          707,
          115,
          "Catch fish as quickly as possible.\nMore time remaining will earn a higher score.",
          8,
          0,
          0,
          21,
          0,
          0,
          82,
          []
        ]
      ]
    ],
    "spot": 10149,
    "pool": [
      [
        47650,
        "Shearclaw"
      ],
      [
        47651,
        "Bellows Crab"
      ],
      [
        47652,
        "Crimplouse"
      ],
      [
        47653,
        "Pipetongue"
      ],
      [
        47654,
        "Garnet Seahorse"
      ],
      [
        47655,
        "Vent Impesctor"
      ]
    ],
    "title": "Fusingway: historical candidate multihook route",
    "steps": [
      "Japanese mission report describes all catches contributing to the quota: weak bite around/below 25 s (candidate Garnet Seahorse) yielding 3/5 and heavy (!!!) bite around/above 25 s (candidate Vent Impesctor) yielding 4/7 on Double/Triple Hook. Localized names are interpreted against candidate spot; current pool assignment and bite windows remain disputed.",
      "If verified live, one Triple Hook of each yields 12 fish, leaving 9 of a fresh 21-fish quota. Two Triple Hooks cost 1400 GP gross; check GP recovery and eligibility. Do not assume both are available, that the bite identifies the species, or discard other eligible catches. Retain separate conditional timer aid."
    ],
    "sources": [
      "https://jp.finalfantasyxiv.com/lodestone/character/48955123/blog/5601104/",
      "https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%2B:_Fusingway_Flow_Distribution_Survey&oldid=1053848"
    ]
  }
};
function fisherLocalizedModel(m,fisher){
 const r=localizedFisherRows[m?.id];if(!r||!Array.isArray(m.objectives))return null;
 try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(r.identity))return null;}catch{return null;}
 if(fisher?.source?.commit!==sourceCommit||fisher.source.sheets?.FishingSpot!==fisherSheet||fisher.source.sheets?.Item!==itemSheet||!Array.isArray(fisher.spots))return null;
 const spots=fisher.spots.filter(s=>s.id===r.spot);
 if(spots.length!==1||spots[0].placeNameId!==m.placeNameId||JSON.stringify(spots[0].fish)!==JSON.stringify(r.pool.map(p=>p[0]))||r.pool.some(([id,n])=>fisher.names?.[id]!==n))return null;
 const expectedRef=m.id===993?901:0;
 if(m.objectives.length!==1||m.objectives[0].raw.Unknown10!==expectedRef)return null;
 const evaluated=m.id===993?[{id:47612,name:'Capsule Castoff',collectable:true},{id:47613,name:'Capsule Amber',collectable:true}]:null;
 if(evaluated&&evaluated.some(x=>fisher.names[x.id]!==x.name))return null;
 return {id:m.id,title:r.title,spot:r.spot,steps:[...r.steps],sources:[...r.sources],time:m.timeLimitSec,gold:m.gold,silver:m.silver,...(evaluated?{evaluationRef:expectedRef,evaluated}:{})};
}
function fisherLocalizedProgress(m,fisher,value,seconds){
 const v=fisherLocalizedModel(m,fisher);if(!v||v.id===1003)throw Error('Unsupported localized progress');
 const n=observedWhole(value),remaining=observedWhole(seconds,v.time);
 return v.id===464?{gap:Math.max(0,3-n),seconds:remaining,mainGoldMargin:remaining-1610,historyGoldMargin:remaining-1550,silverMargin:remaining-1560}:{goldGap:Math.max(0,v.gold-n),silverGap:Math.max(0,v.silver-n),seconds:remaining};
}
// Manual evidence only. No transfer of an observed delta to another catch or rating.
function observationText(v,label,optional=false){
  if(typeof v!=='string'||(!optional&&!v.trim())||v.length>300)throw Error('Enter '+label);
  return v.trim();
}
function observationIsolation(v){
  if(!['isolated','compound','uncertain'].includes(v))throw Error('Confirm event isolation');
  return v;
}
function observationScores(o){
  const before=observedWhole(o.before),after=observedWhole(o.after);
  if(after<before)throw Error('Score decreased; start a new observation');
  return {before,after,delta:after-before};
}
function optionalObservationNumber(v){return v===''||v===undefined||v===null?null:observedWhole(v);}
function fisherCatchObservation(m,fisher,o){
  const model=fisherLocalizedModel(m,fisher);
  if(model?.id!==993||!o)throw Error('No matching Fisher observation');
  const selected=model.evaluated.find(x=>x.id===observedWhole(o.item));
  if(!selected)throw Error('Confirm exact observed species');
  const rating=observedWhole(o.rating);if(!rating)throw Error('Enter positive collectability');
  const scores=observationScores(o),isolation=observationIsolation(o.isolation);
  const bite=o.bite,repeat=o.repeat;
  if(!['weak','strong','heavy','unknown'].includes(bite)||!['yes','no','unknown'].includes(repeat))throw Error('Confirm bite and repeat-catch status');
  return {mission:m.id,job:m.job,group:model.evaluationRef,selectedSpecies:{...selected},attributedSpecies:isolation==='isolated'?{...selected}:null,rating,...scores,isolation,bait:observationText(o.bait,'observed bait'),bite,hookset:observationText(o.hookset,'hookset'),actionState:observationText(o.actionState,'action state'),repeat,seconds:observedWhole(o.seconds,model.time),gp:optionalObservationNumber(o.gp),speciesDelta:isolation==='isolated'?scores.delta:null};
}
function fishSequenceProgress(m,fisher,observed,seconds,delivered=false){
  const v=fishSequenceModel(m,fisher);if(!v||typeof delivered!=='boolean'||(v.kind!=='delivery'&&delivered))throw Error('Invalid mission progress');
  const remaining=observedWhole(seconds,v.time);
  if(v.kind==='limited variety'){
    if(!observed||!Array.isArray(observed.caught)||new Set(observed.caught).size!==observed.caught.length||observed.caught.some(id=>!v.pool.some(p=>p.item===id))||!Array.isArray(observed.bait)||observed.bait.length!==v.baits.length)throw Error('Invalid limited variety observations');
    const bait=observed.bait.map((n,i)=>observedWhole(n,v.baits[i].count));
    return {gap:Math.max(0,v.minimumVariety-observed.caught.length),missing:v.pool.filter(p=>!observed.caught.includes(p.item)),goldGap:Math.max(0,v.gold-observedWhole(observed.score)),bait,seconds:remaining};
  }
  if(v.kind==='variety'){
    if(!Array.isArray(observed)||new Set(observed).size!==observed.length||observed.some(id=>!v.pool.some(p=>p.item===id)))throw Error('Invalid species');
    return {gap:Math.max(0,v.minimumVariety-observed.length),missing:v.pool.filter(p=>!observed.includes(p.item)),goldTimeRemaining:remaining-v.deadline.goldRemaining};
  }
  const n=observedWhole(observed),quota=v.targets[0]?.quantity;
  if(v.kind==='delivery') {
    if(delivered&&n<quota)throw Error('Confirm catch quota first');
    return {gap:Math.max(0,quota-n),deliveryPending:!delivered,seconds:remaining};
  }
  if(v.kind==='quantity')return {gap:Math.max(0,v.requiredQuantity-n),goldTimeRemaining:remaining-v.deadline.goldRemaining};
  if(v.kind==='specified')return {gap:Math.max(0,quota-n),goldTimeRemaining:remaining-v.deadline.goldRemaining};
  return {gap:Math.max(0,v.gold-n),seconds:remaining};
}


/* Exact land routes: community-reported gathered targets joined to pinned Item IDs,
   pinned objective/action identity, official GP costs. No score or yield prediction. */
const landRouteRows={"1289":{"identity":["oizys","MIN","EX+: Ruin Excavation Support",6,5413,150,null,6400,7400,"0",[[0,1138,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,5200,0,0,42060,0,125,[]]]],"targets":[[50375,"Unruined Relic"]],"kind":"boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Ruin_Excavation_Support"},"1290":{"identity":["oizys","MIN","EX+: Voyager Ecological Research",6,5413,120,1289,9900,11400,"0",[[0,1139,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,8400,0,0,42060,0,125,[]]]],"targets":[[50376,"Reliqued Claw"]],"kind":"chains and boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Voyager_Ecological_Research"},"1291":{"identity":["oizys","MIN","EX+: Voyager Excavation Research",6,5413,300,1290,1400,1750,"0",[[0,1140,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,1000,0,0,41307,2,125,[]]]],"targets":[[50375,"Unruined Relic"],[50378,"Reliqued Earring"]],"kind":"quantity and collectability","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Voyager_Excavation_Research"},"1317":{"identity":["oizys","BTN","EX+: Subterranean Ruin Research",6,5413,150,null,6400,7400,"0",[[0,1166,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,5200,0,0,42060,0,138,[]]]],"targets":[[50398,"Ghost Terrestrianemone Tentacle"]],"kind":"boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Subterranean_Ruin_Research"},"1318":{"identity":["oizys","BTN","EX+: Subterranean Aetherial Research",6,5413,120,1317,9900,11400,"0",[[0,1167,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,8400,0,0,42060,0,138,[]]]],"targets":[[50399,"Ghost Terrestrianemone Disc"]],"kind":"chains and boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Subterranean_Aetherial_Research"},"1319":{"identity":["oizys","BTN","EX+: Ruin Sample Procurement",6,5413,300,1318,1400,1750,"0",[[0,1168,111,"Gather items and achieve the target score within the time limit.\nNumber of items and collectability will be scored.",1,1000,0,0,41307,2,138,[]]]],"targets":[[50398,"Ghost Terrestrianemone Tentacle"],[50401,"Ghost Terrestrianemone Sand"]],"kind":"quantity and collectability","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Ruin_Sample_Procurement"},"1614":{"identity":["auxesia","MIN","EX: Granny Nickel Mining Analysis",5,5565,600,null,9100,10800,"0",[[0,1757,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,7100,0,0,42060,0,156,[]]]],"targets":[[52054,"Granny Nickel"]],"kind":"chains and boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%3A_Granny_Nickel_Mining_Analysis"},"1642":{"identity":["auxesia","BTN","EX: Dayspring Dew Harvesting Analysis",5,5565,600,null,9100,10800,"0",[[0,1791,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,7100,0,0,42060,0,169,[]]]],"targets":[[52076,"Dayspring Dew Leaves"]],"kind":"chains and boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%3A_Dayspring_Dew_Harvesting_Analysis"}};
Object.assign(landRouteRows,{"1282":{"identity":["oizys","MIN","Oizys Historical Reductions",4,5409,600,null,1350,1600,"0",[[0,1131,112,"Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",1,0,0,0,41307,2,123,[[0,1474,50381,25]]]]],"targets":[[50379,"Gravitoquartz"]],"kind":"timed reduction","output":{"item":50381,"name":"Gravitosand","quantity":25},"source":"https://ffxiv.consolegameswiki.com/wiki/Oizys_Historical_Reductions_%28Miner%29"},"1310":{"identity":["oizys","BTN","Oizys Historical Reductions",4,5409,600,null,1350,1600,"0",[[0,1159,112,"Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",1,0,0,0,41307,2,134,[[0,1499,50404,25]]]]],"targets":[[50402,"Solberyllia"]],"kind":"timed reduction","output":{"item":50404,"name":"Solberyllia Seeds","quantity":25},"source":"https://ffxiv.consolegameswiki.com/wiki/Oizys_Historical_Reductions_%28Botanist%29"},"1612":{"identity":["auxesia","MIN","Precious Metal Reductions",4,5556,600,null,1350,1600,"0",[[0,1755,112,"Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",1,0,0,0,41307,2,155,[[0,1994,52062,25]]]]],"targets":[[52060,"Rare Gold Artichoke Ore"]],"kind":"timed reduction","output":{"item":52062,"name":"Gold Artichoke Mineral Sand","quantity":25},"source":"https://ffxiv.consolegameswiki.com/wiki/Precious_Metal_Reductions"},"1640":{"identity":["auxesia","BTN","Resource Reductions for Research",4,5560,600,null,1350,1600,"0",[[0,1789,112,"Obtain the specified number of reduced items within the time limit.\nNumber of items will be scored.",1,0,0,0,41307,2,168,[[0,2016,52084,25]]]]],"targets":[[52082,"Hexapuff Cotton Boll"]],"kind":"timed reduction","output":{"item":52084,"name":"Hexapuff Seeds","quantity":25},"source":"https://ffxiv.consolegameswiki.com/wiki/Resource_Reductions_for_Research"}});
Object.assign(landRouteRows,{"1284":{"identity":["oizys","MIN","EX: Indicolite Rush",5,5409,600,null,4200,4800,"0",[[0,1133,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,3400,0,0,42060,0,122,[]]]],"targets":[[50427,"Indicolite"]],"kind":"chains","source":"https://ffxiv.consolegameswiki.com/wiki/EX%3A_Indicolite_Rush"},"1285":{"identity":["oizys","MIN","EX: Bedrock Distribution Survey",5,5409,600,null,5200,6400,"0",[[0,1134,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,4200,0,0,42060,0,123,[]]]],"targets":[[50372,"Oizys Bedrock"]],"kind":"boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%3A_Bedrock_Distribution_Survey"},"1286":{"identity":["oizys","MIN","EX: Extreme Mining Analysis",5,5409,600,null,9100,10800,"0",[[0,1135,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,7100,0,0,42060,0,123,[]]]],"targets":[[50373,"Oddweight Iron Sand"]],"kind":"chains and boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%3A_Extreme_Mining_Analysis"},"1312":{"identity":["oizys","BTN","EX: Terrestrianemone Tentacle Harvest",5,5422,600,null,4200,4800,"0",[[0,1161,106,"Achieve the target score within the time limit.\nSuccessful chains will be scored.",3,3400,0,0,42060,0,136,[]]]],"targets":[[50395,"Terrestrianemone Tentacle"]],"kind":"chains","source":"https://ffxiv.consolegameswiki.com/wiki/EX%3A_Terrestrianemone_Tentacle_Harvest"},"1313":{"identity":["oizys","BTN","EX: Environmental Development Survey",5,5422,600,null,5200,6400,"0",[[0,1162,107,"Achieve the target score within the time limit.\nInstances of Gatherer's Boon will be scored.",4,4200,0,0,42060,0,136,[]]]],"targets":[[50396,"Terrestrianemone Disc"]],"kind":"boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%3A_Environmental_Development_Survey"},"1314":{"identity":["oizys","BTN","EX: Extreme Harvesting Analysis",5,5409,600,null,9100,10800,"0",[[0,1163,108,"Achieve the target score within the time limit.\nChains and instances of Gatherer's Boon will be scored.",5,7100,0,0,42060,0,134,[]]]],"targets":[[50392,"Solberyllia Leaf"]],"kind":"chains and boons","source":"https://ffxiv.consolegameswiki.com/wiki/EX%3A_Extreme_Harvesting_Analysis"}});

Object.assign(landRouteRows,{"442":{"identity":["sinus-ardorum","BTN","EX+: High-grade Energization Materials III",6,5222,180,441,900,1200,"0",[[0,134,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,800,0,0,41307,2,18,[]]]],"targets":[[48701,"Mycophlox Scales"]],"kind":"collectability","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_High-grade_Energization_Materials_III_%28Botanist%29","lottery":["0","0"]},"896":{"identity":["phaenna","MIN","EX+: Hyper-refractive Lenses",6,5305,180,null,1000,1200,"0",[[0,600,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,700,0,0,41307,2,53,[]]]],"targets":[[47371,"Soda Vitrilith"]],"kind":"collectability","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Hyper-refractive_Lenses","lottery":["0","15"],"collectRevision":1025135},"919":{"identity":["phaenna","MIN","EX+: Geothermal Survey",6,5308,180,918,1000,1200,"0",[[0,623,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,700,0,0,41307,2,60,[]]]],"targets":[[47375,"Glass Jasper"]],"kind":"collectability","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Geothermal_Survey_%28Miner%29","lottery":["12","0"]},"938":{"identity":["phaenna","BTN","EX+: Ultrathin Lenses",6,5319,180,null,1000,1200,"0",[[0,642,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,700,0,0,41307,2,64,[]]]],"targets":[[47402,"Myrrhine Leaf"]],"kind":"collectability","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Ultrathin_Lenses","lottery":["0","16"],"collectRevision":1025179},"961":{"identity":["phaenna","BTN","EX+: Geothermal Survey",6,5308,180,960,1000,1200,"0",[[0,665,109,"Gather collectables and achieve the target score within the time limit.\nCollectability will be scored.",1,700,0,0,41307,2,71,[]]]],"targets":[[47406,"Ventweed"]],"kind":"collectability","source":"https://ffxiv.consolegameswiki.com/wiki/EX%2B%3A_Geothermal_Survey_%28Botanist%29","lottery":["12","0"]}});
function landRouteModel(m){
  const r=landRouteRows[m?.id];if(!r)return null;
  if(r.lottery&&(m.special!==false||m.raw?.IsSpecialQuest!=='False'||m.raw?.MissionLotteryCond!==r.lottery[0]||m.raw?.WKSMissionLotterySpecialCond!==r.lottery[1]))return null;
  try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(r.identity))return null;}catch{return null;}
  const o=m.objectives[0];
  return {kind:r.kind,targets:r.targets.map(([item,name])=>({item,name})),source:r.source,
    action:o.raw.TemporaryAction,uses:o.raw.TemporaryActionCount,bronze:o.raw.BronzeScore,
    silver:m.silver,gold:m.gold,time:m.timeLimitSec,predecessor:m.previousMission,output:r.output?{...r.output}:null};
}
// All decisions are alternatives based on the player's current node, not a rotation.
// No prediction of Greater Reach restoration, collectable points, or future success.
function landRoutePlan(m,live){
  const r=landRouteModel(m);if(!r||!live||typeof live!=='object'||Array.isArray(live))throw Error('Invalid land route');
  const allowed=['score','seconds','gp','reserve','integrity','chance','boon','chain','dutyReady','quick','uses','outputs'];
  if(Object.keys(live).some(k=>!allowed.includes(k)))throw Error('Unknown live field');
  const score=observedWhole(live.score),seconds=observedWhole(live.seconds,r.time),gp=observedWhole(live.gp,99999),reserve=observedWhole(live.reserve,99999),integrity=observedWhole(live.integrity,99);
  const min=m.job==='MIN',spendable=Math.max(0,gp-reserve),actions=[];
  const offer=(name,cost,reason)=>actions.push({name,cost,affordable:cost<=spendable,reason});
  const gap=Math.max(0,r.gold-score);
  if(!r.output&&Object.hasOwn(live,'outputs'))throw Error('No reduction output objective');
  const quantityGap=r.output?Math.max(0,r.output.quantity-observedWhole(live.outputs)):null;
  const need=gap>0||(quantityGap!==null&&quantityGap>0);
  if(r.action===42060){
    if(Object.hasOwn(live,'uses'))throw Error('No finite duty use count');
    const chance=observedWhole(live.chance,100),boon=observedWhole(live.boon,100),chain=observedWhole(live.chain,999);
    if(typeof live.dutyReady!=='boolean'||typeof live.quick!=='boolean')throw Error('Confirm live duty and quick gathering state');
    if(need&&seconds&&integrity){
      if(chance>0&&chance<100)offer(min?'Sharp Vision II':'Field Mastery II',100,'Improve success before extending a chain; check the resulting live chance.');
      if(r.kind!=='chains'&&chance>0&&boon>0&&boon<100)offer(min?"Mountaineer's Gift II":"Pioneer's Gift II",100,'Improve boon chance before the next gather; check the displayed chance.');
      if(chance>0&&(chain>0||(r.kind==='boons'&&boon>0))&&integrity===1)offer(min?'Solid Reason':'Ageless Words',300,'If integrity is below maximum, extend the current node before its last attempt; use Wise to the World only if lit.');
      if(chance>0&&live.dutyReady&&!live.quick)offer('Greater Reach',0,'Use the lit duty action while still on the node with room for restoration; restores GP and a random number of attempts, not a guaranteed four.');
    }
  }else{
    if(['chance','boon','chain','quick'].some(k=>Object.hasOwn(live,k)))throw Error('Scoring-chain fields do not apply');
    const uses=observedWhole(live.uses,r.uses);
    if(typeof live.dutyReady!=='boolean')throw Error('Confirm duty availability');
    if(need&&seconds&&integrity>1){
      offer('Scrutiny',200,'Compare the next appraisal preview; leave at least one integrity for Collect.');
      if(uses&&live.dutyReady)offer("Collector's Stellar Standard",0,'Use before the next Brazen or Meticulous appraisal; compare the preview and remaining integrity. Do not assume both appraisals benefit from a single use.');
    }
    if(need&&seconds&&integrity>0)offer(min?'Solid Reason':'Ageless Words',300,'Only if integrity is below maximum and the extra collect or appraisal is useful.');
  }
  return {gap,quantityGap,seconds,spendable,actions,scoreTargetMet:gap===0,targetsMet:!need};
}


const landDeliveryRows={"536":{"identity":["sinus-ardorum","MIN","Insulating Material",1,5220,1200,null,0,0,"0",[[0,567,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,32,[[0,320,46181,16]]],[1,568,144,"Deliver items to the designated location.",10,0,0,0,0,0,39,[]]]],"item":46181,"name":"Lunar Insulating Material","quantity":16},"537":{"identity":["sinus-ardorum","MIN","Fallen Drone Salvage",1,5220,1200,null,0,0,"0",[[0,569,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,33,[[0,321,46182,16]]],[1,570,144,"Deliver items to the designated location.",10,0,0,0,0,0,41,[]]]],"item":46182,"name":"Fallen Drone","quantity":16},"538":{"identity":["sinus-ardorum","MIN","Rare Siderite Extraction",1,5220,1200,null,0,0,"0",[[0,571,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,34,[[0,322,46184,16]]],[1,572,144,"Deliver items to the designated location.",10,0,0,0,0,0,42,[]]]],"item":46184,"name":"Siderite","quantity":16},"539":{"identity":["sinus-ardorum","BTN","Medicinal Sclerotia",1,5224,1200,null,0,0,"0",[[0,577,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,35,[[0,325,46282,16]]],[1,578,144,"Deliver items to the designated location.",10,0,0,0,0,0,45,[]]]],"item":46282,"name":"Mycophos Sclerotium","quantity":16},"540":{"identity":["sinus-ardorum","BTN","Sporing Mist Analysis",1,5220,1200,null,0,0,"0",[[0,575,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,36,[[0,324,46281,16]]],[1,576,144,"Deliver items to the designated location.",10,0,0,0,0,0,47,[]]]],"item":46281,"name":"Vegetation Sample","quantity":16},"541":{"identity":["sinus-ardorum","BTN","Mutated Spongoi",1,5222,1200,null,0,0,"0",[[0,573,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,37,[[0,323,46279,16]]],[1,574,144,"Deliver items to the designated location.",10,0,0,0,0,0,49,[]]]],"item":46279,"name":"Mutated Spongos","quantity":16},"1031":{"identity":["phaenna","MIN","Lightning Rod Materials",1,5305,1200,null,0,0,"0",[[0,1047,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,95,[[0,1173,47416,16]]],[1,1048,144,"Deliver items to the designated location.",10,0,0,0,0,0,86,[]]]],"item":47416,"name":"Lightning Rod Quartz","quantity":16},"1032":{"identity":["phaenna","MIN","Rare Glass Resources",1,5302,1200,null,0,0,"0",[[0,1049,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,96,[[0,1174,47417,16]]],[1,1050,144,"Deliver items to the designated location.",10,0,0,0,0,0,87,[]]]],"item":47417,"name":"Cold-fused Phainoglass","quantity":16},"1033":{"identity":["phaenna","MIN","Metallic Materials",1,5304,1200,null,0,0,"0",[[0,1051,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,97,[[0,1175,47418,16]]],[1,1052,144,"Deliver items to the designated location.",10,0,0,0,0,0,93,[]]]],"item":47418,"name":"Phainopyrite","quantity":16},"1034":{"identity":["phaenna","BTN","Supply Route Clearing",1,5303,1200,null,0,0,"0",[[0,1053,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,98,[[0,1176,47419,16]]],[1,1054,144,"Deliver items to the designated location.",10,0,0,0,0,0,85,[]]]],"item":47419,"name":"Amethyst Cupflower","quantity":16},"1035":{"identity":["phaenna","BTN","Glass Flora Samples",1,5304,1200,null,0,0,"0",[[0,1055,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,99,[[0,1177,47420,16]]],[1,1056,144,"Deliver items to the designated location.",10,0,0,0,0,0,88,[]]]],"item":47420,"name":"Hardened Distempered Grass","quantity":16},"1036":{"identity":["phaenna","BTN","Mutated Flora",1,5306,1200,null,0,0,"0",[[0,1057,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,100,[[0,1178,47421,16]]],[1,1058,144,"Deliver items to the designated location.",10,0,0,0,0,0,89,[]]]],"item":47421,"name":"Mosaic Grass Seed","quantity":16},"1364":{"identity":["oizys","MIN","Gilded Coral Rush",1,5419,1200,null,0,0,"0",[[0,1421,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,109,[[0,1502,50407,16]]],[1,1422,144,"Deliver items to the designated location.",10,0,0,0,0,0,104,[]]]],"item":50407,"name":"Gilded Coral","quantity":16},"1365":{"identity":["oizys","MIN","Long-lost Carrot Mining",1,5417,1200,null,0,0,"0",[[0,1423,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,110,[[0,1503,50408,16]]],[1,1424,144,"Deliver items to the designated location.",10,0,0,0,0,0,107,[]]]],"item":50408,"name":"Long-lostlith","quantity":16},"1366":{"identity":["oizys","BTN","Hydrophytic Flora Harvest",1,5418,1200,null,0,0,"0",[[0,1425,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,111,[[0,1504,50409,16]]],[1,1426,144,"Deliver items to the designated location.",10,0,0,0,0,0,103,[]]]],"item":50409,"name":"Foregone Globe Root","quantity":16},"1367":{"identity":["oizys","BTN","Medicinal Flora Harvest",1,5414,1200,null,0,0,"0",[[0,1427,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,112,[[0,1505,50410,16]]],[1,1428,144,"Deliver items to the designated location.",10,0,0,0,0,0,108,[]]]],"item":50410,"name":"Powdered Hectatoid","quantity":16},"1694":{"identity":["auxesia","MIN","Rare Gold Artichoke Ore",1,5553,1200,null,0,0,"0",[[0,1871,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,173,[[0,2019,52087,16]]],[1,1872,144,"Deliver items to the designated location.",10,0,0,0,0,0,188,[]]]],"item":52087,"name":"Gold Granny Nickel","quantity":16},"1695":{"identity":["auxesia","MIN","Machina Repair Plating Materials",1,5557,1200,null,0,0,"0",[[0,1873,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,174,[[0,2020,52088,16]]],[1,1874,144,"Deliver items to the designated location.",10,0,0,0,0,0,189,[]]]],"item":52088,"name":"Unusual Gold Sand","quantity":16},"1696":{"identity":["auxesia","BTN","Flamethrower Alternative",1,5557,1200,null,0,0,"0",[[0,1875,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,175,[[0,2021,52089,16]]],[1,1876,144,"Deliver items to the designated location.",10,0,0,0,0,0,185,[]]]],"item":52089,"name":"Non-native Spinopitcher","quantity":16},"1697":{"identity":["auxesia","BTN","Fungi Samples",1,5566,1200,null,0,0,"0",[[0,1877,139,"Gather the specified number of items within the time limit.",10,0,0,0,0,0,176,[[0,2022,52090,16]]],[1,1878,144,"Deliver items to the designated location.",10,0,0,0,0,0,192,[]]]],"item":52090,"name":"Plower's Pileus","quantity":16}};
function landDeliveryModel(m){
  const r=landDeliveryRows[m?.id];if(!r||m.special!==true||m.raw?.IsSpecialQuest!=='True')return null;
  try{if(JSON.stringify(fishSequenceSignature(m))!==JSON.stringify(r.identity))return null;}catch{return null;}
  return {item:r.item,name:r.name,quantity:r.quantity,time:m.timeLimitSec,objectives:m.objectives.map(o=>o.todo)};
}
function landDeliveryProgress(m,collected,seconds,travel,delivered){
  const r=landDeliveryModel(m);if(!r||typeof delivered!=='boolean')throw Error('Invalid delivery route');
  collected=observedWhole(collected);seconds=observedWhole(seconds,r.time);travel=observedWhole(travel,r.time);
  const gap=Math.max(0,r.quantity-collected);if(delivered&&gap)throw Error('Confirm required items before delivery');
  return {gap,seconds,travelBudget:Math.max(0,seconds-travel),deliveryPending:!delivered,phase:delivered?'confirmed':seconds===0?'expired':gap===0?'deliver':seconds<=travel?'travel reserve reached':'gather'};
}
// I81: exact Red Alert collection points, distinct from gathering/cast locations.
const redAlertRows={"536":["Insulating Material","MIN","sinus-ardorum","Astromagnetic Storm",2,12.2,20.1],"537":["Fallen Drone Salvage","MIN","sinus-ardorum","Astromagnetic Storm",1,19.7,16.6],"538":["Rare Siderite Extraction","MIN","sinus-ardorum","Meteor Showers",1,17.1,25.7],"539":["Medicinal Sclerotia","BTN","sinus-ardorum","Meteor Showers",2,31.3,4.4],"540":["Sporing Mist Analysis","BTN","sinus-ardorum","Sporing Mist",2,23.5,17.3],"541":["Mutated Spongoi","BTN","sinus-ardorum","Sporing Mist",1,34.6,23.5],"542":["Edible Fish","FSH","sinus-ardorum","Astromagnetic Storm",2,12.2,20.1],"543":["Sunken Drone Salvage","FSH","sinus-ardorum","Astromagnetic Storm",1,19.7,16.6],"544":["Mutated Fish","FSH","sinus-ardorum","Sporing Mist",2,23.5,17.3],"1031":["Lightning Rod Materials","MIN","phaenna","Thunderstorms",2,9.2,11.2],"1032":["Rare Glass Resources","MIN","phaenna","Annealing Winds",1,26.3,7.4],"1033":["Metallic Materials","MIN","phaenna","Glass Rain",2,24.6,31.4],"1034":["Supply Route Clearing","BTN","phaenna","Thunderstorms",2,24.9,17.3],"1035":["Glass Flora Samples","BTN","phaenna","Annealing Winds",1,11.2,6.2],"1036":["Mutated Flora","BTN","phaenna","Annealing Winds",2,21.7,28.3],"1037":["Soup Broth Ingredients","FSH","phaenna","Annealing Winds",1,26.3,7.4],"1038":["Oil-extractable Aquatic Life","FSH","phaenna","Annealing Winds",2,29.6,22.2],"1039":["Elemental-esque Specimen Acquisition","FSH","phaenna","Glass Rain",1,32.5,34.2],"1364":["Gilded Coral Rush","MIN","oizys","Bubble Bloom",1,14.1,39],"1365":["Long-lost Carrot Mining","MIN","oizys","Gale-force Winds",2,8.2,12.3],"1366":["Hydrophytic Flora Harvest","BTN","oizys","Bubble Bloom",1,10.1,24.6],"1367":["Medicinal Flora Harvest","BTN","oizys","Gale-force Winds",2,19,20.5],"1368":["Iron Coral Collection","FSH","oizys","Bubble Bloom",1,14.1,39],"1369":["Sunken Relic Salvage","FSH","oizys","Gale-force Winds",1,24.1,20.2],"1694":["Rare Gold Artichoke Ore","MIN","auxesia","Auroral Flare",2,27.4,21.6],"1695":["Machina Repair Plating Materials","MIN","auxesia","Floracane",1,14.1,30],"1696":["Flamethrower Alternative","BTN","auxesia","Auroral Flare",1,20.7,28.5],"1697":["Fungi Samples","BTN","auxesia","Floracane",2,14.4,25.9],"1698":["Luminescent Aquatic Flora","FSH","auxesia","Auroral Flare",1,8.3,27.2],"1699":["Incense Materials","FSH","auxesia","Floracane",1,16.7,11.3]};
const redAlertSource='https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Red_Alert&oldid=1337691';
const lefledaSource='https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=Lefleda&oldid=1334553';
const redAlertTransport={
 'sinus-ardorum':{x:21.8,y:21.4,alternate:'21.8, 21.3',source:'https://na.finalfantasyxiv.com/lodestone/topics/detail/06944d892fd98cc00b2a28ff77edbafa4f7eef54'},
 phaenna:{x:28.3,y:12.6,source:lefledaSource},
 oizys:{x:18.3,y:24.3,source:lefledaSource},
 auxesia:{x:27.0,y:28.5,source:lefledaSource,corroboration:'https://www.icy-veins.com/ffxiv/auxesia (2026-06-09)'}
};
function redAlertDeliveryModel(m,fisher){
 const r=redAlertRows[m?.id];if(!r||m.special!==true||m.raw?.IsSpecialQuest!=='True')return null;
 const [name,job,planet,weather,variant,x,y]=r;
 if(m.name!==name||m.job!==job||m.planet!==planet)return null;
 const f=job==='FSH'?fishSequenceModel(m,fisher):null;
 if(job==='FSH'?f?.kind!=='delivery':!landDeliveryModel(m))return null;
 const previous=f?.location?.turn??null;
 const alternate=previous&&previous!==x.toFixed(1)+', '+y.toFixed(1)?previous:null;
 return {weather,variant,x,y,alternate,cast:f?.location?.cast??null,transport:{...redAlertTransport[planet]},source:redAlertSource};
}
function redAlertNavigation(m,fisher,activeWeather,activeVariant){
 const v=redAlertDeliveryModel(m,fisher);if(!v)return null;
 return {...v,applicable:activeWeather===v.weather&&activeVariant===v.variant};
}
function renderRedAlertNavigation(document,text,box,m,fisher){
 const v=redAlertDeliveryModel(m,fisher);if(!v)return;
 const panel=text(box,'div','');panel.id='red-alert-navigation';
 text(panel,'h4','Red Alert collection point');
 text(panel,'p','Expected alert: '+v.weather+' · variant '+v.variant+' ('+(v.variant===1?'α':'β')+'). Confirm the active mission and live marker, not weather alone.');
 const label=text(panel,'label','Active Red Alert variant'),select=document.createElement('select');
 select.setAttribute('aria-label','Active Red Alert variant');label.append(select);
 for(const [value,caption] of [['','Unknown / not confirmed'],['match',v.weather+' · variant '+v.variant],['other','Different variant or alert inactive']]){
  const option=document.createElement('option');option.value=value;option.textContent=caption;select.append(option);
 }
 const out=text(panel,'p','');out.setAttribute('role','status');out.id='red-alert-destination';
 const update=()=>{
  const nav=redAlertNavigation(m,fisher,select.value==='match'?v.weather:null,select.value==='match'?v.variant:null);
  out.textContent=nav.applicable?'Reported collection point X'+v.x.toFixed(1)+', Y'+v.y.toFixed(1)+'. '+(v.alternate?'Earlier Fisher source reports '+v.alternate+'; confirm exact live marker. ':'')+'Not a gathering node or cast location. Once quota is met, go to the live collection point and interact; verify delivery in game.':'Confirm the matching active variant before using these collection coordinates.';
 };
 select.addEventListener('change',update);update();
 const tr=v.transport;
 text(panel,'p','During an active alert, check Lefleda at X'+tr.x.toFixed(1)+', Y'+tr.y.toFixed(1)+' for travel to the appropriate mission site. '+(tr.alternate?'Community source reports '+tr.alternate+'; use the live NPC marker. ':'')+'Travel to the site is not delivery confirmation. No estimated travel time.');
 text(panel,'small','Collection source: '+v.source+' · Transport source: '+tr.source+(tr.corroboration?' · '+tr.corroboration:'')+'.');
}

function speedClock(sec){return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}

function fishIntuitionModel(m,fisher){
  const row=intuitionRows[m?.id];
  if(!row||!Array.isArray(m.objectives))return null;
  try{if(JSON.stringify(intuitionSignature(m))!==JSON.stringify(row.identity))return null;}catch{return null;}
  if(fisher?.source?.commit!==sourceCommit||fisher.source.sheets?.FishingSpot!==fisherSheet||fisher.source.sheets?.Item!==itemSheet||!Array.isArray(fisher.spots))return null;
  const spots=fisher.spots.filter(s=>s.id===row.spot);
  if(spots.length!==1||spots[0].placeNameId!==m.placeNameId||JSON.stringify(spots[0].fish)!==JSON.stringify(row.pool.map(f=>f[0]))||row.pool.some(([i,n])=>fisher.names?.[i]!==n))return null;
  return {spot:row.spot,target:row.target,targetName:fisher.names[row.target],prerequisites:row.prerequisites.map(p=>({...p})),seconds:row.seconds,evidence:row.evidence};
}
// Manual counts for the player's current attempt, not a simulated game state.
// The player confirms the buff and may enter its actual remaining duration.
function fishIntuitionPlan(m,fisher,counts,remaining){
  const model=fishIntuitionModel(m,fisher);
  if(!model||!counts||typeof counts!=='object'||Array.isArray(counts)||Object.keys(counts).length!==model.prerequisites.length||model.prerequisites.some(p=>!Object.hasOwn(counts,p.item)))throw Error('No matching intuition progress');
  const gaps=model.prerequisites.map(p=>({item:p.item,remaining:Math.max(0,p.quantity-observedWhole(counts[p.item]))}));
  let seconds=null;
  if(remaining!==undefined&&remaining!==''){
    if(model.seconds===null)throw Error('Unknown reported duration');
    seconds=observedWhole(remaining,model.seconds);
  }
  return {gaps,requirementsMet:gaps.every(p=>p.remaining===0),reportedDuration:model.seconds,observedRemaining:seconds};
}

// Master completion minima: first source objective independently corroborated by mission wiki.
const masterRows={
  "1675": {
    "identity": [
      "auxesia",
      "FSH",
      "Master: Botanifish Diversity Survey",
      6,
      5544,
      240,
      null,
      0,
      0,
      [
        [
          0,
          1830,
          315,
          1,
          10000,
          0,
          0,
          []
        ],
        [
          1,
          1831,
          315,
          1,
          40000,
          0,
          0,
          []
        ],
        [
          2,
          1832,
          315,
          1,
          0,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10226,
    "pool": [
      [
        52214,
        "Topiary Gibal"
      ],
      [
        52215,
        "Botanitrout"
      ],
      [
        52216,
        "Peachpetal Shell"
      ],
      [
        52217,
        "Chlorotic Pike"
      ],
      [
        52218,
        "Riotous Dianthus"
      ],
      [
        52219,
        "Wisteria Jellyfish"
      ]
    ],
    "minimum": 10000,
    "revision": 1337718
  },
  "1676": {
    "identity": [
      "auxesia",
      "FSH",
      "Master: Botanifish Ecosystem Survey",
      6,
      5544,
      300,
      null,
      0,
      0,
      [
        [
          0,
          1833,
          316,
          1,
          8000,
          0,
          0,
          []
        ],
        [
          1,
          1834,
          316,
          1,
          30500,
          0,
          0,
          []
        ],
        [
          2,
          1835,
          316,
          1,
          0,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10227,
    "pool": [
      [
        52220,
        "Topiary Gibal"
      ],
      [
        52221,
        "Botanitrout"
      ],
      [
        52222,
        "Cotyledon Grouper"
      ],
      [
        52223,
        "Greater Petalwing"
      ],
      [
        52224,
        "Shroud in a Bottle"
      ],
      [
        52225,
        "Topiary Cetacean"
      ]
    ],
    "minimum": 8000,
    "revision": 1337717
  },
  "1677": {
    "identity": [
      "auxesia",
      "FSH",
      "Master: Legendary Botanifish Survey",
      6,
      5544,
      420,
      null,
      0,
      0,
      [
        [
          0,
          1836,
          317,
          6,
          30000,
          0,
          0,
          []
        ],
        [
          1,
          1837,
          317,
          6,
          150000,
          0,
          0,
          []
        ],
        [
          2,
          1838,
          317,
          6,
          0,
          0,
          0,
          []
        ]
      ]
    ],
    "spot": 10228,
    "pool": [
      [
        52226,
        "Topiary Gibal"
      ],
      [
        52227,
        "Fishform: Nutrigrowth"
      ],
      [
        52228,
        "Drifting Dragon"
      ],
      [
        52229,
        "Auroral Petalfish"
      ],
      [
        52230,
        "Fishform: Aqualevel"
      ],
      [
        52231,
        "Topiary Serpent"
      ]
    ],
    "minimum": 30000,
    "revision": 1337720
  }
};
// Pinned WKSMissionToDoRecover.csv at 44948e4c, blob d59004e6499eeafadc2c9c0220581bd994e85352.
// Preserve unknown field labels. Ecosystem's mission table independently corroborates the interpretation for #1676 only.
const masterStageRows={
  1675:{second:40000,recoverIds:[4,5],recover:[[60,500,1],[270,600,1]],action:42059,uses:2},
  1676:{second:30500,recoverIds:[20,21],recover:[[240,700,1],[360,700,1]],action:42068,uses:2},
  1677:{second:150000,recoverIds:[18,19],recover:[[90,700,0],[330,700,0]],action:0,uses:0}
};
// Community mission tables independently label the pinned recovery fields for
// each of these exact six land-gathering missions. No score formula inferred.
const landMasterRows={
  1619:['MIN','Geological',1762,312,1,2250,7500,12,42060,0,291,1196,159],
  1620:['MIN','Botanical',1765,313,5,6000,17100,14,42060,0,292,0,159],
  1621:['MIN','Ecological',1768,314,1,2500,6250,16,41307,2,293,1198,159],
  1647:['BTN','Geological',1796,312,1,2250,7500,12,42060,0,319,1211,172],
  1648:['BTN','Botanical',1799,313,5,6000,17100,14,42060,0,320,0,172],
  1649:['BTN','Ecological',1802,314,1,2500,6250,16,41307,2,321,1213,172]
};
function landMasterStages(m,score){
  const row=landMasterRows[m?.id];if(!row)return null;
  const [job,name,todo,txt,type,first,second,recover,action,uses,node,evalId,marker]=row;
  const thresholds=[first,second,0],recoverIds=[recover,recover+1,0];
  const identity=['auxesia',job,'Master: Auxesia '+name+' Research',6,5557,120,null,0,0,thresholds.map((n,i)=>[i,todo+i,txt,type,n,0,0,[]])];
  try{
    if(JSON.stringify(intuitionSignature(m))!==JSON.stringify(identity)||m.raw?.Unknown2!=='True')return null;
    if(!m.objectives.every((o,i)=>o.raw.Unknown18===[100,150,200][i]&&o.raw.Unknown19===recoverIds[i]&&o.raw.TemporaryAction===action&&o.raw.TemporaryActionCount===uses&&o.raw.Unknown11===node&&o.raw.Unknown10===evalId&&o.raw.MapMarker===marker))return null;
  }catch{return null;}
  const current=observedWhole(score);
  const stages=thresholds.slice(0,2).map((threshold,i)=>({
    threshold,gap:Math.max(0,threshold-current),reached:current>=threshold,
    recoveryId:recoverIds[i],reportedBonus:{seconds:[60,120][i],gp:1000,dutyUses:uses,multiplierAfter:[1.5,2][i]}
  }));
  const evaluated=m.id===1621?[{id:52057,name:'Tortoisepine Amber',collectable:false},{id:52059,name:'Tortoisepine Aethersand',collectable:true}]:m.id===1649?[{id:52079,name:'Cerulift Log',collectable:false},{id:52081,name:'Cerulift Root',collectable:true}]:null;
  const evaluationObjectives=evaluated?m.objectives.map(o=>({todo:o.todo,group:o.raw.Unknown10,items:evaluated.map(x=>({...x}))})):null;
  return {stages,canComplete:stages[0].reached,next:stages.findIndex(s=>!s.reached)+1||null,initialSeconds:120,sourceActionId:action,sourceInitialUses:uses,...(evaluationObjectives?{evaluationObjectives}:{})};
}
// Conditional arithmetic from a player-observed batch; never extrapolate across a milestone.
function landMasterObservedPlan(m,before,score){
  const now=landMasterStages(m,score);
  if(!now)throw Error('No matching land Master mission');
  if(now.next===null)return {next:null,gap:0,gain:null,repeats:null};
  const previous=landMasterStages(m,before);
  const gain=observedWhole(score)-observedWhole(before);
  if(previous.next!==now.next||gain<=0)throw Error('Use a positive observed gain entirely within the current objective');
  const gap=now.stages[now.next-1].gap;
  return {next:now.next,gap,gain,repeats:Math.ceil(gap/gain)};
}
// Objective 3 denotes the stage after both displayed milestones; live availability remains manual.
function landMasterItemObservation(m,o){
  const model=landMasterStages(m,0);
  if(!model?.evaluationObjectives||!o)throw Error('No matching Master item observation');
  const scores=observationScores(o),start=landMasterStages(m,scores.before),end=landMasterStages(m,scores.after);
  const objective=model.evaluationObjectives[(start.next??3)-1],endObjective=model.evaluationObjectives[(end.next??3)-1];
  if(observedWhole(o.todo)!==objective.todo)throw Error('Starting objective disagrees with displayed score stage');
  const target=objective.items.find(x=>x.id===observedWhole(o.item));
  if(!target)throw Error('Confirm exact target for starting objective');
  const mode=target.collectable?'collectability':'quantity';
  if(o.mode!==mode)throw Error('Observed quantity or collectability does not match target role');
  const amount=observedWhole(o.amount);if(!amount)throw Error('Enter positive observed quantity or rating');
  const isolation=observationIsolation(o.isolation),crossedMilestone=objective.todo!==endObjective.todo,attributed=isolation==='isolated'&&!crossedMilestone;
  return {mission:m.id,job:m.job,todo:objective.todo,group:objective.group,endingTodo:endObjective.todo,selectedTarget:{...target},attributedTarget:attributed?{...target}:null,mode,amount,...scores,isolation,crossedMilestone,itemDelta:attributed?scores.delta:null};
}
function fishMasterStages(m,fisher,score){
  const model=fishMasterModel(m,fisher), row=masterStageRows[m?.id];
  if(!model||!row)return null;
  if(!m.objectives.every((o,i)=>o.raw?.Unknown18===[100,150,200][i]&&o.raw.Unknown19===(row.recoverIds[i]??0)&&o.raw.TemporaryAction===row.action&&o.raw.TemporaryActionCount===row.uses))return null;
  const current=observedWhole(score);
  const stages=[model.minimum,row.second].map((threshold,i)=>({
    threshold,gap:Math.max(0,threshold-current),reached:current>=threshold,
    rawMultiplierAfter:[150,200][i],rawRecoveryId:row.recoverIds[i],
    rawRecovery:[...row.recover[i]],
    // Community table explicitly reports these values for #1676.
    reportedBonus:m.id===1676?{seconds:row.recover[i][0],gp:row.recover[i][1],dutyUses:row.recover[i][2],multiplierAfter:[1.5,2][i]}:null
  }));
  return {stages,canComplete:stages[0].reached,next:stages.findIndex(s=>!s.reached)+1||null};
}
function fishMasterModel(m,fisher){
  const row=masterRows[m?.id];if(!row)return null;
  try{if(JSON.stringify(intuitionSignature(m))!==JSON.stringify(row.identity))return null;}catch{return null;}
  if(fisher?.source?.commit!==sourceCommit||fisher.source.sheets?.FishingSpot!==fisherSheet||fisher.source.sheets?.Item!==itemSheet||!Array.isArray(fisher.spots))return null;
  const spots=fisher.spots.filter(s=>s.id===row.spot);
  if(spots.length!==1||spots[0].placeNameId!==m.placeNameId||JSON.stringify(spots[0].fish)!==JSON.stringify(row.pool.map(f=>f[0]))||row.pool.some(([i,n])=>fisher.names?.[i]!==n))return null;
  return {spot:row.spot,minimum:row.minimum,revision:row.revision};
}
// Refined bait observations are separate from score formulas and never infer impossibility from a dash.
const masterBaitRows={
  1675:['Cosmic Mayfly','Refined Cosmic Mayfly',3,[['-','100 / 200'],['-',null],['-',null],['-','300 / 600'],[null,'500 / 1000'],[null,'1000 / 2000']],'Prioritize Riotous Dianthus to build the reported intuition prerequisite for Wisteria Jellyfish; use the live buff tracker. Refined-bait cells for these targets are blank, not confirmed exclusions or guarantees.'],
  1676:['Cosmoleech','Refined Cosmoleech',3,[['-',null],['6-8',null],['-','200 / 1000 / 1500–2000'],['-','600 / 3000 / 4500–7500'],['-',null],['-','800 / 4000 / 6000–10000']],'The sheet suggests starting with Patience II and Refined Cosmoleech to obtain Botanitrout for mooching. Verify actual mooch availability. Reported collectable score groups lack established collectability boundaries.'],
  1677:['Stellar Midge Larva','Refined Stellar Midge Larva',6,[['6-8','1050'],['-',null],['6-8','2390'],['-',null],['9-12','2510'],['15-20','56120–59040 (large column)']],'Use the exact intuition checklist for Topiary Serpent; refined bait has reported observations for all three prerequisite species and the target. Check the live buff before attempting the target.']
};
function fishMasterBaitModel(m,fisher){
  const base=fishMasterModel(m,fisher),row=masterBaitRows[m?.id];if(!base||!row)return null;
  const [normal,refined,initial,observations,strategy]=row;
  return {normal,refined,initial,strategy,fish:masterRows[m.id].pool.map(([item,name],i)=>({item,name,refinedObservation:observations[i][0],scoreObservation:observations[i][1]}))};
}
function fishMasterPlan(m,fisher,score){
  const model=fishMasterModel(m,fisher);if(!model)throw Error('No matching Master completion model');
  const current=observedWhole(score);
  return {minimum:model.minimum,gap:Math.max(0,model.minimum-current)};
}
function identicalCastStatus(value){
  return value===true?'reported possible':value===false?'reported restricted':'unknown';
}
function fishActionModel(m,fisher){
  const row=fishActionRows[m?.id];
  if(!row||!matchesObservation(m,row.identity,row.kind,row.time)||m.placeNameId!==row.place||m.craftJob!==row.craft)return null;
  const o=m.objectives[0];
  if(o.items.length!==0||o.raw.RequiredFishQuantity!==0||o.raw.RequiredFishVariety!==0)return null;
  if(fisher?.source?.commit!==sourceCommit||fisher.source.sheets?.FishingSpot!==fisherSheet||fisher.source.sheets?.Item!==itemSheet||!Array.isArray(fisher.spots))return null;
  const spots=fisher.spots.filter(s=>s.id===row.spot);
  if(spots.length!==1||spots[0].placeNameId!==row.place||JSON.stringify(spots[0].fish)!==JSON.stringify(row.fish.map(f=>f[0]))||row.fish.some(f=>fisher.names?.[f[0]]!==f[1]))return null;
  return {spot:row.spot,bait:row.bait,fish:row.fish.map(f=>({item:f[0],name:f[1],doubleHook:f[2]??null,tripleHook:f[3]??null,identicalCast:identicalCastStatus(f[4])})),intuition:row.intuition?{...row.intuition}:null,sizeNote:row.sizeNote??null,evidence:row.evidence};
}
// Only the newly reconciled quantity-and-size observations support this comparison.
// Each hypothetical fish must contribute the same selected reported points.
// Reported counts depend on gear and species; do not predict action success or stacking.
function fishActionComparison(m,fisher,score,item,large){
  if(![1004,1666].includes(m?.id))throw Error('No supported action score comparison');
  const v=fishQuantityPlan(m,fisher,score,item,large),model=fishScoreModel(m,fisher);
  const f=model.fish.find(f=>f[0]===Number(item));
  const scenario=count=>Number.isSafeInteger(count)&&count>0?{count,points:count*v.points,batches:Math.ceil(v.gap/(count*v.points))}:null;
  // A reported count below the official multihook minimum does not prove a usable action.
  // Preserve that raw observation in the score model but omit its hypothetical action batch.
  return {single:scenario(1),doubleHook:f[5]>=2?scenario(f[5]):null,tripleHook:f[6]>=3?scenario(f[6]):null};
}

function fishQuantityPlan(m,fisher,score,item,large){
  const model=fishScoreModel(m,fisher);
  if(model?.mode!=='quantity'||typeof large!=='boolean')throw Error('No matching quantity scenario');
  score=observedWhole(score);item=observedWhole(item);
  const fish=model.fish.find(f=>f[0]===item);if(!fish)throw Error('Unknown exact fish');
  const points=fish[large?3:2],gap=Math.max(0,m.gold-score);
  return {gap,points,additional:Math.ceil(gap/points)};
}
// Repeated reported endpoints, not mathematical or statistical bounds.
function fishRangePlan(m,fisher,score,item,large){
  const model=fishScoreModel(m,fisher);
  if(model?.mode!=='range'||typeof large!=='boolean')throw Error('No matching reported range scenario');
  score=observedWhole(score);item=observedWhole(item);
  const fish=model.fish.find(f=>f[0]===item);if(!fish)throw Error('Unknown exact fish');
  const range=fish[large?3:2],gap=Math.max(0,m.gold-score);
  if(range===null)return {gap,minPoints:null,maxPoints:null,fewest:null,most:null};
  const [minPoints,maxPoints]=range;
  return {gap,minPoints,maxPoints,fewest:gap===0?0:maxPoints===0?null:Math.ceil(gap/maxPoints),
    most:gap===0?0:minPoints===0?null:Math.ceil(gap/minPoints)};
}
function fishVarietyPlan(m,fisher,caught,worm,leech){
  const model=fishScoreModel(m,fisher);
  if(model?.mode!=='variety'||!Array.isArray(caught))throw Error('No matching variety scenario');
  worm=observedWhole(worm,10);leech=observedWhole(leech,10);
  const ids=caught.map(v=>observedWhole(v)),seen=new Set(ids);
  if(seen.size!==ids.length||ids.some(id=>!model.fish.some(f=>f[0]===id)))throw Error('Unknown or repeated exact fish');
  const missing=model.fish.filter(f=>!seen.has(f[0]));
  const noListedBait=missing.filter(f=>f[2]==='either'?worm===0&&leech===0:f[2]==='Stellar Worm'?worm===0:leech===0).map(f=>f[0]);
  const points=1000*seen.size;
  return {points,gap:Math.max(0,m.gold-points),requiredVarietyGap:Math.max(0,4-seen.size),missing:missing.map(f=>f[0]),noListedBait};
}
function fishLargestPlan(m,fisher,size){
  if(fishScoreModel(m,fisher)?.mode!=='largest')throw Error('No matching largest-fish scenario');
  // Parse decimal ilms exactly; avoid floating point rounding around 36.90.
  if(typeof size!=='string'||!/^\d{1,4}(?:\.\d{1,2})?$/.test(size)||size.trim()!==size)throw Error('Enter size in ilms to two decimals');
  const [whole,fraction='']=size.split('.');
  const points=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  return {points,gap:Math.max(0,m.gold-points),targetIlms:(m.gold/100).toFixed(2)};
}

// Order positive reported per-fish point observations, not catch probability or speed.
function fishPriority(m,fisher,large){
  const model=fishScoreModel(m,fisher);
  if(!model||!['quantity','range'].includes(model.mode)||typeof large!=='boolean')return null;
  const rows=model.fish.map(f=>{
    const v=f[large?3:2],points=Array.isArray(v)?v[1]:v;
    return {item:f[0],name:f[1],points,tug:f[4]??null,timing:f[7]??null,repeat:identicalCastStatus(f[8])};
  }).filter(f=>Number.isSafeInteger(f.points)&&f.points>0);
  if(!rows.length)return null;
  const max=Math.max(...rows.map(f=>f.points));
  return {bait:model.bait,mode:model.mode,targets:rows.filter(f=>f.points===max)};
}
// One successful cast at a reported quantity and selected per-fish score.
// Never infer compatibility, repeat availability, catch size or success from GP.
function fishHookDecision(m,fisher,score,item,large,gp,reserve){
  const model=fishScoreModel(m,fisher);
  if(model?.mode!=='quantity')throw Error('No matching quantity model');
  const v=fishQuantityPlan(m,fisher,score,item,large),fish=model.fish.find(f=>f[0]===Number(item));
  gp=observedWhole(gp,99999);reserve=observedWhole(reserve,99999);
  const scenario=(name,cost,count)=>{
    if(!Number.isSafeInteger(count)||count<(cost===700?3:cost===400?2:1))return null;
    const points=count*v.points,remaining=Math.max(0,v.gap-points);
    return {name,cost,count,points,remaining,affordable:gp>=cost+reserve,shortfall:Math.max(0,cost+reserve-gp),
      saves:Math.min(v.gap,points)-Math.min(v.gap,v.points)};
  };
  return {gap:v.gap,options:[scenario('Hook',0,1),scenario('Double Hook',400,fish[5]),scenario('Triple Hook',700,fish[6])].filter(Boolean)};
}
// Compare single-item source quantity against one live node, without estimating medals.
// Bountiful uses are capped by need and attempts. No combination of actions is assumed.
// Compare prefixes of successful attempts. Never stack buffs or spend the reserve.
function bestSpend(options){
  return options.filter(o=>o.affordable!==false).sort((a,b)=>
    a.remaining-b.remaining || a.cost-b.cost || (a.attempts||0)-(b.attempts||0))[0];
}
function landBudget(m,slot,item,collected,base,gp,attempts,bonus,reserve){
  gp=observedWhole(gp,99999);
  reserve=observedWhole(reserve,99999);
  const budget=Math.max(0,gp-reserve);
  const plan=landQuantityDecision(m,slot,item,collected,base,budget,attempts,bonus);
  const choices=[];
  for(let n=1;n<=Number(attempts);n++){
    const prefix=landQuantityDecision(m,slot,item,collected,base,budget,n,bonus);
    for(const o of prefix.options)choices.push({...o,attempts:n});
  }
  return {...plan,best:plan.gap&&gp>=reserve?bestSpend(choices):null};
}
function landQuantityDecision(m,slot,item,collected,base,gp,attempts,bonus){
  if(!m||!['MIN','BTN'].includes(m.job))throw Error('Not a land gathering mission');
  slot=observedWhole(slot);item=observedWhole(item);
  const o=m.objectives?.find(o=>o.slot===slot);
  const target=o?.items?.find(i=>i.item===item&&i.quantity>0);
  if(!target||!quantityKinds.includes(objectiveKind(o,m.job)))throw Error('No matching item quantity objective');
  collected=observedWhole(collected);base=observedWhole(base,999);
  if(base===0)throw Error('Base yield must be positive');
  const y=yieldPlans(gp,attempts,bonus),n=Number(attempts),b=Number(bonus);
  const gap=Math.max(0,target.quantity-collected),ordinary=n*base;
  const remaining=Math.max(0,gap-ordinary),uses=Math.min(y.single.uses,Math.ceil(remaining/b));
  const options=[{name:'No yield buff',cost:0,quantity:ordinary},
    {name:m.job==='MIN'?'Bountiful Yield II':'Bountiful Harvest II',cost:uses*100,quantity:ordinary+uses*b}];
  if(y.node)options.push({name:m.job==='MIN'?"King's Yield II":"Blessed Harvest II",cost:500,quantity:ordinary+y.node.extra});
  for(const v of options)v.remaining=Math.max(0,gap-v.quantity);
  return {gap,options};
}

// Conditional level-100 arithmetic; no stacking, regen, extra attempts, probability,
// boon, unlocks, already-active buffs or mission score conversion.
function yieldPlans(gp,attempts,bonus){
  const parse=(v,lo,hi)=>{if(typeof v==='string'&&!/^\d+$/.test(v))throw Error('Enter whole numbers');if(typeof v!=='string'&&typeof v!=='number')throw Error('Enter whole numbers');const n=Number(v);if(!Number.isSafeInteger(n)||n<lo||n>hi)throw Error('Input outside calculator range');return n;};
  gp=parse(gp,0,99999);attempts=parse(attempts,1,99);bonus=parse(bonus,1,3);
  const singles=Math.min(attempts,Math.floor(gp/100));
  return {single:{uses:singles,cost:singles*100,extra:singles*bonus},node:gp>=500?{uses:1,cost:500,extra:2*attempts}:null};
}
function validateNames(g){
  const itemIds=new Set(),placeIds=new Set();
  for(const m of g.missions){placeIds.add(String(m.placeNameId));for(const o of m.objectives)for(const i of o.items)itemIds.add(String(i.item));}
  const check=(map,ids)=>{if(!map||Array.isArray(map)||Object.keys(map).length!==ids.size||[...ids].some(id=>!Object.hasOwn(map,id)||typeof map[id]!=='string'||!map[id].trim()))throw Error('Name reconciliation failed');};
  if(g.source.sheets?.Item!=='7ba78567b60c763375f2f0596119cd5aff149229'||g.source.sheets?.PlaceName!=='6aa722ea3608c64484e64942887c569950423aeb')throw Error('Unpinned name source');
  check(g.enrichment?.items,itemIds);check(g.enrichment?.places,placeIds);
  if(itemIds.size!==193||placeIds.size!==77)throw Error('Name counts changed');
}

function validate(g,craft){
  if(g?.schema!==1||g.source?.commit!==sourceCommit||!Array.isArray(g.missions)||!Array.isArray(craft))throw Error('Missing or unpinned gathering inventory');
  const byId=new Map(),craftBy=new Map(craft.map(m=>[m.id,m])),counts=expected.map(a=>a.map(()=>0));let dual=0;
  if(craftBy.size!==1240||craft.length!==1240)throw Error('Crafting count changed');
  for(const m of g.missions){
    const p=planets.indexOf(m.planet),j=jobs.indexOf(m.job),r=m.raw;
    if(!integer(m.id)||m.id===0||byId.has(m.id)||p<0||j<0||bounds.findIndex(b=>m.id<=b)!==p||
      typeof m.name!=='string'||!m.name.trim()||!r||!Array.isArray(m.objectives)||!m.objectives.length||
      ![m.levelGroup,m.silver,m.gold,m.timeLimitSec,m.placeNameId].every(integer)||
      m.levelGroup<1||m.levelGroup>6||Number(r['ClassJobCategory[0]'])!==17+j||
      Number(r.LevelGroup)!==m.levelGroup||Number(r.SilverStarRequirement)!==m.silver||Number(r.GoldStarRequirement)!==m.gold||
      Number(r.MissionTime)!==m.timeLimitSec||Number(r.PlaceName)!==m.placeNameId||(Number(r.LockedBehind)||null)!==m.previousMission||
      (r.IsSpecialQuest==='True')!==m.special||m.rawName.replace(/^[\uE000-\uF8FF]+\s*/u,'')!==m.name)throw Error('Invalid gathering mission '+m.id);
    const c=craftBy.get(m.id);
    if(m.craftJob!==null){const cj=['CRP','BSM','ARM','GSM','LTW','WVR','ALC','CUL'].indexOf(m.craftJob);
      if(cj<0||!c||c.job!==cj||c.planet!==m.planet||Number(r['ClassJobCategory[1]'])!==9+cj)throw Error('Dual mission mismatch '+m.id);dual++;
    }else if(c||Number(r['ClassJobCategory[1]'])!==0)throw Error('Unexpected crafting overlap '+m.id);
    const slots=new Set();
    for(const o of m.objectives){
      if(!integer(o.slot)||o.slot>2||slots.has(o.slot)||!integer(o.todo)||!o.todo||Number(r['MissionToDo['+o.slot+']'])!==o.todo||
         !o.raw||!integer(o.raw.BronzeScore)||o.raw.WKSMissionText!==o.textId||typeof o.text!=='string'||!Array.isArray(o.items))throw Error('Invalid objective '+m.id);
      slots.add(o.slot);const itemSlots=new Set();
      for(const i of o.items){
        if(!integer(i.slot)||i.slot>2||itemSlots.has(i.slot)||!integer(i.info)||!i.info||!integer(i.item)||!i.item||!integer(i.quantity)||
          o.raw['RequiredItem['+i.slot+']']!==i.info||o.raw['RequiredItemQuantity['+i.slot+']']!==i.quantity)throw Error('Invalid objective item '+m.id);
        itemSlots.add(i.slot);
      }
      for(let s=0;s<3;s++)if(Boolean(o.raw['RequiredItem['+s+']'])!==itemSlots.has(s))throw Error('Missing objective item '+m.id);
    }
    for(let s=0;s<3;s++)if(Boolean(Number(r['MissionToDo['+s+']']))!==slots.has(s))throw Error('Missing objective '+m.id);
    byId.set(m.id,m);counts[p][j]++;
  }
  for(const m of byId.values())if(m.previousMission!==null&&(!byId.has(m.previousMission)||byId.get(m.previousMission).job!==m.job||byId.get(m.previousMission).planet!==m.planet))throw Error('Invalid gathering predecessor '+m.id);
  const union=new Set([...craftBy.keys(),...byId.keys()]);
  if(JSON.stringify(counts)!==JSON.stringify(expected)||byId.size!==475||dual!==16||union.size!==1699||g.reconciliation?.named!==1699||g.reconciliation?.crafting!==1240||g.reconciliation?.gathering!==475||g.reconciliation?.dual!==16)throw Error('Gathering reconciliation failed');
  validateNames(g);
  return {byId,counts,dual,union:union.size};
}
// Fisher-specific source data: Cosmic fishing spots and their fish pools, joined to
// gathering missions by PlaceName. No bait, weather, time or bite-window claims.
function validateFisher(f,g,craft){
  if(f?.schema!==1||f.source?.commit!==sourceCommit||f.source?.sheets?.['FishingSpot']!==fisherSheet||f.source?.sheets?.Item!==itemSheet||!Array.isArray(f.spots))throw Error('Missing or unpinned fishing spot source');
  if(JSON.stringify(f.placeBounds)!==JSON.stringify(fisherBounds))throw Error('Fishing place bounds changed');
  const {byId}=validate(g,craft);
  const fsh=[...byId.values()].filter(m=>m.job==='FSH'),fshPlaces=new Set(fsh.map(m=>m.placeNameId));
  const byPlace=new Map(),seenSpot=new Set(),seenFish=new Set();
  for(const s of f.spots){
    if(!integer(s.id)||s.id===0||seenSpot.has(s.id)||!integer(s.placeNameId)||!Array.isArray(s.fish))throw Error('Invalid fishing spot '+(s?.id??'?'));
    seenSpot.add(s.id);
    if(!fisherBounds.some(([lo,hi])=>s.placeNameId>=lo&&s.placeNameId<=hi))throw Error('Fishing spot outside source place intervals '+s.id);
    for(const item of s.fish){if(!integer(item)||!item||seenFish.has(item))throw Error('Invalid or repeated source fish '+item);seenFish.add(item);}
    if(!byPlace.has(s.placeNameId))byPlace.set(s.placeNameId,[]);byPlace.get(s.placeNameId).push(s);
  }
  if(!f.names||typeof f.names!=='object'||Array.isArray(f.names)||Object.keys(f.names).length!==seenFish.size)throw Error('Fish name coverage mismatch');
  for(const id of seenFish){
    if(!Object.hasOwn(f.names,id)||typeof f.names[id]!=='string'||!f.names[id].trim()||
       (Object.hasOwn(g.enrichment.items,id)&&g.enrichment.items[id]!==f.names[id]))throw Error('Invalid or conflicting fish name '+id);
  }
  const places=[...byPlace.keys()];
  if(places.length!==fshPlaces.size||places.some(p=>!fshPlaces.has(p)))throw Error('Fishing spot place coverage mismatch');
  let required=new Set(),matched=0,withFish=0;
  for(const m of fsh){
    const pool=new Set((byPlace.get(m.placeNameId)||[]).flatMap(s=>s.fish));
    const items=m.objectives.flatMap(o=>o.items);
    if(items.length)withFish++;
    for(const i of items){required.add(i.item);if(!pool.has(i.item))throw Error('Required fish missing from its location pool '+m.id);matched++;}
  }
  const want={spots:192,places:35,fish:738,fshMissions:157,fshMissionsWithRequiredFish:29,requiredFish:32,requiredMatched:32};
  const got={spots:f.spots.length,places:places.length,fish:seenFish.size,fshMissions:fsh.length,fshMissionsWithRequiredFish:withFish,requiredFish:required.size,requiredMatched:matched};
  if(JSON.stringify(got)!==JSON.stringify(want)||JSON.stringify(f.reconciliation)!==JSON.stringify(want))throw Error('Fisher reconciliation failed');
  return {byPlace,pool:new Map(places.map(p=>[p,new Set((byPlace.get(p)||[]).flatMap(s=>s.fish))])),counts:got};
}
// Match required fish by exact item ID and mission PlaceName, never by display name.
function requiredSpots(m,F){
  if(m.job!=='FSH')return [];
  const spots=F.byPlace.get(m.placeNameId)||[];
  return m.objectives.flatMap(o=>o.items.map(i=>({slot:o.slot,item:i.item,quantity:i.quantity,spots:spots.filter(s=>s.fish.includes(i.item)).map(s=>s.id)})));
}
// Source score arithmetic only: per-objective BronzeScore values and per-mission
// Silver/Gold thresholds. How remaining score is earned is not in the source data.
function scoreLadder(m){
  const bronze=m.objectives.map(o=>({slot:o.slot,score:o.raw?.BronzeScore||0}));
  return {bronze,bronzeSum:bronze.reduce((a,b)=>a+b.score,0),silver:m.silver,gold:m.gold};
}
// Required pace: source quantity over the source time limit. Arithmetic, not a
// tested route; assumes even pacing across the whole limit.
function pace(m){
  if(!m.timeLimitSec)return [];
  return m.objectives.filter(o=>o.items.length).map(o=>{
    const quantity=o.items.reduce((a,i)=>a+i.quantity,0);
    return {slot:o.slot,quantity,perMinute:Math.round(quantity/(m.timeLimitSec/60)*100)/100};
  });
}
// Individual source item rates, each calculated over the entire mission limit.
function itemPace(m){
  if(!m.timeLimitSec)return [];
  return m.objectives.flatMap(o=>o.items.map(i=>({slot:o.slot,item:i.item,quantity:i.quantity,perMinute:Math.round(i.quantity/(m.timeLimitSec/60)*100)/100})));
}
// Evidence-backed relationships: missions sharing a source location, and missions
// requiring the same source item. Not a claim about shared in-game nodes.
function relations(m,rows){
  const samePlace=rows.filter(x=>x.placeNameId===m.placeNameId&&x.id!==m.id).map(x=>x.id).sort((a,b)=>a-b);
  const required=[...new Set(m.objectives.flatMap(o=>o.items.map(i=>i.item)))];
  const sharedItems=required.map(item=>[item,rows.filter(x=>x.id!==m.id&&x.objectives.some(o=>o.items.some(i=>i.item===item))).map(x=>x.id).sort((a,b)=>a-b)]);
  return {samePlace,sharedItems};
}
function filter(rows,p='',j='',q=''){
  q=q.trim().toLowerCase();const id=/^(?:mission\s+#?)?(\d+)$/.exec(q);
  return rows.filter(m=>(!p||m.planet===p)&&(!j||m.job===j)&&(!q||(id?String(m.id)===id[1]:q.split(/\s+/).every(term=>m.name.toLowerCase().includes(term)))));
}
function mount(document,g,craft,fisher){
  const $=id=>document.getElementById(id),text=(parent,tag,value)=>{const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;};
  const add=(select,value,label,search={})=>{const o=text(select,'option',label);o.value=value;Object.assign(o.dataset,search);};
  const status=$('gather-count'),details=$('gather-details'),select=$('gather-mission');
  try{
    const {byId}=validate(g,craft),rows=[...byId.values()];
    let F=null,fisherError=null;try{F=fisher?validateFisher(fisher,g,craft):null;}catch(e){fisherError=e.message;}
    planets.forEach((p,i)=>add($('gather-planet'),p,labels[i]));jobs.forEach((j,i)=>add($('gather-job'),j,['Miner','Botanist','Fisher'][i]));
    // All choices start unconfirmed; text is written through textContent, never interpreted as markup.
    function itemObservationPanel(parent,m,kind,model){
      const box=text(parent,'div','');box.id=kind==='fish'?'fisher-catch-observation':'land-master-item-observation';
      text(box,'h5',kind==='fish'?'Record one observed collectable catch':'Record one stage-specific item observation');
      text(box,'p','Read both scores in game. Select the exact observed item and confirm the event. Compound, uncertain or milestone-crossing events cannot establish an isolated item score. No future score prediction or automatic game input.');
      const fields={};
      const field=(key,label,choices=null,numeric=false)=>{
        const l=text(box,'label',label),e=document.createElement(choices?'select':'input');l.append(e);e.setAttribute('aria-label',label);
        if(choices){add(e,'','Confirm manually');for(const [v,n] of choices)add(e,v,n);}
        else if(numeric){e.type='number';e.min=0;e.step=1;e.max=Number.MAX_SAFE_INTEGER;}
        else{e.type='text';e.maxLength=300;}
        fields[key]=e;return e;
      };
      if(kind==='land')field('todo','Starting live objective',model.evaluationObjectives.map((o,i)=>[o.todo,'Objective '+(i+1)+' (todo #'+o.todo+')']));
      const targets=kind==='fish'?model.evaluated:model.evaluationObjectives[0].items;
      field('item','Exact observed item',targets.map(x=>[x.id,x.name+' (#'+x.id+')']));
      if(kind==='fish')field('rating','Catch collectability rating',null,true);
      else{field('mode','Observed result type',[['quantity','Ordinary item quantity'],['collectability','Collectability rating']]);field('amount','Observed quantity or rating',null,true);}
      field('before','Displayed score before event',null,true);field('after','Displayed score after event',null,true);
      field('isolation','Event isolation',[['isolated','One isolated item event'],['compound','Compound event'],['uncertain','Uncertain event']]);
      if(kind==='fish'){
        field('bait','Live bait name');field('bite','Observed bite strength',[['weak','Weak (!)'],['strong','Strong (!!)'],['heavy','Heavy (!!!)'],['unknown','Unknown']]);field('hookset','Hook / hookset used (or unknown)');field('actionState','Relevant action state (or none / unknown)');field('repeat','Repeat catch',[['yes','Yes'],['no','No'],['unknown','Unknown']]);field('seconds','Seconds remaining',null,true);field('gp','Available GP (optional)',null,true);
      }
      const out=text(box,'p','Enter the observed values.');out.setAttribute('role','status');
      const record=document.createElement('textarea');record.readOnly=true;record.rows=5;record.style.maxWidth='100%';record.style.width='100%';record.style.boxSizing='border-box';record.setAttribute('aria-label','Copyable manual observation record');box.append(record);
      text(box,'small','Copy the record manually if you want to retain it. This panel does not save observations or infer score tables.');
      const update=()=>{try{
        const input=Object.fromEntries(Object.entries(fields).map(([k,e])=>[k,e.value]));
        const v=kind==='fish'?fisherCatchObservation(m,fisher,input):landMasterItemObservation(m,input);
        const target=kind==='fish'?v.attributedSpecies:v.attributedTarget;
        out.textContent='Displayed gain: '+v.delta+' points. '+(target?'Isolated observation: '+target.name+' only.':'Isolated attribution withheld'+(v.crossedMilestone?' (milestone crossed).':'.'))+' No future score or rating conversion inferred.';
        record.value=JSON.stringify(v,null,2);
      }catch(e){out.textContent=e.message;record.value='';}};
      for(const e of Object.values(fields)){e.addEventListener('input',update);e.addEventListener('change',update);}
    }
    function budgetPanel(parent,m){
      const initial=missionBudget(m,0,0);if(!initial.actions.length)return;
      const box=text(parent,'div','');text(box,'h4','GP and stat decisions for this mission');
      text(box,'p',m.job==='FSH'?'Gathering affects multihook yield; Perception affects large-fish outcomes. Check live catch and score before spending on a repeat target. Keep enough GP for a hookset if Patience is active; when Angler’s Art reaches three stacks, consider Thaliak’s Favor (150 GP restored), subject to live availability and GP cap.':'Check gathering chance, boon chance or appraisal preview as appropriate to the objective. Gathering affects yield and appraisal; Perception affects boon and Scrutiny. Prioritize the weakest live measure rather than a guessed gear threshold. '+(m.objectives.some(o=>objectiveKind(o,m.job).includes('chain'))?'Community chain guidance suggests 900 starting GP or 600 as a fallback for extra attempts; this is a dated general tactic, not a mission requirement or demonstrated character configuration.':''));
      text(box,'p','No verified mission-specific minimum or comfortable Gathering/Perception/GP configuration. The following checks base GP cost only, assuming unlocked level-100 actions; discounts, regeneration, action availability, compatibility and scoring are not predicted. Set aside GP for a later action if desired.');
      const input=label=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=99999;e.step=1;l.append(e);return e;};
      const gp=input('Available mission GP'),reserve=input('GP to keep in reserve');reserve.value='0';
      const out=text(box,'p','Enter current GP and optional reserve.');out.setAttribute('role','status');
      const calc=()=>{try{const v=missionBudget(m,gp.value,reserve.value);out.textContent='GP available above reserve: '+v.spendable+'. '+(!v.reserveMet?'Reserve not yet met. ':'')+v.actions.map(a=>a.name+' ('+a.cost+' GP): '+(a.affordable?'affordable by GP alone':'short by '+a.shortfall+' GP including reserve')).join('; ')+'. Each action is compared separately; not a combined rotation.';}catch{out.textContent='Enter valid whole GP and reserve values.';}};
      gp.addEventListener('input',calc);reserve.addEventListener('input',calc);
      text(box,'small','Sources: official Miner, Botanist and Fisher job guides; Stellar Missions/Tips, revision 1007073; reviewed 2026-12-14.');
      return {gp,reserve};
    }
    function calculator(parent,job,m,o){
      const box=text(parent,'div','');text(box,'h4','Compare item-yield actions (level 100, unlocked)');
      text(box,'p','Enter current GP, remaining attempts and your known Bountiful II extra yield per successful attempt. Assumes every attempt succeeds, no active buffs, regeneration, boon, extra attempts, stacking or other bonuses. Does not predict score.');
      const input=(label,min,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=min;e.max=max;e.step='1';l.append(e);return e;};
      const gp=input('Current GP',0,99999),attempts=input('Remaining attempts',1,99),bonus=input('Bountiful II extra yield',1,3);
      const keep=input('Reserve for this node comparison (GP)',0,99999);keep.value='0';
      const spendable=()=>Math.max(0,observedWhole(gp.value,99999)-observedWhole(keep.value,99999));
      const out=text(box,'p','Enter all three values.');out.setAttribute('role','status');
      const calc=()=>{try{const v=yieldPlans(spendable(),attempts.value,bonus.value);out.textContent=(job==='MIN'?'Bountiful Yield II':'Bountiful Harvest II')+': '+v.single.extra+' extra items for '+v.single.cost+' GP ('+v.single.uses+' uses). '+(job==='MIN'?"King's Yield II":"Blessed Harvest II")+': '+(v.node?v.node.extra+' extra items for 500 GP.':'not affordable.');}catch{out.textContent='Enter valid whole numbers in all three fields.';}};
      for(const e of [gp,keep,attempts,bonus])e.addEventListener('input',calc);
      const items=o?.items.filter(i=>i.quantity>0)||[];
      if(items.length){
        const label=text(box,'label','Objective item to plan'),target=document.createElement('select');label.append(target);
        for(const i of items)add(target,i.item,g.enrichment.items[i.item]+' · '+i.quantity+' required');
        const collected=input('Objective item already gathered',0,Number.MAX_SAFE_INTEGER),base=input('Unbuffed items per successful attempt',1,999);
        const result=text(box,'p','Enter the live item total and unbuffed yield to compare one node.');result.setAttribute('role','status');
        const update=()=>{try{
          const v=landBudget(m,o.slot,target.value,collected.value,base.value,gp.value,attempts.value,bonus.value,keep.value);
          const pick=v.best;
          const reaches=v.options.filter(x=>x.remaining===0).sort((a,b)=>a.cost-b.cost);
          result.textContent=(pick?'Smallest gap, then lowest GP: '+pick.name+' ('+pick.cost+' GP'+(pick.name.startsWith('Bountiful')?', '+pick.cost/100+' uses':'')+'), '+pick.attempts+' successful attempts, '+pick.remaining+' still needed. ':v.gap?'Current GP is below reserve. ':'')+'Source item gap: '+v.gap+'. '+(v.gap===0?'Item quantity reached; confirm the other objectives and score.':reaches.length?'Lowest GP among these separate successful-node scenarios: '+reaches[0].name+' ('+reaches[0].cost+' GP). ':'None of these separate scenarios fills the item gap. ')+v.options.map(x=>x.name+': '+x.quantity+' items from this node, '+x.cost+' GP, '+x.remaining+' still needed').join('; ')+'. Assumes successful attempts, stable unbuffed yield, no other buffs or regeneration; not Gold scoring.';
        }catch{result.textContent='Enter valid live quantities and the yield inputs above.';}};
        for(const e of [gp,keep,attempts,bonus,collected,base])e.addEventListener('input',update);
        target.addEventListener('change',update);
      }
    }
    function indexedScoreCalculator(parent,m,model){
      const box=text(parent,'div','');text(box,'h4','Conditional score planning (indexed community table)');
      text(box,'p','Mission-specific Chinese FFXIV community wiki table. Exact revision unavailable; not verified in game. Confirm the displayed score against actual mission chat. No predicted medal, reset, GP or time feasibility.');
      if(model.chain){
        text(box,'p','Chain indices 0–8: incremental points '+model.incremental.join(', ')+'; cumulative points '+model.chain.join(', ')+'. Do not extrapolate beyond eight.');
        text(box,'p','Use the current displayed score and the actual active chain already scored, or zero only when a fresh chain is confirmed. The calculation does not infer reset behavior.');
      }
      if(model.boon)text(box,'p','Reported 200 points per actual Gatherer’s Boon event, not per gathered item or additional yield.');
      if(model.combined)text(box,'p','Chain and boon scenarios are separate: simultaneous additivity is not established.');
      if(model.duty)text(box,'p','Duty action effects are not modeled. Recheck the live score after using one.');
      const label=text(box,'label','Indexed score medal'),medal=document.createElement('select');
      for(const k of ['bronze','silver','gold']){const o=document.createElement('option');o.value=k;o.textContent=k+' ('+model[k]+')';medal.append(o);}
      medal.value='gold';medal.setAttribute('aria-label','Indexed score medal');label.append(medal);
      const num=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);return e;};
      const score=num('Indexed current displayed score',Number.MAX_SAFE_INTEGER);
      const active=model.chain?num('Indexed active chain already scored',8):null,more=model.chain?num('Indexed additional consecutive successes',8):null;
      const out=text(box,'p','Enter current score to compare separate conditional scenarios.');out.setAttribute('role','status');
      const update=()=>{try{
        const v=indexedScorePlan(m,score.value,medal.value);
        let line='Indexed score gap: '+v.gap+' points.'+(v.boonsOnly===null?'':' Boon-only scenario: '+v.boonsOnly+' additional boon events.');
        if(model.chain){
          if(active.value!==''&&more.value!==''){try{const c=indexedScorePlan(m,score.value,medal.value,active.value,more.value);line+=' Chain-only scenario: '+c.points+' additional points; remaining '+c.remaining+'.';}catch{line+=' Enter a consistent active chain and additional successes totaling at most eight.';}}
          else line+=' Enter both chain lengths for the separate chain scenario.';
        }
        out.textContent=line;
      }catch{out.textContent='Enter a nonnegative whole current score.';}};
      for(const e of [score,active,more].filter(Boolean))e.addEventListener('input',update);
      medal.addEventListener('change',update);
      const link=document.createElement('a');link.href=model.source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Chinese community source (indexed; revision unpinned)';box.append(link);
    }
    function observedCalculator(parent,m,model){
      const box=text(parent,'div','');text(box,'h4','Mission-specific score planning (community observations)');
      if(model.targetName)text(box,'p','Community-reported gathering target: '+model.targetName+'. Prior mission #'+model.predecessor+'; confirm availability in game.');
      if(model.target)text(box,'p','Community-reported gathering target: '+model.target.name+' (item '+model.target.item+').'+(model.predecessor===null?' No predecessor is recorded; confirm mission availability in game.':' Prior mission #'+model.predecessor+'; confirm its completion and current mission availability in game.')+' No special duty action is modeled.');
      if(model.timerConflict)text(box,'p','Timer evidence conflicts: the pinned catalog and mission objective report 180 seconds, while the community patch history reports 600. Use the actual game timer; the score table is a community observation, not a verified current conversion.');
      const observations=[];
      if(model.boon)observations.push(model.boon+' points per boon');
      if(model.chain)observations.push('fresh chain totals of '+model.chain.slice(1).join(', ')+' for 1–8 successes');
      text(box,'p','For this exact mission only: community reports '+observations.join(' and ')+'. Not verified in game by this project. Compare with current mission chat.'+(model.chain?' Do not extrapolate beyond eight.':'')+(!model.chain&&objectiveKind(m.objectives[0],m.job)==='chains and boons'?' Chain scoring is reported as an objective but its numerical values are unknown.':''));
      if(model.boon)text(box,'p','At level 100, if the boon chance is above zero but below 100%, consider '+(m.job==='MIN'?"Mountaineer's Gift II":"Pioneer's Gift II")+' (100 GP) before gathering.');
      if(model.target&&model.predecessor===null&&model.boon)text(box,'p','If the displayed boon chance remains below 100% and is nonzero, consider '+(m.job==='MIN'?"Mountaineer's Gift I":"Pioneer's Gift I")+' (50 GP) as an alternative or in combination with Gift II when both are available. Check the resulting live chance; yield buffs do not create additional boon events.');
      if(model.chain)text(box,'p','For chains, disable automatic gathering, keep the node open and consider '+(m.job==='MIN'?'Solid Reason':'Ageless Words')+' (300 GP) only when another attempt can be used; Wise to the World requires Eureka Moment. Do not count a proc or bonus before it occurs.');
      const input=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);return e;};
      const score=input('Current displayed mission score',Number.MAX_SAFE_INTEGER),chain=model.chain?input('Fresh chain successes to compare (0–8)',8):null;
      const out=text(box,'p',model.chain?'Enter both values for conditional scenarios.':'Enter the current score to calculate the conditional boon count.');out.setAttribute('role','status');
      const calc=()=>{try{const v=observedScorePlan(m,score.value,chain?.value);
        out.textContent='Gap to source Gold threshold: '+v.gap+' points.'+(model.boon?' Boon-only scenario: '+v.boonsOnly+' additional boons at '+model.boon+' points each.':'')+(model.chain?' Fresh chain scenario: '+v.chainPoints+' points; remaining gap '+v.gapAfterChain+'.':'')+' Conditional arithmetic, not a prediction of medal, GP use or time.';
      }catch{out.textContent='Enter a nonnegative whole score'+(model.chain?' and a fresh chain length from 0 to 8.':'.');}};
      for(const e of [score,chain].filter(Boolean))e.addEventListener('input',calc);
      if(model.chain){
        text(box,'p','Active chain: use the displayed score after all previously awarded points. Enter only additional consecutive successes. If the chain breaks, read the new score and reset the active length to zero.');
        const active=input('Active chain already scored (0–8)',8),more=input('Additional consecutive successes',8);
        const marginal=text(box,'p','Enter the displayed score, active chain and additional successes.');marginal.setAttribute('role','status');
        const update=()=>{try{const v=marginalChainPlan(m,score.value,active.value,more.value);
          marginal.textContent='Additional chain points: '+v.points+'; remaining score gap: '+v.remaining+'. Assumes every entered additional gather succeeds consecutively.';
        }catch{marginal.textContent='Enter a consistent displayed score and chain lengths totaling at most eight; no extrapolation.';}};
        for(const e of [score,active,more])e.addEventListener('input',update);
      }
      text(box,'small','Community evidence: Final Fantasy XIV Online Wiki, '+m.name+' ('+(m.job==='MIN'?'Miner':'Botanist')+'), revision '+model.wikiRevision+'. Official action effects: level-100 job guides; scoring display: patch 7.3 notes.');
    }

    function chainObservationCalculator(parent,m){
      const box=text(parent,'details','');text(box,'summary','Observe actual chain / boon scoring');
      const source=chainI63Model(m),boonsOnly=objectiveKind(m.objectives[0],m.job)==='boons';
      if(source)text(box,'p','Community mission revision '+source.revision+'. '+(source.conflict?'Timer evidence conflicts; reported score conversions are shown separately and must be checked against live mission chat. ':source.boon?'Reported boon conversion available separately. ':'Numerical score table not established. ')+(source.duty?'Pinned duty action #'+source.duty+'; source count '+source.charges+'. Confirm live availability and effects.':''));
      text(box,'p','Record one actual gather, not an entire node. For mixed scoring, success with a boon is a combined event. Confirm matching conditions. Entries reset on mission or character change.');
      const num=(where,label,max)=>{const l=text(where,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=1;l.append(e);return e;};
      const tick=(where,label)=>{const l=text(where,'label',label),e=document.createElement('input');e.type='checkbox';l.append(e);return e;};
      const ml=text(box,'label','Observation target medal'),medal=document.createElement('select');medal.setAttribute('aria-label','Observation target medal');ml.append(medal);
      for(const name of ['bronze','silver','gold']){const o=text(medal,'option',name);o.value=name;}medal.value='gold';
      const score=num(box,'Observation current displayed score',Number.MAX_SAFE_INTEGER),seconds=num(box,'Observation seconds remaining',m.timeLimitSec),active=boonsOnly?null:num(box,'Observation current active chain',99);
      const records=[];
      for(const label of chainSequenceSupported(m)?['A','B','C','D','E','F','G','H']:['A','B']){
        const pane=text(box,'details','');text(pane,'summary','Observed gather '+label);
        const fields={before:num(pane,label+': score before',Number.MAX_SAFE_INTEGER),after:num(pane,label+': score after',Number.MAX_SAFE_INTEGER)};
        if(!boonsOnly){fields.active=num(pane,label+': chain before',99);fields.next=num(pane,label+': chain after',99);}
        Object.assign(fields,{success:tick(pane,label+': gathering succeeded'),boon:tick(pane,label+': boon occurred'),isolated:tick(pane,label+': confirmed only this gather affected score and conditions match'),modified:tick(pane,label+': duty effect or other modifier applied')});
        records.push({label,fields,include:tick(pane,'Use observation '+label)});
      }
      const out=text(box,'p','Enter live totals and at least one observation.');out.setAttribute('role','status');
      const supported=chainSequenceSupported(m),integrity=supported?num(box,'Sequence current node integrity',99):null,confirm=supported?tick(box,'Confirm matching item, node conditions and no score modifiers'):null;
      const sequence=supported?text(box,'p','Enter remaining integrity for a conditional sequence.'):null;
      if(sequence)sequence.setAttribute('role','status');
      const update=()=>{try{
        const selected=records.filter(r=>r.include.checked);
        const v=chainObservationComparison(m,selected.map(r=>({active:0,next:0,...Object.fromEntries(Object.entries(r.fields).map(([k,e])=>[k,e.type==='checkbox'?e.checked:e.value]))})),{score:score.value,seconds:seconds.value,active:active?.value??0,medal:medal.value});
        out.textContent='Gap to '+medal.value+': '+v.gap+'. '+v.events.map((e,i)=>'Observation '+selected[i].label+': '+e.delta+' points ('+e.event+'); '+(e.event==='combined'?'individual contributions unidentified. ':'')+(e.break?'Read current score; do not subtract prior points. ':'')+(e.key===null?'No comparable isolated success. ':v.next[i]?'If next gather repeats this exact event and conditions, remaining gap '+v.next[i].remaining+'. ':'No next-event scenario. ')).join(' ')+(v.conflict?'Conflicting score observations; projections withheld. ':'')+(v.duplicate?'Duplicate entries; projections withheld. ':'')+'No probability, complete score table or Gold guarantee.';
        if(sequence){try{
          const plan=chainSequencePlan(m,selected.map(r=>({active:0,next:0,...Object.fromEntries(Object.entries(r.fields).map(([k,e])=>[k,e.type==='checkbox'?e.checked:e.value]))})),{score:score.value,seconds:seconds.value,active:active?.value??0,medal:medal.value},integrity.value,confirm.checked);
          sequence.textContent='Conditional open-node sequence: '+(plan.steps.length?plan.steps.map(s=>selected[s.observation].label+' ('+s.event+', +'+s.points+' points; gap '+s.remaining+')').join(' → '):'no supported steps')+'. Remaining gap '+plan.remaining+'; stop: '+plan.stop+'. Highest recorded delta at each matching transition only. Assumes all listed events recur; no time, chance, GP, duty, or Gold guarantee. Re-read live score after each gather.';
        }catch(e){sequence.textContent=e.message;}}
      }catch(e){out.textContent=e.message;if(sequence)sequence.textContent='Sequence unavailable until valid observations are entered.';}};
      for(const e of [score,seconds,active,medal,integrity,confirm,...records.flatMap(r=>[r.include,...Object.values(r.fields)])].filter(Boolean))e.addEventListener('input',()=>{if(confirm&&e!==confirm)confirm.checked=false;update();});
    }
    function chainBoonCalculator(parent,m){
      const box=text(parent,'details','');text(box,'summary','Compare live chain / boon actions');
      text(box,'p','Enter one open node’s live values. Compare separate actions, not a rotation. Tick only available actions not already applied. Assumes fixed displayed chances, boon chance conditional on success, enough time for all attempts, no GP regeneration or unobserved procs. No numerical mission score or Gold prediction.');
      const fields={};
      const number=(k,label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=1;l.append(e);fields[k]=e;};
      const tick=(k,label)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='checkbox';l.append(e);fields[k]=e;};
      number('score','Live node: displayed mission score',Number.MAX_SAFE_INTEGER);number('seconds','Live node: seconds remaining',m.timeLimitSec);
      number('gp','Live node: current GP',99999);number('reserve','Live node: GP to reserve',99999);
      number('integrity','Live node: remaining attempts',99);number('maximum','Live node: maximum attempts',99);
      number('chance','Live node: gathering chance (%)',100);number('boon','Live node: boon chance (%)',100);
      const min=m.job==='MIN',gift=min?"Mountaineer's Gift":"Pioneer's Gift";
      tick('vision',(min?'Sharp Vision II':'Field Mastery II')+' available');
      tick('gift1',gift+' I available');tick('gift2',gift+' II available');
      tick('restore',(min?'Solid Reason':'Ageless Words')+' available');tick('wise','Wise to the World currently lit');
      const out=text(box,'p','Enter all live values.');out.setAttribute('role','status');
      const update=()=>{try{
        const live=Object.fromEntries(Object.entries(fields).map(([k,e])=>[k,e.type==='checkbox'?e.checked:e.value]));
        const v=chainBoonDecision(m,live);
        out.textContent='Live score gap: '+v.gap+'; spendable GP: '+v.spendable+'. '+(v.options.length?v.options.map(a=>a.name+' ('+a.cost+' GP): '+a.attempts+' attempts, '+a.expectedSuccesses.toFixed(2)+' expected successes'+(a.expectedBoons===null?'':', '+a.expectedBoons.toFixed(2)+' expected boons')+(a.uninterrupted===null?'':', '+(100*a.uninterrupted).toFixed(1)+'% uninterrupted under constant independent success assumptions')).join('; '):'No further open-node scenario with these inputs.')+'. Expected counts are not guaranteed. Yield increases do not themselves create additional scoring events. Check duty actions in the live mission separately.';
      }catch{out.textContent='Enter valid live node values and action availability.';}};
      for(const e of Object.values(fields))e.addEventListener('input',update);
      text(box,'small','Action effects: official level-100 Miner and Botanist guides. General strategy: Icy Veins Cosmic Exploration, sections 11.4.2–3. No mission-specific scoring inferred.');
    }

    function reductionDecisionCalculator(parent,m,model){
      const box=text(parent,'details','');text(box,'summary','Compare Stellar Reduction plans');
      text(box,'p','Required output: '+model.required+' × '+model.output+' (#'+model.item+'). '+(model.input?'Reported collectable input: '+model.input+'. ':'Confirm the input in game. ')+(model.kind==='speed reduction'?'Completion speed determines score; do not add points per output. Reported time remaining: Silver '+model.silverSeconds+' s; Gold '+model.goldSeconds+' s. ':'Reduced item count determines score. '+(model.points===null?'Points per output unknown.':'Reported '+model.points+' points per required output.'))+(model.predecessor===null?'':' Prior mission #'+model.predecessor+' is a separate unlock.'));
      if(model.revision)text(box,'small','Community mission revision '+model.revision+'; retrieved 2026-12-15. Pinned catalog supplies output identity and objective.');
      text(box,'p','Compare more low-rated inputs with fewer high-rated inputs, extra integrity (Solid Reason / Ageless Words, 300 GP when available), Scrutiny (200 GP), or moving to another node. '+(model.action===41307?'Check the live Collector’s Stellar Standard icon and remaining uses; source starts with '+model.uses+'. ':'')+'Higher rating can improve reduction yield; no universal yield formula is established. Manual reduction can continue while moving on foot; consecutive automatic reductions may stop on movement. Do not reduce mounted. Reserve time for completion.');
      const fields=(where,prefix,spec)=>{const f={};for(const [k,label,max] of spec){const l=text(where,'label',prefix+label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);f[k]=e;}return f;};
      const tick=(where,label)=>{const l=text(where,'label',label),e=document.createElement('input');e.type='checkbox';l.append(e);return e;};
      const batch=[['inputs','collected inputs',9999],['rating','single collectability rating',1000],['outputs','required outputs',99999],['gather','gathering seconds',model.time],['reduce','reduction seconds excluding travel overlap',model.time],['travel','travel seconds excluding other counted time',model.time]];
      const current=fields(box,'Reduction: ',[['seconds','seconds remaining',model.time],['reserveTime','completion / subsequent time reserve',model.time],['score','current score',1e9],['produced','required outputs already produced',99999],['gp','current GP',99999],['reserve','GP reserve',99999],['remaining','available integrity across planned nodes',9999]]);
      const raw=f=>Object.fromEntries(Object.entries(f).map(([k,e])=>[k,e.type==='checkbox'?e.checked:e.value]));
      const reported=reductionReportedModel(m);
      if(reported){
        const history=text(box,'details','');text(history,'summary','Reported 1000-rating reduction scenarios');
        text(history,'p','Patch 7.31 player reports for this Phaenna mission: normal outcomes of 2–4 required outputs, or 8 on a double bonus, at rating 1000. These are historical examples, not verified minimum/maximum yields. Other outcomes and rates are unverified. No bonus probability or medal guarantee.');
        text(history,'small','Source: Lirere Lire, Lodestone blog 5657733; exact mission and input names cross-checked against the mission catalog and community wiki. Current patch not independently verified.');
        const held=fields(history,'Reported reduction: ',[['held','unreduced rating-1000 inputs held',9999]]).held;
        const confirmed=tick(history,'Confirm all held inputs are '+reported.input+' at rating 1000');
        const out=text(history,'p','Confirm the exact input, rating and current totals.');out.id='reduction-reported-output';out.setAttribute('role','status');
        const update=()=>{try{
          const v=reductionReportedPlan(m,{held:held.value,produced:current.produced.value,score:current.score.value,confirmed:confirmed.checked});
          out.textContent='Additional '+reported.output+' target: '+v.target+'; '+v.scenarios.map(x=>'If non-double inputs yield '+x.normal+': '+x.without+' without doubles; '+(x.doubleNeeded===null?'not enough even with all 8-output results':x.doubleNeeded+' double bonuses needed')).join('; ')+'. Scenario arithmetic only. '+(reported.kind==='speed reduction'?'Quota only; separately check the live remaining timer and reduction duration.':'Conditional on reported 50 points per output; confirm live score.');
        }catch{out.textContent='Confirm the exact input, rating and current totals.';}};
        for(const e of [held,confirmed,current.produced,current.score])e.addEventListener('input',update);
      }

      for(const label of ['A','B']){
        const plan=text(box,'details','');text(plan,'summary','Hypothetical plan '+label);text(plan,'p','Enter assumed output, time and costs for a single-rating batch. Include already held inputs if reducing only; confirm actions and planned node integrity. No GP regeneration or proc assumed.');
        const f=fields(plan,'Plan '+label+': ',[...batch,['cost','total GP cost',99999],['integrity','integrity needed',9999]]);
        f.available=tick(plan,'Plan '+label+': confirmed actions and target nodes available');
        const out=text(plan,'p','Enter scenario inputs.');out.setAttribute('role','status');
        const update=()=>{try{const v=reductionScenario(m,{...raw(current),...raw(f)});out.textContent='Plan '+label+': '+(v.feasible?'Within entered resources and time':'Outside entered resources / time or unconfirmed')+'; '+v.duration+' s; '+v.secondsAfter+' s after reserve; remaining required outputs '+v.remainingQuantity+(v.remainingScore===null?'':'; conditional score gap '+v.remainingScore)+(v.goldTime===null?'':'; reported Gold time '+(v.goldTime?'met':'not met'))+'. Hypothetical only; not a medal or yield prediction.';}catch{out.textContent='Enter valid scenario inputs.';}};
        for(const e of [...Object.values(current),...Object.values(f)])e.addEventListener('input',update);
      }
      const observed=text(box,'details','');text(observed,'summary','Inspect a historical reduction batch');text(observed,'p','Record actual counts and non-overlapping elapsed times. Confirm isolation only when all inputs share one rating and score change and outputs are solely from this batch. Compare rates only within the same mission and comparable conditions, not as future forecasts.');
      for(const label of ['A','B']){
        const row=text(observed,'details','');text(row,'summary','Observed batch '+label);
        const f=fields(row,'Observed '+label+': ',[...batch,['before','score before',1e9],['after','score after',1e9],['gp','GP spent',99999],['integrity','integrity consumed',9999]]);
        f.isolated=tick(row,'Observed '+label+': confirmed isolated single-rating reduction batch');
        const out=text(row,'p','Enter actual batch values.');out.setAttribute('role','status');
        const update=()=>{try{const v=reductionObservation(m,raw(f));out.textContent='Observed '+label+': '+v.outputs+' outputs, '+v.delta+' score change, '+v.seconds+' s, '+v.gp+' GP, '+v.integrity+' integrity. '+(v.isolated?'Historical outputs/input '+v.outputsPerInput.toFixed(2)+'; outputs/min '+v.outputsPerMinute.toFixed(2)+(v.scorePerOutput===null?'':'; score/output '+v.scorePerOutput.toFixed(2)):'Isolated rates withheld.')+(v.scoreConflict?' Reported score conversion conflicts with this observation.':'');}catch{out.textContent='Enter valid actual batch values.';}};
        for(const e of Object.values(f))e.addEventListener('input',update);
      }
      text(box,'small','General mechanics: Lodestone Cosmic Exploration; community Stellar Missions/Tips revision 1007073; Icy Veins Cosmic Exploration, Collectable and Reduction Missions.');
    }

    function reductionBatchCalculator(box,m,score,produced){
      text(box,'p','Optional observed batch: count the collectable inputs actually reduced and required outputs actually received in one comparable batch, already included in the totals above. Repeat estimates assume identical future yield; collectability and random yield may change it.');
      const input=label=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=1;e.max=9999;e.step='1';l.append(e);return e;};
      const inputs=input('Observed batch collectable inputs'),outputs=input('Observed batch required outputs');
      const out=text(box,'p','');out.setAttribute('role','status');
      const calc=()=>{if(inputs.value===''&&outputs.value===''){out.textContent='';return;}try{
        const v=reductionBatchPlan(m,score.value,produced.value,inputs.value,outputs.value);
        out.textContent='Conditional comparable batches: '+v.batches+'; additional collectable inputs: '+v.inputsNeeded+' for '+v.target+' additional outputs. '+(v.includesScore?'Uses the reported score per output and quantity target.':'Quantity target only; score conversion unknown.')+' Not a yield or medal guarantee.';
      }catch(e){out.textContent='Enter valid current totals and positive whole batch counts (1–9999). '+(e.message.startsWith('Observed batch outputs')||e.message.startsWith('Current score must')?e.message+'.':'');}};
      for(const e of [score,produced,inputs,outputs])e.addEventListener('input',calc);
    }

    function collectI64Calculator(parent,m,f){
      const model=collectI64Model(m);if(!model)return;
      const box=text(parent,'details','');text(box,'summary','Compare actual score observations');
      text(box,'p','Listed mission targets: '+model.items.join(' / ')+'. Community revision '+model.revision+'. Numerical collectability tiers remain unverified. Uses the displayed score, timer and GP reserve above. Record up to two actual batches. Confirm the exact same rating for all collectables and no other scoring event. Mixed batches stay descriptive. Tick repeat only if the identical batch is currently feasible, including integrity, time, actions and conditions. No rate is saved or applied to other ratings.');
      const field=(where,label,kind,max)=>{const l=text(where,'label',label),e=document.createElement('input');e.type=kind;if(kind==='number'){e.min=0;e.max=max;e.step=1;}l.append(e);return e;};
      const selectField=(where,label,values,initial)=>{const l=text(where,'label',label),e=document.createElement('select');e.setAttribute('aria-label',label);l.append(e);for(const value of values){const o=text(e,'option',value);o.value=value;}e.value=initial;return e;};
      const medal=selectField(box,'Collect observation target medal',['bronze','silver','gold'],'gold'),records=[];
      const collectItem=model.kind==='mixed'?selectField(box,'Collect observation live collectable item',['',...model.items],''):selectField(box,'Collect observation live collectable item',['',String(model.targets.collectable.id)],'');
      if(model.kind==='collectability'){
        collectItem.options[0].textContent='Not confirmed';
        collectItem.options[1].textContent=model.targets.collectable.name+' (item #'+model.targets.collectable.id+')';
        text(box,'p','Confirm the item currently visible at the node separately before matching historical batches to live appraisals. Reset this selection if the live target changes. Item ID is reference data, not a game-side reading.');
      }
      for(const letter of ['A','B']){
        const pane=text(box,'details','');text(pane,'summary','Score observation '+letter);
        const name=k=>'Collect observation '+letter+': '+k;
        const kind=selectField(pane,name('batch kind'),model.kind==='mixed'?['ordinary','collectable','mixed']:['collectable'],'collectable');
        const item=selectField(pane,name('exact item'),['',...model.items],model.items.length===1?model.items[0]:'');
        const v={kind,item};
        for(const [k,label,max] of [['before','score before',1e9],['after','score after',1e9],['ordinary','ordinary item count',9999],['collectables','collectable count',99],['rating','single rating (blank if unknown)',1000],['integrity','integrity spent',99],['gp','GP spent',99999]])v[k]=field(pane,name(label),'number',max);
        v.ordinary.value='0';v.collectables.value='0';
        for(const [k,label] of [['isolated','only this exact batch contributed'],['sameRating','all collectables have the entered rating'],['modified','other score modifier or uncertain conditions'],['repeat','identical batch currently feasible']])v[k]=field(pane,name(label),'checkbox');
        records.push({v,letter,use:field(pane,'Use collect observation '+letter,'checkbox')});
      }
      const out=text(box,'p','Enter live totals above and a complete observation.');out.setAttribute('role','status');
      const calc=()=>{try{
        const selected=records.filter(x=>x.use.checked);
        const obs=selected.map(({v})=>Object.fromEntries(Object.entries(v).map(([k,e])=>[k,e.type==='checkbox'?e.checked:e.value])));
        const live={medal:medal.value,score:f.score.value,seconds:f.seconds.value,gp:f.gp.value,reserve:f.reserve.value};
        const x=collectI64Compare(m,obs,live);
        out.textContent='Observed score gap to '+medal.value+': '+x.gap+'. '+x.batches.map((b,i)=>selected[i].letter+': actual '+b.delta+' points for '+(b.ordinary+b.collectables)+' items; '+b.integrity+' integrity, '+b.cost+' GP. '+(b.average===null?'Individual score not attributable. ':'Historical average '+b.average.toFixed(2)+' points per item'+(b.rating===null?'':' at rating '+b.rating)+'. ')+(x.next[i]?'If the identical batch repeats, remaining gap '+x.next[i].remaining+'. ':'No repeat scenario. ')).join(' ')+(x.conflict?'Conflicting score evidence; projections withheld. ':'')+(x.duplicate?'Duplicate observations; projections withheld. ':'')+'No interpolation, future availability or medal guarantee.';
        try{
          const node=Object.fromEntries(Object.entries(f).map(([k,e])=>[k,e.type==='checkbox'?e.checked:e.value]));
          const matches=collectI64ActionMatches(m,obs,live,node,collectItem?.value);
          if(matches.length)out.textContent+=' Exact outcome matches (only if the whole observed batch repeats, not a forecast): '+matches.map(a=>a.name+' ('+a.cost+' GP), '+a.count+' items, '+a.points+' points, remaining gap '+a.remaining).join('; ')+'.';
        }catch{/* Node inputs can remain incomplete while using historical observations. */}
      }catch(e){out.textContent='Enter complete valid live totals and observation: '+e.message;}};
      for(const e of [medal,collectItem,...Object.values(f),...records.flatMap(x=>[x.use,...Object.values(x.v)])])if(e?.addEventListener)e.addEventListener('input',calc);
    }

    function collectAppraisalCalculator(parent,m){
      const box=text(parent,'details','');text(box,'summary','Compare live collectability appraisals');
      text(box,'p','Compare one action followed by collecting the same item with all remaining integrity. Assumes enough time, successful collections, unchanged rating on Collect, no GP regeneration and no additional procs. Enter resulting ratings (not gains), including currently active buffs; leave unknown previews blank. A preview is a scenario, not a guaranteed result. Check actual Collect eligibility after appraisal.');
      const f={};
      const num=(k,label,max)=>{const l=text(box,'label','Appraisal: '+label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);f[k]=e;};
      const tick=(k,label)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='checkbox';l.append(e);f[k]=e;};
      num('score','displayed mission score',Number.MAX_SAFE_INTEGER);num('seconds','seconds remaining',m.timeLimitSec);
      num('gp','current GP',99999);num('reserve','GP reserve',99999);num('integrity','remaining integrity',99);num('maximum','maximum integrity',99);num('rating','current collectability',1000);
      tick('collect','Collect currently available');tick('restore',(m.job==='MIN'?'Solid Reason':'Ageless Words')+' currently available');tick('wise','Wise to the World currently available');
      num('scour','Scour resulting rating (optional)',1000);num('brazenLow','Brazen low resulting rating (optional)',1000);num('brazenHigh','Brazen high resulting rating (optional)',1000);
      num('meticulous','Meticulous resulting rating (optional)',1000);num('scrutinyScour','Scrutiny + Scour resulting rating (optional, only if available and not already applied)',1000);
      num('focusScour','Focus + Scour resulting rating if Intuition occurs (optional, only if available)',1000);
      tick('priming','Priming Touch available and not already applied');
      if(m.objectives[0].raw.TemporaryAction===41307){
        tick('duty','Collector’s Stellar Standard currently lit and not already applied');
        num('dutyBrazen','Stellar Standard + Brazen resulting rating (optional)',1000);
      }else f.duty={type:'checkbox',checked:false};
      const out=text(box,'p','Enter current node values.');out.setAttribute('role','status');
      const update=()=>{try{
        const v=collectAppraisalDecision(m,Object.fromEntries(Object.entries(f).map(([k,e])=>[k,e.type==='checkbox'?e.checked:e.value])));
        out.textContent='Appraisal score gap: '+v.gap+'; spendable GP: '+v.spendable+'. '+(v.options.length?v.options.map(a=>a.name+' ('+a.cost+' GP): '+a.count+' possible collects at '+a.low+(a.high===a.low?'':'–'+a.high)+' rating; '+(a.points?'conditional points '+a.points.join('–')+'; remaining gap '+a.remaining.join('–'):'score unknown')).join('; '):'No further scenario with these inputs.')+'. '+(v.hasScoreTable?'Use the reported bands for this mission and compare total points, not rating alone.':'No individual scoring table established; compare collect counts and live score observations instead.');
      }catch{out.textContent='Enter valid node values and ordered resulting ratings; leave unconfirmed previews blank.';}};
      for(const e of Object.values(f))if(e.addEventListener)e.addEventListener('input',update);
      text(box,'p','Collector’s Focus (100 GP) improves the next Intuition chance; Priming Touch (100 GP) improves the base chance of preserving integrity with Meticulous, not the bonus from High Standard or node effects. Neither is modeled as guaranteed; Focus’s entered scenario is conditional on the proc, while Priming retains both integrity outcomes. Restoration plus Scour assumes the same appraisal preview remains applicable. If Collector’s High Standard is active, use the actual buffed Brazen preview and reassess after the action. Do not assume a new Standard or Eureka proc.');
      if(m.objectives[0].raw.TemporaryAction===41307)text(box,'p','Source duty action: Collector’s Stellar Standard, '+m.objectives[0].raw.TemporaryActionCount+' initial uses. If currently lit, consider it before Brazen or Meticulous; enter the live buffed preview afterward. Brazen becomes maximum effectiveness; Meticulous preservation chance increases, not necessarily to certainty.');
      text(box,'small','Official level-100 job guides: https://na.finalfantasyxiv.com/crafting_gathering_guide/'+(m.job==='MIN'?'miner':'botanist')+'/ · Community duty action: https://ffxiv.consolegameswiki.com/wiki/Collector%27s_Stellar_Standard');
      collectI64Calculator(box,m,f);
    }

    function mixedLandCalculator(parent,m,model){
      const box=text(parent,'details','');text(box,'summary','Compare ordinary gathering and collectability');
      text(box,'p','Compare alternative nodes separately; do not add their scores or assume both targets share a node. Enter the actual ordinary item name and current yield excluding random boon. Ordinary totals assume all attempts succeed; the expected value uses the entered gathering chance, not a guarantee. Collect scenarios assume successful Collect, unchanged rating, sufficient time and no extra procs or GP regeneration. All entered point rates are hypotheses for the same item and exact rating, not validated bands.');
      text(box,'p','Evaluated targets: ordinary '+model.targets.ordinary.name+' (item '+model.targets.ordinary.id+'); collectable '+model.targets.collectable.name+' (item '+model.targets.collectable.id+'). Confirm the actual node and item in game. Item roles from pinned game data, not a score table.');
      if(model.ordinaryPoints!==null)text(box,'p','Reported ordinary item: '+model.ordinaryItem+' = '+model.ordinaryPoints+' points per item. Applied only for this exact name; conflicting entered points suppress conversion. Collectability table incomplete.');
      if(model.reportedCollect)text(box,'p','Community gameplay report: 100 points at exactly 1000 collectability for both Resonance Damping missions. Confirm actual item and mode; '+model.reportedCollect.item+' is the pinned collectable target. Lower ratings remain unknown. Source: '+model.reportedCollect.source);
      else text(box,'p','No individual numerical scoring table established here. Leave score conversions blank if unknown.');
      text(box,'small','Community mission evidence: wiki revision '+model.revision+(m.id===1638?'; target names also corroborated by https://consolegameswiki.com/wiki/Conductive_Fiber_Procurement':'')+'; exact item IDs from pinned evaluation-item rows; node membership not established. Official level-100 action costs and effects: Lodestone Miner and Botanist job guides.');
      const f={};
      const num=(k,label,max)=>{const l=text(box,'label','Mixed: '+label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);f[k]=e;};
      const tick=(k,label)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='checkbox';l.append(e);f[k]=e;};
      num('score','displayed score',1e9);num('seconds','seconds remaining',m.timeLimitSec);num('gp','GP',99999);num('reserve','GP reserve',99999);
      tick('ordinary','Compare available ordinary node');
      const label=text(box,'label','Mixed: exact ordinary item name'),item=document.createElement('input');item.type='text';label.append(item);f.ordinaryItem=item;
      num('ordinaryIntegrity','ordinary remaining attempts',99);num('ordinaryMaximum','ordinary maximum attempts',99);num('baseYield','ordinary yield per success',999);num('chance','ordinary gathering chance (%)',100);num('ordinaryPoints','ordinary points per item (optional)',1e6);
      tick('bountiful','Bountiful II available, not already applied');num('bonus','Bountiful II added items (1–3)',3);
      tick('nodeYield','Node-wide Yield / Harvest II available, not already applied');tick('vision','Vision / Mastery II available, not already applied');tick('ordinaryRestore','Ordinary restoration available');tick('ordinaryWise','Ordinary Wise to the World currently lit');
      tick('collect','Compare available collectable node; Collect currently usable');
      {const l=text(box,'label','Mixed: exact collectable item name'),e=document.createElement('input');e.type='text';l.append(e);f.collectItem=e;}
      num('collectIntegrity','collectable remaining integrity',99);num('collectMaximum','collectable maximum integrity',99);num('rating','current collectability',1000);num('currentPoints','current rating points per collect (optional)',1e6);
      tick('collectRestore','Collectable restoration available');tick('collectWise','Collectable Wise to the World currently lit');
      for(const [k,name] of [['scour','Scour'],['scrutiny','Scrutiny + Scour'],['meticulous','Meticulous'],['dutyBrazen','Stellar Standard + Brazen']]){
        if(k==='dutyBrazen')tick('duty','Collector’s Stellar Standard currently lit and not already applied');
        num(k,name+' resulting rating (optional; only if usable)',1000);num(k==='dutyBrazen'?'dutyPoints':k+'Points',name+' points per collect at resulting rating (optional)',1e6);
      }
      const out=text(box,'p','Enter current values.');out.setAttribute('role','status');
      const update=()=>{try{
        const v=mixedLandDecision(m,Object.fromEntries(Object.entries(f).map(([k,e])=>[k,e.type==='checkbox'?e.checked:e.value])));
        out.textContent='Mixed score gap: '+v.gap+'; spendable GP: '+v.spendable+'. No separate mandatory item count in this source objective. '+(v.roleMismatch?'Confirm exact target and role; mismatched node score withheld. ':'')+(v.conflict?'Conflicting reported points; affected conversion unknown. ':'')+(v.options.length?v.options.map(a=>a.name+' ('+a.cost+' GP): '+a.count+' '+(a.kind==='ordinary'?'ordinary items if all succeed':'collectables at '+a.rating)+'; '+(a.conditionalPoints===null?'score unknown':'conditional points '+a.conditionalPoints+'; remaining gap '+a.conditionalGap)+(a.expectedPoints===null?'':'; chance-weighted points '+a.expectedPoints.toFixed(2))).join('; '):'No eligible scenario.')+(v.reportedGold?' Reported score arithmetic (not a feasible route): '+v.reportedGold.onlyOrdinary+' ordinary items, or '+v.reportedGold.onlyMaxRating+' collectables at exactly 1000, or '+v.reportedGold.mixedMaxRating+' at 1000 plus '+v.reportedGold.mixedOrdinary+' ordinary items.':'')+' Recheck live eligibility before acting.';
      }catch(e){out.textContent='Enter valid current node values; leave unknown point rates and unavailable previews blank. '+e.message;}};
      for(const e of Object.values(f))e.addEventListener('input',update);
      const obs=text(box,'details','');text(obs,'summary','Inspect an observed score batch');
      text(obs,'p','Record one completed batch. Confirm only if one exact item and (for collectables) one rating contributed, with no other score source. A mixed batch yields only its combined score change; never split it. Use a comparable whole per-item rate manually above, not an automatic conversion.');
      const b={};
      {const l=text(obs,'label','Batch: exact item name'),e=document.createElement('input');e.type='text';l.append(e);b.item=e;}
      for(const [k,name,max] of [['before','score before',1e9],['after','score after',1e9],['ordinary','ordinary items',9999],['collectables','collectables',99],['rating','single collectability rating (optional)',1000],['integrity','integrity consumed',99],['gp','GP spent',99999]]){
        const l=text(obs,'label','Batch: '+name),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);b[k]=e;
      }
      const confirmed=text(obs,'label','Confirmed isolated single-item and single-rating batch'),check=document.createElement('input');check.type='checkbox';confirmed.append(check);b.isolated=check;
      const result=text(obs,'p','Enter observed values.');result.setAttribute('role','status');
      const calc=()=>{try{const v=mixedObservedBatch(m,Object.fromEntries(Object.entries(b).map(([k,e])=>[k,e.type==='checkbox'?e.checked:e.value])));
        result.textContent='Observed batch score change: '+v.delta+'; '+v.integrity+' integrity; '+v.gp+' GP spent. '+(v.rate===null?'Individual contribution unknown.':'Observed '+v.kind+' average: '+v.rate+' points per item'+(v.rating===null?'':' at rating '+v.rating)+'.')+' Not a future guarantee.';
      }catch{result.textContent='Enter valid complete observation.';}};
      for(const e of Object.values(b))e.addEventListener('input',calc);
      collectI64Calculator(box,m,f);
    }

    function otherScoreCalculator(parent,m,model,reduction){
      const box=text(parent,'div','');text(box,'h4',reduction?'Mission-specific reduction score planning (community observation)':'Mission-specific collectability score planning (community observation)');
      text(box,'p',reduction?'Reported score: 50 points per reduced output item, '+model.item+'. The source requires '+model.required+' items; its objective BronzeScore field is 0, not the community arithmetic of '+model.required*model.points+'. Count actual reduced outputs, not collected inputs. The Lodestone confirms Stellar Reduction exists; output yield and score conversion have not been validated in game.':'Reported points per '+model.item+': '+model.tiers.map(([lo,hi,min,max])=>lo+'–'+hi+' collectability: '+min+(min===max?'':'–'+max)).join('; ')+'. No reported score below '+model.tiers[0][0]+'; the top tier is a range, not a formula.');
      text(box,'p',reduction?'Consider higher collectability before Collect, then use Stellar Reduction and inspect the output and score. Community guidance: reduce manually between nodes if moving; automatic consecutive reduction can stop on movement, and reduction is unavailable while mounted. No fixed reduction yield, GP, time or medal is predicted.':'Inspect the appraisal preview; preserve integrity for Collect. Compare the actual mission score after collecting. The count assumes every future item remains in the selected reported score band, not that the band is attainable with your stats.');
      const input=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);return e;};
      const score=input('Current displayed mission score',Number.MAX_SAFE_INTEGER),value=input(reduction?'Required reduced items already produced':'Collectability to compare',reduction?Number.MAX_SAFE_INTEGER:1000);
      const out=text(box,'p','Enter both values for conditional arithmetic.');out.setAttribute('role','status');
      const calc=()=>{try{if(reduction){const v=observedReductionPlan(m,score.value,value.value);
        out.textContent='Gap to source Gold threshold: '+v.gap+' points. Quantity still required: '+v.quantityGap+'. Score-only additional outputs: '+v.scoreItems+'. Conditional additional outputs to meet both: '+v.additional+'. Not a medal prediction.';
      }else{const v=observedCollectPlan(m,score.value,value.value);
        out.textContent='Gap to source Gold threshold: '+v.gap+' points. Reported points per item: '+v.minPoints+'–'+v.maxPoints+'. Conditional additional items: '+v.fewest+'–'+v.most+'. Not a medal prediction.';
      }}catch{out.textContent='Enter valid whole numbers within the reported range.';}};
      for(const e of [score,value])e.addEventListener('input',calc);
      if(reduction)reductionBatchCalculator(box,m,score,value);
      text(box,'small','Community evidence: Final Fantasy XIV Online Wiki, '+m.name+', revision '+model.wikiRevision+'. Not verified in game by this project.');
    }
    function progressCalculator(parent,m,model){
      const box=text(parent,'div','');text(box,'h4','Mission-specific progress planner (manual observations)');
      const kind=model.kind;
      text(box,'p','Source score threshold and mission limit; community objective confirmation, not a validated scoring formula. Enter the actual displayed score and time remaining. No automatic game reading.');
      if(model.bait!==null)text(box,'p','Community-reported initial bait supply: '+model.bait+'. Check the actual remaining bait in game; no assumption that one cast consumes one bait or lands one fish.');
      if(kind==='largest fish limited bait')text(box,'p','Only the largest fish is scored. Do not sum catch scores or treat a points-per-bait average as a catch target. Consider size-increasing actions if unlocked and usable; compare the actual score after each catch.');
      if(kind==='fish collectability limited bait')text(box,'p','Enable Collect and compare actual score after each catch. The limited bait supply is a separate constraint; do not convert conditional fish counts into required bait or assume a successful catch.');
      if(kind==='fish variety limited bait')text(box,'p','Distinct fish types are the objective. Track actual variety separately from score. Repeated catches of one type are not new types; no bait-to-fish or variety-to-score conversion is known.');
      if(kind==='fish quantity and size'||kind==='fish collectability')text(box,'p','Official Fisher guide: Patience increases the chance of large fish but reduces hooking efficiency; when active use Precision Hookset for weak bites and Powerful Hookset for strong bites, if available. '+(kind==='fish collectability'?'Enable Collect and inspect the actual collectability and mission score. Community mission page reports Stellar Hookset; check the current action tooltip.':'Size and quantity both matter; check actual score changes, not just catch count.'));
      if(kind==='quantity and collectability')text(box,'p','Both quantity and collectability are scored. Community mission page reports two uses of Collector’s Stellar Standard. Check the tooltip and compare actual score changes before choosing between collecting ordinary and collectable items.');
      if(kind==='timed reduction')text(box,'p','Track actual reduced outputs separately from the score. Community mission page reports two uses of Collector’s Stellar Standard. Reserve time to perform Stellar Reduction; no yield, points-per-output or time-to-reduce formula is established for this mission. Aim for higher collectability when the appraisal preview and remaining integrity permit it, then reduce between nodes manually when moving rather than relying on consecutive automatic reduction. Compare actual output yield before deciding whether to gather more.');
      const input=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);return e;};
      const score=input('Current displayed mission score',Number.MAX_SAFE_INTEGER),seconds=input('Seconds remaining',model.time);
      const fields={};
      if(model.bait!==null)fields.bait=input('Actual bait remaining',model.bait);
      if(model.requiredVariety!==null)fields.variety=input('Distinct fish types already caught',Number.MAX_SAFE_INTEGER);
      if(model.requiredOutput!==null)fields.outputs=input('Required reduced items already produced',Number.MAX_SAFE_INTEGER);
      if(model.additiveScenario){text(box,'p','Optional: enter a hypothetical positive score increment for a future batch of catches or gathers, based on your own in-game observation. Repeating it is an assumption, not a forecast.');fields.batchPoints=input('Hypothetical score increment per batch (optional)',Number.MAX_SAFE_INTEGER);}
      const out=text(box,'p','Enter actual values for conditional arithmetic.');out.setAttribute('role','status');
      const calc=()=>{try{
        const extra={};for(const [k,e] of Object.entries(fields))if(k!=='batchPoints'||e.value!=='')extra[k]=e.value;
        const v=missionProgressPlan(m,score.value,seconds.value,extra);
        out.textContent='Gap to source Gold threshold: '+v.gap+' points.'+
          (v.seconds===0?' No remaining time entered.':model.additiveScenario||model.requiredOutput!==null?' Required score pace: '+v.pointsPerMinute+' points/minute (rounded up).':'')+
          (v.bait===null?'':' Bait remaining: '+v.bait+'.')+
          (v.varietyGap===null?'':' Additional distinct types required: '+v.varietyGap+'.')+
          (v.quantityGap===null?'':' Required output gap: '+v.quantityGap+'.'+(v.outputsPerMinute===null?'':' Required output pace: '+v.outputsPerMinute+' items/minute (rounded up).'))+
          (v.batches===null?'':' Conditional repeated batches: '+v.batches+'.')+' Not a medal prediction.';
      }catch{out.textContent='Enter valid whole numbers within the mission limits; optional batch score must be positive.';}};
      for(const e of [score,seconds,...Object.values(fields)])e.addEventListener('input',calc);
      if(fields.outputs)reductionBatchCalculator(box,m,score,fields.outputs);
      text(box,'small','Community evidence: Final Fantasy XIV Online Wiki, '+m.name+', revision '+model.revision+'. Player-entered score scenarios are not measured by this project.');
    }
    function fishScoreCalculator(parent,m,model,budget){
      const box=text(parent,'div','');text(box,'h4','Fisher mission-specific numerical planning (community observations)');
      text(box,'p','Exact source fish pool #'+model.spot+'. Reported values are not project gameplay measurements. Compare with live mission chat; no catch-rate, time or medal guarantee.');
      const input=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);return e;};
      const priority=fishPriority(m,fisher,false);
      if(priority){
        const describe=p=>p.targets.map(t=>t.name+' (#'+t.item+', '+t.points+' reported points'+(t.tug?', '+t.tug:'')+(t.timing?', '+t.timing+' reported bite':'')+', Identical Cast '+t.repeat+')').join(' / ');
        const largePriority=fishPriority(m,fisher,true);
        text(box,'p','Score target shortlist: '+(priority.bait?'prepare '+priority.bait+'. ':'Confirm supplied bait. ')+'Highest reported average-column points: '+describe(priority)+'. '+(largePriority?'Highest reported large-column points: '+describe(largePriority)+'. ':'')+'Target these only when the live conditions match. This ranks reported individual points, not catch likelihood, time efficiency or proven Gold strategy; unknown scores are excluded.');
      }
      const out=text(box,'p','Enter values to compare reported scoring.');out.setAttribute('role','status');
      if(model.mode==='quantity'){
        text(box,'p','Reported average-size / large-size points per individual fish: '+model.fish.map(f=>f[1]+' (item '+f[0]+'): '+f[2]+' / '+f[3]+' ('+f[4]+')').join('; ')+'. The source labels the first column average points; this is a conditional calculation at the listed value, not a guarantee for every ordinary catch.');
        text(box,'p','Reported bait: '+(model.bait||'Cosmobait Ball')+'. Consider Patience or Patience II and the appropriate hookset when unlocked; compare actual score after catches. Count individual fish, not casts.');
        if(model.fish.some(f=>f.length>5))text(box,'p','Community catch observations (DH = Double Hook; TH = Triple Hook; blank data = unknown): '+model.fish.map(f=>f[1]+': DH '+(f[5]??'unknown')+', TH '+(f[6]??'unknown')+', bite timing as reported '+(f[7]??'unknown')+(' · Identical Cast '+identicalCastStatus(f[8]))).join('; ')+'. Timing is approximate and not a validated timer window; no GP, catch-rate or cast-score prediction. Unknown does not establish compatibility or a restriction.');
        const score=input('Fisher current displayed score',Number.MAX_SAFE_INTEGER),l=text(box,'label','Fisher target fish'),s=document.createElement('select');l.append(s);
        for(const f of model.fish)add(s,f[0],f[1]+' (item '+f[0]+')');
        const ll=text(box,'label','Compare large-sized fish'),large=document.createElement('input');large.type='checkbox';ll.append(large);
        const calc=()=>{try{const v=fishQuantityPlan(m,fisher,score.value,s.value,large.checked);out.textContent='Remaining score: '+v.gap+'. Reported points per fish: '+v.points+'. Conditional additional individual fish: '+v.additional+'. Not a medal prediction.';if([1004,1666].includes(m.id)){const a=fishActionComparison(m,fisher,score.value,s.value,large.checked),describe=(label,x,count)=>label+': '+(x?x.count+' fish, '+x.points+' points, '+x.batches+' successful equal-score batches':count==null?'unknown':'reported count '+count+'; no supported multihook batch');out.textContent+=' Hypothetical equal-score batches: '+[describe('Single',a.single,1),describe('Double Hook',a.doubleHook,model.fish.find(f=>f[0]===Number(s.value))[5]),describe('Triple Hook',a.tripleHook,model.fish.find(f=>f[0]===Number(s.value))[6])].join('; ')+'. Assumes every fish adds the selected points and the reported quantity occurs; not a forecast of hook yield, GP, size or action compatibility. Patience reduces hook efficiency; its compensating hooksets are distinct actions from Double and Triple Hook. Do not treat these as a combined rotation.';}}catch{out.textContent='Enter a valid whole score.';}};
        score.addEventListener('input',calc);s.addEventListener('change',calc);large.addEventListener('change',calc);
        if(budget&&model.fish.some(f=>f[5]>=2||f[6]>=3)){
          const decision=text(box,'p','Enter displayed score and available mission GP above for a one-cast comparison.');decision.setAttribute('role','status');
          const update=()=>{try{
            const v=fishHookDecision(m,fisher,score.value,s.value,large.checked,budget.gp.value,budget.reserve.value);
            const pick=bestSpend(v.options);
            decision.textContent=v.gap===0?'Gold score threshold reached; confirm mission state before spending GP.':(pick?'Smallest gap within reserve, then lowest GP: '+pick.name+' ('+pick.cost+' GP). ':'Current GP is below reserve. ')+v.options.map(a=>a.name+' ('+a.cost+' GP, '+(a.affordable?'within reserve':'short '+a.shortfall+' GP including reserve')+'): '+a.count+' reported fish, '+a.remaining+' score remaining, '+a.saves+' extra useful points vs single').join('; ')+'. Missing or subminimum multihook counts are not usable observations. Conditional on a successful catch of this exact fish and selected points for each fish; no Patience compatibility, Identical Cast chaining or catch-size guarantee.';
          }catch{decision.textContent='Enter valid score, available GP and reserve for the one-cast comparison.';}};
          for(const e of [score,budget.gp,budget.reserve])e.addEventListener('input',update);
          s.addEventListener('change',update);large.addEventListener('change',update);
        }
      }else if(model.mode==='range'){
        const show=r=>r===null?'unknown':r[0]===r[1]?String(r[0]):r.join('–');
        text(box,'p','Reported points (sheet average / large columns): '+model.fish.map(f=>f[1]+' (item '+f[0]+'): '+show(f[2])+' / '+show(f[3])+' ('+f[4]+')').join('; ')+'. Observations, not established minimum or maximum scores. Missing entries are unknown, not zero.');
        text(box,'p','Reported bait: '+model.bait+'. '+(m.objectives[0].textId===121?'Number and size are scored.':'Enable Collect. The mission scores collectability; the sheet column labels do not establish a collectability breakpoint or size-to-score formula.')+(missionProgressModel(m)?.bait!=null?' Initial bait supply: '+missionProgressModel(m).bait+'; scenarios do not estimate bait use.':''));
        text(box,'p','Catch observations (DH/TH = Double/Triple Hook): '+model.fish.map(f=>f[1]+': DH '+(f[5]??'unknown')+', TH '+(f[6]??'unknown')+', bite timing as reported '+(f[7]??'unknown')+(' · Identical Cast '+identicalCastStatus(f[8]))).join('; ')+'. Unknown does not establish compatibility or a restriction. No guaranteed timing, catch size, yield or score per cast.');
        const score=input('Fisher current displayed score',Number.MAX_SAFE_INTEGER),l=text(box,'label','Fisher target fish'),s=document.createElement('select');l.append(s);
        for(const f of model.fish)add(s,f[0],f[1]+' (item '+f[0]+')');
        const ll=text(box,'label','Compare sheet large column'),large=document.createElement('input');large.type='checkbox';ll.append(large);
        const calc=()=>{try{const v=fishRangePlan(m,fisher,score.value,s.value,large.checked);
          out.textContent='Remaining score: '+v.gap+'. '+(v.minPoints===null?'No reported points for this selection.': 'Reported points: '+show([v.minPoints,v.maxPoints])+'. '+(v.fewest===null?'No positive score in this observation.':'Conditional catches at higher reported endpoint: '+v.fewest+'.')+(v.most===null?'':' At lower reported endpoint: '+v.most+'.'))+' Assumes each individual catch adds the selected reported score; not a bound or medal prediction.';
        }catch{out.textContent='Enter a valid whole score.';}};
        score.addEventListener('input',calc);s.addEventListener('change',calc);large.addEventListener('change',calc);
      }else if(model.mode==='variety'){
        text(box,'p','Community reports 1,000 points for each new species and no extra variety points for repeats. Initial supply: 10 Stellar Worm and 10 Cosmic Leech. Mark only fish already caught in this mission.');
        const selected=[];
        for(const f of model.fish){const l=text(box,'label',f[1]+' (item '+f[0]+') · '+f[2]+' · '+f[3]),e=document.createElement('input');e.type='checkbox';l.append(e);selected.push([f[0],e]);}
        const worm=input('Stellar Worm remaining',10),leech=input('Cosmic Leech remaining',10);worm.value='10';leech.value='10';
        const calc=()=>{try{const v=fishVarietyPlan(m,fisher,selected.filter(([,e])=>e.checked).map(([id])=>id),worm.value,leech.value);
          const names=ids=>ids.map(id=>model.fish.find(f=>f[0]===id)[1]).join(', ');
          out.textContent='Reported distinct-species score: '+v.points+'. Remaining score: '+v.gap+'. Additional types for required variety: '+v.requiredVarietyGap+'. Missing types: '+(names(v.missing)||'none')+'. Missing types with no listed bait remaining: '+(names(v.noListedBait)||'none')+'. Bait counts are manual; no catch guarantee.';
        }catch{out.textContent='Enter actual whole bait counts from 0 to 10.';}};
        for(const [,e] of selected)e.addEventListener('change',calc);for(const e of [worm,leech])e.addEventListener('input',calc);calc();
      }else{
        text(box,'p','Community reports largest-fish score = size in ilms × 100, for this mission only. The source Gold threshold corresponds to '+(m.gold/100).toFixed(2)+' ilms under that formula. Initial reported supply: five bait. Do not add scores across fish.');
        if(model.bait)text(box,'p','Reported bait: '+model.bait+'.');
        const l=text(box,'label','Largest observed fish size (ilms)'),e=document.createElement('input');e.type='number';e.min=0;e.max=9999.99;e.step='0.01';l.append(e);
        e.addEventListener('input',()=>{try{const v=fishLargestPlan(m,fisher,e.value);out.textContent='Reported formula score: '+v.points+'. Remaining score: '+v.gap+'. Conditional target size: '+v.targetIlms+' ilms. Compare with live score.';}catch{out.textContent='Enter a nonnegative size with up to two decimal places.';}});
      }
      if(['quantity','range'].includes(model.mode)){
        const compare=text(box,'p','Enter current displayed score above to compare all reported fish targets.');compare.setAttribute('role','status');
        const score=box.querySelector('input[type="number"]'),large=box.querySelector('input[type="checkbox"]');
        const calc=()=>{try{const rows=fishTargetComparison(m,fisher,score.value,large.checked);compare.textContent='Target comparison (conditional individual catches at reported endpoints): '+rows.map(f=>f.name+' (#'+f.item+'): '+(f.higher===null?'no positive or unknown observation':f.higher+(f.lower===null?' at higher endpoint only':f.lower===f.higher?'':' / '+f.lower+' at higher / lower endpoint'))+'; Identical Cast '+f.identicalCast).join(' · ')+'. Compare live score and bait; this is not a ranking by catch probability, GP or time.';}catch{compare.textContent='Enter a valid whole score to compare targets.';}};
        score.addEventListener('input',calc);large.addEventListener('change',calc);
      }
      text(box,'small',model.evidence+'; retrieved 2026-12-14. Exact item IDs from pinned FishingSpot and Item sheets.');
    }
    function intuitionCalculator(parent,m,model){
      const box=text(parent,'div','');text(box,'h4','Fisher’s Intuition progress (manual)');
      text(box,'p','Target: '+model.targetName+' (item '+model.target+'); exact source pool #'+model.spot+'. Reported duration: '+(model.seconds===null?'unknown':model.seconds+' seconds')+'. Enter individual fish caught in your current attempt, not casts. Check the live buff; counts alone do not establish activation, renewal, eligibility or catch success.');
      const input=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step='1';l.append(e);return e;};
      const fields=model.prerequisites.map(p=>[p,input('Intuition: '+p.name+' caught (need '+p.quantity+')',Number.MAX_SAFE_INTEGER)]);
      for(const [,e] of fields)e.value='0';
      const remaining=model.seconds===null?null:input('Actual intuition seconds remaining (optional)',model.seconds);
      const out=text(box,'p','');out.setAttribute('role','status');
      const calc=()=>{try{
        const v=fishIntuitionPlan(m,fisher,Object.fromEntries(fields.map(([p,e])=>[p.item,e.value])),remaining?.value);
        out.textContent='Still needed in this attempt: '+v.gaps.map((p,i)=>fields[i][0].name+' '+p.remaining).join('; ')+'. '+(v.requirementsMet?'Reported counts met; confirm the live buff.':'Reported counts not yet met.')+(v.observedRemaining===null?'':' Entered live buff time: '+v.observedRemaining+' seconds.')+' No automatic timer or inferred buff state.';
      }catch{out.textContent='Enter valid nonnegative whole counts and, if known, seconds within the reported duration.';}};
      for(const e of [...fields.map(([,e])=>e),remaining].filter(Boolean))e.addEventListener('input',calc);calc();
      const reset=text(box,'button','Reset intuition progress');reset.type='button';reset.addEventListener('click',()=>{for(const [,e] of fields)e.value='0';if(remaining)remaining.value='';calc();});
      text(box,'p','Official level-100 guide: Fisher’s Instinct may reset the buff when certain fish are caught; chance varies by fish. Confirm the live duration instead of assuming refresh. Double Hook costs 400 GP (level 65 quest), Triple Hook 700 GP (level 90); species and gathering rating affect yield. Identical Cast costs 350 GP (level 79), lasts 15 seconds, cannot be used consecutively and does not work on all fish. No mission-specific compatibility or combined rotation is inferred.');
      text(box,'small',model.evidence+'; retrieved 2026-12-14. Official action reference: na.finalfantasyxiv.com/crafting_gathering_guide/fisher/');
    }
    // Filters only change the catalog, not the selected mission's static details.
    // Keep the actual controls (including invalid edits) for the same attempt.
    // Leaving a mission, even via an empty result, discards that attempt.
    let displayedMission=null;
    function show(){
      const m=byId.get(Number(select.value));
      if(m&&displayedMission===m.id)return;
      displayedMission=m?.id??null;details.replaceChildren();if(!m)return;
      text(details,'h3',m.name+' · Mission #'+m.id);
      root.cosmicProfiles?.completion(details,m.id,m.job);
      const statsNote=text(details,'p','');statsNote.id='gather-saved-stats';refreshSavedStats();
      text(details,'p',labels[planets.indexOf(m.planet)]+' · '+m.job+' · Source level group '+m.levelGroup+(m.special?' · Special mission':'')+(m.craftJob?' · Also requires '+m.craftJob:''));
      text(details,'p','Source time limit: '+(m.timeLimitSec?m.timeLimitSec+' seconds':'0 (not specified)')+' · Silver score: '+(m.silver||'0 (not specified)')+' · Gold score: '+(m.gold||'0 (not specified)'));
      if(m.previousMission!==null)text(details,'p','Source predecessor: #'+m.previousMission+' '+byId.get(m.previousMission).name);
      text(details,'p','Source location: '+g.enrichment.places[m.placeNameId]+' · PlaceName ID '+m.placeNameId+' (coordinates not verified).');


      if(m.craftJob){
        const C=root.CosmicCore, linked=craft.find(c=>c.id===m.id),model=C?.dualModel(m,linked);
        if(model){
          const box=text(details,'div','');box.id='dual-mission-plan';
          text(box,'h4','Gather and craft · resource planner');
          text(box,'p','Gather '+model.ingredients.filter(i=>!i.supplied).map(i=>i.count+' × '+i.name+' (#'+i.item+')').join(' · ')+' per craft as '+model.gatherJob+'. Switch to '+model.craftJob+' for recipe #'+model.recipe+'. Each completed craft produces '+model.outputQuantity+' item (output #'+model.output+').');
          text(box,'p','Initial mission supplies: '+model.supplies.map(i=>i.count+' × '+i.name+' (#'+i.item+')').join(' · ')+'. Check your actual remaining quantities; the supply allotment is not your live inventory.');
          const historical=C.dualReportedRoute(m,linked);
          if(historical)text(box,'p','Historical fresh-start route (player report, patch '+historical.recordedPatch+'): make '+historical.hqCrafts+' HQ items using '+historical.materials.map(i=>i.count+' × '+i.name).join(' and ')+'. Reported completion route, not a current-patch score conversion or remaining-craft estimate. Confirm the live medal, timer and recipe; NQ and mixed-quality scoring remain unknown. Source: '+historical.source);
          const go=text(box,'button','Open crafting recipe #'+model.recipe);go.type='button';go.id='dual-open-crafting';
          const nav=text(box,'p','');nav.setAttribute('role','status');
          go.onclick=()=>{nav.textContent=root.cosmicOpenCraft?.(m.id,model.recipe,model.output)?'':'Solver unavailable or busy. Finish or cancel the current solve, then try again.';};
          const inputs=new Map(),field=(label,min,max,value='')=>{
            const l=text(box,'label',label),e=document.createElement('input');
            e.type='number';e.min=min;e.max=max;e.step=1;e.value=value;l.append(e);return e;
          };
          text(box,'p','Enter current balances after any failed or completed crafts. Use the displayed mission score including all prior awards. Count materials still held, not total previously gathered.');
          for(const i of model.ingredients)inputs.set(i.item,field('Dual: remaining '+i.name,0,999999999));
          const desired=field('Dual: desired additional crafts',1,99999,'3'),score=field('Dual: current displayed score',0,999999999,'0'),seconds=field('Dual: seconds remaining',0,model.seconds);
          const label=text(box,'label','Dual: target medal'),medal=document.createElement('select');label.append(medal);
          for(const key of ['bronze','silver','gold'])add(medal,key,key[0].toUpperCase()+key.slice(1));medal.value='gold';
          const out=text(box,'p','');out.id='dual-plan-output';out.setAttribute('role','status');
          const calc=()=>{try{
            const v=C.dualPlan(model,{stock:Object.fromEntries([...inputs].map(([id,e])=>[id,e.value])),desired:desired.value,score:score.value,seconds:seconds.value,medal:medal.value});
            const limiting=v.ingredients.filter(i=>v.limiting.includes(i.item)).map(i=>i.name).join(' and ');
            const missing=v.ingredients.filter(i=>i.additional>0).map(i=>i.additional+' × '+i.name+(i.supplied?' (supplied ingredient; gathering alone cannot replace it)':'')).join(' · ');
            out.textContent=(v.expired?'No time remaining. ':'')+'Material capacity: '+v.maxCrafts+' additional crafts ('+v.outputItems+' output items). Limiting: '+limiting+'. '+(v.withinStock?'Entered materials cover the desired crafts.':'Still needed: '+missing+'.')+' Score gap: '+v.gap+'. '+(v.scoreForQuality?['nq','hq'].map(q=>{const a=v.scoreForQuality[q];const need=a.additional.filter(i=>i.count>0).map(i=>i.count+' × '+v.ingredients.find(x=>x.item===i.item).name).join(' · ');return q.toUpperCase()+': '+a.crafts+' additional crafts at '+a.points+' reported points per craft; '+(a.withinStock?'within entered material capacity':'needs '+need);}).join('. ')+'.':'No verified NQ/HQ score conversion for this mission.')+' Resource arithmetic only; check live time and crafting outcomes.';
          }catch{out.textContent='Enter valid whole-number balances, score, desired crafts and remaining seconds.';}};
          for(const e of [...inputs.values(),desired,score,seconds,medal])e.addEventListener('input',calc);calc();
          const live=()=>({stock:Object.fromEntries([...inputs].map(([id,e])=>[id,e.value])),desired:desired.value,score:score.value,seconds:seconds.value,medal:medal.value});
          const obsBox=text(box,'section','');obsBox.id='dual-synthesis-observations';
          text(obsBox,'h4','Observed synthesis · compare NQ and HQ');
          text(obsBox,'p','Record one attempt per row for recipe #'+model.recipe+', result #'+model.output+', mission #'+model.id+'. Update live score, time and remaining ingredient balances above yourself. No automatic score or ingredient subtraction.');
          const obsField=(parent,name,min,max,value='')=>{const l=text(parent,'label',name),e=document.createElement('input');e.type='number';e.min=min;e.max=max;e.step=1;e.value=value;l.append(e);return e;};
          const flag=(parent,name)=>{const l=text(parent,'label',name),e=document.createElement('input');e.type='checkbox';l.prepend(e);return e;};
          const reserve=obsField(obsBox,'Synthesis time reserve (seconds)',0,model.seconds,'0');
          const observations=['A','B'].map(letter=>{
            const row=text(obsBox,'fieldset','');row.style.minWidth='0';text(row,'legend','Synthesis '+letter);
            const l=text(row,'label','Synthesis '+letter+' outcome'),outcome=document.createElement('select');l.append(outcome);
            outcome.setAttribute('aria-label','Synthesis '+letter+' outcome');
            for(const [key,name] of [['','Not recorded'],['nq','Normal quality'],['hq','High quality'],['failed','Failed synthesis']])add(outcome,key,name);
            const before=obsField(row,'Synthesis '+letter+' score before',0,999999999),after=obsField(row,'Synthesis '+letter+' score after',0,999999999),duration=obsField(row,'Synthesis '+letter+' elapsed seconds',1,model.seconds);
            const isolated=flag(row,'Synthesis '+letter+': exact recipe, one attempt, no other scoring events');
            const repeat=flag(row,'Synthesis '+letter+': same outcome and duration feasible again');
            return {outcome,before,after,duration,isolated,repeat};
          });
          const result=text(obsBox,'p','');result.id='dual-synthesis-output';result.setAttribute('role','status');
          const compare=()=>{try{
            const rows=observations.filter(o=>o.outcome.value).map(o=>({mission:model.id,recipe:model.recipe,output:model.output,outcome:o.outcome.value,before:o.before.value,after:o.after.value,seconds:o.duration.value,isolated:o.isolated.checked,repeat:o.repeat.checked}));
            const v=C.dualSynthesisCompare(model,live(),rows,reserve.value);
            const history=v.events.map(e=>e.outcome.toUpperCase()+': '+e.delta+' observed points in '+e.seconds+'s'+(e.isolated?'':' (other events not excluded; descriptive only)')+(e.outcome==='failed'?' (failure; do not infer ingredient consumption or repeat score)':'')).join('. ');
            const cases=v.scenarios.map(s=>s.outcome.toUpperCase()+': '+s.crafts+' additional crafts, '+s.totalSeconds+'s at the observed duration, '+(s.withinStock?'within materials':'missing '+s.missing.filter(x=>x.count).map(x=>x.count+' × '+model.ingredients.find(i=>i.item===x.item).name).join(' · '))+', '+(s.withinTime?'within entered time after reserve':'exceeds entered time after reserve')).join('. ');
            result.textContent=(history?history+'. ':'No synthesis observations recorded. ')+(v.conflict?'Conflicting score observations or published conversion; observed projections withheld. ':v.duplicate?'Duplicate observations; projections withheld. ':v.plan.gap===0?'Selected medal already reached. ':v.plan.expired?'No time remaining. ':cases?'Conditional repeated outcomes: '+cases+'. ':'No comparable positive repeated outcome confirmed. ')+'No predicted HQ probability, macro guarantee, or gathering duration; check actual time and materials.';
          }catch{result.textContent='Enter valid live balances and complete each selected observation, or choose Not recorded.';}};
          for(const e of [...inputs.values(),desired,score,seconds,medal,reserve,...observations.flatMap(o=>Object.values(o))])e.addEventListener('input',compare);
          compare();
          text(obsBox,'small','Individual community mission page revision '+C.dualReviewRevisions[model.id]+': '+(model.points?'published NQ/HQ point values.':'HQ described as higher scoring; exact conversion not established.')+' Observations stay in this mission view only.');

          text(box,'small','Exact mission-to-recipe and supply joins: pinned game data, '+C.dualSource.commit+'. '+(model.points?'Community mission-specific score table, wiki revision '+model.points.revision+'. ':'Medal conversion withheld. ')+'Recipe ingredients identify targets; land node membership, timing and actual outcomes are not independently validated.');
        }else text(details,'p','Exact dual-job resource model unavailable; use the live mission and recipe requirements.');
      }
      const deliveryRoute=landDeliveryModel(m);
      if(deliveryRoute){
        const box=text(details,'div','');box.id='land-delivery-strategy';
        text(box,'h4','Land critical delivery · manual tracker');
        text(box,'p','Gather '+deliveryRoute.quantity+' × '+deliveryRoute.name+' (#'+deliveryRoute.item+'), then deliver. Red alert only; no source Gold threshold. Select this exact item in the live node, inspect success and yield; compare the conditional item-yield calculator below if the actions are unlocked for your synced level. Stop gathering once the quota is reached.');
        text(box,'p','Follow the live turn-in marker; reserve travel time. The quantity quota alone is not delivery. No verified node coordinates, travel duration or fixed yield.');
        renderRedAlertNavigation(document,text,box,m,fisher);
        const field=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=1;l.append(e);return e;};
        const count=field('Land delivery items confirmed',Number.MAX_SAFE_INTEGER),sec=field('Land delivery seconds remaining',deliveryRoute.time),travel=field('Land delivery travel reserve (seconds)',deliveryRoute.time);
        const done=document.createElement('input');done.type='checkbox';text(box,'label','Land delivery confirmed in game').append(done);
        const out=text(box,'p','');out.setAttribute('role','status');
        const calc=()=>{try{const v=landDeliveryProgress(m,count.value,sec.value,travel.value,done.checked);
          out.textContent='Item gap: '+v.gap+'. Gathering time after travel reserve: '+v.travelBudget+' seconds. '+(v.phase==='confirmed'?'Delivery entered as confirmed; verify game completion.':v.phase==='expired'?'No time remaining in this scenario.':v.phase==='deliver'?'Quota entered as met; deliver now.':v.phase==='travel reserve reached'?'Travel reserve reached before quota; reassess live time and marker.':'Gather target items; delivery pending.');
        }catch{out.textContent='Enter live count and time; confirm quota before delivery.';}};
        for(const e of [count,sec,travel,done])e.addEventListener('input',calc);calc();
        text(box,'small','Pinned mission objectives, required item and map marker IDs; official red-alert rules: https://na.finalfantasyxiv.com/lodestone/cosmic_exploration/ . Manual scenario only.');
      }
      const landRoute=landRouteModel(m);
      if(landRoute){
        const box=text(details,'div','');box.id='land-advanced-strategy';
        text(box,'h4','Advanced land mission · manual decisions');
        text(box,'p','Reported node items: '+landRoute.targets.map(t=>t.name+' (#'+t.item+')').join(' / ')+'. Select the matching live node; these are gathered item identities, not fixed quantity quotas.');
        text(box,'p','Bronze '+landRoute.bronze+' · Silver '+landRoute.silver+' · Gold '+landRoute.gold+' · '+landRoute.time+' seconds.');
        if(landRoute.predecessor!==null)text(box,'p','Sequential stage: earn Gold on mission #'+landRoute.predecessor+' and confirm this stage is available. Prepare live GP before accepting.');
        const reach=landRoute.action===42060;
        if(landRoute.output)text(box,'p','Reduce the named input via Stellar Reduction into '+landRoute.output.quantity+' × '+landRoute.output.name+' (#'+landRoute.output.item+'). Check actual output and score independently; do not count inputs as outputs. Leave time for reduction.');
        text(box,'p',reach?(landRoute.kind==='chains'?'Only successful chains are scored here. ':landRoute.kind==='boons'?'Only boon events are scored here. ':'Chains and boons both score here. ')+(landRoute.kind==='chains'?'Prioritize reliable gathers; boon chance does not contribute directly to this objective. ':'Choose a node with reliable gather and boon chances. ')+'Disable quick gathering. Use Greater Reach when lit (reported chain milestones 4, 8, 12, 16); it restores 200 GP and up to four random attempts. Community reports availability may persist past the milestone; trust the live button. Avoid yield buffs for event scoring.':'Check each listed collectable and the actual appraisal preview. Collector’s Stellar Standard has two source uses; use on a worthwhile Brazen or Meticulous appraisal. Preserve integrity for Collect, then inspect actual score. No in-game score conversion has been verified by this project; if a reported score band is shown below, compare it against the live score.');
        const field=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=1;l.append(e);return e;};
        const flag=label=>{const l=text(box,'label',label),e=document.createElement('input');e.type='checkbox';l.append(e);return e;};
        const fields={score:field('Land displayed score',Number.MAX_SAFE_INTEGER),seconds:field('Land seconds remaining',landRoute.time),gp:field('Land live GP',99999),reserve:field('Land GP reserve',99999),integrity:field('Land remaining node integrity',99)};
        if(reach){fields.chance=field('Land gathering chance (%)',100);fields.boon=field('Land boon chance (%)',100);fields.chain=field('Land current chain',999);}else fields.uses=field('Land duty uses remaining',landRoute.uses);
        if(landRoute.output)fields.outputs=field('Land reduced outputs confirmed',Number.MAX_SAFE_INTEGER);
        const duty=flag('Land duty action is lit'),quick=reach?flag('Land quick gathering active'):null;
        const out=text(box,'p','');out.setAttribute('role','status');
        const calc=()=>{try{const live=Object.fromEntries(Object.entries(fields).map(([k,e])=>[k,e.value]));live.dutyReady=duty.checked;if(quick)live.quick=quick.checked;
          const v=landRoutePlan(m,live);
          out.textContent='Displayed Gold gap: '+v.gap+'. '+(v.quantityGap===null?'':'Reduced output gap: '+v.quantityGap+'. ')+'Spendable GP: '+v.spendable+'. '+(v.targetsMet?'Targets entered as met; confirm completion in game.':v.seconds===0?'No time remaining in this scenario.':v.actions.length?v.actions.map(a=>a.name+' ('+a.cost+' GP; '+(a.affordable?'within reserve':'over budget')+'): '+a.reason).join(' '):'No modeled action fits these live observations; reassess the node.');
        }catch{out.textContent='Enter all current node observations to compare actions.';}};
        for(const e of [...Object.values(fields),duty,quick].filter(Boolean))e.addEventListener('input',calc);calc();
        text(box,'small','Conditional developer advice; community target and action reports, pinned item and mission IDs, official job action costs. No measured Gold route. Sources: '+landRoute.source+' · https://ffxiv.consolegameswiki.com/wiki/'+(reach?'Greater_Reach':'Collector%27s_Stellar_Standard')+' · https://na.finalfantasyxiv.com/crafting_gathering_guide/'+(m.job==='MIN'?'miner':'botanist')+'/');
      }

      const speed=F?fishSpeedModel(m,fisher):null;
      if(speed){
        const box=text(details,'div','');box.id='fisher-speed-strategy';
        text(box,'h4','Fisher speed mission · manual Gold route');
        text(box,'p','Prepare '+speed.supply.count+' × '+speed.bait+' (bait item #'+speed.supply.item+') · '+speed.targets.map(t=>t.quantity+' × '+t.name+' (#'+t.item+')').join(' + ')+'. Reported patch '+speed.patch+'; source spot #'+speed.spot+'.');
        text(box,'p','Gold: at least '+speedClock(speed.goldRemaining)+' remaining (finish within '+speedClock(speed.goldElapsed)+'). Silver: at least '+speedClock(speed.silverRemaining)+' remaining (finish within '+speedClock(speed.silverElapsed)+'). Leave time to confirm completion in game.');
        const steps=text(box,'ol','');for(const step of speed.steps)text(steps,'li',step);
        text(box,'p','Community-reported route, not an in-game validation or guaranteed result. GP costs are base costs, not minimum stat requirements; verify unlocked actions, observed catches and the live mission timer. Lures cost 10/20/30 GP for successive uses on a cast. Ordinary Hook is appropriate without Patience; if already active, confirm the correct hookset. No measured Chum window or fixed timing macro is implied.');
        text(box,'small','Sources consulted 2026-12-15: '+speed.sources.join(' · ')+' · Official job guide: https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/');
      }
      const decision=F?fishMissionDecision(m,fisher):null;
      if(decision){
        const box=text(details,'div','');box.id='fisher-mission-decision';
        text(box,'h4','Fisher mission-specific decisions');
        text(box,'p','Prepare '+decision.bait.count+' × '+decision.bait.name+' (bait item #'+decision.bait.item+'). Source spot #'+decision.spot+'.'+(decision.multihookUses?' Reported Multihook uses: '+decision.multihookUses+'.':''));
        if(decision.targets.length)text(box,'p','Target: '+decision.targets.map(t=>t.quantity+' × '+t.name).join(' + ')+'.');
        if(decision.quantity!==null)text(box,'p','Target quantity: '+decision.quantity+' fish.');
        if(decision.deadline)text(box,'p','Gold: '+speedClock(decision.deadline.goldRemaining)+' remaining (finish within '+speedClock(decision.deadline.goldElapsed)+'). Silver: '+speedClock(decision.deadline.silverRemaining)+' remaining.');
        else text(box,'p','Gold displayed score: '+decision.goldScore.toLocaleString('en-US')+'; Silver: '+decision.silverScore.toLocaleString('en-US')+'.');
        const steps=text(box,'ol','');for(const step of decision.steps)text(steps,'li',step);
        if(decision.scoreMode){
          const panel=text(box,'div','');panel.id='fisher-observed-catch-plan';
          text(panel,'h5','One-catch score scenario');
          text(panel,'p',decision.scoreMode==='best'?'Use the live best individual score, not a sum.':'Use the live accumulated score.');
          const field=(label,max)=>{const l=text(panel,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=1;l.append(e);return e;};
          const score=field('Current displayed score',Number.MAX_SAFE_INTEGER),bait=field('Remaining bait before next cast',decision.bait.count),contribution=field('Scenario catch score',Number.MAX_SAFE_INTEGER);
          const out=text(panel,'p','');out.setAttribute('role','status');
          const calc=()=>{try{const v=fishObservedCatchPlan(m,fisher,score.value,bait.value,contribution.value);
            out.textContent='Current Gold gap: '+v.currentGap+'. '+(v.projected===null?'No bait entered as remaining for a new cast.':'Scenario score: '+v.projected+'. Scenario Gold gap: '+v.projectedGap+'.')+' Arithmetic only; no catch or Gold prediction.';
          }catch{out.textContent='Enter observed score, remaining bait and a hypothetical whole catch score.';}};
          for(const e of [score,bait,contribution])e.addEventListener('input',calc);calc();
        }
        if(decision.variety){
          const selected=decision.variety.pool.map(p=>{const l=text(box,'label',p.name+' (item '+p.item+')'),e=document.createElement('input');e.type='checkbox';l.append(e);return [p.item,e];});
          const field=(label,max,value)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=1;e.value=value;l.append(e);return e;};
          const bait=field('Variety bait remaining',decision.bait.count,String(decision.bait.count)),score=field('Variety displayed score',Number.MAX_SAFE_INTEGER,'0');
          const out=text(box,'p','');out.setAttribute('role','status');
          const calc=()=>{try{const v=fishLimitedVarietyPlan(m,fisher,selected.filter(([,e])=>e.checked).map(([id])=>id),bait.value,score.value);
            out.textContent='Missing species: '+(v.missing.map(p=>p.name).join(', ')||'none')+'. Minimum variety gap: '+v.minimumGap+'. Displayed Gold score gap: '+v.goldGap+'. Bait remaining: '+v.remainingBait+'. '+(v.allSpeciesSeen&&v.goldGap?'All listed species seen; inspect live scoring.':v.remainingBait===0&&v.goldGap?'No bait entered as remaining; check live completion.':'Confirm live mission status.');
          }catch{out.textContent='Enter valid whole bait and score values.';}};
          for(const [,e] of selected)e.addEventListener('change',calc);for(const e of [bait,score])e.addEventListener('input',calc);calc();
        }
        text(box,'p','Conditional community strategy, not a tested Gold guarantee. Confirm unlocked actions, bait, actual GP and duty uses, live score and catch identity. Lure uses cost 10/20/30 GP during a cast; no verified Chum timing. Do not assume a fixed multihook yield or use ordinary Hook during Patience without checking hookset eligibility.');
        text(box,'small','Sources accessed 2026-12-15: '+decision.sources.join(' · ')+' · Official Fisher guide: https://na.finalfantasyxiv.com/crafting_gathering_guide/fisher/ · Pinned bait chain: WKSMissionSupplyItem → WKSItemInfo → Item.');
      }

      const conditional=F?fusingwayModel(m,fisher):null;
      if(conditional){
        const box=text(details,'div','');box.id='fisher-conditional-fusingway';
        text(box,'h4','Fusingway Flow: conditional catch-count and deadline aid');
        text(box,'p','After mission #1002, verify Fused Larva (item #47699), the live objective of 21 eligible fish and the 360-second timer. The fishing pool is disputed: source spots #10149 and #10152 share this place, and community reports do not resolve the exact assignment.');
        text(box,'p','Count eligible catches rather than distinct species or fish size. Consider Double Hook or Triple Hook only on a live-confirmed eligible target when GP and action eligibility permit; ordinary Hook may be enough near the quota. No verified species ranking, yield or bite window. Community wiki revision 1053848 reports Silver at 45 seconds and Gold at 90 seconds remaining; the pinned raw thresholds agree numerically under the tenths-of-seconds interpretation. Confirm the actual live timer and medal rules before relying on these cutoffs.');
        const field=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=1;l.append(e);return e;};
        const n=field('Fusingway eligible catches confirmed',Number.MAX_SAFE_INTEGER),sec=field('Fusingway seconds remaining',360);
        const out=text(box,'p','');out.setAttribute('role','status');
        const calc=()=>{try{const v=fusingwayProgress(m,fisher,n.value,sec.value);out.textContent='Catch gap: '+v.gap+'. Seconds remaining: '+v.seconds+'. '+(v.seconds===0?'No time remaining. ':v.gap===0?'Quota entered as met; verify live result. ':'Quota not met; no medal prediction. ')+'Reported deadline margins: Gold '+v.goldMargin+' s; Silver '+v.silverMargin+' s. '+(v.seconds>0&&v.gap===0&&v.goldMargin>=0?'Reported Gold time condition met if live rules match.':v.seconds>0&&v.gap===0&&v.silverMargin>=0?'Reported Silver time condition met if live rules match.':v.goldMargin<0?'Reported Gold cutoff has passed if live rules match.':'No completion guarantee.');}catch{out.textContent='Enter observed whole catches and seconds (0–360).';}};
        n.addEventListener('input',calc);sec.addEventListener('input',calc);calc();
        text(box,'small','Pinned mission #1003, objective #707, supply chain 508 / 1106 / 47699; prior source reconciliation retained. Partial count and reported deadline aid, not an exact fishing-pool model. Community source: https://ffxiv.consolegameswiki.com/mediawiki/index.php?title=EX%2B:_Fusingway_Flow_Distribution_Survey&oldid=1053848');
      }
      const localized=F?fisherLocalizedModel(m,fisher):null;
      if(localized){
        const box=text(details,'div','');box.id='fisher-localized-report';
        text(box,'h4',localized.title);
        for(const step of localized.steps)text(box,'p',step);
        if(localized.evaluated)text(box,'p','Pinned evaluated collectables: '+localized.evaluated.map(x=>x.name+' (item #'+x.id+')').join(' / ')+'. Attribute isolated catch observations separately by exact species and rating. The evaluated list does not settle bait, pool or numerical scoring.');
        if(m.id!==1003){
          const field=(label,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=1;l.append(e);return e;};
          const n=field(m.id===464?'Reported route: confirmed Prismatic Fish':'Reported route: displayed score',Number.MAX_SAFE_INTEGER),sec=field('Reported route: seconds remaining',localized.time);
          const out=text(box,'p','');out.setAttribute('role','status');
          const calc=()=>{try{const v=fisherLocalizedProgress(m,fisher,n.value,sec.value);
            out.textContent=m.id===464?'Catch gap: '+v.gap+'. Competing reported Gold margins: '+v.mainGoldMargin+' s (main table), '+v.historyGoldMargin+' s (history); Silver margin: '+v.silverMargin+' s. '+(v.gap?'Quota not met. ':'')+(v.seconds===0?'No time remaining. ':'')+'Verify live medal; no prediction.':'Displayed Gold gap: '+v.goldGap+'; Silver gap: '+v.silverGap+'; seconds remaining: '+v.seconds+'. '+(v.seconds===0?'No time remaining. ':'')+'Historical score examples are not predictions.';
          }catch{out.textContent='Enter observed whole values and valid seconds.';}};
          n.addEventListener('input',calc);sec.addEventListener('input',calc);calc();
        }
        if(localized.evaluated)itemObservationPanel(details,m,'fish',localized);
        text(box,'small','Historical community reports: '+localized.sources.join(' · '));
      }
      const sequence=F?fishSequenceModel(m,fisher):null;
      if(sequence){
        const box=text(details,'div','');box.id='fisher-sequence-strategy';
        text(box,'h4',sequence.kind==='delivery'?'Fisher critical delivery route':[455,466,469,477,480,482,977,978,983,984,994,1323,1653].includes(m.id)?'Fisher mission route':'Fisher sequential / relic route');
        text(box,'p','Prepare '+sequence.baits.map(b=>b.count+' × '+b.name+' (item #'+b.item+')').join(' + ')+'. Source spot #'+sequence.spot+'.');
        text(box,'p','Pool: '+sequence.pool.map(p=>p.name).join(', ')+'.');
        if(sequence.targets.length)text(box,'p','Target: '+sequence.targets.map(t=>t.quantity+' × '+t.name).join(' + ')+'.');
        if(sequence.requiredQuantity!==null)text(box,'p','Required fish: '+sequence.requiredQuantity+' (any eligible catch; verify live count).');
        if(sequence.deadline)text(box,'p','Reported Gold: finish within '+speedClock(sequence.deadline.goldElapsed)+' ('+speedClock(sequence.deadline.goldRemaining)+' remaining).');
        else if(sequence.gold!==null)text(box,'p','Gold displayed score: '+sequence.gold.toLocaleString('en-US')+'.');
        else text(box,'p','Critical mission: complete catch and delivery; no source Gold threshold.');
        if(sequence.kind==='delivery'){renderRedAlertNavigation(document,text,box,m,fisher);text(box,'p','Earlier Fisher route observations below are historical; use the confirmed active variant and live collection marker, particularly if coordinates differ.');}
        const steps=text(box,'ol','');for(const step of sequence.steps)text(steps,'li',step);
        const field=(label,max,value)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=1;e.value=value;l.append(e);return e;};
        const limited=sequence.kind==='limited variety';
        const selected=(sequence.kind==='variety'||limited)?sequence.pool.map(p=>{const l=text(box,'label',p.name+' (item '+p.item+')'),e=document.createElement('input');e.type='checkbox';l.append(e);return [p.item,e];}):[];
        const n=selected.length?null:field(sequence.targets.length||sequence.kind==='quantity'?'Target catches confirmed':'Current displayed score',Number.MAX_SAFE_INTEGER,'0');
        const limitedScore=limited?field('Sequential displayed score',Number.MAX_SAFE_INTEGER,''):null;
        const limitedBait=limited?sequence.baits.map(b=>field('Remaining '+b.name,b.count,'')):[];
        const sec=field('Mission seconds remaining',sequence.time,String(sequence.time));
        const delivery=sequence.kind==='delivery'?document.createElement('input'):null;
        if(delivery){delivery.type='checkbox';text(box,'label','Delivery confirmed in game').append(delivery);}
        const out=text(box,'p','');out.setAttribute('role','status');
        const calc=()=>{try{
          const caught=selected.filter(([,e])=>e.checked).map(([id])=>id);
          const v=fishSequenceProgress(m,fisher,limited?{caught,score:limitedScore.value,bait:limitedBait.map(e=>e.value)}:selected.length?caught:n.value,sec.value,delivery?.checked??false);
          if(limited){out.textContent='Missing species: '+(v.missing.map(p=>p.name).join(', ')||'none')+'. Minimum variety gap: '+v.gap+'. Displayed Gold score gap: '+v.goldGap+'. Remaining bait: '+v.bait.join(' / ')+'. Seconds remaining: '+v.seconds+'.';return;}
          out.textContent=(selected.length?'Missing species: '+(v.missing.map(p=>p.name).join(', ')||'none')+'. Variety gap: ':sequence.targets.length||sequence.kind==='quantity'?'Target catch gap: ':'Displayed score gap: ')+v.gap+'. '+(Object.hasOwn(v,'goldTimeRemaining')?(v.goldTimeRemaining<0?'Reported Gold time cutoff has passed.':'Seconds until reported Gold cutoff: '+v.goldTimeRemaining+'.'):sequence.kind==='delivery'?(v.deliveryPending?'Delivery still pending.':'Delivery entered as confirmed; verify in-game completion.'):'Seconds remaining: '+v.seconds+'.');
        }catch{out.textContent=limited?'Enter observed score and remaining counts for both baits.':'Enter valid observations; confirm the catch quota before delivery.';}};
        for(const [,e] of selected)e.addEventListener('change',calc);for(const e of [n,sec,delivery,limitedScore,...limitedBait])if(e)e.addEventListener('input',calc);calc();
        text(box,'small','Community observations and conditional manual advice, not a tested Gold route. '+(m.id===1698?'Route reviewed 2026-12-15. Auxesian Core record checked 2026-12-18: ':'Sources accessed 2026-12-15: ')+sequence.sources.join(' · ')+' · Pinned supply chain: WKSMissionSupplyItem → WKSItemInfo → Item.');
      }
      for(const o of m.objectives){
        text(details,'h4','Objective '+(o.slot+1)+' · Source #'+o.todo);
        if(o.text)text(details,'p',o.text);
        const guide=guidance(o,m.job);
        text(details,'p','Objective type (inferred from source text): '+guide.kind);
        text(details,'p','Suggested play (not a tested Gold rotation): '+guide.advice);
        if(o.items.length)text(details,'p','Before spending GP, check objective '+(o.slot+1)+' remaining quantities for '+o.items.map(i=>g.enrichment.items[i.item]+' (ID '+i.item+')').join(', ')+'. '+(m.job==='FSH'?'Confirm the exact target fish, bait and current spot in game; a matching source pool is not a bite guarantee.':'Match the node item and actual remaining attempts; do not spend yield GP on a different objective item.')+(m.objectives.length>1?' Reserve time for the other listed objectives.':''));
        if(guide.calculator)calculator(details,m.job,m,o);
        for(const i of o.items)text(details,'p','Required quantity (source): '+i.quantity+' · '+g.enrichment.items[i.item]+' · Game item ID '+i.item);
        for(const [k,label] of [['BronzeScore','Bronze score'],['RequiredFishVariety','Fish variety'],['RequiredFishQuantity','Fish quantity'],['TemporaryAction','Temporary action ID'],['TemporaryActionCount','Temporary action count']])if(o.raw[k])text(details,'p',label+': '+o.raw[k]);
      }
      const budget=budgetPanel(details,m);
      const fishModel=F?fishScoreModel(m,fisher):null;if(fishModel)fishScoreCalculator(details,m,fishModel,budget);
      const ladder=scoreLadder(m);
      if(ladder.silver||ladder.gold){
        text(details,'p','Source score ladder: objective Bronze values '+ladder.bronze.map(b=>'#'+(b.slot+1)+': '+b.score).join(', ')+' (sum '+ladder.bronzeSum+') · Silver threshold '+ladder.silver+' · Gold threshold '+ladder.gold+'.'+(ladder.bronzeSum<ladder.silver?' Objective source values alone do not reach the Silver threshold; how those values relate to actual scoring is not established.':''));
      }else text(details,'p','Source score ladder: no Silver or Gold thresholds in the source data; objective Bronze values '+ladder.bronze.map(b=>'#'+(b.slot+1)+': '+b.score).join(', ')+'.');
      const observed=observedScoreModel(m);
      if(observed)observedCalculator(details,m,observed);
      const indexed=indexedScoreModel(m);if(indexed)indexedScoreCalculator(details,m,indexed);
      if(['MIN','BTN'].includes(m.job)&&m.gold>0&&m.objectives.length===1&&['chains','boons','chains and boons','chains or boons'].includes(objectiveKind(m.objectives[0],m.job))){chainBoonCalculator(details,m);chainObservationCalculator(details,m);}
      const collect=observedCollectModel(m),reduction=observedReductionModel(m);
      if(collect)otherScoreCalculator(details,m,collect,false);
      if(['MIN','BTN'].includes(m.job)&&m.gold>0&&m.objectives.length===1&&objectiveKind(m.objectives[0],m.job)==='collectability')collectAppraisalCalculator(details,m);
      const mixed=mixedLandModel(m);if(mixed)mixedLandCalculator(details,m,mixed);
      if(reduction)otherScoreCalculator(details,m,reduction,true);
      const reductionDecision=reductionDecisionModel(m);if(reductionDecision)reductionDecisionCalculator(details,m,reductionDecision);
      const progress=missionProgressModel(m);if(progress)progressCalculator(details,m,progress);
      const actions=F?fishActionModel(m,fisher):null;
      if(actions){
        text(details,'h4','Fisher mission-specific action observations');
        text(details,'p','Exact source pool #'+actions.spot+'. Supplied bait: '+actions.bait+'. Community observations, not verified catch probabilities. Reported hook quantities depend on gathering rating; unknown Identical Cast does not mean possible or restricted.');
        for(const f of actions.fish)text(details,'p',f.name+' (item '+f.item+'): Identical Cast '+f.identicalCast+'; Double Hook reported count '+(f.doubleHook??'unknown')+'; Triple Hook reported count '+(f.tripleHook??'unknown')+'.');
        if(actions.intuition){const x=actions.intuition,n=id=>actions.fish.find(f=>f.item===id).name;
          text(details,'p','Reported Fisher’s Intuition for '+n(x.target)+' (item '+x.target+'): catch '+x.quantity+' × '+n(x.prerequisite)+' (item '+x.prerequisite+'); duration '+x.seconds/60+' minutes. Check the live buff. The sheet labels bait Bloodied Bait; the mission page lists Blooded Baitball. No alternate bait, multihook trigger behavior, refresh rule or bite guarantee established.');
        }
        if(actions.sizeNote!==null)text(details,'p','The Inverted Brindlebass row (item '+actions.sizeNote+') reports size in ilms × 100. Largest fish is scored; do not add points across catches or assume the formula applies to every fish.');
        text(details,'small',actions.evidence+'; retrieved 2026-12-14.');
      }
      const landMaster=landMasterStages(m,0);
      if(landMaster){
        const box=text(details,'div','');text(box,'h4','Master mission score objectives (Miner / Botanist)');
        text(box,'p','Initial time: '+landMaster.initialSeconds+' seconds. First objective: '+landMaster.stages[0].threshold+' points. Second objective: '+landMaster.stages[1].threshold+' points. Complete after the first or continue; no Gold threshold or Mastery Point conversion.');
        text(box,'p','Source duty-action ID: '+landMaster.sourceActionId+'; initial source uses: '+landMaster.sourceInitialUses+'.');
        for(const [i,s] of landMaster.stages.entries()){
          const v=s.reportedBonus;text(box,'p','Objective '+(i+1)+' community-reported bonus: +'+v.seconds+' seconds, +'+v.gp+' GP, +'+v.dutyUses+' duty-action uses, score multiplier '+v.multiplierAfter+'×.');
        }
        if(landMaster.sourceActionId===42060){
          text(box,'p','Greater Reach: check availability at chains 4, 8, 12 and 16; restores 200 GP and randomly restores up to four attempts or integrity. Disable quick gathering to use it. Check the live action icon: community reports that an earned use can remain available past the listed chain. '+(m.id===1619||m.id===1647?'Prioritize item yield and remaining attempts.':'Prioritize successful chains and Gatherer’s Boon rather than assuming extra item yield is extra score.'));
        }else{
          text(box,'p','Collector’s Stellar Standard: maximizes the next Brazen collectability increase and increases the next Meticulous integrity-preservation chance by 40 percentage points according to the action description. Check live buff and uses; choose based on remaining integrity and collectability.');
          text(box,'p','June 12, 2026 hotfix changed Ecological Research target scores and item scoring. Older wiki pages list a conflicting 500-point minimum; this tracker uses the pinned 2500/6250 objectives. Confirm live thresholds before relying on the gaps.');
        }
        const min=m.job==='MIN',geological=m.id===1619||m.id===1647,botanical=m.id===1620||m.id===1648;
        const common=min?'Tortoisepine Amber':'Cerulift Log';
        if(geological)text(box,'p','Community target: '+common+'. Check actual success chance and attempts. For quantity, compare '+(min?"King’s Yield II":"Blessed Harvest II")+' (500 GP, +2 each successful attempt) with '+(min?'Bountiful Yield II':'Bountiful Harvest II')+' (100 GP, +1–3 on the next attempt). Spend on nodes with enough remaining attempts; avoid spending yield GP when success chance is low.');
        else if(botanical)text(box,'p','Community target: '+common+'. Protect the chain first with '+(min?'Sharp Vision II':'Field Mastery II')+' (100 GP, +15 percentage points where eligible); consider '+(min?"Mountaineer’s Gift II":"Pioneer’s Gift II")+' (100 GP, +30 percentage points to nonzero Boon chance). Do not assume a yield buff increases chain score. Reassess after each milestone.');
        else text(box,'p','Community targets: '+common+' and '+(min?'Tortoisepine Aethersand':'Cerulift Root')+'. Compare live score gain from ordinary gathers and collectables; favor the better observed gain for comparable time. Save integrity for Collect, consider Scrutiny (200 GP) only if its preview improves the next appraisal, and check Collector’s Stellar Standard before Brazen or Meticulous.');
        text(box,'small','Community target reference: https://ffxiv.consolegameswiki.com/wiki/Master:_Auxesia_'+(geological?'Geological':botanical?'Botanical':'Ecological')+'_Research_('+(min?'Miner':'Botanist')+') · Official action guide: https://na.finalfantasyxiv.com/crafting_gathering_guide/'+(min?'miner':'botanist')+'/');
        if(landMaster.evaluationObjectives)text(box,'p','Pinned evaluated items by objective: '+landMaster.evaluationObjectives.map(o=>'#'+o.todo+' (group '+o.group+'): '+o.items.map(x=>x.name+' #'+x.id).join(' / ')).join('; ')+'. Confirm the current objective and item before attributing a score change. Never transfer observed score rates, recovery or availability across stages.');
        text(box,'p','Use the displayed score, not raw item counts. Confirm live milestones and available GP; no automatic bonus, score, time, GP-cap or duty-action interaction calculation.');
        const label=text(box,'label','Master current displayed score'),score=document.createElement('input');score.type='number';score.min=0;score.max=Number.MAX_SAFE_INTEGER;score.step=1;label.append(score);
        const out=text(box,'p','Enter the actual displayed mission score.');out.setAttribute('role','status');
        score.addEventListener('input',()=>{try{
          const v=landMasterStages(m,score.value);
          out.textContent='Gap to first objective: '+v.stages[0].gap+' points. Gap to second objective: '+v.stages[1].gap+' points. '+(v.next===null?'Both score thresholds reached; confirm live mission state.':v.canComplete?'First threshold reached; choose whether to complete or continue.':'First threshold not yet reached.');
        }catch{out.textContent='Enter a valid nonnegative whole score.';}});
        text(box,'h5','Compare an observed score gain');
        text(box,'p','Enter the displayed score before your most recent comparable gathering batch. Both readings must be within the same objective stage. The result is a conditional repeat count at that observed gain, not an item score, rotation, time estimate or guarantee. Re-measure after each milestone or change of actions.');
        const priorLabel=text(box,'label','Displayed score before observed batch'),prior=document.createElement('input');prior.type='number';prior.min=0;prior.max=Number.MAX_SAFE_INTEGER;prior.step=1;priorLabel.append(prior);
        const estimate=text(box,'p','Enter two actual score readings.');estimate.setAttribute('role','status');
        const updateEstimate=()=>{try{
          const p=landMasterObservedPlan(m,prior.value,score.value);
          estimate.textContent=p.next===null?'Both objectives reached; no repeat estimate needed.':'Observed gain: '+p.gain+' points. At the same gain, '+p.repeats+' more comparable batches to objective '+p.next+'. Stop and re-measure when the stage changes.';
        }catch{estimate.textContent='Enter valid increasing whole scores from the same objective stage.';}};
        prior.addEventListener('input',updateEstimate);score.addEventListener('input',updateEstimate);
        if(landMaster.evaluationObjectives)itemObservationPanel(details,m,'land',landMaster);
        text(box,'small','Sources: Patch 7.51; pinned WKSMissionToDo and WKSMissionToDoRecover.csv (44948e4c); ff14.huijiwiki.com mission table #'+m.id+'; community action pages Greater Reach and Collector’s Stellar Standard. Checked 2026-12-14. Community data interpretation, not in-game validation.');
      }
      const master=F?fishMasterModel(m,fisher):null;
      if(master){
        const box=text(details,'div','');text(box,'h4','Master mission completion score (community corroboration)');
        if(m.id===1676)text(box,'p','Ecosystem Survey: enable Collect. Community reports Stellar Hookset cancels Inefficient Hooking and improves caught-fish rating; use it when the live duty icon is ready, particularly while Patience is active. For a large Botanitrout intended for mooching, use the live Mooch action before Chum, Surface Slap, Identical Cast, Prize Catch or Big-game Fishing, which can cancel that opportunity. Check score after each collectable; no fixed collectability-to-score formula. Source: https://ffxiv.consolegameswiki.com/wiki/Stellar_Hookset.');
        text(box,'p','Reported minimum completion score: '+master.minimum+' (matches first source objective). This is not a Gold medal threshold or a Mastery Point conversion. Higher displayed scores affect mastery rewards; the conversion is not established. Check live mission completion.');
        const label=text(box,'label','Master current displayed score'),score=document.createElement('input');score.type='number';score.min=0;score.max=Number.MAX_SAFE_INTEGER;score.step=1;label.append(score);
        const out=text(box,'p','Enter the actual displayed mission score.');out.setAttribute('role','status');
        const baitModel=fishMasterBaitModel(m,fisher);
        if(baitModel){
          text(box,'h5','Master Fisher: bait and reported score observations');
          text(box,'p','Initial supplies reported: 999 '+baitModel.normal+' and '+baitModel.initial+' '+baitModel.refined+'. '+baitModel.strategy);
          for(const f of baitModel.fish)text(box,'p',f.name+' (item '+f.item+'): refined bait '+(f.refinedObservation===null?'blank / unknown':f.refinedObservation==='-'?'sheet dash / no positive observation':f.refinedObservation+' seconds (reported, not guaranteed)')+'; score observations '+(f.scoreObservation??'unknown')+'.');
          text(box,'p','Score observations are not a conversion, guaranteed score, collectability tier or prediction of milestone multipliers. Check actual bait and score in game.');
          text(box,'small','Fisherman’s Horizon Auxesia, Sprouting Cisterns B5:O29; mission wiki revision '+master.revision+'; read 2026-12-14.');
        }
        const stage=fishMasterStages(m,fisher,0);
        const stageOut=text(box,'p','');stageOut.setAttribute('role','status');
        if(stage){
          text(box,'p','Patch 7.51: after the first objective you can finish or continue to the second. Milestones can extend time, increase score multiplier, restore GP and grant duty-action uses. Exact reward conversion is unknown.');
          text(box,'p','Second objective: '+stage.stages[1].threshold+' points (pinned source'+(m.id===1676?', also community corroboration':'; not independently observed')+').');
          for(const [i,s] of stage.stages.entries()){
            if(s.reportedBonus){const v=s.reportedBonus;text(box,'p','Objective '+(i+1)+' community-reported bonus: +'+v.seconds+' seconds, +'+v.gp+' GP, +'+v.dutyUses+' duty-action use, score multiplier '+v.multiplierAfter+'×. Confirm live values; no retroactive score or GP-cap calculation.');}
            else text(box,'p','Objective '+(i+1)+' raw recovery row #'+s.rawRecoveryId+': Unknown0/1/2 = '+s.rawRecovery.join('/')+'; next objective Unknown18 = '+s.rawMultiplierAfter+'. Not verified gameplay amounts.');
          }
          text(box,'small','Sources: official Patch 7.51 notes; pinned WKSMissionToDo and WKSMissionToDoRecover.csv (44948e4c); #1676 community mission table at ff14.huijiwiki.com, mission ID 1676. Checked 2026-12-14.');
        }
        score.addEventListener('input',()=>{try{const v=fishMasterPlan(m,fisher,score.value);out.textContent='Gap to reported minimum completion score: '+v.gap+' points. '+(v.gap===0?'Confirm completion in game.':'Not a catch or time prediction.');
          const p=fishMasterStages(m,fisher,score.value);stageOut.textContent=p?'Gap to second source objective: '+p.stages[1].gap+' points. '+(p.next===null?'Both score thresholds reached; confirm live mission state.':p.canComplete?'First threshold reached; choose whether to complete or continue.':'First threshold not yet reached.'):'';
        }catch{out.textContent='Enter a valid nonnegative whole score.';stageOut.textContent='';}});
        text(box,'small','Community evidence: Final Fantasy XIV Online Wiki, mission revision '+master.revision+'; exact source pool #'+master.spot+'; checked 2026-12-14.');
      }
      const intuition=F?fishIntuitionModel(m,fisher):null;if(intuition)intuitionCalculator(details,m,intuition);
      for(const p of pace(m))text(details,'p','Required pace (source arithmetic): '+p.quantity+' items ≈ '+p.perMinute+' per minute across the '+m.timeLimitSec+'-second source time limit. Even pacing assumed; not a tested route. Objective '+(p.slot+1)+'.');
      for(const p of itemPace(m).filter(p=>m.objectives.find(o=>o.slot===p.slot).items.length>1))text(details,'p','Objective '+(p.slot+1)+' item pace: '+g.enrichment.items[p.item]+' · '+p.quantity+' items ≈ '+p.perMinute+' per minute over the full mission limit. Not an independently timed phase.');
      const rel=relations(m,rows);
      if(rel.samePlace.length){
        const shown=rel.samePlace.slice(0,10);
        text(details,'p','Same source location (PlaceName '+m.placeNameId+' · '+g.enrichment.places[m.placeNameId]+'): '+rel.samePlace.length+' other gathering missions: '+shown.join(', ')+(rel.samePlace.length>shown.length?', +'+(rel.samePlace.length-shown.length)+' more':'')+'. Shared location does not imply a shared in-game node.');
      }
      for(const [item,ids] of rel.sharedItems)if(ids.length)text(details,'p',(g.enrichment.items[item]||'Game item '+item)+' is also required by mission'+(ids.length>1?'s':'')+' '+ids.join(', ')+'.');
      if(m.job==='FSH'&&F){
        const spots=F.byPlace.get(m.placeNameId)||[],pool=F.pool.get(m.placeNameId)||new Set();
        const named=[...pool].filter(i=>Object.hasOwn(fisher.names,i));
        text(details,'p','Source fishing spots at this location: '+(spots.length||'none')+' spot'+(spots.length===1?'':'s')+' ('+(spots.length?'IDs '+spots.map(s=>'#'+s.id).join(', ')+'.':'')+') Fish pool: '+pool.size+' distinct source item IDs, '+named.length+' named in the pinned Item sheet. Identical display names can have different item IDs. The source pool alone does not establish availability conditions, bait or bite windows.');
        for(const s of spots){
          const fish=s.fish.map(i=>fisher.names[i]+' (item '+i+')');
          text(details,'p','Fishing spot #'+s.id+': '+(fish.length?fish.join(' · '):'no fish listed in the source row')+'.');
        }
        const requiredFish=[...new Set(m.objectives.flatMap(o=>o.items.map(i=>i.item)))];
        if(requiredFish.length)text(details,'p','Required fish confirmed present in this location\u2019s source fish pool (source join; no catch-rate claim).');
        for(const target of requiredSpots(m,F))text(details,'p','Objective '+(target.slot+1)+' target: '+target.quantity+' × '+fisher.names[target.item]+' (item '+target.item+') · matching source spot '+target.spots.map(id=>'#'+id).join(', ')+'. Spot IDs are not map coordinates or verified access conditions.');
      }
      if(m.job==='FSH'&&!F&&fisherError)text(details,'p','Fishing spot data unavailable: '+fisherError);
      text(details,'small','Action costs/effects: official level-100 job guides, checked 2026-12-14. Mission labels and advice are inferred; coordinates, unlocks, general Gold scoring formulas, stats and bite windows remain unknown. Mission-specific community score observations are conditional, not live validation. On gathering mission completion, the official 7.3 notes describe refunding GP spent and resetting GP-item recast. No in-mission GP refund is assumed.');
    }
    function searchMission(m){
      const itemIds=m.objectives.flatMap(o=>o.items.map(i=>i.item));
      const pool=m.job==='FSH'&&F?[...(F.pool.get(m.placeNameId)||[])]:[];
      return {value:String(m.id),textContent:m.name+' '+m.job+' '+labels[planets.indexOf(m.planet)],dataset:{
        searchMission:String(m.id),searchLocation:String(m.placeNameId),searchItem:[...new Set([...itemIds,...pool])].join(' '),searchFish:pool.join(' '),
        searchText:[g.enrichment.places[m.placeNameId],...itemIds.map(i=>g.enrichment.items[i]),...pool.map(i=>fisher.names[i])].filter(Boolean).join(' ')}};
    }
    function refresh(){const prior=select.value,profile=root.cosmicProfiles?.active(),mode=$('gather-record-filter').value,q=$('gather-query').value;
      $('gather-filter-note').textContent=root.CosmicSearch.filterNote(mode);
      const found=filter(rows,$('gather-planet').value,$('gather-job').value,'').filter(m=>root.CosmicSearch.recordMatches(mode,profile,m,m.job)&&root.CosmicSearch.match(searchMission(m),q));
      select.replaceChildren();for(const m of found)add(select,m.id,m.name+' · '+m.job+' · '+labels[planets.indexOf(m.planet)]+' · #'+m.id,searchMission(m).dataset);
      if(found.some(m=>String(m.id)===prior))select.value=prior;
      status.textContent=found.length+' matching gathering missions';select.disabled=!found.length;show();
    }
    root.cosmicOpenGather=id=>{
      const m=byId.get(id);if(!m?.craftJob)return false;
      // Avoid replacing an unchanged mission's manual calculator state.
      if(Number(select.value)!==id){
        $('gather-planet').value=m.planet;$('gather-job').value=m.job;$('gather-query').value='mission #'+id;$('gather-record-filter').value='';
        refresh();select.value=String(id);show();
      }
      if(Number(select.value)!==id)return false;
      select.focus();return true;
    };
    for(const id of ['gather-planet','gather-job','gather-query','gather-record-filter'])$(id).addEventListener('input',refresh);
    $('gather-clear-filters').addEventListener('click',()=>{
      for(const id of ['gather-planet','gather-job','gather-query','gather-record-filter'])$(id).value='';
      // refresh retains the selection; show() retains its live inputs when unchanged.
      refresh();
    });
    function refreshSavedStats(){const note=$('gather-saved-stats'),m=byId.get(Number(select.value));if(!note||!m)return;const s=root.cosmicProfiles?.gatherStats(m.job);note.textContent=s?'Saved effective '+m.job+' stats: level '+s.level+' · Gathering '+s.gathering+' · Perception '+s.perception+' · Maximum GP '+s.gp+'. Enter live available GP separately.':root.cosmicProfiles?.active()?'No saved effective '+m.job+' stats. Verify manual inputs in game; enter live available GP separately.':'Guest mode: verify all manual gathering inputs in game.';}
    select.addEventListener('change',show);document.addEventListener('cosmic-profile-change',()=>{displayedMission=null;refresh();});document.addEventListener('cosmic-profile-record',()=>{if($('gather-record-filter').value)refresh();});document.addEventListener('cosmic-gather-stats',()=>{refreshSavedStats();if($('gather-record-filter').value)refresh();});refresh();
  }catch(e){status.textContent='Gathering inventory unavailable: '+e.message;select.disabled=true;details.replaceChildren();}
}
const api={redAlertDeliveryModel,redAlertNavigation,reductionReportedModel,reductionReportedPlan,collectI64Model,collectI64Compare,collectI64ActionMatches,reductionDecisionModel,reductionObservation,reductionScenario,mixedLandModel,mixedObservedBatch,mixedLandDecision,validate,validateFisher,requiredSpots,scoreLadder,pace,itemPace,relations,filter,mount,objectiveKind,guidance,yieldPlans,indexedScoreModel,indexedScorePlan,observedScoreModel,observedScorePlan,marginalChainPlan,chainBoonDecision,chainI63Model,chainEventObservation,chainObservationComparison,chainSequenceSupported,chainSequencePlan,collectAppraisalDecision,observedCollectModel,observedCollectPlan,observedReductionModel,observedReductionPlan,reductionBatchPlan,missionProgressModel,missionProgressPlan,fishScoreModel,fishQuantityPlan,fishRangePlan,fishVarietyPlan,fishLargestPlan,fishActionModel,fishActionComparison,identicalCastStatus,fishIntuitionModel,fishIntuitionPlan,fishMasterModel,fishMasterPlan,fishMasterStages,landMasterStages,landMasterObservedPlan,fishMasterBaitModel,missionBudget,fishTargetComparison,fishPriority,fishHookDecision,landQuantityDecision,landBudget,bestSpend,fishSpeedModel,fishMissionDecision,fishObservedCatchPlan,fishLimitedVarietyPlan,fishSequenceModel,fishSequenceProgress,fusingwayModel,fusingwayProgress,fisherLocalizedModel,fisherLocalizedProgress,fisherCatchObservation,landMasterItemObservation,landRouteModel,landRoutePlan,landDeliveryModel,landDeliveryProgress};
if(typeof module!=='undefined')module.exports=api;else root.CosmicGathering=api;
})(globalThis);
