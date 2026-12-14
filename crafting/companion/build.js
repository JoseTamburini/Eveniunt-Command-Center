'use strict';
function build(html,db,ui,css){
 const once=(s,a,b)=>{if(s.split(a).length!==2)throw Error("Expected exactly one occurrence: "+a.slice(0,100));return s.replace(a,b)};
 const patchScript=(s,id,fn)=>{let a='<script id="'+id+'">',i=s.indexOf(a);if(i<0||s.indexOf(a,i+1)>=0)throw Error("Missing/duplicate script "+id);i+=a.length;let end=s.indexOf("</script>",i);if(end<0)throw Error("Unclosed script");let patched=fn(s.slice(i,end));if(/<\/script/i.test(patched))throw Error("Unsafe script "+id);return s.slice(0,i)+patched+s.slice(end)};
 html=patchScript(html,"save",s=>s.replaceAll("eveniunt-command-center","eveniunt-cosmic-companion-crafter"));
 html=patchScript(html,"app",s=>{
 for(const [a,b] of [["eveniunt-atelier-v1","eveniunt-cosmic-companion-old-v1"],["eveniunt-atelier-device-v2","eveniunt-cosmic-companion-device-v2"],["eveniunt-tracker-ui","eveniunt-cosmic-companion-ui"],["eveniunt-command-center-device","eveniunt-cosmic-companion-cc-device"],["'__t'","'__cosmic_companion_probe'"]])s=s.replaceAll(a,b);
 s=once(s,"var HOSTED = /^https?:$/.test(location.protocol);","var HOSTED = false;");
 s=once(s,"mode: 'recipes', search:","mode: 'missions', search:");
 s=once(s,"cosmicTool: true,","cosmicTool: false,");
 s=once(s,"p ? p.cosmicTool !== false : true","p ? p.cosmicTool === true : false");
 s=once(s,"d.cosmicTool !== false","d.cosmicTool === true");
 s=once(s,"[['recipes', t('Recipe')], ['missions', t('Stellar missions')], ['custom', t('Custom')]]","[['missions', t('Stellar missions')]]");
 s=once(s,"function hasRecipe() { return S.mode === 'custom' || !!S.recipeId; }","function hasRecipe() { return S.mode !== 'custom' && !!S.recipeId && Object.prototype.hasOwnProperty.call(DATA.cosmic,String(S.recipeId)); }");
 s=once(s,"function selectRecipe(id) {\n    S.recipeId = id;","function selectRecipe(id) {\n    if (!Object.prototype.hasOwnProperty.call(DATA.cosmic,String(id))) return;\n    S.recipeId = id;");
 s=once(s,"case 'mode': S.mode = v;","case 'mode': if(v !== 'missions') break; S.mode = v;");
 s=once(s,"function loadRotation(r) {","function loadRotation(r) {\n    if (!r.recipeId || r.custom || !Object.prototype.hasOwnProperty.call(DATA.cosmic,String(r.recipeId))) { toast('Not a Cosmic recipe'); return; }");
 s=once(s,"if (d.custom) Object.assign(S.custom, d.custom);","S.mode = 'missions'; if (!Object.prototype.hasOwnProperty.call(DATA.cosmic,String(S.recipeId))) S.recipeId = null;");
 s=once(s,"else { S.job = r.job; S.mode = 'recipes'; selectRecipe(id); renderAll(); }","else if (Object.prototype.hasOwnProperty.call(DATA.cosmic,String(id))) { S.job = r.job; S.mode = 'missions'; selectRecipe(id); renderAll(); }");
 s=once(s,"else if (r.recipeId) { S.mode = 'recipes'; selectRecipe(r.recipeId); }","else if (r.recipeId) { S.mode = 'missions'; selectRecipe(r.recipeId); }");
 s=once(s,"window.__atelier = {","window.__cosmicPickRecipe = function(id) { if (!B || !Object.prototype.hasOwnProperty.call(DATA.cosmic,String(id))) return false; var r = call('recipe',id,S.locale); if(!r) return false; S.job=r.job; S.mode='missions'; selectRecipe(id); renderAll(); persist(); return true; };\n  window.__atelier = {");
 return s});
 html=once(html,"<title>Eveniunt Atelier</title>","<title>Eveniunt Cosmic Exploration Companion - development</title>");
 html=once(html,"</head>","<style>"+css+"</style>\n</head>");
 const main=html.match(/<main\b[^>]*>/);if(!main)throw Error("Missing main");html=once(html,main[0],'<section id="cosmic-companion" aria-label="Cosmic mission atlas"></section><div id="cosmic-solver-anchor"></div>'+main[0]);
 const json=JSON.stringify(db).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");if(/<\/script/i.test(ui))throw Error("Unsafe UI script");
 return once(html,"</body>",'<script id="cosmic-inventory" type="application/json">'+json+'</script>\n<script id="cosmic-ui">'+ui+'</script>\n</body>');
}
module.exports=build;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");const dir=__dirname;const input=fs.readFileSync(path.join(dir,"../atelier/dist/eveniunt-atelier.html"));const hash=crypto.createHash("sha1").update("blob "+input.length+"\0").update(input).digest("hex");if(hash!=="06352a753d686ae60076ee05d68dfe3a3fafc543")throw Error("Atelier artifact does not match pinned blob: "+hash);const data=JSON.parse(fs.readFileSync(path.join(dir,"data/missions.json"),"utf8"));const html=build(input.toString("utf8"),data,fs.readFileSync(path.join(dir,"src/companion.js"),"utf8"),fs.readFileSync(path.join(dir,"src/companion.css"),"utf8"));fs.mkdirSync(path.join(dir,"dist"),{recursive:true});fs.writeFileSync(path.join(dir,"dist/eveniunt-cosmic-companion.html"),html)}
