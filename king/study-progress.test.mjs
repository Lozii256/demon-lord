import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {handStudies,equipStudy} from './hand-studies.mjs'
import {choose} from './hand.mjs'
test('first use opens research, never hold, historic use survives migration',()=>{
 const s=R.fresh(3)
 Object.assign(s,{stones:255,phase:'battle',hand:100})
 assert(choose(s,{at:2},'hold'))
 assert(!s.handUnlocked)
 s.phase='prep'
 assert(!R.learn(s,48))
 assert(!R.fresh(4,{history:[{hand:'hold'}]}).handUnlocked)
 assert(R.fresh(4,{history:[{hand:'break'}]}).handUnlocked)
 delete s.handDecision
 s.phase='battle'
 assert(choose(s,{at:2},'guard'))
 assert(s.handUnlocked)
 assert.equal(s.hand,0)
 assert(!R.learn(s,48))
})
test('all 15, branching, distinct shop hunt, save, region windows and end refund',()=>{
 const s=Object.assign(R.fresh(7),{stones:255,handUnlocked:true})
 assert.equal(R.allNodes.length,63)
 for(let i=48;i<63;i+=5){
  assert(!R.learn(s,i+2))
  assert(R.learn(s,i+1))
  assert(R.learn(s,i+3))
  assert(!R.learn(s,i+4))
  assert(R.learn(s,i+2))
  assert(R.learn(s,i+4))
  assert(R.learn(s,i))
 }
 assert.equal(s.stones,0)
 assert(!s.nodes.includes('hunt'))
 for(const n of handStudies){
  assert(equipStudy(s,n.key))
  const copy=JSON.parse(JSON.stringify(s))
  R.upgrade(copy)
  assert.equal(copy.handResearch,n.key)
  assert.equal(R.fresh(4,copy).handResearch,n.key)
 }
 for(const [mode,size] of [['easy',10],['normal',20],['hard',30]]){
  s.mode=mode
  for(let r=1;r<=3*size;r++){
   s.r=r
   assert.equal(equipStudy(s,'hunt'),(r-1)%size===0)
  }
 }
 assert(!R.resetNodes(s))
 s.phase='end'
 assert(R.resetNodes(s))
 assert.equal(s.stones,255)
 assert.equal(s.handResearch,null)
 assert(s.handUnlocked)
 assert(!R.resetNodes(s))
 assert(!equipStudy(R.fresh(8,s),'hunt'))
})
