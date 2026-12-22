import {run,plan,heals,promote} from './engine.mjs'
import assert from 'node:assert/strict'
const [slot,count]=process.argv.slice(2).map(Number)
assert.ok(Number.isInteger(slot)&&Number.isInteger(count)&&slot>=0&&slot<count)
for(let seed=plan.train[0]+slot;seed<=plan.train[1];seed+=count){
 for(const id of plan.groups){
  const rows={},same={}
  for(const h of heals(id)){
   const old=Object.keys(rows).find(k=>rows[k].jobs.every(x=>x[0]>19||promote(h,x)===x[6]))
   if(old)same[h]=old
   else rows[h]=run(seed,id,h).row
  }
  console.log(JSON.stringify({seed,id,rows,same}))
 }
}
