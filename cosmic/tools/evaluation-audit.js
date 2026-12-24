'use strict';
// Offline source audit, not a scoring model. Run against an exact csv/en export.
const PIN='44948e4cda5846eab0baa9872122a888fcc4f1b1';
const BLOBS={WKSMissionToDo:'14540b1145062404c9ab18ff64d3d9378afec7ca',WKSMissionToDoEvalutionItem:'d79b2a542c0ec0206941136b53bad87bdbaf6b91',WKSItemInfo:'fcd8736a6898c7b9b2f428c971738f9311d1e725',Item:'7ba78567b60c763375f2f0596119cd5aff149229',Recipe:'6bf2fc85f2a70240f42c36ebf059a644120a46df'};
// CSV fields can contain commas, doubled quotes and newlines.
function csv(s,visit){
 let row=[],v='',quoted=false,closed=false;
 function field(){row.push(v);v='';closed=false;}
 function record(){field();visit(row);row=[];}
 for(let i=0;i<s.length;i++){const c=s[i];
  if(quoted){if(c==='"'){if(s[i+1]==='"'){v+='"';i++;}else{quoted=false;closed=true;}}else v+=c;continue;}
  if(c===','){field();continue;}
  if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;record();continue;}
  if(c==='"'&&!v&&!closed){quoted=true;continue;}
  if(closed||c==='"')throw Error('Malformed CSV quoting');
  v+=c;
 }
 if(quoted)throw Error('Unclosed CSV quote');
 if(row.length||v||closed)record();
}
function table(s,fields,visit){let header,indices;csv(s,r=>{
 if(!header){header=r;indices=fields.map(f=>header.indexOf(f));if(indices.some(i=>i<0)||new Set(header).size!==header.length)throw Error('Invalid CSV header');return;}
 if(r.length!==header.length)throw Error('Invalid CSV row width '+r[0]);
 visit(indices.map(i=>r[i]));
 });if(!header)throw Error('Empty CSV');}
function num(x){if(!/^\d+$/.test(x)||!Number.isSafeInteger(Number(x)))throw Error('Invalid ID '+x);return Number(x);}
function bool(x){if(x!=='True'&&x!=='False')throw Error('Invalid flag '+x);return x==='True';}
function put(map,k,v){if(map.has(k))throw Error('Duplicate key '+k);map.set(k,v);}
function reconcile(gd,db,sheets){
 if(gd.source.commit!==PIN||db.generated_from.commit!==PIN)throw Error('Incompatible source pin');
 if(gd.missions.length!==475||new Set(gd.missions.map(m=>m.id)).size!==475)throw Error('Invalid gathering inventory');
 const todos=new Map(),groups=new Map(),subrows=new Set(),info=new Map(),items=new Map(),recipes=new Map(),craft=new Map();
 table(sheets.WKSMissionToDo,['#','Unknown10'],([k,v])=>put(todos,num(k),num(v)));
 table(sheets.WKSMissionToDoEvalutionItem,['#','Item'],([k,v])=>{if(!/^\d+\.\d+$/.test(k)||subrows.has(k))throw Error('Invalid evaluation subrow '+k);subrows.add(k);const n=num(k.split('.')[0]);if(!groups.has(n))groups.set(n,[]);groups.get(n).push(num(v));});
 table(sheets.WKSItemInfo,['#','Item'],([k,v])=>put(info,num(k),num(v)));
 const counts={missions:475,objectives:0,zero:0,mapped:0,mappedMissions:0,multipleSubrows:0,requiredSubsets:0,noRequiredItems:0,distinctItems:0,dualMatches:0};
 const wanted=new Set(),rows=[];
 for(const m of gd.missions){let mapped=false;const objectives=m.objectives.map(o=>{
  counts.objectives++;const group=todos.get(o.todo);
  if(group===undefined||group!==o.raw.Unknown10)throw Error('Objective reference disagreement '+m.id+'/'+o.todo);
  if(group===0){counts.zero++;return {slot:o.slot,todo:o.todo,group,items:[]};}
  mapped=true;counts.mapped++;const refs=groups.get(group);if(!refs)throw Error('Missing evaluation group '+group);
  if(refs.length>1)counts.multipleSubrows++;
  const ids=refs.filter(x=>x!==0).map(x=>{const id=info.get(x);if(!id)throw Error('Missing item mapping '+x);wanted.add(id);return id;});
  if(!ids.length)throw Error('Empty evaluation group '+group);
  if(o.items.length){if(!o.items.every(x=>ids.includes(x.item)))throw Error('Required item conflict '+m.id+'/'+o.todo);counts.requiredSubsets++;}else counts.noRequiredItems++;
  return {slot:o.slot,todo:o.todo,group,items:[...new Set(ids)]};
 });if(mapped)counts.mappedMissions++;rows.push({id:m.id,job:m.job,objectives});}
 table(sheets.Item,['#','Name','IsCollectable','AlwaysCollectable','CanBeHq'],([k,name,c,a,h])=>{const id=num(k);if(wanted.has(id)){if(!name)throw Error('Missing item name '+id);put(items,id,{id,name,collectable:bool(c)||bool(a),canHq:bool(h)});}});
 for(const id of wanted)if(!items.has(id))throw Error('Missing Item row '+id);
 counts.distinctItems=wanted.size;
 for(const m of db.missions)put(craft,m.id,m);
 const recipeIds=new Set();for(const m of gd.missions.filter(m=>m.craftJob)){const cm=craft.get(m.id);if(!cm||cm.recipes.length!==1)throw Error('Dual recipe mismatch '+m.id);recipeIds.add(cm.recipes[0]);}
 table(sheets.Recipe,['#','ItemResult','CanHq'],([k,v,h])=>{const id=num(k);if(recipeIds.has(id))put(recipes,id,{id,item:num(v),canHq:bool(h)});});
 for(const r of rows){for(const o of r.objectives)o.items=o.items.map(id=>items.get(id));const m=gd.missions.find(m=>m.id===r.id);if(!m.craftJob)continue;
 const recipe=recipes.get(craft.get(r.id).recipes[0]),catalog=recipe&&db.recipes[recipe.id];
 if(!recipe||!catalog||r.objectives.length!==1||r.objectives[0].items.length!==1||r.objectives[0].items[0].id!==recipe.item||catalog.itemId!==recipe.item||catalog.canHq!==recipe.canHq||!recipe.canHq||!r.objectives[0].items[0].canHq)throw Error('Dual recipe output conflict '+r.id);
 r.recipe=recipe;counts.dualMatches++;
 }
 return {sourceCommit:PIN,counts,rows};
}
module.exports={PIN,BLOBS,csv,reconcile};
if(typeof require!=='undefined'&&require.main===module){
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
 const dir=process.argv[2];if(!dir)throw Error('Usage: node cosmic/tools/evaluation-audit.js <pinned csv/en directory>');
 const sheets={};for(const [name,sha] of Object.entries(BLOBS)){const b=fs.readFileSync(path.join(dir,name+'.csv'));const actual=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(actual!==sha)throw Error('Source blob mismatch '+name);sheets[name]=b.toString('utf8');}
 const read=p=>JSON.parse(fs.readFileSync(path.join(__dirname,p),'utf8'));
 console.log(JSON.stringify(reconcile(read('../data/gathering.json'),read('../../crafting/data/cosmic-db.json'),sheets),null,2));
}
