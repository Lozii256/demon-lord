// Node 24. Only instrument the expert player. No hooks on game or battle modules.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
export const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url)))
export const ref=id=>id.split('.')[1]+'n'
export function heals(id){
 const base=ref(id)
 return [...new Set([base,...plan.quotas[id].map(q=>q+'n'),base[0]+'s',base[0]+'o'])]
}
const url=new URL('../../composition-audit.mjs',import.meta.url).href
let loaded=0,ctx
const hooks=registerHooks({load(u,c,next){
 const m=next(u,c)
 if(u!==url)return m
 loaded++
 let code=String(m.source)
 function patch(a,b){
  assert.equal(code.split(a).length,2,'bot anchor '+a)
  code=code.replace(a,b)
 }
 patch('const s=Object.assign(R.fresh','let s=Object.assign(R.fresh')
 patch('goal=fixedGoal(s,build)',"goal=build.id==='flex'?flexibleGoal(s):fixedGoal(s,build)")
 patch('R.evolve(s,expertPath(s,u,goal))','R.evolve(s,globalThis.__s19.job(s,u,expertPath(s,u,goal)))')
 patch("updateGoal()\n while(s.phase==='prep'){",`if(globalThis.__s19.start()){
   s=globalThis.__s19.start()
   waves.length=16
  }
  updateGoal()
 while(s.phase==='prep'){
   if(s.r===17)globalThis.__s19.save(s)`)
 patch('arrange(s,true)','arrange(s,true)\n   globalThis.__s19.place(s,formation,R)')
 patch('const k=chooseHand(s,c,policy)','const k=globalThis.__s19.hand(s,c,chooseHand(s,c,policy))')
 patch('assert.ok(R.settle(s,result))','assert.ok(R.settle(s,result))\n   globalThis.__s19.collect(waves.at(-1),setup,s,result)')
 return {...m,source:code}
}})
const E=await import(url).finally(()=>hooks.deregister())
assert.equal(loaded,1)
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0,24)
export function promote(h,[r,id,lv,job,right,fallback]){
 if(lv===1)return +(right<+h[0])
 if(job===2&&h[1]!=='n')return +(h[1]==='o')
 return fallback
}
export function response(rule,c,hp,life,r,fallback){
 if(rule==='keep')return fallback
 if(rule==='save17'&&life>1&&r===17)return 'hold'
 if(rule==='reserve'&&life>1&&c.hp>=.75*hp)return 'hold'
 if(rule==='bank'&&life>1)return 'hold'
 if(rule==='raise'&&c.dead)return 'raise'
 if(rule==='break')return 'break'
 if(rule==='rage')return 'rage'
 return fallback
}
globalThis.__s19={
 start:()=>ctx.start,
 save(s){if(ctx.save)ctx.saved=structuredClone(s)},
 job(s,u,fallback){
  if(u.origin!==2||u.g===4||u.lv===3||ctx.mixed)return fallback
  const right=s.army.filter(a=>a!==u&&a.origin===2&&a.lv>=2&&[2,5,6].includes(a.job)).length
  const x=[s.r,u.id,u.lv,u.job,right,fallback]
  const k=promote(s.r<=19?ctx.h:ctx.standard,x)
  ctx.jobs.push([...x,k])
  return k
 },
 place(s,formation,R){
  ctx.choice=null
  ctx.ok=false
  if(ctx.mixed||s.r<17||s.r>19)return
  const all=formation(s),team=all.filter(a=>!a.side)
  if(team.length!==8||team.some(a=>a.range<2))return
  assert.ok(s.diceMode&&s.mode==='normal'&&s.portal&&s.frontline&&!all.some(a=>a.champion))
  ctx.ok=true
  ctx.foeHP=all.filter(a=>a.side).reduce((v,a)=>v+a.max,0)
  const layout=ctx.layout
  if(!layout)return
  const ordered=plan.standard.map(pos=>team.find(a=>a.pos===pos).id)
  assert.equal(new Set(layout).size,8)
  ordered.forEach((id,i)=>{
   if(R.get(s,id).pos!==layout[i])assert.ok(R.move(s,id,layout[i]))
  })
  assert.deepEqual(ordered.map(id=>R.get(s,id).pos),layout)
 },
 hand(s,c,fallback){
  if(!ctx.ok)return fallback
  const k=response(ctx.policy,c,ctx.foeHP,s.life,s.r,fallback)
  ctx.choice=[fallback,c.dead,+c.casting,c.hp,ctx.foeHP,c.alive]
  return k
 },
 collect(w,setup,s,f){
  if(w.r<17)return
  const own=setup.filter(a=>!a.side),enemy=setup.filter(a=>a.side)
  const boss=enemy.find(a=>a.champion)
  assert.equal(!!boss,w.r%5===0)
  if(boss)assert.ok(!ctx.ok&&!ctx.choice)
  const kinds=Array(7).fill(0)
  for(const a of own)if(a.origin===2&&a.g!==4)kinds[a.job]++
  ctx.trace.push([w.r,w.actual,+w.win,w.life,s.life,w.hand,w.handAction,+w.before,
   +ctx.ok,ctx.choice,kinds,w.stars3,w.rank,w.enemyKilled,w.firstDown,w.firstCause,
   w.t,w.damage-w.handDamage,w.heal,w.taken,w.absorbed,w.attackPriest.damage-w.attackPriest.hand,
   w.hp,w.atk,w.foeHP,boss?digest(enemy.map(a=>[a.id,a.k,a.pos,a.g,a.lv,a.max,a.atk,a.def,a.champion])):null,
   ctx.ok?plan.standard.map(p=>own.find(a=>a.pos===p)?.id??null):null,
   w.r<=19?own.map(a=>[a.id,a.pos,a.origin,a.g,a.lv,a.job]):null,
   f.stats.filter(a=>!a.side).reduce((v,a)=>v+(a.heal||0),0)])
  assert.equal(ctx.trace.at(-1)[28],w.heal)
 }
}
export function run(seed,id,h=ref(id),layout=null,policy='keep',opts={}){
 const g=id.split('.')[0],mixed=plan.controls.includes(id)
 assert.ok(mixed||plan.groups.includes(id)||id==='02600.2')
 if(opts.start)assert.ok(opts.start.seed===seed&&opts.start.r===17&&opts.start.phase==='prep')
 ctx={mixed,h,standard:ref(id),layout,policy,save:opts.save,start:opts.start&&structuredClone(opts.start),
   trace:[],jobs:opts.jobs?.filter(x=>x[0]<17)||[]}
 const b=E.runBuild(seed,g==='flex'?{id:g}:{id:g,goal:[...g].map(Number)})
 assert.equal(ctx.trace.length,Math.max(0,b.r-16))
 const row={end:b.r,clear:+b.win,life:b.life,jobs:ctx.jobs,w:ctx.trace}
 return {row,saved:ctx.saved}
}
