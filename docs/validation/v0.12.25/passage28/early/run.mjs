// Only the trainer's ranking and legal choices in the existing expert player vary.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {healingOption,suggestedCells} from '../../../../../king/ranged-advice.mjs'
const root=new URL('../../../../../',import.meta.url)
const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url)))
const bot=new URL('tools/composition-audit.mjs',root).href
const [phase,ix,total,selection]=process.argv.slice(2)
assert.ok(['screen','holdout'].includes(phase)&&Number.isInteger(+total)&&Number.isInteger(+ix)&&+ix>=0&&+ix<+total)
const arms=phase==='screen'?plan.order:['---',JSON.parse(readFileSync(selection)).candidate]
assert.ok(arms.every(k=>plan.order.includes(k))&&new Set(arms).size===arms.length)
let hooked=0,arm,log
const hooks=registerHooks({load(url,c,next){
 const m=next(url,c)
 if(url!==bot)return m
 hooked++
 const key='target=best(options,u=>{'
 const end='Number(goal[u.origin]>0)*1.5+u.g*.4\n      })'
 let source=String(m.source)
 assert.equal(source.split(key).length,2)
 assert.equal(source.split(end).length,2)
 source=source.replace(key,'const merit=u=>{').replace(end,'Number(goal[u.origin]>0)*1.5+u.g*.4\n      }\n      target=globalThis.__train26(s,options,merit,best)')
 return {...m,source}
}})
const {run}=await import(new URL('tools/balance-search/streak19/engine.mjs',root)).finally(()=>hooks.deregister())
assert.equal(hooked,1)
const ctrl=globalThis.__s19
const {job,place,collect}=ctrl
globalThis.__train26=(s,options,merit,best)=>{
 const base=best(options,merit)
 if(!arm.includes('T')||s.r>19||!base)return base
 const pick=best(options,u=>merit(u)+(u.origin===1&&u.lv<3?plan.training:0))
 if(pick!==base){
  assert.equal(pick.origin,1)
  log.feed.push([s.r,base.id,pick.id,pick.lv])
 }
 return pick
}
ctrl.job=(s,u,fallback)=>{
 const normal=job(s,u,fallback)
 if(s.r<=19&&healingOption(s,u)){
  log.advice.push([s.r,u.id,normal])
  return 1
 }
 if(s.r<=19&&arm.includes('M')&&u.origin===1&&u.g!==4&&u.lv===1){
  if(normal!==1)log.job.push([s.r,u.id,normal])
  return 1
 }
 return normal
}
ctrl.place=(s,formation,R)=>{
 place(s,formation,R)
 if(s.r<17||s.r>19)return
 const actors=formation(s),own=actors.filter(a=>!a.side)
 let cells=suggestedCells(s,actors)
 const elves=own.filter(a=>a.origin===1),priests=own.filter(a=>a.origin===2)
 if(arm.includes('P')&&s.r>=18&&elves.length===2&&priests.length===6&&own.length===8&&own.every(a=>a.range>=2)){
  assert.ok(!cells&&!actors.some(a=>a.champion))
  const rank=a=>a.max*(1+a.def/100)
  const slots=(list,layout)=>list.sort((a,b)=>rank(b)-rank(a)||a.id-b.id).map((a,i)=>[a.id,layout[i]])
  cells=new Map([...slots(elves,plan.elf),...slots(priests,plan.priest)])
  log.moves.push(s.r)
 }
 if(!cells)return
 assert.equal(cells.size,8)
 for(const [id,pos] of cells)if(R.get(s,id).pos!==pos)assert.ok(R.move(s,id,pos))
 for(const [id,pos] of cells)assert.equal(R.get(s,id).pos,pos)
}
ctrl.collect=(w,setup,s,f)=>{
 collect(w,setup,s,f)
 if(w.r>=17&&w.r<=19)log.race.push([w.r,...[1,2].map(o=>{
  const x=w.byRace[o]
  return [x.n,x.damage,x.heal,x.taken,x.absorbed]
 })])
}
const [lo,hi]=plan[phase]
for(let seed=lo+Number(ix);seed<=hi;seed+=Number(total)){
 const rows={}
 for(arm of arms){
  log={feed:[],job:[],moves:[],advice:[],race:[]}
  const {row}=run(seed,plan.goal)
  for(const [r,u,base] of log.advice){
   const x=row.jobs.find(j=>j[0]===r&&j[1]===u&&j[2]===1)
   assert.equal(x[6],base);x[6]=1
  }
  rows[arm]={...row,log}
  if(!log.feed.length&&!log.job.length&&!log.moves.length)assert.deepEqual(rows[arm],rows['---'])
 }
 console.log(JSON.stringify({seed,rows}))
}
