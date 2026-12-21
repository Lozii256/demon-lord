import test from 'node:test'
import assert from 'node:assert/strict'
import * as D from './dice.mjs'
import {markFixture} from './mark-fixture.mjs'
import {fight} from '../battle.mjs'
import {dress} from './roster.mjs'
import {fresh} from './run.mjs'
const prep=()=>Object.assign(fresh(11),{diceMode:true,mp:5,hand:0,artifacts:[]})
test('natural misses, pair rescue and first failed charge',()=>{
 const s=prep()
 let lost=0,rescued=0,gold=0,units=0,relics=0
 for(let n=0;n<46656;n++){
  s.dice={faces:Array.from({length:6},(_,i)=>Math.floor(n/6**i)%6)}
  s.artifacts=[]
  const a=D.evaluate(s)
  assert.equal(a.grade<0,!a.choices.length&&!a.gold)
  if(a.gold)gold++
  else if(a.choices.some(i=>i!==5))units++
  else if(a.choices.includes(5))relics++
  if(a.grade<0){
   lost++
   s.artifacts=['pair']
   if(D.evaluate(s).grade>=0)rescued++
  }
 }
 assert.deepEqual([lost,rescued,gold,units,relics],[21600,5400,5400,16850,2806])
 s.artifacts=[];s.dice={faces:[5,5,0,0,2,1]}
 assert.ok(D.settleDice(s,-1));assert.equal(s.hand,5)
})
test('pin to finger to wild, no extra action or change to locked face',()=>{
 const s=prep();s.artifacts=['pin','finger','wild','palm']
 s.dice={faces:[5,5,1,2,3,4]}
 assert.ok(D.pinRoll(s,1,true))
 assert.ok(!D.reroll(s,1));assert.ok(D.reroll(s,2))
 assert.ok(!D.reroll(s,3));assert.equal(s.mp,4)
 s.dice.faces[0]=5
 assert.ok(D.convertGem(s,3));assert.equal(s.dice.faces[1],5)
 assert.ok(!D.reroll(s,0))
})
test('triple and split refund only first 222 per wave',()=>{
 const s=prep();s.artifacts=['triple','split']
 for(let i=0;i<2;i++){
 s.offer=null;s.dice={faces:[0,0,1,1,2,2]};assert.ok(D.settleDice(s,0));assert.equal(s.mp,6)
 }
})
test('dice echo does not trigger legacy death shields',()=>{
 for(const r of [10,30]){
 const s=markFixture(r,0,[0]);s.diceMode=true;s.artifacts=[]
 const a=fight(s,true);s.artifacts=['echo']
 const b=fight(s,true)
 assert.deepEqual(a.stats,b.stats);assert.equal(a.time,b.time)
 assert.ok(!b.events.some(e=>e.kind==='죽음의 메아리'))
 s.diceMode=false;assert.ok(fight(s,true).events.some(e=>e.kind==='죽음의 메아리'))
 }
})
for(let o=0;o<5;o++)for(const n of [4,6])test('lineage '+o+' x'+n,()=>{
 const s=markFixture(o===0||o===1?27:10,0,[0]);s.diceMode=true
 s.army=Array.from({length:n},(_,i)=>dress({...s.army[0],origin:o,id:i+1,pos:[23,3,43,11,31,20][i],el:i%5,abs:12,g:1},1))
 const b=fight(s,true),c=fight(s)
 assert.deepEqual(b.stats,c.stats)
 const names=b.events.filter(e=>e.kind==='종족 연계').map(e=>e.source)
 console.log(o,n,b.time,[...new Set(names)])
 assert.ok(names.length)
 if(o===0)assert.equal(names.length,n===4?1:2)
})
test('different source catalogs, dice echo still adds a level',async()=>{
 const {artifacts,diceCatalog}=await import('./expedition.mjs')
 assert.equal(artifacts.echo[0],'죽음의 메아리')
 assert.equal(diceCatalog.echo[0],'공명의 종')
 const s=prep();s.dice={faces:[0,0,0,2,2,3]};s.artifacts=['echo']
 assert.ok(D.settleDice(s,0));assert.equal(s.offer[0].bonusLV,2)
})
test('only actual mark reactions carry combination labels',()=>{
 const s=markFixture(17,1,[27,9,28]);s.diceMode=true
 assert.ok(fight(s,true).events.some(e=>e.chain==='연쇄 → 맹독'))
})
