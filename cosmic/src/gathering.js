/* Source-backed gathering inventory; no automation or stat/medal predictions. */
(function(root){
'use strict';
const planets=['sinus-ardorum','phaenna','oizys','auxesia'],jobs=['MIN','BTN','FSH'];
const labels=['Sinus Ardorum','Phaenna','Oizys','Auxesia'];
const bounds=[544,1039,1369,1699],expected=[[54,54,52],[45,45,45],[30,30,30],[30,30,30]];
const sourceCommit='44948e4cda5846eab0baa9872122a888fcc4f1b1';
const integer=n=>Number.isSafeInteger(n)&&n>=0;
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
    function show(){
      details.replaceChildren();const m=byId.get(Number(select.value));if(!m)return;
      text(details,'h3',m.name+' · Mission #'+m.id);
      text(details,'p',labels[planets.indexOf(m.planet)]+' · '+m.job+' · Source level group '+m.levelGroup+(m.special?' · Special mission':'')+(m.craftJob?' · Also requires '+m.craftJob:''));
      text(details,'p','Source time limit: '+(m.timeLimitSec?m.timeLimitSec+' seconds':'0 (not specified)')+' · Silver score: '+(m.silver||'0 (not specified)')+' · Gold score: '+(m.gold||'0 (not specified)'));
      if(m.previousMission!==null)text(details,'p','Source predecessor: #'+m.previousMission+' '+byId.get(m.previousMission).name);
      text(details,'p','Source place name ID: '+m.placeNameId+' (coordinates not verified).');
      for(const o of m.objectives){
        text(details,'h4','Objective '+(o.slot+1)+' · Source #'+o.todo);
        if(o.text)text(details,'p',o.text);
        for(const i of o.items)text(details,'p','Required quantity (source): '+i.quantity+' · Game item ID '+i.item);
        for(const [k,label] of [['BronzeScore','Bronze score'],['RequiredFishVariety','Fish variety'],['RequiredFishQuantity','Fish quantity'],['TemporaryAction','Temporary action ID'],['TemporaryActionCount','Temporary action count']])if(o.raw[k])text(details,'p',label+': '+o.raw[k]);
      }
      text(details,'small','Source fields are not a complete Gold strategy. Item names, locations, fishing windows, unlocks, stat thresholds and gameplay mechanics remain to be validated.');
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
const api={validate,filter,mount};
if(typeof module!=='undefined')module.exports=api;else root.CosmicGathering=api;
})(globalThis);
