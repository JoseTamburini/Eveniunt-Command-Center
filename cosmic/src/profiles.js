/* Isolated Cosmic save, version 1. */
(function(root){
'use strict';
const KEY='eveniunt-cosmic-companion:save:v1',TAG='eveniunt-cosmic-companion',LIMIT=2000000;
const craftJobs=['CRP','BSM','ARM','GSM','LTW','WVR','ALC','CUL'],gatherJobs=['MIN','BTN','FSH'];
const own=(o,k)=>Object.hasOwn(o,k),fail=m=>{throw Error(m);};
const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
const shape=(o,ks)=>obj(o)&&Object.keys(o).length===ks.length&&ks.every(k=>own(o,k));
const whole=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const nameOK=n=>typeof n==='string'&&n===n.trim()&&n.length>=1&&n.length<=80&&!/[\u0000-\u001f\u007f]/.test(n);
const clone=o=>JSON.parse(JSON.stringify(o)),empty=()=>({app:TAG,version:1,active:null,characters:[]});
const fields={level:[1,100],craftsmanship:[1,9999],control:[1,9999],cp:[1,2000],gathering:[1,99999],perception:[1,99999],gp:[0,99999]};
const flags=['manipulation','heartAndSoul','quickInnovation','cosmicTool'];
function keys(job){if(craftJobs.includes(job))return ['level','craftsmanship','control','cp',...flags];if(gatherJobs.includes(job))return ['level','gathering','perception','gp'];fail('Unknown job.');}
function statsOK(job,s){const ks=keys(job);return shape(s,ks)&&ks.every(k=>own(fields,k)?whole(s[k],...fields[k]):typeof s[k]==='boolean');}
function catalog(craft,gather){
 const map=new Map();
 for(const rows of [craft,gather]){
  const seen=new Set();
  for(const m of rows){
   if(!whole(m.id,1,Number.MAX_SAFE_INTEGER)||seen.has(m.id)||typeof m.name!=='string'||!whole(m.silver,0,Number.MAX_SAFE_INTEGER)||!whole(m.gold,0,Number.MAX_SAFE_INTEGER))fail('Invalid mission identity.');
   seen.add(m.id);const prior=map.get(m.id);
   if(prior&&(prior.name!==m.name||prior.planet!==m.planet||prior.silver!==m.silver||prior.gold!==m.gold))fail('Conflicting mission identity.');
   map.set(m.id,{id:m.id,name:m.name,planet:m.planet,silver:m.silver,gold:m.gold});
  }
 }
 return map;
}
function medals(m){return m&&m.silver>0&&m.gold>0?['bronze','silver','gold']:[];}
function validate(s,index){
 if(!shape(s,['app','version','active','characters'])||s.app!==TAG||s.version!==1||!Array.isArray(s.characters)||s.characters.length>50)fail('Unsupported or invalid Cosmic save.');
 const ids=new Set(),names=new Set();
 for(const p of s.characters){
  if(!shape(p,['id','name','stats','missions','relic'])||typeof p.id!=='string'||!/^c[1-9][0-9]{0,8}$/.test(p.id)||ids.has(p.id)||!nameOK(p.name)||names.has(p.name.toLowerCase())||!obj(p.stats)||!obj(p.missions)||!shape(p.relic,[]))fail('Invalid character record or unsupported relic data.');
  ids.add(p.id);names.add(p.name.toLowerCase());
  for(const [job,st] of Object.entries(p.stats))if(!statsOK(job,st))fail('Invalid saved job stats.');
  for(const [id,record] of Object.entries(p.missions)){
   const m=index.get(Number(id));
   if(!m||String(m.id)!==id||!shape(record,['medal'])||(record.medal!==null&&!medals(m).includes(record.medal)))fail('Invalid mission record or unsupported medal.');
  }
 }
 if(s.characters.length?!ids.has(s.active):s.active!==null)fail('Invalid active character.');
 return s;
}
function decode(raw,index){if(typeof raw!=='string'||raw.length>LIMIT)fail('Cosmic save is too large or invalid.');return validate(JSON.parse(raw),index);}
function store(storage,index){
 let raw=null,state=empty(),blocked=false;
 try{raw=storage.getItem(KEY);if(raw!==null)state=decode(raw,index);}catch{blocked=true;}
 function commit(next,replace=false){
  validate(next,index);const value=JSON.stringify(next);if(value.length>LIMIT)fail('Cosmic save is too large.');
  if(blocked&&!replace)fail('Local save unreadable. Import a valid backup explicitly or reload.');
  if(storage.getItem(KEY)!==raw)fail('Cosmic save changed elsewhere. Reload before editing.');
  storage.setItem(KEY,value);raw=value;state=clone(next);blocked=false;
 }
 function edit(fn){const next=clone(state);fn(next);commit(next);}
 function profile(s){const p=s.characters.find(x=>x.id===s.active);if(!p)fail('Create or select a character first.');return p;}
 return {read:()=>clone(state),blocked:()=>blocked,active:()=>state.active===null?null:clone(profile(state)),
 create(name){edit(s=>{if(!nameOK(name))fail('Enter a character label (1–80 characters).');let n=1;while(s.characters.some(p=>p.id==='c'+n))n++;s.active='c'+n;s.characters.push({id:s.active,name,stats:{},missions:{},relic:{}});});},
 switch(id){edit(s=>{s.active=id;});},
 saveStats(job,st){edit(s=>{if(!statsOK(job,st))fail('Enter valid whole job stats.');profile(s).stats[job]=clone(st);});},
 record(id,medal){edit(s=>{if(!index.has(id))fail('Unknown mission.');const p=profile(s);if(medal==='unrecorded')delete p.missions[id];else p.missions[id]={medal};});},
 export(){if(blocked)fail('Local save unreadable; cannot export as a valid backup.');return JSON.stringify(state,null,2);},
 import(rawText){commit(decode(rawText,index),true);}
 };
}
function mount(document,craft,gather){
 const $=id=>document.getElementById(id),index=catalog(craft,gather);
 let storage;try{storage=root.localStorage;}catch{storage={getItem(){fail('Storage unavailable.');},setItem(){fail('Storage unavailable.');}};}
 const db=store(storage,index),status=$('profile-status'),picker=$('profile-select'),name=$('profile-name');
 const say=s=>status.textContent=s;
 function option(el,v,t){const o=document.createElement('option');o.value=v;o.textContent=t;el.append(o);}
 function drawCount(){const p=db.active();$('profile-count').textContent=p?Object.keys(p.missions).length+' / '+index.size+' exact mission IDs manually recorded complete.':'Guest mode: stats and mission results are not saved.';}
 const job=$('profile-gather-job');for(const j of gatherJobs)option(job,j,j);
 function gatherEditor(){const p=db.active(),s=p?.stats[job.value];for(const k of keys(job.value))$('profile-'+k).value=s?String(s[k]):'';$('profile-gather-save').disabled=!p;}
 function draw(){const s=db.read();picker.replaceChildren();option(picker,'','No character selected');for(const p of s.characters)option(picker,p.id,p.name);picker.value=s.active||'';picker.disabled=!s.characters.length;drawCount();gatherEditor();}
 function attempt(fn,success,switched=false){try{fn();if(switched){draw();document.dispatchEvent(new Event('cosmic-profile-change'));}else drawCount();say(success);return true;}catch(e){say('Not saved: '+e.message);return false;}}
 picker.onchange=()=>{if(!picker.value){picker.value=db.read().active||'';return;}if(!attempt(()=>db.switch(picker.value),'Character switched. Unsaved inputs and live attempts reset.',true))picker.value=db.read().active||'';};
 $('profile-create').onclick=()=>{if(attempt(()=>db.create(name.value.trim()),'Character created.',true))name.value='';};
 job.onchange=gatherEditor;
 $('profile-gather-save').onclick=()=>{if(attempt(()=>{const s={};for(const k of keys(job.value)){const v=$('profile-'+k).value;if(!/^[0-9]+$/.test(v))fail('Enter all gathering stats as whole numbers.');s[k]=Number(v);}db.saveStats(job.value,s);},'Gathering stats saved for '+job.value+'.'))document.dispatchEvent(new Event('cosmic-gather-stats'));};
 $('profile-export').onclick=()=>{try{$('profile-transfer').value=db.export();say('Backup prepared. Copy this JSON to a safe file; it contains character labels and progress.');}catch(e){say(e.message);}};
 $('profile-import').onclick=()=>{try{const raw=$('profile-transfer').value;decode(raw,index);if(!root.confirm('Replace all Cosmic characters, stats and completion records on this device? Export your current backup first.'))return;attempt(()=>db.import(raw),'Cosmic backup imported.',true);}catch(e){say('Import refused: '+e.message);}};
 const panels=new Set();
 function completion(parent,id){
  const m=index.get(id);if(!m)return;
  const box=document.createElement('div');box.className='cosmic-completion';parent.append(box);
  const label=document.createElement('label');label.textContent='Manual mission completion (#'+id+')';box.append(label);
  const sel=document.createElement('select');sel.setAttribute('aria-label','Mission completion #'+id);label.append(sel);
  option(sel,'unrecorded','Not recorded');option(sel,'complete','Completed (medal not recorded)');for(const medal of medals(m))option(sel,medal,'Completed · '+medal);
  const note=document.createElement('small');box.append(note);
  function refresh(){const p=db.active(),v=p?.missions[id];sel.value=v?(v.medal??'complete'):'unrecorded';sel.disabled=!p;note.textContent=!p?'Select a character to record completion.':medals(m).length?'Record only your actual in-game result. Not a predicted medal.':'Completion only: medal or progression mechanics not established. No relic rewards inferred.';}
  sel.onchange=()=>{if(attempt(()=>db.record(id,sel.value==='complete'?null:sel.value),'Mission #'+id+' record saved.')){for(const update of panels){if(update.box.isConnected)update.refresh();else panels.delete(update);}}else refresh();};
  for(const update of panels)if(!update.box.isConnected)panels.delete(update);
  panels.add({box,refresh});refresh();
 }
 draw();if(db.blocked())say('Local Cosmic storage could not be read. Existing data was not overwritten. Import a valid backup explicitly or reload.');
 return {active:db.active,completion,saveCraft(job,s){return attempt(()=>db.saveStats(job,s),'Crafter stats saved for '+job+'.');},gatherStats(job){return db.active()?.stats[job]||null;}};
}
root.CosmicProfiles={KEY,TAG,empty,catalog,validate,decode,store,statsOK,medals,craftJobs,gatherJobs,mount};
if(typeof module!=='undefined')module.exports=root.CosmicProfiles;
})(globalThis);
