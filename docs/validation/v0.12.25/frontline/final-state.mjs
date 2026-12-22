// Run in a clean archive of final sources from its root. All probes are process-local.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const dir=process.argv[2]
assert.ok(dir,'Supply path to a clean d03b7c8 archive as argument')
const base=pathToFileURL(dir+'/tools/composition-audit.mjs').href
const live=pathToFileURL('tools/composition-audit.mjs').href
assert.notEqual(base,live)
const ref=await import(base)
const {formationTip,frontlineNote}=await import(pathToFileURL('king/frontline-note.mjs'))
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==live)return m
 const f=String(m.source),mark='assert.ok(R.replace(s,i,swap.id,0,true))'
 assert.equal(f.split(mark).length,2)
 const prep='let result=R.start(s,false)'
 assert.equal(f.split(prep).length,2)
 return {...m,source:f.replace(mark,'globalThis.notice(s,i,swap.id);'+mark).replace(prep,'globalThis.checkTips(s);'+prep)}
}})
const test=await import(live).finally(()=>hook.deregister())
const results=[]
for(const id of ['04400','04220','04202'])for(const seed of [1,71001]){
 let swaps=0,notices=0,waves=0,selections=0,tips=0
 globalThis.checkTips=s=>{
   const before=JSON.stringify(s)
   const snapshot=structuredClone(s)
   for(const unit of s.army){
     const tip=formationTip(s,unit.id)
     assert.equal(tip,formationTip(s,unit.id))
     tips+=Number(tip!=='')
     selections++
   }
   assert.deepEqual(s,snapshot)
   assert.equal(JSON.stringify(s),before)
   waves++
 }
 globalThis.notice=(s,i,id)=>{
   const snapshot=structuredClone(s)
   const before=JSON.stringify(s)
   const html=frontlineNote(s,id,s.offer[i])
   assert.equal(frontlineNote(s,id,s.offer[i]),html)
   assert.deepEqual(s,snapshot)
   assert.equal(JSON.stringify(s),before)
   swaps++
   notices+=Number(html!=='')
 }
 const run=runner=>runner.runBuild(seed,{id,goal:Array.from(id,Number)})
 const a=run(ref),b=run(test)
 assert.equal(swaps,b.swaps)
 assert.equal(waves,b.r)
 assert.deepEqual(b,a)
 assert.equal(JSON.stringify(a),JSON.stringify(b))
 results.push({id,seed,swaps,notices,waves,selections,tips,r:a.r,win:a.win,hash:createHash('sha256').update(JSON.stringify(a)).digest('hex')})
}
console.log(JSON.stringify(results,null,2))
