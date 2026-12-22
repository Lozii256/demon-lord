// Independent post-selection diagnostic from repository root. One process, no checkpoint reuse.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(id,ctx,next){
 const m=next(id,ctx)
 if(id!==url)return m
 const c=String(m.source),a='right<(goal[2]?2:1)'
 assert.equal(c.split(a).length,2)
 return {...m,source:c.replace(a,'right<(goal[2]?3:1)')}
}})
const {run,find}=await import(pathToFileURL('tools/balance-search/ranged3/engine.mjs'))
hook.deregister()
const model=find('d30h2k15p60-keep')
const collect=globalThis.__r3.collect
let losses
globalThis.__r3.collect=(s,setup,f,w)=>{
 if(!w.win)losses.push(s.r)
 collect(s,setup,f,w)
}
for(let seed=75001;seed<=75100;seed++){
 losses=[]
 const {row}=run(seed,'02600',model)
 assert.ok(row.w.every(w=>!w[22]&&(!w[21]||w[0]<=19)))
 console.log(JSON.stringify({seed,goal:'02600',target:3,model:model.id,losses,...row}))
}
