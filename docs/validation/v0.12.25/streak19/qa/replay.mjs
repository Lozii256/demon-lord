// Run by audit.mjs in an isolated process loading only the base checkout.
// Reproduce every battle from the seed. Replace only recorded legal input choices.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {registerHooks} from 'node:module'
const src=pathToFileURL('tools/composition-audit.mjs').href
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const stats={runs:0,rounds:0,boss:0,evolves:0,moveCalls:0,choices:0,changedPromotion:0,changedLayout:0,changedHand:0}
let script,b
const h=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==src)return m
 let code=String(m.source)
 const sub=(old,now)=>{assert.equal(code.split(old).length,2,old);code=code.replace(old,now)}
 sub('goal=fixedGoal(s,build)',"goal=build.id==='flex'?flexibleGoal(s):fixedGoal(s,build)")
 sub('R.evolve(s,expertPath(s,u,goal))','R.evolve(s,globalThis.pristine.branch(s,u,expertPath(s,u,goal)))')
 sub('arrange(s,true)','arrange(s,true); globalThis.pristine.deploy(s,formation(s),R)')
 sub('const k=chooseHand(s,c,policy)','const k=globalThis.pristine.hand(s,c,chooseHand(s,c,policy))')
 sub('assert.ok(R.settle(s,result))','globalThis.pristine.pre(s,result); assert.ok(R.settle(s,result)); globalThis.pristine.post(s)')
 return {...m,source:code}
}})
const {runBuild}=await import(src).finally(()=>h.deregister())
const opening=s=>s.r>=17&&s.r<=19
globalThis.pristine={
 branch(s,u,original){
  const [r,id,slot]=script.evo.shift()
  assert.deepEqual([r,id],[s.r,u.id]);stats.evolves++
  if(original!==slot){
   assert.equal(u.origin,2)
   assert.ok(u.g!==4&&u.lv<3)
   stats.changedPromotion++
  }
  return slot
 },
 deploy(s,initial,R){
  b=script.waves.shift()
  assert.equal(s.r,b.r)
  const team=initial.filter(x=>!x.side)
  const ids=team.map(x=>x.id).sort((x,y)=>x-y)
  assert.deepEqual(ids,b.pos.map(x=>x[0]).sort((x,y)=>x-y))
  if(b.pos.some(([id,p])=>R.get(s,id).pos!==p)){
   assert.ok(opening(s)&&team.length===8&&team.every(x=>x.range>=2))
   assert.ok(!initial.some(x=>x.side&&x.champion))
   stats.changedLayout++
   for(const [id,p] of b.pos)if(R.get(s,id).pos!==p){assert.ok(R.move(s,id,p));stats.moveCalls++}
  }
  assert.equal(sha(s),b.start)
  if(initial.some(x=>x.side&&x.champion))stats.boss++
 },
 hand(s,c,standard){
  stats.choices++
  assert.equal(s.hand,100)
  if(standard!==b.action){assert.ok(opening(s));stats.changedHand++}
  return b.action
 },
 pre(s,f){
  assert.equal(sha(s),b.pre)
  assert.equal(sha(f),b.result)
  assert.equal(s.handDecision?.key??null,b.action)
 },
 post(s){
  assert.equal(sha(s),b.post);stats.rounds++
 }
}
for(script of JSON.parse(readFileSync(0,'utf8'))){
 const {seed,id}=script
 const x=runBuild(seed,id==='flex'?{id}:{id,goal:[...id].map(Number)})
 assert.ok(!script.evo.length&&!script.waves.length)
 assert.deepEqual([x.r,x.life,x.win],script.end)
 stats.runs++
}
console.log(JSON.stringify(stats))
