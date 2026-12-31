/* Hosted only. No transfer without choosing both identities and confirming. */
(function(){
'use strict';
const $=id=>document.getElementById(id), picker=$('cc-roster'), note=$('cc-note');
const local=cosmicProfiles, P=CosmicProfiles, json=JSON.stringify;
const index=P.catalog(JSON.parse($('cosmic-data').textContent).missions,JSON.parse($('gather-data').textContent).missions);
const fail=message=>{throw Error(message);};
let view=null, busy=false;
const say=t=>note.textContent=t;
function inspect(raw){
  if(!raw)fail('Create a character in Command Center Settings first.');
  const doc=CC.checkDoc(raw);
  if(json(raw.modules?.cosmic)!==json(doc.modules.cosmic))fail('Unrecognized shared data. Export a backup before continuing.');
  return doc;
}
async function refresh(){
  view=null;picker.replaceChildren(new Option('Choose a Command Center character',''));
  const read=await CC.read();
  if(read.kind!=='indexeddb')fail('Shared transfer requires IndexedDB. Your local profiles remain available.');
  const doc=inspect(read.raw);
  for(const c of doc.chars)picker.add(new Option(c.name+' · '+c.id+(doc.modules.cosmic?.[c.id]?' · saved':''),c.id));
  view={doc,rev:read.rev};
  say(doc.chars.length?'Choose a character. Transfers are manual.':'Create a character in Command Center Settings first.');
}
function selected(){
  const c=view?.doc.chars.find(c=>c.id===picker.value);
  if(!c)fail('Refresh and choose a shared character.');
  return c;
}
function unpack(c){
  const slot=view.doc.modules.cosmic?.[c.id];
  if(slot===undefined)return null;
  if(slot.version!==1||slot.name!==c.name||slot.lodestone!==c.lodestone||!Array.isArray(slot.parts)||
     slot.parts.some(x=>typeof x!=='string'))fail('Shared identity or format changed. Check your backups before reusing this slot.');
  const s=P.decode(slot.parts.join(''),index);
  if(s.characters.length!==1||s.active!==c.id||s.characters[0].id!==c.id)fail('Shared character mismatch.');
  return s.characters[0];
}
function pack(c,p){
  const s=P.empty();
  s.active=c.id;
  s.characters=[{...p,id:c.id,name:c.name,lodestone:c.lodestone||p.lodestone}];
  const body=json(P.validate(s,index)),parts=[];
  for(let i=0;i<body.length;i+=12000)parts.push(body.slice(i,i+12000));
  return {version:1,name:c.name,lodestone:c.lodestone,parts};
}
async function transfer(push){
  const c=selected(), stored=unpack(c), p=local.active(), rev=view.rev;
  const before=local.snapshot();
  if(p?.lodestone&&c.lodestone&&p.lodestone!==c.lodestone)fail('Different Lodestone IDs. Select the matching characters.');
  if(push){
    if(!p)fail('Select a Cosmic character first.');
    if(stored?.lodestone&&p.lodestone!==stored.lodestone)fail('Shared Lodestone ID differs. Check both records.');
    const slot=pack(c,p);
    if(!confirm('Copy '+p.name+' ('+p.id+') into '+c.name+' ('+c.id+') in the shared save? '+(stored?'Replace the previous Cosmic snapshot.':'Create a shared Cosmic snapshot.')))return;
    const result=await CC.transact((raw,current,put)=>{
      if(!put||current!==rev||!raw||json(inspect(raw))!==json(view.doc)||before!==local.snapshot())fail('Data changed. Refresh and compare before saving.');
      const cosmic={...raw.modules.cosmic,[c.id]:slot};
      if(json(CC.checkModules({cosmic}).cosmic)!==json(cosmic))fail('Transfer would lose data.');
      if(stored)put('cosmic-previous-'+c.id,raw.modules.cosmic[c.id]);
      return {...raw,updated:Date.now(),modules:{...raw.modules,cosmic}};
    });
    if(!result.wrote)fail('No shared write confirmed. Refresh before retrying.');
  }else{
    if(!stored)fail('No shared Cosmic snapshot for this character.');
    const s=JSON.parse(before), target=p?.id;
    if(!target)fail('Create or select a local character to receive the snapshot.');
    if(p.lodestone&&stored.lodestone!==p.lodestone)fail('Check the local and shared Lodestone IDs first.');
    if(!confirm('Replace local progress and stats for '+p.name+' ('+target+') with '+c.name+' ('+c.id+')? Your current local backup will appear in the transfer box.'))return;
    const read=await CC.read();
    if(read.kind!=='indexeddb'||read.rev!==rev||json(inspect(read.raw))!==json(view.doc))fail('Shared data changed. Refresh first.');
    s.characters[s.characters.findIndex(x=>x.id===target)]={...stored,id:target,name:p.name};
    if(!await local.restoreShared(before,json(s)))fail('Local restore refused. Check the profile status.');
    $('profile-transfer').value=before;
  }
  await refresh();say(push?'Saved a shared snapshot.':'Restored into the selected local profile. Copy the previous backup from the transfer box.');
}
function bind(id,fn){
  $(id).onclick=async()=>{
    if(busy)return;
    busy=true;
    try{await fn();}catch(e){say(e.message);}finally{busy=false;}
  };
}
bind('cc-refresh',refresh);
bind('cc-send',()=>transfer(true));
bind('cc-load',()=>transfer(false));
bind('cc-use',async()=>{
  const c=selected();
  if(!confirm('Create a local Cosmic character for '+c.name+' ('+c.id+') using the shared name and Lodestone reference?'))return;
  const read=await CC.read();
  if(read.rev!==view.rev||json(inspect(read.raw))!==json(view.doc))fail('Shared data changed. Refresh first.');
  if(await local.createShared(c))say('Created a local character. Use Restore to load saved progress.');
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>say('Offline installation unavailable. Use the standalone file.'));
})();