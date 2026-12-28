const {chromium}=require('playwright'),assert=require('node:assert/strict'),url=require('node:url').pathToFileURL(__dirname+'/Eveniunt-V3.html').href;
(async()=>{
const browser=await chromium.launch(process.env.BIN?{executablePath:process.env.BIN}:{});
try{
console.log(browser.version());
const fs=require('node:fs'),bytes=fs.readFileSync(__dirname+'/Eveniunt-V3.html')
console.log('V3 HTML',bytes.length,require('node:crypto').createHash('sha256').update(bytes).digest('hex'),process.env.GITHUB_SHA)
if(process.env.GITHUB_ACTIONS&&fs.existsSync(__dirname+'/../evidence'))fs.writeFileSync(__dirname+'/../evidence/Eveniunt-V3.html',bytes);
for(const [width,height] of [[1366,768],[360,800],[390,844],[1920,1080]]){
 await milestone(browser,url,width,height)
 const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:width<1051,isMobile:width<1051});
 const errors=[];p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});p.on('pageerror',e=>{console.error(e);errors.push(e.message)});p.setDefaultTimeout(15000);
 const click=t=>p.getByText(t,{exact:true}).first().click(),fill=(k,v)=>p.fill('#'+k,String(v)),body=()=>p.innerText('main');
 async function flushed(){await p.evaluate(async()=>{await queue;if(pending||fail.startsWith('Not saved'))throw Error('Save rejected: '+fail);if(encode(s)!==localStorage.getItem(key))throw Error('Mismatch after save '+location.hash)})}
 async function check(){assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());assert.deepEqual(errors,[])}
 async function go(t){if(width<1051)await p.click('.mobile');let anchor=p.locator('nav').getByText(t,{exact:true});if(width<1051)await anchor.tap();else await anchor.click();await p.waitForFunction(t=>document.title.startsWith(t),t);await check()}
 async function shot(n){if(process.env.BIN)await p.screenshot({path:n+width+'.png'})}
 await p.goto(url+'#/crafting/miracle-601');await p.waitForSelector('.conditions');assert.match(await body(),/Demo stats/);await shot('Miracle');assert.equal(await p.locator('.conditions button').count(),6);await p.click('.effect');assert.match(await p.innerText('.conditions'),/Normal/);await p.click('.effect');assert.match(await p.innerText('.conditions'),/Pliant/);await click('Normal macro');assert.match(await body(),/Simulated completion/);await p.goto(url+'#/home');await p.waitForSelector('.hero');await check();await shot('Home');if(width>=1051)assert(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight));assert.equal(await p.locator('.activityLink:visible').count(),width<1051?5:0);await click('Skip setup');if(width<1051){await p.locator('.activityLink').filter({hasText:'Fishing'}).tap();await p.waitForSelector('#q')}else await go('Fishing');await fill('q','968');await p.click('.result');await click('Create character');await p.waitForSelector('#newName');await p.goBack();await p.waitForSelector('#guide h2');await flushed();await p.reload();assert.match(await body(),/Missing FSH/);await click('Create character');
 async function create(n){await p.waitForSelector('#roster summary');if(!await p.locator('#roster').evaluate(el=>el.open))await p.click('#roster summary');await p.waitForSelector('#newName');await fill('newName',n);await p.locator('form button').first().click();await check()}
 await create('Demo A');for(let [i,v] of [100,4800,4700,920].entries())await fill('FSH'+i,v);
 const hit=async selector=>width<1051?p.tap(selector):p.click(selector)
 await hit('[data-copy=FSH]');assert.equal(await p.inputValue('#MIN3'),'920');assert.equal(await p.inputValue('#BTN1'),'4800')
 for(let [i,v] of [100,5200,4900,650].entries())await fill('CRP'+i,v)
 await hit('[data-copy=CRP]');assert.equal(await p.inputValue('#WVR3'),'650');await fill('BSM3',700)
 await hit('.save button');await check();await flushed();await p.reload();assert.equal(await p.inputValue('#BSM3'),'700')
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
 await go('Relic Tools');await p.selectOption('#selectFSH','5');assert.equal(await p.locator('#stagesFSH [aria-pressed=true]').count(),5);await flushed();await p.reload();assert.equal(await p.inputValue('#selectFSH'),'5');await p.selectOption('#planetFSH','2');await p.selectOption('#selectFSH','15');assert.equal(await p.locator('#stagesFSH [aria-pressed=true]').count(),15)
 await go('Crafting');await shot('CraftLanding');await hit('.examples button:first-child');await p.waitForSelector('.conditions');assert.match(await body(),/Phaenna Glass/);assert.doesNotMatch(await body(),/Demo stats/);await choose(587);await click('Generate rotation');await p.waitForSelector('pre');for(let part of await p.locator('pre').allTextContents()){assert.match(part,/^\/macrolock/);assert.match(part,/\/echo (Macro|Craft) finished \(\d+\/\d+\) <se\.\d+>$/);assert(part.split('\n').length<=15)}await shot('Craft');await check()
 assert.equal(await p.locator('.steps img').count(),14);await go('Settings');await p.check('[data-option=intro]');await p.check('[data-option=notify]');await p.fill('[data-option=extra]','1');await p.locator('[data-option=extra]').blur();await go('Crafting');await click('Generate rotation');assert.match(await p.locator('pre').first().innerText(),/macrolock/);assert.equal(await p.locator('pre').count(),2)
 await choose(601);await click('Normal macro');assert.match(await body(),/Simulated completion/);await click('Material Miracle');await p.waitForSelector('.conditions');assert.equal(await p.locator('[role=meter]').count(),4);await choose(617);await click('Material Miracle');await hit('[data-condition="1"]');assert.match(await body(),/Step 2 · Good/);await choose(616);await p.selectOption('#recipe','37048');await click('Generate rotation');await p.waitForSelector('pre');await p.selectOption('#recipe','37047');await p.waitForSelector('.nextaction img');await choose(610);await shot('Expert');let names=await p.locator('.others b').allTextContents();assert.deepEqual(names,[...names].sort((x,y)=>x.localeCompare(y,'en')));await p.waitForSelector('.nextaction img');assert.match(await p.innerText('.nextaction'),/Reflect/);await hit('[data-condition="1"]');assert.match(await body(),/Step 2 · Good/);await p.evaluate(()=>{for(let i=0;i<5;i++){advance(0);if(expert.action?.key==='Observe')throw Error('Observe loop')}for(let i=0;i<5;i++)expert.state=expert.history.pop();showExpert()});await click('Undo step');assert.match(await body(),/Step 1 · Normal/);await check()
 await go('Settings');const styles=await p.locator('#styleChoice option').allTextContents();assert.equal(styles.length,21);assert.deepEqual(styles,[...styles].sort((a,b)=>a.localeCompare(b,'en')))
 await hit('.picker:first-child summary');await shot('Palette');assert.equal(await p.locator('.picker:first-child button i').count(),84);await hit('.picker:first-child button:nth-child(2)');await hit('.picker:last-child summary');await hit('.picker:last-child button:first-child');await click('Cancel');assert.equal(await p.inputValue('#styleChoice'),'0');await p.evaluate(()=>{for(let i=0;i<21;i++)for(let mode of ['Light','Dark']){look(i,mode);if(document.documentElement.scrollWidth>innerWidth||document.querySelectorAll('#palettes .swatches').length!==25)throw Error('Palette '+i+mode)}look(2,'Light')});await click('Apply');await flushed();assert.equal(await p.innerText('#msg'),'Appearance saved');assert.equal(await p.evaluate(()=>decode(localStorage.getItem(key)).theme),2);await p.reload();assert.equal(await p.inputValue('#styleChoice'),'2')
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

function fixtures(){
const ok=(v,label)=>{if(!v)throw Error(label)}
const refuses=(f,label)=>{try{f()}catch{return}throw Error(label)}
let count=0
for(let version=1;version<=5;version++){
 let p={id:'c1',name:'Synthetic',stats:{FSH:{level:100,gathering:4100,perception:4300,gp:900},CRP:{level:100,craftsmanship:4500,control:4900,cp:630,manipulation:true,quickInnovation:false,heartAndSoul:true,cosmicTool:false}},missions:{},relic:{}}
 if(version>=2)p.relic.CRP={stage:19,data:Array(7).fill(null)}
 if(version>=3)p.availability={}
 if(version>=5)Object.assign(p,{contexts:{},lodestone:'12345'})
 let x={app:'eveniunt-cosmic-companion',version,active:'c1',characters:[p]}
 if(version>=4){x.archived=['c2'];x.characters.push({...p,name:'Archived',id:'c2',...(version===5?{lodestone:'54321'}:{})})}
 let b=decode(JSON.stringify(x),true),a=b.profiles[0]
 ok(b.id==='c1'&&a.stats.FSH[3]==='900'&&a.flags.CRP.manipulation&&JSON.stringify(decode(encode(b)))===JSON.stringify(b),'roundtrip '+version)
 if(version>=2)ok(a.toolStage.CRP===20,'tool index')
 if(version>=4)ok(b.profiles[1].archived,'archive')
 count++
}
let trial={id:123,theme:0,world:1,guest:{stats:{},runs:{},relic:{}},profiles:[{id:123,name:'Test',stats:{},runs:{},relic:{}}]}
ok(decode(JSON.stringify(trial),true).id===123,'trial')
let b=encode(trial)
for(let bad of ['{',b.slice(0,-1),b.replace('Test','Best'),b.replace('"version":1','"version":2')])refuses(()=>decode(bad),'invalid import')
for(let change of [x=>x.id=45,x=>x.profiles.push(x.profiles[0]),x=>x.profiles[0].stats.FSH=['101','1','1','1'],x=>x.profiles[0].id='<bad>',x=>x.world=99,x=>x.profiles[0].archived=true]){
 let a=decode(b);change(a);refuses(()=>encode(a),'invalid profile')
}
return count
}
async function milestone(browser,url,width,height){
 const ctx=await browser.newContext({offline:true,viewport:{width,height},hasTouch:width<1000})
 try{
 let p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept())
 p.setDefaultTimeout(6000)
 const settled=()=>p.evaluate(async()=>{await queue;if(fail.startsWith('Not saved'))throw Error(fail)})
 await p.goto(url+'#/fishing/1/968');await p.waitForSelector('#guide h2');await settled()
 assert.equal(await p.evaluate(()=>run.id),968)
 await p.goto(url+'#/characters');await p.waitForSelector('#newName')
 assert.equal(await p.evaluate(fixtures),5)
 async function create(i){await p.waitForSelector('#roster summary');if(!await p.locator('#roster').evaluate(el=>el.open))await p.click('#roster summary');await p.waitForSelector('#newName');await p.fill('#newName','Test '+i);await p.click('form button');await settled()}
 await create(1)
 await p.evaluate(async()=>{await new Promise(ready=>navigator.locks.request(key,()=>new Promise(()=>ready())));s.reduce=true;save()})
 await p.reload();await settled();assert.equal(await p.evaluate(()=>s.reduce),true)
 await p.waitForSelector('#sheet');await p.reload();await p.waitForSelector('#sheet')
 assert.equal(await p.locator('#sheet fieldset').count(),11)
 const layout=await p.evaluate(()=>{
   const rect=el=>{let b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round)}
   const fields=[...document.querySelectorAll('.statfields input')]
   if(fields.length!==44||fields.some(el=>{let [x,y,w,h]=rect(el);return x<0||x+w>innerWidth+1||w<42||h<20}))throw Error('Stat field geometry')
   let [x,y,w,h]=rect(document.querySelector('.save'))
   if(y<0||y+h>innerHeight+2||h>innerHeight*.32)throw Error('Sticky save panel '+[x,y,w,h])
   return {inputs:fields.length,first:rect(fields[0]),last:rect(fields.at(-1)),save:[x,y,w,h],width:innerWidth,height:innerHeight}
 })
 console.log('Rendered profile',JSON.stringify(layout));assert(layout.first[1]+layout.first[3]<=layout.save[1])
 await p.selectOption('#jobJump','WVR');assert.equal(await p.evaluate(()=>document.activeElement.id),'WVR0')
 await p.click('#identity summary');await p.fill('#editName','Discard me')
 p.removeAllListeners('dialog');p.once('dialog',d=>d.dismiss())
 await p.selectOption('#profile','0');assert.equal(await p.inputValue('#editName'),'Discard me')
 p.on('dialog',d=>d.accept());await p.getByText('Cancel edits',{exact:true}).click()
 assert.equal(await p.inputValue('#editName'),'Test 1')
 await p.click('#identity summary');await p.fill('#editName','One');await p.fill('#lodestone','https://na.finalfantasyxiv.com/lodestone/character/12345/')
 for(let [i,v] of [100,4500,4400,600].entries())await p.fill('#CRP'+i,String(v))
 await p.locator('#rowCRP summary').click();await p.check('#CRP_specialist');await p.check('#CRP_manipulation')
 await p.click('.save button');await settled()
 await p.fill('#CRP0','101');await p.click('.save button');assert(await p.locator('#CRP0:invalid').count());await p.getByText('Cancel edits',{exact:true}).click()
 await create(2)
 await p.getByText('Copy from another character or job',{exact:true}).click()
 await p.selectOption('#fromProfile',{index:0});await p.check('#targets [value=BSM]');await p.getByText('Preview selected jobs').click()
 assert.equal(await p.inputValue('#BSM3'),'600');await p.click('.save button');await settled()
 assert(await p.evaluate(()=>!who.flags.BSM.specialist&&s.profiles[0].flags.CRP.specialist&&s.profiles[0].lodestone==='12345'))
 for(let i=3;i<=8;i++)await create(i)
 assert(await p.locator('form button').first().isDisabled())
 await p.getByText('Archive',{exact:true}).click();await settled();await create(9)
 await p.getByText('Restore Test 8',{exact:true}).click();assert.equal(await p.evaluate(()=>s.profiles.filter(a=>a.archived).length),1)
 await p.getByText('Archive',{exact:true}).click();await settled();await p.getByText('Restore Test 8',{exact:true}).click();await settled()
 assert.equal(await p.evaluate(()=>who.name),'Test 8')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.goto(url+'#/settings');await p.waitForSelector('#applyRestore')
 await p.locator('input[type=checkbox]').last().check();await settled()
 assert.equal(await p.evaluate(()=>s.contrast),true)
 const dl=p.waitForEvent('download');await p.getByText('Export backup',{exact:true}).click();let file=await dl
 await p.setInputFiles('#importFile',await file.path());await p.waitForSelector('#applyRestore:enabled');await p.click('#applyRestore');await settled()
 await p.goto(url+'#/obsolete');await p.waitForSelector('.hero');await p.goBack();await p.waitForSelector('#applyRestore');await p.goForward();await p.waitForSelector('.hero')
 const q=await ctx.newPage();await q.goto(url+'#/home')
 await p.evaluate(()=>{s.theme=3;return save()});await settled()
 assert.equal(await q.evaluate(()=>{s.theme=4;return save()}),false)
 await q.close()
 for(let kind of ['QuotaExceededError','SecurityError']){
 assert(await p.evaluate(async kind=>{
 const before=localStorage.getItem(key),original=Storage.prototype.setItem
 Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('Interrupted',kind);return original.call(this,k,v)}
 try{s.theme=6;return !await save()&&localStorage.getItem(key)===before&&fail.startsWith('Not saved')}finally{Storage.prototype.setItem=original}
 },kind))}
 await p.evaluate(()=>{fail='';localStorage.setItem(key,'{')});await p.reload();await p.goto(url+'#/settings');await p.waitForSelector('#applyRestore')
 await p.getByText('Preview previous save').click();await p.click('#applyRestore');await settled()
 assert.equal(await p.evaluate(()=>s.profiles.length),9)
 assert.deepEqual(errors,[])
 console.log('M2 offline recovery, roster, copy, navigation and conflicts passed',width,height)
 }finally{await ctx.close()}
}
