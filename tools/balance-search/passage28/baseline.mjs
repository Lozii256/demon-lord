import {play} from './engine.mjs'
import {plan} from './policy.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [phase,slot,n,path]=process.argv.slice(2)
assert.ok(['train','holdout','confirm','control'].includes(phase))
const [lo,hi]=plan[phase]
for(let seed=lo+Number(slot);seed<=hi;seed+=Number(n)){
 for(const id of phase==='control'?plan.controls:plan.groups){
  const {row,saved}=play(seed,id,'base',null,true)
  if(saved)writeFileSync(path+'/'+seed+'-'+id+'.json',JSON.stringify(saved))
  console.log(JSON.stringify({seed,id,rows:{base:row}}))
 }
}
