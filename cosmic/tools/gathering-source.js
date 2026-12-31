'use strict';
// Reproduce from the English CSVs at the exact upstream commit. No network calls.
const SOURCE={repository:'https://github.com/xivapi/ffxiv-datamining',commit:'44948e4cda5846eab0baa9872122a888fcc4f1b1',sheets:{"WKSMissionUnit":"93020b56aa6a64a6baa36176f99b43c474fa3b7f","ClassJobCategory":"19adb5aef7e5a5d35ae562da0cc3c8770bd63a79","WKSMissionToDo":"14540b1145062404c9ab18ff64d3d9378afec7ca","WKSMissionText":"5b040d8c54e02fcb8f5b89825493b91e3bc00116","WKSItemInfo":"fcd8736a6898c7b9b2f428c971738f9311d1e725","Item":"7ba78567b60c763375f2f0596119cd5aff149229","PlaceName":"6aa722ea3608c64484e64942887c569950423aeb"}};
const PLANETS=['sinus-ardorum','phaenna','oizys','auxesia'];
const BOUNDS=[544,1039,1369,1699];
const PLACE_BOUNDS=[[5206,5236],[5286,5319],[5408,5431],[5537,5566]];
const JOBS=['MIN','BTN','FSH'];
const CRAFT=['CRP','BSM','ARM','GSM','LTW','WVR','ALC','CUL'];
function csv(s){
  const rows=[];let row=[],v='',q=false;
  for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){v+='"';i++;}else q=false;}else v+=c;}
    else if(c==='"'){if(v)throw Error('Unexpected CSV quote');q=true;}
    else if(c===','){row.push(v);v='';}
    else if(c==='\n'){row.push(v.replace(/\r$/,''));rows.push(row);row=[];v='';}else v+=c;}
  if(q)throw Error('Unclosed CSV field');if(row.length||v)rows.push([...row,v]);
  const header=rows.shift();if(!header||new Set(header).size!==header.length)throw Error('Invalid CSV header');
  const result=new Map();for(const r of rows){if(r.length!==header.length||result.has(r[0]))throw Error('Invalid CSV row '+r[0]);result.set(r[0],Object.fromEntries(header.map((k,i)=>[k,r[i]])));}return result;
}
function num(v){if(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v)))throw Error('Invalid source integer '+v);return Number(v);}
function need(map,id){const v=map.get(String(id));if(!v)throw Error('Missing source row '+id);return v;}
function planet(id){const i=BOUNDS.findIndex(b=>id<=b);if(id<1||i<0)throw Error('Unmapped mission '+id);return PLANETS[i];}
function enrich(ms,t){
  const ids=[...new Set(ms.flatMap(m=>m.objectives.flatMap(o=>o.items.map(i=>i.item))))].sort((a,b)=>a-b);
  const placeIds=[...new Set(ms.map(m=>m.placeNameId))].sort((a,b)=>a-b);
  const names=(ids,rows)=>Object.fromEntries(ids.map(id=>{const n=need(rows,id).Name;if(!n.trim())throw Error('Blank name '+id);return [id,n];}));
  return {items:names(ids,t.Item),places:names(placeIds,t.PlaceName)};
}
function generate(sheets,craft){
  const t=Object.fromEntries(Object.keys(SOURCE.sheets).map(k=>[k,csv(sheets[k])]));
  const ms=[],named=[],craftSeen=new Set(),craftBy=new Map(craft.missions.map(m=>[m.id,m]));
  const jobsFor=id=>{const r=need(t.ClassJobCategory,id);return [...CRAFT,...JOBS].filter(j=>r[j]==='True');};
  for(const row of t.WKSMissionUnit.values()){
    if(!row.Name.trim())continue;
    const id=num(row['#']),p=planet(id),primary=jobsFor(row['ClassJobCategory[0]']),secondary=jobsFor(row['ClassJobCategory[1]']);
    if(primary.length!==1||secondary.length>1)throw Error('Ambiguous source job '+id);
    const all=[...primary,...secondary],cm=craftBy.get(id);
    named.push(id);
    if(all.some(j=>CRAFT.includes(j))){if(!cm||cm.planet!==p||!all.includes(CRAFT[cm.job]))throw Error('Craft reconciliation '+id);craftSeen.add(id);}
    else if(cm)throw Error('Unexpected crafting row '+id);
    if(!JOBS.includes(primary[0])){if(secondary.some(j=>JOBS.includes(j)))throw Error('Secondary gathering job '+id);continue;}
    const place=num(row.PlaceName),[lo,hi]=PLACE_BOUNDS[PLANETS.indexOf(p)];
    if(place<lo||place>hi)throw Error('Planet/place cross-check '+id);
    const objectives=[];
    for(let slot=0;slot<3;slot++){const todo=num(row['MissionToDo['+slot+']']);if(!todo)continue;
      const obj=need(t.WKSMissionToDo,todo),items=[];
      for(let j=0;j<3;j++){const info=num(obj['RequiredItem['+j+']']),quantity=num(obj['RequiredItemQuantity['+j+']']);if(info){const item=num(need(t.WKSItemInfo,info).Item);if(!item)throw Error('Missing item mapping '+info);items.push({slot:j,info,item,quantity});}else if(quantity)throw Error('Quantity without item '+todo);}
      const textId=num(obj.WKSMissionText);
      objectives.push({slot,todo,textId,text:need(t.WKSMissionText,textId).Text,items,raw:Object.fromEntries(Object.entries(obj).filter(([k])=>k!=='#').map(([k,v])=>[k,num(v)]))});
    }
    if(!objectives.length)throw Error('No objectives '+id);
    ms.push({id,planet:p,job:primary[0],craftJob:secondary[0]||null,name:row.Name.replace(/^[\uE000-\uF8FF]+\s*/u,''),rawName:row.Name,
      levelGroup:num(row.LevelGroup),silver:num(row.SilverStarRequirement),gold:num(row.GoldStarRequirement),timeLimitSec:num(row.MissionTime),previousMission:num(row.LockedBehind)||null,
      special:row.IsSpecialQuest==='True',placeNameId:place,objectives,
      raw:Object.fromEntries(Object.entries(row).filter(([k])=>k!=='#'&&k!=='Name'))});
  }
  const ids=new Set(ms.map(m=>m.id)),namedIds=new Set(named);
  if(craftSeen.size!==craftBy.size||new Set([...craftSeen,...ids]).size!==namedIds.size||namedIds.size!==named.length)throw Error('Incomplete mission union');
  for(const m of ms)if(m.previousMission&&!ids.has(m.previousMission))throw Error('Missing gathering predecessor '+m.id);
  return {schema:1,source:SOURCE,planetMapping:{method:'Contiguous named WKSMissionUnit ID blocks, cross-checked against every pinned crafting mission and disjoint gathering PlaceName ID intervals; inferred, not an official planet field.',bounds:BOUNDS,placeBounds:PLACE_BOUNDS},reconciliation:{named:named.length,crafting:craftSeen.size,gathering:ms.length,dual:ms.filter(m=>m.craftJob).length},missions:ms,enrichment:enrich(ms,t)};
}
module.exports={generate,SOURCE};
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
  if(!process.argv[2])throw Error('Usage: node cosmic/tools/gathering-source.js <directory containing pinned CSVs>');
  const sheets={};for(const [k,sha] of Object.entries(SOURCE.sheets)){const b=fs.readFileSync(path.join(process.argv[2],k+'.csv'));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==sha)throw Error('Unpinned '+k);sheets[k]=b.toString('utf8');}
  const craftBytes=fs.readFileSync(path.join(__dirname,'../../crafting/data/cosmic-db.json'));if(crypto.createHash('sha1').update('blob '+craftBytes.length+'\0').update(craftBytes).digest('hex')!=='a5d7945311e9bb843674d9218fbd9c275f9a4f78')throw Error('Unpinned crafting cross-check');
  const craft=JSON.parse(craftBytes);
  const output=JSON.stringify(generate(sheets,craft))+'\n';fs.writeFileSync(path.join(__dirname,'../data/gathering.json'),output);
}
