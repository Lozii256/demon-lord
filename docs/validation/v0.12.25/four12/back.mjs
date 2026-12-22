// Follow-up: replay full campaigns with the rear two columns on completed 4+4 in R17-19.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(id,ctx,next){
 const m=next(id,ctx)
 if(id!==url)return m
 const src=String(m.source), mark='arrange(s,true)'
 assert.equal(src.split(mark).length,2)
 return {...m,source:src.replace(mark,mark+';globalThis.rear(s,R)')}
}})
const {builds,runBuild}=await import(url).finally(()=>hook.deregister())
const [lo='1',hi='71100']=process.argv.slice(2)
const positions=[13,33,2,42,21,0,40,10], rear=[11,31,1,41,21,0,40,10]
for(const first of [1,71001])for(let seed=first;seed<first+100;seed++){
 if(seed<+lo||seed>+hi)continue
 const moved=[]
 globalThis.rear=(s,R)=>{
   if(s.r<17||s.r>19||![1,2].every(o=>s.army.filter(u=>u.origin===o).length===4))return
   const ids=positions.map(p=>s.army.find(u=>u.pos===p).id)
   ids.forEach((id,i)=>{if(R.get(s,id).pos!==rear[i])assert.ok(R.move(s,id,rear[i]))})
   assert.deepEqual(ids.map(id=>R.get(s,id).pos),rear)
   moved.push(s.r)
 }
 const x=runBuild(seed,builds.find(b=>b.id==='four12'))
 const {r,win,life,spent,reversed,losses}=x
 const last=x.waves.at(-1)
 assert.equal(x.goal,'04400')
 assert.equal(x.mode,'normal')
 const waves=x.waves.slice(16,20).map(w=>{
  const {r,win,before,handAction,actual,exact,front,frontDown,down,firstDown,stars3,hp,damage,heal,taken,handDamage}=w
  return {r,win,before,handAction,actual,exact,front,frontDown,down,firstDown,stars3,hp,damage,heal,taken,handDamage}
 })
 console.log(JSON.stringify({id:'back',seed,r,win,life,spent,reversed,losses,moved,waves,firstExact:x.waves.find(w=>w.exact)?.r??null,actual:last.actual,front:last.front,exact:last.exact}))
}
