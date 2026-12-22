// New seeds only. Confirm the target-3 diagnostic without changing the 48-way ranking.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const audit=new URL('../../composition-audit.mjs',import.meta.url).href
const key='right<(goal[2]?2:1)'
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==audit)return m
 const src=String(m.source)
 assert.equal(src.split(key).length,2)
 return {...m,source:src.replace(key,'right<(goal[2]?3:1)')}
}})
const {run,find,live,A}=await import('./engine.mjs').finally(()=>hook.deregister())
const [part='0',total='1']=process.argv.slice(2)
assert.ok(Number.isInteger(+total)&&Number.isInteger(+part)&&+part>=0&&+part<+total)
for(let seed=76001;seed<=76100;seed++){
 if((seed-76001)%Number(total)!==Number(part))continue
 const {row,saved}=run(seed,'02600',live,{save:true})
 const rows={live:row}
 if(saved)for(const c of [A,find('d30h2k15p60-keep')]){
  const t=run(seed,'02600',c,{start:saved}).row
  if(!t.w.some(w=>w[21]))assert.deepEqual(t,row)
  rows[c.id]=t
 }
 console.log(JSON.stringify({seed,goal:'02600',target:3,rows}))
}
