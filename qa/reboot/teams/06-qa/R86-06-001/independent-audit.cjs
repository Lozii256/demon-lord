'use strict';
// R86-06-001: isolated read-only engine audit. Run from directory containing B85 and B86.
const A=require('./B85/dist/engine.js'),B=require('./B86/dist/engine.js');
const assert=require('node:assert/strict'),fs=require('node:fs');
const copy=x=>JSON.parse(JSON.stringify(x));
const zero=()=>({S:0,D:0,V:0,F:0});
const tally={runs:0,firstBattles:0,secondBattles:0,reloads:0,gate:0,legacyGateRejected:0,carryHearts:{},promotions:{},visited:{},retries:0,reward:0,clear:0,defeat:0,stage1Defeat:0,failures:[]};
const rows=[];
function reload(E,r){let raw=E.serialize(r),out=E.restore(raw);assert(out,`restore ${r.seed}/${r.stage}/${r.attempt}/${r.phase}`);assert.equal(E.serialize(out),raw);tally.reloads++;return out}
function hand(E,r,policy){
 assert(E.roll(r));
 if(policy==='sorted'){
  const sort=()=>{for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(r.dice[i].value>r.dice[j].value)assert(E.swapDice(r,i,j))};
  sort();if(r.dice[0].value<=2&&r.rerolls>0&&!r.relics.includes('covenant')&&!r.relics.includes('crown')){assert(E.roll(r,0));sort()}
 }
 // Alternate the explicit choice whenever the actual engine permits it.
 E.chooseLord(r,r.seed%2?3:4);
 if(r.gauge===100)assert(E.toggleGauge(r));
 return reload(E,r);
}
function end(E,r,policy){
 if(r.phase==='retry'){const h=r.hearts,stage=r.stage;assert(E.retry(r));assert.equal(r.hearts,h);assert.equal(r.stage,stage);assert(!E.retry(r));}
 else if(r.phase==='reward'){
  const prev=r.stage;
  if(r.offers.length)assert(E.claimEngraving(r,Math.floor(E.random(r.seed,75000+prev)*3),r.order.find(k=>!r.gear[k])));
  else if(r.rewards.length)assert(E.claimReward(r,0));
  else assert(E.advance(r));
  assert.equal(r.stage,prev+1);assert(!E.advance(r));
 }
 return reload(E,r);
}
function run(seed,policy){
 let a=A.createRun(seed),b=B.createRun(seed);
 const row={seed,policy,early:0,late:0,retries:0};
 while(b.phase==='prep'){
  assert(b.stage<=10);a=hand(A,a,policy);b=hand(B,b,policy);
  assert.deepEqual(a,b);assert.deepEqual(A.getStage(a),B.getStage(b));
  const x=A.fight(a),y=B.fight(b);assert.deepEqual(x,y);assert.deepEqual(B.fight(reload(B,b)),y);
  assert(A.resolve(a,x));assert(B.resolve(b,y));assert(!B.resolve(b,y));
  assert.deepEqual(a,b);
  row.early++;tally.firstBattles++;
  a=end(A,a,policy);b=end(B,b,policy);assert.deepEqual(a,b);
 }
 if(b.phase==='defeat'){row.end=b.stage;row.firstDefeat=true;tally.stage1Defeat++;return row}
 assert.equal(b.stage,10);assert.equal(b.phase,'complete');
 const old=copy(b),oldRaw=B.serialize(b);
 assert(B.enterStage2(b));assert.equal(b.stage,11);assert.equal(b.phase,'prep');
 const newRaw=B.serialize(b);assert(!B.enterStage2(b));assert.equal(B.serialize(b),newRaw);assert.equal(A.serialize(a),oldRaw);
 assert.equal(A.restore(newRaw),null);tally.legacyGateRejected++;
 for(const k of ['seed','hearts','gear','relics','order'])assert.deepEqual(b[k],old[k],k);
 assert.deepEqual(b.dice.map(({id,faces})=>({id,faces})),old.dice.map(({id,faces})=>({id,faces})));
 assert(b.dice.every(d=>d.value===null&&!d.flipUsed));assert.equal(b.lordAfter,undefined);assert.equal(b.attempt,0);assert.equal(b.rollCounter,0);assert(!b.useGauge);
 assert.deepEqual(b.promotion,old.evolution);assert.deepEqual(b.stageOne.merit,old.merit);assert.equal(b.stageOne.hearts,old.hearts);assert.deepEqual(b.merit,zero());
 assert.equal(b.gauge,Math.min(100,old.gauge+10*Object.values(old.gear).filter(k=>B.engravings[k]?.imprint==='gauge').length));
 tally.gate++;row.entryHearts=b.hearts;row.job=b.promotion.unit;tally.carryHearts[b.hearts]=(tally.carryHearts[b.hearts]||0)+1;tally.promotions[row.job]=(tally.promotions[row.job]||0)+1;
 b=reload(B,b);const merit=zero();
 while(b.phase==='prep'){
  const n=b.stage;assert(n>=11&&n<=20);const h=b.hearts,stage=B.getStage(b);
  assert.equal(stage.number,n);assert.equal(!!stage.knight,n===15);assert.equal(!!stage.boss,n===20);if(n===20)assert.equal(stage.enemies[0].art,'adel');
  assert.equal(B.promoted(b),row.job);assert.deepEqual(b.gear,old.gear);
  b=hand(B,b,policy);const result=B.fight(b);assert.deepEqual(B.fight(reload(B,b)),result);
  assert.equal(result.win,result.hp.every(x=>x===0));assert.equal(result.effective,stage.enemies.reduce((s,t)=>s+t.hp,0)-result.hp.reduce((s,t)=>s+t,0));
  assert(B.resolve(b,result));assert(!B.resolve(b,result));
  if(result.win)for(const k in merit)merit[k]+=result.merit[k];
  assert.deepEqual(b.merit,merit);assert.equal(b.hearts,h-Number(!result.win));
  b=reload(B,b);assert.deepEqual(b.offers,[]);assert.deepEqual(b.rewards,[]);
  tally.secondBattles++;row.late++;tally.visited[n]=(tally.visited[n]||0)+1;
  if(b.phase==='retry'){row.retries++;tally.retries++}
  if(b.phase==='reward')tally.reward++;
  b=end(B,b,policy);assert.deepEqual(b.promotion,old.evolution);
 }
 row.end=b.stage;row.won=b.phase==='complete';row.left=b.hearts;
 if(row.won){assert.equal(b.stage,20);assert.equal(b.evolution.merit,Math.max(...Object.values(merit)));assert(!B.advance(b)&&!B.retry(b)&&!B.enterStage2(b));tally.clear++}
 else{assert.equal(b.phase,'defeat');assert.equal(b.hearts,0);assert(!B.retry(b));tally.defeat++}
 return row;
}
for(const policy of ['default','sorted'])for(let seed=94101;seed<=94150;seed++){
 try{rows.push(run(seed,policy));tally.runs++}catch(e){tally.failures.push({seed,policy,error:e.stack});console.error(seed,policy,e.message.slice(0,400));}
}
const out={scope:'100 held-out campaigns (50 seeds × 2 policies), engine only; no human play',tally,rows};fs.writeFileSync('evidence/independent.json',JSON.stringify(out,null,2));console.log(JSON.stringify(tally,null,2));if(tally.failures.length)process.exitCode=1;
