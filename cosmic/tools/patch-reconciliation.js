'use strict';
// Offline verification of the reviewed sheet inventory; never silently refresh a source pin.
const SHA=/^[0-9a-f]{40}$/;
function must(ok,message){if(!ok)throw Error('Patch reconciliation: '+message);}
function inventory(manifest){
  must(manifest?.schema===1&&manifest.repository==='https://github.com/xivapi/ffxiv-datamining','invalid manifest');
  for(const v of [manifest.baseline,manifest.reviewed])must(SHA.test(v?.commit)&&SHA.test(v?.tree)&&/^\d+\.\d+(?:h\d+)?$/.test(v.patch),'invalid version identity');
  must(Array.isArray(manifest.sheets)&&manifest.sheets.length>0,'empty sheet inventory');
  const map=new Map();
  for(const s of manifest.sheets){
    must(/^[A-Za-z][A-Za-z0-9]*$/.test(s.name)&&!map.has(s.name),'duplicate or invalid sheet');
    must((s.baseline===null||SHA.test(s.baseline))&&(s.reviewed===null||SHA.test(s.reviewed))&&(s.baseline!==null||s.reviewed!==null),'invalid sheet identity');
    map.set(s.name,s);
  }
  return map;
}
function compareTree(manifest,tree){
  const expected=inventory(manifest);
  must(tree?.truncated===false&&Array.isArray(tree.tree)&&SHA.test(tree.sha),'incomplete tree');
  const actual=new Map();
  for(const row of tree.tree){
    if(row.type!=='blob'||!row.path.endsWith('.csv'))continue;
    const name=row.path.slice(0,-4);must(!actual.has(name)&&SHA.test(row.sha),'invalid or duplicate tree row');actual.set(name,row.sha);
  }
  const changes=[];
  for(const [name,s] of expected){const got=actual.get(name)??null;if(got!==s.reviewed)changes.push({name,expected:s.reviewed,actual:got});}
  for(const [name,sha] of actual)if(name.startsWith('WKS')&&!expected.has(name))changes.push({name,expected:null,actual:sha});
  return {tree:tree.sha,compatible:changes.length===0,changes};
}
function verify(manifest,db,gather,fisher){
  const map=inventory(manifest);
  // These dispositions are revision-bound, not reusable approvals for future changed rows.
  must(manifest.baseline.commit==='44948e4cda5846eab0baa9872122a888fcc4f1b1'&&manifest.reviewed.commit==='5d45773d35a859bf2ea25c20616554cb508bc5ae'&&manifest.baseline.patch==='7.57h1'&&manifest.reviewed.patch==='7.58h1','unadjudicated revision');
  must(map.size===94,'reviewed sheet inventory changed');
  const changed=[...map.values()].filter(s=>s.baseline!==s.reviewed).map(s=>s.name).sort();
  must(JSON.stringify(changed)==='["Action","Item"]','unadjudicated changed sheets');
  const known={Action:{baseline:'b2bce6f79cc0f7e4e8da0f526e2c995ba57329ae',reviewed:'515b673829eedcefb61a2f1a9439393c9890ae5a',ids:[48565],additions:1,deletions:1},Item:{baseline:'7ba78567b60c763375f2f0596119cd5aff149229',reviewed:'40b6d77a89ba2ab3f69aa39b9f4772af6f9a10be',ids:[46786,51268,52661],additions:9,deletions:3}};
  const deltas=manifest.comparison?.changedRows;
  must(Array.isArray(deltas)&&deltas.length===2&&new Set(deltas.map(x=>x.sheet)).size===2,'changed-row evidence missing');
  for(const d of deltas){const k=known[d.sheet],s=map.get(d.sheet);must(k&&s.baseline===k.baseline&&s.reviewed===k.reviewed&&JSON.stringify(d.ids)===JSON.stringify(k.ids)&&d.additions===k.additions&&d.deletions===k.deletions,'unadjudicated row change');}
  must(db.generated_from?.commit===manifest.baseline.commit,'craft source mismatch');
  for(const data of [gather,fisher]){
    must(data.source?.commit===manifest.baseline.commit,'gather/fish source mismatch');
    for(const [name,sha] of Object.entries(data.source.sheets))must(map.get(name)?.baseline===sha,'source sheet mismatch: '+name);
  }
  const items=new Set(),actions=new Set();
  const item=id=>{must(Number.isSafeInteger(id)&&id>0,'invalid referenced item');items.add(id);};
  for(const recipe of Object.values(db.recipes)){item(recipe.itemId);for(const i of recipe.ingredients)item(i.item);}
  for(const mission of [...db.missions,...gather.missions]){
    for(const i of mission.supply??[])item(i.item);
    for(const o of mission.objectives??[]){
      for(const i of o.items??[])item(i.item);
      if(Number.isSafeInteger(o.specialAction))actions.add(o.specialAction);
      if(Number.isSafeInteger(o.raw?.TemporaryAction))actions.add(o.raw.TemporaryAction);
    }
  }
  for(const id of Object.keys(gather.enrichment.items))item(Number(id));
  for(const id of Object.keys(fisher.names))item(Number(id));
  for(const spot of fisher.spots)for(const id of spot.fish)item(id);
  must(known.Item.ids.every(id=>!items.has(id)),'changed item intersects Cosmic identities');
  must(known.Action.ids.every(id=>!actions.has(id)),'changed action intersects numeric mission actions');
  return {sheets:map.size,unchanged:map.size-changed.length,changed,items:items.size,
    note:'Data source '+manifest.baseline.patch+'; reviewed against '+manifest.reviewed.patch+' (92 of 94 selected sheets unchanged; two non-Cosmic row changes assessed). Source compatibility only, not current gameplay validation. Solver remains pinned.'};
}
module.exports={compareTree,verify};
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  const manifest=require('../data/patch-reconciliation.json');
  if(process.argv.length!==3)throw Error('Usage: node cosmic/tools/patch-reconciliation.js <complete English CSV git-tree JSON>');
  const result=compareTree(manifest,JSON.parse(fs.readFileSync(path.resolve(process.argv[2]),'utf8')));
  console.log(JSON.stringify(result,null,2));if(!result.compatible)process.exitCode=1;
}
