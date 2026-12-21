import test from 'node:test'
import assert from 'node:assert/strict'
import {stageBattle} from './motion.mjs'
import {SAVE_KEY,SAVE_CHAIN,readSave,backupHard} from './save-store.mjs'
import {gateCharge,handChargeRules} from './hand.mjs'
import * as R from './run.mjs'
for(const side of [0,1])test('frontline pursuit mirrors actual movement: '+side,()=>{
 const a={id:1,side,k:0,range:1,x:side?5.3:4.7,y:2,hp:100}
 const front={id:2,side:1-side,k:0,range:1,x:side?4.5:5.5,y:2,hp:100}
 const archer={id:3,side:1-side,k:1,range:4,x:side?1:9,y:2,hp:100}
 const initial=[a,front,archer]
 const frames=Array.from({length:50},(_,t)=>({units:[{...a,x:a.x+(side?-1:1)*Math.max(0,Math.min(3.3,(t-25)*.22)),target:t<25?2:3},...(t<25?[front]:[]),archer].map(u=>({...u}))}))
 stageBattle({initial,frames,events:[{a:1,b:2,t:24,kind:'공격'},{a:1,b:3,t:44,kind:'공격'}],rigged:true},{width:1144,height:714},x=>10*x)
 const at=t=>frames[t].units.find(u=>u.id===1)
 const rangedAt=t=>frames[t].units.find(u=>u.id===3)
 assert.ok(Math.abs(at(24).px-572)<40)
 assert.ok(Math.abs(at(49).px-rangedAt(49).px)<90)
 assert.ok(Math.abs(at(49).px-at(24).px)>180)
 for(const [t] of frames.entries())assert.deepEqual([rangedAt(t).px,rangedAt(t).py],[rangedAt(0).px,rangedAt(0).py])
})
test('save priority, fallback, no legacy deletion, hard collision preserves both',()=>{
 const map=new Map(), storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
 for(const [i,k] of SAVE_CHAIN.entries())map.set(k,JSON.stringify({s:{portal:true,seed:i}}))
 assert.equal(readSave(storage).s.seed,0)
 map.set(SAVE_KEY,'bad');assert.equal(readSave(storage).s.seed,1)
 const original=map.get(SAVE_CHAIN[1])
 backupHard(storage,{s:{portal:true,mode:'hard',seed:42}})
 backupHard(storage,{s:{portal:true,mode:'hard',seed:43}})
 assert.equal(map.get(SAVE_CHAIN[1]),original)
 assert.equal(JSON.parse(map.get(SAVE_KEY+'-hard-backup')).s.seed,42)
 assert.ok([...map.values()].some(v=>v.includes('"seed":43')))
})
test('exclusive charge rules and displayed bonus',()=>{
 const s=Object.assign(R.fresh(1,undefined,0,'easy'),{diceMode:true,hand:0})
 for(const [r,expected] of [[5,10],[10,25],[20,100],[30,100]]){
  s.r=r;s.hand=0;gateCharge(s);gateCharge(s);assert.equal(s.hand,expected)
 }
 assert.match(handChargeRules().join(' '),/20·30R.*100%p/)
})
for(const side of [0,1])test('real recorded melee reaches surviving ranged in engine and replay '+side,()=>{
 const s=Object.assign(R.fresh(1,undefined,0,'normal'),{diceMode:true,hand:0})
 R.frontline(s)
 s.enemy=side?[{...s.enemy[0],id:100,k:6,pos:16,pressure:[300,300]}]:
  [{...s.enemy[0],id:100,k:6,pos:16,pressure:[8,3]},{...s.enemy[0],id:101,k:1,pos:19,pressure:[80,3]}]
 if(side)s.army=s.army.slice(0,2)
 const c=R.start(s,true)
 stageBattle({initial:c.frames[0].units,frames:c.frames,events:c.events,rigged:true},{width:1144,height:714},x=>10*x)
 const hits=c.events.filter(e=>e.kind==='공격'&&(side?e.a===100&&e.b===2:e.a===1&&e.b===101))
 assert.ok(hits.length)
 for(const e of hits){
  const units=c.frames[e.t].units
  const a=units.find(u=>u.id===e.a), b=units.find(u=>u.id===e.b)
  if(!a||!b)continue
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<=a.range+.001)
  assert.ok(Math.hypot(a.px-b.px,a.py-b.py)<100)
 }
})
