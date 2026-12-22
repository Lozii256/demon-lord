// Research process only. Keep the real dice, settlement, growth and combat engine.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
export const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url)))
const root=new URL('../../../',import.meta.url)
const old=new URL('../ranged18/engine.mjs',import.meta.url).href
const audit=new URL('tools/composition-audit.mjs',root).href
const skills=new Set(['응급 치유','집중 치유','성역','구원'])
export const candidates=[]
for(const d of plan.defense)for(const h of plan.recovery)for(const k of plan.elf)
 for(const p of plan.priest)for(const pos of plan.placement)
  candidates.push({d,h,k,p,pos,id:`d${d}h${h}k${k}p${p}-${pos}`})
export const A=candidates.find(c=>c.id==='d30h2k15p0-keep')
export const live={...A,d:0,h:0,k:0,id:'live'}
export const single={...A,id:'A18',only18:true}
export const back={...A,id:'A-back',pos:'back'}
export function find(id){
 const c=[live,single,back,...candidates].find(v=>v.id===id)
 assert.ok(c,id)
 return c
}
export function allowed(s,units,c){
 if(!s.diceMode||!s.portal||s.mode!=='normal'||s.r<17||s.r%10===0||units.some(u=>u.side&&u.champion))return false
 if(c.only18&&s.r!==18||!c.late&&s.r>19)return false
 const own=units.filter(x=>!x.side)
 return own.length===8&&own.every(u=>u.range>=2)
}
const effective=a=>a.max*(1+a.def/100)
const healer=a=>a.origin===2&&a.g!==4&&[2,5,6].includes(a.job)
const front=a=>a.pos===13||a.pos===33
export function protect(s,setup,R,pos){
 if(pos==='keep')return 0
 const own=setup.filter(x=>!x.side)
 const sources=own.filter(x=>healer(x)&&front(x)).sort((a,b)=>a.pos-b.pos)
 const subs=own.filter(x=>!front(x)&&!x.kit.some(k=>skills.has(k))).sort((a,b)=>effective(b)-effective(a)||a.id-b.id)
 let swaps=0
 for(const a of sources){
  const b=subs[0]
  if(!b||pos==='near'&&effective(b)<plan.nearFloor*effective(a))continue
  const cell=R.get(s,a.id).pos
  assert.ok(R.move(s,a.id,R.get(s,b.id).pos))
  assert.equal(R.get(s,b.id).pos,cell)
  subs.shift()
  swaps++
 }
 return swaps
}
let ctx
const opened=new Set()
const hook=registerHooks({load(url,context,next){
 const m=next(url,context)
 if(![old,audit].includes(url))return m
 opened.add(url)
 let src=String(m.source)
 const patch=(anchor,replacement)=>{
  assert.equal(src.split(anchor).length,2,'source mismatch '+anchor)
  src=src.replace(anchor,replacement)
 }
 if(url===old){
  patch("if(s.mode!=='normal'||!s.portal||!s.diceMode||s.r!==18||initial.some(x=>x.side&&x.champion))return false","return globalThis.__r3.gate(s,initial)")
  patch("const team=initial.filter(x=>!x.side)\n return team.length===8&&(policy==='broad'||team.every(x=>x.range>=2))","")
  patch("const model=active?settings:base","const model=active?globalThis.__r3.model():base")
  patch('const raw = n\n      if(model18.d',`if(model18.p && !a.side && a.king && a.origin===2 && a.g!==4 && [1,3,4].includes(a.job) && b.side && !externalHits.has(kind)) n*=1+model18.p/100
      const raw = n
      if(model18.d`)
  patch('value:{kill:kill18,alive:', 'value:{foes:initial.filter(u=>u.side).reduce((v,u)=>v+Math.max(0,u.hp),0),kill:kill18,alive:')
 }else if(url===audit){
  patch('goal=fixedGoal(s,build)',"goal=build.id==='flex'?flexibleGoal(s):fixedGoal(s,build)")
  patch('const s=Object.assign(R.fresh(seed,undefined,0,mode)', 'let s=Object.assign(R.fresh(seed,undefined,0,mode)')
  patch('updateGoal()\n while(s.phase',`if(globalThis.__r3.resume()){
   s=globalThis.__r3.resume()
   assert.equal(s.r,17)
   waves.length=16
  }
  updateGoal()
 while(s.phase`)
  patch('while(s.phase===\'prep\'){',`while(s.phase==='prep'){
   if(s.r===17)globalThis.__r3.checkpoint(s)
   if(s.r>globalThis.__r3.cut()){assert.equal(waves.length,s.r-1);return {r:s.r-1,life:s.life,win:false,nodes:s.nodes,pact:s.pact}}`)
  patch('arrange(s,true)','arrange(s,true); globalThis.__r3.arranged(s,formation(s),R)')
  patch('waves.push(battleSummary(s,setup,result,before,handAction,goal,preHand))',
      'waves.push(battleSummary(s,setup,result,before,handAction,goal,preHand)); globalThis.__r3.collect(s,setup,result,waves.at(-1))')
 }
 return {...m,source:src}
}})
const E=await import(old).finally(()=>hook.deregister())
assert.deepEqual(opened,new Set([old,audit]))
export const {R,formation,chooseHand,choose}=E
globalThis.__r3={
 gate:(s,u)=>allowed(s,u,ctx.c),model:()=>ctx.c,
 resume:()=>ctx.start,cut:()=>ctx.cut,
 checkpoint:s=>{if(ctx.save)ctx.saved=structuredClone(s)},
 arranged(s,u,R){
  if(ctx.observe)ctx.observe(s,u)
  ctx.active=ctx.c!==live&&allowed(s,u,ctx.c)
  ctx.boss=u.some(x=>x.side&&x.champion)
  ctx.moved=ctx.active?protect(s,u,R,ctx.c.pos):0
  if(ctx.active)assert.ok(!ctx.boss&&s.r%10!==0)
  ctx.used=E.counters.used
 },
 collect(s,setup,f,w){
  assert.equal(E.counters.used>ctx.used,ctx.active)
  if(w.r<17)return
  const own=setup.filter(x=>!x.side)
  const inFront=own.filter(u=>front(u)&&healer(u)).length
  const cast=f.stats.filter(x=>!x.side).reduce((n,u)=>n+Object.entries(u.skills||{}).reduce((v,[k,a])=>v+(skills.has(k)?a:0),0),0)
  const priest=w.attackPriest.damage-w.attackPriest.hand
  ctx.data.push([w.r,w.actual,w.win,w.before,w.life,w.handAction,w.t,w.firstDown,f.obs18.kill,
   f.obs18.alive,w.enemyKilled,w.enemyCount,w.damage-w.handDamage,w.taken,w.heal,w.absorbed,priest,cast,
   w.stars3,w.rank,w.front,+ctx.active,ctx.moved,inFront,+healer(own.find(u=>u.id===f.first?.id)||{}),
   f.obs18.foes,w.foeHP,+ctx.boss,s.gold,w.rare])
 }
}
export function run(seed,g,c,{start=null,cut=60,save=false,observe=null}={}){
 assert.ok(Number.isInteger(seed)&&cut>=19&&cut<=60)
 if(start)assert.ok(start.seed===seed&&start.phase==='prep'&&start.r===17)
 ctx={c,start:start&&structuredClone(start),cut,save,observe,data:[]}
 E.set(c===live?E.base:E.option('d30h2k15'))
 const build=g==='flex'?{id:g}:{id:g,goal:[...g].map(Number)}
 const x=E.runBuild(seed,build)
 assert.equal(x.nodes.length,0);assert.equal(x.pact,null)
 const r=Math.min(x.r,cut)
 const row={r,clear:x.win,life:x.life,w:ctx.data}
 assert.equal(row.w.length,Math.max(0,r-16))
 return {row,saved:ctx.saved}
}
