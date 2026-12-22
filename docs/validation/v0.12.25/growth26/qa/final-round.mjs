// Original runs, with a separate synthetic control in a copy of the 60R settlement state.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const url=x=>pathToFileURL(x).href
const source=url('tools/composition-audit.mjs')
const hook=registerHooks({load(u,c,next){
 const out=next(u,c)
 if(u!==source)return out
 const s=String(out.source),k='assert.ok(R.settle(s,result))'
 assert.equal(s.split(k).length,2)
 return {...out,source:s.replace(k,"if(s.r===60)globalThis.inspectFinal(s,result,R); "+k+"; if(s.r===60)globalThis.checkFinal(s,result)")}
}})
const {run}=await import(url('tools/balance-search/growth26/engine.mjs')).finally(()=>hook.deregister())
const archive=execFileSync('xz',['-dc','docs/validation/v0.12.25/growth26/test.jsonl.xz'],{encoding:'utf8',maxBuffer:4e7}).trim().split('\n').map(JSON.parse)
const settled=[],synthetic=[]
globalThis.inspectFinal=(s,b,R)=>{
 assert.equal(R.limit(s),60)
 const check=(u,log)=>{
  const before=u.life
  assert.equal(u.history.length,59)
  assert.ok(R.settle(u,structuredClone(b)))
  assert.equal(u.phase,'end')
  assert.equal(u.history.at(-1).win,b.win)
  assert.equal(u.life,before-Number(!b.win))
  assert.equal(R.next(u),false)
  assert.equal(u.r,60)
  log.push({seed:s.seed,before,after:u.life,win:b.win,phase:u.phase})
 }
 check(structuredClone(s),settled)
 if(!b.win)check({...structuredClone(s),life:3},synthetic)
}
globalThis.checkFinal=(s,b)=>{
 assert.equal(s.phase,'end')
 assert.equal(s.history.length,60)
 assert.equal(s.life,settled.at(-1).after)
 assert.equal(s.history.at(-1).win,b.win)
}
const id='04400.2',lead='A',key='g1d30h2B'
for(const seed of [80032,80093]){
 const {row}=run(seed,id,key,{lead})
 const raw=archive.find(x=>x.id===id&&x.seed===seed).paths[lead]
 assert.deepEqual({...row,w:row.w.slice(4)},raw[key])
 assert.deepEqual(row.w.slice(0,4),raw.g0d0h0N.w.slice(0,4))
 assert.equal(row.clear,seed===80093)
 assert.equal(row.w.at(-1)[4],2)
}
assert.deepEqual(settled.map(x=>x.after),[1,2])
assert.deepEqual(synthetic.map(x=>x.after),[2])
console.log(JSON.stringify({status:'PASS',id,lead,key,settled,synthetic},null,2))
