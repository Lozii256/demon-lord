import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {fight,formation} from '../battle.mjs'
import {openingTick,openingPlan} from './raids.mjs'

for(const [wave,weak] of [[1,false],[21,true],[40,true],[60,true]])test('Interrupted battle is settled exactly once, same seed: '+wave,()=>{
 const s=R.fresh(2951,undefined,0,'normal')
 s.r=wave; R.stage(s); s.stones=9
 if(weak)s.army=s.army.slice(0,1)
 const normal=structuredClone(s)
 const result=R.start(normal)
 assert.ok(result)
 assert.ok(R.beginBattle(s))
 assert.equal(s.phase,'battle')
 const recovered=JSON.parse(JSON.stringify(s))
 assert.ok(!R.move(recovered,recovered.army[0].id,2))
 assert.ok(!R.learn(recovered,0))
 assert.ok(!R.start(recovered))
 R.upgrade(recovered)
 const restored=R.resumeBattle(recovered)
 assert.deepEqual(restored,result)
 assert.equal(R.settle(normal,result),true)
 assert.equal(R.settle(recovered,restored),true)
 assert.deepEqual(recovered,normal)
 const settled=structuredClone(recovered)
 assert.ok(!R.settle(recovered,restored))
 assert.deepEqual(recovered,settled)
 assert.equal(result.win,!weak)
})
test('Pending evolution or candidate cannot lock in a battle',()=>{
 const s=R.fresh(17)
 s.pending=s.army[0].id
 assert.equal(R.beginBattle(s),false)
 delete s.pending
 s.offer=[s.army[0]]
 assert.equal(R.beginBattle(s),false)
 assert.equal(s.phase,'prep')
})
test('First boss skill report counts only direct HP damage; playback and simulation agree',()=>{
 for(const wave of [5,10,15,20,25,30,35,40,45,50,55,60]){
  const s=R.fresh(17,undefined,0,'normal')
  s.r=wave;R.stage(s)
  const p=openingPlan(s.enemy,formation(s).filter(u=>!u.side))
  const a=fight(s,true), b=fight(s,false)
  assert.deepEqual(a.openingReport,b.openingReport)
  assert.equal(a.openingReport.marked,p.ids.length)
  const impacts=a.events.filter(e=>e.t===openingTick && e.kind==='피해' && e.source===p.name)
  assert.equal(a.openingReport.damage,impacts.reduce((n,e)=>n+e.value,0))
  assert.equal(a.openingReport.hit,impacts.length)
  assert.equal(a.win,b.win)
  assert.deepEqual(a.stats,b.stats)
 }
})
