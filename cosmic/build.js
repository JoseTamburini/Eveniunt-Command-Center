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
// Exact 143 ingredient names from pinned Item.csv blob 7ba78567b60c763375f2f0596119cd5aff149229.
// All 1,584 recipe ingredients, output IDs, jobs and AmountResult=1 reconciled against
// pinned Recipe.csv blob 6bf2fc85f2a70240f42c36ebf059a644120a46df.
const MATERIAL_NAMES = Object.freeze({"45917":"Heavy Ataxite ","45922":"Hopping Lungfish","45928":"Raw Moonbright Tourmaline","45934":"Hollow Eel","48233":"Cosmic Container","48236":"Cosmotized Cosmostuff","48251":"Standard Alloy Ingot","48252":"Drone Plating","48253":"Heat-resistant Alloy Ingot","48254":"Lunar Alloy Bar","48255":"Standard Flexible Plating","48256":"Pressure-resistant Plate","48257":"Iron Plating","48262":"Test Fab Lumber","48263":"Hardened Survey Plank","48264":"Test Fab Leather","48265":"Survey Leather","48266":"Test Fab Cloth","48267":"Survey Cloth","48274":"Survey Alchemic","48275":"Curing Spirits","48287":"Heavy-duty Pulp","48288":"Enrichment Insulation Lumber","48289":"Survey Sap","48290":"Standard Lumber","48322":"Cosmotized Amber","48324":"Cosmotized Lovingbloom Oil","48333":"Standard Alloy Ingot","48359":"Impact-resistant Plating","48360":"Cosmotized Ilmenite Ingot","48362":"Cosmotized Chondrite Plate","48370":"Standard Indurate Rings","48396":"Cosmotized Maraging Steel Ingot","48398":"Cosmotized Chondrite Plate","48432":"Tank Frame Component","48433":"Cosmotized Rhodium Ingot","48435":"Cosmotized Chondrite Plate","48448":"Heavy-duty Leather","48449":"Enrichment Leather","48450":"Cosmoliner Leather","48451":"Standard Cosmotized Leather","48483":"Grey Cosmotized Leather","48485":"Cosmotized Leather","48498":"Heavy-duty Cotton Yarn","48499":"Enrichment Cloth","48500":"Cosmoliner Cotton Yarn","48501":"Standard Sailcloth","48533":"Cosmotized Plant Fiber","48535":"Cosmotized Thread","48546":"Enrichment Mortar","48547":"Habitat Beeswax","48548":"Emergency Spices","48549":"Researcher's Nutrients","48557":"Habitat Growth Formula","48558":"Habitat Culture Fluid","48582":"Cosmotized Red Alchemic","48584":"Cosmotized Green Alchemic","48595":"Habitat Sandwich","48596":"Worker's Oil","48597":"Ready-to-eat Grilled Steak","48598":"Researcher's Rye Flour","48606":"Habitat Flour","48607":"Habitat Dressing","48631":"Cosmotized Mushroom Oil","48633":"Cosmotized Yeast","48635":"Lunar Meteorite","48641":"Lunar Chromite Ore","48648":"Lunar Hard Water","48653":"Lunar Bronze Alumen","48655":"Lunar Gold Ore","48675":"Goldeye Scales","48683":"Weddingbloom","48684":"Moonblue Mushroom","48691":"Red Mycophlox Rhizome","48697":"Blue Mycophlox Mucilage","48706":"Moonglory Sporocarp","48725":"Lunar Saltpeter","48751":"Reinforcement Supplies I","48752":"Reinforcement Supplies II","48753":"Reinforcement Supplies III","48789":"Standard Silicate Alloy Nugget","48790":"Enrichment Thermoconductive Plate","48791":"Survey Lens Component","48792":"Standard Heavy Alloy Bar","48793":"Standard Keraunoconductor","48794":"Standard Multi-purpose Plating","48795":"Standard Extra-thick Plating","48796":"Insulated Survey Plating","48808":"High-durability Resin Fiber","48809":"Lightweight Resin Fiber","48823":"Survey Liquifood","48824":"Inorganic Grease","48825":"Worker's Skyr","48833":"Habitat Recycled Lumber","48834":"Processed Inorganic Lumber","48838":"Glass-coated Lumber","48887":"Habitat Recycled Leather","48888":"Inorganic Quasileather","48892":"Planetary Glass Leather","48917":"Habitat Repurposed Cloth","48918":"Inorganic Quasifiber","48922":"Planetary Glass Fabric","48947":"Quality Carrot Extract","48948":"Experimental Cultivar Extract","48967":"Survey Wax","48974":"Unoxidizable Olive Oil","48975":"Stable Tomato Paste","48993":"Restful Cultured Coffee","49876":"Oizys Essentials","49877":"Oizys Curios","49878":"Oizys Rarities","49901":"Excavator's Multi-purpose Plating","49902":"Indicolite Ingot","49903":"Standard Anchor Steel Plate","49904":"Gravity Generator Expansion Component","49915":"Natural Oizys Fiber","49918":"Oizys Lime","49931":"Recycled Lumber","49935":"Pop-up Tent Pole","49953":"Recycled Leather","49956":"Pop-up Tent Canvas","49965":"Recycled Cloth","49968":"Insulated Pop-up Tent Canvas","49978":"Survey Hi-Ether","49985":"Survey Antioxidant","49995":"Survey Dried Ether","50002":"Launch Party Wine","52462":"Standard High-durability Plating","52463":"Survey Precision Lens","52475":"Standard Axe Head","52476":"Standard Treated Ruby Gold Ingot","52489":"Standard High-density Bonded Fabric","52490":"Standard Flareproof Cloth","52497":"Survey Nutrient Mixture","52505":"Purified Jewel Resin","52507":"Standard High-density Plywood","52508":"Standard Resin Pole","52513":"Thick Standard Cloth","52518":"Standard Lightweight Cloth","52525":"Survey Mortar","52529":"Survey Growth Formula","52536":"Survey Curing Agent","52540":"Survey Sandwich"});
function build(upstream,template,core,app,missionSource,gatherSource,gatherCode,fisherSource,profiles,patchNote='Patch reconciliation not supplied.'){
  const all=JSON.parse(extract(upstream,'atelier-data'));
  const db=JSON.parse(missionSource);
  if(db.schema!==1||db.generated_from?.commit!=='44948e4cda5846eab0baa9872122a888fcc4f1b1'||!Array.isArray(db.missions))throw new Error('Unexpected crafting mission source.');
  const materials={};
  if(Object.keys(db.recipes||{}).length!==1584)throw Error('Unexpected material recipe inventory.');
  for(const [id,r] of Object.entries(db.recipes)){
    if(Number(id)!==r.id||!Object.hasOwn(all.cosmic,id)||!Number.isSafeInteger(r.itemId)||r.itemId<1||
      !Array.isArray(r.ingredients)||!r.ingredients.length)throw Error('Invalid material recipe '+id);
    const seen=new Set();
    materials[id]={output:r.itemId,job:r.job,quantity:1,ingredients:r.ingredients.map(i=>{
      if(seen.has(i.item)||!Object.hasOwn(MATERIAL_NAMES,i.item)||!Number.isSafeInteger(i.amount)||i.amount<1)
        throw Error('Invalid recipe ingredient '+id);
      seen.add(i.item);return {item:i.item,name:MATERIAL_NAMES[i.item],amount:i.amount};
    })};
  }
  const data=JSON.stringify({materials,cosmic:all.cosmic,condFlags:all.condFlags,sources:all.sources,missionSource:{blob:MISSION_BLOB,generatedFrom:db.generated_from},missions:db.missions.map(({text:unusedBriefing,...mission})=>mission)}).replace(/</g,'\\u003c');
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
  // Reuse authoritative palettes and color derivation from the pinned Atelier artifact.
  const source=extract(upstream,'app');
  function appearancePart(first,last){const a=source.indexOf(first),b=source.indexOf(last,a+first.length);if(a<0||b<=a||source.indexOf(first,a+first.length)>=0)throw Error('Missing or ambiguous Atelier appearance marker '+first);return source.slice(a,b);}
  const APPEARANCE=appearancePart('  var THEMES = [','  S.look = (function')+appearancePart('  function isDark()','  function applyColors()');
  const values={PATCHNOTE:patchNote.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),APPEARANCE,ATELIERSTYLE,FISHERDATA:JSON.stringify(fisher).replace(/</g,'\\u003c'),GATHERDATA:JSON.stringify(gather).replace(/</g,'\\u003c'),GATHER:gatherCode,DATA:data,GLUE:extract(upstream,'raphael-glue'),WASM:extract(upstream,'raphael-wasm'),ENGINE:extract(upstream,'engine'),CORE:core,PROFILES:profiles,APP:app};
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
  const patch=require('./tools/patch-reconciliation').verify(require('./data/patch-reconciliation.json'),JSON.parse(missionSource),JSON.parse(gatherSource),JSON.parse(fisherSource));
  const output=build(upstream,read('src/companion.html'),read('src/core.js'),read('src/app.js'),missionSource,gatherSource,read('src/gathering.js'),fisherSource,read('src/profiles.js'),patch.note);
  fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
  fs.writeFileSync(path.join(__dirname,'dist','eveniunt-cosmic.html'),output);
  console.log('Built cosmic/dist/eveniunt-cosmic.html ('+Buffer.byteLength(output)+' bytes)');
}
