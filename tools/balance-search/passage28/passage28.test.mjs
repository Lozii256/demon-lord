import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../../../king/run.mjs'
import {formation} from '../../../battle.mjs'
import {undead} from '../../../campaign.mjs'
import {dress} from '../../../king/roster.mjs'
import {formationTip} from '../../../king/frontline-note.mjs'
import {healingOption,suggestedCells} from '../../../king/ranged-advice.mjs'
import {cells,acceptMiss} from './policy.mjs'
import {play} from './engine.mjs'

function state(n,r){
 const s=Object.assign(R.fresh(770,undefined,0,'normal'),{diceMode:true,hand:100,next:9})
 R.frontline(s)
 s.r=r
 s.army=[13,33,2,42,21,0,40,10].map((pos,i)=>dress({...undead(i+1,i<n?2:1,0,2,pos),mark:7},0))
 return s
}
test('late positions exactly match tested priority and are stable across swaps',()=>{
 for(const n of [2,4])for(const r of [26,27,28,29]){
  const s=state(n,r),a=formation(s),snapshot=structuredClone(s)
  const targets=suggestedCells(s,a)
  assert.deepEqual([...targets],cells(s,a,'wings','archer',true))
  assert.deepEqual([...targets.values()],[11,31,1,41,21,0,40,20])
  for(const id of [...targets.keys()].slice(0,8-n))assert.equal(R.get(s,id).origin,1)
  for(const id of targets.keys()){
   assert.match(formationTip(s,id),/추천/)
   assert.doesNotMatch(formationTip(s,id),/귀환/)
  }
  assert.deepEqual(s,snapshot)
  for(const [id,p] of [...targets].reverse()){
   if(R.get(s,id).pos!==p)assert.ok(R.move(s,id,p))
   assert.deepEqual([...suggestedCells(s,formation(s))],[...targets])
  }
  for(const id of targets.keys())assert.match(formationTip(s,id),/지금 칸/)
 }
})
test('keep the 26-29 layout scoped and distinguish the separate 31R four-and-four tip',()=>{
 for(const r of [20,21,22,23,24,25,30,31,40,60]){
  const s=state(4,r)
  assert.equal(suggestedCells(s,formation(s)),undefined)
  if(r===31){
   assert.match(formationTip(s,1),/40R 진입 시 권능 .*추천/)
   assert.doesNotMatch(formationTip(state(2,r),1),/추천/)
  }else assert.doesNotMatch(formationTip(s,1),/추천/)
 }
 for(const r of [26,27,28,29]){
  const s=state(4,r),u={...s.army[0],lv:1}
  assert.equal(healingOption({...s,pending:u.id},u),false)
  for(const t of [state(6,r),{...s,mode:'easy'},{...s,portal:false},{...s,frontline:false},
   {...s,pending:1},{...s,dice:{}},{...s,offer:[]},{...s,incoming:1},{...s,phase:'battle'}]){
   assert.equal(suggestedCells(t,formation(t)),undefined)
   assert.doesNotMatch(formationTip(t,1),/추천/)
  }
 }
})
test('only the study can forgo dice correction and full charge is never a reason to skip',()=>{
 for(const n of [0,80,85,95,100]){
  assert.equal(acceptMiss(n,'keep'),false)
  assert.equal(acceptMiss(n,'near'),n>=85&&n<100)
  assert.equal(acceptMiss(n,'bank'),n<100)
 }
})
test('actual advice from 1R agrees with resuming the same 26R entry until defeat',()=>{
 const {row,saved}=play(84083,'04400.2','played',null,true)
 const {row:continued}=play(84083,'04400.2','played',saved)
 assert.ok(row.end>=30)
 assert.deepEqual(continued.w.map(x=>'earlyKill' in x?{...x,earlyKill:null}:x),row.w.slice(9))
 assert.equal(continued.end,row.end)
 assert.ok(continued.dice.every(d=>!d[2]))
 assert.ok(continued.w.every(w=>!w.boss||w.moves===0))
})
