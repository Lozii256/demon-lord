// Check one legal completed build per policy against a fresh, untruncated campaign.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const [dir,raw]=process.argv.slice(2)
const rows=readFileSync(raw,'utf8').trim().split('\n').map(x=>JSON.parse(x))
const url=pathToFileURL('tools/composition-audit.mjs').href
const {runBuild}=await import(url)
const flexURL=url+'?flexControl'
const hook=registerHooks({load(id,ctx,next){
 const m=next(id,ctx)
 if(id!==flexURL)return m
 const c=String(m.source)
 const mark='if(build.goal)return build.goal.slice()'
 assert.equal(c.split(mark).length,2)
 return {...m,source:c.replace(mark,"if(build.id==='flex')return flexibleGoal(s); "+mark)}
}})
const dynamic=await import(flexURL).finally(()=>hook.deregister())
for(const id of ['02600','06200','04220','04202','24200','flex']){
 const {seed}=rows.find(x=>x.id===id&&x.exact)
 const {w}=JSON.parse(readFileSync(join(dir,id,seed+'-18.json')))
 const run=id==='flex'?dynamic.runBuild(seed,{id}):runBuild(seed,{id,goal:Array.from(id,Number)})
 assert.deepEqual(JSON.parse(JSON.stringify(run.waves[17])),w)
 console.log(JSON.stringify({id,seed,r:run.r,verified:true}))
}
