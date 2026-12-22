import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as D from './dice.mjs'
import {choose,choices,gateCharge} from './hand.mjs'
import {contributions} from './highlights.mjs'
function setup(r){
 const s=Object.assign(R.fresh(1),{diceMode:true,hand:100,r:r-1,phase:'result'})
 assert.ok(R.next(s))
 return s
}
test('twenty confirmed misses, capped, exclusive gate charges and no repeat',()=>{
 const s=setup(2);s.hand=0
 for(let n=1;n<=21;n++){
  s.dice={faces:[0,0,1,2,3,4]}
  assert.ok(D.settleDice(s,-1))
  assert.equal(s.hand,Math.min(n*5,100))
  assert.ok(!D.settleDice(s,-1))
 }
 for(const [r,want] of [[5,10],[10,15],[20,25],[21,0],[40,25],[60,25]]){
  s.r=r;s.hand=0;gateCharge(s);gateCharge(s);assert.equal(s.hand,want)
 }
 s.r=10;s.hand=95;gateCharge(s);assert.equal(s.hand,100)
 const legacy={r:20,hand:45}
 gateCharge(legacy);assert.deepEqual(legacy,{r:20,hand:45})
 s.dice={faces:[0,1,2,3,4,5]}
 assert.deepEqual(D.evaluate(s).choices,[0,1,2,3,4]);assert.equal(D.evaluate(s).grade,1)
})
for(const r of [5,6,10])test('hand choices keep the same prefix and are durable at '+r,()=>{
 const s=setup(r),b=R.start(s),c=b.crisis
 assert.ok(c)
 assert.equal(c.casting,r!==6)
 assert.equal(choices(c)[1][0],r===6?'raise':'guard')
 for(const [key] of choices(c)){
  const x=structuredClone(s)
  assert.ok(choose(x,c,key))
  assert.equal(choose(x,c,'rage'),false)
  const after=R.resumeBattle(x)
  assert.deepEqual(after.frames.slice(0,c.at+1),b.frames.slice(0,c.at+1))
  assert.deepEqual(after.events.filter(e=>e.t<=c.at),b.events.filter(e=>e.t<=c.at))
  assert.deepEqual(R.resumeBattle(JSON.parse(JSON.stringify(x))).stats,after.stats)
  assert.equal(after.crisis,undefined)
  assert.equal(x.hand,key==='hold'?100:0)
  if(key==='hold')assert.deepEqual(after.stats,b.stats)
  if(key==='break'&&c.casting)assert.equal(after.openingReport.damage,0)
  if(key==='break'){
   const {handDamage,allies,unsplit}=contributions({...after,hand:key})
   const hits=after.events.filter(e=>e.kind==='피해'&&e.source==='마왕의 파멸')
   assert.equal(unsplit,false)
   assert.equal(handDamage,hits.reduce((n,e)=>n+e.value,0))
   assert.equal(handDamage>0,c.casting)
   assert.equal(allies.reduce((n,u)=>n+u.damage,0)+handDamage,
     after.stats.filter(u=>!u.side).reduce((n,u)=>n+u.damage,0))
   assert.deepEqual(R.resumeBattle(structuredClone(x),false).stats,after.stats)
  }
  if(key==='raise')assert.equal(after.events.filter(e=>e.kind==='귀환').length,2)
  assert.ok(R.settle(x,after));assert.equal(x.army.length,4)
  assert.equal(new Set(x.army.map(u=>u.id)).size,4)
  assert.equal(x.hand,key==='hold'?100:0)
 }
})
