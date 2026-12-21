const {chromium}=require('playwright'),assert=require('node:assert/strict'),url=require('node:url').pathToFileURL(__dirname+'/Eveniunt-V3.html').href;
(async()=>{
const browser=await chromium.launch(process.env.BIN?{executablePath:process.env.BIN}:{});
try{
console.log(browser.version());
for(const [width,height] of [[1366,768],[360,800],[390,844],[1920,1080]]){
 const p=await browser.newPage({viewport:{width,height},offline:true});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});p.setDefaultTimeout(15000);
 const click=t=>p.getByText(t,{exact:true}).first().click(),fill=(k,v)=>p.fill('#'+k,String(v)),body=()=>p.innerText('main');
 async function check(){assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());assert.deepEqual(errors,[])}
 async function go(t){if(width<1051)await p.click('.mobile');await p.locator('nav').getByText(t,{exact:true}).click();await p.waitForFunction(t=>document.title.startsWith(t),t);await check()}
 async function shot(n){if(process.env.BIN)await p.screenshot({path:n+width+'.png'})}
 await p.goto(url);await check();await shot('Home');await click('Skip setup');await go('Fishing');await fill('q','968');await p.click('.result');await click('Create character');await p.waitForSelector('#newName');await p.goBack();await p.waitForSelector('#guide h3');await p.reload();assert.match(await body(),/Missing FSH/);await click('Create character');
 async function create(n){await fill('newName',n);await p.locator('form button').first().click();await check()}
 await create('Demo A');for(let [i,v] of [100,4800,4700,920].entries())await fill('FSH'+i,v);
 await p.selectOption('#fromJob','FSH');p.once('dialog',d=>d.accept());await click('Copy to other two gatherers');assert.equal(await p.inputValue('#MIN3'),'920');assert.equal(await p.inputValue('#BTN1'),'4800');await click('Save job stats');assert.match(await body(),/Saved Demo A/);await p.getByText(/Resume Bulk/).click();await p.waitForSelector('#gp');assert.equal(await p.inputValue('#gp'),'920');await go('Home');await go('Characters');assert.equal(await p.inputValue('#FSH3'),'920');await shot('Stats');
 await p.selectOption('#world','0');await p.selectOption('#world','1');await go('Home');
 let start=Date.now();await go('Fishing');await fill('q','Bulk Provision');await p.click('.result');await p.waitForSelector('#advice');let ms=Date.now()-start;
 assert.match(await body(),/The Lehr · Cosmobait Ball/);assert.match(await body(),/within your GP/);await fill('gp',150);assert.match(await body(),/250 more/);await check();assert.match(await body(),/9 - 16 s/);assert.equal(await p.locator('.catch article').count(),3); console.log(width,ms,'ms',await p.evaluate(()=>[scrollY,document.querySelector('#advice').getBoundingClientRect().bottom]));
 await fill('biteTime',10);assert.equal(await p.locator('.matched').count(),3);await p.locator('.catch').scrollIntoViewIfNeeded();await shot('Fishing');

 await go('Settings');assert.equal(await p.locator('[data-design]').count(),42);await p.locator('[data-design="1"][data-side="Dark"]').click();assert.equal(await p.getAttribute('body','data-mode'),'Dark');await click('Cancel');assert.equal(await p.getAttribute('body','data-t'),'0');await p.locator('[data-design="2"][data-side="Light"]').click();await shot('Styles');await click('Apply');await p.getByText(/Resume Bulk/).click();await p.waitForSelector('#gp');await p.reload();assert.equal(await p.inputValue('#gp'),'150');assert.equal(await p.getAttribute('body','data-t'),'2');
 await go('Characters');for(let [i,v] of [100,5200,4900,650].entries())await fill('CRP'+i,v);
 p.once('dialog',d=>d.accept());await click('Copy Carpenter to all crafters');await fill('BSM3',700);await click('Save job stats');await go('Crafting');await fill('q','Standard Glass Ingot');await p.locator('.result').filter({hasText:'Blacksmith'}).click();assert.match(await body(),/Max CP 700/);await click('Generate rotation');await p.waitForSelector('pre');assert.equal(await p.locator('.steps li').count(),14);await check();await p.locator('#advice').scrollIntoViewIfNeeded();await shot('Rotation');await go('Characters');await create('Demo B');await go('Crafting');assert.equal(await p.locator('pre').count(),0);await p.click('.result');assert.match(await body(),/Missing CRP/);
 for(let t of ['Expert Crafting','Mining','Botany']){await go(t);await p.click('.result');await check()}
 await go('Relic Tools');await p.click('.relic button');if(width===360){
await go('Settings');for(let btn of await p.locator('[data-design]').all()){await btn.click();assert.equal(await btn.getAttribute('aria-pressed'),'true');await check()}
await go('Fishing');let pools=0,rows=0;
for(let n=0;n<4;n++){await p.selectOption('#world',String(n));await fill('q','');let results=await p.locator('.result').all();for(let btn of results){await btn.click();await check();let count=await p.locator('.catch article').count();assert(count>0);rows+=count;pools++}}
assert.equal(pools,157);assert.equal(rows,738);console.log({pools,rows});
}
await go('Help');await p.fill('main input','GP');await check();await p.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
