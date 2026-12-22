import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run,ref,response,plan} from './engine.mjs'
import {batch,candidates} from './run.mjs'
import {formationTip} from '../../../king/frontline-note.mjs'
import {healingOption,suggestedCells} from '../../../king/ranged-advice.mjs'
import {formation} from '../../../battle.mjs'
import * as R from '../../../king/run.mjs'
import {dress} from '../../../king/roster.mjs'
import {undead} from '../../../campaign.mjs'
function army(n=4){
 const s=Object.assign(R.fresh(770,undefined,0,'normal'),{diceMode:true,hand:100,next:9})
 R.frontline(s)
 s.r=17
 s.army=plan.standard.map((pos,i)=>dress({...undead(i+1,i<n?2:1,0,2,pos),mark:7},0))
 return s
}
test('advice follows the same eight soldiers through swaps, refresh and partial moves',()=>{
 for(const n of [2,4]){
  const s=army(n)
  const positions=suggestedCells(s,formation(s))
  assert.equal(new Set(positions.values()).size,8)
  for(const [id,pos] of positions){
   const before=structuredClone(s)
   const tip=formationTip(s,id)
   assert.match(tip,/근접 병사가 없/)
   assert.match(tip,/귀환/)
   assert.deepEqual(s,before)
   if(R.get(s,id).pos!==pos){
    assert.ok(tip.includes('왼쪽에서 '+(pos%10+1)+'열, 위에서 '+(Math.floor(pos/10)+1)+'번째'))
    assert.ok(R.move(s,id,pos))
   }
   assert.match(formationTip(s,id),/지금 칸/)
   const copy=JSON.parse(JSON.stringify(s))
   assert.deepEqual(suggestedCells(copy,formation(copy)),positions)
  }
  for(const [id,pos] of positions)assert.equal(R.get(s,id).pos,pos)
 }
})
test('preserve prior advice outside eligible parties, rounds and modes',()=>{
 const s=army()
 for(const state of [army(6),army(3),{...s,r:16},{...s,r:20},{...s,mode:'easy'},
  {...s,mode:'hard'},{...s,offer:[]},{...s,dice:{}},{...s,phase:'battle'},{...s,pending:1}]){
  assert.equal(suggestedCells(state,formation(state)),undefined)
  assert.doesNotMatch(formationTip(state,1),/추천|귀환/)
 }
 for(const r of [17,18,19]){
  assert.match(formationTip({...s,r,hand:99},1),/추천/)
  assert.doesNotMatch(formationTip({...s,r,hand:99},1),/귀환/)
 }
 assert.equal(formationTip(s,999),'')
})
test('healing suggestion only for a pending non-mythic first priest choice in 4+4',()=>{
 const s=army()
 s.pending=1
 const u=s.army[0],before=structuredClone(s)
 assert.ok(healingOption(s,u))
 assert.deepEqual(s,before)
 for(const x of [{lv:2},{g:4},{id:2},{origin:1},{pos:-1}])assert.ok(!healingOption(s,{...u,...x}))
 for(const x of [army(6),army(2),{...s,r:20},{...s,mode:'easy'},{...s,frontline:false}]){
  assert.ok(!healingOption({...x,pending:1},x.army[0]))
 }
})
test('reserve guards protect the last life and preserve the expert fallback',()=>{
 const c={dead:2,hp:75}
 assert.equal(response('reserve',c,100,2,18,'raise'),'hold')
 assert.equal(response('reserve',c,100,1,18,'raise'),'raise')
 assert.equal(response('keep',c,100,3,17,'break'),'break')
 assert.equal(response('save17',c,100,2,18,'raise'),'raise')
 assert.equal(plan.groups.reduce((n,g)=>n+candidates(g).length,0),462)
})
test('full campaign and checkpoint reproduce the same legal route and settlement',()=>{
 const id='02600.3',seed=81001
 const {saved,row}=run(seed,id,ref(id),null,'keep',{save:true})
 const old=structuredClone(saved)
 const layout=[21,11,31,1,41,20,0,40]
 const v=run(seed,id,ref(id),layout,'keep',{start:saved,jobs:row.jobs})
 const full=run(seed,id,ref(id),layout,'keep')
 assert.deepEqual(full.row,v.row)
 assert.deepEqual(saved,old)
 const x=batch(seed,id,['3n/old/keep','3n/back5/keep','3n/back5/save17'])
 assert.deepEqual(x.rows['3n/old/keep'],row)
 assert.deepEqual(x.rows['3n/back5/keep'],full.row)
 assert.ok(v.row.w.some(w=>w[8]))
})
