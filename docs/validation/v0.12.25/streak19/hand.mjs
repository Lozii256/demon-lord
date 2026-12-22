// Counterfactual actions are computed on copies and never used for the campaign decision.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const url=path=>pathToFileURL(path).href
const audit=url('tools/composition-audit.mjs')
let loaded=0,quota,rounds
const hook=registerHooks({load(href,context,next){
 const m=next(href,context)
 if(href!==audit)return m
 loaded++
 let src=String(m.source)
 function patch(from,to){
  assert.equal(src.split(from).length,2)
  src=src.replace(from,to)
 }
 patch('right<(goal[2]?2:1)','right<(goal[2]?globalThis.__handProbe.quota():1)')
 const pre='const preHand=result'
 patch(pre,pre+'\n   globalThis.__handProbe.check(s,setup,before,preHand)')
 const settle='assert.ok(R.settle(s,result))'
 patch(settle,settle+'\n   globalThis.__handProbe.settled(s,result,handAction)')
 return {...m,source:src}
}})
const {runBuild,chooseHand}=await import(audit).finally(()=>hook.deregister())
assert.equal(loaded,1)
const R=await import(url('king/run.mjs'))
const {choices,choose}=await import(url('king/hand.mjs'))
const snapshot=f=>[f.win,f.time,new Set(f.kills).size,f.first?.time??null]
globalThis.__handProbe={
 quota:()=>quota,
 check(s,setup,before,pre){
  const r=s.r,c=pre.crisis
  const foes=setup.filter(u=>u.side),own=setup.filter(u=>!u.side)
  const info={r,life:s.life,before,charge:s.hand,natural:pre.win,crisis:!!c}
  rounds.push(info)
  assert.equal(r,rounds.length)
  if(r<17||r>19)return
  assert.equal(s.hand,before)
  assert.ok(!foes.some(u=>u.champion))
  info.ranged=own.length===8&&own.every(u=>u.range>=2)
  info.actual=Array.from({length:5},(_,i)=>own.filter(u=>u.origin===i).length).join('')
  if(!c)return
  assert.equal(s.hand,100)
  info.reason=c.reason;info.casting=c.casting;info.tick=c.at
  info.alive=c.alive;info.dead=c.dead;info.hp=c.hp
  info.max=foes.reduce((v,a)=>v+a.max,0)
  info.expert=pre.win?null:chooseHand(s,c,'expert')
  info.probes={}
  const state=structuredClone(s)
  for(const [key] of choices(c)){
   const alt=structuredClone(s)
   assert.ok(choose(alt,c,key))
   assert.equal(alt.hand,key==='hold'?100:0)
   const f=key==='hold'?pre:R.resumeBattle(alt,false)
   assert.equal(f.r,r)
   info.probes[key]=snapshot(f)
  }
  assert.deepEqual(s,state)
 },
 settled(s,f,action){
  const z=rounds.at(-1)
  z.final=f.win;z.post=s.hand;z.action=action
  assert.equal(s.hand,action&&action!=='hold'?0:z.charge)
  if(z.probes){
   assert.equal(action,z.expert)
   assert.deepEqual(z.probes[action??'hold'],snapshot(f))
  }else if(z.r>=17&&z.r<=19)assert.equal(action,null)
 }
}
for(let seed=81001;seed<=81024;seed++)for(const id of ['04400.2','02600.3','06200.2']){
 const [goal,q]=id.split('.')
 rounds=[];quota=+q
 const row=runBuild(seed,{id:goal,goal:[...goal].map(Number)})
 assert.equal(row.nodes.length,0);assert.equal(row.pact,null)
 assert.equal(row.r,rounds.length)
 console.log(JSON.stringify({id,seed,r:row.r,clear:row.win,life:row.life,rounds:rounds.slice(0,25)}))
}
