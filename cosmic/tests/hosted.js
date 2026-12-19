'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os');
const assert=require('node:assert/strict');
module.exports=async browser=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'cosmic-host-'));
  const site=path.resolve(__dirname,'../../tracker/command-center/site');
  const base='/Eveniunt-Command-Center/';
  const server=http.createServer((req,res)=>{
    const file=new URL(req.url,'http://localhost').pathname;
    const rel=file.slice(base.length)+(file.endsWith('/')?'index.html':'');
    const p=path.resolve(root,rel);
    if(!file.startsWith(base)||!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);res.end();return;}
    res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html; charset=utf-8','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(p)]||'application/octet-stream');
    fs.createReadStream(p).pipe(res);
  });
  const ctx=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
  try{
    fs.copyFileSync(path.join(site,'index.html'),path.join(root,'index.html'));
    fs.cpSync(path.join(site,'icons'),path.join(root,'icons'),{recursive:true});
    require('../tools/stage-site')(root);
    const out=path.join(root,'cosmic','companion');
    assert.deepEqual(fs.readFileSync(path.join(out,'eveniunt-cosmic.html')),fs.readFileSync(path.join(__dirname,'../dist/eveniunt-cosmic.html')));
    assert.ok(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('href="cosmic/companion/"'));
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('dialog',d=>d.accept());
    await page.goto('http://127.0.0.1:'+server.address().port+base+'cosmic/companion/');
    await page.evaluate(async()=>{
      await CC.transact(()=>({...CC.emptyDoc(),chars:[{id:'c3',name:'Example',lodestone:'123456'}],modules:{other:{untouched:7}}}));
      await navigator.serviceWorker.ready;
    });
    await page.click('#settings-open');
    await page.locator('#cc-panel summary').first().click();
    const select=async()=>{await page.click('#cc-refresh');await page.selectOption('#cc-roster','c3');};
    await select();
    await page.click('#cc-use');
    await page.waitForFunction(()=>cosmicProfiles.active()?.lodestone==='123456');
    await page.click('#cc-send');
    const wait=async expected=>{
      try{await page.waitForFunction(t=>document.querySelector('#cc-note').textContent.includes(t),expected,{timeout:5000});}
      catch{throw Error(expected+' / '+await page.textContent('#cc-note'));}
    };
    await wait('Saved a shared snapshot');
    const saved=await page.evaluate(async()=>(await CC.read()).raw);
    assert.equal(saved.modules.other.untouched,7);
    assert.equal(saved.modules.cosmic.c3.name,'Example');
    await select();
    await page.evaluate(()=>CC.transact(doc=>({...doc,updated:123})));
    await page.click('#cc-send');await wait('Data changed');
    await select();
    await page.click('#cc-load');await wait('Restored into');
    assert.equal(JSON.parse(await page.inputValue('#profile-transfer')).active,'c1');
    const before=await page.evaluate(()=>cosmicProfiles.snapshot());
    await page.evaluate(()=>{
      document.getElementById('profile-transfer').value='{"characters":';
      document.getElementById('profile-import').click();
    });
    assert.match(await page.textContent('#profile-status'),/backup is not valid JSON/);
    assert.equal(await page.evaluate(()=>cosmicProfiles.snapshot()),before);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForFunction(()=>globalThis.cosmicProfiles?.active()?.name==='Example');
    assert.equal(await page.locator('#cc-panel').count(),1);
    const offlineHash=await page.evaluate(async()=>{
      const link=document.querySelector('a[download][href="./eveniunt-cosmic.html"]');
      const response=await fetch(link.href);
      if(!response.ok)throw Error('Offline standalone download failed');
      const bytes=await response.arrayBuffer();
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
    });
    assert.equal(offlineHash,require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(out,'eveniunt-cosmic.html'))).digest('hex'));
    await page.setViewportSize({width:1440,height:960});
    await page.click('#settings-open');
    assert.ok(await page.isVisible('#cosmic-settings'));
    assert.deepEqual(errors,[]);
  }finally{
    await ctx.close();
    server.close();
    fs.rmSync(root,{recursive:true,force:true});
  }
};
