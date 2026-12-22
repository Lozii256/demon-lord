// Node 24, run from the repository root. Capture copies before start; do not change the policy.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const [out,first,last]=process.argv.slice(2)
const file=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(url,ctx,next){
  const m=next(url,ctx)
  if(url!==file)return m
  const c=String(m.source), mark='let result=R.start(s,false)'
  assert.equal(c.split(mark).length,2)
  return {...m,source:c.replace(mark,'globalThis.beforeStart(s); '+mark)}
}})
const {runBuild,builds}=await import(file).finally(()=>hook.deregister())
const build=builds.find(b=>b.id==='four12')
mkdirSync(out,{recursive:true})
for(let seed=+first;seed<=+last;seed++){
  const prep=[]
  globalThis.beforeStart=s=>{
    if(s.r>=17&&s.r<=19)prep.push(structuredClone(s))
  }
  const row=runBuild(seed,build)
  assert.equal(prep.length,Math.max(0,Math.min(19,row.r)-16))
  for(const s of prep)writeFileSync(out+'/'+seed+'-'+s.r+'.json',JSON.stringify({s,w:row.waves[s.r-1]}))
  console.log(JSON.stringify(row))
}
