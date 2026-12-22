// Follow-up only. Compare how long focus lasts without extending the 8s limit.
// This changes only the experimental F branch on a second, untouched set of seeds.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const engine=new URL('./engine.mjs',import.meta.url).href
globalThis.__killLimit=1
const hook=registerHooks({load(url,context,next){
 const m=next(url,context)
 if(url!==engine)return m
 const src=String(m.source),anchor='ff.focus&&ranged&&!forced&&!kills.length'
 assert.equal(src.split(anchor).length,2)
 return {...m,source:src.replace(anchor,'ff.focus&&ranged&&!forced&&kills.length<globalThis.__killLimit')}
}})
const {route,replay,plan}=await import(engine).finally(()=>hook.deregister())
const [slot='0',count='1']=process.argv.slice(2)
assert.ok(Number.isInteger(+count)&&Number.isInteger(+slot)&&+slot>=0&&+slot<+count)
for(let seed=78001;seed<=78100;seed++){
 if((seed-78001)%Number(count)!==Number(slot))continue
 for(const goal of plan.groups){
  const quota=goal==='02600'?3:2
  const states=new Map()
  globalThis.__killLimit=1
  const {row}=route(seed,goal,'A',{states,quota})
  const w=row.w[1]??null
  const s=states.get(18)
  const tests={}
  if(s){
   tests.A=replay(s,'A')
   assert.deepEqual(tests.A,[2,3,5,6,7,8,9,10,12,13,14,15].map(i=>w[i]).concat(w.slice(30)))
   tests.AF=replay(s,'AF')
   globalThis.__killLimit=2
   tests.AF2=replay(s,'AF')
   assert.equal(tests.AF[5],tests.AF2[5])
   if(tests.AF[5]==null||tests.AF[5]>=8)assert.deepEqual(tests.AF,tests.AF2)
  }
  console.log(JSON.stringify({id:goal+'.'+quota,seed,w,tests}))
 }
}
