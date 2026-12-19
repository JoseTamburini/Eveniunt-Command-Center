/* The bridge and the simulator run in an isolated offline worker. */
(function () {
  'use strict';
  const $=id=>document.getElementById(id);
  const C=globalThis.CosmicCore, profiles=globalThis.cosmicProfiles;
  const data=JSON.parse($('cosmic-data').textContent);
  const form=$('craft'), result=$('result'), status=$('status');
  let loadedJob=null;
  let worker, workerUrl, rows=[], ready=false, pending=false, seq=0, selected=null, missionIndex;
  const text=(tag,value,parent)=>{const n=document.createElement(tag);n.textContent=value;parent.append(n);return n;};
  function workerMain() {
    const C=globalThis.CosmicCore;
    let data, bridge;
    const solve=C.rotationCache();
    self.onmessage=async ({data:d})=>{
      try {
        if(d.kind==='init'){
          data=d.data;
          await wasm_bindgen({module_or_path:d.bytes});
          bridge=wasm_bindgen;
          const recipes=Object.keys(data.cosmic).map(id=>{
            const row=C.call(bridge,'recipe',Number(id),'en');
            if(!row || row.id!==Number(id)) throw new Error('Missing or mismatched solver recipe: '+id);
            return row;
          });
          self.postMessage({kind:'ready',rows:C.inventory(data,recipes)});
        } else if(d.kind==='guide'||d.kind==='snapshot'||d.kind==='solve'){
          const row=C.call(bridge,'recipe',d.id,'en');
          if (!row || row.id!==d.id) throw new Error('Recipe identity mismatch.');
          const req=C.request(data,row,d.fields);
          const settings=C.call(bridge,'settings',JSON.stringify(req));
          const finalReq=C.setTarget(req,data.cosmic[d.id],settings,d.fields.target);
          if(d.kind==='snapshot'){
            const st=C.snapshotSettings(data,row,finalReq,settings,d.fields.cosmicTool);
            self.postMessage({kind:'snapshot',seq:d.seq,st,target:finalReq.targetQuality});return;
          }
          if(d.kind==='guide'){
            const st=C.guideSettings(data,row,finalReq,settings,d.fields.cosmicTool);
            self.postMessage({kind:'guide',seq:d.seq,st,target:finalReq.targetQuality});return;
          }
          const solved=solve(bridge,finalReq,d.fields.cosmicTool);
          const {value:evaluated}=C.refine(bridge,globalThis.CS,data,row,finalReq,solved.actions,d.fields.cosmicTool);
          self.postMessage({kind:'result',seq:d.seq,value:evaluated});
        }
      } catch(e){self.postMessage({kind:'error',seq:d.seq,message:String(e.message||e)});}
    };
  }
  const statKeys=['level','craftsmanship','control','cp'], flagKeys=['manipulation','heartAndSoul','quickInnovation','cosmicTool'];
  function loadStats(force=false){
    const job=selected?C.jobs[selected.job]:null,p=profiles?.active();
    $('profile-craft-save').disabled=!p||!job||pending||!ready;
    $('craft-stat-source').textContent=p&&job?(p.stats[job]?'Saved effective stats for '+job+' available. Workbook edits override this attempt.':'No saved effective stats for '+job+'. Verify every workbook value before solving.'):'Guest or no recipe: verify all manual stats before solving.';
    if(!p||!job||(!force&&loadedJob===job))return;
    loadedJob=job;const s=p.stats[job];
    for(const k of statKeys)$(k).value=s?String(s[k]):$(k).defaultValue;
    for(const k of flagKeys)$(k).checked=s?s[k]:$(k).defaultChecked;
  }
  $('profile-craft-save').onclick=()=>{if(!selected||pending)return;const s={};try{
    for(const k of statKeys){if(!/^[0-9]+$/.test($(k).value))throw Error('Enter whole crafter stats.');s[k]=Number($(k).value);}
    for(const k of flagKeys)s[k]=$(k).checked;
    profiles.saveCraft(C.jobs[selected.job],s).then(ok=>{if(ok)loadStats();});
  }catch(e){$('profile-status').textContent='Not saved: '+e.message;}};
  document.addEventListener('cosmic-profile-change',()=>{
    ++seq;clear();loadedJob=null;$('initialQuality').value='0';$('target').value='auto';$('adversarial').checked=false;
    for(const k of statKeys)$(k).value=$(k).defaultValue;for(const k of flagKeys)$(k).checked=$(k).defaultChecked;
    if(pending){boot();return;}if(ready)filter();
  });
  function updateModeAvailability(){
    const unavailable=pending||!ready,level100=Number($('level').value)===100;
    $('solve').disabled=unavailable||!selected;
    $('start-guide').disabled=unavailable||!selected?.expert||!level100;
    $('start-snapshot').disabled=unavailable||!(selected?.expert||selected?.mm>0)||!level100;
    $('guide-limit-note').hidden=!(ready&&selected&&(selected.expert||selected.mm>0)&&!level100);
  }
  function lock(on){
    pending=on;
    // Manual completion is owned by the profile panel, not by the solver.
    for(const el of form.querySelectorAll('input,select,button'))
      if(!el.closest('.cosmic-completion'))el.disabled=on||!ready;
    $('cancel').disabled=!on;
    $('profile-craft-save').disabled=on||!ready||!selected||!profiles?.active();
    updateModeAvailability();
    $('initialQuality').disabled=on||!ready||!selected||!selected.ingredients?.some(i=>i.hqable);
  }
  function clear(){result.replaceChildren();$('guide-session').replaceChildren();status.textContent='';}
  function fail(message){clear();status.textContent=message;lock(false);}
  function stopWorker(){
    if(worker)worker.terminate();
    if(workerUrl)URL.revokeObjectURL(workerUrl);
    worker=null;workerUrl=null;
  }
  function boot(){
    stopWorker(); ready=false; lock(false); status.textContent='Loading the offline solver…';
    try{
      missionIndex=C.catalog(data);
      const parts=['raphael-glue','engine','core'].map(id=>$(id).textContent);
      const src=parts.join('\n;\n')+'\n;('+workerMain.toString()+')();';
      workerUrl=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
      const mine=worker=new Worker(workerUrl);
      mine.onerror=e=>{if(worker===mine){stopWorker();ready=false;fail('Solver worker failed: '+e.message);$('retry').hidden=false;}};
      mine.onmessage=({data:d})=>{
        if(worker!==mine)return;
        if(d.kind==='ready'){
          URL.revokeObjectURL(workerUrl);workerUrl=null;
          rows=d.rows;ready=true;lock(false);filter();
          status.textContent=rows.length+' Cosmic recipes loaded from the pinned solver.';
          $('retry').hidden=true;
        }else if(d.kind==='result'&&d.seq===seq){lock(false);show(d.value);}
        else if(d.kind==='guide'&&d.seq===seq){lock(false);showGuide(d.st,d.target);}
        else if(d.kind==='snapshot'&&d.seq===seq){lock(false);showSnapshot(d.st,d.target);}
        else if(d.kind==='error'&&(d.seq===seq||d.seq===undefined)){
          if(ready&&result.childElementCount){$('guide-session').replaceChildren();status.textContent=d.message;lock(false);}else fail(d.message);
          if(!ready){stopWorker();$('retry').hidden=false;}
        }
      };
      const raw=atob($('raphael-wasm').textContent.trim()), bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      mine.postMessage({kind:'init',data,bytes},[bytes.buffer]);
    }catch(e){stopWorker();fail('Unable to start solver: '+e.message);$('retry').hidden=false;}
  }
  function option(el,value,label,search={}){const o=document.createElement('option');o.value=value;o.textContent=label;Object.assign(o.dataset,search);el.append(o);}
  const names={'sinus-ardorum':'Sinus Ardorum',phaenna:'Phaenna',oizys:'Oizys',auxesia:'Auxesia'};
  C.planets.forEach(p=>option($('planet'),p,names[p]));
  C.jobs.forEach((j,i)=>option($('job'),i,j));
  C.ranks.forEach(r=>option($('rank'),r,r));
  function refreshTarget(preserve){
    const t=$('target'),old=t.value,scaled=Number($('level').value)<100;
    t.replaceChildren();
    option(t,'auto',selected&&selected.tiers&&!scaled?'Highest listed tier':'Full quality');
    if(selected&&selected.tiers&&!scaled){selected.tiers.forEach((q,i)=>option(t,i+1,'Tier '+(i+1)+' ('+q+')'));option(t,'full','Full quality');}
    if(preserve&&[...t.options].some(o=>o.value===old))t.value=old;
    $('scaled-tier-note').hidden=!(selected&&selected.tiers&&scaled);
  }
  function select(){
    const oldId=selected?.id;
    selected=rows.find(r=>String(r.id)===$('recipe').value)||null;
    loadStats();
    if(selected?.id!==oldId)$('initialQuality').value='0';
    const hq=!!selected?.ingredients?.some(i=>i.hqable);
    $('iq-label').hidden=!hq;
    $('initialQuality').disabled=!ready||pending||!hq;
    refreshTarget(selected?.id===oldId);
    $('summary').textContent=selected?names[selected.planet]+' · '+C.jobs[selected.job]+' · Class '+selected.rank+' · '+(selected.expert?'Expert':'Normal')+' · Recipe '+selected.id:'No matching Cosmic recipe.';
    updateModeAvailability();
    const details=$('mission-details');details.replaceChildren();
    if(!selected)return;
    const m=missionIndex.byId.get(selected.missionId);
    text('h3',m.name+' · Mission #'+m.id,details);
    profiles?.completion(details,m.id,C.jobs[selected.job]);
    text('p',globalThis.CosmicSearch.eligibilityNote(globalThis.CosmicSearch.eligibility(profiles?.active(),m,C.jobs[selected.job],selected)),details);
    text('p','Minimum mission level: '+m.minLevel+' · '+(m.synced?'Level synced':'Not level synced')+
      ' · '+(m.timeLimitSec?m.timeLimitSec+' seconds (source time limit)':'No nonzero time limit in source'),details);
    text('p','Source score requirements: Silver '+(m.silver||'not listed (0)')+' · Gold '+(m.gold||'not listed (0)')+
      '. Recipe quality is not a mission medal prediction.',details);
    try{const duty=C.craftDuty(data,selected,m);if(duty.action){const name=duty.action==='MaterialMiracle'?'Material Miracle':'Stellar Steady Hand';
      text('p',name+' · '+duty.charges+' source-listed charges. Check actual remaining uses in game. '+(duty.action==='MaterialMiracle'?'45-second favorable-condition effect; fixed macros do not model its activation or expiry.':'Next three steps guaranteed success per action description; check the live effect.'),details);}}
    catch(e){text('p','Duty-action data unavailable: '+e.message,details);}
    if(m.previousMission!==null)text('p','Previous mission in source: #'+m.previousMission+' '+missionIndex.byId.get(m.previousMission).name,details);
    for(const o of m.objectives){
      if(o.text)text('p',o.text,details);
      if(o.items?.length)text('p',o.items.map(i=>i.quantity+' × '+i.name).join(' · '),details);
    }
    try{
      const materials=C.recipeMaterials(data,selected,m);
      const block=text('section','',details);block.id='recipe-materials';
      text('h4','Materials per synthesis',block);
      text('p','Output: '+materials.quantity+' × '+selected.name+' (item #'+materials.output+').',block);
      const list=text('ul','',block);
      for(const i of materials.ingredients)text('li',i.amount+' × '+i.name.trim()+' (item #'+i.item+')'+(i.hqable?' · HQ input supported by solver':''),list);
      text('small','Pinned recipe and item sheets; per synthesis, not total mission requirements or current inventory.',block);
    }catch(e){text('p','Recipe materials unavailable: '+e.message,details);}
    try{
      const supply=C.normalizedSupply(m);
      if(supply.length)text('p','Initial mission supplies: '+supply.map(s=>s.count+' × '+s.name+' (item #'+s.item+')').join(' · ')+'. These are supplied at the start, not current inventory.',details);
    }catch(e){text('p','Mission supply identities unavailable: '+e.message,details);}
    if(m.id>=496&&m.id<=511){
      const back=text('button','Open gathering mission #'+m.id,details);back.type='button';back.id='dual-open-gathering';
      const note=text('p','',details);note.setAttribute('role','status');
      back.onclick=()=>{if(pending){note.textContent='Finish or cancel the solver before navigating.';return;}
        if(!globalThis.cosmicOpenGather?.(m.id))note.textContent='Exact gathering mission unavailable.';};
    }
    text('small','Pinned crafting data; unlock conditions, medal mechanics and gameplay accuracy have not been independently verified. Gathering inventory is separate below.',details);
  }
  function filter(){
    const p=$('planet').value,j=$('job').value,r=$('rank').value,q=$('query').value.trim().toLowerCase();
    const previous=$('recipe').value, el=$('recipe');el.replaceChildren();
    const profile=profiles?.active(),recordMode=$('craft-record-filter').value;
    $('craft-filter-note').textContent=globalThis.CosmicSearch.filterNote(recordMode);
    function searchRow(x,m){
      const materials=data.materials[x.id];
      return {value:String(x.id),textContent:x.name+' '+m.name+' '+C.jobs[x.job]+' '+names[x.planet],
       dataset:{searchMission:String(m.id),searchRecipe:String(x.id),searchItem:[materials?.output,...(materials?.ingredients||[]).map(i=>i.item)].filter(Boolean).join(' '),
       searchText:(materials?.ingredients||[]).map(i=>i.name).join(' ')}};
    }
    const matches=rows.filter(x=>{
      const m=missionIndex.byId.get(x.missionId);
      return (!p||x.planet===p)&&(j===''||String(x.job)===j)&&(!r||x.rank===r)&&
        globalThis.CosmicSearch.recordMatches(recordMode,profile,m,C.jobs[x.job],x)&&(!q||globalThis.CosmicSearch.match(searchRow(x,m),q));
    });
    const mission=$('mission'), oldMission=mission.value;
    const found=new Map(matches.map(x=>[x.missionId,missionIndex.byId.get(x.missionId)]));
    mission.replaceChildren();option(mission,'','All matching missions');
    for(const m of found.values())option(mission,m.id,m.name+' · '+C.jobs[m.job]+' · '+names[m.planet]+' '+m.rank+' · Mission #'+m.id,{searchMission:String(m.id)});
    if(found.has(Number(oldMission)))mission.value=oldMission;
    $('mission-count').textContent=found.size+' matching crafting missions';
    const list=matches.filter(x=>!mission.value||String(x.missionId)===mission.value);
    for(const x of list)option(el,x.id,x.name+' · '+C.jobs[x.job]+' · '+names[x.planet]+' '+x.rank+' · #'+x.id,searchRow(x,missionIndex.byId.get(x.missionId)).dataset);
    if(list.some(x=>String(x.id)===previous))el.value=previous;
    $('count').textContent=list.length+' matching recipes';
    select();
  }
  // Navigation uses the exact mission and recipe, never fuzzy names. When
  // changing crafting jobs load the active character's saved stats as usual.
  globalThis.cosmicOpenCraft=(missionId,recipeId,outputItem)=>{
    if(!ready||pending)return false;
    const target=rows.find(r=>r.missionId===missionId&&r.id===recipeId);
    if(!target||target.itemId!==outputItem||target.stellarMission!==missionId||!missionIndex.byId.get(missionId)?.recipes.includes(recipeId))return false;
    const prior=selected?.id;
    $('planet').value=target.planet;$('job').value=String(target.job);$('rank').value=target.rank;
    $('query').value='mission #'+missionId;$('mission').value='';$('craft-record-filter').value='';filter();
    $('mission').value=String(missionId);filter();$('recipe').value=String(recipeId);select();
    if(selected?.id!==recipeId)return false;
    if(prior!==recipeId)clear();
    $('recipe').focus();return true;
  };
  function show(v){
    clear();
    status.textContent=v.normalOk?'Normal-condition simulation reached the target.':'Normal-condition simulation did not reach the target.';
    text('h2','Macro result',result);
    text('p','Progress '+Math.min(v.progress,v.maxProgress)+' / '+v.maxProgress+' · Quality '+Math.min(v.quality,v.maxQuality)+' / '+v.maxQuality+' · Target '+v.target,result);
    if(v.progress>v.maxProgress||v.quality>v.maxQuality)
      text('small','Modeled gains may exceed the gauge caps; displayed progress and quality are capped.',result);
    if(v.tier!==null)text('p','Recipe quality tier '+v.tier+' of 3 (not a mission medal prediction).',result);
    if(v.refinement)text('p','Reordered expert actions. Original Normal quality '+v.refinement.from+' and '+v.refinement.hits+' modeled target hits in 3,000 trials. The comparison uses the same seeds.',result);
    if(v.sample)text('p','Expert model: '+v.sample.hits+' / '+v.sample.n+' reached target; '+v.sample.finished+' completed. Model estimates are not in-game guarantees. Start the separate manual expert guide for condition-based decisions.',result);
    if(!v.complete||!v.normalOk||(v.sample&&v.sample.hits!==v.sample.n))text('p','Do not treat this macro as reliable. Verify conditions and requirements in game.',result);
    for(const [i,card] of v.cards.entries()){
      const section=document.createElement('section');section.className='card';result.append(section);
      text('h3','Macro '+(i+1)+' · '+card.duration+' s',section);
      const area=text('textarea',card.text,section);area.value=card.text;area.readOnly=true;area.rows=Math.min(15,card.text.split('\n').length);area.setAttribute('aria-label','Macro '+(i+1)+' text');
      const b=text('button','Copy macro '+(i+1),section);b.type='button';
      b.onclick=async()=>{try{await navigator.clipboard.writeText(area.value);b.textContent='Copied';}catch{area.focus();area.select();b.textContent='Selected: copy manually';}};
    }
  }
  function showGuide(st,target){
    clear();status.textContent='Manual expert guide ready.';
    const E=new Function($('engine').textContent+'\nreturn globalThis.CS;')();
    const box=$('guide-session');let state=E.initialState(st);
    text('h2','Manual expert guide',box);
    text('p','Start a fresh craft with the selected recipe and effective stats. Record every action, including failures. Compare the displayed gauges and active buffs before trusting each suggestion. If anything differs, stop and restart the guide on a new craft. Specialist actions and Material Miracle are excluded; do not use them while tracking. No automatic game interaction, medal prediction or estimated whole-craft success.',box);
    const stepBox=text('div','',box);
    function draw(){
      stepBox.replaceChildren();
      text('p','Modeled progress '+Math.min(state.progress,st.maxProgress)+' / '+st.maxProgress+' · Quality '+Math.min(state.quality,st.maxQuality)+' / '+st.maxQuality+' · Target '+target+' · Durability '+state.durability+' / '+st.maxDurability+' · CP '+state.cp+' / '+st.maxCp,stepBox);
      text('p','Step '+(state.step+1)+' · Inner Quiet '+state.iq+' · Innovation '+state.inno+' · Veneration '+state.vene+' · Great Strides '+state.gs+' · Waste Not '+state.wn+' · Manipulation '+state.manip+' · Muscle Memory '+state.mume+' · Final Appraisal '+state.fa+' · Expedience '+state.exped+' · Trained Perfection '+(state.tp?'active':'inactive')+' · Stellar Steady Hand '+state.ssh+' (charges '+state.sshCharges+')',stepBox);
      if(state.done){text('p',state.done===1?(state.quality>=target?'Modeled craft completed at target.':'Modeled craft completed below target.'):'Modeled craft failed.',stepBox);return;}
      const condLabel=text('label','Observed crafting condition',stepBox),cond=text('select','',condLabel);
      cond.id='guide-condition';option(cond,'','Select observed condition');
      E.COND_NAMES.forEach((name,i)=>{if(i===0||(st.condFlag&(1<<i)))option(cond,i,name);});
      const confirmLabel=text('label','',stepBox),confirm=document.createElement('input');confirm.type='checkbox';confirm.id='guide-confirm';confirmLabel.append(confirm,' I checked the live gauges, buffs and remaining charges; they match this tracked state.');
      const choices=text('div','',stepBox);choices.id='guide-options';
      function compare(){
        choices.replaceChildren();if(!confirm.checked||cond.value==='')return;
        try{
          const observed=C.guideState(E,st,state,cond.value),v=C.guideOptions(E,st,observed,target);
          text('p',v.reason,choices);
          const label=text('label','Action actually taken (choose after checking in game)',choices),actions=text('select','',label);actions.id='guide-action';option(actions,'','Select action');
          const list=[...v.options].sort((a,b)=>Number(b.key===v.recommended)-Number(a.key===v.recommended)||Number(!!a.risk)-Number(!!b.risk)||b.rate-a.rate||a.name.localeCompare(b.name));
          for(const o of list)option(actions,o.key,(o.key===v.recommended?'Suggested: ':'')+o.name+(o.risk?' / '+o.risk:''));
          const detail=text('p','Select an action to compare its modeled immediate outcome.',choices);detail.id='guide-preview';
          const outcomeLabel=text('label','Observed action outcome',choices),outcome=text('select','',outcomeLabel);outcome.id='guide-outcome';option(outcome,'','Select outcome');option(outcome,'success','Success');option(outcome,'failure','Failure');
          const advance=text('button','Record action and continue',choices);advance.type='button';advance.id='guide-advance';advance.disabled=true;
          const preview=()=>{const o=list.find(x=>x.key===actions.value);outcome.value='';advance.disabled=true;detail.textContent=o?'Modeled immediate success rate '+o.rate+'%; CP cost '+o.cp+'; durability cost '+o.dur+'. On success: progress '+o.progress+', quality '+o.quality+', CP '+o.nextCp+', durability '+o.nextDur+'. '+(o.risk?'Warning: '+o.risk+'.':'This is not a full-craft reliability estimate.'):'Select an action to compare its modeled immediate outcome.';};
          actions.onchange=preview;outcome.onchange=()=>{advance.disabled=!actions.value||!outcome.value;};
          advance.onclick=()=>{advance.disabled=true;try{state=C.guideAdvance(E,st,observed,actions.value,outcome.value);draw();}catch(e){detail.textContent=e.message;advance.disabled=true;}};
          if(v.recommended){actions.value=v.recommended;preview();}
        }catch(e){text('p',e.message,choices);}
      }
      cond.onchange=()=>{confirm.checked=false;compare();};confirm.onchange=compare;
    }
    draw();
  }

  function showSnapshot(st,target){
    $('guide-session').replaceChildren();status.textContent='Live crafting comparison ready.';
    const E=new Function($('engine').textContent+'\nreturn globalThis.CS;')();
    const box=$('guide-session');
    text('h2','Live crafting comparison',box);
    text('p','Mission #'+st.duty.mission+' · Recipe #'+st.duty.recipe+' · '+(st.expert?'Expert':'Normal')+' · Quality target '+target,box);
    text('p','Enter actual current state. Compare one ordinary action at the observed condition and optional conditional two-action target finishes and bounded resource-reservation scenarios; no next-condition, duty activation or complete rotation prediction. Specialist and unlisted active effects must be absent. After an actual action, optionally load a modeled proposal, correct it against the game and explicitly confirm again. No timer or next condition is predicted.',box);
    if(st.duty.action==='MaterialMiracle')text('p','Material Miracle: '+st.duty.charges+' source-listed uses. Observe remaining charges and timer in game. The tooltip describes a 45-second effect with Good, Sturdy, Centered, Pliant, Primed or Malleable conditions. No probability distribution or activation model is assumed.',box);
    const inputs={},field=(parent,key,label,lo,hi,val='')=>{
      const l=text('label',label,parent),e=text('input','',l);e.id='snapshot-'+key;e.type='number';e.min=lo;e.max=hi;e.step=1;e.value=val;inputs[key]=e;return e;
    },selectField=(parent,key,label,options)=>{
      const l=text('label',label,parent),e=text('select','',l);e.id='snapshot-'+key;option(e,'','Choose');for(const [v,n] of options)option(e,v,n);inputs[key]=e;return e;
    };
    const notice=text('p','Enter the observed state below.',box);notice.id='snapshot-reconciliation';notice.setAttribute('role','status');
    const reset=text('button','Reset live comparison',box);reset.type='button';reset.onclick=()=>showSnapshot(st,target);
    const gauges=text('fieldset','',box);text('legend','Observed gauges',gauges);
    for(const [key,label,lo,hi] of [['step','Displayed step',1,9999],['progress','Current progress (of '+st.maxProgress+')',0,st.maxProgress-1],['quality','Current quality (of '+st.maxQuality+')',0,st.maxQuality],['durability','Current durability (of '+st.maxDurability+')',1,st.maxDurability],['cp','Current CP (of '+st.maxCp+')',0,st.maxCp],['iq','Inner Quiet',0,10]])field(gauges,key,label,lo,hi);
    selectField(gauges,'condition','Observed condition',E.COND_NAMES.map((name,i)=>[i,name]).filter(([i])=>i===0||(st.condFlag&(1<<i))||(st.duty.action==='MaterialMiracle'&&E.MM_CONDS.includes(i))));
    field(gauges,'mmSeconds','Material Miracle seconds remaining (0 if inactive)',0,45,0).disabled=st.duty.action!=='MaterialMiracle';
    field(gauges,'ssh','Stellar Steady Hand steps remaining (0 if inactive)',0,5,0).disabled=st.duty.action!=='StellarSteadyHand';
    if(st.duty.action){
      field(gauges,'observedCharges','Observed remaining duty charges (blank if unknown)',0,st.duty.charges);
      text('p','Enter the displayed charge count only if known. No automatic deduction or synthesis reset is assumed.',gauges);
    }
    if(st.duty.action==='MaterialMiracle'){
      const scenario=selectField(gauges,'scenarioCondition','Optional hypothetical continuation (not the observed condition)',[[0,'Normal baseline only'],...E.MM_CONDS.map(i=>[i,E.COND_NAMES[i]])]);
      scenario.value='0';
      text('p','Compare Normal with one selected favorable scenario while Material Miracle is active. The selected condition is repeated after steps unless the engine models a forced condition; neither scenario predicts what the game will do.',gauges);
      inputs.mmSeconds.addEventListener('input',()=>{if(Number(inputs.mmSeconds.value)<=0)scenario.value='0';});
    }
    const buffs=text('fieldset','',box);text('legend','Active buffs and action combo (enter 0 for inactive)',buffs);
    for(const [key,label,max] of [['inno','Innovation',6],['vene','Veneration',6],['gs','Great Strides',5],['wn','Waste Not',10],['manip','Manipulation',10],['mume','Muscle Memory',7],['fa','Final Appraisal',7],['exped','Expedience',1]])field(buffs,key,label,0,max,0);
    selectField(buffs,'combo','Current action combo',[[0,'None'],[1,'Basic Touch'],[2,'Standard Touch after Basic Touch'],[3,'Observe']]);
    selectField(buffs,'tp','Trained Perfection state',[['unused','Not used'],['active','Active'],['spent','Used and consumed']]);
    const label=text('label','',box),confirm=document.createElement('input');confirm.type='checkbox';confirm.id='snapshot-confirm';label.append(confirm,' I verified every live value, the exact recipe and effective stats; no unmodeled active effects.');
    const out=text('div','',box);out.id='snapshot-output';out.setAttribute('role','status');
    function compare(){
      out.replaceChildren();if(!confirm.checked)return;
      try{
        const fields=Object.fromEntries(Object.entries(inputs).map(([k,e])=>[k,e.value]));fields.confirm=true;
        const v=C.snapshotCompare(E,st,fields,target);
        text('p','Remaining progress '+v.remainingProgress+' · Remaining target quality '+v.remainingQuality+' · Observed '+v.condition+'. '+(v.finish.length?'At least one modeled guaranteed-rate action finishes at target now.':'No modeled guaranteed-rate action finishes at target now; compare immediate outcomes.'),out);
        if(st.duty.action)text('p','Observed remaining duty charges: '+(v.observedCharges===null?'unknown':v.observedCharges)+' / '+st.duty.charges+' source-listed. Re-observe after use or reset; no activation inferred.',out);
        text('p','Immediate modeled outcomes; categories are not a long-term ranking. '+(v.ssh?'Two-action scenarios withheld while Steady Hand is active; observe the effect again.':'Conditional two-action finishes: '+v.conditionalFinish.length+' first-action options. These are examples under hypothetical next observations, not predictions of condition reachability, timer, probability or full-craft reliability.'),out);
        if(v.finish.length)text('p','Target finishes: '+v.options.filter(o=>v.finish.includes(o.key)).map(o=>o.name).join(', '),out);
        const choose=selectField(out,'choice','Compare ordinary action',v.options.map(o=>[o.key,(v.finish.includes(o.key)?'Finishes at target: ':o.tags.includes('Failure risk')?'Failure risk: ':o.tags.includes('Below-target finish')?'Below-target finish: ':o.finishAfter.length?'Conditional finish: ':'')+o.name]));delete inputs.choice;
        const detail=text('p','Choose an action.',out);detail.id='snapshot-preview';
        const scenario=text('p','',out);scenario.id='snapshot-finish-scenarios';
        const reserve=text('p','',out);reserve.id='snapshot-reservation';
        const alternate=text('p','',out);alternate.id='snapshot-alternate-reservation';
        const actions=text('div','',out);
        const describe=o=>'progress '+o.progress+', quality '+o.quality+', CP '+o.cp+', durability '+o.durability+'; '+o.outcome;
        choose.onchange=()=>{
          actions.replaceChildren();
          const o=v.options.find(x=>x.key===choose.value);
          detail.textContent=o?'Modeled action success rate '+o.rate+'%; CP cost '+o.cp+'; durability cost '+o.durability+'. On success: '+describe(o.success)+'. '+(o.failure?'On failure: '+describe(o.failure)+'. ':'')+' '+o.tags.join(' · ')+'. Check the live state before acting.':'Choose an action.';
          scenario.textContent=o?.finishAfter.length?'If the first action succeeds as modeled and the next observed condition is: '+o.finishAfter.map(f=>f.condition+': '+f.name+' (remaining CP '+f.cp+', durability '+f.durability+')').join('; ')+'. Reconfirm every live value before the second action.':o?(v.ssh?'Conditional finish withheld for active Steady Hand.':'No two-action target finish found under the evaluated scenarios; longer or risky paths may exist.') :'';
          const r=o?.reservation;
          const describePath=w=>w.actions.map(a=>a.name+' ['+a.condition+': CP '+a.cp+', durability '+a.durability+']').join(' → ')+'; final quality '+w.quality;
          reserve.textContent=r?'Resource scenario after this action (CP '+r.startingCp+', durability '+r.startingDurability+'): at most '+r.horizon+' further deterministic-rate actions. Engine-modeled forced conditions; otherwise hypothetical Normal after a step. Off-step actions retain the scenario condition. '+(v.mmSeconds?'Normal may not be reachable while Material Miracle remains active; its expiry is not modeled. ':'')+''+(r.target?'Target finish example: '+describePath(r.target)+'. ':r.progress?'Progress-only finish example (below target by '+r.progress.shortfall+'; not a target recommendation): '+describePath(r.progress)+'. ':'No progress finish found within this search. ')+(r.target?'':'No target finish found within this search. ')+(r.limited?'Search transition cap reached. ':'')+'Not a minimum resource requirement, prediction or proof of infeasibility. Reconfirm actual conditions, effects and resources after every action.':o?'Resource scenario withheld for risky, terminal, step-limit or active Steady Hand states.':'';
          const ar=o?.alternateReservation;
          alternate.textContent=ar?'Alternative '+ar.scenario+' scenario: '+(ar.target?'Target finish example: '+describePath(ar.target)+'. ':ar.progress?'Progress-only finish example (below target by '+ar.progress.shortfall+'): '+describePath(ar.progress)+'. ':'No progress finish found within this search. ')+(ar.target?'':'No target finish found within this search. ')+(ar.limited?'Search transition cap reached. ':'')+'Repeated hypothetical condition with engine-forced exceptions; not a prediction or proof of infeasibility. Reconfirm in game.':'';
          if(!o)return;
          for(const [name,p] of [['success',o.proposedSuccess],['failure',o.proposedFailure]]){
            if(!p)continue;
            const b=text('button','Actual '+name+' — load proposed state',actions);b.type='button';b.id='snapshot-propose-'+name;
            b.onclick=()=>{
              if(!confirm.checked)return;
              for(const [k,value] of Object.entries(p))if(inputs[k])inputs[k].value=String(value);
              confirm.checked=false;out.replaceChildren();
              notice.textContent='Unconfirmed modeled state after '+o.name+' ('+name+'). Check and correct every gauge and buff; enter the next observed condition and applicable duty duration. Then confirm.';
              inputs.condition.focus();
            };
          }
        };
      }catch(e){text('p',e.message,out);}
    }
    for(const e of Object.values(inputs))e.addEventListener('input',()=>{confirm.checked=false;out.replaceChildren();
      if(!notice.textContent.startsWith('Unconfirmed modeled state'))notice.textContent='Unconfirmed live inputs. Verify all values before comparing.';
    });
    confirm.onchange=()=>{compare();if(confirm.checked&&out.querySelector('#snapshot-choice'))notice.textContent='Confirmed live inputs; reconfirm after any action or effect change.';
      else if(!notice.textContent.startsWith('Unconfirmed modeled state'))notice.textContent='Unconfirmed live inputs. Verify all values before comparing.';
    };
  }
  $('craft-clear-filters').onclick=()=>{
    if(!ready||pending)return;
    const prior=selected?.id;
    for(const id of ['planet','job','rank','query','mission','craft-record-filter'])$(id).value='';
    filter();
    // Broadening the search should not discard an unchanged recipe's rotation.
    if(selected?.id!==prior)clear();
  };
  form.addEventListener('input',e=>{
    if(!ready||pending)return;
    const id=e.target.id,prior=selected?.id;
    if(['planet','job','rank','query','mission','craft-record-filter'].includes(id)){
      filter();if(selected?.id!==prior)clear();
    }else if(id==='recipe'){
      select();if(selected?.id!==prior)clear();
    }else if([...statKeys,...flagKeys,'adversarial','initialQuality','target'].includes(id)){
      clear();
      if(id==='level'){refreshTarget(true);updateModeAvailability();}
    }
    // Unrelated controls (including manual completion) cannot invalidate a rotation.
  });
  document.addEventListener('cosmic-profile-record',()=>{if(!ready||pending||!$('craft-record-filter').value)return;const prior=selected?.id;filter();if(selected?.id!==prior)clear();});
  form.addEventListener('submit',e=>{
    e.preventDefault();if(!ready||pending||!selected)return;
    const kind=e.submitter?.id==='start-guide'?'guide':e.submitter?.id==='start-snapshot'?'snapshot':'solve';
    if(kind==='snapshot'){$('guide-session').replaceChildren();status.textContent='';}else clear();
    const fields={};
    for(const id of ['level','craftsmanship','control','cp','initialQuality','target'])fields[id]=$(id).value;
    for(const id of ['manipulation','heartAndSoul','quickInnovation','adversarial','cosmicTool'])fields[id]=$(id).checked;
    try{C.request(data,selected,fields);}catch(err){fail(err.message);return;}
    lock(true);status.textContent=(kind==='guide'?'Preparing manual guide for ':kind==='snapshot'?'Preparing live comparison for ':'Solving ')+selected.name+'…';
    try{worker.postMessage({kind,seq:++seq,id:selected.id,fields});}catch(err){fail(err.message);}
  });
  $('cancel').onclick=()=>{++seq;clear();boot();};
  $('retry').onclick=boot;
  boot();
})();
