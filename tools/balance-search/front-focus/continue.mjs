// Isolate only the 18R decision and continue through real settlement to the end.
// All paths use A on 17-19. No F on 17, 19 or later fights.
import {registerHooks} from 'node:module'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const [source,slot='0',count='1']=process.argv.slice(2)
assert.ok(Number.isInteger(+count)&&Number.isInteger(+slot)&&+slot>=0&&+slot<+count)
const engine=new URL('./engine.mjs',import.meta.url).href
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==engine)return m
 const c=String(m.source),a='ff.focus&&ranged&&!forced&&!kills.length'
 assert.equal(c.split(a).length,2)
 return {...m,source:c.replace(a,'ff.focus&&s.r===18&&ranged&&!forced&&kills.length<globalThis.__killLimit')}
}})
const {route}=await import(engine).finally(()=>hook.deregister())
const previous=execFileSync('xz',['-dc',source],{encoding:'utf8',maxBuffer:2000000})
for(const line of previous.trim().split('\n')){
 const {id,seed,w,tests}=JSON.parse(line)
 if((seed-78001)%Number(count)!==Number(slot))continue
 const [goal,q]=id.split('.'),quota=Number(q)
 globalThis.__killLimit=1
 const {row,saved}=route(seed,goal,'A',{quota,save:true})
 assert.deepEqual(row.w[1]??null,w)
 const rows={A:row}
 // An ineligible 18R makes all three policies identical, with no rerun needed.
 if(tests.A)for(const k of ['AF','AF2']){
  globalThis.__killLimit=k==='AF'?1:2
  const v=route(seed,goal,'AF',{quota,start:saved}).row
  assert.deepEqual(v.w[0],row.w[0])
  const a=v.w[1]
  assert.deepEqual([2,3,5,6,7,8,9,10,12,13,14,15].map(i=>a[i]).concat(a.slice(30)),tests[k])
  assert.ok(v.w.every(x=>!x[41]&&(!x[40]||x[0]===18)&&(!x[21]||x[0]<=19)))
  rows[k]=v
 }
 console.log(JSON.stringify({seed,id,rows}))
}
