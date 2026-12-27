const {chromium}=require('playwright'),assert=require('node:assert/strict'),url=require('node:url').pathToFileURL(__dirname+'/Eveniunt-V3.html').href;
(async()=>{
const browser=await chromium.launch(process.env.BIN?{executablePath:process.env.BIN}:{});
try{
console.log(browser.version());
for(const [width,height] of [[1366,768],[360,800],[390,844],[1920,1080]]){
 const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:width<1051,isMobile:width<1051});
 const errors=[];p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});p.on('pageerror',e=>{console.error(e);errors.push(e.message)});p.setDefaultTimeout(15000);
 const click=t=>p.getByText(t,{exact:true}).first().click(),fill=(k,v)=>p.fill('#'+k,String(v)),body=()=>p.innerText('main');
 async function check(){assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());assert.deepEqual(errors,[])}
 async function go(t){if(width<1051)await p.click('.mobile');let anchor=p.locator('nav').getByText(t,{exact:true});if(width<1051)await anchor.tap();else await anchor.click();await p.waitForFunction(t=>document.title.startsWith(t),t);await check()}
 async function shot(n){if(process.env.BIN)await p.screenshot({path:n+width+'.png'})}
 await p.goto(url+'#/crafting/miracle-601');await p.waitForSelector('.conditions');assert.match(await body(),/Demo stats/);await shot('Miracle');assert.equal(await p.locator('.conditions button').count(),6);await p.click('.effect');assert.match(await p.innerText('.conditions'),/Normal/);await p.click('.effect');assert.match(await p.innerText('.conditions'),/Pliant/);await click('Normal macro');assert.match(await body(),/Simulated completion/);await p.goto(url+'#/home');await p.waitForSelector('.hero');await check();await shot('Home');if(width>=1051)assert(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight));assert.equal(await p.locator('.activityLink:visible').count(),width<1051?5:0);await click('Skip setup');if(width<1051){await p.locator('.activityLink').filter({hasText:'Fishing'}).tap();await p.waitForSelector('#q')}else await go('Fishing');await fill('q','968');await p.click('.result');await click('Create character');await p.waitForSelector('#newName');await p.goBack();await p.waitForSelector('#guide h2');await p.reload();assert.match(await body(),/Missing FSH/);await click('Create character');
 async function create(n){await fill('newName',n);await p.locator('form button').first().click();await check()}
 await create('Demo A');for(let [i,v] of [100,4800,4700,920].entries())await fill('FSH'+i,v);
 const hit=async selector=>width<1051?p.tap(selector):p.click(selector)
 await hit('[data-copy=FSH]');assert.equal(await p.inputValue('#MIN3'),'920');assert.equal(await p.inputValue('#BTN1'),'4800')
 for(let [i,v] of [100,5200,4900,650].entries())await fill('CRP'+i,v)
 await hit('[data-copy=CRP]');assert.equal(await p.inputValue('#WVR3'),'650');await fill('BSM3',700)
 await hit('.save button');await check();await p.reload();assert.equal(await p.inputValue('#BSM3'),'700')
 await go('Readme');await shot('Readme');assert.match(await body(),/Before you leave camp/)
 async function choose(id){await fill('q','');assert.equal(await p.locator('.result').count(),0);assert.equal(await p.locator('#guide table').count(),0);await fill('q',id);await hit('.result');await check()}
 await go('Fishing');await choose(968);await shot('Fish')
 assert.equal(await p.locator('tbody tr').count(),3);assert.equal(await p.locator('#guide input').count(),0)
 await p.locator('[data-col=normal]').press('Enter');await p.locator('[data-col=normal]').press('Space')
 assert.match(await p.locator('tbody tr').first().innerText(),/Lehr Salamander/)
 await p.selectOption('#filter','Gold targets only');assert.equal(await p.locator('tbody tr').count(),2)
 await hit('#chum');assert.match(await p.innerText('tbody'),/5\.4.*10\.2/);await hit('#chum');await p.click('.fishmac summary');assert.match(await p.locator('pre').first().innerText(),/Cast.*wait/);await check()
 await p.selectOption('#world','0');await choose(484);await shot('Chain');assert.match(await body(),/Moongate Cod/)
 await hit('#q');assert.match(await p.inputValue('#q'),/484/);await p.keyboard.type('451');assert.equal(await p.inputValue('#q'),'451');await hit('.result');assert.equal(await p.getAttribute('#chum','aria-pressed'),'true');await p.selectOption('#world','1');await go('Mining');await choose(884);assert.match(await body(),/34 total/);await go('Botany');await choose(926);await choose(938);await shot('Nodes');assert.equal(await p.locator('.gline img').count(),7);assert.match(await body(),/Hi-Cordial/);await p.evaluate(()=>scrollTo(0,9999));assert.equal(await p.locator('.mast').evaluate(el=>el.getBoundingClientRect().top),0);await choose(964);assert.match(await body(),/Ventweed Root/);await check()
 if(width<1051){
  await p.tap('.mobile')
  const groups=await p.locator('nav.open').evaluate(nav=>{
   const groups={};let section
   for(const el of nav.children){
    if(el.matches('strong'))section=groups[el.textContent]=[]
    if(el.matches('a'))section.push(el.textContent.trim())
   }
   return groups
  })
  assert.deepEqual(groups.Fieldwork,['Mining','Botany','Fishing'])
  assert.equal(groups.Manage[0],'Relic Tools')
  await p.tap('nav.open .dismiss')
 }
 await go('Relic Tools');await p.selectOption('#selectFSH','5');assert.equal(await p.locator('#stagesFSH [aria-pressed=true]').count(),5);await p.reload();assert.equal(await p.inputValue('#selectFSH'),'5');await p.selectOption('#planetFSH','2');await p.selectOption('#selectFSH','15');assert.equal(await p.locator('#stagesFSH [aria-pressed=true]').count(),15)
 await go('Crafting');await shot('CraftLanding');await hit('.examples button:first-child');await p.waitForSelector('.conditions');assert.match(await body(),/Phaenna Glass/);assert.doesNotMatch(await body(),/Demo stats/);await choose(587);await click('Generate rotation');await p.waitForSelector('pre');for(let part of await p.locator('pre').allTextContents()){assert.match(part,/^\/macrolock/);assert.match(part,/\/echo (Macro|Craft) finished \(\d+\/\d+\) <se\.\d+>$/);assert(part.split('\n').length<=15)}await shot('Craft');await check()
 assert.equal(await p.locator('.steps img').count(),14);await go('Settings');await p.check('[data-option=intro]');await p.check('[data-option=notify]');await p.fill('[data-option=extra]','1');await p.locator('[data-option=extra]').blur();await go('Crafting');await click('Generate rotation');assert.match(await p.locator('pre').first().innerText(),/macrolock/);assert.equal(await p.locator('pre').count(),2)
 await choose(601);await click('Normal macro');assert.match(await body(),/Simulated completion/);await click('Material Miracle');await p.waitForSelector('.conditions');assert.equal(await p.locator('[role=meter]').count(),4);await choose(617);await click('Material Miracle');await hit('[data-condition="1"]');assert.match(await body(),/Step 2 · Good/);await choose(616);await p.selectOption('#recipe','37048');await click('Generate rotation');await p.waitForSelector('pre');await p.selectOption('#recipe','37047');await p.waitForSelector('.nextaction img');await choose(610);await shot('Expert');let names=await p.locator('.others b').allTextContents();assert.deepEqual(names,[...names].sort((x,y)=>x.localeCompare(y,'en')));await p.waitForSelector('.nextaction img');assert.match(await p.innerText('.nextaction'),/Reflect/);await hit('[data-condition="1"]');assert.match(await body(),/Step 2 · Good/);await p.evaluate(()=>{for(let i=0;i<5;i++){advance(0);if(expert.action?.key==='Observe')throw Error('Observe loop')}for(let i=0;i<5;i++)expert.state=expert.history.pop();showExpert()});await click('Undo step');assert.match(await body(),/Step 1 · Normal/);await check()
 await go('Settings');const styles=await p.locator('#styleChoice option').allTextContents();assert.equal(styles.length,21);assert.deepEqual(styles,[...styles].sort((a,b)=>a.localeCompare(b,'en')))
 await hit('.picker:first-child summary');await shot('Palette');assert.equal(await p.locator('.picker:first-child button i').count(),84);await hit('.picker:first-child button:nth-child(2)');await hit('.picker:last-child summary');await hit('.picker:last-child button:first-child');await click('Cancel');assert.equal(await p.inputValue('#styleChoice'),'0');await p.evaluate(()=>{for(let i=0;i<21;i++)for(let mode of ['Light','Dark']){look(i,mode);if(document.documentElement.scrollWidth>innerWidth||document.querySelectorAll('#palettes .swatches').length!==25)throw Error('Palette '+i+mode)}look(2,'Light')});await click('Apply');await p.reload();assert.equal(await p.inputValue('#styleChoice'),'2')
 await go('Characters');await create('Demo B');await go('Crafting');await choose(587);assert.match(await body(),/Missing BSM/);await go('Help');await check()
 if(width===360||width===1366)console.log(await p.evaluate(async()=>{
 s.id=s.profiles[0].id;let counts=[0,0,0,0,0],rows=0,macros=0
 for(let j of [3,4,5,1])for(let w=0;w<4;w++){
 s.world=w;history.replaceState(null,'',url(j));draw()
 for(let m of items){
 pick(m[2]);counts[m[8]?1:m[7]?1:j-1]++
 if(j>=3){
 if(j===5&&[...document.querySelectorAll('tbody td[data-label="Bait / mooch"]')].some(d=>!d.querySelector('.gameItem')&&!/unknown|unverified/i.test(d.innerText)))throw Error('Individual bait '+m[2])
 if(!$('#quick li')||!$('tbody tr')||$('#guide input')||$('.scrollbox').scrollWidth>$('.scrollbox').clientWidth+1)throw Error('layout '+m[2])
 if([...document.querySelectorAll('tbody tr')].some(row=>!row.querySelector('.itemName .gameItem')))throw Error('Item art '+m[2])
 if(j===5&&!$('.baitbar .gameItem,.location .gameItem'))throw Error('Bait art '+m[2])
 if(j===5){let original=chum;$('#chum').click();if($('#chum').getAttribute('aria-pressed')===String(original))throw Error('Chum');$('#chum').click();rows+=document.querySelectorAll('tbody tr').length;for(let pre of document.querySelectorAll('pre')){macros++;if(pre.textContent.split('\n').length>15||/wait\.0>/.test(pre.textContent))throw Error('macro '+m[2])}}
 }else if(!m[7]){sample();if(!$('.steps img'))throw Error('rotation '+m[2])}
 else if(!$('.nextaction img'))throw Error('expert '+m[2])
 if(m[8])for(let id of m[8]){run.recipe=id;results();if(!m[7]){sample();if(!$('.steps img'))throw Error('normal '+id)}else if(!$('.nextaction img'))throw Error('expert '+id)}
 if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+m[2])
 }
 }
 if(rows!==738||counts.join()!=='34,56,18,18,157')throw Error(counts+' '+rows)
 return {counts,rows,macros}
 }))
 await check();await p.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
