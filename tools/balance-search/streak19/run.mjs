import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plan,ref,run,response,promote} from './engine.mjs'
const {positions,hands}=JSON.parse(readFileSync(new URL('options.json',import.meta.url)))
export const key=(h,p,c)=>[h,p,c].join('/')
export function candidates(id){
 return plan.quotas[id].flatMap(q=>Object.keys(positions).flatMap(p=>hands.map(c=>key(q+'n',p,c))))
}
// Reuse a realized path only if every affected choice would be identical.
function matches(r,h,p,c,source){
 if(r.jobs.some(x=>x[0]<=19&&promote(h,x)!==x[6]))return false
 for(const w of r.w){
  if(!w[8])continue
  if(source.split('/')[1]!==p)return false
  if(!w[9])continue
  const [base,dead,casting,hp,max]=w[9]
  if(response(c,{dead,casting,hp},max,w[3],w[0],base)!==w[6])return false
 }
 return true
}
export function batch(seed,id,arms){
 const rows={},same={},starts=new Map()
 for(const name of arms){
  const [h,p,c]=name.split('/')
  assert.ok(Object.hasOwn(positions,p)&&hands.includes(c))
  const alt=Object.keys(rows).find(k=>matches(rows[k],h,p,c,k))
  if(alt){same[name]=alt;continue}
  const opts=starts.get(h)
  const {row,saved}=run(seed,id,h,positions[p],c,opts||{save:true})
  if(!opts&&saved)starts.set(h,{start:saved,jobs:row.jobs})
  assert.ok(matches(row,h,p,c,name))
  rows[name]=row
 }
 return {id,seed,rows,same}
}
export function phase(which,slot,count,dir){
 const [lo,hi]=plan[which]
 assert.ok(Number.isInteger(count)&&Number.isInteger(slot)&&slot>=0&&slot<count)
 const train=which==='train',mixed=which==='mixed'
 const ids=mixed?plan.controls:plan.groups
 const rules=train?null:JSON.parse(readFileSync(dir+'/selection.json'))
 for(let seed=lo+slot;seed<=hi;seed+=count){
  for(const id of ids){
   const arms=train?candidates(id):mixed?[key(ref(id),'old','keep'),rules['04400.2'].pick]:rules[id].test
   if(mixed){
    const base=run(seed,id).row
    const [h,p,c]=arms[1].split('/')
    const alt=run(seed,id,h,positions[p],c).row
    assert.deepEqual(base,alt)
    console.log(JSON.stringify({id,seed,rows:{base,alt},same:{},arm:arms[1]}))
   }else console.log(JSON.stringify(batch(seed,id,arms)))
  }
 }
}
