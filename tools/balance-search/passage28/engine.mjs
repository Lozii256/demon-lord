// Instrument only the frozen expert policy. Game modules run unchanged.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {plan,active,eligible,cells,acceptMiss} from './policy.mjs'
import {healingOption,suggestedCells} from '../../../king/ranged-advice.mjs'
const url=new URL('../../composition-audit.mjs',import.meta.url).href
let loaded=0,ctx
const hook=registerHooks({load(u,c,next){
 const m=next(u,c)
 if(u!==url)return m
 loaded++
 let code=String(m.source)
 const sub=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,b)}
 sub('const s=Object.assign(R.fresh','let s=Object.assign(R.fresh')
 sub('goal=fixedGoal(s,build)',"goal=build.id==='flex'?flexibleGoal(s):fixedGoal(s,build)")
 sub('R.evolve(s,expertPath(s,u,goal))','R.evolve(s,globalThis.__p28.job(s,u,expertPath(s,u,goal)))')
 sub("updateGoal()\n while(s.phase==='prep'){",`if(globalThis.__p28.start()){
   s=globalThis.__p28.start()
   waves.length=25
  }
  updateGoal()
 while(s.phase==='prep'){
   if(s.r===26)globalThis.__p28.save(s)`)
 sub('used+=Number(correctDice(s,policy,goal))','if(!globalThis.__p28.miss(s,D,formation))used+=Number(correctDice(s,policy,goal))')
 sub('R.start(s,false)','R.start(s,globalThis.__p28.record(s))')
 sub('R.resumeBattle(s,false)','R.resumeBattle(s,globalThis.__p28.record(s))')
 sub('arrange(s,true)','arrange(s,true)\n   globalThis.__p28.place(s,formation,R)')
 sub('assert.ok(R.settle(s,result))','assert.ok(R.settle(s,result))\n   globalThis.__p28.collect(waves.at(-1),setup,s,result)')
 return {...m,source:code}
}})
const {runBuild}=await import(url).finally(()=>hook.deregister())
assert.equal(loaded,1)
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,24)
globalThis.__p28={
 // Collect first enemy casualty from real playback only on the checkpoint runs.
 record:s=>!!ctx.start&&s.r>=26&&s.r<=28,
 start:()=>ctx.start,
 save(s){
  assert.ok(s.phase==='prep'&&s.r===26)
  if(ctx.save)ctx.saved=structuredClone(s)
 },
 job(s,u,original){
  if(healingOption(s,u))return 1
  if(ctx.id!=='02600.3'||u.origin!==2||u.g===4||u.lv!==1)return original
  return + (s.army.filter(a=>a!==u&&a.origin===2&&a.lv>=2&&[2,5,6].includes(a.job)).length<3)
 },
 miss(s,D,formation){
  if(!active(s)||s.hand>=100||D.evaluate(s).grade>=0||!eligible(s,formation(s)))return false
  const skip=acceptMiss(s.hand,ctx.power)
  ctx.dice.push([s.r,s.hand,+skip])
  return skip
 },
 place(s,formation,R){
  ctx.moves=0
  if(!ctx.played&&!(s.r>=17&&s.r<=19)&&!active(s,ctx.extend))return
  const actors=formation(s)
  const positions=ctx.played||s.r<=19?suggestedCells(s,actors):cells(s,actors,ctx.layout,ctx.order,ctx.extend)
  if(ctx.played&&positions&&s.r>=26){
   const priests=actors.filter(a=>!a.side&&a.origin===2).length
   assert.ok(priests===2||priests===4)
   assert.deepEqual([...positions],cells(s,actors,'wings','archer',true))
  }
  if(!positions)return
  for(const [id,pos] of positions){
   if(R.get(s,id).pos===pos)continue
   assert.ok(R.move(s,id,pos))
   ctx.moves++
  }
  for(const [id,pos] of positions)assert.equal(R.get(s,id).pos,pos)
 },
 collect(w,setup,s,f){
  if(w.r<17)return
  const own=setup.filter(a=>!a.side),enemy=setup.filter(a=>a.side)
  const boss=enemy.some(a=>a.champion)
  assert.equal(boss,w.r%5===0)
  if(boss)assert.equal(ctx.moves,0)
  const order=own.map(a=>[a.id,a.pos,a.origin,a.g,a.lv,a.job])
  assert.equal(w.heal,f.stats.filter(a=>!a.side).reduce((v,a)=>v+(a.heal||0),0))
  const record={r:w.r,actual:w.actual,win:+w.win,life:w.life,after:s.life,hand:w.hand,
   handAction:w.handAction,before:+w.before,kills:w.enemyKilled,first:w.firstDown,cause:w.firstCause,
   t:w.t,damage:w.damage-w.handDamage,heal:w.heal,taken:w.taken,shield:w.absorbed,
   enemyHP:w.foeHP,hp:w.hp,atk:w.atk,priest:w.attackPriest.damage-w.attackPriest.hand,
   stars:w.stars3,rank:w.rank,moves:ctx.moves,
   boss:boss?hash(enemy.map(a=>[a.id,a.k,a.pos,a.g,a.lv,a.max,a.atk,a.def,a.champion])):null}
  if(w.r>=25&&w.r<=30)Object.assign(record,{team:order,foes:enemy.length,
   earlyKill:null})
  if(ctx.start&&w.r>=26&&w.r<=28){
   const deaths=f.events.filter(e=>e.kind==='사망'&&f.kills.includes(e.b))
   assert.equal(new Set(deaths.map(e=>e.b)).size,w.enemyKilled)
   record.earlyKill=deaths.length?deaths[0].t/20:null
  }
  ctx.w.push(record)
 }
}
export function play(seed,id,policy='base',start=null,save=false,extend=false){
 const g=id.split('.')[0]
 assert.ok([...plan.groups,...plan.controls].includes(id))
 const [layout,order,power]=(policy==='base'||policy==='played')?['old','tank','keep']:policy.split('/')
 assert.ok(Object.hasOwn(plan.layout,layout)&&plan.order.includes(order)&&plan.power.includes(power))
 if(start)assert.ok(start.seed===seed&&start.r===26&&start.phase==='prep')
 ctx={id,layout,order,power,extend,played:policy==='played',start:start&&structuredClone(start),save,w:[],dice:[],moves:0}
 const b=runBuild(seed,g==='flex'?{id:g}:{id:g,goal:[...g].map(Number)})
 assert.equal(ctx.w.length,Math.max(0,b.r-(start?25:16)))
 return {row:{end:b.r,clear:+b.win,life:b.life,w:ctx.w,dice:ctx.dice},saved:ctx.saved}
}
