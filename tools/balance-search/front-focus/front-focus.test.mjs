import test from 'node:test'
import assert from 'node:assert/strict'
import {eligible,chooseTarget,route,replay,plan} from './engine.mjs'

test('eight ranged, normal dice and no boss or mixed formation',()=>{
 const team=Array.from({length:8},()=>({range:2}))
 const s={frontline:true,diceMode:true,portal:true,mode:'normal',r:18}
 for(let r=1;r<=60;r++)assert.equal(eligible({...s,r},team),r>=17&&r%5!==0)
 for(const change of [{mode:'easy'},{mode:'hard'},{frontline:false},{portal:false},{diceMode:false}]){
  assert.ok(!eligible({...s,...change},team))
 }
 assert.ok(!eligible(s,[...team,{side:1,champion:21}]))
 assert.ok(!eligible(s,team.slice(1)))
 assert.ok(!eligible(s,[...team.slice(1),{range:1.9}]))
})

test('opening focus respects range, living targets, taunts and stable tie-breaks',()=>{
 const a={x:0,y:0,range:2,king:true}
 const b={x:2,y:0,hp:20,id:1}
 const weak={...b,id:3,hp:7}
 const foes=[{...b,id:5,hp:7},{...weak,hp:0},{...weak,x:2.01,hp:1},weak,b]
 assert.equal(chooseTarget(a,b,foes,10),weak)
 for(const x of [{until:11,taunt:b},{side:1},{king:false},{range:1.5}]){
  assert.equal(chooseTarget({...a,...x},b,foes,10),b)
 }
 const far={...b,x:2.01}
 assert.equal(chooseTarget(a,far,foes,10),far)
})

test('single-state replay preserves the original and the unmodified A route',()=>{
 const states=new Map()
 const {row}=route(75002,'04400','A',{states})
 assert.ok(states.has(18)&&states.has(23))
 for(const r of [18,23]){
  const s=states.get(r),copy=structuredClone(s)
  const w=row.w[r-17]
  const saved=[2,3,5,6,7,8,9,10,12,13,14,15].map(i=>w[i]).concat(w.slice(30))
  for(const k of plan.fixedArms){
   const v=replay(s,k)
   if(k===(r===18?'A':'L'))assert.deepEqual(v,saved)
   assert.ok(k.includes('F')||!v[22])
   assert.ok(k.includes('P')||!v[23])
  }
  assert.deepEqual(s,copy)
 }
})

test('after-20 variant is identical through boss settlement and restores the checkpoint',()=>{
 const {row,saved}=route(75002,'04400','A',{save:true})
 const snap=structuredClone(saved)
 const later=route(75002,'04400','A+PF',{start:saved}).row
 assert.deepEqual(later.w.slice(0,4),row.w.slice(0,4))
 assert.ok(later.w.some(w=>w[0]>20&&w[41]>0))
 assert.ok(later.w.filter(w=>w[27]).every(w=>!w[21]&&!w[40]&&!w[41]))
 assert.deepEqual(saved,snap)
})
