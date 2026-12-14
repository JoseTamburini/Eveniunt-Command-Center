/* The bridge and the simulator run in an isolated offline worker. */
(function () {
  'use strict';
  const $=id=>document.getElementById(id);
  const C=globalThis.CosmicCore;
  const data=JSON.parse($('cosmic-data').textContent);
  const form=$('craft'), result=$('result'), status=$('status');
  let worker, workerUrl, rows=[], ready=false, pending=false, seq=0, selected=null;
  const text=(tag,value,parent)=>{const n=document.createElement(tag);n.textContent=value;parent.append(n);return n;};
  function workerMain() {
    const C=globalThis.CosmicCore;
    let data, bridge;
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
        } else if(d.kind==='solve'){
          const row=C.call(bridge,'recipe',d.id,'en');
          if (!row || row.id!==d.id) throw new Error('Recipe identity mismatch.');
          const req=C.request(data,row,d.fields);
          const settings=C.call(bridge,'settings',JSON.stringify(req));
          const finalReq=C.setTarget(req,data.cosmic[d.id],settings,d.fields.target);
          const solved=C.call(bridge,'solve',JSON.stringify(finalReq),()=>{},()=>{});
          const evaluated=C.evaluate(bridge,globalThis.CS,data,row,finalReq,solved.actions,d.fields.cosmicTool);
          self.postMessage({kind:'result',seq:d.seq,value:evaluated});
        }
      } catch(e){self.postMessage({kind:'error',seq:d.seq,message:String(e.message||e)});}
    };
  }
  function lock(on){
    pending=on;
    for(const el of form.querySelectorAll('input,select,button')) el.disabled=on||!ready;
    $('cancel').disabled=!on;
    $('solve').disabled=on||!ready||!selected;
    $('initialQuality').disabled=on||!ready||!selected||!selected.ingredients?.some(i=>i.hqable);
  }
  function clear(){result.replaceChildren();status.textContent='';}
  function fail(message){clear();status.textContent=message;lock(false);}
  function stopWorker(){
    if(worker)worker.terminate();
    if(workerUrl)URL.revokeObjectURL(workerUrl);
    worker=null;workerUrl=null;
  }
  function boot(){
    stopWorker(); ready=false; lock(false); status.textContent='Loading the offline solver…';
    try{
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
        else if(d.kind==='error'&&(d.seq===seq||d.seq===undefined)){
          fail(d.message);
          if(!ready){stopWorker();$('retry').hidden=false;}
        }
      };
      const raw=atob($('raphael-wasm').textContent.trim()), bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      mine.postMessage({kind:'init',data,bytes},[bytes.buffer]);
    }catch(e){stopWorker();fail('Unable to start solver: '+e.message);$('retry').hidden=false;}
  }
  function option(el,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;el.append(o);}
  const names={'sinus-ardorum':'Sinus Ardorum',phaenna:'Phaenna',oizys:'Oizys',auxesia:'Auxesia'};
  C.planets.forEach(p=>option($('planet'),p,names[p]));
  C.jobs.forEach((j,i)=>option($('job'),i,j));
  C.ranks.forEach(r=>option($('rank'),r,r));
  function select(){
    const oldId=selected?.id, oldTarget=$('target').value;
    selected=rows.find(r=>String(r.id)===$('recipe').value)||null;
    if(selected?.id!==oldId)$('initialQuality').value='0';
    const hq=!!selected?.ingredients?.some(i=>i.hqable);
    $('iq-label').hidden=!hq;
    $('initialQuality').disabled=!ready||pending||!hq;
    const t=$('target');t.replaceChildren();
    option(t,'auto',selected&&selected.tiers?'Highest listed tier':'Full quality');
    if(selected&&selected.tiers){selected.tiers.forEach((q,i)=>option(t,i+1,'Tier '+(i+1)+' ('+q+')'));option(t,'full','Full quality');}
    if(selected?.id===oldId && [...t.options].some(o=>o.value===oldTarget))t.value=oldTarget;
    $('summary').textContent=selected?names[selected.planet]+' · '+C.jobs[selected.job]+' · Class '+selected.rank+' · '+(selected.expert?'Expert':'Normal')+' · Recipe '+selected.id:'No matching Cosmic recipe.';
    $('solve').disabled=!ready||!selected;
  }
  function filter(){
    const p=$('planet').value,j=$('job').value,r=$('rank').value,q=$('query').value.trim().toLowerCase();
    const previous=$('recipe').value, el=$('recipe');el.replaceChildren();
    const list=rows.filter(x=>(!p||x.planet===p)&&(j===''||String(x.job)===j)&&(!r||x.rank===r)&&(!q||(x.name+' '+x.id).toLowerCase().includes(q)));
    for(const x of list)option(el,x.id,x.name+' · '+C.jobs[x.job]+' · '+names[x.planet]+' '+x.rank+' · #'+x.id);
    if(list.some(x=>String(x.id)===previous))el.value=previous;
    $('count').textContent=list.length+' matching recipes';
    select();
  }
  function show(v){
    clear();
    status.textContent=v.normalOk?'Normal-condition simulation reached the target.':'Normal-condition simulation did not reach the target.';
    text('h2','Macro result',result);
    text('p','Progress '+v.progress+' / '+v.maxProgress+' · Quality '+v.quality+' / '+v.maxQuality+' · Target '+v.target,result);
    if(v.tier!==null)text('p','Recipe quality tier '+v.tier+' of 3 (not a mission medal prediction).',result);
    if(v.sample)text('p','Expert model: '+v.sample.hits+' / '+v.sample.n+' reached target; '+v.sample.finished+' completed. Model estimates are not in-game guarantees. No adaptive guide in this build.',result);
    if(!v.complete||!v.normalOk||(v.sample&&v.sample.hits!==v.sample.n))text('p','Do not treat this macro as reliable. Verify conditions and requirements in game.',result);
    for(const [i,card] of v.cards.entries()){
      const section=document.createElement('section');section.className='card';result.append(section);
      text('h3','Macro '+(i+1)+' · '+card.duration+' s',section);
      const area=text('textarea',card.text,section);area.value=card.text;area.readOnly=true;area.rows=Math.min(15,card.text.split('\n').length);area.setAttribute('aria-label','Macro '+(i+1)+' text');
      const b=text('button','Copy macro '+(i+1),section);b.type='button';
      b.onclick=async()=>{try{await navigator.clipboard.writeText(area.value);b.textContent='Copied';}catch{area.focus();area.select();b.textContent='Selected: copy manually';}};
    }
  }
  form.addEventListener('input',e=>{
    if(!ready||pending)return;clear();
    if(['planet','job','rank','query'].includes(e.target.id))filter();
    else if(e.target.id==='recipe')select();
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();if(!ready||pending||!selected)return;
    clear();
    const fields={};
    for(const id of ['level','craftsmanship','control','cp','initialQuality','target'])fields[id]=$(id).value;
    for(const id of ['manipulation','heartAndSoul','quickInnovation','adversarial','cosmicTool'])fields[id]=$(id).checked;
    try{C.request(data,selected,fields);}catch(err){fail(err.message);return;}
    lock(true);status.textContent='Solving '+selected.name+'…';
    try{worker.postMessage({kind:'solve',seq:++seq,id:selected.id,fields});}catch(err){fail(err.message);}
  });
  $('cancel').onclick=()=>{++seq;clear();boot();};
  $('retry').onclick=boot;
  boot();
})();
