// Node 24. Reuse the approved engine and the previous in-memory A experiment.
// All experimental decisions start at 21R. No disk or player state writes.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
export const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url)))
export const grid={}
for(const g of plan.growth)for(const d of plan.front)for(const h of plan.heal)for(const f of plan.focus){
 const id='g'+g+'d'+d+'h'+h+f
 grid[id]={id,g,d,h,f}
}
const root=new URL('../../../',import.meta.url)
const ff=new URL('../front-focus/engine.mjs',import.meta.url).href
const audit=new URL('tools/composition-audit.mjs',root).href
const third=new URL('../ranged3/engine.mjs',import.meta.url).href
const opened=new Set()
let arm,extra,choices
export function role(a){
 return a.king&&!a.side&&a.range>=2&&a.g!==4&&
  ((a.origin===1&&a.k===1&&a.line!==4)||(a.origin===2&&[1,3].includes(a.job)))
}
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(![ff,audit,third].includes(url))return m
 opened.add(url)
 let c=String(m.source)
 function patch(a,b){
  assert.equal(c.split(a).length,2,'anchor changed: '+a)
  c=c.replace(a,b)
 }
 if(url===ff){
  patch('ff.focus&&ranged&&!forced&&!kills.length&&t<=globalThis.__ff.ticks',
        'ff.focus&&ranged&&!forced&&kills.length<globalThis.__g26.kills&&t<=globalThis.__g26.ticks')
  patch('ff.guard&&a.side&&!b.side&&!kills.length&&t<=globalThis.__ff.ticks', 'ff.guard&&a.side&&!b.side')
  patch('return n*(1-plan.frontReduction)','return n*(1-globalThis.__g26.reduction())')
 }else if(url===third){
  // Reuse the top-of-preparation checkpoint after actual 20R settlement.
  patch('assert.equal(s.r,17)','assert.equal(s.r,21)')
  patch('waves.length=16','waves.length=20')
  patch('if(s.r===17)globalThis.__r3.checkpoint(s)','if(s.r===21)globalThis.__r3.checkpoint(s)')
  patch('start.r===17','start.r===21')
  patch('Math.max(0,r-16)','Math.max(0,r-(start?20:16))')
 }else{
  patch('target=best(options,u=>{','const growth=globalThis.__g26.training(s,formation)\n      target=best(options,u=>{')
  patch('return progress+(R.progressReady(s,next)?8:0)',
    'return (growth&&u.lv===2 ? globalThis.__g26.bias*u.abs/R.goal(u) : 0)+progress+(R.progressReady(s,next)?8:0)')
 }
 return {...m,source:c}
}})
const E=await import(ff).finally(()=>hook.deregister())
assert.deepEqual(opened,new Set([ff,audit,third]))
const {combatLevel}=await import(new URL('king/gate.mjs',root))
const {rank}=await import(new URL('king/mastery.mjs',root))
globalThis.__g26={
 ticks:plan.seconds*20,kills:plan.kills,bias:plan.bias,reduction:()=>arm.d/100,
 training(s,formation){
  if(!arm.g||s.r<21||s.r%5===0||!E.eligible(s,formation(s)))return false
  choices++
  return true
 }
}
const prev=globalThis.__ff.start
globalThis.__ff.start=(s,initial)=>{
 const trace=prev(s,initial)
 const ok=s.r>=21&&trace.ok
 trace.guard=ok&&!!arm.d
 trace.focus=ok&&arm.f!=='N'
 if(ok&&arm.h)for(const a of initial)if(a.king&&!a.side&&a.origin===2)a.r18Heal=arm.h
 const aim=trace.aim
 if(arm.f==='R')trace.aim=function(a,b,foes,t){
  return role(a)?aim.call(this,a,b,foes,t):b
 }
 return trace
}
const baseCollect=globalThis.__r3.collect
globalThis.__r3.collect=(s,setup,f,w)=>{
 baseCollect(s,setup,f,w)
 if(s.r>=21){
  const total=fn=>s.army.reduce((v,u)=>v+fn(u),0)
  const friends=setup.filter(a=>!a.side)
  extra.push([total(a=>a.abs),total(combatLevel),total(a=>a.preStudy||0),total(rank),
    w.hp,w.atk,w.foeHP,setup.filter(a=>a.side).reduce((v,a)=>v+a.atk,0),
    friends.filter(a=>a.origin===2&&a.g!==4&&[2,5,6].includes(a.job)).length,
    friends.filter(role).length,choices])
  choices=0
 }
}
export function run(seed,id,k,{start=null,save=false,lead='A'}={}){
 const [goal,q]=id.split('.')
 arm=grid[k];assert.ok(arm)
 assert.ok(lead==='A'||lead==='L')
 extra=[];choices=0
 const {row,saved}=E.route(seed,goal,lead,{quota:+q,save,start})
 const j=start?0:4
 assert.equal(extra.length,Math.max(0,row.w.length-j))
 for(const [i,z] of extra.entries()){
  const w=row.w[i+j]
  assert.equal(w[0],21+i)
  assert.equal(w[19],z[3])
  assert.equal(w[26],z[6])
  if(!w[44])assert.ok(!w[40]&&!w[41])
  if(w[27])assert.equal(z[10],0)
  w.push(...z)
 }
 return {row,saved}
}
