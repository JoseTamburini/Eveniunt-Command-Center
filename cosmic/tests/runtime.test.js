'use strict';
// Real embedded Wasm and offline browser acceptance tests. Requires npm ci and Playwright Chromium.
// Run: node cosmic/build.js && node --test cosmic/tests/runtime.test.js
const test=require('node:test'), assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fixture=require('../../crafting/atelier/tests/fixtures/raphael-cli.json').cases.find(c=>c.recipeId===38200);
const url=pathToFileURL(path.join(__dirname,'../dist/eveniunt-cosmic.html')).href;
let browser;
test.before(async()=>{browser=await chromium.launch();});
test.after(async()=>{if(browser)await browser.close();});
async function open(){
  const ctx=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
  const page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))external.push(r.url());});
  await ctx.route('**/*',r=>/^(file|blob|data):/.test(r.request().url())?r.continue():r.abort());
  await page.goto(url);
  await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('1584 Cosmic recipes loaded'),null,{timeout:60000});
  return {ctx,page,errors,external};
}
async function pick(page,id){
  await page.fill('#query',String(id));
  await page.selectOption('#recipe',String(id));
  await page.waitForFunction(id=>document.getElementById('summary').textContent.endsWith('Recipe '+id),id);
}
async function stats(page){
  for(const [id,value] of Object.entries({level:100,craftsmanship:5800,control:5600,cp:750}))
    await page.fill('#'+id,String(value));
}
test('actual pinned database and native expert fixture', {timeout:360000},async()=>{
  const {ctx,page,errors,external}=await open();
  try{
    const result=await page.evaluate(async f=>{
      const get=id=>document.getElementById(id).textContent;
      const B=new Function(get('raphael-glue')+'\nreturn wasm_bindgen;')();
      await B({module_or_path:Uint8Array.from(atob(get('raphael-wasm').trim()),c=>c.charCodeAt(0))});
      const E=new Function(get('engine')+'\nreturn globalThis.CS;')();
      const C=globalThis.CosmicCore,D=JSON.parse(get('cosmic-data'));
      const rows=C.inventory(D,Object.keys(D.cosmic).map(id=>{
        const row=C.call(B,'recipe',Number(id),'en');
        if(row.id!==Number(id))throw Error('Recipe identity '+id);
        return row;
      }));
      const normal=rows.find(r=>r.id===36165),expert=rows.find(r=>r.id===f.recipeId);
      const req={recipeId:f.recipeId,stats:{craftsmanship:f.stats[0],control:f.stats[1],cp:f.stats[2],level:100,manipulation:true}};
      const solved=C.call(B,'solve',JSON.stringify(req),()=>{},()=>{});
      const actions=C.call(B,'actions','en');
      const sim=C.call(B,'simulate',JSON.stringify(req),Uint32Array.from(solved.actions));
      const last=sim.steps.at(-1);
      const adapted=C.request(D,expert,{...req.stats,initialQuality:0});
      const target=C.setTarget(adapted,D.cosmic[expert.id],C.call(B,'settings',JSON.stringify(adapted)),'auto');
      const replay=C.evaluate(B,E,D,expert,target,solved.actions,false);
      return {count:rows.length,normal:normal.expert,expert:expert.expert,keys:solved.actions.map(i=>actions[i].key),
        last:{progress:last.progress,quality:last.quality,durability:last.durability},steps:sim.steps.length,
        replay:{quality:replay.quality,progress:replay.progress,sample:replay.sample,cards:replay.cards.length}};
    },fixture);
    assert.equal(result.count,1584);assert.equal(result.normal,false);assert.equal(result.expert,true);
    assert.deepEqual(result.keys,fixture.actions);
    assert.deepEqual(result.last,{progress:fixture.progress,quality:fixture.quality,durability:fixture.durability});
    assert.equal(result.steps,fixture.steps);
    assert.equal(result.replay.quality,fixture.quality);assert.equal(result.replay.progress,fixture.progress);
    assert.equal(result.replay.sample.n,3000);assert.ok(result.replay.cards>=1);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log(JSON.stringify(result));
  }finally{await ctx.close();}
});
test('actual offline UI, invalid stats, cancellation and fresh results at 360px',{timeout:720000},async()=>{
  const {ctx,page,errors,external}=await open();
  try{
    const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    await noOverflow();
    assert.equal(await page.locator('#mission-count').textContent(),'1240 matching crafting missions');
    await page.fill('#query','mission 10');
    assert.equal(await page.locator('#mission-count').textContent(),'1 matching crafting missions');
    await page.selectOption('#mission','10');
    assert.deepEqual(await page.locator('#recipe option').evaluateAll(os=>os.map(o=>Number(o.value)).sort((a,b)=>a-b)),[36174,36175]);
    assert.match(await page.locator('#mission-details').textContent(),/Data Entry Paper · Mission #10/);
    await page.fill('#query','mission 1');
    assert.equal(await page.locator('#mission').inputValue(),'');
    assert.equal(await page.locator('#recipe').inputValue(),'36165');
    assert.match(await page.locator('#mission-details').textContent(),/Gold 2400/);
    assert.match(await page.locator('#mission-details').textContent(),/3 × Standard High-density Fiberboard/);
    await page.fill('#query','no mission or recipe matches this');
    assert.equal(await page.locator('#solve').isDisabled(),true);
    assert.equal(await page.locator('#mission-details').textContent(),'');
    await pick(page,36165);await stats(page);
    await page.fill('#cp','0');await page.click('#solve');
    assert.equal(await page.locator('#cp').evaluate(e=>e.validity.valid),false);
    assert.equal(await page.locator('#result .card').count(),0);
    await page.fill('#cp','750');await page.click('#solve');
    await page.waitForSelector('#result .card',{timeout:300000});
    assert.match(await page.locator('#status').textContent(),/Normal-condition simulation/);
    await noOverflow();
    await pick(page,38200);
    assert.equal(await page.locator('#result .card').count(),0);
    await page.selectOption('#target','1');
    await page.fill('#query','3820');
    assert.equal(await page.locator('#recipe').inputValue(),'38200');
    assert.equal(await page.locator('#target').inputValue(),'1');
    await page.selectOption('#target','auto');
    // Submit and cancel within a single browser task, before any worker response can run.
    await page.evaluate(()=>{
      document.getElementById('craft').requestSubmit();
      const cancel=document.getElementById('cancel');
      if(cancel.disabled)throw Error('Solve was not submitted');
      cancel.click();
    });
    await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('1584 Cosmic recipes loaded'),null,{timeout:60000});
    assert.equal(await page.locator('#result .card').count(),0);
    await pick(page,38200);await stats(page);await page.click('#solve');
    await page.waitForSelector('#result .card',{timeout:300000});
    assert.match(await page.locator('#result').textContent(),/Expert model: \d+ \/ 3000/);
    await noOverflow();assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('offline gathering catalog filters and objective details at 360px',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open();
  try{
    assert.equal(await page.locator('#gather-count').textContent(),'475 matching gathering missions');
    for(const [planet,n] of [['sinus-ardorum',52],['phaenna',45],['oizys',30],['auxesia',30]]){
      await page.selectOption('#gather-planet',planet);await page.selectOption('#gather-job','FSH');
      assert.equal(await page.locator('#gather-count').textContent(),n+' matching gathering missions');
    }
    await page.selectOption('#gather-planet','');await page.selectOption('#gather-job','');
    await page.fill('#gather-query','mission #361');
    assert.equal(await page.locator('#gather-count').textContent(),'1 matching gathering missions');
    assert.match(await page.locator('#gather-details').textContent(),/Hub Vicinity Survey/);
    assert.match(await page.locator('#gather-details').textContent(),/Gold score: 1700/);
    assert.match(await page.locator('#gather-details').textContent(),/Lunar Meteorite · Game item ID 48635/);
    assert.match(await page.locator('#gather-details').textContent(),/The Cosmoor/);
    assert.match(await page.locator('#gather-details').textContent(),/limited quantity/);
    await page.getByLabel('Current GP').fill('500');await page.getByLabel('Remaining attempts').fill('4');await page.getByLabel('Bountiful II extra yield').fill('3');
    assert.match(await page.locator('#gather-details').textContent(),/12 extra items for 400 GP/);
    assert.match(await page.locator('#gather-details').textContent(),/8 extra items for 500 GP/);
    await page.getByLabel('Bountiful II extra yield').fill('4');
    assert.match(await page.locator('#gather-details').textContent(),/Enter valid whole numbers/);
    await page.fill('#gather-query','887');
    assert.match(await page.locator('#gather-details').textContent(),/Mission-specific score planning \(community observations\)/);
    await page.getByLabel('Current displayed mission score').fill('2050');
    await page.getByLabel('Fresh chain successes to compare').fill('4');
    assert.match(await page.locator('#gather-details').textContent(),/Gap to source Gold threshold: 800 points\. Boon-only scenario: 4 additional boons at 200 points each\. Fresh chain scenario: 300 points; remaining gap 500\./);
    assert.match(await page.locator('#gather-details').textContent(),/Solid Reason/);
    await page.getByLabel('Fresh chain successes to compare').fill('9');
    assert.match(await page.locator('#gather-details').textContent(),/Enter a nonnegative whole score/);
    await page.fill('#gather-query','929');
    assert.match(await page.locator('#gather-details').textContent(),/Ageless Words/);
    assert.equal(await page.getByLabel('Current displayed mission score').inputValue(),'');
    await page.fill('#gather-query','379');
    await page.getByLabel('Current displayed mission score').fill('2450');
    await page.getByLabel('Fresh chain successes to compare').fill('8');
    assert.match(await page.locator('#gather-details').textContent(),/Fresh chain scenario: 1100 points; remaining gap 0/);
    await page.fill('#gather-query','916');
    await page.getByLabel('Current displayed mission score').fill('0');
    await page.getByLabel('Collectability to compare').fill('900');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional items: 9–13/);
    await page.getByLabel('Collectability to compare').fill('349');
    assert.match(await page.locator('#gather-details').textContent(),/within the reported range/);
    await page.fill('#gather-query','958');
    assert.match(await page.locator('#gather-details').textContent(),/Slumpbloom/);
    assert.equal(await page.getByLabel('Current displayed mission score').inputValue(),'');
    await page.fill('#gather-query','951');
    await page.getByLabel('Current displayed mission score').fill('1250');
    await page.getByLabel('Required reduced items already produced').fill('25');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional outputs to meet both: 7/);
    await page.getByLabel('Required reduced items already produced').fill('-1');
    assert.match(await page.locator('#gather-details').textContent(),/within the reported range/);
    await page.fill('#gather-query','909');
    await page.getByLabel('Current displayed mission score').fill('1250');
    await page.getByLabel('Required reduced items already produced').fill('25');
    assert.match(await page.locator('#gather-details').textContent(),/Ironquartz Sand/);
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional outputs to meet both: 7/);
    await page.fill('#gather-query','888');
    await page.getByLabel('Current displayed mission score').fill('0');
    await page.getByLabel('Fresh chain successes to compare').fill('7');
    assert.match(await page.locator('#gather-details').textContent(),/Fresh chain scenario: 900 points; remaining gap 0/);
    assert.doesNotMatch(await page.locator('#gather-details').textContent(),/Boon-only scenario/);
    await page.fill('#gather-query','947');
    assert.equal(await page.getByLabel('Fresh chain successes to compare').count(),0);
    await page.getByLabel('Current displayed mission score').fill('1599');
    assert.match(await page.locator('#gather-details').textContent(),/Boon-only scenario: 3 additional boons/);
    await page.fill('#gather-query','372');
    assert.match(await page.locator('#gather-details').textContent(),/numerical values are unknown/);
    assert.equal(await page.getByLabel('Fresh chain successes to compare').count(),0);
    await page.fill('#gather-query','955');
    await page.getByLabel('Current displayed mission score').fill('0');
    await page.getByLabel('Collectability to compare').fill('900');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional items: 4–5/);
    await page.getByLabel('Collectability to compare').fill('149');
    assert.match(await page.locator('#gather-details').textContent(),/within the reported range/);
    await page.fill('#gather-query','1322');
    assert.match(await page.locator('#gather-details').textContent(),/Mission-specific progress planner/);
    await page.getByLabel('Current displayed mission score').fill('1000');
    await page.getByLabel('Seconds remaining').fill('120');
    await page.getByLabel('Hypothetical score increment per batch').fill('200');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional repeated batches: 3/);
    await page.fill('#gather-query','1654');
    assert.equal(await page.getByLabel('Current displayed mission score').inputValue(),'');
    assert.equal(await page.getByLabel('Hypothetical score increment per batch').count(),0);
    await page.getByLabel('Current displayed mission score').fill('2000');
    await page.getByLabel('Seconds remaining').fill('60');
    await page.getByLabel('Actual bait remaining').fill('2');
    assert.match(await page.locator('#gather-details').textContent(),/Bait remaining: 2/);
    assert.doesNotMatch(await page.locator('#gather-details').textContent(),/Required score pace:/);
    await page.getByLabel('Actual bait remaining').fill('6');
    assert.match(await page.locator('#gather-details').textContent(),/Enter valid whole numbers within the mission limits/);
    await page.fill('#gather-query','1655');
    await page.getByLabel('Current displayed mission score').fill('3000');
    await page.getByLabel('Seconds remaining').fill('120');
    await page.getByLabel('Actual bait remaining').fill('5');
    await page.getByLabel('Distinct fish types already caught').fill('1');
    assert.match(await page.locator('#gather-details').textContent(),/Additional distinct types required: 1/);
    await page.fill('#gather-query','1327');
    assert.match(await page.locator('#gather-details').textContent(),/Enable Collect/);
    await page.fill('#gather-query','1610');
    assert.match(await page.locator('#gather-details').textContent(),/Both quantity and collectability are scored/);
    await page.fill('#gather-query','1282');
    await page.getByLabel('Current displayed mission score').fill('1500');
    await page.getByLabel('Seconds remaining').fill('60');
    await page.getByLabel('Required reduced items already produced').fill('20');
    assert.match(await page.locator('#gather-details').textContent(),/Required output gap: 5. Required output pace: 5 items\/minute/);
    await page.fill('#gather-query','1329');
    assert.equal(await page.getByLabel('Seconds remaining').count(),0);
    await page.fill('#gather-query','388');
    assert.equal(await page.getByLabel('Required reduced items already produced').count(),0);
    await page.fill('#gather-query','361');
    assert.equal(await page.getByLabel('Current displayed mission score').count(),0);
    await page.fill('#gather-query','496');assert.match(await page.locator('#gather-details').textContent(),/Also requires CRP/);
    await page.fill('#gather-query','1699');assert.match(await page.locator('#gather-details').textContent(),/Objective 2/);
    assert.equal(await page.getByLabel('Current GP').count(),0);
    await page.fill('#gather-query','453');
    assert.match(await page.locator('#gather-details').textContent(),/Western Water Inspection/);
    assert.match(await page.locator('#gather-details').textContent(),/Required quantity \(source\): 2 · Cobalt Eel · Game item ID 45701/);
    assert.match(await page.locator('#gather-details').textContent(),/Source fishing spots at this location: 9 spots \(IDs #10033, #10045, #10051, #10054, #10061, #10065, #10077, #10089, #10092\.\) Fish pool: 34 distinct source item IDs, 34 named in the pinned Item sheet\./);
    assert.match(await page.locator('#gather-details').textContent(),/Fishing spot #10033: no fish listed in the source row\./);
    assert.match(await page.locator('#gather-details').textContent(),/Fishing spot #10045: Bluemoon Loach \(item 45699\) · Lunar Raiamas \(item 45700\) · Cobalt Eel \(item 45701\)\./);
    assert.match(await page.locator('#gather-details').textContent(),/Required fish confirmed present in this location’s source fish pool \(source join; no catch-rate claim\)\./);
    assert.match(await page.locator('#gather-details').textContent(),/Objective 1 target: 2 × Cobalt Eel \(item 45701\) · matching source spot #10045\./);
    await page.fill('#gather-query','367');
    assert.match(await page.locator('#gather-details').textContent(),/Objective 1 item pace: Lunar Earth Fragment · 10 items ≈ 1 per minute/);
    assert.match(await page.locator('#gather-details').textContent(),/Objective 1 item pace: Lunar Rock · 15 items ≈ 1\.5 per minute/);
    await page.fill('#gather-query','361');
    assert.match(await page.locator('#gather-details').textContent(),/Source score ladder: objective Bronze values #1: 0 \(sum 0\) · Silver threshold 1550 · Gold threshold 1700\./);
    assert.match(await page.locator('#gather-details').textContent(),/Objective source values alone do not reach the Silver threshold; how those values relate to actual scoring is not established\./);
    assert.match(await page.locator('#gather-details').textContent(),/Required pace \(source arithmetic\): 25 items ≈ 2\.5 per minute across the 600-second source time limit\. Even pacing assumed; not a tested route\./);
    assert.match(await page.locator('#gather-details').textContent(),/Same source location \(PlaceName 5220 · The Cosmoor\): 34 other gathering missions: 362, 363, 364, 365, 366, 385, 388, 393, 400, 406, \+24 more\. Shared location does not imply a shared in-game node\./);
    assert.match(await page.locator('#gather-details').textContent(),/Lunar Meteorite is also required by missions 362, 363, 365, 393\./);
    await page.fill('#gather-query','1699');assert.match(await page.locator('#gather-details').textContent(),/Objective 2/);
    await page.selectOption('#gather-job','MIN');assert.equal(await page.locator('#gather-count').textContent(),'0 matching gathering missions');
    assert.equal(await page.locator('#gather-mission').isDisabled(),true);
    assert.equal(await page.locator('#gather-details').textContent(),'');
    assert.equal(await page.locator('#mission-count').textContent(),'1240 matching crafting missions');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});
