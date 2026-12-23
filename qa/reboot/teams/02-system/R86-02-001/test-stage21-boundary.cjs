'use strict';
// R86-02-001-D: read-only B86 compatibility/closed-gate regression.
// Run: node --test test-stage21-boundary.cjs (B86_ROOT=/path/to/verified/B86)
// No production source patch, no genuine browser storage, no new stage design.
const assert=require('node:assert/strict');
const test=require('node:test');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {createRequire}=require('node:module');
const {createHash}=require('node:crypto');
const root=resolve(process.env.B86_ROOT||resolve(__dirname,'../b86-clean'));
const req=createRequire(resolve(root,'test-app.cjs'));
const E=req('./dist/engine.js');
const {boot,SAVE,PREF,GUIDE}=new Function('require','__dirname',
 readFileSync(resolve(root,'test-app.cjs'),'utf8').split('(async()=>{')[0]+'\nreturn {boot,SAVE,PREF,GUIDE}')(req,root);
const clone=x=>JSON.parse(JSON.stringify(x));
const sha=x=>createHash('sha256').update(x).digest('hex');
const BACKUP=SAVE+'-backup', ORIGINAL=SAVE+'-original';
const snapshot=r=>E.serialize(r);
const fixture=(seed)=>{
 let r=E.createRun(seed),gate=null,visits=0;
 while(visits++<50&&r.phase!=='defeat'){
  if(r.phase==='complete'){
   if(r.stage===20)break;
   assert.equal(r.stage,10);
   gate=clone(r);
   assert(E.enterStage2(r));
   continue;
  }
  if(r.phase==='prep'){
   assert(E.roll(r));if(r.gauge===100)assert(E.toggleGauge(r));
   assert(E.resolve(r,E.fight(r)));
  }else if(r.phase==='reward'){
   if(r.offers.length)assert(E.claimEngraving(r,0,r.order.find(k=>!r.gear[k])));
   else assert(E.advance(r));
  }else if(r.phase==='retry')assert(E.retry(r));
  else assert.fail('unexpected phase '+r.phase);
 }
 assert(visits<50);assert(gate);
 assert.equal(r.stage,20);
 assert.equal(snapshot(E.restore(snapshot(r))),snapshot(r));
 return {r,gate};
};
const clear=fixture(1000),loss=fixture(1002),other=fixture(1003);
assert.equal(clear.r.phase,'complete');assert.equal(other.r.phase,'complete');assert.equal(loss.r.phase,'defeat');
console.log(JSON.stringify([clear,loss,other].map(({r,gate})=>({seed:r.seed,stage:r.stage,phase:r.phase,hearts:r.hearts,priorPromotion:r.promotion.unit,finalAward:r.evolution?.unit||null,sha256:sha(snapshot(r)),gateSha256:sha(snapshot(gate))}))));
function readonly(r,act){
 const data=clone(r),before=snapshot(data);
 assert.equal(act(data),false);
 assert.equal(snapshot(data),before);
}
function denied(r,mutate){
 const data=clone(r);mutate(data);
 const before=snapshot(data);
 assert.equal(E.restore(before),null);
 assert.equal(E.restore(data),null);
 assert.equal(snapshot(data),before);
}
const store=(raw,spare)=>new Map([[SAVE,raw],[BACKUP,spare],[PREF,JSON.stringify({speed:4,muted:true})],[GUIDE,'1']]);

test('20F real clear/defeat terminal states reject progression; exact snapshot unchanged',()=>{
 for(const {r} of [clear,loss,other]){
  for(const action of [E.advance,E.retry,E.enterStage2,E.roll,s=>E.claimReward(s,0),s=>E.claimEngraving(s,0,'S')])readonly(r,action);
  assert.equal(snapshot(E.restore(r)),snapshot(r));
 }
});
test('21F and later injected saves are rejected on both object and string paths',()=>{
 for(const {r} of [clear,loss,other]){
  for(const stage of [21,22,30,99]){
   for(const phase of ['prep','reward','retry','complete','defeat'])denied(r,s=>{s.stage=stage;s.phase=phase;});
  }
 }
});
test('21F fake history, 20F reward bypass and forged promotion cannot restore',()=>{
 for(const {r} of [clear,other]){
  denied(r,s=>{s.history.push({...clone(s.history.at(-1)),stage:21,attempt:0});});
  denied(r,s=>{s.phase='reward';s.evolution=null;});
  denied(r,s=>{s.stageOne=null;});
  denied(r,s=>{s.promotion=null;});
  denied(r,s=>{s.promotion.unit=Object.keys(E.units).find(k=>k!==s.promotion.unit);});
  denied(r,s=>{s.promotion.merit+=1;});
  denied(r,s=>{s.merit[s.evolution.unit]+=1;});
 }
});
test('inherited 10F promotion, 20F award and four-unit resources survive repeated restore',()=>{
 for(const {r,gate} of [clear,other]){
  let x=snapshot(r);
  for(let i=0;i<3;i++)x=snapshot(E.restore(x));
  assert.equal(x,snapshot(r));
  const z=E.restore(x);
  assert.deepEqual(z.stageOne.merit,gate.merit);
  assert.deepEqual(z.promotion,gate.evolution);
  assert.deepEqual(z.dice.map(d=>[d.id,d.faces]),gate.dice.map(d=>[d.id,d.faces]));
  assert.deepEqual(z.gear,gate.gear);assert.deepEqual(z.order,gate.order);
  assert.equal(z.order.length,4);assert(z.relics.length<=4);
  assert(gate.relics.every(id=>z.relics.includes(id)));
  assert(z.hearts<=gate.hearts);assert(z.evolution.merit>0);
 }
});
test('20F result UI does not offer stage 3; inspect and start do not change save',async()=>{
 for(const {r} of [clear,other,loss]){
  const original=snapshot(r),m=store(original,original),u=boot(m);
  assert.equal(u.state().stage,20);
  const before=[...m];const current=snapshot(u.state());
  for(const id of ['stageTwo','stageThree','advance','retry'])assert(!u.d.getElementById(id),id);
  assert.equal(u.el('route').querySelectorAll('.route-node').length,10);
  await u.click('#inspect');
  if(!u.el('start').disabled)await u.click('#start');
  assert.equal(snapshot(u.state()),current);
  assert.deepEqual([...m],before);
 }
});
test('future incompatible save is preserved byte-for-byte on explicit 20F backup recovery',async()=>{
 const valid=snapshot(clear.r),bad=clone(clear.r);
 bad.stage=21;bad.phase='prep';bad.evolution=null;bad.lastResult=null;
 bad.dice.forEach(d=>{d.value=null;delete d.flipUsed;});
 const raw=snapshot(bad),m=store(raw,valid),before=[...m],u=boot(m);
 assert.deepEqual([...m],before);
 assert(u.d.getElementById('recoverBackup'));
 await u.click('#recoverBackup');
 assert.equal(m.get(ORIGINAL),raw);
 assert.equal(m.get(BACKUP),valid);
 assert.equal(m.get(SAVE),valid);
 assert.equal(snapshot(u.state()),valid);
 assert.equal(snapshot(boot(m).state()),valid);
});
test('invalid future primary and backup: guest expedition never overwrites either',async()=>{
 const bad=clone(clear.r),bad2=clone(other.r);bad.stage=21;bad2.stage=30;
 const m=store(snapshot(bad),snapshot(bad2)),before=[...m],u=boot(m);
 assert(!u.d.getElementById('recoverBackup'));assert.deepEqual([...m],before);
 await u.click('#recoverGuest');assert.equal(u.state().stage,1);
 assert.deepEqual([...m],before);
 await u.click('#roll');
 assert.deepEqual([...m],before);
});
test('diagnostic: merely relaxing save cap would route forged 21F to Adel and break tactics',()=>{
 const x=clone(clear.r);x.stage=21;x.phase='prep';x.evolution=null;x.lastResult=null;
 x.dice.forEach(d=>{d.value=null;delete d.flipUsed;});
 // This direct, invalid object bypasses restore; it is not a reachable B86 UI route.
 assert.equal(E.restore(x),null);
 assert.equal(E.getStage(x).number,20);assert.equal(E.getStage(x).enemies[0].art,'adel');
 assert.throws(()=>E.tactics(x),TypeError);
});
