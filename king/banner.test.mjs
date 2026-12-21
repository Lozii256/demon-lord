import test from 'node:test'
import assert from 'node:assert/strict'
import {formation,fight} from '../battle.mjs'
import {markFixture} from './mark-fixture.mjs'
import {dress} from './roster.mjs'
import {linkSummary,skillTier} from './lineage.mjs'

for(let o=0;o<5;o++)test('banner '+o+' unlocks skills only, respects cap and sale',()=>{
 const s=markFixture(o<2?27:10,0,[0])
 s.diceMode=true
 const units=Array.from({length:6},(_,i)=>dress({...s.army[0],origin:o,id:i+1,pos:[23,3,43,11,31,20][i],el:i%5,abs:12,g:1},1))
 for(const n of [1,2,3,4,5,6]){
  s.army=units.slice(0,n)
  const actor=()=>formation(s).find(u=>!u.side)
  s.artifacts=['crest'+((o+1)%5)]
  const a=actor()
  s.artifacts=['crest'+o]
  const b=actor()
  assert.equal(b.lineage,n<2?undefined:n<4?4:6)
  assert.deepEqual([b.atk,b.max,b.def],[a.atk,a.max,a.def])
  assert.equal(skillTier({...s,diceMode:false},o,n),n-n%2)
  if(n===2||n===4){
   // A frontliner keeps the archers alive for four shots.
   if(o===1)s.army.push(dress({...units[0],origin:4,id:8,pos:13,g:2,abs:31},5))
   const replay=fight(s,true),skip=fight(s)
   assert.deepEqual(replay.stats,skip.stats)
   const events=replay.events.filter(e=>e.kind==='종족 연계')
   assert.ok(events.length)
   assert.ok(linkSummary(skip.stats).includes(events[0].source))
   assert.equal(skip.stats.reduce((sum,u)=>sum+Object.values(u.links||{}).reduce((x,y)=>x+y,0),0),events.length)
  }
  s.artifacts=[]
  assert.equal(actor().lineage,a.lineage)
 }
})
