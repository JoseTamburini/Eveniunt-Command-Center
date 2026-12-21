const {chromium}=require('playwright'),assert=require('node:assert/strict'),url=require('node:url').pathToFileURL(__dirname+'/Eveniunt-V3.html').href;
(async()=>{
const browser=await chromium.launch(process.env.BIN?{executablePath:process.env.BIN}:{});
try{
console.log(browser.version());
for(const [width,height] of [[1366,768],[360,800],[390,844],[1920,1080]]){
 const p=await browser.newPage({viewport:{width,height},offline:true});
 const errors=[];p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});p.on('pageerror',e=>{console.error(e);errors.push(e.message)});p.setDefaultTimeout(15000);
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
 assert.match(await body(),/The Lehr · Cosmobait Ball/);assert.match(await p.innerText('#gpHint'),/Triple Hook/);await fill('gp',400);assert.match(await p.innerText('#gpHint'),/Double Hook/);await fill('gp',150);assert.match(await p.innerText('#gpHint'),/250 more/);assert.match(await body(),/250 more/);await check();assert.match(await body(),/9 - 16 s/);assert.equal(await p.locator('.ledger tbody tr').count(),3); console.log(width,ms,'ms',await p.evaluate(()=>[scrollY,document.querySelector('#advice').getBoundingClientRect().bottom]));
 await p.click('#cast');assert.match(await p.innerText('#clock'),/Cast in/);await p.evaluate(()=>{castStart=performance.now()-10000;tickCast();clearInterval(castTicker)});assert.equal(await p.locator('.matched').count(),3);await p.locator('.scrollbox').scrollIntoViewIfNeeded();await shot('Fishing');

 const first=()=>p.locator('tbody tr:first-child td:first-child').innerText()
 assert.match(await first(),/Eelsplorer/)
 await p.evaluate(()=>{castStart=performance.now()-16000;tickCast()});assert.equal(await p.locator('.matched').count(),2)
 const sort=p.locator('[data-col=normal]');await sort.press('Enter');assert.match(await first(),/Macrobrachium/)
 await sort.press('Space');assert.match(await first(),/Lehr Salamander/)
 await p.selectOption('#filter','Gold targets only');assert.equal(await p.locator('tbody tr').count(),1)
 await click('Track progress · optional');await p.click('#counters .counter:last-child .pair:last-child button:last-child');assert.equal(await p.inputValue('#n2'),'1');await fill('n2',3);await fill('largeN2',2);assert.match(await body(),/Gold reached/);await click('Show all targets');await fill('largeN2',1);assert.match(await body(),/300 points to Gold/);await p.selectOption('#filter','Gold targets only');await click('Score & resources');await fill('score',1500);assert.match(await body(),/Gold reached/);assert(await p.isVisible('#empty'))
 await click('Show all targets');await fill('score',0);await sort.press('Enter');assert.match(await first(),/Eelsplorer/)
 await go('Mining');await fill('q','884');await p.click('.result');await fill('n1',5);assert.equal(await p.locator('tr.Completed').count(),1)
 await p.selectOption('#filter','Remaining targets only');assert.equal(await p.locator('tbody tr').count(),2)
 await p.selectOption('#filter','All targets');await fill('n1',2);assert.equal(await p.locator('tr.Completed').count(),0)
 await fill('n0',5);await fill('n1',5);await p.locator('#n2').fill('');await p.locator('#n2').pressSequentially('15');assert.equal(await p.inputValue('#n2'),'15');assert.match(await body(),/450 points to Gold/);await fill('n2',24);assert.match(await body(),/Gold reached/);await fill('n2',15);await shot('Mining');p.once('dialog',d=>d.accept());await click('Reset progress');assert.equal(await p.inputValue('#n2'),'0')
 await go('Botany');await fill('q','926');await p.click('.result');assert.equal(await p.inputValue('#n1'),'0');await check()
 await go('Fishing');await p.click('.result')
 await go('Settings');const styles=await p.locator('#styleChoice option').allTextContents()
 assert.equal(styles.length,21);assert.deepEqual(styles,[...styles].sort((a,b)=>a.localeCompare(b,'en')))
 await p.selectOption('#styleChoice','1');await p.selectOption('#modeChoice','Dark');assert.equal(await p.getAttribute('body','data-mode'),'Dark');await click('Cancel');assert.equal(await p.inputValue('#styleChoice'),'0');await p.selectOption('#styleChoice','2');await p.selectOption('#modeChoice','Light');await shot('Styles');await click('Apply');await p.getByText(/Resume Bulk/).click();await p.waitForSelector('#gp');await p.reload();assert.equal(await p.inputValue('#gp'),'150');assert.equal(await p.getAttribute('body','data-t'),'2');
 await go('Characters');for(let [i,v] of [100,5200,4900,650].entries())await fill('CRP'+i,v);
 p.once('dialog',d=>d.accept());await click('Copy Carpenter to all crafters');await fill('BSM3',700);await click('Save job stats');await go('Crafting');await fill('q','Standard Glass Ingot');await p.locator('.result').filter({hasText:'Blacksmith'}).click();assert.match(await body(),/Max CP 700/);await click('Generate rotation');await p.waitForSelector('pre');assert.equal(await p.locator('.steps li').count(),14);await check();await p.locator('#advice').scrollIntoViewIfNeeded();await shot('Rotation');await go('Characters');await create('Demo B');await go('Crafting');assert.equal(await p.locator('pre').count(),0);await p.click('.result');assert.match(await body(),/Missing CRP/);
 for(let t of ['Expert Crafting','Mining','Botany']){await go(t);await p.click('.result');await check()}
 await go('Relic Tools');await p.click('.relic button');if(width===360){
await go('Settings');await p.evaluate(()=>{s.mode='System';save()});await p.emulateMedia({colorScheme:'dark'});await p.reload();assert.equal(await p.inputValue('#modeChoice'),'Dark');await p.selectOption('#modeChoice','Light');await click('Cancel');assert.equal(await p.inputValue('#modeChoice'),'Dark');await p.selectOption('#styleChoice','4');await go('Fishing');assert.equal(await p.getAttribute('body','data-t'),'2')
 const coverage=await p.evaluate(()=>{
 let counts={},rows=0
 for(let j of [3,4,5])for(let w=0;w<4;w++){
 page=j;s.world=w;location.replace(url(j));draw();run.q=''
 for(const m of items){
 pick(m[2]);let n=document.querySelectorAll('tbody tr').length
 if($('.scrollbox').scrollWidth>$('.scrollbox').clientWidth+1||!n||!$('#walk li')||!$('#advice').textContent||document.documentElement.scrollWidth>innerWidth)throw Error('Bad mission '+m[2])
 counts[j]=(counts[j]||0)+1
 if(j===5)rows+=n
 for(let [name] of records[m[2]].items)if(![...document.querySelectorAll('tbody td:first-child b')].some(e=>e.textContent===name))throw Error('Missing '+name)
 }
 }
 function select(w,j,id){s.world=w;location.replace(url(j));draw();run.q='';pick(id)}
 select(1,5,997)
 for(let i=0;i<2;i++){sortBy('window');if(!document.querySelector('tbody tr:last-child td:nth-child(2)').textContent.includes('Unknown'))throw Error('missing time')}
 select(0,5,463);current().n0=3;refresh();if(!$('#advice').textContent.includes('1 / 4'))throw Error('distinct quota')
 select(0,5,460);current().n0=1;current().n1=1;refresh();if(!$('#quick').textContent.includes('Minimum met'))throw Error('variety beyond minimum')
 select(0,5,453);current().n2=1;refresh();if(!$('#gpHint').textContent.includes('Identical Cast'))throw Error('remaining GP')
 select(0,5,484);if(!$('#walk').textContent.includes('Moongate Cod'))throw Error('mooch')
 $('#mooch').value='Moonbeam';$('#mooch').dispatchEvent(new Event('change'));if(!$('#quick li').textContent.includes('Moongate Cod'))throw Error('mooch stage');select(2,4,1295);if(!$('#walk').textContent.includes('chain'))throw Error('chain')
 select(0,3,363);if(!$('#walk').textContent.includes('8 min 22'))throw Error('timer')
 select(1,4,926);current().n1=5;refresh()
 if(document.querySelector('tbody input')||document.querySelector('[data-col=condition]'))throw Error('table clutter')
 const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});const channels=str=>{ctx.fillStyle=str;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3)};const lum=str=>channels(str).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
 for(let i=0;i<21;i++)for(let side of ['Light','Dark']){
 preview=i;mode=side;paint()
 for(const e of document.querySelectorAll('tbody td,thead button')){
 let c=getComputedStyle(e),a=lum(c.color),b=lum(c.backgroundColor)
 if((Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5)throw Error('contrast '+i+' '+side+' '+c.color+' '+c.backgroundColor)
 }
 }
 return {counts,rows}
 })
 assert.deepEqual(coverage,{counts:{3:16,4:16,5:157},rows:738});console.log(coverage);await p.reload()
 
}
await go('Readme');assert.match(await body(),/Playing with a controller/);await go('Help');await p.fill('main input','GP');await check();await p.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
