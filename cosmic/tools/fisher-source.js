'use strict';
// Reproduce Fisher-specific data from the English FishingSpot.csv at the exact upstream
// commit, plus Item.csv English display names. No network calls. Cosmic fishing spots are identified by PlaceName ID intervals
// already cross-checked in the gathering generator; no coordinates are published because the
// pinned source rows carry placeholder zeros for X, Z, Radius and GatheringLevel.
const SOURCE={repository:'https://github.com/xivapi/ffxiv-datamining',commit:'44948e4cda5846eab0baa9872122a888fcc4f1b1',sheets:{'FishingSpot':'288b46bf688f3e203a69e3d6470081921db70f6d','Item':'7ba78567b60c763375f2f0596119cd5aff149229'}};
const PLACE_BOUNDS=[[5206,5236],[5286,5319],[5408,5431],[5537,5566]];
function csv(s){
  const rows=[];let row=[],v='',q=false;
  for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){v+='"';i++;}else q=false;}else v+=c;}
    else if(c==='"'){if(v)throw Error('Unexpected CSV quote');q=true;}
    else if(c===','){row.push(v);v='';}
    else if(c==='\n'){row.push(v.replace(/\r$/,''));rows.push(row);row=[];v='';}else v+=c;}
  if(q)throw Error('Unclosed CSV field');if(row.length||v)rows.push([...row,v]);
  const header=rows.shift();if(!header||new Set(header).size!==header.length)throw Error('Invalid CSV header');
  const result=new Map();for(const r of rows){if(r.length!==header.length||result.has(r[0]))throw Error('Invalid CSV row '+r[0]);result.set(r[0],Object.fromEntries(header.map((k,i)=>[k,r[i]])));}return result;
}
function num(v){if(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v)))throw Error('Invalid source integer '+v);return Number(v);}
function interval(place){const hit=PLACE_BOUNDS.find(([lo,hi])=>place>=lo&&place<=hi);if(!hit)throw Error('Unmapped fishing place '+place);return hit;}
function fishNames(itemCsv,ids,known){
  const rows=csv(itemCsv),names={};
  for(const id of [...ids].sort((a,b)=>a-b)){
    const name=rows.get(String(id))?.Name;
    if(typeof name!=='string'||!name.trim())throw Error('Missing fish name '+id);
    if(Object.hasOwn(known,id)&&known[id]!==name)throw Error('Conflicting fish name '+id);
    names[id]=name;
  }
  return names;
}
function generate(fishingSpot,gather,itemCsv){
  const t=csv(fishingSpot);
  const fsh=gather.missions.filter(m=>m.job==='FSH');
  const fshPlaces=new Set(fsh.map(m=>m.placeNameId));
  const spots=[],seenSpot=new Set(),seenFish=new Set(),byPlace=new Map();
  for(const row of t.values()){
    const place=num(row.PlaceName);if(!fshPlaces.has(place))continue;
    interval(place);
    const id=num(row['#']);if(seenSpot.has(id))throw Error('Duplicate fishing spot '+id);seenSpot.add(id);
    const fish=[];
    for(let i=0;i<10;i++){const raw=row['Item['+i+']'];if(!raw)continue;const item=num(raw);if(!item)continue;
      if(seenFish.has(item))throw Error('Fish listed at two source spots: '+item);seenFish.add(item);
      if(fish.includes(item))throw Error('Duplicate fish in spot '+id);fish.push(item);}
    if(!byPlace.has(place))byPlace.set(place,[]);byPlace.get(place).push({id,fish});
    spots.push({id,placeNameId:place,fish});
  }
  if(spots.length!==192||byPlace.size!==35||seenFish.size!==738)throw Error('Cosmic fishing spot counts changed');
  let requiredFish=new Set(),matched=0,missionsWithFish=0;
  for(const m of fsh){
    const pool=new Set(byPlace.get(m.placeNameId)?.flatMap(s=>s.fish)||[]);
    const items=m.objectives.flatMap(o=>o.items);
    if(items.length)missionsWithFish++;
    for(const i of items){requiredFish.add(i.item);if(!pool.has(i.item))throw Error('Required fish missing from its location pool: mission '+m.id+' item '+i.item);matched++;}
  }
  const placeDiff=[...fshPlaces].filter(p=>!byPlace.has(p));
  if(placeDiff.length||byPlace.size!==fshPlaces.size)throw Error('Fishing spot place coverage changed');
  if(requiredFish.size!==32||matched!==32||missionsWithFish!==29||fsh.length!==157)throw Error('Fisher reconciliation counts changed');
  const names=fishNames(itemCsv,seenFish,gather.enrichment.items);
  return {schema:1,source:SOURCE,placeBounds:PLACE_BOUNDS,names,
    note:'Cosmic fishing spots identified by PlaceName ID intervals shared with the gathering generator. Source X, Z, Radius and GatheringLevel are placeholder zeros in the pinned sheet and are not published. Fish display names are joined by exact Item ID to the pinned English Item.csv Name field; required fish names must agree with gathering enrichment. No bait, bite-window, weather or time-of-day claims.',
    spots,
    reconciliation:{spots:spots.length,places:byPlace.size,fish:seenFish.size,fshMissions:fsh.length,fshMissionsWithRequiredFish:missionsWithFish,requiredFish:requiredFish.size,requiredMatched:matched}};
}
module.exports={generate,SOURCE,fishNames};
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
  if(!process.argv[2])throw Error('Usage: node cosmic/tools/fisher-source.js <directory containing pinned FishingSpot.csv and Item.csv>');
  const b=fs.readFileSync(path.join(process.argv[2],'FishingSpot.csv'));
  if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==SOURCE.sheets['FishingSpot'])throw Error('Unpinned FishingSpot');
  const itemBytes=fs.readFileSync(path.join(process.argv[2],'Item.csv'));
  if(crypto.createHash('sha1').update('blob '+itemBytes.length+'\0').update(itemBytes).digest('hex')!==SOURCE.sheets.Item)throw Error('Unpinned Item');
  const B=require('../build');
  const gatherBytes=fs.readFileSync(path.join(__dirname,'../data/gathering.json'));
  if(crypto.createHash('sha1').update('blob '+gatherBytes.length+'\0').update(gatherBytes).digest('hex')!==B.GATHER_BLOB)throw Error('Unpinned gathering source');
  const gather=JSON.parse(gatherBytes);
  const output=JSON.stringify(generate(b.toString('utf8'),gather,itemBytes.toString('utf8')))+'\n';
  fs.writeFileSync(path.join(__dirname,'../data/fisher.json'),output);
  console.log('Wrote cosmic/data/fisher.json ('+Buffer.byteLength(output)+' bytes)');
}
