'use strict';
// Synthetic data, not game scoring evidence. Each call rebuilds independent inputs.
function run(A){
  const same=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+' != '+JSON.stringify(b));};
  const fail=(f,re)=>{let e;try{f();}catch(err){e=err;}if(!e||!re.test(e.message))throw Error('Expected '+re+', got '+(e&&e.message));};
  const fixture=()=>{
    const gd={source:{commit:A.PIN},missions:Array.from({length:475},(_,i)=>({id:i+1,job:'MIN',objectives:[{slot:0,todo:i+1,raw:{Unknown10:i===0?7:i===1?8:0},items:i===0?[{item:101}]:[]}]}))};
    gd.missions[1].craftJob='CRP';
    const db={generated_from:{commit:A.PIN},missions:[{id:2,recipes:[55]}],recipes:{55:{itemId:102,canHq:true}}};
    const sheets={WKSMissionToDo:'#,Unknown10\n'+gd.missions.map(m=>m.id+','+m.objectives[0].raw.Unknown10).join('\n'),WKSMissionToDoEvalutionItem:'#,Item\n7.0,11\n7.1,12\n8.0,13\n',WKSItemInfo:'#,Item\n11,101\n12,103\n13,102\n',Item:'#,Name,IsCollectable,AlwaysCollectable,CanBeHq\n101,"Ore, ""fine""\nvein",False,False,False\n103,Sand,True,False,False\n102,Output,False,False,True\n',Recipe:'#,ItemResult,CanHq\n55,102,True\n'};
    return {gd,db,sheets};
  };
  let passed=0;
  const check=(fn)=>{const {gd,db,sheets}=fixture();fn(gd,db,sheets,()=>A.reconcile(gd,db,sheets));passed++;};
  check((g,d,s,go)=>{const a=go();same(a.counts,{missions:475,objectives:475,zero:473,mapped:2,mappedMissions:2,multipleSubrows:1,requiredSubsets:1,noRequiredItems:1,distinctItems:3,dualMatches:1});same(a.rows[0].objectives[0].items,[{id:101,name:'Ore, "fine"\nvein',collectable:false,canHq:false},{id:103,name:'Sand',collectable:true,canHq:false}]);same(a.rows[1].recipe,{id:55,item:102,canHq:true});});
  check((g,d,s,go)=>{s.Item+='"unclosed';fail(go,/Unclosed CSV quote/);fail(()=>A.csv('x"y',()=>{}),/Malformed CSV quoting/);});
  check((g,d,s,go)=>{const orig=s.WKSMissionToDoEvalutionItem;s.WKSMissionToDoEvalutionItem='#,Item\n8.0,13\n';fail(go,/Missing evaluation group 7/);s.WKSMissionToDoEvalutionItem=orig;s.WKSItemInfo='#,Item\n12,103\n13,102\n';fail(go,/Missing item mapping 11/);s.WKSItemInfo='#,Item\n11,101\n12,103\n13,102\n';s.Item=s.Item.replace('103,Sand,True,False,False\n','');fail(go,/Missing Item row 103/);});
  check((g,d,s,go)=>{g.source.commit='wrong';fail(go,/Incompatible source pin/);g.source.commit=A.PIN;d.generated_from.commit='wrong';fail(go,/Incompatible source pin/);});
  check((g,d,s,go)=>{s.Recipe='#,ItemResult,CanHq\n55,103,True\n';fail(go,/Dual recipe output conflict/);s.Recipe='#,ItemResult,CanHq\n55,102,False\n';fail(go,/Dual recipe output conflict/);s.Recipe='#,ItemResult,CanHq\n55,102,True\n';d.recipes[55].canHq=false;fail(go,/Dual recipe output conflict/);d.recipes[55].canHq=true;s.Item=s.Item.replace('102,Output,False,False,True','102,Output,False,False,False');fail(go,/Dual recipe output conflict/);});
  check((g,d,s,go)=>{const orig=s.WKSItemInfo;s.WKSItemInfo+='11,101\n';fail(go,/Duplicate key 11/);s.WKSItemInfo=orig;s.WKSMissionToDoEvalutionItem+='7.0,11\n';fail(go,/Invalid evaluation subrow 7.0/);});
  check((g,d,s,go)=>{s.WKSMissionToDoEvalutionItem='#,Item\n7.0,0\n8.0,13\n';fail(go,/Empty evaluation group 7/);});
  check((g,d,s,go)=>{g.missions[0].objectives[0].items=[{item:999}];fail(go,/Required item conflict 1\/1/);});
  return passed;
}
module.exports=run;
