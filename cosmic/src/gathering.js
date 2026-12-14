/* Source-backed gathering inventory; no automation or stat/medal predictions. */
(function(root){
'use strict';
const planets=['sinus-ardorum','phaenna','oizys','auxesia'],jobs=['MIN','BTN','FSH'];
const labels=['Sinus Ardorum','Phaenna','Oizys','Auxesia'];
const bounds=[544,1039,1369,1699],expected=[[54,54,52],[45,45,45],[30,30,30],[30,30,30]];
const sourceCommit='44948e4cda5846eab0baa9872122a888fcc4f1b1';
const integer=n=>Number.isSafeInteger(n)&&n>=0;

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
         !o.raw||o.raw.WKSMissionText!==o.textId||typeof o.text!=='string'||!Array.isArray(o.items))throw Error('Invalid objective '+m.id);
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
function filter(rows,p='',j='',q=''){
  q=q.trim().toLowerCase();const id=/^(?:mission\s+#?)?(\d+)$/.exec(q);
  return rows.filter(m=>(!p||m.planet===p)&&(!j||m.job===j)&&(!q||(id?String(m.id)===id[1]:m.name.toLowerCase().includes(q))));
}
function mount(document,g,craft){
  const $=id=>document.getElementById(id),text=(parent,tag,value)=>{const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;};
  const add=(select,value,label)=>{const o=text(select,'option',label);o.value=value;};
  const status=$('gather-count'),details=$('gather-details'),select=$('gather-mission');
  try{
    const {byId}=validate(g,craft),rows=[...byId.values()];
    planets.forEach((p,i)=>add($('gather-planet'),p,labels[i]));jobs.forEach((j,i)=>add($('gather-job'),j,['Miner','Botanist','Fisher'][i]));
    function calculator(parent,job){
      const box=text(parent,'div','');text(box,'h4','Compare item-yield actions (level 100, unlocked)');
      text(box,'p','Enter current GP, remaining attempts and your known Bountiful II extra yield per successful attempt. Assumes every attempt succeeds, no active buffs, regeneration, boon, extra attempts, stacking or other bonuses. Does not predict score.');
      const input=(label,min,max)=>{const l=text(box,'label',label),e=document.createElement('input');e.type='number';e.min=min;e.max=max;e.step='1';l.append(e);return e;};
      const gp=input('Current GP',0,99999),attempts=input('Remaining attempts',1,99),bonus=input('Bountiful II extra yield',1,3);
      const out=text(box,'p','Enter all three values.');out.setAttribute('role','status');
      const calc=()=>{try{const v=yieldPlans(gp.value,attempts.value,bonus.value);out.textContent=(job==='MIN'?'Bountiful Yield II':'Bountiful Harvest II')+': '+v.single.extra+' extra items for '+v.single.cost+' GP ('+v.single.uses+' uses). '+(job==='MIN'?"King's Yield II":"Blessed Harvest II")+': '+(v.node?v.node.extra+' extra items for 500 GP.':'not affordable.');}catch{out.textContent='Enter valid whole numbers in all three fields.';}};
      for(const e of [gp,attempts,bonus])e.addEventListener('input',calc);
    }
    function show(){
      details.replaceChildren();const m=byId.get(Number(select.value));if(!m)return;
      text(details,'h3',m.name+' · Mission #'+m.id);
      text(details,'p',labels[planets.indexOf(m.planet)]+' · '+m.job+' · Source level group '+m.levelGroup+(m.special?' · Special mission':'')+(m.craftJob?' · Also requires '+m.craftJob:''));
      text(details,'p','Source time limit: '+(m.timeLimitSec?m.timeLimitSec+' seconds':'0 (not specified)')+' · Silver score: '+(m.silver||'0 (not specified)')+' · Gold score: '+(m.gold||'0 (not specified)'));
      if(m.previousMission!==null)text(details,'p','Source predecessor: #'+m.previousMission+' '+byId.get(m.previousMission).name);
      text(details,'p','Source location: '+g.enrichment.places[m.placeNameId]+' · PlaceName ID '+m.placeNameId+' (coordinates not verified).');
      for(const o of m.objectives){
        text(details,'h4','Objective '+(o.slot+1)+' · Source #'+o.todo);
        if(o.text)text(details,'p',o.text);
        const guide=guidance(o,m.job);
        text(details,'p','Objective type (inferred from source text): '+guide.kind);
        text(details,'p','Suggested play (not a tested Gold rotation): '+guide.advice);
        if(guide.calculator)calculator(details,m.job);
        for(const i of o.items)text(details,'p','Required quantity (source): '+i.quantity+' · '+g.enrichment.items[i.item]+' · Game item ID '+i.item);
        for(const [k,label] of [['BronzeScore','Bronze score'],['RequiredFishVariety','Fish variety'],['RequiredFishQuantity','Fish quantity'],['TemporaryAction','Temporary action ID'],['TemporaryActionCount','Temporary action count']])if(o.raw[k])text(details,'p',label+': '+o.raw[k]);
      }
      text(details,'small','Action costs/effects: official level-100 job guides, checked 2026-12-14. Mission labels and advice are inferred; coordinates, unlocks, Gold scoring formulas, stats and bite windows remain unknown. On gathering mission completion, the official 7.3 notes describe refunding GP spent and resetting GP-item recast. No in-mission GP refund is assumed.');
    }
    function refresh(){const prior=select.value,found=filter(rows,$('gather-planet').value,$('gather-job').value,$('gather-query').value);
      select.replaceChildren();for(const m of found)add(select,m.id,m.name+' · '+m.job+' · '+labels[planets.indexOf(m.planet)]+' · #'+m.id);
      if(found.some(m=>String(m.id)===prior))select.value=prior;
      status.textContent=found.length+' matching gathering missions';select.disabled=!found.length;show();
    }
    for(const id of ['gather-planet','gather-job','gather-query'])$(id).addEventListener('input',refresh);
    select.addEventListener('change',show);refresh();
  }catch(e){status.textContent='Gathering inventory unavailable: '+e.message;select.disabled=true;details.replaceChildren();}
}
const api={validate,filter,mount,objectiveKind,guidance,yieldPlans};
if(typeof module!=='undefined')module.exports=api;else root.CosmicGathering=api;
})(globalThis);
