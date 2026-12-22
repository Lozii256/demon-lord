// Observe individual Focused Heal packets. This hook only reads the normal queue.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [dir,records]=process.argv.slice(2)
const engine=pathToFileURL('battle.mjs').href, skills=pathToFileURL('king/skills.mjs').href
const session=registerHooks({load(url,ctx,next){
 const mod=next(url,ctx)
 if(url!==engine&&url!==skills)return mod
 let src=String(mod.source)
 const observe=(anchor,text)=>{
   assert.equal(src.split(anchor).length,2)
   src=src.replace(anchor,text)
 }
 if(url===skills){
  observe('if (j === 2) shield(x, 0.075)',`if (j === 2) {
    const previous = x.shield
    shield(x, 0.075)
    if(name==='집중 치유')globalThis.watchGrant(x.heals.at(-1), t, a.id, x.id, previous, x.shield)
  }`)
 }else{
  observe('for (const [a, n, drain, mark, source, trained] of u.heals || []) {',`for (const packet of u.heals || []) {
    const [a, n, drain, mark, source, trained] = packet
    globalThis.watchResolve(packet,t,u)`)
 }
 return {...mod,source:src}
}})
const R=await import(pathToFileURL('king/run.mjs')).finally(()=>session.deregister())
for(const row of readFileSync(records,'utf8').trim().split('\n').map(JSON.parse)){
 if(row.r!==18)continue
 const {s}=JSON.parse(readFileSync(dir+'/'+row.seed+'-18.json'))
 const meta=new WeakMap(),casts=[]
 globalThis.watchGrant=(packet,t,a,b,was,now)=>{
  assert.ok(packet&&packet[0].id===a&&packet[1]>0)
  const h={t,a,b,raw:packet[1],was,now}
  meta.set(packet,h)
  casts.push(h)
 }
 globalThis.watchResolve=(packet,t,u)=>{
  const h=meta.get(packet)
  if(!h)return
  assert.equal(h.t,t)
  assert.equal(h.b,u.id)
  h.dead=u.hp<=0
  h.net=h.dead?0:Math.min(h.raw,u.max-u.hp)
 }
 const f=R.start(s,true)
 assert.deepEqual(casts.map(h=>[h.t,h.a,h.b,'집중 치유']),row.casts.filter(c=>c[3]==='집중 치유'))
 assert.deepEqual([f.time,f.first.time*20,f.kills],[row.duration,row.deaths[0][0],row.kills.map(y=>y[1])])
 const own=f.stats.filter(x=>!x.side)
 for(const [k,col] of [['taken','taken'],['heal','heal'],['damage','dealt'],['absorbed','absorbed']])
  assert.equal(own.reduce((n,u)=>n+u[k],0),row[col])
 for(const h of casts){
  assert.ok(Number.isFinite(h.net))
  const matches=f.events.filter(e=>e.kind==='회복'&&e.t===h.t&&e.a===h.a&&e.b===h.b&&e.value===h.net)
  if(h.net>0)assert.ok(matches.length)
 }
 console.log(JSON.stringify({seed:row.seed,casts}))
}
