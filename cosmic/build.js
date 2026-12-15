'use strict';
// Derive a standalone file from the committed, pinned Atelier build, not an external service.
const SOURCE_BLOB = '06352a753d686ae60076ee05d68dfe3a3fafc543';
function extract(html,id) {
  const open = new RegExp('<script id="'+id+'"[^>]*>','g');
  const match = [...html.matchAll(open)];
  if(match.length!==1)throw new Error('Expected one script: '+id);
  const start=match[0].index+match[0][0].length,end=html.indexOf('</script>',start);
  if(end<0)throw new Error('Unclosed script: '+id);
  return html.slice(start,end);
}
const MISSION_BLOB = 'a5d7945311e9bb843674d9218fbd9c275f9a4f78';
const GATHER_BLOB = 'e7db8a2b640d18618720685c74194b370aac7846';
const FISHER_BLOB = '8bcd2f3a83ff912302932c005c7aa52e550484f7';
function build(upstream,template,core,app,missionSource,gatherSource,gatherCode,fisherSource,profiles){
  const all=JSON.parse(extract(upstream,'atelier-data'));
  const db=JSON.parse(missionSource);
  if(db.schema!==1||db.generated_from?.commit!=='44948e4cda5846eab0baa9872122a888fcc4f1b1'||!Array.isArray(db.missions))throw new Error('Unexpected crafting mission source.');
  const data=JSON.stringify({cosmic:all.cosmic,condFlags:all.condFlags,sources:all.sources,missionSource:{blob:MISSION_BLOB,generatedFrom:db.generated_from},missions:db.missions.map(({text:unusedBriefing,...mission})=>mission)}).replace(/</g,'\\u003c');
  const gather=JSON.parse(gatherSource);
  if(gather.schema!==1||gather.source?.commit!==db.generated_from.commit)throw Error('Unexpected gathering source');
  const fisher=JSON.parse(fisherSource);
  if(fisher.schema!==1||fisher.source?.commit!==db.generated_from.commit)throw Error('Unexpected fisher source');
  const sheet=upstream.match(/<style>([\s\S]*?)<\/style>/)?.[1]??'';
  const shared=sheet.indexOf('/* One look:'), atelier=sheet.indexOf('/* Eveniunt Atelier:'), baseEnd=sheet.indexOf('* { box-sizing: border-box; }',atelier);
  if(shared<0||atelier<=shared||baseEnd<=atelier)throw Error('Missing pinned Atelier visual foundation');
  const fonts=[...sheet.slice(0,shared).matchAll(/@font-face\s*\{[^}]*\}/g)].map(x=>x[0]);
  if(fonts.length!==28)throw Error('Unexpected pinned font inventory');
  // Shared Look B and exact Atelier light/dark palette. Fonts stay embedded, offline.
  const ATELIERSTYLE=fonts.join('\n')+'\n'+sheet.slice(shared,atelier)+'\n'+sheet.slice(atelier,baseEnd);
  const values={ATELIERSTYLE,FISHERDATA:JSON.stringify(fisher).replace(/</g,'\\u003c'),GATHERDATA:JSON.stringify(gather).replace(/</g,'\\u003c'),GATHER:gatherCode,DATA:data,GLUE:extract(upstream,'raphael-glue'),WASM:extract(upstream,'raphael-wasm'),ENGINE:extract(upstream,'engine'),CORE:core,PROFILES:profiles,APP:app};
  if(Object.values(values).some(v=>/<\/script/i.test(v)))throw new Error('Unsafe closing script tag.');
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(values.WASM.trim())||!values.WASM.startsWith('AGFzbQ'))throw new Error('Missing embedded Wasm.');
  const seen=new Set();
  const output=template.replace(/\{\{([A-Z]+)\}\}/g,(_,key)=>{
    if(!(key in values)||seen.has(key))throw new Error('Unexpected build token: '+key);
    seen.add(key);return values[key];
  });
  if(seen.size!==Object.keys(values).length)throw new Error('Missing build token.');
  return output;
}
if(typeof module!=='undefined')module.exports={build,extract,SOURCE_BLOB,MISSION_BLOB,GATHER_BLOB,FISHER_BLOB};
if(typeof require!=='undefined'&&require.main===module){
  const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
  const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
  const upstream=read('../crafting/atelier/dist/eveniunt-atelier.html');
  const bytes=Buffer.from(upstream,'utf8');
  const sha=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(sha!==SOURCE_BLOB)throw new Error('Atelier blob changed; revalidate and explicitly re-pin before building.');
  const missionSource=read('../crafting/data/cosmic-db.json');
  const missionBytes=Buffer.from(missionSource,'utf8');
  if(crypto.createHash('sha1').update('blob '+missionBytes.length+'\0').update(missionBytes).digest('hex')!==MISSION_BLOB)throw new Error('Crafting mission source changed; revalidate and explicitly re-pin before building.');
  const gatherSource=read('data/gathering.json'),gb=Buffer.from(gatherSource,'utf8');
  if(crypto.createHash('sha1').update('blob '+gb.length+'\0').update(gb).digest('hex')!==GATHER_BLOB)throw Error('Gathering source changed; reconcile and re-pin before building.');
  const fisherSource=read('data/fisher.json'),fb=Buffer.from(fisherSource,'utf8');
  if(crypto.createHash('sha1').update('blob '+fb.length+'\0').update(fb).digest('hex')!==FISHER_BLOB)throw Error('Fisher source changed; reconcile and re-pin before building.');
  const output=build(upstream,read('src/companion.html'),read('src/core.js'),read('src/app.js'),missionSource,gatherSource,read('src/gathering.js'),fisherSource,read('src/profiles.js'));
  fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
  fs.writeFileSync(path.join(__dirname,'dist','eveniunt-cosmic.html'),output);
  console.log('Built cosmic/dist/eveniunt-cosmic.html ('+Buffer.byteLength(output)+' bytes)');
}
