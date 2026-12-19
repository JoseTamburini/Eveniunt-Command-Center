/* Cosmic-only crafting foundation. No storage or game interaction. */
(function (root) {
  'use strict';
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const planets = ['sinus-ardorum', 'phaenna', 'oizys', 'auxesia'];
  const ranks = ['D', 'C', 'B', 'A', 'EX', 'EX+', 'Master'];
  const jobs = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL'];
  function call(bridge, name, ...args) {
    const raw = bridge[name](...args);
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (value && value.error) throw new Error(value.error);
    return value;
  }
  // Catalog is a source-backed crafting subset, not a claim of all game missions.
  function catalog(data) {
    if(!Array.isArray(data.missions))throw new Error('Missing crafting mission inventory.');
    const byId=new Map(), byRecipe=new Map();
    for(const m of data.missions){
      if(!Number.isSafeInteger(m.id)||m.id<1||byId.has(m.id)||!jobs[m.job]||
         !planets.includes(m.planet)||!ranks.includes(m.rank)||typeof m.name!=='string'||!m.name.trim()||
         !Array.isArray(m.recipes)||!m.recipes.length||!Array.isArray(m.objectives)||
         ![m.minLevel,m.timeLimitSec,m.silver,m.gold].every(n=>Number.isSafeInteger(n)&&n>=0)){
        throw new Error('Invalid or duplicate crafting mission: '+m.id);
      }
      byId.set(m.id,m);
      for(const id of m.recipes){
        const r=data.cosmic[id];
        if(!Number.isSafeInteger(id)||!own(data.cosmic,id)||byRecipe.has(id)||r.planet!==m.planet||r.rank!==m.rank){
          throw new Error('Invalid or duplicate mission recipe link: '+id);
        }
        byRecipe.set(id,m);
      }
    }
    for(const id of Object.keys(data.cosmic))if(!byRecipe.has(Number(id)))throw new Error('Missing crafting mission recipe link: '+id);
    for(const m of byId.values())if(m.previousMission!==null&&!byId.has(m.previousMission))throw new Error('Missing previous mission: '+m.id);
    return {byId,byRecipe};
  }
  function inventory(data, recipes) {
    const {byRecipe}=catalog(data);
    const seen = new Set();
    const rows = [];
    for (const r of recipes) {
      if (!own(data.cosmic, r.id)) continue;
      const meta = data.cosmic[r.id];
      if (!Number.isInteger(r.id) || seen.has(r.id) || !jobs[r.job] ||
          !planets.includes(meta.planet) || !ranks.includes(meta.rank) || typeof r.name !== 'string') {
        throw new Error('Invalid or duplicate Cosmic recipe: ' + r.id);
      }
      if (r.expert && !Number.isInteger(data.condFlags[String(r.rlvl)])) {
        throw new Error('Expert condition flags unavailable for recipe ' + r.id + ' (rlvl ' + r.rlvl + ').');
      }
      const mission=byRecipe.get(r.id);
      if(mission.job!==r.job)throw new Error('Mission and solver job mismatch: '+r.id);
      seen.add(r.id);
      rows.push({ ...r, ...meta, id: r.id, job: r.job, name: r.name, expert: !!r.expert, missionId:mission.id });
    }
    const missing = Object.keys(data.cosmic).filter(id => !seen.has(Number(id)));
    if (missing.length) throw new Error('Missing solver recipes: ' + missing.join(', '));
    return rows.sort((a,b) => planets.indexOf(a.planet)-planets.indexOf(b.planet) ||
      ranks.indexOf(a.rank)-ranks.indexOf(b.rank) || a.job-b.job || a.name.localeCompare(b.name) || a.id-b.id);
  }
  // Raphael exposes only its HQ-material subset; use the reconciled complete recipe sheet.
  function recipeMaterials(data,row,mission){
    const m=data.materials?.[row?.id];
    if(!m||!mission||row.missionId!==mission.id||row.stellarMission!==mission.id||
      !mission.recipes.includes(row.id)||m.output!==row.itemId||m.job!==row.job||m.job!==mission.job||
      m.quantity!==1||!Array.isArray(m.ingredients)||!m.ingredients.length||!Array.isArray(row.ingredients))
      throw Error('Exact material recipe identity unavailable.');
    const seen=new Set();
    for(const i of m.ingredients){
      if(!Number.isSafeInteger(i.item)||i.item<1||seen.has(i.item)||typeof i.name!=='string'||!i.name.trim()||
        !Number.isSafeInteger(i.amount)||i.amount<1)throw Error('Invalid material row.');
      seen.add(i.item);
    }
    const hq=new Set();
    for(const i of row.ingredients){
      if(!i.hqable||hq.has(i.itemId)||!m.ingredients.some(x=>x.item===i.itemId&&x.amount===i.amount))
        throw Error('Solver HQ material and pinned recipe disagree.');
      hq.add(i.itemId);
    }
    return {output:m.output,quantity:m.quantity,ingredients:m.ingredients.map(i=>({...i,hqable:hq.has(i.item)}))};
  }
  function integer(v, lo, hi, label) {
    if ((typeof v !== 'number' && typeof v !== 'string') || !String(v).length || /[^0-9]/.test(String(v)) ||
        !Number.isSafeInteger(Number(v)) || Number(v) < lo || Number(v) > hi) {
      throw new Error(label + ' must be a whole number from ' + lo + ' to ' + hi + '.');
    }
    return Number(v);
  }
  function request(data, row, fields) {
    if (!row || !own(data.cosmic, row.id)) throw new Error('Select a Cosmic recipe.');
    const meta = data.cosmic[row.id];
    const stats = {
      level: integer(fields.level, 1, 100, 'Level'),
      craftsmanship: integer(fields.craftsmanship, 1, 9999, 'Craftsmanship'),
      control: integer(fields.control, 1, 9999, 'Control'),
      cp: integer(fields.cp, 1, 2000, 'CP'),
      manipulation: !!fields.manipulation, heartAndSoul: !!fields.heartAndSoul, quickInnovation: !!fields.quickInnovation
    };
    const mission=data.missions?.find(m=>m.recipes.includes(row.id));
    if(mission&&stats.level<mission.minLevel)throw Error('Your level is below the mission minimum.');
    if (stats.level < row.level && !(mission?.synced&&!row.expert&&row.maxLevelScaling>=stats.level))
      throw new Error('Your level is below the recipe level.');
    if (row.reqCraftsmanship && stats.craftsmanship < row.reqCraftsmanship) throw new Error('Craftsmanship is below the recipe requirement.');
    if (row.reqControl && stats.control < row.reqControl) throw new Error('Control is below the recipe requirement.');
    const req = { recipeId: row.id, stats, food:null, potion:null,
      hqIngredients:[0,0,0,0,0,0], adversarial:!!fields.adversarial, backloadProgress:false,
      mustReachTarget:false, sshCharges:integer(meta.ssh,0,255,'Stellar Steady Hand charges') };
    if (row.ingredients && row.ingredients.some(i => i.hqable)) {
      req.initialQuality = integer(fields.initialQuality,0,65535,'Initial quality');
    }
    return req;
  }
  function setTarget(req, meta, settings, choice) {
    const max = integer(settings.maxQuality,0,65535,'Maximum quality');
    if (req.initialQuality != null && req.initialQuality > max) throw new Error('Initial quality exceeds recipe maximum.');
    // Static tier values are level-100 source values, not verified scaled thresholds.
    if(req.stats.level<100){
      if(choice!=='auto'&&choice!=='full')throw Error('Scaled tier thresholds are not verified; choose full quality.');
      return {...req,targetQuality:max};
    }
    if (choice === 'full' || (!meta.tiers && choice === 'auto')) return {...req,targetQuality:max};
    const idx = choice === 'auto' ? 2 : integer(choice,1,3,'Target tier')-1;
    if (!Array.isArray(meta.tiers) || meta.tiers.length !== 3) throw new Error('No tier thresholds for this recipe.');
    return {...req,targetQuality:integer(meta.tiers[idx],0,max,'Target quality')};
  }
  // Each worker has one immutable solver and recipe dataset. Reuse only successful
  // rotations for identical effective inputs. Replay every result, including hits.
  function rotationCache(){
    const recent=new Map();
    return (bridge,req,tool)=>{
      const input=JSON.stringify(req),key=JSON.stringify([input,!!tool]);
      if(recent.has(key)){
        const actions=recent.get(key);
        recent.delete(key);recent.set(key,actions);
        return {actions:actions.slice(),reused:true};
      }
      const {actions}=call(bridge,'solve',input,()=>{},()=>{});
      if(Array.isArray(actions)&&actions.length&&actions.every(i=>Number.isInteger(i)&&i>=0)){
        recent.set(key,actions.slice());
        if(recent.size>12)recent.delete(recent.keys().next().value);
      }
      return {actions,reused:false};
    };
  }
  // Only explore a missed expert target. Keep the same actions and macro duration.
  function refine(bridge,engine,data,row,req,actions,tool){
    const baseline=evaluate(bridge,engine,data,row,req,actions,tool);
    const original={value:baseline,actions,baseline};
    if(!row.expert||req.adversarial||!baseline.complete||baseline.normalOk||actions.length>60)return original;
    const input=JSON.stringify(req);
    // Rank with a disjoint pilot sample. Confirm the winner on the original 3,000 seeds.
    const pilot=a=>evaluate(bridge,engine,data,row,req,a,tool,256,21000).sample;
    const first=pilot(actions),seen=new Set([actions.join(',')]);
    let best=first.hits, rotation=null;
    for(let i=0;i<actions.length;i++)for(let j=Math.max(0,i-4);j<=Math.min(actions.length-1,i+4);j++){
      if(actions[i]===actions[j])continue;
      const trial=actions.slice();
      trial.splice(j,0,trial.splice(i,1)[0]);
      let sim;
      try{sim=call(bridge,'simulate',input,Uint32Array.from(trial));}
      catch{continue;} // The bridge can reject an illegal ordering.
      const steps=sim.steps,last=steps?.at(-1);
      if(!last||steps.length!==trial.length||steps.some(s=>s.error)||last.progress<baseline.maxProgress||
         !Number.isInteger(last.cp)||last.cp<0||last.quality<baseline.quality)continue;
      const key=trial.join(',');
      if(seen.has(key)||seen.size>48)continue;
      seen.add(key);
      const sample=pilot(trial);
      if(sample.finished>=first.finished&&sample.hits>best){best=sample.hits;rotation=trial;}
    }
    if(!rotation)return original;
    const value=evaluate(bridge,engine,data,row,req,rotation,tool);
    const duration=v=>v.cards.reduce((n,c)=>n+c.duration,0);
    if(!value.complete||value.quality<baseline.quality||value.sample.hits<=baseline.sample.hits||
       value.sample.finished<baseline.sample.finished||value.cards.length>baseline.cards.length||
       !(duration(value)<=duration(baseline)))return original;
    value.refinement={from:baseline.quality,hits:baseline.sample.hits};
    return {value,actions:rotation,baseline};
  }
  function evaluate(bridge, engine, data, row, req, actions, cosmicTool, trials=3000, seed=9000) {
    if (!Array.isArray(actions) || !actions.length || actions.some(a => !Number.isInteger(a) || a < 0)) throw new Error('Solver returned no valid rotation.');
    const actionList = call(bridge,'actions','en');
    if (actions.some(i => !actionList[i])) throw new Error('Solver returned an unknown action.');
    const sim = call(bridge,'simulate',JSON.stringify(req),Uint32Array.from(actions));
    const rs = sim.settings, last = sim.steps[sim.steps.length-1];
    if (!last || sim.steps.length !== actions.length) throw new Error('Incomplete simulation.');
    // The pinned bridge initializes st.quality to p.initial_quality before replay.
    // Its returned quality is absolute, so do not add initial quality again.
    if (sim.steps.some(s => s.error)) throw new Error('Rotation contains an illegal action.');
    const quality = integer(last.quality,0,65535,'Simulated quality');
    const complete = last.progress >= rs.maxProgress;
    const normalOk = complete && quality >= req.targetQuality;
    let sample = null;
    if (row.expert) {
      const flag = data.condFlags[String(row.rlvl)];
      if (!Number.isInteger(flag)) throw new Error('Expert condition flags unavailable.');
      const gst = {maxProgress:rs.maxProgress,maxQuality:rs.maxQuality,maxDurability:rs.maxDurability,maxCp:rs.maxCp,
        baseProgress:rs.baseProgress,baseQuality:rs.baseQuality,level:rs.jobLevel,
        specialist:!!(req.stats.heartAndSoul||req.stats.quickInnovation),manipulation:req.stats.manipulation,
        cosmicTool:!!cosmicTool,expert:true,condFlag:flag,condModel:'teamcraft',
        sshCharges:req.sshCharges,mmCharges:0,mmSteps:15,startQuality:rs.initialQuality,disabled:null};
      const map = {MasterMend:'MastersMend',WasteNot2:'WasteNotII'};
      let hits=0, finished=0;
      for (let i=0;i<trials;i++) {
        let s=engine.initialState(gst);
        s.mmCharges=0;
        const rnd=engine.mulberry32(seed+i);
        for (const idx of actions) {
          if (s.done) break;
          const key=actionList[idx].key, a=engine.A[map[key]||key];
          if (!a || engine.whyNot(a,s,gst)) { s.done=2; break; }
          s=engine.stepSample(s,a,gst,rnd);
        }
        if (s.done===1) { finished++; if (s.quality>=req.targetQuality) hits++; }
      }
      sample={n:trials,hits,finished};
    }
    const cards=call(bridge,'macros','{}',Uint32Array.from(actions),'en');
    if (!Array.isArray(cards) || !cards.length || cards.some(c => typeof c.text!=='string' || !c.text.trim() || c.text.trim().split(/\r?\n/).length>15)) throw new Error('Invalid macro cards.');
    const meta=data.cosmic[row.id];
    return {complete,normalOk,quality,progress:last.progress,maxProgress:rs.maxProgress,maxQuality:rs.maxQuality,
      target:req.targetQuality,tier:complete&&meta.tiers&&req.stats.level===100?meta.tiers.filter(q=>quality>=q).length:null,
      sample,cards,actions:actions.map(i=>actionList[i].name)};
  }
  // Manual expert session; the game remains authoritative.
  function guideSettings(data,row,req,rs,cosmicTool){
    if(!row.expert||req.stats.level!==100)throw Error('Manual guide currently supports level-100 expert recipes only.');
    const flag=data.condFlags[String(row.rlvl)];
    if(!Number.isInteger(flag)||flag<1)throw Error('Expert condition flags unavailable.');
    return {maxProgress:rs.maxProgress,maxQuality:rs.maxQuality,maxDurability:rs.maxDurability,maxCp:rs.maxCp,
      baseProgress:rs.baseProgress,baseQuality:rs.baseQuality,level:rs.jobLevel,manipulation:req.stats.manipulation,
      specialist:false,cosmicTool:!!cosmicTool,expert:true,condFlag:flag,condModel:'teamcraft',
      sshCharges:req.sshCharges,mmCharges:0,startQuality:rs.initialQuality,disabled:{MaterialMiracle:true}};
  }
  function guideState(engine,st,state,condition){
    if(state.done)throw Error('Craft already ended.');
    const cond=integer(condition,0,engine.COND_NAMES.length-1,'Observed condition');
    if(cond!==0&&!(st.condFlag&(1<<cond)))throw Error('Condition not listed for this recipe.');
    if(state.step===0&&cond!==0)throw Error('Start a fresh craft on Normal condition.');
    return {...state,cond};
  }
  function guideOptions(engine,st,s,target){
    target=integer(target,0,st.maxQuality,'Guide quality target');
    if(s.done)return {recommended:null,options:[]};
    const options=engine.legalActions(s,st).map(a=>{
      const rate=engine.successRate(a,s),yes=engine.apply(a,s,st,true),no=rate===100?null:engine.apply(a,s,st,false);
      const risk=yes.done===2||no?.done===2?'craft failure possible':yes.done===1&&yes.quality<target?'finishes below target':'';
      return {key:a.key,name:a.name,rate,cp:engine.cpCost(a,s),dur:engine.durCost(a,s),progress:Math.min(st.maxProgress,yes.progress),quality:Math.min(st.maxQuality,yes.quality),nextCp:yes.cp,nextDur:yes.durability,risk};
    });
    const finish=options.find(o=>o.rate===100&&o.progress>=st.maxProgress&&o.quality>=target&&!o.risk);
    const safe=options.filter(o=>!o.risk);
    const pick=engine.recommend(s,st,{target,timeMs:0,mode:'reliable'});
    const recommended=finish||safe.find(o=>o.key===pick.action?.key)||null;
    return {recommended:recommended?.key||null,reason:finish?'Target met by this modeled action.':recommended?'Heuristic suggestion; compare immediate outcomes and retain resources to finish.':'No safe heuristic suggestion; inspect alternatives and live gauges.',options};
  }
  function guideAdvance(engine,st,s,key,outcome){
    const a=engine.A[key];
    if(!a||!Object.hasOwn(engine.A,key)||!engine.legalActions(s,st).includes(a))throw Error('Action not available in tracked state.');
    if(outcome!=='success'&&outcome!=='failure')throw Error('Report the observed action outcome.');
    if(outcome==='failure'&&engine.successRate(a,s)===100)throw Error('Reported failure conflicts with modeled success rate; restart if the model differs.');
    return engine.apply(a,s,st,outcome==='success');
  }


  // I66: the exact recipe and mission objective must agree about the duty action.
  function craftDuty(data,row,mission) {
    if(!row||!mission||!own(data.cosmic,row.id)||!mission.recipes?.includes(row.id)||
       (row.missionId!==undefined&&row.missionId!==mission.id))throw Error('Exact mission and recipe required.');
    const meta=data.cosmic[row.id],mm=integer(meta.mm,0,4,'Source Material Miracle charges'),
      ssh=integer(meta.ssh,0,4,'Source Stellar Steady Hand charges');
    if(mm&&ssh)throw Error('Conflicting duty actions.');
    const action=mm?'MaterialMiracle':ssh?'StellarSteadyHand':null,charges=mm||ssh;
    if(!mission.objectives?.length||!mission.objectives.every(o=>charges?
       o.specialAction===action&&o.specialActionCharges===charges:!o.specialAction&&!o.specialActionCharges))
      throw Error('Duty-action sources disagree.');
    return {mission:mission.id,recipe:row.id,action,charges};
  }
  // A real-time effect must not be approximated by a fixed number of steps.
  // This one-action comparison never simulates Material Miracle or samples the next condition.
  function snapshotSettings(data,row,req,rs,cosmicTool) {
    if(req.stats.level!==100)throw Error('Live comparison currently supports level 100 only.');
    const mission=data.missions.find(m=>m.recipes.includes(row.id)),duty=craftDuty(data,row,mission);
    if(!row.expert&&duty.action!=='MaterialMiracle')throw Error('Live comparison is for expert or Material Miracle recipes.');
    const flag=data.condFlags[String(row.rlvl)];
    if(!Number.isInteger(flag)||flag<1)throw Error('Recipe condition flags unavailable.');
    return {maxProgress:rs.maxProgress,maxQuality:rs.maxQuality,maxDurability:rs.maxDurability,maxCp:rs.maxCp,
      baseProgress:rs.baseProgress,baseQuality:rs.baseQuality,level:rs.jobLevel,manipulation:req.stats.manipulation,
      specialist:false,cosmicTool:!!cosmicTool,expert:!!row.expert,condFlag:flag,condModel:'teamcraft',
      sshCharges:0,mmCharges:0,startQuality:rs.initialQuality,duty,
      disabled:{MaterialMiracle:true,StellarSteadyHand:true,TrainedEye:true}};
  }
  function snapshotCompare(engine,st,fields,target){
    if(fields.confirm!==true)throw Error('Confirm the exact live gauges, condition, buffs and combo; unsupported active effects must be absent.');
    if(st.level!==100||!st.duty)throw Error('Unsupported live comparison settings.');
    target=integer(target,0,st.maxQuality,'Quality target');
    const step=integer(fields.step,1,9999,'Displayed step'),
      condition=integer(fields.condition,0,engine.COND_NAMES.length-1,'Observed condition'),
      mmSeconds=integer(fields.mmSeconds,0,45,'Observed Material Miracle seconds'),
      ssh=integer(fields.ssh,0,5,'Observed Stellar Steady Hand steps');
    if(mmSeconds&&st.duty.action!=='MaterialMiracle')throw Error('Material Miracle does not match this source mission.');
    if(ssh&&st.duty.action!=='StellarSteadyHand')throw Error('Stellar Steady Hand does not match this source mission.');
    // An optional charge count is an observation, not a simulator input.
    const observedCharges=fields.observedCharges===undefined||fields.observedCharges===''?null:
      integer(fields.observedCharges,0,st.duty.charges,'Observed remaining duty charges');
    if(observedCharges!==null&&!st.duty.action)throw Error('No duty action for this recipe.');
    const scenarioCondition=fields.scenarioCondition===undefined?0:
      integer(fields.scenarioCondition,0,engine.COND_NAMES.length-1,'Hypothetical continuation condition');
    if(scenarioCondition!==0&&(!mmSeconds||!engine.MM_CONDS.includes(scenarioCondition)))
      throw Error('Choose Normal or a favorable Material Miracle scenario while the effect is observed active.');
    if(condition!==0&&!(st.condFlag&(1<<condition))&&!(mmSeconds&&engine.MM_CONDS.includes(condition)))
      throw Error('Observed condition not supported by this recipe or confirmed Material Miracle.');
    if(!['unused','active','spent'].includes(fields.tp))throw Error('Choose the live Trained Perfection state.');
    const s={...engine.initialState(st),progress:integer(fields.progress,0,st.maxProgress-1,'Progress'),
      quality:integer(fields.quality,0,st.maxQuality,'Quality'),durability:integer(fields.durability,1,st.maxDurability,'Durability'),
      cp:integer(fields.cp,0,st.maxCp,'CP'),step:step-1,cond:condition,iq:integer(fields.iq,0,10,'Inner Quiet'),
      combo:integer(fields.combo,0,3,'Action combo'),tp:Number(fields.tp==='active'),usedTP:Number(fields.tp!=='unused'),ssh};
    for(const [key,max] of Object.entries({inno:6,vene:6,gs:5,wn:10,manip:10,mume:7,fa:7,exped:1}))
      s[key]=integer(fields[key],0,max,key+' remaining steps');
    if(step===1&&(s.progress!==0||s.quality!==st.startQuality||s.iq!==0||s.combo!==0))
      throw Error('First-step gauges or combo conflict with the selected recipe and initial quality.');
    if(s.manip&&!st.manipulation)throw Error('Manipulation is active but not enabled in the selected stats.');
    const summarize=n=>({progress:Math.min(n.progress,st.maxProgress),quality:Math.min(n.quality,st.maxQuality),
      cp:n.cp,durability:n.durability,outcome:n.done===2?'craft failure':n.done===1?(n.quality>=target?'completed at target':'completed below target'):'continues'});
    // A proposal is deliberately incomplete: condition and duty durations must
    // be observed again, even when the action is modeled as not taking a step.
    const proposal=n=>n.done||n.step>=9999?null:{
      step:n.step+1,progress:n.progress,quality:Math.min(n.quality,st.maxQuality),
      durability:n.durability,cp:n.cp,iq:n.iq,combo:n.combo,tp:n.tp?'active':n.usedTP?'spent':'unused',
      inno:n.inno,vene:n.vene,gs:n.gs,wn:n.wn,manip:n.manip,mume:n.mume,fa:n.fa,exped:n.exped,
      condition:'',mmSeconds:st.duty.action==='MaterialMiracle'?'':0,
      ssh:st.duty.action==='StellarSteadyHand'?'':0,observedCharges:'',scenarioCondition:0,confirm:false};
    // Bounded two-action finish scenarios. No transition probabilities or timer
    // advancement; the second condition is a hypothetical observed input.
    // Active Steady Hand is excluded from lookahead because its duration must
    // be observed again. No duty activation or risky first/second action.
    const scenarios=engine.COND_NAMES.map((_,i)=>i).filter(i=>i===0||
      (st.condFlag&(1<<i))||(mmSeconds&&engine.MM_CONDS.includes(i)));
    function followups(a,rate,yes){
      if(rate!==100||yes.done||yes.step>=9999||ssh)return [];
      const conditions=a.step?scenarios:[s.cond];
      const results=[];
      for(const cond of conditions){
        const hypothetical={...yes,cond};
        const candidates=engine.legalActions(hypothetical,st).filter(b=>engine.successRate(b,hypothetical)===100)
          .map(b=>({b,n:engine.apply(b,hypothetical,st,true)}))
          .filter(({n})=>n.done===1&&n.quality>=target)
          .sort((x,y)=>engine.cpCost(x.b,hypothetical)-engine.cpCost(y.b,hypothetical)||
            y.n.durability-x.n.durability||y.n.quality-x.n.quality||x.b.key.localeCompare(y.b.key));
        if(candidates.length){
          const {b,n}=candidates[0];
          results.push({condition:engine.COND_NAMES[cond],key:b.key,name:b.name,
            cp:n.cp,durability:n.durability,quality:Math.min(n.quality,st.maxQuality)});
        }
      }
      return results;
    }
    // I69: resource feasibility examples, at most two further ordinary actions.
    // After a step, use the engine's forced condition if specified, otherwise
    // hypothetical Normal; off-step actions retain the scenario condition.
    // Neither reachability nor real-time expiry is predicted.
    // Keep complete witnesses, not lower-bound or optimality claims.
    function reservation(a,rate,yes,scenario=0){
      if(rate!==100||yes.done||yes.step>=9999||ssh)return null;
      const nextCond=(action,state)=>{
        if(!action.step)return state.cond;
        const forced=engine.COND_MODELS[st.condModel||'teamcraft'].forced(state.cond);
        return forced>=0?forced:scenario;
      };
      const limit=600,initial={...yes,cond:nextCond(a,s)};
      let tested=0,limited=false,progress=null,targetFinish=null;
      const better=(x,y)=>!y||x.cp>y.cp||(x.cp===y.cp&&
        (x.durability>y.durability||(x.durability===y.durability&&
         (x.quality>y.quality||(x.quality===y.quality&&x.actions.length<y.actions.length)))));
      function visit(state,path){
        for(const b of engine.legalActions(state,st)){
          if(engine.successRate(b,state)!==100)continue;
          if(tested>=limit){limited=true;return;}
          tested++;
          const n=engine.apply(b,state,st,true);
          const actions=[...path,{key:b.key,name:b.name,condition:engine.COND_NAMES[state.cond],
            cp:n.cp,durability:n.durability,progress:Math.min(n.progress,st.maxProgress),
            quality:Math.min(n.quality,st.maxQuality)}];
          if(n.done===1){
            const witness={actions,cp:n.cp,durability:n.durability,quality:Math.min(n.quality,st.maxQuality),
              shortfall:Math.max(0,target-n.quality)};
            if(better(witness,progress))progress=witness;
            if(!witness.shortfall&&better(witness,targetFinish))targetFinish=witness;
          }else if(!n.done&&n.step<9999&&actions.length<2){
            visit({...n,cond:nextCond(b,state)},actions);
            if(limited)return;
          }
        }
      }
      visit(initial,[]);
      return {scenario:engine.COND_NAMES[scenario],assumption:'Engine-forced conditions where modeled; otherwise repeated hypothetical '+engine.COND_NAMES[scenario]+'; off-step actions retain condition',
        horizon:2,limit,tested,limited,progress,target:targetFinish,
        startingCp:yes.cp,startingDurability:yes.durability};
    }
    const options=engine.legalActions(s,st).map(a=>{
      const rate=engine.successRate(a,s),yes=engine.apply(a,s,st,true),
        no=rate===100?null:engine.apply(a,s,st,false);
      const success=summarize(yes),failure=no?summarize(no):null;
      const tags=[];
      if(rate===100&&success.outcome==='completed at target')tags.push('Target finish');
      if([success,failure].some(o=>o?.outcome==='craft failure'))tags.push('Failure risk');
      if([success,failure].some(o=>o?.outcome==='completed below target'))tags.push('Below-target finish');
      if(success.progress>s.progress)tags.push('Progress');
      if(success.quality>s.quality)tags.push('Quality');
      if(success.cp>s.cp)tags.push('CP recovery');
      if(success.durability>s.durability)tags.push('Durability recovery');
      if(['inno','vene','gs','wn','manip','mume','fa','exped','tp'].some(k=>yes[k]>s[k]))tags.push('Buff setup');
      return {key:a.key,name:a.name,rate,cp:engine.cpCost(a,s),durability:engine.durCost(a,s),success,failure,tags,
        proposedSuccess:proposal(yes),proposedFailure:no?proposal(no):null,finishAfter:followups(a,rate,yes),reservation:reservation(a,rate,yes),alternateReservation:scenarioCondition?reservation(a,rate,yes,scenarioCondition):null};
    });
    const finish=options.filter(o=>o.rate===100&&o.success.outcome==='completed at target');
    return {options,finish:finish.map(o=>o.key),conditionalFinish:options.filter(o=>o.finishAfter.length).map(o=>o.key),mmSeconds,ssh,observedCharges,remainingProgress:st.maxProgress-s.progress,
      remainingQuality:Math.max(0,target-s.quality),condition:engine.COND_NAMES[condition]};
  }

  // I62: WKSMissionSupplyItem.Item[] is a WKSItemInfo key, not a game Item ID.
  // All 1,240 pinned crafting mission supply arrays were reconciled against
  // WKSMissionUnit -> WKSMissionSupplyItem -> WKSItemInfo -> Item.
  const dualSource = Object.freeze({
    commit:'44948e4cda5846eab0baa9872122a888fcc4f1b1',
    WKSMissionUnit:'93020b56aa6a64a6baa36176f99b43c474fa3b7f',
    WKSMissionSupplyItem:'49c53539b757c841ee744464aa3586dd92b0cb69',
    WKSItemInfo:'fcd8736a6898c7b9b2f428c971738f9311d1e725',
    WKSMissionRecipe:'c4db6ddaa1daf525220ac5f9a6b3778a41df2155',
    Recipe:'6bf2fc85f2a70240f42c36ebf059a644120a46df',
    Item:'7ba78567b60c763375f2f0596119cd5aff149229',
    recipeLines:[13079,13094],recipeGroupLines:[364,379],
    itemLines:[[61800,61999],[64950,65020],[65350,65500]]
  });
  const supplyNames = Object.freeze({
    311:[45959,'Lunar Baitbugs'],312:[45960,'Stellar Salmon Roe'],
    313:[45961,'Freshwater Arthrolure'],317:[45965,'Aetherochem Arthrolure'],
    455:[48233,'Cosmic Container']
  });
  // The pinned legacy supply array retains raw WKSItemInfo IDs and counts.
  // Never display its obsolete name or treat its item field as a real Item ID.
  function normalizedSupply(m) {
    if(!Array.isArray(m?.supply))throw Error('Mission supply data missing.');
    const baitInfo={508:313,509:312,510:317,511:311}[m.id];
    if(m.supply.length!==(baitInfo?2:1)||!m.supply.some(s=>s.item===455&&[1,2,3,4,5,7,10,15,20,999].includes(s.count))||
       (baitInfo&&!m.supply.some(s=>s.item===baitInfo&&s.count===999)))throw Error('Unexpected mission supply composition.');
    const seen=new Set();
    return m.supply.map(s=>{
      if(!Number.isSafeInteger(s.item)||!own(supplyNames,s.item)||seen.has(s.item)||
         !Number.isSafeInteger(s.count)||s.count<1||s.count>999)throw Error('Unresolved or invalid mission supply.');
      seen.add(s.item);
      const [item,name]=supplyNames[s.item];
      return {info:s.item,item,name,count:s.count};
    });
  }
  // Exact single-recipe dual mission joins. Columns: mission, recipe, gatherer,
  // crafter, supply group, recipe group, source location, input item, display
  // name, count per craft, output item, mission-specific score source revision.
  const dualRows = [
    [496,36669,'MIN','CRP',458,362,5230,48648,'Lunar Hard Water',9,46858,1004480,'EX: Aquatic Resource Research Tanks'],
    [497,36673,'MIN','ARM',459,363,5220,48641,'Lunar Chromite Ore',9,47096,null,'EX: Impact-resistant Containers'],
    [498,36675,'MIN','GSM',460,364,5221,48655,'Lunar Gold Ore',9,47220,null,'EX: Soothing Censers'],
    [499,36671,'MIN','BSM',461,365,5220,48635,'Lunar Meteorite',9,46972,null,'EX+: Automaton Digging'],
    [500,36677,'MIN','LTW',462,366,5226,48653,'Lunar Bronze Alumen',9,47344,null,'EX+: Lunar Leather'],
    [501,36679,'MIN','WVR',463,367,5232,48725,'Lunar Saltpeter',9,47468,null,'EX+: High-quality Floor Tiling'],
    [502,36678,'BTN','LTW',464,368,5220,48675,'Goldeye Scales',9,47345,null,'EX: Lunar Tanning Agents'],
    [503,36680,'BTN','WVR',465,369,5222,48706,'Moonglory Sporocarp',9,47469,null,'EX: Special Spongoi Processing'],
    [504,36683,'BTN','CUL',466,370,5220,48684,'Moonblue Mushroom',9,47716,null,'EX: Freshness Preservation'],
    [505,36670,'BTN','CRP',467,371,5227,48691,'Red Mycophlox Rhizome',9,46859,1004616,'EX+: Lunar Tools'],
    [506,36674,'BTN','ARM',468,372,5222,48697,'Blue Mycophlox Mucilage',9,47097,null,'EX+: High Burn Furnace'],
    [507,36681,'BTN','ALC',469,373,5220,48683,'Weddingbloom',9,47592,null,'EX+: Mushroom-borne Comfort'],
    [508,36672,'FSH','BSM',454,374,5209,45917,'Heavy Ataxite',7,46973,1004502,'EX: Processed Aquatic Metals'],
    [509,36682,'FSH','ALC',455,375,5208,45922,'Hopping Lungfish',1,47593,1004501,'EX: Refined Moon Gel'],
    [510,36676,'FSH','GSM',456,376,5211,45928,'Raw Moonbright Tourmaline',7,47221,null,'EX+: Crystallic Gems'],
    [511,36684,'FSH','CUL',457,377,5210,45934,'Hollow Eel',1,47717,null,'EX+: Eel Rations']
  ];
  // I65 individual community revisions; missing score conversions remain unknown.
  const dualReviewRevisions=Object.freeze({496:1004480,497:1004479,498:1004478,499:1004604,500:1004606,501:1004607,502:1004484,503:1004477,504:1004476,505:1004616,506:1004617,507:1004618,508:1004502,509:1004501,510:1199542,511:1020317});
  // Pinned evaluation groups and output identities reconciled in I78.
  const dualEvaluationRefs=[406,407,408,409,410,411,420,421,422,423,424,425,478,479,480,481];
  function dualModel(m,c) {
    const row=dualRows.find(r=>r[0]===m?.id);
    if(!row||!c)return null;
    const [id,recipe,gatherJob,craftJob,supplyGroup,recipeGroup,place,item,name,count,output,revision,missionName]=row;
    const o=m.objectives?.[0],co=c.objectives?.[0];
    if(m.name!==missionName||m.planet!=='sinus-ardorum'||m.job!==gatherJob||m.craftJob!==craftJob||
       m.placeNameId!==place||m.timeLimitSec!==1200||m.previousMission!==null||m.silver!==1800||m.gold!==2700||
       m.raw?.WKSMissionSupplyItem!==String(supplyGroup)||m.raw?.WKSMissionRecipe!==String(recipeGroup)||
       m.objectives?.length!==1||o?.todo!==503+id-496||o?.items?.length!==0||o?.raw?.BronzeScore!==900||
       o?.raw?.MissionType!==1||o?.raw?.Unknown10!==dualEvaluationRefs[id-496]||c.id!==id||c.name!==missionName||c.planet!==m.planet||jobs[c.job]!==craftJob||
       c.timeLimitSec!==m.timeLimitSec||c.previousMission!==null||c.silver!==m.silver||c.gold!==m.gold||
       c.recipes?.length!==1||c.recipes[0]!==recipe||c.objectives?.length!==1||co?.todo!==o.todo||
       co?.text!==o.text||co?.items?.length!==0||co?.bronzeScore!==900||co?.kind!=='score')return null;
    let supplies;try{supplies=normalizedSupply(c);}catch{return null;}
    const baitInfo={508:313,509:312,510:317,511:311}[id];
    if(supplies.length!==(baitInfo?2:1)||!supplies.some(s=>s.info===455&&s.count===20)||
       (baitInfo&&!supplies.some(s=>s.info===baitInfo&&s.count===999)))return null;
    return {id,recipe,gatherJob,craftJob,supplyGroup,recipeGroup,output,outputQuantity:1,evaluationRef:dualEvaluationRefs[id-496],
      ingredients:[{item,name,count,supplied:false},{item:48233,name:'Cosmic Container',count:1,supplied:true}],
      supplies,thresholds:{bronze:900,silver:1800,gold:2700},seconds:1200,
      points:revision?{nq:300,hq:900,revision}:null};
  }
  // Individually named historical 7.21 completion route, not isolated scoring.
  function dualReportedRoute(m,c) {
    const model=dualModel(m,c);
    if(!model||![497,498,499,500,501,502,503,504,506,507].includes(model.id))return null;
    return {id:model.id,recipe:model.recipe,output:model.output,hqCrafts:3,
      materials:model.ingredients.map(i=>({item:i.item,name:i.name,count:i.count*3,supplied:i.supplied})),
      source:'https://jp.finalfantasyxiv.com/lodestone/character/34803420/blog/5654139',recordedPatch:'7.21'};
  }
  function dualPlan(model,fields) {
    if(!model||!Array.isArray(model.ingredients)||!model.ingredients.length)throw Error('Dual recipe unavailable.');
    const stock=fields.stock;
    if(!stock||Object.keys(stock).length!==model.ingredients.length)throw Error('Enter every ingredient balance.');
    const score=integer(fields.score,0,999999999,'Current score'),
      remaining=integer(fields.seconds,0,model.seconds,'Seconds remaining'),
      desired=integer(fields.desired,1,99999,'Desired crafts');
    if(!own(model.thresholds,fields.medal))throw Error('Choose a medal.');
    const goal=model.thresholds[fields.medal],gap=Math.max(0,goal-score);
    const seen=new Set(),rows=model.ingredients.map(i=>{
      if(!Number.isSafeInteger(i.item)||i.item<1||seen.has(i.item)||!own(stock,i.item)||
         !Number.isSafeInteger(i.count)||i.count<1||i.count>99999)throw Error('Invalid recipe or ingredient balance.');
      seen.add(i.item);
      const held=integer(stock[i.item],0,999999999,'Current '+i.name);
      return {...i,held,capacity:Math.floor(held/i.count),additional:Math.max(0,desired*i.count-held)};
    });
    const maxCrafts=Math.min(...rows.map(i=>i.capacity)),limiting=rows.filter(i=>i.capacity===maxCrafts).map(i=>i.item);
    const scoreForQuality=model.points&&model.outputQuantity===1?Object.fromEntries(['nq','hq'].map(q=>{
      const p=model.points[q],crafts=Math.ceil(gap/p);
      return [q,{points:p,crafts,withinStock:crafts<=maxCrafts,additional:rows.map(i=>({item:i.item,count:Math.max(0,crafts*i.count-i.held)}))}];
    })):null;
    return {goal,gap,remaining,expired:remaining===0,maxCrafts,limiting,desired,
      ingredients:rows,withinStock:desired<=maxCrafts,
      outputItems:maxCrafts*model.outputQuantity,scoreForQuality};
  }

  // Historical observations are not global score data.
  function dualSynthesisCompare(model,fields,observations,reserve=0) {
    const plan=dualPlan(model,fields);
    if(model.outputQuantity!==1||!Array.isArray(observations)||observations.length>2)throw Error('Invalid synthesis observations.');
    const hold=integer(reserve,0,model.seconds,'Time reserve'),available=Math.max(0,plan.remaining-hold);
    const events=observations.map(o=>{
      if(o.mission!==model.id||o.recipe!==model.recipe||o.output!==model.output||
         !['nq','hq','failed'].includes(o.outcome)||typeof o.isolated!=='boolean'||typeof o.repeat!=='boolean')throw Error('Confirm exact synthesis identity and outcome.');
      const before=integer(o.before,0,999999999,'Before score'),after=integer(o.after,before,999999999,'After score'),
        seconds=integer(o.seconds,1,model.seconds,'Observed seconds');
      return {outcome:o.outcome,before,after,delta:after-before,seconds,isolated:o.isolated,repeat:o.repeat};
    });
    const duplicate=events.length===2&&['outcome','before','after','seconds'].every(k=>events[0][k]===events[1][k]);
    const isolated=events.filter(e=>e.isolated);
    const conflict=isolated.some((e,i)=>e.outcome!=='failed'&&(
      (model.points&&e.delta!==model.points[e.outcome])||
      isolated.slice(i+1).some(other=>other.outcome===e.outcome&&other.delta!==e.delta)));
    const scenarios=[];
    if(!duplicate&&!conflict&&!plan.expired&&plan.gap>0){
      for(const e of isolated){
        if(!e.repeat||e.outcome==='failed'||e.delta<=0)continue;
        const crafts=Math.ceil(plan.gap/e.delta),timeCapacity=Math.floor(available/e.seconds);
        scenarios.push({outcome:e.outcome,points:e.delta,secondsPerCraft:e.seconds,crafts,
          totalSeconds:crafts*e.seconds,timeCapacity,withinStock:crafts<=plan.maxCrafts,withinTime:crafts<=timeCapacity,
          possibleCrafts:Math.min(plan.maxCrafts,timeCapacity),
          missing:plan.ingredients.map(i=>({item:i.item,count:Math.max(0,crafts*i.count-i.held)}))});
      }
    }
    return {plan,available,events,duplicate,conflict,scenarios};
  }

  root.CosmicCore={refine,rotationCache,recipeMaterials,craftDuty,snapshotSettings,snapshotCompare,dualSource,dualReviewRevisions,normalizedSupply,dualModel,dualReportedRoute,dualPlan,dualSynthesisCompare,planets,ranks,jobs,call,catalog,inventory,integer,request,setTarget,evaluate,guideSettings,guideState,guideOptions,guideAdvance};
  if (typeof module!=='undefined' && module.exports) module.exports=root.CosmicCore;
})(globalThis);
