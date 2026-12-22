import assert from 'node:assert/strict'
import {route,replay,plan} from './engine.mjs'

const [phase,slot='0',count='1']=process.argv.slice(2)
assert.ok(['paired','new','mixed'].includes(phase))
assert.ok(Number.isInteger(+count)&&Number.isInteger(+slot)&&+slot>=0&&+slot<+count)
const [lo,hi]=plan[phase]
const cases=phase==='mixed'?plan.controls:[...plan.groups,'02600.2']
const policies=phase==='mixed'?plan.controlArms:plan.campaign
for(let seed=lo;seed<=hi;seed++){
 if((seed-lo)%Number(count)!==Number(slot))continue
 for(const name of cases){
  const goal=name.split('.')[0],quota=name==='02600'?3:2
  const id=goal+'.'+quota
  if(phase==='paired'){
   const states=new Map()
   const {row}=route(seed,goal,'A',{states,quota})
   const tests={}
   for(const [r,pre] of states){
    const w=row.w[r-17]
    assert.equal(w[0],r)
    const ref=[2,3,5,6,7,8,9,10,12,13,14,15].map(i=>w[i]).concat(w.slice(30))
    const arms={}
    for(const k of plan.fixedArms)arms[k]=replay(pre,k)
    assert.deepEqual(arms[r===18?'A':'L'],ref)
    tests[r]=arms
   }
   console.log(JSON.stringify({id,seed,row,tests}))
  }else{
   const {row,saved}=route(seed,goal,'L',{save:true,quota})
   const rows={L:row}
   assert.equal(!!saved,row.r>=17)
   if(saved)for(const k of policies.slice(1)){
    const v=route(seed,goal,k,{start:saved,quota}).row
    if(!v.w.some(w=>w[21]||w[40]||w[41]))assert.deepEqual(v,row)
    if(rows.A&&k.startsWith('A+'))assert.deepEqual(v.w.slice(0,4),rows.A.w.slice(0,4))
    rows[k]=v
   }
   console.log(JSON.stringify({id,seed,rows}))
  }
 }
}
