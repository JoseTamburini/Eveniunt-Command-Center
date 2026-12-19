'use strict';
// Assemble into the Pages staging folder only. The offline HTML is unchanged.
const fs=require('node:fs'), path=require('node:path'),crypto=require('node:crypto');
function stage(root){
  const out=path.join(root,'cosmic','companion');
  const home=path.join(root,'index.html');
  const read=file=>fs.readFileSync(file,'utf8');
  const write=(name,data)=>fs.writeFileSync(path.join(out,name),data);
  const insert=(html,key,addition)=>{
    if(!html.includes(key))throw Error('Expected one staging anchor: '+key);
    return html.replace(key,()=>key+addition);
  };
  if(!read(home).includes('href="cosmic/companion/"'))throw Error('Companion navigation missing from the built Command Center');
  fs.mkdirSync(out,{recursive:true});
  let html=read(path.join(__dirname,'../dist/eveniunt-cosmic.html'));
  html=insert(html,'<head>','<link rel="manifest" href="./manifest.webmanifest"><meta name="theme-color" content="#243b42">');
  html=insert(html,'<body class="ol-page">','<nav style="padding:8px 4%"><a href="../../">← Eveniunt Command Center</a> · <a href="./eveniunt-cosmic.html" download>Download standalone file</a></nav>');
  html=insert(html,'<h3 id="characters-title">Characters</h3>',`<details id="cc-panel"><summary>Command Center characters and shared save</summary>
    <p>Refresh to read the roster on this browser. Create a local copy or choose an existing local character in the workbook. Save copies its progress and stats to the chosen shared slot. Restore replaces only the active local character’s data and keeps its label. Transfers are manual. Export backups before replacing data. Lodestone links use the saved ID only.</p>
    <button type="button" id="cc-refresh">Refresh roster</button>
    <label>Shared character<select id="cc-roster"></select></label>
    <button type="button" id="cc-use">Create local copy</button>
    <button type="button" id="cc-send">Save to shared slot</button>
    <button type="button" id="cc-load">Restore from shared slot</button>
    <p id="cc-note" role="status"></p></details>`);
  html=insert(html,'</title>','<script defer src="./save.js"></script><script defer src="./shared.js"></script>');
  write('index.html',html);
  fs.copyFileSync(path.join(__dirname,'../dist/eveniunt-cosmic.html'),path.join(out,'eveniunt-cosmic.html'));
  fs.copyFileSync(path.join(__dirname,'../../tracker/src/core/save.js'),path.join(out,'save.js'));
  fs.copyFileSync(path.join(__dirname,'../src/shared.js'),path.join(out,'shared.js'));
  const icons=[192,512].map(n=>{
    const src='icon-'+n+'.png';
    fs.copyFileSync(path.join(root,'icons',src),path.join(out,src));
    return {src,sizes:n+'x'+n,type:'image/png'};
  });
  write('manifest.webmanifest',JSON.stringify({name:'Eveniunt Cosmic Companion',short_name:'Cosmic',scope:'./',start_url:'./',display:'standalone',icons,theme_color:'#243b42',background_color:'#fffaf1'}));
  const files=['index.html','eveniunt-cosmic.html','save.js','shared.js','manifest.webmanifest',...icons.map(i=>i.src)];
  const hash=crypto.createHash('sha256');
  for(const file of files)hash.update(fs.readFileSync(path.join(out,file)));
  write('sw.js',`const cacheName='eveniunt-cosmic-'+${JSON.stringify(hash.digest('hex'))};
const urls=${JSON.stringify(files)}.map(f=>new URL(f,self.registration.scope).href);
// Keep the workbook usable even if there is no room for a second HTML file.
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(async c=>{
  const download=urls.find(u=>u.endsWith('/eveniunt-cosmic.html'));
  await c.addAll(urls.filter(u=>u!==download));
  try{await c.add(download);}catch{ /* The download can still use the network. */ }
}));
self.onactivate=e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('eveniunt-cosmic-')&&key!==cacheName)await caches.delete(key);
  await self.clients.claim();
})());
self.onfetch=e=>{
  const url=new URL(e.request.url);
  url.search='';
  if(url.href===self.registration.scope)url.pathname+='index.html';
  if(e.request.method==='GET'&&urls.includes(url.href))e.respondWith(caches.open(cacheName).then(c=>c.match(url.href)).then(hit=>hit||fetch(e.request)));
};`);
}
module.exports=stage;
if(require.main===module)stage(path.resolve('_site'));
