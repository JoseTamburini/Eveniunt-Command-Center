/* Isolated Cosmic save, version 5; versions 1–4 remain readable. Archived records remain intact. */
(function(root){
'use strict';
const KEY='eveniunt-cosmic-companion:save:v1',TAG='eveniunt-cosmic-companion',LIMIT=2000000;
const craftJobs=['CRP','BSM','ARM','GSM','LTW','WVR','ALC','CUL'],gatherJobs=['MIN','BTN','FSH'];
const own=(o,k)=>Object.hasOwn(o,k),fail=m=>{throw Error(m);};
const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
const shape=(o,ks)=>obj(o)&&Object.keys(o).length===ks.length&&ks.every(k=>own(o,k));
const whole=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const nameOK=n=>typeof n==='string'&&n===n.trim()&&n.length>=1&&n.length<=80&&!/[\u0000-\u001f\u007f]/.test(n);
const clone=o=>JSON.parse(JSON.stringify(o)),empty=()=>({app:TAG,version:5,active:null,characters:[],archived:[]});
const ACTIVE_LIMIT=8, RECORD_LIMIT=50;
const roster=s=>s.characters.filter(p=>!s.archived.includes(p.id));
const fields={level:[1,100],craftsmanship:[1,9999],control:[1,9999],cp:[1,2000],gathering:[1,99999],perception:[1,99999],gp:[0,99999]};
const flags=['manipulation','heartAndSoul','quickInnovation','cosmicTool'];
function keys(job){if(craftJobs.includes(job))return ['level','craftsmanship','control','cp',...flags];if(gatherJobs.includes(job))return ['level','gathering','perception','gp'];fail('Unknown job.');}
function statsOK(job,s){const ks=keys(job);return shape(s,ks)&&ks.every(k=>own(fields,k)?whole(s[k],...fields[k]):typeof s[k]==='boolean');}
const numberKeys=job=>keys(job).filter(k=>own(fields,k));
const contextText=['equipment','tool','food','medicine','temporary','source'];
const validText=x=>typeof x==='string'&&x.length<=160&&!/[\u0000-\u001f\u007f]/.test(x);
const lodestoneOK=x=>x===null||typeof x==='string'&&/^[0-9]{3,12}$/.test(x);
function emptyContext(job){const row=()=>Object.fromEntries(numberKeys(job).map(k=>[k,null]));return {permanent:row(),equipped:row(),equipment:'',tool:'',food:'',medicine:'',temporary:'',source:'',specialist:'unknown',basis:'unknown'};}
function contextOK(job,v){const ks=numberKeys(job),validRow=x=>shape(x,ks)&&ks.every(k=>x[k]===null||whole(x[k],...fields[k]));return shape(v,['permanent','equipped',...contextText,'specialist','basis'])&&validRow(v.permanent)&&validRow(v.equipped)&&contextText.every(k=>validText(v[k]))&&['unknown','yes','no'].includes(v.specialist)&&(craftJobs.includes(job)||v.specialist==='unknown')&&['unknown','unbuffed','buffed'].includes(v.basis);}
function atelierCandidates(raw){
 if(typeof raw!=='string'||raw.length>12000000)fail('Command Center backup is too large or invalid.');
 const doc=JSON.parse(raw),save=doc?.save,sec=save?.modules?.atelier;
 if(!obj(doc)||doc.app!=='eveniunt-command-center'||doc.kind!=='backup'||doc.v!==1||!obj(save)||!Array.isArray(save.chars)||save.chars.length>8||!obj(sec)||sec.v!==1||!obj(sec.chars))fail('Choose a supported Command Center JSON backup containing assigned Atelier profiles.');
 const seen=new Set(),out=[];
 for(const ch of save.chars){
  if(!obj(ch)||!/^c[1-8]$/.test(ch.id)||seen.has(ch.id)||!nameOK(ch.name))fail('Invalid or duplicate Command Center character identity.');
  seen.add(ch.id);const profile=own(sec.chars,ch.id)?sec.chars[ch.id]:null;
  if(!obj(profile)||!obj(profile.stats))continue;
  const item=x=>x===null?'':obj(x)&&whole(x.id,1,Number.MAX_SAFE_INTEGER)&&typeof x.hq==='boolean'?'Atelier configured item #'+x.id+(x.hq?' HQ':' NQ'):null;
  const food=item(profile.food),medicine=item(profile.potion);
  if(food===null||medicine===null||typeof profile.cosmicTool!=='boolean')fail('Unsupported Atelier consumable or tool configuration.');
  const rows={},invalid=[];
  for(const [i,job] of craftJobs.entries()){
   const key='j'+i;if(!own(profile.stats,key))continue;const st=profile.stats[key];
   if(!obj(st)||!shape(st,keys(job).filter(k=>k!=='cosmicTool'))){invalid.push(job);continue;}
   const row={...st,cosmicTool:false};if(!statsOK(job,row)){invalid.push(job);continue;}rows[job]=row;
  }
  out.push({id:ch.id,name:ch.name,rows,invalid,food,medicine,toolFlag:profile.cosmicTool});
 }
 return out;
}
function catalog(craft,gather){
 const map=new Map();
 for(const rows of [craft,gather]){
  const seen=new Set();
  for(const m of rows){
   if(!whole(m.id,1,Number.MAX_SAFE_INTEGER)||seen.has(m.id)||typeof m.name!=='string'||!whole(m.silver,0,Number.MAX_SAFE_INTEGER)||!whole(m.gold,0,Number.MAX_SAFE_INTEGER))fail('Invalid mission identity.');
   seen.add(m.id);const prior=map.get(m.id);
   if(prior&&(prior.name!==m.name||prior.planet!==m.planet||prior.silver!==m.silver||prior.gold!==m.gold))fail('Conflicting mission identity.');
   const job=typeof m.job==='number'?craftJobs[m.job]:m.job;
   map.set(m.id,{id:m.id,name:m.name,planet:m.planet,silver:m.silver,gold:m.gold,jobs:[...new Set([...(prior?.jobs||[]),...([...craftJobs,...gatherJobs].includes(job)?[job]:[])])]});
  }
 }
 return map;
}
function medals(m){return m&&m.silver>0&&m.gold>0?['bronze','silver','gold']:[];}
// Cumulative research targets: corroborated community tables, patch 7.51.
const stageNames=['Prototype v0.1','Prototype v0.2','Prototype v0.3','Prototype v0.4','Prototype v0.5','Prototype v0.6','Prototype v0.7','Prototype v0.8','Cosmic','Cosmic v1.1','Cosmic v1.2','Cosmic v1.3','Cosmic v1.4','Stellar','Stellar v1.1','Stellar v1.2','Hyper','Hyper v1.1','Hyper v1.2','Stars'];
const il=[10,30,55,150,290,430,560,690,720,725,730,735,740,750,755,760,765,770,775,780];
const columns=[
 [200,500,700,1000,1300,1700,2200,2800,3000,3450,3900,4300,4700,5500,6300,7100,7900,8700,9500],
 [300,800,1200,1700,2300,2900,3000,3400,3800,4300,4700,5500,6300,7100,7900,8700,9500],
 [500,1100,1700,2300,3000,3250,3650,4150,4700,5500,6300,7100,7900,8700,9500],
 [700,1500,2000,2250,2650,3200,4000,4300,5500,7100,7900,8700,9500],
 [100,400,900,1500,1800,2550,3150,3950,4750,5600],
 [600,1600,1900,2300,2700],
 [600,1600]
];
const tiers=[{name:'Novice',planet:'Sinus Ardorum',end:8},{name:'Intermediate',planet:'Phaenna',end:13},{name:'Advanced',planet:'Oizys',end:16},{name:'Expert',planet:'Auxesia',end:19}];
const stages=stageNames.map((name,i)=>({name,il:il[i],tier:tiers.find(t=>i<=t.end).name,requirements:columns.map(c=>c[i-(stageNames.length-c.length)]??null)}));
function relicOK(r){return shape(r,['stage','data'])&&whole(r.stage,0,19)&&Array.isArray(r.data)&&r.data.length===7&&r.data.every(n=>n===null||whole(n,0,Number.MAX_SAFE_INTEGER));}
function relicProgress(r){
 if(!relicOK(r))fail('Invalid relic observation.');
 const next=stages[r.stage+1]||null;
 return {next:next?clone(next):null,remaining:next?next.requirements.map((n,i)=>n===null||r.data[i]===null?null:Math.max(0,n-r.data[i])):null};
}
function tierBonus(relic,tier,excludeJob){
 const count=Object.entries(relic).filter(([j,v])=>j!==excludeJob&&relicOK(v)&&v.stage>=tiers[tier].end).length;
 return count>=5?150:count>=3?100:count>=1?50:0;
}
function validate(s,index){
 if(!obj(s)||!shape(s,['app','version','active','characters',...(s.version>=4?['archived']:[])])||s.app!==TAG||![1,2,3,4,5].includes(s.version)||!Array.isArray(s.characters)||s.characters.length>RECORD_LIMIT)fail('Unsupported or invalid Cosmic save.');
 const ids=new Set(),names=new Set();
 for(const p of s.characters){
  if(!shape(p,['id','name','stats','missions','relic',...(s.version>=3?['availability']:[]),...(s.version>=5?['contexts','lodestone']:[])])||typeof p.id!=='string'||!/^c[1-9][0-9]{0,8}$/.test(p.id)||ids.has(p.id)||!nameOK(p.name)||names.has(p.name.toLowerCase())||!obj(p.stats)||!obj(p.missions)||!obj(p.relic)||(s.version===1?Object.keys(p.relic).length!==0:Object.entries(p.relic).some(([job,v])=>![...craftJobs,...gatherJobs].includes(job)||!relicOK(v))))fail('Invalid character record or unsupported relic data.');
  if(s.version>=3){
   if(!obj(p.availability))fail('Invalid availability observations.');
   for(const [key,v] of Object.entries(p.availability)){
    const match=/^([A-Z]{3}):([1-9][0-9]*)$/.exec(key);
    if(!match||!index.get(Number(match[2]))?.jobs.includes(match[1])||!shape(v,['status','observedAt'])||!['available','unavailable','missing-action'].includes(v.status)||!whole(v.observedAt,0,8640000000000000))fail('Invalid mission availability observation.');
   }
  }
  if(s.version>=5&&(!obj(p.contexts)||!lodestoneOK(p.lodestone)||Object.entries(p.contexts).some(([job,v])=>![...craftJobs,...gatherJobs].includes(job)||!contextOK(job,v))))fail('Invalid statistics context or Lodestone identity.');
  ids.add(p.id);names.add(p.name.toLowerCase());
  for(const [job,st] of Object.entries(p.stats))if(!statsOK(job,st))fail('Invalid saved job stats.');
  for(const [id,record] of Object.entries(p.missions)){
   const m=index.get(Number(id));
   if(!m||String(m.id)!==id||!shape(record,['medal'])||(record.medal!==null&&!medals(m).includes(record.medal)))fail('Invalid mission record or unsupported medal.');
  }
 }
 if(s.version>=4){
  if(!Array.isArray(s.archived)||new Set(s.archived).size!==s.archived.length||s.archived.some(id=>!ids.has(id)))fail('Invalid archived character identities.');
  const activeRoster=roster(s);
  if(activeRoster.length>ACTIVE_LIMIT||(activeRoster.length?!activeRoster.some(p=>p.id===s.active):s.active!==null))fail('Invalid active character roster.');
  return s.version===5?s:{...s,version:5,characters:s.characters.map(p=>({...p,contexts:{},lodestone:null}))};
 }
 if(s.characters.length?!ids.has(s.active):s.active!==null)fail('Invalid active character.');
 // Preserve the previously selected character, then keep the first remaining records in original order.
 const keep=new Set([s.active,...s.characters.filter(p=>p.id!==s.active).map(p=>p.id)].slice(0,ACTIVE_LIMIT));
 return {...s,version:5,characters:s.characters.map(p=>({...p,availability:s.version===3?p.availability:{},contexts:{},lodestone:null})),archived:s.characters.filter(p=>!keep.has(p.id)).map(p=>p.id)};
}
function decode(raw,index){
 if(typeof raw!=='string'||raw.length>LIMIT)fail('Cosmic save is too large or invalid.');
 let parsed;
 try{parsed=JSON.parse(raw);}catch{fail('The backup is not valid JSON. Choose the original backup file or paste its complete contents.');}
 return validate(parsed,index);
}
function store(storage,index){
 let raw=null,state=empty(),blocked=false;
 try{raw=storage.getItem(KEY);if(raw!==null)state=decode(raw,index);}catch{blocked=true;}
 function commit(next,replace=false){
  next=validate(next,index);const value=JSON.stringify(next);if(value.length>LIMIT)fail('Cosmic save is too large.');
  if(blocked&&!replace)fail('Local save unreadable. Import a valid backup explicitly or reload.');
  fresh();
  storage.setItem(KEY,value);if(storage.getItem(KEY)!==value)fail('Could not confirm the saved value. Reload before editing.');raw=value;state=clone(next);blocked=false;
 }
 function fresh(){if(storage.getItem(KEY)!==raw)fail('Cosmic save changed elsewhere. Reload before editing or exporting.');}
 function edit(fn){const next=clone(state);fn(next);commit(next);}
 function profile(s){const p=s.characters.find(x=>x.id===s.active);if(!p)fail('Create or select a character first.');return p;}
 return {read:()=>clone(state),blocked:()=>blocked,active:()=>state.active===null?null:clone(profile(state)),
 create(name,lodestone=null){edit(s=>{if(roster(s).length>=ACTIVE_LIMIT)fail('Eight active characters already. Archive one before creating another.');if(s.characters.length>=RECORD_LIMIT)fail('The 50-record compatibility limit is reached. Export a backup; no record was removed.');if(!nameOK(name))fail('Enter a character label (1–80 characters).');let n=1;while(s.characters.some(p=>p.id==='c'+n))n++;s.active='c'+n;s.characters.push({id:s.active,name,stats:{},missions:{},relic:{},availability:{},contexts:{},lodestone});});},
 switch(id){edit(s=>{if(!roster(s).some(p=>p.id===id))fail('Choose an active character.');s.active=id;});},
 archive(id){edit(s=>{if(!roster(s).some(p=>p.id===id))fail('Choose an active character to archive.');s.archived.push(id);if(s.active===id)s.active=roster(s)[0]?.id??null;});},
 restore(id){edit(s=>{if(!s.archived.includes(id))fail('Choose an archived character.');if(roster(s).length>=ACTIVE_LIMIT)fail('Eight active characters already. Archive one before restoring.');s.archived=s.archived.filter(x=>x!==id);s.active=id;});},
 rename(name){edit(s=>{if(!nameOK(name))fail('Enter a character label (1–80 characters).');profile(s).name=name;});},
 saveRelic(job,r){edit(s=>{if(![...craftJobs,...gatherJobs].includes(job)||!relicOK(r))fail('Invalid relic observation.');profile(s).relic[job]=clone(r);});},
 clearRelic(job){edit(s=>{if(![...craftJobs,...gatherJobs].includes(job))fail('Unknown job.');delete profile(s).relic[job];});},
 fresh,
 saveStats(job,st){edit(s=>{if(!statsOK(job,st))fail('Enter valid whole job stats.');profile(s).stats[job]=clone(st);});},
 saveStatsBatch(jobs,st){edit(s=>{
  if(!Array.isArray(jobs)||!jobs.length||new Set(jobs).size!==jobs.length||!jobs.every(j=>statsOK(j,st)))fail('Select compatible jobs and enter valid whole stats.');
  const target=profile(s);for(const j of jobs)target.stats[j]=clone(st);
 });},
 copyStats(sourceId,jobs){edit(s=>{
  const target=profile(s),source=roster(s).find(p=>p.id===sourceId);
  if(!source||source.id===target.id)fail('Choose a different source character.');
  if(!Array.isArray(jobs)||!jobs.length||new Set(jobs).size!==jobs.length||!jobs.every(j=>own(source.stats,j)&&statsOK(j,source.stats[j])))fail('Every selected job must have valid saved stats on the source character.');
  for(const j of jobs)target.stats[j]=clone(source.stats[j]);
 });},
 saveContext(job,value){edit(s=>{if(!contextOK(job,value))fail('Invalid statistics context.');profile(s).contexts[job]=clone(value);});},
 saveLodestone(id){edit(s=>{if(!lodestoneOK(id))fail('Enter a Lodestone character ID (3–12 digits), or leave it blank.');profile(s).lodestone=id;});},
 importAtelier(raw,sourceId,jobs){edit(s=>{
  const source=atelierCandidates(raw).find(p=>p.id===sourceId);
  if(!source||!Array.isArray(jobs)||!jobs.length||new Set(jobs).size!==jobs.length||!jobs.every(job=>own(source.rows,job)))fail('Choose an explicit Atelier source and valid saved crafting jobs.');
  const target=profile(s);
  for(const job of jobs){
   const st=source.rows[job];target.stats[job]=clone(st);
   const context=target.contexts[job]||emptyContext(job);
   context.equipped=Object.fromEntries(numberKeys(job).map(key=>[key,st[key]]));context.basis='unbuffed';context.food=source.food;context.medicine=source.medicine;
   context.source='Atelier backup '+source.id+' / '+source.name+' (unbuffed; tool bonus unverified)';target.contexts[job]=context;
  }
 });},
 record(id,medal){edit(s=>{if(!index.has(id))fail('Unknown mission.');const p=profile(s);if(medal==='unrecorded')delete p.missions[id];else p.missions[id]={medal};});},
 observe(id,job,status,observedAt){edit(s=>{if(!index.get(id)?.jobs.includes(job))fail('Unknown mission/job identity.');const p=profile(s),key=job+':'+id;if(status==='unknown')delete p.availability[key];else p.availability[key]={status,observedAt};});},
 export(){fresh();if(blocked)fail('Local save unreadable; cannot export as a valid backup.');const pretty=JSON.stringify(state,null,2);return pretty.length<=LIMIT?pretty:JSON.stringify(state);},
 import(rawText){commit(decode(rawText,index),true);}
 };
}
function mount(document,craft,gather){
 const $=id=>document.getElementById(id),index=catalog(craft,gather);
 let storage;try{storage=root.localStorage;}catch{storage={getItem(){fail('Storage unavailable.');},setItem(){fail('Storage unavailable.');}};}
 const db=store(storage,index),status=$('profile-status'),picker=$('profile-select'),name=$('profile-name');
 const say=s=>{status.textContent=s;$('craft-save-feedback').textContent=s;};
 function option(el,v,t){const o=document.createElement('option');o.value=v;o.textContent=t;el.append(o);}
 function drawCount(){const p=db.active();$('profile-count').textContent=p?Object.keys(p.missions).length+' / '+index.size+' exact mission IDs manually recorded complete.':'Guest mode: stats and mission results are not saved.';}
 const job=$('profile-gather-job');for(const j of gatherJobs)option(job,j,j);
 function gatherEditor(){const p=db.active(),s=p?.stats[job.value];for(const k of keys(job.value))$('profile-'+k).value=s?String(s[k]):'';$('profile-gather-save').disabled=!p;}
 const allJobs=[...craftJobs,...gatherJobs],centralJob=$('central-job'),copySource=$('central-source');
 for(const j of allJobs)option(centralJob,j,j);
 const centralLabels={level:'Level',craftsmanship:'Craftsmanship',control:'Control',cp:'Maximum CP',gathering:'Gathering',perception:'Perception',gp:'Maximum GP',manipulation:'Manipulation available',heartAndSoul:'Heart and Soul available',quickInnovation:'Quick Innovation available',cosmicTool:'Cosmic tool Good bonus active'};
 function centralEditor(){
  const j=centralJob.value,p=db.active(),saved=p?.stats[j],form=$('central-fields'),targets=$('central-targets');form.replaceChildren();targets.replaceChildren();
  for(const k of keys(j)){const label=document.createElement('label'),input=document.createElement('input');input.id='central-'+k;label.textContent=centralLabels[k];label.append(input);form.append(label);
   if(own(fields,k)){input.type='number';input.min=fields[k][0];input.max=fields[k][1];input.step='1';input.value=saved?.[k]??'';}
   else{input.type='checkbox';input.checked=saved?.[k]??false;}
   input.disabled=!p;
  }
  for(const target of (craftJobs.includes(j)?craftJobs:gatherJobs)){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=target;input.checked=target===j;input.disabled=!p;label.append(input,' '+target);targets.append(label);}
  $('central-save').disabled=!p;$('central-note').textContent=p?(saved?'Saved effective stats for '+j+'.':'No saved stats for '+j+'. Enter all values; blank is not zero.'):'Create or select a character first.';
 }
 function copyEditor(){
  const p=db.active(),source=db.read().characters.find(x=>x.id===copySource.value),box=$('central-copy-jobs');box.replaceChildren();
  for(const j of allJobs){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=j;input.disabled=!source||!own(source.stats,j);label.append(input,' '+j+(input.disabled?' (not saved)':''));box.append(label);}
  $('central-copy').disabled=!p||!source||!Object.keys(source.stats).length;
 }
 function centralDraw(){
  const p=db.active(),previous=copySource.value;copySource.replaceChildren();option(copySource,'','Choose source character');
  for(const other of roster(db.read()))if(other.id!==p?.id)option(copySource,other.id,other.name);
  if([...copySource.options].some(o=>o.value===previous))copySource.value=previous;
  centralEditor();copyEditor();
 }
 centralJob.onchange=centralEditor;copySource.onchange=copyEditor;
 const contextJob=$('context-job'),contextFields=$('context-fields'),contextNote=$('context-note');
 for(const j of allJobs)option(contextJob,j,j);
 function contextEditor(){
  const j=contextJob.value,p=db.active(),v=p?.contexts[j]||emptyContext(j);contextFields.replaceChildren();
  for(const group of ['permanent','equipped']){
   const fs=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=group==='permanent'?'Observed permanent values (without equipment or temporary bonuses, if known)':'Observed equipped values (without consumables or temporary bonuses)';fs.append(legend);
   for(const key of numberKeys(j)){const label=document.createElement('label'),el=document.createElement('input');label.textContent=centralLabels[key];el.id='context-'+group+'-'+key;el.type='number';el.min=fields[key][0];el.max=fields[key][1];el.step='1';el.value=v[group][key]??'';el.disabled=!p;label.append(el);fs.append(label);}contextFields.append(fs);
  }
  for(const key of contextText){const el=$('context-'+key);el.value=v[key];el.disabled=!p;}
  $('context-specialist').value=v.specialist;$('context-specialist').disabled=!p||!craftJobs.includes(j);
  $('context-basis').value=v.basis;$('context-basis').disabled=!p;$('context-save').disabled=!p;
  contextNote.textContent=p?(p.contexts[j]?'Context recorded. Verify the separately saved effective stats against the current equipment and buffs.':'No context recorded; effective manual values still govern.'):'Select an active character first.';
 }
 contextJob.onchange=contextEditor;
 $('context-save').onclick=async()=>{try{
  const job=contextJob.value,v=emptyContext(job);
  for(const group of ['permanent','equipped'])for(const key of numberKeys(job)){const raw=$('context-'+group+'-'+key).value;if(raw!==''&&!/^[0-9]+$/.test(raw))fail('Use whole observed values or leave unknown blank.');v[group][key]=raw===''?null:Number(raw);}
  for(const key of contextText)v[key]=$('context-'+key).value.trim();
  v.specialist=$('context-specialist').value;v.basis=$('context-basis').value;
  await attempt(()=>db.saveContext(job,v),'Statistics context saved. Previous calculations and live attempts reset; verify effective totals separately.',true);
 }catch(e){say('Not saved: '+e.message);}};
 const atelierText=$('atelier-backup'),atelierSource=$('atelier-source'),atelierJobs=$('atelier-jobs'),atelierNote=$('atelier-note');
 let importedRaw=null,candidates=[];
 function atelierDraw(){
  const source=candidates.find(x=>x.id===atelierSource.value),target=db.active();atelierJobs.replaceChildren();
  for(const job of craftJobs){const label=document.createElement('label'),el=document.createElement('input');el.type='checkbox';el.value=job;el.disabled=!source||!own(source.rows,job);label.append(el,' '+job+(el.disabled?' (not available)':''));atelierJobs.append(label);}
  $('atelier-apply').disabled=!source||!target||!Object.keys(source.rows).length;
  atelierNote.textContent=source?'Source '+source.name+' ('+source.id+'); target '+(target?.name||'none')+'. Unbuffed equipped values only. Configured food: '+(source.food||'none')+'; medicine: '+(source.medicine||'none')+'. No bonuses added. Cosmic tool flag is not job-specific; import sets it false, verify in game.'+(source.invalid.length?' Invalid/out-of-range rows omitted: '+source.invalid.join(', ')+'.':''):'Choose a source character with saved Atelier statistics.';
 }
 function invalidateAtelier(){importedRaw=null;candidates=[];atelierSource.replaceChildren();option(atelierSource,'','Choose source character');atelierDraw();}
 let atelierFileSeq=0;
 function cancelAtelierRead(){++atelierFileSeq;$('atelier-file').value='';}
 atelierText.oninput=()=>{cancelAtelierRead();invalidateAtelier();};
 function validateAtelier(){try{invalidateAtelier();const raw=atelierText.value;candidates=atelierCandidates(raw);importedRaw=raw;for(const x of candidates)option(atelierSource,x.id,x.name+' ('+x.id+')');atelierDraw();if(!candidates.length)atelierNote.textContent='No assigned Atelier profiles in this backup. Unassigned stats are not attributed automatically.';}catch(e){atelierNote.textContent='Import refused: '+e.message;}}
 $('atelier-validate').onclick=()=>{cancelAtelierRead();validateAtelier();};
 $('atelier-file').onchange=async()=>{const f=$('atelier-file').files[0],seq=++atelierFileSeq;if(!f)return;invalidateAtelier();atelierText.value='';try{if(f.size>48000000)fail('Backup file is too large.');const value=await f.text();if(seq!==atelierFileSeq)return;atelierText.value=value;validateAtelier();}catch(e){if(seq===atelierFileSeq)atelierNote.textContent='Import refused: '+e.message;}finally{if(seq===atelierFileSeq)$('atelier-file').value='';}};
 atelierSource.onchange=atelierDraw;
 $('atelier-apply').onclick=async()=>{try{const source=candidates.find(x=>x.id===atelierSource.value),jobs=selectedJobs('atelier-jobs'),target=db.active();if(!source||!target||!jobs.length||importedRaw!==atelierText.value)fail('Validate a backup and choose source and jobs first.');
  if(!root.confirm('Copy unbuffed '+jobs.join(', ')+' stats from Atelier '+source.name+' ('+source.id+') to Cosmic '+target.name+' ('+target.id+')? This replaces selected effective totals and their configured consumable references. No shared save is changed; verify action flags and cosmic tool in game.'))return;
  const confirmedRaw=importedRaw;
  await attempt(()=>{if(db.active()?.id!==target.id)fail('Destination character changed; confirm the import again.');db.importAtelier(confirmedRaw,source.id,jobs);},'Atelier unbuffed stats copied. No bonuses added; verify in-game values. Previous calculations and live attempts reset.',true);
 }catch(e){say('Not saved: '+e.message);}};
 function lodestoneDraw(){const id=db.active()?.lodestone||'';$('profile-lodestone').value=id;$('profile-lodestone').disabled=!db.active();$('profile-lodestone-save').disabled=!db.active();const link=$('profile-lodestone-link');link.hidden=!id;if(id)link.href='https://na.finalfantasyxiv.com/lodestone/character/'+id+'/';else link.removeAttribute('href');}
 $('profile-lodestone-save').onclick=async()=>{const value=$('profile-lodestone').value.trim();if(await attempt(()=>db.saveLodestone(value||null),'Lodestone reference saved. No statistics fetched.'))lodestoneDraw();};
 invalidateAtelier();
 function selectedJobs(id){return [...$(id).querySelectorAll('input:checked')].map(el=>el.value);}
 $('central-save').onclick=async()=>{try{
  const j=centralJob.value,st={},jobs=selectedJobs('central-targets');
  for(const k of keys(j)){const el=$('central-'+k);if(own(fields,k)){if(!/^[0-9]+$/.test(el.value))fail('Enter all numeric stats as whole numbers.');st[k]=Number(el.value);}else st[k]=el.checked;}
  if(!jobs.length)fail('Choose at least one target job.');
  if(jobs.some(x=>x!==j)&&!root.confirm('Replace effective stats and action flags for '+jobs.join(', ')+' on this character? Verify these values apply to every selected job.'))return;
  await attempt(()=>db.saveStatsBatch(jobs,st),'Saved effective stats for '+jobs.join(', ')+'. Previous calculations and live attempts reset.',true);
 }catch(e){say('Not saved: '+e.message);}};
 $('central-copy').onclick=async()=>{try{
  const source=copySource.value,jobs=selectedJobs('central-copy-jobs');if(!source||!jobs.length)fail('Choose a source character and at least one saved job.');
  if(!root.confirm('Replace effective stats and action flags for '+jobs.join(', ')+' on the active character? Mission and relic records will not be copied.'))return;
  await attempt(()=>db.copyStats(source,jobs),'Copied selected job stats. Previous calculations and live attempts reset.',true);
 }catch(e){say('Not saved: '+e.message);}};
 const archivePicker=$('profile-archived');
 function draw(){const s=db.read(),activeRoster=roster(s),previous=archivePicker.value;picker.replaceChildren();option(picker,'','No character selected');for(const p of activeRoster)option(picker,p.id,p.name);picker.value=s.active||'';picker.disabled=!activeRoster.length;
  archivePicker.replaceChildren();option(archivePicker,'','Choose archived character');for(const p of s.characters)if(s.archived.includes(p.id))option(archivePicker,p.id,p.name);
  if(s.archived.includes(previous))archivePicker.value=previous;
  $('profile-roster-count').textContent=activeRoster.length+' / 8 active · '+s.archived.length+' archived · '+s.characters.length+' / 50 total records.';
  $('profile-create').disabled=activeRoster.length>=ACTIVE_LIMIT||s.characters.length>=RECORD_LIMIT;
  $('profile-archive').disabled=!s.active;archivePicker.disabled=!s.archived.length;
  $('profile-restore').disabled=!archivePicker.value||activeRoster.length>=ACTIVE_LIMIT;
  drawCount();gatherEditor();relicEditor();centralDraw();contextEditor();atelierDraw();lodestoneDraw();$('profile-rename').disabled=!s.active;
 }
 archivePicker.onchange=()=>{$('profile-restore').disabled=!archivePicker.value||roster(db.read()).length>=ACTIVE_LIMIT;};
 $('profile-archive').onclick=async()=>{const p=db.active();if(p&&root.confirm('Archive '+p.name+'? All saved records are kept; the active character may change and live attempts reset.'))await attempt(()=>db.archive(p.id),'Character archived. All saved records preserved.',true);};
 $('profile-restore').onclick=async()=>{const id=archivePicker.value,p=db.read().characters.find(x=>x.id===id);if(p&&root.confirm('Restore '+p.name+' to the active roster and select this character? Live attempts reset.'))await attempt(()=>db.restore(id),'Character restored. All saved records preserved.',true);};
 let busy=false;
 const lockWarning=$('profile-lock-warning');
 function warnUnlocked(){lockWarning.textContent='Write locking is unavailable in this browser or file location. Avoid simultaneous editing in other pages and keep a backup; the stale-value check cannot guarantee atomic writes.';}
 if(!root.navigator?.locks)warnUnlocked();
 async function attempt(fn,success,switched=false){
  if(busy){say('Another save is in progress. Try again.');return false;}
  busy=true;say('Saving Cosmic data…');
  try{
   // Web Locks serialize cooperating pages sharing this storage origin; the byte guard remains mandatory.
   let ran=false;
   const write=()=>{ran=true;fn();};
   if(root.navigator?.locks){
    try{await root.navigator.locks.request(KEY,{ifAvailable:true},lock=>{if(!lock)fail('Another page is saving. Try again or reload.');write();});}
    catch(e){if(!ran&&e.name==='SecurityError'){warnUnlocked();write();}else throw e;}
   }else {warnUnlocked();write();}
   if(switched){draw();document.dispatchEvent(new Event('cosmic-profile-change'));}else drawCount();
   say(success);return true;
  }catch(e){say('Not saved: '+e.message);return false;}finally{busy=false;}
 }
 root.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)say('Cosmic storage changed in another page. Reload before editing or exporting.');});
 $('profile-reload').onclick=()=>{if(busy){say('A save is in progress. Reload after it finishes.');return;}if(root.confirm('Reload this page? Unsaved inputs and live attempts will be discarded.'))root.location.reload();};
 const relicJob=$('relic-job'),relicStage=$('relic-stage');
 for(const j of [...craftJobs,...gatherJobs])option(relicJob,j,j);
 option(relicStage,'','Not recorded');for(const [i,s] of stages.entries())option(relicStage,String(i),s.name+' · i'+s.il+' · '+s.tier);
 function relicEditor(){
  const job=relicJob.value;
  $('relic-effect').textContent=job+' · '+(job==='FSH'
   ? 'Powerful Hookset and Precision Hookset can cost half GP. Budget the full cost until the saving occurs.'
   : gatherJobs.includes(job)
    ? "The tool lists a 20% increase in the chance of Collector’s Intuition for collectables. Do not add this to boon chance."
    : 'Good condition gives ×1.75 quality. Check the Cosmic tool option in Crafting only if the equipped tool has this effect. It affects manual models and expert replay, not Raphael solving.');
  const p=db.active(),r=p?.relic[relicJob.value];
  relicStage.value=r?String(r.stage):'';
  for(let i=0;i<7;i++)$('relic-data-'+i).value=r?.data[i]??'';
  $('relic-save').disabled=!p;
  $('relic-clear').disabled=!r;
  const note=$('relic-progress');note.replaceChildren();
  if(!p){note.textContent='Select a character to track a tool.';return;}
  if(!r){note.textContent='No saved observation for this job.';return;}
  const pr=relicProgress(r);
  const title=document.createElement('p');title.textContent=pr.next?'Next upgrade: '+pr.next.name+' (i'+pr.next.il+'). Compare cumulative research with the exotablet.':'Final tool stage recorded. Auxesia mastery missions may now be available for this job.';note.append(title);
  if(pr.next)for(let i=0;i<7;i++){const row=document.createElement('div'),target=pr.next.requirements[i];row.textContent='Type '+['I','II','III','IV','V','VI','VII'][i]+': '+(target===null?'No target listed':(r.data[i]===null?'Unknown':r.data[i])+' / '+target+' · '+(pr.remaining[i]===null?'remaining unknown':pr.remaining[i]+' remaining'));note.append(row);}
  const advice=document.createElement('p');advice.textContent='Check the exotablet before selecting missions. Community starting points by tier: Novice D/C, Intermediate C/B, Advanced B/A, Expert A. Choose missions you can actually clear; upgrade when the game permits to avoid wasting capped research.';note.append(advice);
  const bonus=document.createElement('p');bonus.textContent='Recorded other-job research bonus by tier: '+tiers.map((t,i)=>t.name+' +'+tierBonus(p.relic,i,relicJob.value)+'%').join(' · ')+'. Lower-bound estimate from recorded stages; verify actual bonus in game.';note.append(bonus);
 }
 relicJob.onchange=relicEditor;
 $('relic-save').onclick=async()=>{const j=relicJob.value,v=relicStage.value;try{
  if(v==='')fail('Choose the observed tool stage.');
  const data=Array.from({length:7},(_,i)=>{const x=$('relic-data-'+i).value;if(x==='')return null;if(!/^[0-9]+$/.test(x))fail('Use whole research totals or leave unknown blank.');return Number(x);});
  if(await attempt(()=>db.saveRelic(j,{stage:Number(v),data}),'Relic observation saved for '+j+'.'))relicEditor();
 }catch(e){say('Not saved: '+e.message);}};
 $('relic-clear').onclick=async()=>{const j=relicJob.value;if(root.confirm('Clear the saved relic observation for '+j+' on this character?')&&await attempt(()=>db.clearRelic(j),'Relic observation cleared.'))relicEditor();};
 picker.onchange=async()=>{const id=picker.value;if(!id){picker.value=db.read().active||'';return;}if(!await attempt(()=>db.switch(id),'Character switched. Unsaved inputs and live attempts reset.',true))picker.value=db.read().active||'';};
 $('profile-create').onclick=async()=>{const n=name.value.trim();if(await attempt(()=>db.create(n),'Character created.',true))name.value='';};
 $('profile-rename').onclick=async()=>{const n=name.value.trim();if(await attempt(()=>db.rename(n),'Character label changed.')){draw();name.value='';}};
 job.onchange=gatherEditor;
 $('profile-gather-save').onclick=async()=>{const j=job.value;try{const s={};for(const k of keys(j)){const v=$('profile-'+k).value;if(!/^[0-9]+$/.test(v))fail('Enter all gathering stats as whole numbers.');s[k]=Number(v);}if(await attempt(()=>db.saveStats(j,s),'Gathering stats saved for '+j+'. Previous calculations and live attempts reset.',true))document.dispatchEvent(new Event('cosmic-gather-stats'));}catch(e){say('Not saved: '+e.message);}};
 $('profile-export').onclick=()=>{if(busy){say('A save is in progress. Export after it finishes.');return;}try{$('profile-transfer').value=db.export();say('Backup prepared. Copy this JSON to a safe file; it contains character labels and progress.');}catch(e){$('profile-transfer').value='';say(e.message);}};
 $('profile-download').onclick=()=>{if(busy){say('A save is in progress. Export after it finishes.');return;}try{const value=db.export(),url=URL.createObjectURL(new Blob([value],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='eveniunt-cosmic-backup.json';document.body.append(a);a.click();a.remove();root.setTimeout(()=>URL.revokeObjectURL(url),1000);say('Backup download requested. Check your downloads.');}catch(e){say('Backup refused: '+e.message);}};
 let fileSequence=0;
 $('profile-file').onchange=async()=>{
  const file=$('profile-file').files[0];if(!file)return;
  const seq=++fileSequence,transfer=$('profile-transfer'),controls=[transfer,$('profile-import'),$('profile-export')];
  transfer.value='';for(const c of controls)c.disabled=true;say('Reading backup file…');
  try{if(file.size>LIMIT*4)fail('Backup file is too large.');const value=await file.text();if(seq!==fileSequence)return;
   const decoded=decode(value,index);transfer.value=value;say('Valid backup loaded: '+decoded.characters.length+' character(s). Nothing replaced yet.');
  }catch(e){if(seq===fileSequence)say('Import refused: '+e.message);}
  finally{if(seq===fileSequence){$('profile-file').value='';for(const c of controls)c.disabled=false;}}
 };
 $('profile-import').onclick=async()=>{try{const raw=$('profile-transfer').value,s=decode(raw,index);if(!root.confirm('Replace all '+db.read().characters.length+' local Cosmic character(s) with '+s.characters.length+' from this backup, including stats, missions, relics and availability observations? Export your current backup first.'))return;await attempt(()=>db.import(raw),'Cosmic backup imported.',true);}catch(e){say('Import refused: '+e.message);}};
 const panels=new Set();
 function completion(parent,id,job){
  const m=index.get(id);if(!m)return;
  const box=document.createElement('div');box.className='cosmic-completion';parent.append(box);
  const label=document.createElement('label');label.textContent='Manual mission completion (#'+id+')';box.append(label);
  const sel=document.createElement('select');sel.setAttribute('aria-label','Mission completion #'+id);label.append(sel);
  option(sel,'unrecorded','Not recorded');option(sel,'complete','Completed (medal not recorded)');for(const medal of medals(m))option(sel,medal,'Completed · '+medal);
  const note=document.createElement('small');box.append(note);
  const obsLabel=document.createElement('label');obsLabel.textContent='Last in-game availability observation ('+job+', #'+id+')';box.append(obsLabel);
  const obs=document.createElement('select');obs.setAttribute('aria-label','Availability observation '+job+' #'+id);obsLabel.append(obs);
  for(const [value,label] of [['unknown','No observation / clear'],['available','Observed available'],['unavailable','Observed unavailable'],['missing-action','Game explicitly reported missing required action']])option(obs,value,label);
  const obsNote=document.createElement('small');box.append(obsNote);
  function refresh(){const p=db.active(),v=p?.missions[id],o=p?.availability[job+':'+id];obs.disabled=!p||!m.jobs.includes(job);obs.value=o?.status||'unknown';obsNote.textContent=(o?'Last recorded '+new Date(o.observedAt).toLocaleString()+'. ':'No observation recorded. ')+'Record what the game displayed for this character/job only. Availability can change; this is not a current unlock guarantee. Mark a missing action only if the game explicitly reports it.';sel.value=v?(v.medal??'complete'):'unrecorded';sel.disabled=!p;note.textContent=!p?'Select a character to record completion.':medals(m).length?'Record only your actual in-game result. Not a predicted medal.':'Completion only: medal or progression mechanics not established. No relic rewards inferred.';}
  sel.onchange=async()=>{const v=sel.value;if(await attempt(()=>db.record(id,v==='complete'?null:v),'Mission #'+id+' record saved.')){for(const update of panels){if(update.box.isConnected)update.refresh();else panels.delete(update);}document.dispatchEvent(new Event('cosmic-profile-record'));}else refresh();};
  obs.onchange=async()=>{const v=obs.value;if(await attempt(()=>db.observe(id,job,v,Date.now()),'Availability observation saved for '+job+' #'+id+'.')){for(const update of panels){if(update.box.isConnected)update.refresh();else panels.delete(update);}document.dispatchEvent(new Event('cosmic-profile-record'));}else refresh();};
  for(const update of panels)if(!update.box.isConnected)panels.delete(update);
  panels.add({box,refresh});refresh();
 }
 draw();if(db.blocked())say('Local Cosmic storage could not be read. Existing data was not overwritten. Import a valid backup explicitly or reload.');
 return {active:db.active,completion,
  snapshot:db.export,
  createShared:c=>attempt(()=>db.create(c.name,c.lodestone),'Command Center character copied.',true),
  restoreShared:(before,next)=>attempt(()=>{if(db.export()!==before)fail('Local data changed.');db.import(next);},'Shared character restored.',true),
  async saveCraft(job,s){const ok=await attempt(()=>db.saveStats(job,s),'Crafter stats saved for '+job+'.',true);return ok;},gatherStats(job){return db.active()?.stats[job]||null;}};
}
root.CosmicProfiles={KEY,TAG,ACTIVE_LIMIT,roster,empty,emptyContext,contextOK,atelierCandidates,catalog,validate,decode,store,statsOK,medals,craftJobs,gatherJobs,stages,tiers,relicProgress,tierBonus,mount};
if(typeof module!=='undefined')module.exports=root.CosmicProfiles;
})(globalThis);
