import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plan,ref,run} from './engine.mjs'
import {batch} from './run.mjs'
import {healingOption,suggestedCells} from './advice.mjs'
const {strategy,seeds:[lo,hi]}=JSON.parse(readFileSync(new URL('confirm.json',import.meta.url)))
const [slot,count,dir]=process.argv.slice(2)
const rules=JSON.parse(readFileSync(dir+'/selection.json'))
const ctrl=globalThis.__s19
const {job,place}=ctrl
let trace
ctrl.job=(s,u,fallback)=>{
 if(!trace||!healingOption(s,u))return job(s,u,fallback)
 const original=job(s,u,fallback)
 trace.training.push([s.r,u.id,original])
 return 1
}
ctrl.place=(s,formation,R)=>{
 place(s,formation,R)
 if(!trace||s.r<17||s.r>19)return
 const cells=suggestedCells(s,formation(s))
 if(!cells)return
 assert.equal(cells.size,8)
 trace.moves.push([s.r,...cells])
 for(const [id,pos] of cells){
  if(R.get(s,id).pos!==pos)assert.ok(R.move(s,id,pos))
 }
 for(const [id,pos] of cells)assert.equal(R.get(s,id).pos,pos)
}
for(let seed=lo+Number(slot);seed<=hi;seed+=Number(count)){
 for(const id of plan.groups){
  trace=null
  const x=batch(seed,id,[...new Set([rules[id].base,rules[id].pick,strategy[id]])])
  trace={training:[],moves:[]}
  const guided=run(seed,id,ref(id)).row
  // The generic trace records the unassisted vote. Store the final choice for each override.
  for(const [r,uid,before] of trace.training){
   const v=guided.jobs.find(j=>j[0]===r&&j[1]===uid&&j[2]===1)
   assert.ok(v&&v[6]===before)
   v[6]=1
  }
  if(!trace.training.some(x=>!x[2])&&!trace.moves.length)assert.deepEqual(guided,x.rows[rules[id].base])
  console.log(JSON.stringify({...x,rows:{...x.rows,guided},trace}))
 }
}
