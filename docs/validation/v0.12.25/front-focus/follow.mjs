// Post-selection probe, no changes on disk. Run from the checkout root.
import {registerHooks} from 'node:module'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const file=path=>pathToFileURL(path).href
const engine=file('tools/balance-search/front-focus/engine.mjs'),battle=file('battle.mjs')
const previous=execFileSync('xz',['-dc',fileURLToPath(new URL('minimum.jsonl.xz',import.meta.url))],{encoding:'utf8'}).trim().split('\n').map(JSON.parse)
const exact=previous.filter(x=>x.actual==='02600')
assert.ok(exact.length===59 && exact.every(x=>x.healers===3))
let current,override={}
const front=u=>!u.side && (u.pos===13||u.pos===33)
const add=(xs,fn)=>xs.reduce((n,x)=>n+fn(x),0)
globalThis.__extraFF={
 adjust:c=>({...c,...override}),
 reset(){current={at:null,next:null,after:null}},
 tick(t,initial,kills){
   if(!kills.length)return
   if(!current.at||t===current.at[0]+60){
    const own=initial.filter(x=>!x.side),line=own.filter(front),hp=x=>Math.max(0,x.hp)
    const activeHealers=own.filter(x=>x.hp>0&&x.origin===2&&x.g!==4&&[2,5,6].includes(x.job))
    const values=[t,add(line,hp),add(line,u=>u.max),line.filter(u=>u.hp>0).length,
       own.filter(u=>u.hp>0).length,activeHealers.length,add(line,u=>u.log.taken),add(own,u=>u.log.taken),
       add(own,u=>u.log.heal),add(own,u=>u.log.damage-(u.log.handDamage||0))]
    if(!current.at)current.at=values
    else current.after=values
   }
   if(current.next==null&&new Set(kills).size>=2)current.next=t/20
 }
}
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==engine&&url!==battle)return m
 let c=String(m.source)
 const patch=(a,b)=>{assert.equal(c.split(a).length,2,a);c=c.replace(a,b)}
 if(url===engine)patch('control.model=()=>E.A','control.model=()=>globalThis.__extraFF.adjust(E.A)')
 else {
   const a='export function fight(s, record = false) {',b='live = live.filter((x) => x.hp > 0)'
   patch(a,a+'\n  if(s.r===18)globalThis.__extraFF.reset()')
   patch(b,b+'\n    if(s.r===18)globalThis.__extraFF.tick(t,initial,kills)')
 }
 return {...m,source:c}
}})
const {route,replay,plan}=await import(engine).finally(()=>hook.deregister())
assert.equal(plan.openingTicks,160)
const arms=[['A','A',{},'d30h2k15'],['F','F',{}],['AF','AF',{}],
 ['A-noK','A',{k:0},'d30h2k0'],['AF-noK','AF',{k:0}],
 ['A-d20','A',{d:20},'d20h2k15'],['AF-d20','AF',{d:20}]]
for(const x of exact){
 const states=new Map(),seed=x.seed
 override={}
 const {row}=route(seed,'02600','A',{states,quota:3})
 assert.equal(row.r,x.r)
 const pre=states.get(18),w=row.w[1]
 assert.ok(pre&&w[1]==='02600'&&pre.seed===seed&&pre.r===18&&pre.hand===x.hand)
 const results={}
 for(const [key,policy,delta,reference] of arms){
  override=delta
  current=null
  const v=replay(pre,policy)
  assert.ok(current&&v[26]===1&&!v[23]&&v.length===27)
  assert.equal(current.at?current.at[0]/20:null,v[5])
  assert.equal(current.next!=null,v[7]>=2)
  if(key==='A')assert.deepEqual(v,[2,3,5,6,7,8,9,10,12,13,14,15].map(i=>w[i]).concat(w.slice(30)))
  if(reference)assert.deepEqual(v.slice(0,12),x.tests[reference].slice(0,12))
  results[key]={v,...current}
 }
 console.log(JSON.stringify({seed,results}))
}
