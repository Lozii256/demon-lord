// Isolate the two first-aid placements from all advice after round 19.
import assert from 'node:assert/strict'
import {run} from '../../../../../tools/balance-search/streak19/engine.mjs'
import {healingOption,suggestedCells} from '../../../../../king/ranged-advice.mjs'
const ctrl=globalThis.__s19
const {job,place}=ctrl
let trace,variant
ctrl.job=(s,u,fallback)=>{
 const before=job(s,u,fallback)
 if(s.r>19||!healingOption(s,u))return before
 trace.training.push([s.r,u.id,before])
 return 1
}
const rank=a=>a.max*(1+a.def/100)
const baseOrder=(a,b)=>rank(b)-rank(a)||a.id-b.id
function cells(team,role){
 const key={
  plain:a=>0,
  damage:a=>a.atk,
  healer:a=>Number(a.origin===2&&[2,5,6].includes(a.job)),
  elf:a=>Number(a.origin===1)
 }[role]
 // For plain, preserve the top six EHP units on the six priest slots.
 const pair=team.slice().sort((a,b)=>key(b)-key(a)||rank(a)-rank(b)||a.id-b.id).slice(0,2)
 const other=team.filter(a=>!pair.includes(a))
 const slots=[10,30,21,11,31,1,41,20]
 return [...pair.sort(baseOrder),...other.sort(baseOrder)].map((a,i)=>[a.id,slots[i]])
}
function move(s,R,slot){
 for(const [id,pos] of slot)if(R.get(s,id).pos!==pos)assert.ok(R.move(s,id,pos))
 for(const [id,pos] of slot)assert.equal(R.get(s,id).pos,pos)
}
ctrl.place=(s,formation,R)=>{
 place(s,formation,R)
 if(s.r<17||s.r>19)return
 const actors=formation(s)
 const baseline=suggestedCells(s,actors)
 if(!baseline)return
 const team=actors.filter(a=>!a.side)
 if(variant&&s.r>=18&&team.filter(a=>a.origin===2).length===4&&team.filter(a=>a.origin===1).length===4){
  assert.ok(team.length===8&&team.every(a=>a.range>=2)&&!actors.some(a=>a.champion))
  const role=s.r===18?'healer':'damage'
  const slot=cells(team,role)
  trace.moves.push([s.r,role,slot])
  move(s,R,slot)
 }else move(s,R,baseline)
}
const ix=Number(process.argv[2])
assert.ok(ix===0||ix===1)
for(let seed=88001+ix;seed<=88100;seed+=2){
 const rows={}
 for(variant of [false,true]){
  trace={training:[],moves:[]}
  const {row}=run(seed,'04400.2')
  for(const [r,id,before] of trace.training){
   const vote=row.jobs.find(j=>j[0]===r&&j[1]===id&&j[2]===1)
   assert.equal(vote[6],before)
   vote[6]=1
  }
  rows[variant?'protected':'base']={...row,trace}
 }
 const {base,protected:other}=rows
 if(!other.trace.moves.length)assert.deepEqual(base,other)
 else{
  const n=other.trace.moves[0][0]-17
  assert.deepEqual(base.w.slice(0,n),other.w.slice(0,n))
  assert.deepEqual(base.w[n].slice(0,2),other.w[n].slice(0,2))
  assert.deepEqual(base.w[n].slice(3,4),other.w[n].slice(3,4))
 }
 console.log(JSON.stringify({seed,rows}))
}
