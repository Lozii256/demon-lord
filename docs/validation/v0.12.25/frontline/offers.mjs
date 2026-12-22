// Capture real pre-swap states only. The runner completes without any interventions.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [out,limit='10']=process.argv.slice(2)
const {swapRisk}=await import(pathToFileURL('king/frontline-note.mjs'))
const url=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(id,ctx,next){
 const m=next(id,ctx)
 if(id!==url)return m
 const src=String(m.source), part='assert.ok(R.replace(s,i,swap.id,0,true))'
 assert.equal(src.split(part).length,2)
 return {...m,source:src.replace(part,'globalThis.observe(s,i,swap,R);'+part)}
}})
const {runBuild,builds}=await import(url).finally(()=>hook.deregister())
mkdirSync(out,{recursive:true})
globalThis.observe=(s,i,b,R)=>{
 const risk=swapRisk(s,b.id,s.offer[i])
 if(!risk||s.r%5===0||s.hand>=100||s.mp!==0||s.twin||i!==0)return
 const after=structuredClone(s)
 const held=R.replace(after,i,b.id,0)
 if(!held||after.pending||after.offer||after.army.some(u=>R.progressReady(after,u)))return
 const name=[s.seed,s.r,b.id,risk].join('-')
 writeFileSync(out+'/'+name+'.json',JSON.stringify({s,id:b.id,risk}))
 console.log(name,b.title,s.offer[i].title)
}
for(let seed=1;seed<=+limit;seed++)runBuild(seed,builds.find(u=>u.id==='four12'))
