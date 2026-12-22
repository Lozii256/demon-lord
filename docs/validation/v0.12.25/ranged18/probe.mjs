// Node 24, run in repository. Supply path to clean fb7188d archive and optional shortlisted option ID.
// Observe real legal preparations through a read-only hook on the pristine audit runner.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const [archive,pick='d30h2k15']=process.argv.slice(2)
const clean=f=>pathToFileURL(resolve(archive,f)).href
const staged=new Map(),captured=new Set([clean('tools/bot-audit-zero.mjs'),clean('tools/composition-audit.mjs')])
let name
globalThis.captureQA=s=>{
 if(s.r>=17&&s.r<=20||s.r===40||s.r===60)staged.set(name+'/'+s.r,structuredClone(s))
}
const h=registerHooks({load(id,context,next){
 const r=next(id,context)
 if(!captured.has(id))return r
 const start='let result=R.start(s,false)'
 assert.equal(String(r.source).split(start).length,2)
 return {...r,source:String(r.source).replace(start,'globalThis.captureQA(s);'+start)}
}})
const cleanR=await import(clean('king/run.mjs')),hand=await import(clean('king/hand.mjs'))
const {runBuild,chooseHand}=await import(clean('tools/composition-audit.mjs'))
const {run}=await import(clean('tools/bot-audit-zero.mjs'))
h.deregister()
for(const [id,seed] of [['04400',1],['04400',10],['04400',71012],['04400',73089],['02600',73066],['04202',73008],['04220',73009]]){
 name=id+'-'+seed
 runBuild(seed,{id,goal:[...id].map(Number)})
 assert.ok(staged.has(name+'/18'))
}
for(const mode of ['easy','normal']){
 name=mode
 run(mode==='normal'?3:2,mode,'expert')
 assert.ok(staged.has(name+'/18')&&staged.has(name+'/20'))
}
delete globalThis.captureQA
const E=await import(pathToFileURL('tools/balance-search/ranged18/engine.mjs'))
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
assert.equal(new Set(E.grid.map(c=>c.id)).size,90)
assert.equal(E.base.id,'d0h0k0')
assert.ok(E.plan.training.every(([a,b])=>E.plan.holdout.every(([x,y])=>b<x||y<a)))
const metrics={states:0,comparisons:0,enabled:0,cleanMatches:0,recordedFights:0,recordedCasts:0,handUses:0,excluded:[],observed:[]}
const healing=new Set(['응급 치유','집중 치유','성역','구원'])
function play(src,R,H,c,rec,scope){
 const s=structuredClone(src)
 if(c)E.set(c,scope)
 function check(res){
  if(!c)return
  assert.ok(!Object.keys(res).includes('obs18'))
  assert.equal(res.obs18.kill!==null,res.kills.length>0)
  if(!rec)return
  const first=res.events.find(e=>e.kind==='사망'&&res.kills.includes(e.b))
  assert.equal(res.obs18.kill,first?first.t/20:null)
  const units=res.frames.at(-1).units
  const own=res.stats.filter(u=>!u.side)
  assert.equal(res.obs18.alive,units.filter(u=>!u.side&&!u.owner&&u.hp>0).length)
  const casts=own.reduce((n,u)=>n+Object.entries(u.skills||{}).filter(([k])=>healing.has(k)).reduce((t,[k,a])=>t+a,0),0)
  assert.equal(casts,res.events.filter(e=>healing.has(e.kind)&&own.some(u=>u.id===e.a)).length)
  metrics.recordedFights++
  metrics.recordedCasts+=casts
 }
 const first=R.start(s,rec)
 check(first)
 let f=first,action=null
 if(!first.win&&first.crisis){
  action=chooseHand(s,first.crisis,'expert')
  assert.ok(H.choose(s,first.crisis,action))
  if(action!=='hold'){f=R.resumeBattle(s,rec);check(f);if(c&&rec)metrics.handUses++}
 }
 const summarize=res=>({r:res.r,t:res.time,win:res.win,first:res.first,kills:res.kills,stats:res.stats,crisis:res.crisis})
 const comparable=digest({pre:summarize(first),post:summarize(f),action})
 const diagnostics=digest([first.obs18,f.obs18])
 assert.ok(R.settle(s,f))
 assert.ok(!JSON.stringify(s).includes('obs18')&&!JSON.stringify(s).includes('r18Heal'))
 return {comparable,diagnostics,settled:digest(s)}
}
const options=[...new Set(['d0h0k0','d30h0k0','d0h2k0','d0h0k45',pick,'d50h2k60'])].map(E.option)
const entries=['04400-1/18','04400-10/18','04400-71012/18','04400-73089/18','02600-73066/18','04202-73008/18','04220-73009/18','04400-1/17','04400-10/19','easy/18','easy/20','normal/20']
for(const key of ['normal/40','normal/60'])if(staged.has(key))entries.push(key)
for(const key of entries){
 const src=staged.get(key)
 assert.ok(src,key)
 const clean=play(src,cleanR,hand,null,false)
 metrics.states++
 const setup=E.formation(src),eligible=src.mode==='normal'&&src.r===18
 if(src.r===20||src.r===40||src.r===60)assert.ok(setup.some(u=>u.side&&u.champion),key)
 const ranged=setup.every(x=>x.side||x.range>=2)
 assert.equal(setup.filter(x=>!x.side).length,8)
 if(!eligible)metrics.excluded.push(key)
 const scopes=eligible&&!ranged?['broad','ranged']:['broad']
 const variant=eligible?options:[E.base,E.option('d50h2k60')]
 for(const c of variant)for(const scope of scopes){
  const intended=eligible&&c!==E.base&&(scope==='broad'||ranged)
  const {used,battles}=E.counters
  const fast=play(src,E.R,E,c,false,scope)
  const rec=play(src,E.R,E,c,true,scope)
  assert.equal(E.counters.used-used,intended?E.counters.battles-battles:0)
  assert.equal(fast.comparable,rec.comparable)
  assert.equal(fast.diagnostics,rec.diagnostics)
  metrics.comparisons++
  if(!intended){
   assert.equal(clean.comparable,fast.comparable)
   assert.equal(clean.settled,fast.settled)
   metrics.cleanMatches++
  }else{
   metrics.enabled++
   if(clean.comparable!==fast.comparable&&!metrics.observed.includes(c.id))metrics.observed.push(c.id)
  }
 }
}
assert.equal(metrics.observed.length,options.length-1)
assert.ok(metrics.handUses>0)
console.log(JSON.stringify(metrics,null,2))
