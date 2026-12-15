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
    if (stats.level < row.level) throw new Error('Your level is below the recipe level.');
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
    if (choice === 'full' || (!meta.tiers && choice === 'auto')) return {...req,targetQuality:max};
    const idx = choice === 'auto' ? 2 : integer(choice,1,3,'Target tier')-1;
    if (!Array.isArray(meta.tiers) || meta.tiers.length !== 3) throw new Error('No tier thresholds for this recipe.');
    return {...req,targetQuality:integer(meta.tiers[idx],0,max,'Target quality')};
  }
  function evaluate(bridge, engine, data, row, req, actions, cosmicTool) {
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
      for (let i=0;i<3000;i++) {
        let s=engine.initialState(gst);
        s.mmCharges=0;
        const rnd=engine.mulberry32(9000+i);
        for (const idx of actions) {
          if (s.done) break;
          const key=actionList[idx].key, a=engine.A[map[key]||key];
          if (!a || engine.whyNot(a,s,gst)) { s.done=2; break; }
          s=engine.stepSample(s,a,gst,rnd);
        }
        if (s.done===1) { finished++; if (s.quality>=req.targetQuality) hits++; }
      }
      sample={n:3000,hits,finished};
    }
    const cards=call(bridge,'macros','{}',Uint32Array.from(actions),'en');
    if (!Array.isArray(cards) || !cards.length || cards.some(c => typeof c.text!=='string' || !c.text.trim() || c.text.trim().split(/\r?\n/).length>15)) throw new Error('Invalid macro cards.');
    const meta=data.cosmic[row.id];
    return {complete,normalOk,quality,progress:last.progress,maxProgress:rs.maxProgress,maxQuality:rs.maxQuality,
      target:req.targetQuality,tier:complete&&meta.tiers?meta.tiers.filter(q=>quality>=q).length:null,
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
  root.CosmicCore={planets,ranks,jobs,call,catalog,inventory,integer,request,setTarget,evaluate,guideSettings,guideState,guideOptions,guideAdvance};
  if (typeof module!=='undefined' && module.exports) module.exports=root.CosmicCore;
})(globalThis);
