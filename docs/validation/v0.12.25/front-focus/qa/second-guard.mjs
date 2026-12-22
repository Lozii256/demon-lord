// Compare true targeting windows of A, AF and AF2 on fixed initial seeds.
// Run from repository root, Node 24. Capture stdout as second-guard.json.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const battle=pathToFileURL('battle.mjs').href
const engine=pathToFileURL('tools/balance-search/front-focus/engine.mjs').href
const follow=pathToFileURL('tools/balance-search/front-focus/second.mjs').href
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==battle&&url!==engine)return m
 let c=String(m.source)
 const patch=(a,b)=>{assert.equal(c.split(a).length,2);c=c.replace(a,b)}
 if(url===battle){
  patch('markRoll = rng(s.seed, s.r, 853)','markRoll = rng(s.seed, s.r, 853); globalThis.Q2.open(s)')
  patch('const forced=a.until>t&&a.taunt?.hp>0','const forced=a.until>t&&a.taunt?.hp>0; if(ranged)globalThis.Q2.target(t,a,b||near,foes)')
  patch('if(ranged)continue','if(ranged)globalThis.Q2.match(a); if(ranged)continue')
  patch("emit('사망', a, u)","globalThis.Q2.death(u); emit('사망', a, u)")
 }else{
  patch('assert.ok(plan.fixedArms.includes(id))','assert.ok(plan.fixedArms.includes(id)); globalThis.Q2.arm(id)')
  patch('assert.ok(plan.campaign.includes(id))','assert.ok(plan.campaign.includes(id)); globalThis.Q2.arm(null)')
 }
 return {...m,source:c}
}})
let replay,dead,expected,current
const counts={A:0,AF:0,AF2:0,targets:0,beforeFirst:0,afterFirst:0,afterSecond:0,changes:0,extendedChanges:0}
globalThis.Q2={
 arm:id=>{replay=id;if(id)counts[id==='A'?id:globalThis.__killLimit===1?'AF':'AF2']++},
 open:s=>{dead=[];current=replay&&s.r===18},
 death:u=>{if(current&&u.side&&!u.owner)dead.push(u.id)},
 target(t,a,b,foes){
  if(!current)return
  expected=b
  counts.targets++
  if(a.side||!a.king||a.range<2||!b||b.hp<=0||t>160||(a.until>t&&a.taunt?.hp>0))return
  if(dead.length===0)counts.beforeFirst++
  if(dead.length===1)counts.afterFirst++
  if(dead.length>=2)counts.afterSecond++
  if(replay!=='AF'||dead.length>=globalThis.__killLimit)return
  const d=x=>Math.hypot(a.x-x.x,a.y-x.y)
  if(d(b)>a.range)return
  const actual=foes.filter(x=>x.hp>0&&d(x)<=a.range).concat(b)
  expected=actual.sort((p,q)=>p.hp-q.hp||p.id-q.id)[0]
  if(expected.id!==b.id){
   counts.changes++
   if(dead.length===1)counts.extendedChanges++
  }
 },
 match(a){if(current)assert.equal(a.target?.id,expected?.id)}
}
const messages=[]
const print=console.log
console.log=s=>messages.push(JSON.parse(s))
for(const seed of [78001,78002,78004,78005]){
 process.argv.splice(2,2,String(seed-78001),'100')
 await import(follow+'?seed='+seed)
}
hook.deregister()
assert.equal(messages.length,12)
assert.equal(counts.A,counts.AF)
assert.equal(counts.A,counts.AF2)
assert.ok(counts.A>0&&counts.extendedChanges>0&&counts.afterSecond>0)
const outcomes=messages.filter(x=>x.tests.A).map(x=>[x.id,x.seed,x.tests.A[0],x.tests.AF[0],x.tests.AF2[0],x.tests.AF[5]])
assert.ok(outcomes.some(x=>x[3]&&!x[4])&&outcomes.some(x=>!x[3]&&x[4]))
print(JSON.stringify({status:'PASS',counts,outcomes},null,2))
