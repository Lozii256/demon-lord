import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from './run.mjs'
import {formation} from '../battle.mjs'

function stats(origins,diceMode=true){
 const s=Object.assign(fresh(11),{diceMode})
 s.army=origins.map((origin,i)=>({...s.army[0],origin,id:i+1,pos:[23,3,43,12,32,0,40,20][i]}))
 const u=formation(s).find(x=>!x.side&&x.id===1)
 return [u.atk,u.max]
}
test('other races support once at two and upgrade at four, capped at four',()=>{
 const one=stats([0,0,1,2,3,4])
 const two=stats([0,0,1,1,3,4])
 const threePairs=stats([0,0,1,1,2,2])
 const four=stats([0,0,1,1,1,1])
 assert.deepEqual(two,threePairs)
 assert.ok(two[1]>one[1]&&four[1]>two[1])
 assert.deepEqual(four,stats([0,0,1,1,1,1,1,1]))
 assert.deepEqual(stats([0,0,1,1,1,1],false),stats([0,0,1,2,3,4],false))
})

import {settleRound} from '../campaign.mjs'
test('easy and normal dice gates cost one life, and the last wave still requires a victory',()=>{
 for(const [mode,r,life,remaining,phase] of [
  ['easy',20,3,2,'result'],['easy',25,1,0,'end'],['easy',30,3,2,'end'],
  ['normal',10,3,2,'result'],['normal',55,1,0,'end'],
  ['normal',60,3,2,'end'],['normal',16,2,1,'result'],['hard',10,3,3,'end']
 ]){
  const s=Object.assign(fresh(11),{mode,r,life,diceMode:true,phase:'battle'})
  settleRound(s,{r,win:false,kills:[]},()=>({mp:1}),mode==='easy'?30:60)
  assert.deepEqual([s.life,s.phase,s.history.at(-1).win],[remaining,phase,false])
 }
})

import {gateCharge,breakDamage,choices} from './hand.mjs'
test('easy casting counter is stronger on 20R only and shown in the choice',()=>{
 for(const [mode,r,want] of [['easy',10,10],['easy',20,40],['easy',30,10],['normal',20,40],['hard',20,10]]){
  const damage=breakDamage({mode,r,diceMode:true})
  assert.equal(damage,want)
  assert.ok(choices({casting:true,breakDamage:damage})[0][2].includes(want+'%'))
 }
})
test('easy 20R adds 100 points once without changing other modes',()=>{
 for(const [mode,want] of [['easy',100],['normal',25],['hard',15]]){
  const s={mode,diceMode:true,r:20,hand:0}
  gateCharge(s)
  assert.equal(s.hand,want)
  s.hand=0
  gateCharge(s)
  assert.equal(s.hand,0)
 }
})
test('easy final adds 100 points to the hand exactly once without changing normal',()=>{
 for (const [mode,want] of [['easy',100],['normal',15],['hard',25]]) {
  const s={mode,diceMode:true,r:30,hand:0}
  gateCharge(s)
  assert.equal(s.hand,want)
  s.hand=0
  gateCharge(s)
  assert.equal(s.hand,0)
 }
})
