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
async function open(width=360){
  const mobile=width<=360;
  const ctx=await browser.newContext({viewport:{width,height:800},isMobile:mobile,hasTouch:mobile});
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
    assert.equal(await page.locator('select[aria-label="Mission completion #1"]').isDisabled(),true);
    const beforeClear=await page.locator('#result textarea').first().inputValue();
    await page.click('#craft-clear-filters');
    assert.equal(await page.inputValue('#recipe'),'36165');
    assert.equal(await page.locator('#result textarea').first().inputValue(),beforeClear);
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
    const retainedMacro=await page.locator('#result textarea').first().inputValue();
    await page.click('#start-snapshot');await page.waitForSelector('#snapshot-confirm',{timeout:60000});
    assert.equal(await page.locator('#result textarea').first().inputValue(),retainedMacro);
    await page.click('#start-guide');
    await page.waitForSelector('#guide-condition',{timeout:60000});
    assert.equal(await page.locator('#result .card').count(),0);
    assert.match(await page.locator('#guide-session').textContent(),/Material Miracle are excluded/);
    await page.check('#guide-confirm');
    assert.equal(await page.locator('#guide-action').count(),0);
    await page.selectOption('#guide-condition','0');
    assert.equal(await page.locator('#guide-confirm').isChecked(),false);
    assert.equal(await page.locator('#guide-action').count(),0);
    await page.check('#guide-confirm');
    assert.equal((await page.locator('#guide-action option').allTextContents()).some(s=>s.includes('Material Miracle')),false);
    await page.selectOption('#guide-action','Reflect');
    assert.match(await page.locator('#guide-preview').textContent(),/CP cost 6/);
    await page.selectOption('#guide-outcome','failure');
    await page.click('#guide-advance');
    assert.match(await page.locator('#guide-preview').textContent(),/conflicts/);
    await page.selectOption('#guide-outcome','success');
    await page.click('#guide-advance');
    assert.match(await page.locator('#guide-session').textContent(),/Inner Quiet 2/);
    assert.equal(await page.locator('#guide-condition').inputValue(),'');
    assert.equal(await page.locator('#guide-confirm').isChecked(),false);
    await page.fill('#query','mission '+await page.evaluate(()=>JSON.parse(document.getElementById('cosmic-data').textContent).missions.find(m=>m.recipes.includes(38200)).id));
    assert.equal(await page.inputValue('#recipe'),'38200');
    assert.match(await page.locator('#guide-session').textContent(),/Inner Quiet 2/);
    await page.fill('#cp','749');
    assert.equal(await page.locator('#guide-session').textContent(),'');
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
    await page.getByLabel('Reserve for this node comparison (GP)').fill('200');
    assert.match(await page.locator('#gather-details').textContent(),/9 extra items for 300 GP/);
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
    await page.fill('#gather-query','921');
    await page.getByLabel('Current displayed mission score').fill('1500');
    await page.getByLabel('Required reduced items already produced').fill('30');
    assert.match(await page.locator('#gather-details').textContent(),/Aether Potash/);
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional outputs to meet both: 20/);
    await page.getByLabel('Observed batch collectable inputs').fill('2');
    await page.getByLabel('Observed batch required outputs').fill('7');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional comparable batches: 3; additional collectable inputs: 6/);
    await page.getByLabel('Required reduced items already produced').fill('6');
    assert.match(await page.locator('#gather-details').textContent(),/Observed batch outputs must be included/);
    await page.getByLabel('Required reduced items already produced').fill('30');
    await page.getByLabel('Current displayed mission score').fill('349');
    assert.match(await page.locator('#gather-details').textContent(),/Current score must include/);
    await page.getByLabel('Current displayed mission score').fill('1500');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional comparable batches: 3/);
    await page.getByLabel('Observed batch required outputs').fill('0');
    assert.match(await page.locator('#gather-details').textContent(),/positive whole batch counts/);
    await page.fill('#gather-query','963');
    assert.equal(await page.getByLabel('Observed batch collectable inputs').inputValue(),'');
    await page.fill('#gather-query','1640');
    await page.getByLabel('Current displayed mission score').fill('1500');
    await page.getByLabel('Required reduced items already produced').fill('20');
    await page.getByLabel('Seconds remaining',{exact:true}).fill('60');
    await page.getByLabel('Observed batch collectable inputs').fill('2');
    await page.getByLabel('Observed batch required outputs').fill('3');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional comparable batches: 2; additional collectable inputs: 4.*Quantity target only/);
    await page.getByLabel('Observed batch required outputs').fill('21');
    assert.match(await page.locator('#gather-details').textContent(),/Observed batch outputs must be included/);
    await page.selectOption('#gather-planet','sinus-ardorum');
    await page.fill('#gather-query','433');
    assert.match(await page.locator('#gather-details').textContent(),/Goldeye Nectar/);
    await page.getByLabel('Current displayed mission score').fill('1250');
    await page.getByLabel('Required reduced items already produced').fill('25');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional outputs to meet both: 14/);
    await page.fill('#gather-query','388');
    assert.match(await page.locator('#gather-details').textContent(),/Mission-specific progress planner/);
    await page.selectOption('#gather-planet','');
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
    await page.getByLabel('Seconds remaining',{exact:true}).fill('120');
    await page.getByLabel('Hypothetical score increment per batch').fill('200');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional repeated batches: 3/);
    await page.fill('#gather-query','1654');
    assert.equal(await page.getByLabel('Current displayed mission score').inputValue(),'');
    assert.equal(await page.getByLabel('Hypothetical score increment per batch').count(),0);
    await page.getByLabel('Current displayed mission score').fill('2000');
    await page.getByLabel('Seconds remaining',{exact:true}).fill('60');
    await page.getByLabel('Actual bait remaining').fill('2');
    assert.match(await page.locator('#gather-details').textContent(),/Bait remaining: 2/);
    assert.doesNotMatch(await page.locator('#gather-details').textContent(),/Required score pace:/);
    await page.getByLabel('Actual bait remaining').fill('6');
    assert.match(await page.locator('#gather-details').textContent(),/Enter valid whole numbers within the mission limits/);
    await page.fill('#gather-query','1655');
    await page.getByLabel('Current displayed mission score').fill('3000');
    await page.getByLabel('Seconds remaining',{exact:true}).fill('120');
    await page.getByLabel('Actual bait remaining').fill('5');
    await page.getByLabel('Distinct fish types already caught').fill('1');
    assert.match(await page.locator('#gather-details').textContent(),/Additional distinct types required: 1/);
    await page.fill('#gather-query','1327');
    assert.match(await page.locator('#gather-details').textContent(),/Enable Collect/);
    await page.fill('#gather-query','1610');
    assert.match(await page.locator('#gather-details').textContent(),/Both quantity and collectability are scored/);
    await page.fill('#gather-query','1282');
    await page.getByLabel('Current displayed mission score').fill('1500');
    await page.getByLabel('Seconds remaining',{exact:true}).fill('60');
    await page.getByLabel('Required reduced items already produced').fill('20');
    assert.match(await page.locator('#gather-details').textContent(),/Required output gap: 5. Required output pace: 5 items\/minute/);
    await page.fill('#gather-query','1322');
    await page.getByLabel('Fisher current displayed score').fill('300');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('50098');
    await page.getByLabel('Compare large-sized fish').check();
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional individual fish: 2/);
    await page.fill('#gather-query','1652');
    assert.equal(await page.getByLabel('Fisher current displayed score').inputValue(),'');
    assert.equal(await page.getByLabel('Compare large-sized fish').isChecked(),false);
    await page.getByLabel('Fisher current displayed score').fill('301');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('52103');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional individual fish: 8/);
    await page.getByLabel('Fisher current displayed score').fill('-1');
    assert.match(await page.locator('#gather-details').textContent(),/Enter a valid whole score/);
    await page.fill('#gather-query','483');
    await page.getByLabel('Lunar Scorpion (item 45804)').check();
    await page.getByLabel('Stellar Worm remaining').fill('0');
    assert.match(await page.locator('#gather-details').textContent(),/Reported distinct-species score: 1000/);
    assert.match(await page.locator('#gather-details').textContent(),/Missing types with no listed bait remaining: Culter Arsenici, Lamentorum Regotoise/);
    await page.getByLabel('Stellar Worm remaining').fill('11');
    assert.match(await page.locator('#gather-details').textContent(),/Enter actual whole bait counts/);
    await page.fill('#gather-query','1324');
    await page.getByLabel('Largest observed fish size (ilms)').fill('36.89');
    assert.match(await page.locator('#gather-details').textContent(),/Reported formula score: 3689. Remaining score: 1/);
    await page.getByLabel('Largest observed fish size (ilms)').fill('36.90');
    assert.match(await page.locator('#gather-details').textContent(),/Reported formula score: 3690. Remaining score: 0/);
    await page.fill('#gather-query','973');
    assert.match(await page.locator('#gather-details').textContent(),/Reported bait: Cosmoworm/);
    await page.getByLabel('Fisher current displayed score').fill('401');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('47451');
    await page.getByLabel('Compare large-sized fish').check();
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional individual fish: 3/);
    await page.fill('#gather-query','1328');
    assert.match(await page.locator('#gather-details').textContent(),/Inverted Anchovy: DH unknown, TH unknown/);
    assert.match(await page.locator('#gather-details').textContent(),/Reported bait: Cosmic Lugworm/);
    await page.fill('#gather-query','1658');
    assert.match(await page.locator('#gather-details').textContent(),/Reported bait: Sticky Larva/);
    await page.fill('#gather-query','971');
    await page.getByLabel('Largest observed fish size (ilms)').fill('36.89');
    assert.match(await page.locator('#gather-details').textContent(),/Reported formula score: 3689. Remaining score: 1/);
    await page.fill('#gather-query','1654');
    assert.equal(await page.getByLabel('Largest observed fish size (ilms)').count(),0);
    await page.fill('#gather-query','468');
    await page.getByLabel('Fisher current displayed score').fill('0');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('45762');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional catches at higher reported endpoint: 15. At lower reported endpoint: 150/);
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('45759');
    assert.match(await page.locator('#gather-details').textContent(),/No positive score in this observation/);
    await page.fill('#gather-query','475');
    assert.equal(await page.getByLabel('Fisher current displayed score').inputValue(),'');
    await page.getByLabel('Fisher current displayed score').fill('0');
    assert.match(await page.locator('#gather-details').textContent(),/No reported points for this selection/);
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('45798');
    await page.getByLabel('Compare sheet large column').check();
    assert.match(await page.locator('#gather-details').textContent(),/Conditional catches at higher reported endpoint: 7/);
    await page.fill('#gather-query','1001');
    assert.match(await page.locator('#gather-details').textContent(),/Initial bait supply: 10/);
    await page.getByLabel('Fisher current displayed score').fill('0');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('47584');
    await page.getByLabel('Compare sheet large column').check();
    assert.match(await page.locator('#gather-details').textContent(),/Conditional catches at higher reported endpoint: 2. At lower reported endpoint: 4/);
    await page.fill('#gather-query','987');
    assert.match(await page.locator('#gather-details').textContent(),/Initial bait supply: 15/);
    await page.getByLabel('Fisher current displayed score').fill('500');
    assert.match(await page.locator('#gather-details').textContent(),/No positive score in this observation/);
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('47528');
    await page.getByLabel('Compare sheet large column').check();
    assert.match(await page.locator('#gather-details').textContent(),/Conditional catches at higher reported endpoint: 3. At lower reported endpoint: 3/);
    await page.getByLabel('Current displayed mission score',{exact:true}).fill('1000');
    await page.getByLabel('Seconds remaining',{exact:true}).fill('120');
    await page.getByLabel('Actual bait remaining').fill('5');
    assert.match(await page.locator('#gather-details').textContent(),/Bait remaining: 5/);
    await page.fill('#gather-query','976');
    assert.equal(await page.getByLabel('Fisher current displayed score').inputValue(),'');
    await page.getByLabel('Fisher current displayed score').fill('0');
    assert.match(await page.locator('#gather-details').textContent(),/No reported points for this selection/);
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('47462');
    assert.match(await page.locator('#gather-details').textContent(),/Conditional catches at higher reported endpoint: 14. At lower reported endpoint: 138/);
    await page.fill('#gather-query','980');
    assert.match(await page.locator('#gather-details').textContent(),/Initial bait supply: 12/);
    await page.getByLabel('Fisher current displayed score').fill('0');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('47494');
    await page.getByLabel('Compare sheet large column').check();
    assert.match(await page.locator('#gather-details').textContent(),/Conditional catches at higher reported endpoint: 1. At lower reported endpoint: 1/);
    await page.fill('#gather-query','982');
    await page.getByLabel('Fisher current displayed score').fill('0');
    assert.match(await page.locator('#gather-details').textContent(),/No reported points for this selection/);
    await page.fill('#gather-query','995');
    assert.match(await page.locator('#gather-details').textContent(),/Initial bait supply: 10/);
    await page.getByLabel('Fisher current displayed score').fill('0');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('47643');
    await page.getByLabel('Compare sheet large column').check();
    assert.match(await page.locator('#gather-details').textContent(),/Conditional catches at higher reported endpoint: 3. At lower reported endpoint: 6/);
    await page.getByLabel('Current displayed mission score',{exact:true}).fill('1000');
    await page.getByLabel('Seconds remaining',{exact:true}).fill('300');
    await page.getByLabel('Actual bait remaining').fill('8');
    assert.match(await page.locator('#gather-details').textContent(),/Bait remaining: 8/);
    await page.fill('#gather-query','EX+: Stardust Bait Test');
    assert.equal(await page.getByLabel('Actual bait remaining').inputValue(),'8');
    await page.fill('#gather-query','1000');
    assert.match(await page.locator('#gather-details').textContent(),/Soda-lime Sunrise/);
    assert.equal(await page.getByLabel('Actual bait remaining').count(),0);
    await page.getByLabel('Fisher current displayed score').fill('0');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('47619');
    await page.getByLabel('Compare large-sized fish').check();
    assert.match(await page.locator('#gather-details').textContent(),/Conditional additional individual fish: 5/);
    await page.fill('#gather-query','1657');
    assert.match(await page.locator('#gather-details').textContent(),/do not establish a collectability breakpoint/);
    await page.fill('#gather-query','485');
    assert.match(await page.locator('#gather-details').textContent(),/Bright Cobalt Eel \(item 45814\): Identical Cast reported restricted/);
    assert.match(await page.locator('#gather-details').textContent(),/Bluemoon Loach \(item 45810\): Identical Cast unknown/);
    await page.fill('#gather-query','509');
    assert.match(await page.locator('#gather-details').textContent(),/Hopping Lungfish \(item 45922\): Identical Cast reported restricted/);
    await page.fill('#gather-query','510');
    assert.match(await page.locator('#gather-details').textContent(),/Raw Moonbright Tourmaline \(item 45928\): Identical Cast reported restricted; Double Hook reported count 4; Triple Hook reported count 7/);
    await page.fill('#gather-query','1338');
    assert.match(await page.locator('#gather-details').textContent(),/catch 2 × Pseudolumpsucker \(item 50171\); duration 6 minutes/);
    assert.equal(await page.getByLabel('Fisher current displayed score').count(),0);
    await page.getByLabel('Intuition: Pseudolumpsucker caught (need 2)',{exact:true}).fill('2');
    await page.getByLabel('Actual intuition seconds remaining (optional)').fill('45');
    assert.match(await page.locator('#gather-details').textContent(),/Reported counts met; confirm the live buff.*Entered live buff time: 45 seconds/);
    await page.fill('#gather-query','mission #1338');
    assert.equal(await page.getByLabel('Intuition: Pseudolumpsucker caught (need 2)',{exact:true}).inputValue(),'2');
    assert.equal(await page.getByLabel('Actual intuition seconds remaining (optional)').inputValue(),'45');
    assert.match(await page.locator('#gather-details').textContent(),/Reported counts met; confirm the live buff.*Entered live buff time: 45 seconds/);
    await page.getByRole('button',{name:'Reset intuition progress'}).click();
    await page.fill('#gather-query','1338');
    assert.equal(await page.getByLabel('Intuition: Pseudolumpsucker caught (need 2)',{exact:true}).inputValue(),'0');
    assert.equal(await page.getByLabel('Actual intuition seconds remaining (optional)').inputValue(),'');
    assert.match(await page.locator('#gather-details').textContent(),/Still needed in this attempt: Pseudolumpsucker 2/);
    await page.fill('#gather-query','1677');
    await page.getByLabel('Intuition: Topiary Gibal caught (need 2)',{exact:true}).fill('2');
    await page.getByLabel('Intuition: Drifting Dragon caught (need 1)',{exact:true}).fill('1');
    await page.getByLabel('Intuition: Fishform: Aqualevel caught (need 1)',{exact:true}).fill('1');
    assert.match(await page.locator('#gather-details').textContent(),/Reported counts met; confirm the live buff/);
    await page.getByLabel('Actual intuition seconds remaining (optional)').fill('91');
    assert.match(await page.locator('#gather-details').textContent(),/Enter valid nonnegative whole counts/);
    await page.fill('#gather-query','mission #1677');
    assert.equal(await page.getByLabel('Actual intuition seconds remaining (optional)').inputValue(),'91');
    assert.match(await page.locator('#gather-details').textContent(),/Enter valid nonnegative whole counts/);
    await page.getByLabel('Master current displayed score').fill('29999');
    assert.match(await page.locator('#gather-details').textContent(),/Gap to reported minimum completion score: 1 points/);
    await page.getByLabel('Master current displayed score').fill('30000');
    assert.match(await page.locator('#gather-details').textContent(),/Gap to reported minimum completion score: 0 points. Confirm completion in game/);
    assert.match(await page.locator('#gather-details').textContent(),/Gap to second source objective: 120000 points.*First threshold reached/);
    await page.getByLabel('Master current displayed score').fill('150000');
    assert.match(await page.locator('#gather-details').textContent(),/Gap to second source objective: 0 points.*Both score thresholds reached/);
    await page.fill('#gather-query','mission #1677');
    assert.equal(await page.getByLabel('Master current displayed score').inputValue(),'150000');
    await page.getByLabel('Master current displayed score').fill('-1');
    assert.match(await page.locator('#gather-details').textContent(),/Enter a valid nonnegative whole score/);
    assert.doesNotMatch(await page.locator('#gather-details').textContent(),/Both score thresholds reached/);
    await page.fill('#gather-query','1675');
    assert.equal(await page.getByLabel('Master current displayed score').inputValue(),'');
    await page.fill('#gather-query','1676');
    assert.match(await page.locator('#gather-details').textContent(),/Reported minimum completion score: 8000/);
    assert.match(await page.locator('#gather-details').textContent(),/Second objective: 30500 points.*community corroboration/);
    assert.match(await page.locator('#gather-details').textContent(),/\+240 seconds, \+700 GP, \+1 duty-action use, score multiplier 1\.5×/);
    await page.getByLabel('Master current displayed score').fill('30500');
    assert.match(await page.locator('#gather-details').textContent(),/Both score thresholds reached/);
    assert.equal(await page.getByRole('button',{name:'Reset intuition progress'}).count(),0);
    await page.fill('#gather-query','1677');
    assert.equal(await page.getByLabel('Intuition: Topiary Gibal caught (need 2)',{exact:true}).inputValue(),'0');
    assert.equal(await page.getByLabel('Actual intuition seconds remaining (optional)').inputValue(),'');
    await page.getByLabel('Intuition: Topiary Gibal caught (need 2)',{exact:true}).fill('1');
    await page.fill('#gather-query','no-such-mission');
    assert.equal(await page.getByRole('button',{name:'Reset intuition progress'}).count(),0);
    await page.fill('#gather-query','1677');
    assert.equal(await page.getByLabel('Intuition: Topiary Gibal caught (need 2)',{exact:true}).inputValue(),'0');
    await page.fill('#gather-query','495');
    assert.equal(await page.getByLabel('Master current displayed score').count(),0);
    assert.equal(await page.getByLabel('Actual intuition seconds remaining (optional)').count(),0);
    assert.match(await page.locator('#gather-details').textContent(),/Reported duration: unknown/);
    await page.fill('#gather-query','1004');
    assert.equal(await page.getByRole('button',{name:'Reset intuition progress'}).count(),0);
    assert.match(await page.locator('#gather-details').textContent(),/Sandwyrm: DH 1, TH 1.*Identical Cast reported restricted/);
    await page.getByLabel('Fisher current displayed score').fill('0');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('47673');
    await page.getByLabel('Compare large-sized fish').check();
    assert.match(await page.locator('#gather-details').textContent(),/Single: 1 fish, 10000 points, 5 successful equal-score batches; Double Hook: reported count 1; no supported multihook batch; Triple Hook: reported count 1; no supported multihook batch/);
    assert.match(await page.locator('#gather-details').textContent(),/Do not treat these as a combined rotation/);
    await page.fill('#gather-query','1666');
    assert.match(await page.locator('#gather-details').textContent(),/Eupseudohedron: DH 2, TH 3.*Identical Cast reported possible/);
    await page.getByLabel('Fisher current displayed score').fill('0');
    assert.match(await page.locator('#gather-details').textContent(),/Target comparison \(conditional individual catches at reported endpoints\)/);
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('52168');
    await page.getByLabel('Compare large-sized fish').check();
    assert.match(await page.locator('#gather-details').textContent(),/Triple Hook: 3 fish, 4200 points, 1 successful equal-score batches/);
    await page.fill('#gather-query','1329');
    assert.doesNotMatch(await page.locator('#gather-details').textContent(),/Fisher mission-specific numerical planning/);
    assert.equal(await page.getByLabel('Seconds remaining',{exact:true}).count(),0);
    await page.fill('#gather-query','388');
    assert.equal(await page.getByLabel('Required reduced items already produced').count(),1);
    assert.match(await page.locator('#gather-details').textContent(),/Mission-specific progress planner/);
    await page.fill('#gather-query','361');
    assert.equal(await page.getByLabel('Current displayed mission score').count(),0);
    assert.equal(await page.getByLabel('Required reduced items already produced').count(),0);
    await page.getByLabel('Available mission GP').fill('599');
    await page.getByLabel('GP to keep in reserve').fill('100');
    assert.match(await page.locator('#gather-details').textContent(),/King's Yield II \(500 GP\): short by 1 GP including reserve/);
    await page.getByLabel('Available mission GP').fill('600');
    assert.match(await page.locator('#gather-details').textContent(),/King's Yield II \(500 GP\): affordable by GP alone/);
    await page.getByLabel('Available mission GP').fill('-1');
    assert.match(await page.locator('#gather-details').textContent(),/Enter valid whole GP and reserve values/);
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
    await page.fill('#gather-query','1336');
    await page.getByLabel('Fisher current displayed score').fill('0');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('50162');
    await page.getByLabel('Compare large-sized fish').check();
    assert.match(await page.locator('#gather-details').textContent(),/1200/);
    await page.fill('#gather-query','476');
    assert.match(await page.locator('#gather-details').textContent(),/Dark Crowntail Betta/);
    await page.fill('#gather-query','1346');
    assert.match(await page.locator('#gather-details').textContent(),/Reliqued Vessel/);
    await page.fill('#gather-query','1677');
    assert.match(await page.locator('#gather-details').textContent(),/6 Refined Stellar Midge Larva/);
    assert.match(await page.locator('#gather-details').textContent(),/15-20 seconds \(reported, not guaranteed\)/);
    await page.fill('#gather-query','1675');
    assert.match(await page.locator('#gather-details').textContent(),/refined bait blank \/ unknown/);
    await page.selectOption('#gather-job','MIN');
    await page.fill('#gather-query','1621');
    assert.match(await page.locator('#gather-details').textContent(),/First objective: 2500 points. Second objective: 6250 points/);
    assert.match(await page.locator('#gather-details').textContent(),/June 12, 2026 hotfix changed Ecological Research target scores/);
    assert.match(await page.locator('#gather-details').textContent(),/\+60 seconds, \+1000 GP, \+2 duty-action uses, score multiplier 1\.5×/);
    await page.getByLabel('Master current displayed score').fill('1000');
    await page.getByLabel('Displayed score before observed batch').fill('500');
    assert.match(await page.locator('#gather-details').textContent(),/Observed gain: 500 points. At the same gain, 3 more comparable batches to objective 1/);
    await page.getByLabel('Master current displayed score').fill('2500');
    assert.match(await page.locator('#gather-details').textContent(),/Gap to second objective: 3750 points/);
    assert.match(await page.locator('#gather-details').textContent(),/Enter valid increasing whole scores from the same objective stage/);
    await page.getByLabel('Master current displayed score').fill('3000');
    await page.getByLabel('Displayed score before observed batch').fill('2500');
    assert.match(await page.locator('#gather-details').textContent(),/Observed gain: 500 points. At the same gain, 7 more comparable batches to objective 2/);
    await page.getByLabel('Master current displayed score').fill('2500');
    await page.fill('#gather-query','Master: Auxesia Ecological Research');
    assert.equal(await page.getByLabel('Master current displayed score').inputValue(),'2500');
    assert.equal(await page.getByLabel('Displayed score before observed batch').inputValue(),'2500');
    await page.getByLabel('Master current displayed score').fill('6250');
    assert.match(await page.locator('#gather-details').textContent(),/Both score thresholds reached/);
    assert.match(await page.locator('#gather-details').textContent(),/Both objectives reached; no repeat estimate needed/);
    await page.getByLabel('Master current displayed score').fill('-1');
    assert.match(await page.locator('#gather-details').textContent(),/Enter a valid nonnegative whole score/);
    await page.selectOption('#gather-job','BTN');
    assert.equal(await page.getByLabel('Master current displayed score').inputValue(),'');
    await page.fill('#gather-query','1649');
    assert.equal(await page.getByLabel('Displayed score before observed batch').inputValue(),'');
    assert.match(await page.locator('#gather-details').textContent(),/First objective: 2500 points. Second objective: 6250 points/);
    await page.fill('#gather-query','1647');
    assert.match(await page.locator('#gather-details').textContent(),/First objective: 2250 points. Second objective: 7500 points/);
    assert.match(await page.locator('#gather-details').textContent(),/\+120 seconds, \+1000 GP, \+0 duty-action uses, score multiplier 2×/);
    await page.selectOption('#gather-job','');
    await page.fill('#gather-query','1699');assert.match(await page.locator('#gather-details').textContent(),/Objective 2/);
    await page.selectOption('#gather-job','MIN');assert.equal(await page.locator('#gather-count').textContent(),'0 matching gathering missions');
    assert.equal(await page.locator('#gather-mission').isDisabled(),true);
    assert.equal(await page.locator('#gather-details').textContent(),'');
    assert.equal(await page.locator('#mission-count').textContent(),'1240 matching crafting missions');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

async function settingsOpen(page){if(!await page.locator('#cosmic-settings').evaluate(e=>e.open))await page.click('#settings-open');}
async function settingsClose(page){if(await page.locator('#cosmic-settings').evaluate(e=>e.open))await page.click('#settings-close');}
async function saved(page,message){
  await page.waitForFunction(message=>document.getElementById('profile-status').textContent===message,message);
}
test('Cosmic character save, exact mission and switching at 360px',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open();
  try{
    await settingsOpen(page);await page.fill('#profile-name','First');await page.click('#profile-create');await saved(page,'Character created.');
    const first=await page.inputValue('#profile-select');await settingsClose(page);
    await pick(page,36165);await stats(page);await page.click('#profile-craft-save');await saved(page,'Crafter stats saved for CRP.');
    await page.locator('#mission-details select[aria-label="Mission completion #1"]').selectOption('gold');await saved(page,'Mission #1 record saved.');
    await settingsOpen(page);await page.locator('summary').filter({hasText:'Save effective gathering stats'}).click();
    await page.selectOption('#profile-gather-job','MIN');
    for(const [k,v] of Object.entries({level:100,gathering:4900,perception:4800,gp:900}))await page.fill('#profile-'+k,String(v));
    await page.click('#profile-gather-save');await saved(page,'Gathering stats saved for MIN. Previous calculations and live attempts reset.');await settingsClose(page);
    await page.fill('#gather-query','361');await page.locator('#gather-details select[aria-label="Mission completion #361"]').selectOption('silver');await saved(page,'Mission #361 record saved.');
    await page.getByLabel('Available mission GP').fill('500');
    await page.locator('summary').filter({hasText:'Cosmic relic progress'}).click();
    await page.selectOption('#relic-job','CRP');await page.selectOption('#relic-stage','1');await page.fill('#relic-data-0','250');await page.click('#relic-save');
    await page.waitForFunction(()=>document.getElementById('relic-progress').textContent.includes('250 remaining'));
    await settingsOpen(page);await page.fill('#profile-name','Second');await page.click('#profile-create');await saved(page,'Character created.');await settingsClose(page);
    assert.equal(await page.inputValue('#craftsmanship'),'4900');
    assert.equal(await page.locator('#mission-details select[aria-label="Mission completion #1"]').inputValue(),'unrecorded');
    assert.equal(await page.getByLabel('Available mission GP').inputValue(),'');
    assert.equal(await page.inputValue('#relic-stage'),'');
    await page.selectOption('#profile-select',first);await saved(page,'Character switched. Unsaved inputs and live attempts reset.');
    assert.equal(await page.inputValue('#craftsmanship'),'5800');
    assert.equal(await page.locator('#mission-details select[aria-label="Mission completion #1"]').inputValue(),'gold');
    assert.equal(await page.locator('#gather-details select[aria-label="Mission completion #361"]').inputValue(),'silver');
    assert.match(await page.locator('#gather-details').textContent(),/Maximum GP 900/);
    assert.equal(await page.inputValue('#relic-data-0'),'250');
    await settingsOpen(page);await page.fill('#profile-name','First renamed');await page.click('#profile-rename');
    await page.waitForFunction(()=>document.getElementById('profile-select').selectedOptions[0].textContent==='First renamed');
    assert.match(await page.locator('#gather-details').textContent(),/Maximum GP 900/);
    await settingsOpen(page);await page.locator('summary').filter({hasText:'Backup and restore Cosmic data'}).click();
    await page.click('#profile-export');const backup=await page.inputValue('#profile-transfer');
    await page.locator('#profile-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"app":"wrong"}')});
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent.startsWith('Import refused'));
    assert.equal(await page.inputValue('#profile-transfer'),'');
    await page.locator('#profile-file').setInputFiles({name:'valid.json',mimeType:'application/json',buffer:Buffer.from(backup)});
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent.startsWith('Valid backup loaded'));
    assert.equal(await page.inputValue('#profile-transfer'),backup);
    await page.fill('#profile-transfer','{"app":"wrong"}');await page.click('#profile-import');
    assert.match(await page.locator('#profile-status').textContent(),/Import refused/);
    // The live record must differ from the backup or a broken cancel could look correct.
    await settingsOpen(page);await page.fill('#profile-name','Temporary');await page.click('#profile-rename');await saved(page,'Character label changed.');
    await page.fill('#profile-transfer',backup);
    let canceledDialog=false;
    page.once('dialog',async d=>{canceledDialog=d.type()==='confirm';await d.dismiss();});
    await page.click('#profile-import');
    assert.equal(canceledDialog,true);
    assert.equal(await page.locator('#profile-select option:checked').textContent(),'Temporary');
    await page.click('#profile-export');
    assert.equal(JSON.parse(await page.inputValue('#profile-transfer')).characters.find(p=>p.id===first).name,'Temporary');
    await page.fill('#profile-transfer',backup);
    let acceptedDialog=false;
    page.once('dialog',async d=>{acceptedDialog=d.type()==='confirm';await d.accept();});
    await page.click('#profile-import');await saved(page,'Cosmic backup imported.');
    assert.equal(acceptedDialog,true);
    assert.equal(await page.locator('#profile-select option:checked').textContent(),'First renamed');
    await page.reload();await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('1584 Cosmic recipes loaded'),null,{timeout:60000});
    await pick(page,36165);assert.equal(await page.inputValue('#craftsmanship'),'5800');
    assert.equal(await page.inputValue('#relic-data-0'),'250');
    assert.equal(await page.locator('#mission-details select[aria-label="Mission completion #1"]').inputValue(),'gold');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('Cosmic stale page cannot overwrite or export newer character data',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open();
  try{
    await settingsOpen(page);await page.fill('#profile-name','Original');await page.click('#profile-create');
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent==='Character created.');
    const second=await ctx.newPage();
    await second.goto(url);
    await second.waitForFunction(()=>document.getElementById('profile-select').value==='c1');
    await settingsOpen(second);await second.fill('#profile-name','New name');await second.click('#profile-rename');
    await second.waitForFunction(()=>document.getElementById('profile-status').textContent==='Character label changed.');
    await settingsOpen(page);await page.fill('#profile-name','Stale name');await page.click('#profile-rename');
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent.includes('changed elsewhere'));
    await settingsOpen(page);await page.locator('summary').filter({hasText:'Backup and restore Cosmic data'}).click();
    await page.click('#profile-export');
    assert.match(await page.locator('#profile-status').textContent(),/changed elsewhere/);
    assert.equal(await page.inputValue('#profile-transfer'),'');
    await page.reload();await page.waitForFunction(()=>document.getElementById('profile-select').selectedOptions[0].textContent==='New name');
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

/* Representative keyboard and responsive acceptance; not physical device or AT testing. */
for(const width of [320,360,768,1440]){
  test('offline responsive layout and keyboard access at '+width+'px',{timeout:120000},async()=>{
    const {ctx,page,errors,external}=await open(width);
    try{
      const noOverflow=async label=>assert.ok(await page.evaluate(w=>document.documentElement.scrollWidth<=w,width),label+' at '+width+'px');
      const keyboardFocus=async selector=>{
        for(let i=0;i<160;i++){
          await page.keyboard.press('Tab');
          if(await page.evaluate(s=>document.activeElement.matches(s),selector)){
            const ring=await page.evaluate(()=>{
              const e=document.activeElement,c=getComputedStyle(e);
              return {visible:e.matches(':focus-visible'),style:c.outlineStyle,width:parseFloat(c.outlineWidth)};
            });
            assert.equal(ring.visible,true,selector);
            assert.notEqual(ring.style,'none',selector);
            assert.ok(ring.width>=2,selector);
            return;
          }
        }
        assert.fail('Keyboard could not reach '+selector);
      };
      await noOverflow('initial layout');
      const visual=await page.evaluate(async()=>{
        await document.fonts.ready;
        const band=document.querySelector('.cosmic-band'),heading=document.querySelector('.cosmic-chapter'),seal=document.querySelector('#solve');
        return {fonts:['Fraunces','Atkinson Hyperlegible','Big Shoulders Display','Cinzel','IBM Plex Mono'].every(f=>[...document.fonts].some(x=>x.family.replace(/"/g,'')===f)),
          figure:parseFloat(getComputedStyle(band.querySelector('.ol-numeral')).fontSize),
          rule:parseFloat(getComputedStyle(heading).borderBottomWidth),
          radius:getComputedStyle(seal).borderRadius,columns:getComputedStyle(document.querySelector('#craft')).gridTemplateColumns.split(' ').length,
          band:getComputedStyle(band).backgroundColor,paper:getComputedStyle(document.body).backgroundColor};
      });
      assert.equal(visual.fonts,true);assert.ok(visual.figure>=52);assert.ok(visual.rule>=2);assert.equal(visual.radius,'0px');
      assert.notEqual(visual.band,visual.paper);assert.equal(visual.columns,width>700?2:1);
      for(const anchor of ['#profiles','#craft','#gather-title']){
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')),anchor);
      }
      await keyboardFocus('#profiles details:first-of-type > summary');
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('#profiles details').first().evaluate(e=>e.open),true);
      await noOverflow('expanded relic panel');
      await keyboardFocus('#query');
      await page.keyboard.type('mission 1');
      await page.waitForFunction(()=>document.getElementById('mission-count').textContent==='1 matching crafting missions');
      assert.match(await page.locator('#mission-details').textContent(),/Gold 2400/);
      await noOverflow('crafting mission details');
      await keyboardFocus('#gather-query');
      await page.keyboard.type('mission #361');
      await page.waitForFunction(()=>document.getElementById('gather-count').textContent==='1 matching gathering missions');
      assert.match(await page.locator('#gather-details').textContent(),/Hub Vicinity Survey/);
      await noOverflow('gathering mission details');
      assert.deepEqual(errors,[]);
      assert.deepEqual(external,[]);
    }finally{await ctx.close();}
  });
}

test('gameplay shortcuts preserve current selections and prioritize gathering objectives',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(768);
  try{
    await page.fill('#query','mission 10');
    await page.selectOption('#mission','10');
    await page.selectOption('#recipe','36175');
    await page.fill('#cp','735');
    await page.click('#craft-clear-filters');
    assert.equal(await page.inputValue('#query'),'');
    assert.equal(await page.inputValue('#mission'),'');
    assert.equal(await page.inputValue('#recipe'),'36175');
    assert.equal(await page.inputValue('#cp'),'735');
    assert.equal(await page.locator('#mission-count').textContent(),'1240 matching crafting missions');
    await page.locator('.cosmic-actions a[href="#rotation"]').click();
    assert.equal(new URL(page.url()).hash,'#rotation');
    await page.locator('#rotation a[href="#craft"]').click();
    assert.equal(new URL(page.url()).hash,'#craft');
    await page.fill('#gather-query','mission #361');
    await page.getByLabel('Available mission GP').fill('500');
    const details=await page.locator('#gather-details').textContent();
    assert.ok(details.indexOf('Suggested play')>=0);
    assert.ok(details.indexOf('Source score ladder')>details.indexOf('Suggested play'));
    await page.click('#gather-clear-filters');
    assert.equal(await page.inputValue('#gather-query'),'');
    assert.equal(await page.inputValue('#gather-mission'),'361');
    assert.equal(await page.getByLabel('Available mission GP').inputValue(),'500');
    assert.equal(await page.locator('#gather-count').textContent(),'475 matching gathering missions');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=768));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('live gathering decision support is conditional and preserves mission inputs',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(768);
  try{
    await page.fill('#gather-query','mission #1666');
    await page.getByLabel('Available mission GP').fill('800');
    await page.getByLabel('GP to keep in reserve').fill('200');
    await page.getByLabel('Fisher current displayed score').fill('0');
    await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).selectOption('52168');
    await page.getByLabel('Compare large-sized fish').check();
    const details=page.locator('#gather-details');
    assert.match(await details.textContent(),/Score target shortlist: prepare Red Cosmomaggots/);
    assert.match(await details.textContent(),/Double Hook \(400 GP, within reserve\): 2 reported fish, 0 score remaining/);
    assert.match(await details.textContent(),/Triple Hook \(700 GP, short 100 GP including reserve\)/);
    await page.click('#gather-clear-filters');
    assert.equal(await page.getByRole('combobox',{name:'Fisher target fish',exact:true}).inputValue(),'52168');
    assert.equal(await page.getByLabel('Available mission GP').inputValue(),'800');
    await page.fill('#gather-query','mission #361');
    await page.getByLabel('Current GP',{exact:true}).fill('500');
    await page.getByLabel('Remaining attempts',{exact:true}).fill('3');
    await page.getByLabel('Bountiful II extra yield').fill('2');
    await page.getByLabel('Objective item already gathered').fill('0');
    await page.getByLabel('Unbuffed items per successful attempt').fill('1');
    assert.match(await details.textContent(),/Source item gap: /);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=768));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('Fisher speed routes display before the generic objective and do not leak across missions',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const details=page.locator('#gather-details'),route=page.locator('#fisher-speed-strategy');
    for(const [id,target,deadline] of [[1347,'Euhedroturtle','5:50'],[1672,'Topiary Pirarucu','4:10'],[1669,'Grand Green Guppy','9:10'],[1321,'Lithic Megaloach','4:30']]){
      await page.fill('#gather-query','mission #'+id);
      assert.match(await route.textContent(),new RegExp(target));
      assert.ok((await route.textContent()).includes('finish within '+deadline));
      assert.ok((await details.textContent()).indexOf('manual Gold route')<(await details.textContent()).indexOf('Objective 1'));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    }
    await page.click('#gather-clear-filters');
    assert.equal(await page.inputValue('#gather-mission'),'1321');
    assert.match(await route.textContent(),/Lithic Megaloach/);
    await page.fill('#gather-query','mission #361');
    assert.equal(await route.count(),0);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('advanced Fisher decisions show exact bait, quantity and scoring without leaking into other missions',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const details=page.locator('#gather-details'),route=page.locator('#fisher-mission-decision');
    for(const [id,needle] of [[966,'Opal Ammonite'],[981,'Moonstone Mora'],[990,'Cast Flowers'],[1329,'Cameroceras'],[1331,'Oizys Bullion'],[1334,'Magnetite Skink'],[1337,'Steel Longnose'],[1659,'Roaming Pipira'],[1661,'Aquacleanse'],[1664,'Cosmoss'],[1667,'Aquapure'],[1668,'Orchidelirium Principal'],[1665,'finish within 5:00'],[1673,'finish within 2:45'],[1344,'5,680'],[1654,'5 × Cosmic Crane Fly'],[452,'best individual fish'],[969,'finish within 2:30'],[972,'Untitled Work No. 11'],[1326,'live accumulated score'],[1340,'37,000'],[473,'Lunar Academician'],[991,'Cobalt Horn'],[1339,'Elongated Cameroceras'],[1342,'Stellar Hookset'],[474,'No Stellar Action Multihook'],[988,'400 GP'],[1345,'2500 GP'],[1663,'Topiary Megagar']]){
      await page.fill('#gather-query','mission #'+id);
      assert.ok((await route.textContent()).includes(needle));
      assert.ok((await details.textContent()).indexOf('Fisher mission-specific decisions')<(await details.textContent()).indexOf('Objective 1'));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    }
    for(const [id,needle] of [[454,"Lunar Catfish"],[456,"Hopping Fish"],[457,"Nightscale"],[459,"Lunar Aetherlouse"],[461,"Yellowcheek"],[462,"Blue-peppered Platy"],[465,"Lunar Coelacanth"],[471,"Atopodentatus"],[478,"Lamentorum Garpike"],[479,"Atolla Jellyfish"]]){await page.fill('#gather-query','mission #'+id);assert.ok((await route.textContent()).includes(needle));}
    for(const [id,needle] of [[460,'Silver Sturgeon'],[1341,'Ruined Relic'],[1656,'Timberpond Muskellunge'],[1671,'Turquoise Vine'],[1674,'Crabby Indicolite'],[970,'Roseveil Bijou'],[975,'Inlay Ray'],[979,'Crystallized Throwstone'],[985,'Quicksand Mantaroid'],[992,'Prismatic Cluster'],[508,'recipe #36672'],[511,'recipe #36684']]){await page.fill('#gather-query','mission #'+id);assert.ok((await route.textContent()).includes(needle));}
    const seq=page.locator('#fisher-sequence-strategy');
    for(const [id,needle] of [[455,'Lunar Hemiodus'],[466,'Lunar Pirarucu'],[469,'Lunar Lungfish'],[1323,'Inverse-eye'],[1653,'Timberlouse'],[977,'Sandblaster'],[978,'Isosceles Cobalt'],[983,'Super Starburst']]){await page.fill('#gather-query','mission #'+id);assert.ok((await seq.textContent()).includes(needle));assert.match(await seq.textContent(),/Fisher mission route/);}
    await page.fill('#gather-query','mission #466');
    await seq.getByLabel('Moonrock Candy (item 45749)',{exact:true}).check();
    await seq.getByLabel('Remaining Cosmic Tarantula').fill('5');
    await seq.getByLabel('Remaining Freshwater Arthrolure').fill('6');
    await seq.getByLabel('Sequential displayed score').fill('1000');
    assert.match(await seq.textContent(),/Minimum variety gap: 2. Displayed Gold score gap: 4000/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    await page.fill('#gather-query','mission #457');
    const planner=page.locator('#fisher-observed-catch-plan');
    await planner.getByLabel('Current displayed score',{exact:true}).fill('3000');
    await planner.getByLabel('Remaining bait before next cast').fill('4');
    await planner.getByLabel('Scenario catch score').fill('1000');
    assert.match(await planner.textContent(),/Scenario score: 3000/);
    await page.fill('#gather-query','mission #479');
    await planner.getByLabel('Current displayed score',{exact:true}).fill('1200');
    await planner.getByLabel('Remaining bait before next cast').fill('3');
    await planner.getByLabel('Scenario catch score').fill('1500');
    assert.match(await planner.textContent(),/Scenario score: 2700/);
    await planner.getByLabel('Remaining bait before next cast').fill('0');
    assert.match(await planner.textContent(),/No bait entered as remaining/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    await page.fill('#gather-query','mission #1663');
    assert.equal(await planner.count(),0);
    await page.click('#gather-clear-filters');
    assert.equal(await page.inputValue('#gather-mission'),'1663');
    assert.match(await route.textContent(),/Topiary Megagar/);
    await page.fill('#gather-query','mission #1672');
    assert.equal(await route.count(),0);
    assert.equal(await page.locator('#fisher-speed-strategy').count(),1);
    await page.fill('#gather-query','mission #361');
    assert.equal(await route.count(),0);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});


test('limited bait checklist, exact speed supplies and Master advice remain mission-specific',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const route=page.locator('#fisher-mission-decision'),details=page.locator('#gather-details');
    await page.fill('#gather-query','mission #1655');
    await page.getByLabel('Fishform: Modulight (item 52112)',{exact:true}).check();
    await page.getByLabel('Variety bait remaining').fill('19');
    await page.getByLabel('Variety displayed score').fill('1000');
    assert.match(await route.textContent(),/Minimum variety gap: 1. Displayed Gold score gap: 3000/);
    await page.click('#gather-clear-filters');
    assert.equal(await page.getByLabel('Variety bait remaining').inputValue(),'19');
    await page.fill('#gather-query','mission #1670');
    assert.match(await route.textContent(),/Topiary Carp/);
    assert.equal(await page.getByLabel('Variety bait remaining').count(),0);
    await page.fill('#gather-query','mission #453');
    assert.match(await page.locator('#fisher-speed-strategy').textContent(),/bait item #45947/);
    await page.fill('#gather-query','mission #1619');
    assert.match(await details.textContent(),/Tortoisepine Amber/);
    await page.fill('#gather-query','mission #1676');
    assert.match(await details.textContent(),/Ecosystem Survey: enable Collect/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('sequential and delivery progress stays manual and mission-specific',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const route=page.locator('#fisher-sequence-strategy'),details=page.locator('#gather-details');
    await page.fill('#gather-query','mission #463');
    assert.match(await route.textContent(),/Cosmic Crane Fly.*Cosmoworm/);
    await page.getByLabel('Melancholia (item 45735)',{exact:true}).check();
    assert.match(await route.textContent(),/Variety gap: 3/);
    await page.click('#gather-clear-filters');
    assert.ok(await page.getByLabel('Melancholia (item 45735)',{exact:true}).isChecked());
    await page.fill('#gather-query','mission #484');
    assert.match(await route.textContent(),/Moonbeam.*Moongate Cod.*Lunar Sturgeon/);
    await page.fill('#gather-query','mission #543');
    await page.getByLabel('Target catches confirmed').fill('3');
    assert.match(await route.textContent(),/Target catch gap: 0. Delivery still pending/);
    await page.getByLabel('Delivery confirmed in game').check();
    assert.match(await route.textContent(),/Delivery entered as confirmed/);
    assert.ok((await details.textContent()).indexOf('Fisher critical delivery route')<(await details.textContent()).indexOf('Objective 1'));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    await page.fill('#gather-query','mission #1003');assert.equal(await route.count(),0);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('advanced land routes compare live GP and isolate sequential stage controls',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const route=page.locator('#land-advanced-strategy');
    await page.fill('#gather-query','mission #1289');
    assert.match(await route.textContent(),/Unruined Relic/);
    for(const [name,value] of [['Land displayed score','1000'],['Land seconds remaining','120'],['Land live GP','350'],['Land GP reserve','100'],['Land remaining node integrity','1'],['Land gathering chance (%)','90'],['Land boon chance (%)','50'],['Land current chain','4']])await page.getByLabel(name,{exact:true}).fill(value);
    await page.getByLabel('Land duty action is lit').check();
    assert.match(await route.locator('[role=status]').textContent(),/Displayed Gold gap: 6400.*Greater Reach/);
    await page.getByLabel('Land quick gathering active').check();
    assert.doesNotMatch(await route.locator('[role=status]').textContent(),/Greater Reach/);
    await page.fill('#gather-query','mission #1291');
    assert.match(await route.textContent(),/Reliqued Earring/);
    assert.equal(await page.getByLabel('Land displayed score').inputValue(),'');
    assert.equal(await page.getByLabel('Land current chain').count(),0);
    assert.equal(await page.getByLabel('Land duty uses remaining').count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    await page.fill('#gather-query','mission #543');
    assert.equal(await route.count(),0);assert.equal(await page.locator('#fisher-sequence-strategy').count(),1);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('land reduction and critical delivery have separate manual completion states',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #1282');
    const route=page.locator('#land-advanced-strategy');
    assert.match(await route.textContent(),/Gravitoquartz.*Gravitosand/);
    for(const [label,value] of [['Land displayed score','1600'],['Land seconds remaining','100'],['Land live GP','300'],['Land GP reserve','100'],['Land remaining node integrity','2'],['Land duty uses remaining','1'],['Land reduced outputs confirmed','24']])await page.getByLabel(label,{exact:true}).fill(value);
    assert.match(await route.locator('[role=status]').textContent(),/Displayed Gold gap: 0. Reduced output gap: 1/);
    await page.fill('#gather-query','mission #1694');
    const delivery=page.locator('#land-delivery-strategy');
    assert.match(await delivery.textContent(),/16 × Gold Granny Nickel/);
    for(const [label,value] of [['Land delivery items confirmed','16'],['Land delivery seconds remaining','100'],['Land delivery travel reserve (seconds)','20']])await page.getByLabel(label,{exact:true}).fill(value);
    const deliveryStatus=delivery.locator(':scope > [role=status]'),navigationStatus=delivery.locator('#red-alert-destination');
    assert.equal(await deliveryStatus.count(),1);assert.equal(await navigationStatus.count(),1);
    assert.match(await deliveryStatus.textContent(),/deliver now/);
    assert.match(await navigationStatus.textContent(),/Confirm the matching/);
    await page.getByLabel('Active Red Alert variant',{exact:true}).selectOption('match');
    assert.match(await navigationStatus.textContent(),/X27\.4, Y21\.6/);
    assert.match(await deliveryStatus.textContent(),/deliver now/);
    await page.getByLabel('Land delivery confirmed in game',{exact:true}).check();
    assert.match(await deliveryStatus.textContent(),/Delivery entered as confirmed/);
    await page.fill('#gather-query','mission #1698');
    assert.match(await page.locator('#gather-details').textContent(),/Auxesian Core \(#52233\).*!! tug.*Powerful Hookset/);
    assert.equal(await delivery.count(),0);assert.equal(await page.locator('#fisher-sequence-strategy').count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('sequential bait-specific variety stays distinct from Gold score',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const route=page.locator('#fisher-sequence-strategy'),status=route.locator('[role=status]');
    await page.fill('#gather-query','mission #491');
    assert.match(await route.textContent(),/Aetherochem Arthrolure.*Cosmic Chimera Worm/);
    assert.match(await status.textContent(),/Enter observed score/);
    await route.getByLabel('Sequential displayed score',{exact:true}).fill('5000');
    await route.getByLabel('Remaining Aetherochem Arthrolure',{exact:true}).fill('5');
    await route.getByLabel('Remaining Cosmic Chimera Worm',{exact:true}).fill('7');
    for(const name of ['Lunar Goldfish (item 45859)','Lunar Minnow (item 45860)','Gleamingray (item 45861)','Lunar Butterfly (item 45862)'])await route.getByLabel(name,{exact:true}).check();
    assert.match(await status.textContent(),/Minimum variety gap: 0. Displayed Gold score gap: 1000. Remaining bait: 5 \/ 7/);
    await route.getByLabel('Remaining Cosmic Chimera Worm',{exact:true}).fill('13');
    assert.match(await status.textContent(),/Enter observed score/);
    await page.fill('#gather-query','mission #998');
    assert.match(await route.textContent(),/Sinking Crystascute/);
    assert.equal(await page.getByLabel('Sequential displayed score',{exact:true}).count(),0);
    await page.fill('#gather-query','mission #1003');assert.equal(await route.count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});


test('Oizys chain and boon objectives recommend distinct actions',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const route=page.locator('#land-advanced-strategy'),status=route.locator('[role=status]');
    for(const [id,kind,target,gift] of [[1284,'Only successful chains','Indicolite',false],[1313,'Only boon events','Terrestrianemone Disc',true]]){
      await page.fill('#gather-query','mission #'+id);
      assert.match(await route.textContent(),new RegExp(kind));assert.match(await route.textContent(),new RegExp(target));
      assert.equal(await route.getByLabel('Land displayed score',{exact:true}).inputValue(),'');
      for(const [label,value] of [['Land displayed score','1000'],['Land seconds remaining','300'],['Land live GP','500'],['Land GP reserve','100'],['Land remaining node integrity','1'],['Land gathering chance (%)','90'],['Land boon chance (%)','50'],['Land current chain','4']])await route.getByLabel(label,{exact:true}).fill(value);
      assert.equal((await status.textContent()).includes('Gift II'),gift);
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});


test('Unidentified Aquatic Specimens routes track catch quota and distinct species',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #493');
    const route=page.locator('#fisher-sequence-strategy'),status=route.locator('[role=status]');
    assert.match(await route.textContent(),/Required fish: 18/);
    await route.getByLabel('Target catches confirmed',{exact:true}).fill('16');
    await route.getByLabel('Mission seconds remaining',{exact:true}).fill('81');
    assert.match(await status.textContent(),/Target catch gap: 2. Seconds until reported Gold cutoff: 1/);
    await page.fill('#gather-query','mission #494');
    assert.match(await route.textContent(),/Cosmic Leech/);
    assert.equal(await route.getByLabel('Target catches confirmed',{exact:true}).count(),0);
    for(const name of ['Lunar Scorpion','Arsenical Proto-hropken','Lunar Oil Eel','Galactic Noise','Onychodictyon','Eolactoria Arsenici'])await route.getByLabel(new RegExp('^'+name+' \\(item')).check();
    await route.getByLabel('Mission seconds remaining',{exact:true}).fill('229');
    assert.match(await status.textContent(),/Variety gap: 0. Reported Gold time cutoff has passed/);
    const licenses=page.locator('#cosmic-licenses');await licenses.locator('summary').click();
    assert.match(await licenses.textContent(),/SIL OPEN FONT LICENSE Version 1.1/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});


test('Sinus sequential chain and boon calculations preserve objective distinction',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    for(const [id,name,prev,chain] of [[394,'Lunar Earth Fragment',393,true],[396,'Lunar Yellow Copper Ore',395,false],[439,'Coraleaf',438,true],[441,'Moonglory Log',440,false]]){
      await page.fill('#gather-query','mission #'+id);
      const score=page.getByLabel('Current displayed mission score',{exact:true}),steps=page.getByLabel('Fresh chain successes to compare (0–8)',{exact:true});
      assert.equal(await score.inputValue(),'');
      assert.match(await page.getByText('Community-reported gathering target:',{exact:false}).textContent(),new RegExp(name+'.*Prior mission #'+prev));
      assert.equal(await steps.count(),chain?1:0);
      await score.fill(chain?'1850':'4999');if(chain)await steps.fill('8');
      assert.match(await page.getByText('Gap to source Gold threshold:',{exact:false}).textContent(),chain?/Fresh chain scenario: 1100 points; remaining gap 0/:/Boon-only scenario: 3 additional boons/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('short collectable routes separate live action decisions and reported score bands',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const route=page.locator('#land-advanced-strategy'),status=route.locator('[role=status]');
    for(const [id,name,hasBand] of [[896,'Soda Vitrilith',true],[938,'Myrrhine Leaf',true],[919,'Glass Jasper',false],[961,'Ventweed',false],[442,'Mycophlox Scales',false]]){
      await page.fill('#gather-query','mission #'+id);
      assert.match(await route.textContent(),new RegExp(name));
      for(const [label,value] of [['Land displayed score','1000'],['Land seconds remaining','60'],['Land live GP','300'],['Land GP reserve','100'],['Land remaining node integrity','2'],['Land duty uses remaining','1']])await route.getByLabel(label,{exact:true}).fill(value);
      await route.getByLabel('Land duty action is lit',{exact:true}).check();
      assert.match(await status.textContent(),/Displayed Gold gap: 200.*Collector's Stellar Standard/);
      const band=page.getByLabel('Collectability to compare',{exact:true});
      assert.equal(await band.count(),hasBand?1:0);
      if(hasBand){await page.getByLabel('Current displayed mission score',{exact:true}).fill('1000');await band.fill('900');assert.match(await page.getByText('Conditional additional items:',{exact:false}).textContent(),/2–3/);}
      await route.getByLabel('Land seconds remaining',{exact:true}).fill('0');
      assert.match(await status.textContent(),/No time remaining/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('new Fisher quantity and size routes preserve objective isolation',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const route=page.locator('#fisher-sequence-strategy'),status=route.locator('[role=status]');
    for(const [id,name,quota,deadline] of [[480,'Stellar Worm',18,1550],[984,'Cosmic Tarantula',17,1440]]){
      await page.fill('#gather-query','mission #'+id);
      assert.match(await route.textContent(),new RegExp(name));
      await route.getByLabel('Target catches confirmed',{exact:true}).fill(String(quota-2));
      await route.getByLabel('Mission seconds remaining',{exact:true}).fill(String(deadline+1));
      assert.match(await status.textContent(),/Target catch gap: 2. Seconds until reported Gold cutoff: 1/);
    }
    for(const [id,name,gold] of [[477,'Goldcheek',10260],[482,'Lunar Fruit Worm',8550],[994,'Dunefishing Arthrolure',34500]]){
      await page.fill('#gather-query','mission #'+id);
      assert.match(await route.textContent(),new RegExp(name));
      assert.equal(await route.getByLabel('Target catches confirmed',{exact:true}).count(),0);
      await route.getByLabel('Current displayed score',{exact:true}).fill(String(gold-1));
      assert.match(await status.textContent(),/Displayed score gap: 1/);
    }
    await page.fill('#gather-query','mission #1003');assert.equal(await route.count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});


test('File-origin fallback explicitly warns and retains stale-value protection',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open();
  try{
    await page.evaluate(()=>Object.defineProperty(navigator,'locks',{configurable:true,value:{request:async()=>{throw new DOMException('denied','SecurityError');}}}));
    await settingsOpen(page);await page.fill('#profile-name','Fallback');await page.click('#profile-create');
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent==='Character created.');
    assert.match(await page.locator('#profile-lock-warning').textContent(),/Write locking is unavailable/);
    const second=await ctx.newPage();await second.goto(url);
    await second.waitForFunction(()=>document.getElementById('profile-select').value==='c1');
    await settingsOpen(second);await second.fill('#profile-name','Newer');await second.click('#profile-rename');
    await second.waitForFunction(()=>document.getElementById('profile-status').textContent==='Character label changed.');
    await settingsOpen(page);await page.fill('#profile-name','Stale');await page.click('#profile-rename');
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent.startsWith('Not saved:'));
    assert.match(await page.locator('#profile-status').textContent(),/changed elsewhere/);
    assert.match(await page.locator('#profile-lock-warning').textContent(),/cannot guarantee atomic writes/);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('Real Web Locks reject a competing page and stale writes on an intercepted secure origin',{timeout:120000},async()=>{
  const ctx=await browser.newContext(), origin='https://cosmic.test/';
  const html=require('node:fs').readFileSync(path.join(__dirname,'../dist/eveniunt-cosmic.html'),'utf8');
  try{
    await ctx.route('**/*',r=>r.request().url()===origin?r.fulfill({contentType:'text/html',body:html}):r.abort());
    const first=await ctx.newPage(),second=await ctx.newPage();
    await first.goto(origin);await first.waitForFunction(()=>document.getElementById('status').textContent.startsWith('1584 Cosmic recipes loaded'));
    await settingsOpen(first);await first.fill('#profile-name','Original');await first.click('#profile-create');
    await first.waitForFunction(()=>document.getElementById('profile-status').textContent==='Character created.');
    await second.goto(origin);await second.waitForFunction(()=>document.getElementById('profile-select').value==='c1');
    await first.evaluate(()=>new Promise((resolve,reject)=>{
      window.cosmicHeldLock=navigator.locks.request(CosmicProfiles.KEY,()=>new Promise(release=>{window.cosmicReleaseLock=release;resolve();}));window.cosmicHeldLock.catch(reject);
    }));
    await settingsOpen(second);await second.fill('#profile-name','Blocked');await second.click('#profile-rename');
    await second.waitForFunction(()=>document.getElementById('profile-status').textContent.startsWith('Not saved:'));
    assert.match(await second.locator('#profile-status').textContent(),/Another page is saving/);
    assert.equal(await second.locator('#profile-select option:checked').textContent(),'Original');
    await first.evaluate(async()=>{window.cosmicReleaseLock();await window.cosmicHeldLock;});
    await settingsOpen(first);await first.fill('#profile-name','Winner');await first.click('#profile-rename');
    await first.waitForFunction(()=>document.getElementById('profile-status').textContent==='Character label changed.');
    await settingsOpen(second);await second.fill('#profile-name','Stale');await second.click('#profile-rename');
    await second.waitForFunction(()=>document.getElementById('profile-status').textContent.startsWith('Not saved:'));
    assert.match(await second.locator('#profile-status').textContent(),/changed elsewhere/);
    await second.reload();await second.waitForFunction(()=>document.getElementById('profile-select').selectedOptions[0].textContent==='Winner');
  }finally{await ctx.close();}
});

test('Fusingway conditional count and reported deadlines do not assert a fishing pool or live medal',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open();
  try{
    await page.fill('#gather-query','mission #1003');
    const box=page.locator('#fisher-conditional-fusingway'),out=box.locator('[role=status]');
    assert.match(await box.textContent(),/Fused Larva.*pool is disputed/);
    assert.equal(await page.locator('#fisher-sequence-strategy').count(),0);
    assert.match(await out.textContent(),/Enter observed/);
    await box.getByLabel('Fusingway eligible catches confirmed',{exact:true}).fill('20');
    await box.getByLabel('Fusingway seconds remaining',{exact:true}).fill('1');
    assert.match(await out.textContent(),/Catch gap: 1. Seconds remaining: 1. Quota not met; no medal prediction/);
    await box.getByLabel('Fusingway seconds remaining',{exact:true}).fill('361');
    assert.match(await out.textContent(),/Enter observed/);
    await box.getByLabel('Fusingway seconds remaining',{exact:true}).fill('0');
    assert.match(await out.textContent(),/No time remaining/);
    await box.getByLabel('Fusingway eligible catches confirmed',{exact:true}).fill('21');
    assert.match(await out.textContent(),/No time remaining/);
    for(const [sec,pattern] of [['90',/Reported Gold time condition met if live rules match/],['89',/Reported Silver time condition met if live rules match/],['45',/Reported Silver time condition met if live rules match/],['44',/Reported Gold cutoff has passed/]]){await box.getByLabel('Fusingway seconds remaining',{exact:true}).fill(sec);assert.match(await out.textContent(),pattern);}
    await box.getByLabel('Fusingway eligible catches confirmed',{exact:true}).fill('20');await box.getByLabel('Fusingway seconds remaining',{exact:true}).fill('90');assert.doesNotMatch(await out.textContent(),/Gold time condition met/);
    await page.fill('#gather-query','mission #1002');assert.equal(await box.count(),0);
    await page.fill('#gather-query','mission #1003');assert.equal(await box.getByLabel('Fusingway eligible catches confirmed',{exact:true}).inputValue(),'');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('Storage write denial, recovery, corrupt save and explicit backup replacement',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open();
  const status=s=>page.waitForFunction(s=>document.getElementById('profile-status').textContent.includes(s),s);
  const backupUI=async()=>{await settingsOpen(page);await page.getByText('Backup and restore Cosmic data',{exact:true}).click();};
  try{
    await settingsOpen(page);await page.fill('#profile-name','Synthetic original');await page.click('#profile-create');await status('Character created.');
    await backupUI();await page.click('#profile-export');const backup=await page.inputValue('#profile-transfer');
    const raw=await page.evaluate(()=>localStorage.getItem(CosmicProfiles.KEY));
    await page.evaluate(()=>{window.savedSet=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('Injected write denial','QuotaExceededError');};});
    await settingsOpen(page);await page.fill('#profile-name','Refused');await page.click('#profile-rename');await status('Not saved:');
    assert.equal(await page.locator('#profile-select option:checked').textContent(),'Synthetic original');
    assert.equal(await page.evaluate(()=>localStorage.getItem(CosmicProfiles.KEY)),raw);
    await page.evaluate(()=>{Storage.prototype.setItem=window.savedSet;});
    await settingsOpen(page);await page.fill('#profile-name','Recovered');await page.click('#profile-rename');await status('Character label changed.');
    assert.equal(await page.locator('#profile-select option:checked').textContent(),'Recovered');
    await page.evaluate(()=>localStorage.setItem(CosmicProfiles.KEY,'{broken'));
    await page.reload();await status('Local Cosmic storage could not be read');
    await backupUI();await page.click('#profile-export');assert.equal(await page.inputValue('#profile-transfer'),'');
    await page.fill('#profile-transfer',backup);
    page.once('dialog',d=>d.dismiss());await page.click('#profile-import');
    assert.equal(await page.evaluate(()=>localStorage.getItem(CosmicProfiles.KEY)),'{broken');
    page.once('dialog',d=>d.accept());await page.click('#profile-import');await status('Cosmic backup imported.');
    assert.equal(await page.locator('#profile-select option:checked').textContent(),'Synthetic original');
    await page.reload();await page.waitForFunction(()=>document.getElementById('profile-select').selectedOptions[0].textContent==='Synthetic original');
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});


test('Initial storage read denial cannot replace existing bytes after permission returns',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open();
  const status=s=>page.waitForFunction(s=>document.getElementById('profile-status').textContent.includes(s),s);
  try{
    await settingsOpen(page);await page.fill('#profile-name','Read recovery original');await page.click('#profile-create');await status('Character created.');
    await settingsOpen(page);await page.getByText('Backup and restore Cosmic data',{exact:true}).click();
    await page.click('#profile-export');const backup=await page.inputValue('#profile-transfer');
    const original=await page.evaluate(()=>localStorage.getItem(CosmicProfiles.KEY));
    await ctx.addInitScript(()=>{
      const get=Storage.prototype.getItem;
      Storage.prototype.getItem=function(key){
        if(window.name==='cosmic-read-denied'&&key==='eveniunt-cosmic-companion:save:v1')throw new DOMException('Injected read denial','SecurityError');
        return get.call(this,key);
      };
    });
    await page.evaluate(()=>{window.name='cosmic-read-denied';});await page.reload();
    await status('Local Cosmic storage could not be read');
    assert.equal(await page.inputValue('#profile-select'),'');
    await settingsOpen(page);await page.getByText('Backup and restore Cosmic data',{exact:true}).click();
    await page.click('#profile-export');assert.equal(await page.inputValue('#profile-transfer'),'');
    await status('Injected read denial');
    await page.evaluate(()=>{window.name='';});
    await settingsOpen(page);await page.fill('#profile-name','Must not replace');await page.click('#profile-create');await status('Local save unreadable');
    assert.match(await page.locator('#profile-status').textContent(),/Not saved:/);
    await page.fill('#profile-transfer',backup);
    page.once('dialog',d=>d.accept());await page.click('#profile-import');await status('changed elsewhere');
    assert.match(await page.locator('#profile-status').textContent(),/Not saved:/);
    assert.equal(await page.evaluate(()=>localStorage.getItem(CosmicProfiles.KEY)),original);
    await page.reload();
    await page.waitForFunction(()=>document.getElementById('profile-select').selectedOptions[0].textContent==='Read recovery original');
    assert.equal(await page.evaluate(()=>localStorage.getItem(CosmicProfiles.KEY)),original);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('Separate actual file locations observe storage scope without silently losing prior data',{timeout:120000},async()=>{
  const fs=require('node:fs'),os=require('node:os');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cosmic-file-scope-'));
  const copy=path.join(dir,'copy.html');
  const {ctx,page,errors,external}=await open();
  try{
    fs.copyFileSync(path.join(__dirname,'../dist/eveniunt-cosmic.html'),copy);
    await settingsOpen(page);await page.fill('#profile-name','File one');await page.click('#profile-create');
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent==='Character created.');
    const original=await page.evaluate(()=>localStorage.getItem(CosmicProfiles.KEY));
    const second=await ctx.newPage();
    second.on('pageerror',e=>errors.push(e.message));
    second.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))external.push(r.url());});
    await second.goto(pathToFileURL(copy).href);
    await second.waitForFunction(()=>document.getElementById('status').textContent.startsWith('1584 Cosmic recipes loaded'));
    const seen=await second.evaluate(()=>localStorage.getItem(CosmicProfiles.KEY));
    if(seen===null){
      assert.equal(await second.inputValue('#profile-select'),'');
      await settingsOpen(second);await second.fill('#profile-name','File two');await second.click('#profile-create');
      await second.waitForFunction(()=>document.getElementById('profile-status').textContent==='Character created.');
      assert.equal(await page.evaluate(()=>localStorage.getItem(CosmicProfiles.KEY)),original);
      await second.reload();
      await second.waitForFunction(()=>document.getElementById('profile-select').selectedOptions[0].textContent==='File two');
      await page.reload();
      await page.waitForFunction(()=>document.getElementById('profile-select').selectedOptions[0].textContent==='File one');
      console.log('Cosmic separate-file observation: isolated storage in this Chromium run');
    }else{
      assert.equal(seen,original);
      await second.waitForFunction(()=>document.getElementById('profile-select').selectedOptions[0].textContent==='File one');
      await settingsOpen(second);await second.fill('#profile-name','Shared newer');await second.click('#profile-rename');
      await second.waitForFunction(()=>document.getElementById('profile-status').textContent==='Character label changed.');
      await settingsOpen(page);await page.fill('#profile-name','Stale file one');await page.click('#profile-rename');
      await page.waitForFunction(()=>document.getElementById('profile-status').textContent.startsWith('Not saved:'));
      assert.match(await page.locator('#profile-status').textContent(),/changed elsewhere/);
      await page.reload();
      await page.waitForFunction(()=>document.getElementById('profile-select').selectedOptions[0].textContent==='Shared newer');
      console.log('Cosmic separate-file observation: shared storage in this Chromium run; stale edit refused');
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();fs.rmSync(dir,{recursive:true,force:true});}
});


test('I56 basic land boon and chain score observations stay exact',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    for(const [id,name,chain,gold] of [[370,"Lunar Cobalt Ore",true,1050],[371,"Lunar Cobalt Ore",false,2600],[377,"Lunar Yellow Copper Ore",true,1050],[378,"Lunar Yellow Copper Ore",false,2600],[386,"Lunar Earth Fragment",false,5200],[415,"Coraleaf",true,1050],[416,"Coraleaf",false,2600],[422,"Blue Mycophlox Log",true,1050],[423,"Moonglory Log",false,2600],[430,"Red Spider Fungus",true,2950],[431,"Red Mycophlox Log",false,5200]]){
      await page.fill('#gather-query','mission #'+id);
      const score=page.getByLabel('Current displayed mission score',{exact:true}),steps=page.getByLabel('Fresh chain successes to compare (0–8)',{exact:true});
      assert.equal(await score.inputValue(),'');
      const target=await page.getByText('Community-reported gathering target:',{exact:false}).textContent();assert.ok(target.includes(name)&&target.includes('No predecessor is recorded')&&!target.includes('#null'));
      assert.equal(await steps.count(),chain?1:0);
      await score.fill(String(gold-401));if(chain)await steps.fill('4');
      assert.match(await page.getByText('Gap to source Gold threshold:',{exact:false}).textContent(),chain?/Fresh chain scenario: 300 points; remaining gap 101/:/Boon-only scenario: 3 additional boons/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    }
    await page.fill('#gather-query','mission #385');assert.equal(await page.getByLabel('Current displayed mission score',{exact:true}).count(),0);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I57 Phaenna basic land boon and chain score observations stay exact',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    for(const [id,name,chain,gold] of [[892,"Phainosilicate",true,850],[893,"Phainosilicate",false,2000],[900,"Silver Vitrilith",false,4000],[904,"Pegmatite",true,850],[934,"Myrrhine",true,850],[935,"Myrrhine",false,2000],[942,"Distempered Grass",false,4000],[946,"Faceted Bluegrass",true,850]]){
      await page.fill('#gather-query','mission #'+id);
      const score=page.getByLabel('Current displayed mission score',{exact:true}),steps=page.getByLabel('Fresh chain successes to compare (0–8)',{exact:true});
      assert.equal(await score.inputValue(),'');
      const target=await page.getByText('Community-reported gathering target:',{exact:false}).textContent();assert.ok(target.includes(name)&&target.includes('No predecessor is recorded')&&!target.includes('#null'));
      assert.equal(await steps.count(),chain?1:0);
      await score.fill(String(gold-401));if(chain)await steps.fill('4');
      assert.match(await page.getByText('Gap to source Gold threshold:',{exact:false}).textContent(),chain?/Fresh chain scenario: 300 points; remaining gap 101/:/Boon-only scenario: 3 additional boons/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    }
    await page.fill('#gather-query','mission #385');assert.equal(await page.getByLabel('Current displayed mission score',{exact:true}).count(),0);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I58 marginal chain and live alternatives on a narrow screen',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #892');
    await page.getByLabel('Current displayed mission score',{exact:true}).fill('300');
    await page.getByLabel('Active chain already scored (0–8)',{exact:true}).fill('4');
    await page.getByLabel('Additional consecutive successes',{exact:true}).fill('2');
    assert.match(await page.getByText('Additional chain points:',{exact:false}).textContent(),/400; remaining score gap: 150/);
    await page.getByLabel('Additional consecutive successes',{exact:true}).fill('5');
    assert.equal(await page.getByText('Additional chain points:',{exact:false}).count(),0);
    await page.fill('#gather-query','mission #385');
    assert.equal(await page.getByLabel('Active chain already scored (0–8)',{exact:true}).count(),0);
    await page.getByText('Compare live chain / boon actions',{exact:true}).click();
    for(const [label,value] of [['displayed mission score','100'],['seconds remaining','60'],['current GP','400'],['GP to reserve','100'],['remaining attempts','3'],['maximum attempts','4'],['gathering chance (%)','80'],['boon chance (%)','60']])await page.getByLabel('Live node: '+label,{exact:true}).fill(value);
    await page.getByLabel('Solid Reason available',{exact:true}).check();
    assert.match(await page.getByText('Live score gap:',{exact:false}).textContent(),/Solid Reason \(300 GP\): 4 attempts/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I59 live appraisal comparison and unsupported score on narrow screen',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    for(const id of [899,373]){
      await page.fill('#gather-query','mission #'+id);
      await page.getByText('Compare live collectability appraisals',{exact:true}).click();
      for(const [label,value] of [['displayed mission score','100'],['seconds remaining','60'],['current GP','400'],['GP reserve','100'],['remaining integrity','3'],['maximum integrity','4'],['current collectability','700'],['Scour resulting rating (optional)','900']])await page.getByLabel('Appraisal: '+label,{exact:true}).fill(value);
      await page.getByLabel('Collect currently available',{exact:true}).check();
      const out=await page.getByText('Appraisal score gap:',{exact:false}).textContent();
      assert.match(out,id===899?/Scour then Collect \(0 GP\): 2 possible collects at 900 rating; conditional points 140–200/:/score unknown/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I60 mixed score and isolated observation on narrow screen',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #389');
    await page.getByText('Compare ordinary gathering and collectability',{exact:true}).click();
    for(const [label,value] of [['displayed score','100'],['seconds remaining','60'],['GP','600'],['GP reserve','100'],['exact ordinary item name','Lunar Durium Ore'],['ordinary remaining attempts','3'],['ordinary maximum attempts','4'],['ordinary yield per success','2'],['ordinary gathering chance (%)','80']])await page.getByLabel('Mixed: '+label,{exact:true}).fill(value);
    await page.getByLabel('Compare available ordinary node',{exact:true}).check();
    assert.match(await page.getByText('Mixed score gap:',{exact:false}).textContent(),/conditional points 60; remaining gap 1520; chance-weighted points 48.00/);
    await page.getByText('Inspect an observed score batch',{exact:true}).click();
    for(const [label,value] of [['score before','100'],['score after','160'],['ordinary items','6'],['collectables','1'],['single collectability rating (optional)','900'],['integrity consumed','3'],['GP spent','0']])await page.getByLabel('Batch: '+label,{exact:true}).fill(value);
    await page.getByLabel('Confirmed isolated single-item and single-rating batch',{exact:true}).check();
    assert.match(await page.getByText('Observed batch score change:',{exact:false}).textContent(),/Individual contribution unknown/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I61 reduction planning and withheld score on narrow screen',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #381');
    await page.getByText('Compare Stellar Reduction plans',{exact:true}).click();
    await page.getByText('Hypothetical plan A',{exact:true}).click();
    for(const [label,value] of [['seconds remaining','500'],['completion / subsequent time reserve','5'],['current score','0'],['required outputs already produced','2'],['current GP','400'],['GP reserve','100'],['available integrity across planned nodes','4']])await page.getByLabel('Reduction: '+label,{exact:true}).fill(value);
    for(const [label,value] of [['collected inputs','3'],['single collectability rating','900'],['required outputs','8'],['gathering seconds','10'],['reduction seconds excluding travel overlap','10'],['travel seconds excluding other counted time','5'],['total GP cost','300'],['integrity needed','3']])await page.getByLabel('Plan A: '+label,{exact:true}).fill(value);
    await page.getByLabel('Plan A: confirmed actions and target nodes available',{exact:true}).check();
    assert.match(await page.getByText('Plan A: Within entered resources', {exact:false}).textContent(),/470 s after reserve; remaining required outputs 0; reported Gold time met/);
    await page.fill('#gather-query','mission #405');await page.getByText('Compare Stellar Reduction plans',{exact:true}).click();
    assert.equal(await page.getByText('Points per output unknown.',{exact:false}).count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I62 all dual job joins and bidirectional resource navigation at 360px',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    for(const [id,recipe] of [[496,36669],[497,36673],[498,36675],[499,36671],[500,36677],[501,36679],[502,36678],[503,36680],[504,36683],[505,36670],[506,36674],[507,36681],[508,36672],[509,36682],[510,36676],[511,36684]]){
      await page.fill('#gather-query','mission #'+id);
      assert.equal(await page.locator('#dual-open-crafting').textContent(),'Open crafting recipe #'+recipe);
    }
    await page.fill('#gather-query','mission #496');
    await page.getByLabel('Dual: remaining Lunar Hard Water',{exact:true}).fill('27');
    await page.getByLabel('Dual: remaining Cosmic Container',{exact:true}).fill('3');
    await page.getByLabel('Dual: seconds remaining',{exact:true}).fill('600');
    assert.match(await page.locator('#dual-plan-output').textContent(),/Material capacity: 3 additional crafts.*HQ: 3 additional crafts at 900 reported points per craft; within entered material capacity/);
    await page.click('#dual-open-crafting');
    assert.equal(await page.inputValue('#recipe'),'36669');
    assert.equal(await page.evaluate(()=>globalThis.cosmicOpenCraft(496,36669,0)),false);
    assert.equal(await page.inputValue('#recipe'),'36669');
    assert.match(await page.locator('#mission-details').textContent(),/20 × Cosmic Container \(item #48233\)/);
    assert.doesNotMatch(await page.locator('#mission-details').textContent(),/Dated Trapper/);
    await page.fill('#craftsmanship','5900');
    await page.click('#dual-open-gathering');
    assert.equal(await page.getByLabel('Dual: remaining Lunar Hard Water',{exact:true}).inputValue(),'27');
    await page.click('#dual-open-crafting');
    assert.equal(await page.inputValue('#craftsmanship'),'5900');
    await page.fill('#gather-query','mission #497');
    await page.getByLabel('Dual: remaining Lunar Chromite Ore',{exact:true}).fill('18');
    await page.getByLabel('Dual: remaining Cosmic Container',{exact:true}).fill('1');
    await page.getByLabel('Dual: seconds remaining',{exact:true}).fill('0');
    assert.match(await page.locator('#dual-plan-output').textContent(),/No time remaining.*Material capacity: 1 additional crafts.*No verified NQ\/HQ score conversion/);
    await page.click('#dual-open-crafting');
    assert.equal(await page.inputValue('#recipe'),'36673');
    await page.fill('#gather-query','mission #502');
    await page.click('#dual-open-crafting');
    assert.equal(await page.inputValue('#recipe'),'36678');
    await page.fill('#gather-query','mission #509');
    await page.click('#dual-open-crafting');
    assert.equal(await page.inputValue('#recipe'),'36682');
    assert.match(await page.locator('#mission-details').textContent(),/999 × Stellar Salmon Roe \(item #45960\)/);
    // Verify each solver's exact output identity, and exercise saved job stats.
    const joined=await page.evaluate(async()=>{
      const get=id=>document.getElementById(id).textContent;
      const bridge=new Function(get('raphael-glue')+'\nreturn wasm_bindgen;')();
      await bridge({module_or_path:Uint8Array.from(atob(get('raphael-wasm').trim()),c=>c.charCodeAt(0))});
      const C=globalThis.CosmicCore,craft=JSON.parse(get('cosmic-data')).missions,gather=JSON.parse(get('gather-data')).missions;
      return gather.filter(m=>m.craftJob).every(m=>{
        const model=C.dualModel(m,craft.find(c=>c.id===m.id)),r=C.call(bridge,'recipe',model.recipe,'en');
        return r.stellarMission===m.id&&r.itemId===model.output&&r.job===C.jobs.indexOf(model.craftJob);
      });
    });
    assert.equal(joined,true);
    await settingsOpen(page);await page.fill('#profile-name','Dual test character');await page.click('#profile-create');
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent.includes('Character created.'));
    const profile=await page.inputValue('#profile-select');await settingsClose(page);
    await page.fill('#gather-query','mission #496');await page.click('#dual-open-crafting');
    await stats(page);await page.fill('#craftsmanship','5900');await page.click('#profile-craft-save');
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent.includes('Crafter stats saved for CRP.'));
    await page.fill('#gather-query','mission #497');await page.click('#dual-open-crafting');
    await stats(page);await page.fill('#craftsmanship','6100');await page.click('#profile-craft-save');
    await page.waitForFunction(()=>document.getElementById('profile-status').textContent.includes('Crafter stats saved for ARM.'));
    await page.fill('#gather-query','mission #496');await page.click('#dual-open-crafting');
    assert.equal(await page.inputValue('#craftsmanship'),'5900');
    assert.equal(await page.inputValue('#profile-select'),profile);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});


test('I63 isolated chain and boon observations, conflict and mission reset at 360px',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #915');
    await page.getByLabel('Current displayed mission score',{exact:true}).fill('4200');
    assert.match(await page.getByText('Gap to source Gold threshold:',{exact:false}).textContent(),/Boon-only scenario: 2 additional boons/);
    await page.fill('#gather-query','mission #1276');
    await page.getByText('Observe actual chain / boon scoring',{exact:true}).click();
    const fill=async(label,value)=>page.getByLabel(label,{exact:true}).fill(value);
    await fill('Observation current displayed score','2500');
    await fill('Observation seconds remaining','30');
    await fill('Observation current active chain','3');
    for(const [letter,after] of [['A','350'],['B','351']]){
      await page.getByText('Observed gather '+letter,{exact:true}).click();
      for(const [name,value] of [['score before','100'],['score after',after],['chain before','3'],['chain after','4']])await fill(letter+': '+name,value);
      for(const name of ['gathering succeeded','boon occurred','confirmed only this gather affected score and conditions match'])await page.getByLabel(letter+': '+name,{exact:true}).check();
      await page.getByLabel('Use observation '+letter,{exact:true}).check();
      const out=await page.getByText('Gap to gold:',{exact:false}).textContent();
      assert.match(out,letter==='A'?/individual contributions unidentified.*remaining gap 100/:/Conflicting score observations; projections withheld/);
      if(letter==='B')assert.doesNotMatch(out,/remaining gap 100/);
    }
    await page.getByLabel('Use observation B',{exact:true}).uncheck();
    await fill('Sequence current node integrity','1');
    const confirm=page.getByLabel('Confirm matching item, node conditions and no score modifiers',{exact:true});
    await confirm.check();
    assert.match(await page.getByText('Conditional open-node sequence:',{exact:false}).textContent(),/A .*gap 100.*integrity limit/);
    await fill('Sequence current node integrity','2');
    assert.equal(await confirm.isChecked(),false);
    await page.getByLabel('Use observation B',{exact:true}).check();
    assert.match(await page.getByText('Conditional open-node sequence:',{exact:false}).textContent(),/no supported steps.*conflict/);
    await page.getByLabel('Observation target medal',{exact:true}).selectOption('silver');
    assert.match(await page.getByText('Gap to silver:',{exact:false}).textContent(),/Gap to silver: 0/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    await page.fill('#gather-query','mission #401');
    await page.getByText('Observe actual chain / boon scoring',{exact:true}).click();
    assert.equal(await page.getByLabel('Observation current displayed score',{exact:true}).inputValue(),'');
    assert.equal(await page.getByLabel('Use observation A',{exact:true}).isChecked(),false);
    assert.equal(await page.getByText('Timer evidence conflicts: the pinned catalog',{exact:false}).count(),1);
    assert.equal(await page.getByText('Timer evidence conflicts; reported score conversions',{exact:false}).count(),1);
    await page.getByLabel('Current displayed mission score',{exact:true}).fill('7650');
    await page.getByLabel('Fresh chain successes to compare (0–8)',{exact:true}).fill('4');
    assert.match(await page.getByText('Gap to source Gold threshold:',{exact:false}).textContent(),/300 points.*2 additional boons.*300 points; remaining gap 0/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I64 observed collectability batches at 360px',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #373');
    await page.getByText('Compare live collectability appraisals',{exact:true}).click();
    for(const [label,value] of [['displayed mission score','100'],['seconds remaining','30'],['current GP','300'],['GP reserve','100']])await page.getByLabel('Appraisal: '+label,{exact:true}).fill(value);
    await page.getByText('Compare actual score observations',{exact:true}).click();
    await page.getByText('Score observation A',{exact:true}).click();
    for(const [label,value] of [['score before','10'],['score after','30'],['collectable count','2'],['single rating (blank if unknown)','900'],['integrity spent','3'],['GP spent','200']])await page.getByLabel('Collect observation A: '+label,{exact:true}).fill(value);
    for(const label of ['only this exact batch contributed','all collectables have the entered rating','identical batch currently feasible'])await page.getByLabel('Collect observation A: '+label,{exact:true}).check();
    await page.getByLabel('Use collect observation A',{exact:true}).check();
    assert.match(await page.getByText('Observed score gap to gold:',{exact:false}).textContent(),/Historical average 10.00 points per item at rating 900.*remaining gap 20/);
    for(const [label,value] of [['remaining integrity','3'],['maximum integrity','4'],['current collectability','700'],['Scour resulting rating (optional)','900']])await page.getByLabel('Appraisal: '+label,{exact:true}).fill(value);
    await page.getByLabel('Collect currently available',{exact:true}).check();
    assert.doesNotMatch(await page.getByText('Observed score gap to gold:',{exact:false}).textContent(),/Exact outcome matches/);
    await page.getByLabel('Collect observation live collectable item',{exact:true}).selectOption('48652');
    assert.match(await page.getByText('Observed score gap to gold:',{exact:false}).textContent(),/Exact outcome matches.*Scour then Collect \(0 GP\), 2 items, 20 points, remaining gap 20/);
    await page.getByLabel('Collect observation target medal',{exact:true}).selectOption('bronze');
    assert.match(await page.getByText('Observed score gap to bronze:',{exact:false}).textContent(),/Observed score gap to bronze: 0/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    await page.fill('#gather-query','mission #418');
    await page.getByText('Compare live collectability appraisals',{exact:true}).click();
    await page.getByText('Compare actual score observations',{exact:true}).click();
    await page.getByText('Score observation A',{exact:true}).click();
    assert.equal(await page.getByLabel('Use collect observation A',{exact:true}).isChecked(),false);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I65 dual synthesis observations share live resource state at 360px',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #497');
    await page.getByLabel('Dual: remaining Lunar Chromite Ore',{exact:true}).fill('18');
    await page.getByLabel('Dual: remaining Cosmic Container',{exact:true}).fill('3');
    await page.getByLabel('Dual: current displayed score',{exact:true}).fill('900');
    await page.getByLabel('Dual: seconds remaining',{exact:true}).fill('150');
    await page.getByLabel('Synthesis time reserve (seconds)',{exact:true}).fill('30');
    const input=async(letter,outcome,before,after,elapsed)=>{
      await page.getByLabel('Synthesis '+letter+' outcome',{exact:true}).selectOption(outcome);
      await page.getByLabel('Synthesis '+letter+' score before',{exact:true}).fill(String(before));
      await page.getByLabel('Synthesis '+letter+' score after',{exact:true}).fill(String(after));
      await page.getByLabel('Synthesis '+letter+' elapsed seconds',{exact:true}).fill(String(elapsed));
      await page.getByLabel('Synthesis '+letter+': exact recipe, one attempt, no other scoring events',{exact:true}).check();
      await page.getByLabel('Synthesis '+letter+': same outcome and duration feasible again',{exact:true}).check();
    };
    await input('A','nq',0,300,20);await input('B','hq',300,1200,60);
    const out=page.locator('#dual-synthesis-output');
    assert.match(await out.textContent(),/NQ: 6 additional crafts, 120s at the observed duration, missing 36 × Lunar Chromite Ore · 3 × Cosmic Container, within entered time after reserve/);
    assert.match(await out.textContent(),/HQ: 2 additional crafts, 120s at the observed duration, within materials, within entered time after reserve/);
    await page.click('#dual-open-crafting');await page.click('#dual-open-gathering');
    assert.equal(await page.getByLabel('Synthesis B score after',{exact:true}).inputValue(),'1200');
    await page.getByLabel('Synthesis B outcome',{exact:true}).selectOption('nq');
    assert.match(await out.textContent(),/Conflicting score observations/);
    await page.fill('#gather-query','mission #498');
    assert.equal(await page.getByLabel('Synthesis A outcome',{exact:true}).inputValue(),'');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I66 observed Material Miracle live comparison without simulating activation at 360px',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await pick(page,38200);await stats(page);
    assert.match(await page.locator('#mission-details').textContent(),/Material Miracle · 4 source-listed charges/);
    await page.click('#start-snapshot');await page.waitForSelector('#snapshot-confirm',{timeout:60000});
    for(const [id,v] of Object.entries({step:2,progress:100,quality:100,durability:20,cp:600,iq:2,mmSeconds:20}))await page.fill('#snapshot-'+id,String(v));
    await page.selectOption('#snapshot-condition','6');await page.selectOption('#snapshot-combo','0');await page.selectOption('#snapshot-tp','unused');
    await page.check('#snapshot-confirm');
    assert.match(await page.locator('#snapshot-output').textContent(),/Observed Pliant/);
    await page.selectOption('#snapshot-choice','BasicTouch');
    assert.match(await page.locator('#snapshot-preview').textContent(),/CP cost 9/);
    await page.fill('#snapshot-observedCharges','2');
    await page.selectOption('#snapshot-scenarioCondition','6');
    assert.equal(await page.locator('#snapshot-confirm').isChecked(),false);
    await page.check('#snapshot-confirm');
    assert.match(await page.locator('#snapshot-output').textContent(),/Observed remaining duty charges: 2 \/ 4 source-listed/);
    await page.selectOption('#snapshot-choice','BasicTouch');
    assert.match(await page.locator('#snapshot-alternate-reservation').textContent(),/Alternative Pliant scenario:.*not a prediction/);
    assert.equal((await page.locator('#snapshot-choice option').allTextContents()).some(s=>s.includes('Material Miracle')),false);
    await page.click('#snapshot-propose-success');
    assert.equal(await page.inputValue('#snapshot-step'),'3');
    assert.equal(await page.inputValue('#snapshot-cp'),'591');
    assert.equal(await page.inputValue('#snapshot-condition'),'');
    assert.equal(await page.inputValue('#snapshot-mmSeconds'),'');
    assert.equal(await page.inputValue('#snapshot-observedCharges'),'');
    assert.equal(await page.inputValue('#snapshot-scenarioCondition'),'0');
    assert.match(await page.locator('#snapshot-reconciliation').textContent(),/Unconfirmed modeled state/);
    assert.equal(await page.locator('#snapshot-output').textContent(),'');
    await page.selectOption('#snapshot-condition','0');await page.fill('#snapshot-mmSeconds','0');
    await page.check('#snapshot-confirm');
    assert.match(await page.locator('#snapshot-output').textContent(),/Observed Normal/);
    const maxProgress=Number(await page.locator('#snapshot-progress').getAttribute('max'))+1;
    const maxQuality=Number(await page.locator('#snapshot-quality').getAttribute('max'));
    await page.fill('#snapshot-progress',String(maxProgress-1));await page.fill('#snapshot-quality',String(maxQuality-1));
    await page.fill('#snapshot-durability','20');await page.check('#snapshot-confirm');
    await page.selectOption('#snapshot-choice','BasicTouch');
    assert.match(await page.locator('#snapshot-finish-scenarios').textContent(),/Normal: Basic Synthesis/);
    assert.match(await page.locator('#snapshot-finish-scenarios').textContent(),/Reconfirm every live value/);
    assert.match(await page.locator('#snapshot-reservation').textContent(),/Target finish example:/);
    assert.match(await page.locator('#snapshot-reservation').textContent(),/Not a minimum resource requirement, prediction or proof of infeasibility/);
    await page.fill('#snapshot-cp','599');assert.equal(await page.locator('#snapshot-output').textContent(),'');
    assert.equal(await page.locator('#snapshot-confirm').isChecked(),false);
    assert.match(await page.locator('#snapshot-reconciliation').textContent(),/Unconfirmed live inputs/);
    await pick(page,36165);assert.equal(await page.locator('#guide-session').textContent(),'');
    assert.equal(await page.locator('#start-snapshot').isDisabled(),true);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});


test('I67 actual normal Material Miracle and expert Steady Hand continuation boundaries at 360px',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    const ids=await page.evaluate(async()=>{
      const get=id=>document.getElementById(id).textContent;
      const B=new Function(get('raphael-glue')+'\nreturn wasm_bindgen;')();
      await B({module_or_path:Uint8Array.from(atob(get('raphael-wasm').trim()),c=>c.charCodeAt(0))});
      const C=globalThis.CosmicCore,D=JSON.parse(get('cosmic-data'));
      const rows=C.inventory(D,Object.keys(D.cosmic).map(id=>C.call(B,'recipe',Number(id),'en')));
      return [rows.find(r=>!r.expert&&r.mm>0)?.id,rows.find(r=>r.expert&&r.ssh>0)?.id];
    });
    assert.ok(ids.every(Number.isInteger));
    for(const [id,mm] of [[ids[0],true],[ids[1],false]]){
      await pick(page,id);await stats(page);await page.click('#start-snapshot');
      await page.waitForSelector('#snapshot-confirm',{timeout:60000});
      for(const [key,value] of Object.entries({step:2,progress:0,quality:0,durability:10,cp:500,iq:0}))await page.fill('#snapshot-'+key,String(value));
      await page.selectOption('#snapshot-condition',mm?'6':'0');
      await page.selectOption('#snapshot-combo','0');await page.selectOption('#snapshot-tp','unused');
      await page.fill(mm?'#snapshot-mmSeconds':'#snapshot-ssh',mm?'20':'3');
      await page.check('#snapshot-confirm');
      await page.selectOption('#snapshot-choice','Observe');
      assert.match(await page.locator('#snapshot-reservation').textContent(),mm?/Normal may not be reachable while Material Miracle remains active/:/Resource scenario withheld/);
      await page.click('#snapshot-propose-success');
      assert.equal(await page.inputValue('#snapshot-condition'),'');
      assert.equal(await page.inputValue(mm?'#snapshot-mmSeconds':'#snapshot-ssh'),'');
      assert.equal(await page.locator('#snapshot-confirm').isChecked(),false);
      await page.check('#snapshot-confirm');
      assert.equal(await page.locator('#snapshot-choice').count(),0);
      await page.selectOption('#snapshot-condition','0');
      await page.fill(mm?'#snapshot-mmSeconds':'#snapshot-ssh','0');
      await page.uncheck('#snapshot-confirm');await page.check('#snapshot-confirm');
      assert.match(await page.locator('#snapshot-output').textContent(),/Observed Normal/);
      await page.getByRole('button',{name:'Reset live comparison'}).click();
      assert.equal(await page.inputValue('#snapshot-step'),'');
      assert.equal(await page.locator('#snapshot-confirm').isChecked(),false);
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});


test('I73 reported Resonance Damping scores distinguish 999 from 1000',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    for(const [id,item] of [[922,'Glass Jasper'],[964,'Ventweed']]){
      await page.fill('#gather-query','mission #'+id);
      await page.getByText('Compare ordinary gathering and collectability',{exact:true}).click();
      for(const [label,value] of [['displayed score','0'],['seconds remaining','60'],['GP','400'],['GP reserve','100'],['exact collectable item name',item],['collectable remaining integrity','3'],['collectable maximum integrity','4'],['current collectability','999'],['Scour resulting rating (optional; only if usable)','1000']])await page.getByLabel('Mixed: '+label,{exact:true}).fill(value);
      await page.getByLabel('Compare available collectable node; Collect currently usable',{exact:true}).check();
      const output=page.getByText('Mixed score gap:',{exact:false});
      assert.match(await output.textContent(),/Collect now \(0 GP\): 3 collectables at 999; score unknown/);
      assert.match(await output.textContent(),/Scour then Collect \(0 GP\): 2 collectables at 1000; conditional points 200/);
      assert.match(await output.textContent(),/18 collectables at exactly 1000/);
      await page.getByLabel('Mixed: Scour points per collect at resulting rating (optional)',{exact:true}).fill('99');
      assert.match(await output.textContent(),/Conflicting reported points/);
      assert.doesNotMatch(await output.textContent(),/18 collectables at exactly 1000/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I76 localized Fisher reports preserve unresolved conflicts',{timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  await page.fill('#gather-query','mission #464');
  let box=page.locator('#fisher-localized-report');
  assert.ok((await box.textContent()).includes('26:50'));
  await box.getByLabel('Reported route: confirmed Prismatic Fish',{exact:true}).fill('3');
  await box.getByLabel('Reported route: seconds remaining',{exact:true}).fill('1609');
  assert.ok((await box.getByRole('status').textContent()).includes('-1 s (main table), 59 s (history)'));
  await page.fill('#gather-query','mission #993');
  box=page.locator('#fisher-localized-report');
  assert.ok((await box.textContent()).includes('Ch. Worm'));
  await box.getByLabel('Reported route: displayed score',{exact:true}).fill('3199');
  await box.getByLabel('Reported route: seconds remaining',{exact:true}).fill('1');
  assert.ok((await box.getByRole('status').textContent()).includes('Displayed Gold gap: 1'));
  await page.fill('#gather-query','mission #1003');
  assert.ok((await page.locator('#fisher-localized-report').textContent()).includes('current pool assignment'));
  assert.equal(await page.locator('#fisher-conditional-fusingway').count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});


test('I77 Auxesia mixed targets and wrong-role conversion withheld',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #1638');
    await page.getByText('Compare ordinary gathering and collectability',{exact:true}).click();
    assert.match(await page.getByText('Evaluated targets:',{exact:false}).textContent(),/Copycube Stalk \(item 52073\).*Rainbow Copycube Flowers \(item 52080\)/);
    for(const [label,value] of [['displayed score','0'],['seconds remaining','60'],['GP','0'],['GP reserve','0'],['exact ordinary item name','Rainbow Copycube Flowers'],['ordinary remaining attempts','2'],['ordinary maximum attempts','2'],['ordinary yield per success','2'],['ordinary gathering chance (%)','100'],['ordinary points per item (optional)','10']])await page.getByLabel('Mixed: '+label,{exact:true}).fill(value);
    await page.getByLabel('Compare available ordinary node',{exact:true}).check();
    const out=page.getByText('Mixed score gap:',{exact:false});assert.match(await out.textContent(),/mismatched node score withheld/);assert.match(await out.textContent(),/score unknown/);
    await page.getByLabel('Mixed: exact ordinary item name',{exact:true}).fill('Copycube Stalk');assert.match(await out.textContent(),/conditional points 40/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('I79 Fisher and ecological Master manual item attribution',{timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  await page.fill('#gather-query','mission #993');
  const fish=page.locator('#fisher-catch-observation');
  const record=box=>box.getByLabel('Copyable manual observation record');
  const fill=async(box,values)=>{for(const [label,value] of values)await box.getByLabel(label,{exact:true}).fill(String(value));};
  const select=async(box,values)=>{for(const [label,value] of values)await box.getByLabel(label,{exact:true}).selectOption(String(value));};
  assert.equal(await fish.getByLabel('Exact observed item',{exact:true}).inputValue(),'');
  await fill(fish,[['Catch collectability rating',900],['Displayed score before event',100],['Displayed score after event',800],['Live bait name','Observed bait'],['Hook / hookset used (or unknown)','Hook'],['Relevant action state (or none / unknown)','None'],['Seconds remaining',60]]);
  await select(fish,[['Observed bite strength','strong'],['Repeat catch','no'],['Event isolation','isolated']]);
  assert.equal(await record(fish).inputValue(),'');
  await select(fish,[['Exact observed item',47612]]);
  let v=JSON.parse(await record(fish).inputValue());assert.equal(v.attributedSpecies.id,47612);assert.equal(v.speciesDelta,700);
  await select(fish,[['Event isolation','compound']]);v=JSON.parse(await record(fish).inputValue());assert.equal(v.attributedSpecies,null);assert.equal(v.speciesDelta,null);
  for(const id of [464,1003]){await page.fill('#gather-query','mission #'+id);assert.equal(await fish.count(),0);}
  for(const [id,todo,ordinary,collectable] of [[1621,1768,52057,52059],[1649,1802,52079,52081]]){
    await page.fill('#gather-query','mission #'+id);
    const land=page.locator('#land-master-item-observation');
    assert.equal(await land.getByLabel('Starting live objective',{exact:true}).inputValue(),'');
    await select(land,[['Exact observed item',ordinary],['Observed result type','quantity'],['Event isolation','isolated']]);
    await fill(land,[['Observed quantity or rating',2],['Displayed score before event',2499],['Displayed score after event',2500]]);
    assert.equal(await record(land).inputValue(),'');
    await select(land,[['Starting live objective',todo]]);
    v=JSON.parse(await record(land).inputValue());assert.equal(v.crossedMilestone,true);assert.equal(v.attributedTarget,null);
    await fill(land,[['Displayed score before event',2500],['Displayed score after event',2600]]);
    assert.equal(await record(land).inputValue(),'');
    await select(land,[['Starting live objective',todo+1],['Exact observed item',collectable],['Observed result type','collectability']]);
    await fill(land,[['Observed quantity or rating',999]]);
    v=JSON.parse(await record(land).inputValue());assert.equal(v.attributedTarget.id,collectable);assert.equal(v.itemDelta,100);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('I80 reported reduction scenarios require confirmed exact rating at 360px',{timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  await page.fill('#gather-query','mission #891');
  await page.getByText('Compare Stellar Reduction plans',{exact:true}).click();
  await page.getByText('Reported 1000-rating reduction scenarios',{exact:true}).click();
  await page.getByLabel('Reduction: required outputs already produced',{exact:true}).fill('0');
  await page.getByLabel('Reported reduction: unreduced rating-1000 inputs held',{exact:true}).fill('12');
  const out=page.locator('#reduction-reported-output');
  assert.match(await out.textContent(),/Confirm the exact input/);
  await page.getByLabel('Confirm all held inputs are Phainosilicate at rating 1000',{exact:true}).check();
  assert.match(await out.textContent(),/target: 45;.*4 double bonuses needed.*0 double bonuses needed.*Quota only/);
  await page.fill('#gather-query','mission #921');
  await page.getByText('Compare Stellar Reduction plans',{exact:true}).click();
  await page.getByText('Reported 1000-rating reduction scenarios',{exact:true}).click();
  await page.getByLabel('Reduction: required outputs already produced',{exact:true}).fill('0');
  await page.getByLabel('Reduction: current score',{exact:true}).fill('0');
  await page.getByLabel('Reported reduction: unreduced rating-1000 inputs held',{exact:true}).fill('10');
  await page.getByLabel('Confirm all held inputs are Pyrophainite at rating 1000',{exact:true}).check();
  assert.match(await out.textContent(),/target: 50;.*5 double bonuses needed.*3 double bonuses needed.*Conditional on reported 50/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
  await page.fill('#gather-query','mission #918');assert.equal(await out.count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('I81 Red Alert variant confirmation and delivery location at 360px',{timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  for(const [id,coords] of [[536,'X12.2, Y20.1'],[1037,'X26.3, Y7.4'],[1699,'X16.7, Y11.3']]){
   await page.fill('#gather-query','mission #'+id);
   const panel=page.locator('#red-alert-navigation'),out=panel.locator('#red-alert-destination'),choice=panel.getByLabel('Active Red Alert variant',{exact:true});
   assert.equal(await choice.inputValue(),'');assert.match(await out.textContent(),/Confirm the matching/);
   await choice.selectOption('other');assert.match(await out.textContent(),/Confirm the matching/);
   await choice.selectOption('match');assert.ok((await out.textContent()).includes(coords));
   if(id===1037)assert.match(await out.textContent(),/Earlier Fisher source reports 26.4, 7.5/);
   if(id===1699)assert.match(await panel.textContent(),/X27.0, Y28.5/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
  }
  await page.fill('#gather-query','mission #891');assert.equal(await page.locator('#red-alert-navigation').count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('I82 indexed scoring on narrow screen, isolated components and unsupported mission',{timeout:120000},async()=>{
  const {ctx,page,errors,external}=await open(360);
  try{
    await page.fill('#gather-query','mission #385');
    const score=page.getByLabel('Indexed current displayed score',{exact:true}),active=page.getByLabel('Indexed active chain already scored',{exact:true}),more=page.getByLabel('Indexed additional consecutive successes',{exact:true});
    await score.fill('300');await active.fill('4');await more.fill('2');
    assert.match(await page.getByText('Indexed score gap:',{exact:false}).textContent(),/2650 points.*400 additional points; remaining 2250/);
    await more.fill('5');assert.match(await page.getByText('Indexed score gap:',{exact:false}).textContent(),/totaling at most eight/);
    await page.fill('#gather-query','mission #1271');await score.fill('0');
    assert.match(await page.getByText('Indexed score gap:',{exact:false}).textContent(),/2000 points.*10 additional boon events/);
    await page.getByLabel('Indexed score medal',{exact:true}).selectOption('bronze');assert.match(await page.getByText('Indexed score gap:',{exact:false}).textContent(),/1400 points.*7 additional boon events/);
    assert.equal(await active.count(),0);
    await page.fill('#gather-query','mission #1634');await score.fill('300');await active.fill('4');await more.fill('2');
    assert.match(await page.getByText('Indexed score gap:',{exact:false}).textContent(),/2550 points.*13 additional boon events.*400 additional points; remaining 2150/);
    assert.equal(await page.getByText('Chain and boon scenarios are separate:',{exact:false}).count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    await page.fill('#gather-query','mission #1276');assert.equal(await score.count(),0);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('Phase II material identity and level-synced crafting at 360px',{timeout:360000},async()=>{
  const {ctx,page,errors,external}=await open();
  try{
    const count=await page.evaluate(async()=>{
      const get=id=>document.getElementById(id).textContent;
      const B=new Function(get('raphael-glue')+'\nreturn wasm_bindgen;')();
      await B({module_or_path:Uint8Array.from(atob(get('raphael-wasm').trim()),c=>c.charCodeAt(0))});
      const C=globalThis.CosmicCore,D=JSON.parse(get('cosmic-data')),index=C.catalog(D);
      const rows=C.inventory(D,Object.keys(D.cosmic).map(id=>C.call(B,'recipe',+id,'en')));
      let hq=0;for(const r of rows){const mat=C.recipeMaterials(D,r,index.byRecipe.get(r.id));if(mat.ingredients.some(i=>i.hqable))hq++;}
      const row=rows.find(r=>r.id===36175),req=C.request(D,row,{level:50,craftsmanship:500,control:500,cp:300,initialQuality:0});
      const settings=C.call(B,'settings',JSON.stringify(req));
      return {rows:rows.length,hq,maxQuality:settings.maxQuality,target:C.setTarget(req,D.cosmic[row.id],settings,'auto').targetQuality};
    });
    assert.deepEqual(count,{rows:1584,hq:168,maxQuality:1360,target:1360});
    await pick(page,36165);
    assert.match(await page.locator('#recipe-materials').textContent(),/1 × Cosmic Container \(item #48233\)/);
    await pick(page,36175);
    assert.match(await page.locator('#recipe-materials').textContent(),/2 × Heavy-duty Pulp .*HQ input supported/);
    await page.fill('#level','50');
    assert.equal(await page.locator('#target option').count(),1);
    assert.equal(await page.locator('#scaled-tier-note').isVisible(),true);
    await page.fill('#level','100');
    assert.equal(await page.locator('#target option').count(),5);
    await pick(page,36676);
    assert.match(await page.locator('#recipe-materials').textContent(),/7 × Raw Moonbright Tourmaline/);
    assert.match(await page.locator('#recipe-materials').textContent(),/1 × Cosmic Container/);
    assert.doesNotMatch(await page.locator('#recipe-materials').textContent(),/Heavy-duty Pulp/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('Phase III valid rotations survive filtering and completion, capped gauges and clipboard fallback',{timeout:360000},async()=>{
  const {ctx,page,errors,external}=await open();
  try{
    await settingsOpen(page);await page.fill('#profile-name','Navigation test');await page.click('#profile-create');await saved(page,'Character created.');await settingsClose(page);
    await pick(page,36165);
    for(const [k,v] of Object.entries({level:10,craftsmanship:500,control:500,cp:300}))await page.fill('#'+k,String(v));
    await page.uncheck('#manipulation');
    await page.click('#solve');await page.waitForSelector('#result .card',{timeout:300000});
    assert.match(await page.locator('#result').textContent(),/Progress 27 \/ 27 · Quality 120 \/ 120 · Target 120/);
    assert.match(await page.locator('#result').textContent(),/displayed progress and quality are capped/);
    const macro=await page.locator('#result textarea').first().inputValue();
    await page.fill('#query','mission 1');await page.selectOption('#mission','1');
    assert.equal(await page.inputValue('#recipe'),'36165');
    assert.equal(await page.locator('#result textarea').first().inputValue(),macro);
    await page.selectOption('select[aria-label="Mission completion #1"]','complete');
    await saved(page,'Mission #1 record saved.');
    assert.equal(await page.locator('#result textarea').first().inputValue(),macro);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('simulated denial');}}}));
    await page.getByRole('button',{name:'Copy macro 1',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'Selected: copy manually',exact:true}).count(),1);
    assert.deepEqual(await page.locator('#result textarea').first().evaluate(e=>[e.selectionStart,e.selectionEnd]),[0,macro.length]);
    await page.fill('#cp','301');assert.equal(await page.locator('#result .card').count(),0);
    await pick(page,36191);await page.fill('#level','90');
    assert.equal(await page.locator('#start-snapshot').isDisabled(),true);
    assert.equal(await page.locator('#guide-limit-note').isVisible(),true);
    await page.fill('#level','100');
    assert.equal(await page.locator('#start-snapshot').isDisabled(),false);
    assert.equal(await page.locator('#guide-limit-note').isVisible(),false);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('V2 appearance, offline preferences, invalid imports and modal keyboard focus',{timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  await page.click('#settings-open');assert.equal(await page.locator('#cosmic-settings').evaluate(e=>e.open),true);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'settings-close');
  await page.selectOption('#look-mode','light');
  const ids=await page.locator('#look-theme-shared option').evaluateAll(os=>os.map(o=>o.value));
  assert.equal(ids.length,21);assert.equal(new Set(ids).size,21);
  const expected=await page.locator('#cosmic-appearance').evaluate(e=>{const s=e.textContent;return new Function(s.slice(s.indexOf('var THEMES = ['),s.indexOf('  var ACCENTS ='))+';return THEMES;')();});
  for(const mode of ['light','dark']){
   await page.selectOption('#look-mode',mode);
   for(const [id,,light,dark] of expected){
    await page.selectOption('#look-theme-shared',id);
    assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--paper')), (mode==='light'?light:dark)[0]);
   }
  }
  await page.check('#look-separate');await page.selectOption('#look-theme-light',ids[2]);await page.selectOption('#look-theme-dark',ids[3]);
  await page.selectOption('#look-mode','light');assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--paper')),expected[2][2][0]);
  await page.selectOption('#look-mode','dark');assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--paper')),expected[3][3][0]);
  await page.selectOption('#look-accent-dark','custom');await page.fill('#look-accentHex-dark','12, 34, 56');await page.locator('#look-accentHex-dark').press('Tab');
  assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--seal')),'#0c2238');
  await page.fill('#look-bg-dark','#101010');await page.locator('#look-bg-dark').press('Tab');
  assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--paper')),'#101010');
  await page.getByText('Theme import, export and reset',{exact:true}).click();
  await page.click('#appearance-export');const exported=await page.inputValue('#appearance-transfer');
  await page.fill('#appearance-transfer','{"eveniuntAppearance":1,"theme":"broken"}');await page.click('#appearance-import');
  assert.match(await page.locator('#appearance-status').textContent(),/refused/);
  await page.fill('#appearance-transfer',exported);await page.click('#appearance-import');
  assert.match(await page.locator('#appearance-status').textContent(),/saved/);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#cosmic-settings').evaluate(e=>e.open),false);
  await page.waitForFunction(()=>document.activeElement.id==='settings-open');
  await page.reload();await settingsOpen(page);assert.equal(await page.inputValue('#look-mode'),'dark');assert.equal(await page.inputValue('#look-theme-dark'),ids[3]);
  await page.selectOption('#look-mode','system');await page.emulateMedia({colorScheme:'light'});await page.waitForFunction(bg=>document.documentElement.style.getPropertyValue('--paper')===bg,expected[2][2][0]);
  await page.emulateMedia({colorScheme:'dark'});await page.waitForFunction(()=>document.documentElement.style.getPropertyValue('--paper')==='#101010');
  assert.ok(await page.locator('#cosmic-settings').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await page.getByText('Theme import, export and reset',{exact:true}).click();page.once('dialog',d=>d.accept());await page.click('#appearance-reset');
  assert.equal(await page.inputValue('#look-mode'),'system');assert.equal(await page.locator('#look-separate').isChecked(),false);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});
test('Hosted appearance preserves unrelated settings and handles corrupt preferences',{timeout:120000},async()=>{
 const ctx=await browser.newContext(),origin='https://cosmic.test/';
 const html=require('node:fs').readFileSync(path.join(__dirname,'../dist/eveniunt-cosmic.html'),'utf8');
 try{
  await ctx.route('**/*',r=>r.request().url()===origin?r.fulfill({contentType:'text/html',body:html}):r.abort());
  const page=await ctx.newPage();await page.goto(origin);
  await page.evaluate(()=>localStorage.setItem('eveniunt-tracker-ui',JSON.stringify({unrelated:{value:42},theme:'dark',look:{shared:{theme:'invalid',bg:'bad'},unknown:17}})));
  await page.reload();await settingsOpen(page);
  assert.equal(await page.inputValue('#look-mode'),'dark');assert.equal(await page.inputValue('#look-theme-shared'),'crystarium-dawnglass');
  await page.selectOption('#look-theme-shared','electrope-skyline');
  const v=await page.evaluate(()=>JSON.parse(localStorage.getItem('eveniunt-tracker-ui')));
  assert.deepEqual(v.unrelated,{value:42});assert.equal(v.look.unknown,17);assert.equal(v.look.shared.theme,'electrope-skyline');
  assert.equal(await page.evaluate(()=>localStorage.getItem('eveniunt-cosmic-appearance-v1')),null);
  await page.evaluate(()=>localStorage.setItem('eveniunt-tracker-ui','{hosted malformed'));
  await page.reload();await settingsOpen(page);await page.selectOption('#look-mode','light');
  assert.match(await page.locator('#appearance-status').textContent(),/backed up/);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('eveniunt-tracker-ui-corrupt-')&&localStorage.getItem(k)==='{hosted malformed')),true);
  await page.reload();await settingsOpen(page);assert.equal(await page.inputValue('#look-mode'),'light');
  assert.equal(await page.evaluate(()=>localStorage.getItem('eveniunt-cosmic-appearance-v1')),null);
 }finally{await ctx.close();}
});

test('V2 reciprocal Atelier interchange, all preset accents, readable text and malformed recovery',{timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  await settingsOpen(page);
  const ids=await page.locator('#look-theme-shared option').evaluateAll(os=>os.map(o=>o.value));
  const accents=await page.locator('#look-accent-shared option').evaluateAll(os=>os.map(o=>o.value).filter(v=>v!=='custom'));
  const ratio=()=>page.evaluate(()=>{const st=document.documentElement.style,get=k=>st.getPropertyValue(k),lum=h=>{const c=h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];},r=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);return Math.min(...['--ink-2','--ink-3','--cosmic-accent-text'].flatMap(k=>['--paper','--slip'].map(b=>r(get(k),get(b)))));});
  for(const mode of ['light','dark']){
   await page.selectOption('#look-mode',mode);
   for(const id of ids){
    await page.selectOption('#look-theme-shared',id);
    for(const ac of accents){await page.selectOption('#look-accent-shared',ac);assert.ok(await ratio()>=4.5,mode+' '+id+' '+ac);}
   }
  }
  await page.getByText('Theme import, export and reset',{exact:true}).click();
  await page.click('#appearance-atelier-export');
  const exported=JSON.parse(await page.inputValue('#appearance-transfer'));
  assert.deepEqual(Object.keys(exported),['atelierTheme','base','accent','background','foreground']);
  assert.equal(exported.atelierTheme,1);
  await page.selectOption('#appearance-import-side','shared');
  await page.click('#appearance-import');assert.match(await page.locator('#appearance-status').textContent(),/saved/);
  await page.click('#appearance-atelier-export');assert.deepEqual(JSON.parse(await page.inputValue('#appearance-transfer')),exported);
  await page.keyboard.press('Escape');await page.evaluate(()=>localStorage.setItem('eveniunt-cosmic-appearance-v1','{malformed'));
  await page.reload();await settingsOpen(page);await page.selectOption('#look-mode','dark');
  assert.match(await page.locator('#appearance-status').textContent(),/backed up/);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('eveniunt-cosmic-appearance-v1-corrupt-')&&localStorage.getItem(k)==='{malformed')),true);
  await page.reload();await settingsOpen(page);assert.equal(await page.inputValue('#look-mode'),'dark');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('V2 custom boundary colors, major-screen controls and keyboard containment',{timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  await settingsOpen(page);
  const audit=()=>page.evaluate(()=>{
   const rgb=c=>c.startsWith('#')?c.slice(1).match(/../g).map(x=>parseInt(x,16)):c.match(/[0-9.]+/g).slice(0,3).map(Number);
   const lum=c=>{const x=rgb(c).map(n=>n/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*x[0]+.7152*x[1]+.0722*x[2];};
   const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
   const st=document.documentElement.style,get=k=>st.getPropertyValue(k);
   const surfaces=['--paper','--slip','--paper-2','--paper-3','--hi'].map(get);
   const min=Math.min(...['--ink','--ink-2','--ink-3','--cosmic-accent-text'].flatMap(k=>surfaces.map(b=>ratio(get(k),b))));
   const sample=[['settings-open','--slip'],['mission-count','--slip'],['gather-count','--slip'],['status','--hi'],['query','--paper'],['gather-query','--paper'],['profile-select','--paper'],['settings-close','--paper']].map(([id,b])=>[id,ratio(getComputedStyle(document.getElementById(id)).color,get(b))]);
   return {min,sample,seal:get('--seal'),ink:get('--ink'),paper:get('--paper')};
  });
  const ids=await page.locator('#look-theme-shared option').evaluateAll(os=>os.map(o=>o.value));
  for(const mode of ['light','dark']){
   await page.selectOption('#look-mode',mode);
   for(const id of ids){await page.selectOption('#look-theme-shared',id);const a=await audit();assert.ok(a.min>=4.5,JSON.stringify({mode,id,...a}));assert.ok(a.sample.every(x=>x[1]>=4.5),JSON.stringify({mode,id,...a}));}
  }
  await page.getByText('Theme import, export and reset',{exact:true}).click();
  for(const [background,foreground,accent] of [['#000000','#777777','#ffffff'],['#777777','#000000','#000000'],['#ffffff','#767676','#ffffff'],['#101010','#eeeeee','#101010']]){
   await page.selectOption('#appearance-import-side','shared');
   await page.fill('#appearance-transfer',JSON.stringify({atelierTheme:1,base:ids[0],background,foreground,accent}));
   await page.click('#appearance-import');assert.match(await page.locator('#appearance-status').textContent(),/saved/);
   const a=await audit();assert.equal(a.paper,background);assert.equal(a.ink,foreground);assert.equal(a.seal,accent);assert.ok(a.min>=4.5,JSON.stringify(a));assert.ok(a.sample.every(x=>x[1]>=4.5),JSON.stringify(a));
  }
  await page.locator('#settings-close').focus();
  for(let i=0;i<48;i++){
   await page.keyboard.press('Tab');
   const focus=await page.evaluate(()=>{const e=document.activeElement;return {inside:document.getElementById('cosmic-settings').contains(e),body:e===document.body,visible:e.matches(':focus-visible'),style:getComputedStyle(e).outlineStyle,width:parseFloat(getComputedStyle(e).outlineWidth)};});
   assert.ok(focus.inside||focus.body,'Focus escaped modal');
   if(focus.inside&&focus.visible)assert.ok(focus.style!=='none'&&focus.width>=2,'Keyboard focus lacks outline');
  }
  await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.id==='settings-open');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('V2 direct selector search, exact IDs, multi-term and no-result feedback', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open();
 try{
  const search=page.locator('input[data-search-for="mission"]');
  await search.fill('mission #1');
  const list=page.locator('#'+await search.getAttribute('aria-controls'));
  assert.equal(await list.locator('[role=option]').count(),1);
  await search.press('ArrowDown');await search.press('Enter');
  assert.equal(await page.locator('#mission').inputValue(),'1');
  await search.fill('FIBERBOARD multi-purpose');
  assert.ok(await list.locator('[role=option]').count()>0);
  await search.fill('no-such-cosmic-choice-xyz');
  assert.equal(await search.getAttribute('aria-expanded'),'false');
  assert.equal(await search.locator('..').locator('[role=status]').textContent(),'No matching choices');
  assert.equal(await page.locator('#mission').inputValue(),'1');
  await search.press('Escape');
  assert.equal(await search.inputValue(),'');
  const gather=page.locator('input[data-search-for="gather-mission"]');
  await gather.fill('mission #361');await gather.press('Enter');
  assert.equal(await page.locator('#gather-mission').inputValue(),'361');
  const recipe=page.locator('input[data-search-for="recipe"]');
  const id=await page.locator('#recipe').inputValue();
  await recipe.fill('recipe #'+id);await recipe.press('Enter');
  assert.equal(await page.locator('#recipe').inputValue(),id);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});
test('V2 active-character completion filters preserve exact mission identity', {timeout:120000},async()=>{
 const {ctx,page,errors}=await open();
 try{
  await page.click('#settings-open');await page.fill('#profile-name','Search tester');await page.click('#profile-create');
  await page.waitForFunction(()=>document.getElementById('profile-select').value==='c1');
  await page.click('#settings-close');
  await page.fill('#query','mission #1');
  await page.selectOption('select[aria-label="Mission completion #1"]','gold');
  await page.waitForFunction(()=>document.getElementById('profile-count').textContent.startsWith('1 /'));
  await page.selectOption('#craft-record-filter','gold');
  assert.equal(await page.locator('#mission option').count(),2);
  assert.equal(await page.locator('#mission option').nth(1).getAttribute('value'),'1');
  await page.fill('#query','');
  assert.equal(await page.locator('#mission option').count(),2);
  await page.selectOption('#craft-record-filter','unrecorded');
  assert.equal(await page.locator('#mission option[value="1"]').count(),0);
  await page.selectOption('#craft-record-filter','');
  assert.equal(await page.locator('#mission option').count(),1241);
  assert.deepEqual(errors,[]);
 }finally{await ctx.close();}
});

test('V2 typed identities and complete catalog, supported stat gates, unknown unlocks', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  const counts=await page.evaluate(()=>{const c=[...document.querySelectorAll('#mission option')].map(o=>o.value).filter(Boolean),g=[...document.querySelectorAll('#gather-mission option')].map(o=>o.value);return [c.length,g.length,new Set([...c,...g]).size];});
  assert.deepEqual(counts,[1240,475,1699]);
  await page.fill('#query','item #48258');assert.equal(await page.locator('#recipe option[value="36165"]').count(),1);
  await page.fill('#query','recipe #36165');assert.equal(await page.locator('#recipe').inputValue(),'36165');
  await page.fill('#query','3616');assert.equal(await page.locator('#recipe option[value="36165"]').count(),1);assert.equal(await page.locator('#recipe').inputValue(),'36165');
  await page.fill('#query','recipe #3616');assert.equal(await page.locator('#recipe option').count(),0);
  await page.fill('#query','recipe #36165');
  await page.fill('#gather-query','location #5220');assert.equal(await page.locator('#gather-mission option[value="361"]').count(),1);
  await page.fill('#gather-query','mission #361');
  const search=page.locator('input[data-search-for="gather-mission"]');
  await search.fill('location #5220');const list=page.locator('#'+await search.getAttribute('aria-controls'));assert.equal(await list.locator('[role=option]').count(),1);
  await list.locator('[role=option]').tap();assert.equal(await page.inputValue('#gather-mission'),'361');
  const probe=await page.evaluate(()=>{const S=CosmicSearch,p={stats:{CRP:{level:100,craftsmanship:100,control:200}},missions:{}},m={id:1,minLevel:10,synced:false},r={level:100,reqCraftsmanship:100,reqControl:200};return [S.recordMatches('stats-met',p,m,'CRP',r),S.recordMatches('available',p,m,'CRP',r),S.recordMatches('unknown',p,m,'CRP',r),S.recordMatches('stats-low',p,m,'CRP',{...r,reqControl:201}),S.recordMatches('missing-action',p,m,'CRP',r),S.recordMatches('unknown',p,{id:2},'MIN')];});
  assert.deepEqual(probe,[true,false,true,true,false,true]);
  await page.selectOption('#craft-record-filter','available');assert.match(await page.locator('#craft-filter-note').textContent(),/do not prove availability/);
  await page.selectOption('#gather-record-filter','missing-action');assert.match(await page.locator('#gather-filter-note').textContent(),/not prerequisites/);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

 test('V2 last observed availability is separate from completion and isolated by character and job', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  await page.click('#settings-open');await page.fill('#profile-name','First observation');await page.click('#profile-create');await page.waitForFunction(()=>document.getElementById('profile-select').value==='c1');await page.click('#settings-close');
  await page.fill('#query','mission #1');const craft=page.locator('select[aria-label="Availability observation CRP #1"]');await craft.selectOption('available');await page.waitForFunction(()=>cosmicProfiles.active()?.availability['CRP:1']?.status==='available');
  assert.equal(await page.locator('select[aria-label="Mission completion #1"]').inputValue(),'unrecorded');
  await page.selectOption('#craft-record-filter','available');assert.equal(await page.locator('#mission option[value="1"]').count(),1);assert.equal(await page.locator('#mission option').count(),2);
  await page.fill('#gather-query','mission #361');const gather=page.locator('select[aria-label="Availability observation MIN #361"]');await gather.selectOption('missing-action');await page.waitForFunction(()=>cosmicProfiles.active()?.availability['MIN:361']?.status==='missing-action');
  await page.selectOption('#gather-record-filter','missing-action');assert.equal(await page.locator('#gather-mission option').count(),1);assert.equal(await page.inputValue('#gather-mission'),'361');
  await page.click('#settings-open');await page.fill('#profile-name','Second observation');await page.click('#profile-create');await page.waitForFunction(()=>document.getElementById('profile-select').value==='c2');await page.click('#settings-close');
  assert.equal(await page.locator('#mission option[value="1"]').count(),0);assert.equal(await page.locator('#gather-mission option').count(),0);
  await page.selectOption('#profile-select','c1');await page.waitForFunction(()=>cosmicProfiles.active()?.id==='c1');assert.equal(await page.locator('#mission option[value="1"]').count(),1);
  await page.selectOption('#craft-record-filter','');await craft.selectOption('unknown');await page.waitForFunction(()=>!cosmicProfiles.active()?.availability['CRP:1']);await page.selectOption('#craft-record-filter','available');assert.equal(await page.locator('#mission option[value="1"]').count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('V2 full-catalog search rendering and actual touch scrolling at 360px', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  const cdp=await ctx.newCDPSession(page);
  for(const [id,expected] of [['mission',1240],['gather-mission',475]]){
   const search=page.locator('input[data-search-for="'+id+'"]');
   const list=page.locator('#'+await search.getAttribute('aria-controls'));
   const initial=await page.inputValue('#'+id);
   await search.fill(' ');
   const native=await page.locator('#'+id+' option').evaluateAll(os=>os.filter(o=>!o.disabled&&!o.parentElement?.disabled).map(o=>({value:o.value,text:o.textContent})));
   assert.equal(native.filter(o=>o.value).length,expected);
   assert.deepEqual(await list.locator('[role=option]').allTextContents(),native.map(o=>o.text));
   const ms=await search.evaluate(el=>{
    const start=performance.now();el.dispatchEvent(new Event('input',{bubbles:true}));return performance.now()-start;
   });
   assert.ok(ms<5000,id+' full-list synchronous rendering took '+ms+'ms');
   await list.scrollIntoViewIfNeeded();
   const box=await list.boundingBox();assert.ok(box&&box.height>=160);
   const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height-25);
   assert.ok(x>0&&x<360&&y<800&&y-150>0);
   assert.ok(await list.evaluate(e=>e.scrollHeight>e.clientHeight&&e.scrollTop===0));
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let i=1;i<=10;i++){
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-15*i}]});
    await new Promise(resolve=>setTimeout(resolve,20));
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await list.evaluate(e=>new Promise((resolve,reject)=>{
    const until=performance.now()+3000;
    function check(){if(e.scrollTop>20)resolve();else if(performance.now()>until)reject(Error('Touch gesture did not scroll the results'));else requestAnimationFrame(check);}
    check();
   }));
   const scroll=await list.evaluate(e=>e.scrollTop);
   assert.equal(await page.inputValue('#'+id),initial,'Touch scrolling must not select a mission');
   console.log(JSON.stringify({selector:id,choices:native.length,renderMs:ms,touchScrollPx:scroll}));
   await search.press('Escape');assert.equal(await search.getAttribute('aria-expanded'),'false');
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('V2 centralized effective stats, bulk editing, and selected-character copy', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  page.on('dialog',d=>d.accept());
  await page.click('#settings-open');await page.fill('#profile-name','Stats source');await page.click('#profile-create');await page.waitForFunction(()=>cosmicProfiles.active()?.id==='c1');
  await page.locator('#central-stats summary').click();
  for(const [k,v] of Object.entries({level:100,craftsmanship:5100,control:4900,cp:620}))await page.fill('#central-'+k,String(v));
  await page.check('#central-manipulation');await page.check('#central-targets input[value="BSM"]');await page.click('#central-save');
  await page.waitForFunction(()=>cosmicProfiles.active()?.stats.BSM?.cp===620);
  await page.selectOption('#central-job','FSH');
  for(const [k,v] of Object.entries({level:100,gathering:5200,perception:5100,gp:930}))await page.fill('#central-'+k,String(v));
  await page.click('#central-save');await page.waitForFunction(()=>cosmicProfiles.active()?.stats.FSH?.gp===930);
  await page.fill('#profile-name','Stats target');await page.click('#profile-create');await page.waitForFunction(()=>cosmicProfiles.active()?.id==='c2');
  await page.locator('#central-copy-section summary').click();await page.selectOption('#central-source','c1');
  await page.check('#central-copy-jobs input[value="CRP"]');await page.check('#central-copy-jobs input[value="FSH"]');await page.click('#central-copy');
  await page.waitForFunction(()=>cosmicProfiles.active()?.stats.FSH?.gp===930);
  assert.deepEqual(await page.evaluate(()=>Object.keys(cosmicProfiles.active().stats).sort()),['CRP','FSH']);
  await page.click('#settings-close');await page.fill('#query','mission #1');
  assert.equal(await page.inputValue('#cp'),'620');
  await page.fill('#query','');await page.fill('#gather-query','mission #361');
  assert.match(await page.locator('#gather-saved-stats').textContent(),/No saved effective MIN stats/);
  await page.click('#settings-open');await page.selectOption('#central-job','CRP');await page.fill('#central-cp','660');await page.click('#central-save');
  await page.waitForFunction(()=>cosmicProfiles.active()?.stats.CRP?.cp===660);await page.click('#settings-close');
  await page.fill('#query','mission #1');assert.equal(await page.inputValue('#cp'),'660');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('V2 legacy overflow archive and restore preserves identity and records', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  page.on('dialog',d=>d.accept());
  const legacy={app:'eveniunt-cosmic-companion',version:3,active:'c9',characters:Array.from({length:9},(_,i)=>({id:'c'+(i+1),name:'Legacy '+(i+1),stats:{MIN:{level:100,gathering:5000+i,perception:4800,gp:900}},missions:{'496':{medal:'gold'}},relic:{MIN:{stage:i,data:Array(7).fill(null)}},availability:{}}))};
  await page.evaluate(raw=>localStorage.setItem(CosmicProfiles.KEY,raw),JSON.stringify(legacy));await page.reload();
  await page.waitForFunction(()=>cosmicProfiles.active()?.id==='c9');
  await page.click('#settings-open');
  assert.match(await page.locator('#profile-roster-count').textContent(),/8 \/ 8 active · 1 archived/);
  assert.equal(await page.locator('#profile-create').isDisabled(),true);
  assert.equal(await page.locator('#profile-select option[value="c8"]').count(),0);
  await page.selectOption('#profile-archived','c8');assert.equal(await page.locator('#profile-restore').isDisabled(),true);
  await page.click('#profile-archive');await page.waitForFunction(()=>cosmicProfiles.active()?.id==='c1');
  await page.selectOption('#profile-archived','c8');await page.click('#profile-restore');await page.waitForFunction(()=>cosmicProfiles.active()?.id==='c8');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem(CosmicProfiles.KEY)));
  assert.equal(saved.version,5);assert.deepEqual(saved.characters,legacy.characters.map(p=>({...p,contexts:{},lodestone:null})));assert.deepEqual(saved.archived,['c9']);
  assert.equal(await page.locator('#profile-select option[value="c9"]').count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('V2 manual search, context, explicit Atelier import and Lodestone reference', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  page.on('dialog',d=>d.accept());
  await page.click('#settings-open');await page.fill('#profile-name','Cosmic target');await page.click('#profile-create');await page.waitForFunction(()=>cosmicProfiles.active()?.id==='c1');
  await page.locator('#stat-context summary').click();await page.fill('#context-equipped-cp','580');await page.fill('#context-food','Observed food');await page.selectOption('#context-basis','buffed');await page.click('#context-save');
  await page.waitForFunction(()=>cosmicProfiles.active()?.contexts.CRP?.equipped.cp===580);assert.deepEqual(await page.evaluate(()=>cosmicProfiles.active().stats),{});
  await page.locator('summary').filter({hasText:'Optional Lodestone identity reference'}).click();await page.fill('#profile-lodestone','12345678');await page.click('#profile-lodestone-save');await page.waitForFunction(()=>cosmicProfiles.active()?.lodestone==='12345678');assert.match(await page.locator('#profile-lodestone-link').getAttribute('href'),/\/12345678\/$/);
  await page.locator('#atelier-import-section summary').click();
  const backup={app:'eveniunt-command-center',kind:'backup',v:1,save:{chars:[{id:'c2',name:'Atelier source'}],modules:{atelier:{v:1,chars:{c2:{stats:{j0:{level:100,craftsmanship:5000,control:4800,cp:570,manipulation:true,heartAndSoul:false,quickInnovation:false}},food:{id:42,hq:true},potion:null,cosmicTool:true}}}}}};
  await page.fill('#atelier-backup',JSON.stringify(backup));await page.click('#atelier-validate');await page.selectOption('#atelier-source','c2');await page.check('#atelier-jobs input[value="CRP"]');await page.click('#atelier-apply');
  await page.waitForFunction(()=>cosmicProfiles.active()?.stats.CRP?.cp===570);assert.equal(await page.evaluate(()=>cosmicProfiles.active().stats.CRP.cosmicTool),false);assert.equal(await page.evaluate(()=>cosmicProfiles.active().lodestone),'12345678');
  await page.locator('#manual-section summary').click();await page.fill('#manual-query','backup migration');assert.equal(await page.locator('[data-manual-topic]:visible').count(),1);await page.fill('#manual-query','unfindableqzx');assert.equal(await page.locator('[data-manual-topic]:visible').count(),0);assert.match(await page.locator('#manual-result').textContent(),/No manual topics/);await page.fill('#manual-query','');assert.equal(await page.locator('[data-manual-topic]:visible').count(),11);
  await page.click('#settings-close');await page.fill('#query','mission #1');assert.equal(await page.inputValue('#cp'),'570');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('V2 Atelier file reads cannot replace newer pasted or selected backup', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  await page.click('#settings-open');await page.locator('#atelier-import-section summary').click();
  const result=await page.evaluate(async()=>{
   const input=document.getElementById('atelier-file'),textarea=document.getElementById('atelier-backup'),validate=document.getElementById('atelier-validate'),source=document.getElementById('atelier-source');
   const make=(id,name)=>JSON.stringify({app:'eveniunt-command-center',kind:'backup',v:1,save:{chars:[{id,name}],modules:{atelier:{v:1,chars:{[id]:{stats:{j0:{level:100,craftsmanship:5000,control:4800,cp:570,manipulation:true,heartAndSoul:false,quickInnovation:false}},food:null,potion:null,cosmicTool:false}}}}}});
   const start=()=>{let resolve;const f={size:100,text:()=>new Promise(r=>{resolve=r;})};Object.defineProperty(input,'files',{configurable:true,value:[f]});const done=input.onchange();delete input.files;return {resolve,done};};
   const stale=make('c1','Old'),fresh=make('c2','New');
   const first=start();textarea.value=fresh;textarea.dispatchEvent(new Event('input',{bubbles:true}));validate.click();first.resolve(stale);await first.done;
   const paste=[textarea.value===fresh,[...source.options].map(o=>o.value)];
   const second=start(),third=start();third.resolve(fresh);await third.done;second.resolve(stale);await second.done;
   const file=[textarea.value===fresh,[...source.options].map(o=>o.value)];
   const fourth=start();textarea.value=fresh;validate.click();fourth.resolve(stale);await fourth.done;
   const explicit=[textarea.value===fresh,[...source.options].map(o=>o.value)];
   return {paste,file,explicit};
  });
  assert.deepEqual(result,{paste:[true,['','c2']],file:[true,['','c2']],explicit:[true,['','c2']]});
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('V2 confirmed Atelier import retains original bytes while write lock is delayed', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  page.on('dialog',d=>d.accept());
  await page.click('#settings-open');await page.fill('#profile-name','Confirmed target');await page.click('#profile-create');
  await page.waitForFunction(()=>cosmicProfiles.active()?.id==='c1');
  await page.locator('#atelier-import-section summary').click();
  const result=await page.evaluate(async()=>{
   const $=id=>document.getElementById(id), textarea=$('atelier-backup'), source=$('atelier-source');
   const make=cp=>JSON.stringify({app:'eveniunt-command-center',kind:'backup',v:1,save:{chars:[{id:'c2',name:'Source'}],modules:{atelier:{v:1,chars:{c2:{stats:{j0:{level:100,craftsmanship:5000,control:4800,cp,manipulation:true,heartAndSoul:false,quickInnovation:false}},food:null,potion:null,cosmicTool:false}}}}}});
   const select=raw=>{textarea.value=raw;textarea.dispatchEvent(new Event('input',{bubbles:true}));$('atelier-validate').click();source.value='c2';source.dispatchEvent(new Event('change',{bubbles:true}));$('atelier-jobs').querySelector('input[value="CRP"]').checked=true;};
   const original=Object.getOwnPropertyDescriptor(navigator,'locks'),oldConfirm=window.confirm;
   let release,requested=0,confirmed='';
   Object.defineProperty(navigator,'locks',{configurable:true,value:{request(key,options,callback){requested++;return new Promise((resolve,reject)=>{release=()=>{try{resolve(callback({name:key}));}catch(e){reject(e);}};});}}});
   window.confirm=message=>{confirmed=message;return true;};
   const before=make(570),replacement=make(690);
   try{
    select(before);
    const pending=$('atelier-apply').onclick();
    if(!release||requested!==1)throw Error('Confirmed import did not enter delayed lock');
    select(replacement);
    const notYetSaved=cosmicProfiles.active().stats.CRP===undefined;
    release();await pending;
    return {requested,confirmed,notYetSaved,cp:cosmicProfiles.active().stats.CRP?.cp,active:cosmicProfiles.active().id,raw:textarea.value,expected:replacement};
   }finally{
    window.confirm=oldConfirm;if(original)Object.defineProperty(navigator,'locks',original);else delete navigator.locks;
   }
  });
  assert.equal(result.requested,1);assert.match(result.confirmed,/Source \(c2\).*Confirmed target \(c1\)/);
  assert.equal(result.notYetSaved,true);assert.equal(result.cp,570);assert.equal(result.active,'c1');assert.equal(result.raw,result.expected);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});


test('V2 patch provenance is visible offline and does not claim gameplay verification', {timeout:120000},async()=>{
 const {ctx,page,errors,external}=await open(360);
 try{
  const note=page.locator('#patch-source-status');await note.locator('..').locator('summary').click();
  assert.equal(await note.isVisible(),true);assert.match(await note.textContent(),/Data source 7\.57h1; reviewed against 7\.58h1/);assert.match(await note.textContent(),/92 of 94 selected sheets unchanged/);assert.match(await note.textContent(),/not current gameplay validation/);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('Relic tool guidance follows job without changing the crafting option',async()=>{
 const {ctx,page,errors,external}=await open();
 try{
  const before=await page.isChecked('#cosmicTool');
  for(const [job,expected] of [['FSH','half GP'],['MIN','Intuition'],['BTN','Intuition'],['CUL','×1.75'],['CRP','×1.75']]){
   await page.locator('#relic-job').evaluate((el,j)=>{el.value=j;el.dispatchEvent(new Event('change'));},job);
   const note=await page.textContent('#relic-effect');
   assert.ok(note.startsWith(job+' · ')&&note.includes(expected));
   assert.equal(await page.isChecked('#cosmicTool'),before);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await ctx.close();}
});

test('M5 fixed character benchmarks across four destinations and three recipe classes',{timeout:900000},async()=>{
  const bench=require('./character-benchmarks');
  const gathered=bench.gather(require('../src/gathering'),require('../data/gathering.json').missions,require('../data/fisher.json'));
  assert.equal(gathered.length,24);
  for(const r of gathered){
    if(r.id===468){
      assert.deepEqual([r.ordinary.fewest,r.ordinary.most,r.large.fewest,r.large.most],[12,113,3,3]);
    }else{
      assert.ok(r.cost+100<=r.gp);
      if(r.job==='FSH'){
        assert.equal(r.action,r.gp===500?'Double Hook':'Triple Hook');
        assert.equal(r.gainOverUnbuffed,(r.id===1328?500:50)*(r.gp===500?1:2));
      }else assert.equal(r.remaining,r.gp===500?1:0);
    }
    console.log('M5 gather',JSON.stringify(r));
  }
  const {ctx,page,errors,external}=await open();
  try{
    const results=await page.evaluate(bench.craft);
    assert.equal(results.length,6);
    for(const r of results)console.log('M5 craft',JSON.stringify(r));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await ctx.close();}
});

test('M6 hosted roster, guarded transfer, recovery and offline launch',{timeout:90000},()=>require('./hosted')(browser));
