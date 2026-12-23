'use strict';
const assert=require('node:assert/strict');
const E=require(process.argv[2]||'../design-b86-clean/dist/engine.js');
function run(seed){
 let r=E.createRun(seed), history=[], at10;
 for(let i=0;i<27&&r.phase==='prep';i++){
  assert(E.roll(r));if(r.gauge===100)assert(E.toggleGauge(r));
  const outcome=E.fight(r), stage=r.stage;
  assert(E.resolve(r,outcome));
  history.push({stage,win:outcome.win,hearts:r.hearts,phase:r.phase,merit:outcome.merit});
  if(r.phase==='complete'&&stage===10){
   at10={promotion:r.evolution,gear:r.gear,relics:r.relics,hearts:r.hearts};
   assert(E.enterStage2(r));assert.deepEqual(r.promotion,at10.promotion);
   assert.deepEqual(r.gear,at10.gear);assert.deepEqual(r.relics,at10.relics);assert.equal(r.hearts,at10.hearts);
  }else if(r.phase==='reward'){
   if(r.offers.length)assert(E.claimEngraving(r,0,r.order.find(k=>!r.gear[k])));
   else assert(E.advance(r));
  }else if(r.phase==='retry')assert(E.retry(r));
  const s=E.serialize(r);r=E.restore(s);assert(r);assert.equal(E.serialize(r),s);
 }
 const snap=E.serialize(r);
 assert.equal(E.advance(r),false);assert.equal(E.retry(r),false);assert.equal(E.enterStage2(r),false);assert.equal(E.serialize(r),snap);
 const forged={...r,stage:21};
 assert.equal(E.getStage(forged).number,20);assert(!E.restore(forged));
 const boss=history.filter(x=>x.stage===20&&x.win).at(-1);
 return {seed,at10,terminal:{stage:r.stage,phase:r.phase,hearts:r.hearts,carriedPromotion:r.promotion,finalAward:r.evolution,merit:r.merit,bossMerit:boss?.merit,promoted:E.promoted(r)},attempts:history.length,advance:false,retry:false,enterStage2:false,forgedStage21Restore:false,forgedStageDefinition:E.getStage(forged).number};
}
const clear=run(1003),loss=run(1002);
assert.equal(clear.terminal.phase,'complete');assert.equal(clear.terminal.stage,20);
assert.equal(loss.terminal.phase,'defeat');assert.equal(loss.terminal.hearts,0);
console.log(JSON.stringify({version:E.VERSION,policy:'unchanged order, gauge at 100, choice 0, no reroll; coverage only',clear,loss},null,2));
