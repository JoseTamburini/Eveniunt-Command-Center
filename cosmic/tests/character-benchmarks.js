'use strict';
// Synthetic effective totals only. Keep the observation inputs constant within each pair.
const cases=[
  ['sinus-ardorum',361,48635,406,48674,468,45763],
  ['phaenna',881,47354,923,47385,968,47431],
  ['oizys',1264,50361,1292,50384,1328,50122],
  ['auxesia',1594,52043,1622,52065,1658,52124]
];
function checkBudgets(G,C,assert){
  const m={job:'MIN',objectives:[{slot:0,textId:103,raw:{MissionType:1},items:[{item:1,quantity:20}]}]};
  const pick=(held,gp,reserve)=>G.landBudget(m,0,1,held,1,gp,5,2,reserve).best;
  assert.equal(pick(18,800,100).attempts,2);
  assert.equal(pick(18,800,100).cost,0);
  assert.equal(pick(11,500,400).remaining,2);
  assert.equal(pick(11,500,100).cost,200);
  assert.equal(pick(11,99,100),null);
  assert.equal(pick(20,500,100),null);
  assert.equal(G.bestSpend([{cost:700,remaining:0},{cost:400,remaining:0},{cost:0,remaining:1}]).cost,400);
  assert.equal(G.bestSpend([{affordable:false}]),undefined);
  const solve=C.rotationCache(),b={solve:()=>({actions:[++calls]})};
  let calls=0;
  const req={recipeId:1,stats:{cp:500},targetQuality:600};
  solve(b,req,false).actions.pop();
  assert.deepEqual(solve(b,req,false).actions,[1]);
  assert.equal(solve(b,req,true).reused,false);
  assert.equal(solve(b,{...req,targetQuality:601},false).reused,false);
  assert.equal(solve(b,{...req,stats:{cp:520}},false).reused,false);
  for(let i=2;i<=14;i++)solve(b,{...req,recipeId:i},false);
  assert.equal(solve(b,req,false).reused,false);
}
function gather(G,missions,fisher){
  checkBudgets(G,require('../src/core'),require('node:assert/strict'));
  const rows=[];
  for(const [planet,...pairs] of cases)for(const [index,job] of ['MIN','BTN','FSH'].entries()){
    const [id,item]=pairs.slice(index*2,index*2+2);
    const m=missions.find(v=>v.id===id);
    if(m?.planet!==planet||m.job!==job)throw Error('Benchmark mission drift '+id);
    for(const gp of [500,800]){
      if(id===468){
        // No verified multiple-hook count. Compare reported ranges without inferring a GP effect.
        rows.push({planet,job,id,item,gp,ordinary:G.fishRangePlan(m,fisher,0,item,false),
          large:G.fishRangePlan(m,fisher,0,item,true)});
        continue;
      }
      const fishing=job==='FSH';
      const plan=fishing?G.fishHookDecision(m,fisher,0,item,false,gp,100):
        G.landQuantityDecision(m,0,item,11,1,gp-100,5,2);
      const selected=fishing?G.bestSpend(plan.options):G.landBudget(m,0,item,11,1,gp,5,2,100).best;
      const choices=plan.options.filter(o=>o.cost<=gp-100&&(!fishing||o.affordable));
      const best=choices.sort((a,b)=>a.remaining-b.remaining||a.cost-b.cost)[0];
      if(selected.cost!==best.cost||selected.remaining!==best.remaining)throw Error('Budget selection mismatch');
      rows.push({planet,job,id,item,gp,action:best.name,cost:best.cost,remaining:best.remaining,
        gainOverUnbuffed:plan.options[0].remaining-best.remaining});
    }
  }
  return rows;
}

// Executed inside the built offline page. No Node dependencies in this function.
async function craft(){
  const get=id=>document.getElementById(id).textContent;
  const B=new Function(get('raphael-glue')+'\nreturn wasm_bindgen;')();
  await B({module_or_path:Uint8Array.from(atob(get('raphael-wasm').trim()),c=>c.charCodeAt(0))});
  const E=new Function(get('engine')+'\nreturn globalThis.CS;')();
  const C=globalThis.CosmicCore,D=JSON.parse(get('cosmic-data'));
  const rows=C.inventory(D,Object.keys(D.cosmic).map(id=>C.call(B,'recipe',Number(id),'en')));
  const results=[],solve=C.rotationCache();
  for(const id of [36165,36175,38200]){
    const row=rows.find(r=>r.id===id),scaled=id===36175;
    if(!row||!!row.expert!==(id===38200))throw Error('Recipe drift '+id);
    for(const extra of [0,20]){
      const stats=scaled?{level:50,craftsmanship:500,control:500,cp:300+extra,manipulation:false}:
        {level:100,craftsmanship:5800,control:5600,cp:750+extra,manipulation:true};
      const base=C.request(D,row,{...stats,initialQuality:0});
      const settings=C.call(B,'settings',JSON.stringify(base));
      const req=C.setTarget(base,D.cosmic[id],settings,'auto');
      if(scaled){
        if(req.targetQuality!==1360||settings.maxQuality!==1360)throw Error('Scaling drift');
        let rejected=false;
        try{C.setTarget(base,D.cosmic[id],settings,'3');}catch(e){rejected=/Scaled tier/.test(e.message);}
        if(!rejected)throw Error('Static tier accepted');
      }
      const input=JSON.stringify(req),start=performance.now();
      let {actions,reused}=solve(B,req,false);
      const solveMs=performance.now()-start;
      const repeat=solve(B,req,false);
      if(reused||!repeat.reused||JSON.stringify(repeat.actions)!==JSON.stringify(actions))throw Error('Repeat mismatch');
      const optimized=C.refine(B,E,D,row,req,actions,false);
      const {value:v,baseline}=optimized;
      if(v.quality<baseline.quality||v.sample?.hits<baseline.sample?.hits||v.sample?.finished<baseline.sample?.finished)throw Error('Replay regression');
      actions=optimized.actions;
      const last=C.call(B,'simulate',input,Uint32Array.from(actions)).steps.at(-1);
      const seconds=v.cards.reduce((n,c)=>n+c.duration,0);
      if(!v.complete||!Number.isFinite(seconds)||seconds<=0||!Number.isInteger(last.cp)||last.cp<0)
        throw Error('Invalid replay '+id+' '+JSON.stringify(last));
      const conditions=[];
      if(row.expert){
        const st=C.guideSettings(D,row,req,settings,false);
        const after=C.guideAdvance(E,st,E.initialState(st),'Reflect','success');
        E.COND_NAMES.forEach((name,i)=>{
          if(i&&!(st.condFlag&(1<<i)))return;
          const o=C.guideOptions(E,st,C.guideState(E,st,after,i),req.targetQuality);
          conditions.push({name,legal:o.options.length,suggestion:o.recommended});
        });
        if(conditions.length<2||v.sample?.n!==3000)throw Error('Missing expert coverage');
      }
      results.push({id,stats,solveMs,seconds,actions:actions.length,cards:v.cards.length,
        originalQuality:baseline.quality,originalSample:baseline.sample,repeatReused:repeat.reused,netCp:stats.cp-last.cp,cpLeft:last.cp,quality:v.quality,target:v.target,normalOk:v.normalOk,
        sample:v.sample,conditions,rotation:actions});
    }
  }
  return results;
}
module.exports={gather,craft};
