'use strict';
const assert=require('node:assert/strict');
module.exports=function testPatch(P,m,db,g,f){
  const v=P.verify(m,db,g,f);
  assert.equal(v.sheets,94);assert.equal(v.unchanged,92);assert.deepEqual(v.changed,['Action','Item']);assert.ok(v.items>738);
  const tree={sha:m.reviewed.tree,truncated:false,tree:m.sheets.filter(s=>s.reviewed).map(s=>({path:s.name+'.csv',type:'blob',sha:s.reviewed}))};
  assert.equal(P.compareTree(m,tree).compatible,true);
  assert.throws(()=>P.compareTree(m,{...tree,truncated:true}));
  const drift=structuredClone(tree);drift.tree[0].sha='f'.repeat(40);drift.tree.push({path:'WKSFuture.csv',type:'blob',sha:'e'.repeat(40)});
  assert.equal(P.compareTree(m,drift).compatible,false);assert.equal(P.compareTree(m,drift).changes.length,2);
  const missing=structuredClone(tree);missing.tree.pop();assert.equal(P.compareTree(m,missing).compatible,false);
  const bad=structuredClone(m);bad.comparison.changedRows[0].ids=[1];assert.throws(()=>P.verify(bad,db,g,f));
  const affected=structuredClone(db);Object.values(affected.recipes)[0].ingredients[0].item=46786;assert.throws(()=>P.verify(m,affected,g,f));
  const affectedAction=structuredClone(g);affectedAction.missions[0].objectives[0].raw.TemporaryAction=48565;assert.throws(()=>P.verify(m,db,affectedAction,f));
  assert.throws(()=>P.verify(m,db,{...g,source:{...g.source,commit:'wrong'}},f));
  return v;
};
