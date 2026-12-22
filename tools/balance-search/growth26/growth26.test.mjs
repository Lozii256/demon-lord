import {test} from 'node:test'
import assert from 'node:assert/strict'
import {grid,run,role,plan} from './engine.mjs'
const {chooseTarget}=await import('../front-focus/engine.mjs')

test('24 distinct arms, selection seeds separate from validation',()=>{
 assert.equal(Object.keys(grid).length,24)
 assert.ok(plan.train[1]<plan.test[0]&&plan.train[1]<plan.mixed[0])
 assert.deepEqual(grid[plan.anchor],{id:plan.anchor,g:0,d:0,h:0,f:'N'})
})
test('restricted focus omits protected units and respects range, taunt and ties',()=>{
 const a={king:true,side:0,origin:1,k:1,g:2,line:2,range:3,x:0,y:0}
 assert.ok(role(a)&&role({...a,origin:2,job:3}))
 for(const x of [{king:false},{side:1},{range:1},{line:4},{k:0},{g:4},
    ...[2,4,5,6].map(job=>({origin:2,job}))])assert.ok(!role({...a,...x}))
 const b={x:0,y:2,hp:20,id:3},c={...b,hp:12,id:2},d={...c,id:1},out={...b,hp:1,y:4}
 const foes=[b,c,out,d]
 assert.equal(chooseTarget(a,b,foes,3),d)
 assert.equal(chooseTarget(a,out,foes,3),out)
 assert.equal(chooseTarget({...a,until:4,taunt:b},b,foes,3),b)
})
test('21R checkpoint matches uninterrupted runs, no mutation or boss override',()=>{
 const seed=75002,id='04400.2'
 const {row,saved}=run(seed,id,plan.anchor,{save:true})
 const old=structuredClone(saved)
 assert.equal(saved.r,21)
 for(const key of [plan.anchor,'g1d30h2R','g0d30h2B']){
  const full=run(seed,id,key).row
  const tail=run(seed,id,key,{start:saved}).row
  assert.deepEqual(saved,old)
  assert.deepEqual(full.w.slice(0,4),row.w.slice(0,4))
  assert.deepEqual(tail,{...full,w:full.w.slice(4)})
  assert.ok(tail.w.some(w=>w[27]))
  for(const w of tail.w)if(w[27])for(const i of [21,40,41,44,55])assert.equal(w[i],0)
  if(key===plan.anchor)assert.ok(tail.w.every(w=>!w[40]&&!w[41]&&!w[55]))
  else assert.ok(tail.w.some(w=>w[40])&&tail.w.some(w=>w[41]))
 }
})
test('no late intervention in a short route or in a permanently mixed army',()=>{
 for(const [id,seed] of [['02600.2',80001],['24200.2',80001]]){
  const a=run(seed,id,plan.anchor,{lead:'L'}).row
  assert.ok(id==='02600.2'?a.r<21:a.r>=21&&!a.w.some(w=>w[44]))
  assert.deepEqual(a,run(seed,id,'g1d30h2B',{lead:'L'}).row)
 }
})
