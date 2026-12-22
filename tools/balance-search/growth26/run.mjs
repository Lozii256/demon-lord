import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {run,plan,grid} from './engine.mjs'
const [phase,slot='0',count='1',file]=process.argv.slice(2)
assert.ok(['train','test','mixed'].includes(phase))
assert.ok(Number.isInteger(+count)&&Number.isInteger(+slot)&&+slot>=0&&+slot<+count)
const [lo,hi]=plan[phase]
const fit=phase==='train',mixed=phase==='mixed'
const cases=mixed?plan.controls:fit?plan.groups:[...plan.groups,plan.extra]
const pick=fit?null:JSON.parse(readFileSync(file)).pick
const root=plan.anchor
if(!fit)assert.ok(grid[pick])
const arms=fit?Object.keys(grid):mixed?[root,pick]:
 Array.from(new Set([root,pick,...plan.focus.map(x=>pick.slice(0,-1)+x),pick.replace(/^g./,'g'+(1-grid[pick].g))]))
for(let seed=lo;seed<=hi;seed++){
 if((seed-lo)%Number(count)!==Number(slot))continue
 for(const id of cases){
  const paths={}
  for(const lead of (fit?['A']:mixed?['L']:['L','A'])){
   const {row,saved}=run(seed,id,root,{save:true,lead})
   assert.equal(!!saved,row.r>=21)
   const rows={[root]:row}
   const subset=lead==='L'?new Set([root,pick]):arms
   if(saved)for(const k of subset){
    if(k===root)continue
    const v=run(seed,id,k,{start:saved,lead}).row
    assert.equal(v.w[0][0],21)
    assert.equal(v.w[0][4],row.w[4][4])
    if(!v.w.some(w=>w[44]||w[55]))assert.deepEqual(v,{...row,w:row.w.slice(4)})
    rows[k]=v
   }
   paths[lead]=rows
  }
  console.log(JSON.stringify({seed,id,paths}))
 }
}
