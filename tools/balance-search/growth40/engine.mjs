// Instrument the fixed expert bot. Do not replace the battle, hand, run or growth modules.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {healingOption,suggestedCells} from '../../../king/ranged-advice.mjs'
import {policy} from './strategy.mjs'
export const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url)))
const src=new URL('../../composition-audit.mjs',import.meta.url).href
let state,loaded=0
const hook=registerHooks({load(url,c,next){
 const m=next(url,c)
 if(url!==src)return m
 loaded++
 let code=String(m.source)
 function sub(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,b)}
 sub('const s=Object.assign(R.fresh','let s=Object.assign(R.fresh')
 sub('goal=fixedGoal(s,build)',"goal=build.id==='flex'?flexibleGoal(s):fixedGoal(s,build)")
 sub('R.evolve(s,expertPath(s,u,goal))','R.evolve(s,globalThis.__g40.job(s,u,expertPath(s,u,goal)))')
 sub("updateGoal()\n while(s.phase==='prep'){",`if(globalThis.__g40.start()){
   s=globalThis.__g40.start()
   waves.length=30
  }
  updateGoal()
 while(s.phase==='prep'){
   if(s.r===31)globalThis.__g40.save(s)`)
 sub('    if(!swap){\n      const options=',`    if(swap&&globalThis.__g40.keep(s,card,swap,formation))swap=null
    if(!swap){
      const options=`)
 sub('u.g*.4\n      })','u.g*.4\n      })\n      target=globalThis.__g40.train(s,card,options,target,R)')
 sub('used+=Number(correctDice(s,policy,goal))','if(!globalThis.__g40.miss(s,D))used+=Number(correctDice(s,policy,goal))')
 sub('arrange(s,true)','arrange(s,true)\n   globalThis.__g40.place(s,formation,R)')
 sub('assert.ok(R.settle(s,result))','assert.ok(R.settle(s,result))\n   globalThis.__g40.log(waves.at(-1),setup,s,result)')
 return {...m,source:code}
}})
const {runBuild}=await import(src).finally(()=>hook.deregister())
assert.equal(loaded,1)
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,24)
const unit=u=>[u.id,u.origin,u.g,u.lv,u.job,u.abs,u.xp??0]
const ordinary=s=>s.r>=31&&s.r<=39&&s.r!==35
globalThis.__g40={
 start(){return state.start},
 save(s){
  assert.equal(s.phase,'prep')
  if(state.capture)state.saved=structuredClone(s)
  state.row.checkpoint=hash(JSON.parse(JSON.stringify(s)))
 },
 job(s,u,k){
  if(s.r<=19&&healingOption(s,u))return 1
  if(state.id!=='02600.3'||u.origin!==2||u.g===4||u.lv!==1)return k
  return +(s.army.filter(a=>a!==u&&a.origin===2&&a.lv>=2&&[2,5,6].includes(a.job)).length<3)
 },
 keep(s,card,swap,formation){
  if(!ordinary(s)||![1,2].includes(card.origin)||card.g===4)return false
  const members=formation(s).filter(a=>!a.side)
  const melee=members.filter(a=>a.range<2)
  if(melee.length>3||!melee.some(a=>a.id===swap.id)||members.filter(a=>[1,2].includes(a.origin)).length<5)return false
  const keep=!!state.strategy.keep
  state.row.keep.push([s.r,unit(swap),unit(card),melee.length,+keep])
  return keep
 },
 train(s,card,options,target,R){
  if(!ordinary(s)||!target)return target
  const attackers=options.filter(u=>u.pos>=0&&u.origin===1&&u.lv===2)
  if(!attackers.length)return target
  const gap=u=>(R.goal(u)-u.abs)*100-(u.xp||0)
  attackers.sort((a,b)=>gap(a)-gap(b)||a.id-b.id)
  const chosen=state.strategy.train?.(s,card,attackers,target,R)??target
  assert.ok(options.includes(chosen)&&R.estimate(s,chosen.id,card.id,true))
  state.row.train.push([s.r,unit(card),unit(target),unit(attackers[0]),unit(chosen)])
  return chosen
 },
 miss(s,D){
  if(!ordinary(s)||!state.strategy.miss||D.evaluate(s).grade>=0||s.hand>=75)return false
  state.row.skip.push([s.r,s.hand]);return true
 },
 place(s,formation,R){
  if(!((s.r>=17&&s.r<=19)||(s.r>=26&&s.r<=29)||s.r>=31&&s.r<=40))return
  if(s.r===40&&state.observe)state.observe(s)
  const actors=formation(s)
  const choices=s.r<=29?suggestedCells(s,actors):state.strategy.cells?.(s,actors)
  if(!choices)return
  for(const [id,pos] of choices){
   if(R.get(s,id).pos===pos)continue
   assert.ok(R.move(s,id,pos))
   if(s.r>=31)state.row.moves.push([s.r,id,pos])
  }
  for(const [id,pos] of choices)assert.equal(R.get(s,id).pos,pos)
 },
 log(w,setup,s,f){
  if(w.r<31)return
  const own=setup.filter(a=>!a.side),foes=setup.filter(a=>a.side),boss=foes.some(a=>a.champion)
  assert.equal(boss,w.r%5===0)
  const elf=own.filter(a=>a.origin===1)
  const row={r:w.r,actual:w.actual,life:w.life,after:s.life,win:+w.win,before:+w.before,
   hand:w.hand,action:w.handAction,front:w.front,stars:w.stars3,elf3:elf.filter(a=>a.lv===3).length,
   rank:w.rank,atk:w.atk,hp:w.hp,first:w.firstDown,cause:w.firstCause,t:w.t,kills:w.enemyKilled,
   damage:w.damage-w.handDamage,handDamage:w.handDamage,heal:w.heal,taken:w.taken,shield:w.absorbed,
   elfDamage:w.byRace[1].damage,foeHP:w.foeHP,boss:boss?hash(foes.map(a=>[a.id,a.k,a.pos,a.g,a.lv,a.max,a.atk,a.def,a.champion])):null}
  if(w.r===31||w.r===39||w.r===40||w.r===60){
   row.army=own.map(a=>[a.id,a.pos,a.origin,a.g,a.lv,a.job,a.range,a.max,a.atk])
   row.stats=f.stats.filter(a=>!a.side).map(a=>[a.id,a.damage||0,a.heal||0,a.taken||0,a.down??null])
   row.races=w.byRace.map(a=>[a.n,a.damage,a.heal,a.taken,a.absorbed])
  }
  state.row.w.push(row)
 }
}
export function play(seed,id,arm='base',saved=null,capture=false,observe=null){
 assert.ok([...plan.groups,...plan.controls].includes(id))
 if(saved)assert.ok(saved.seed===seed&&saved.phase==='prep'&&saved.r===31)
 const g=id.split('.')[0]
 const row={checkpoint:null,keep:[],train:[],skip:[],moves:[],w:[]}
 state={id,observe,strategy:policy(arm),row,capture,start:saved&&structuredClone(saved)}
 const r=runBuild(seed,g==='flex'?{id:g}:{id:g,goal:[...g].map(Number)})
 assert.equal(row.w.length,Math.max(0,r.r-30))
 return {row:{end:r.r,life:r.life,clear:+r.win,...row},saved:state.saved}
}

export const expertHand=async()=> (await import(src)).chooseHand
