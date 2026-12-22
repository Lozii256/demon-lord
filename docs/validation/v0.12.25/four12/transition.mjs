// The recruitment goal changes at the start of 21R. Never grant or edit any unit.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(id,ctx,next){
  const m=next(id,ctx)
  if(id!==url)return m
  const c=String(m.source),mark='if(build.goal)return build.goal.slice()'
  assert.equal(c.split(mark).length,2)
  return {...m,source:c.replace(mark,'if(build.id==="transition")return s.r<=20?[2,4,2,0,0]:[0,4,4,0,0]\n '+mark)}
}})
const {runBuild}=await import(url).finally(()=>hook.deregister())
const [lo='1',hi='71100']=process.argv.slice(2)
for(const first of [1,71001])for(let seed=first;seed<first+100;seed++){
 if(seed<+lo||seed>+hi)continue
 const x=runBuild(seed,{id:'transition'})
 assert.equal(x.policy,'expert')
 assert.equal(x.mode,'normal')
 assert.deepEqual(x.nodes,[])
 assert.equal(x.pact,null)
 assert.equal(x.r,x.waves.length)
 const after=x.waves.filter(w=>w.r>20)
 const first44=after.find(w=>w.exact)?.r??null
 const waves=x.waves.filter(w=>w.r>=17&&w.r<=20).map(w=>{
  const {r,win,before,handAction,actual,exact,front,frontDown,down,firstDown,stars3,hp,damage,heal,taken,handDamage}=w
  return {r,win,before,handAction,actual,exact,front,frontDown,down,firstDown,stars3,hp,damage,heal,taken,handDamage}
 })
 for(const w of x.waves)assert.equal(w.goal,w.r<=20?'24200':'04400')
 const {r,win,life,spent,reversed,losses}=x
 const last=x.waves.at(-1)
 console.log(JSON.stringify({id:'transition',seed,r,win,life,spent,reversed,losses,waves,first44,
  actual:last.actual,front:last.front,exact:last.actual==='04400',
  after:after.map(w=>[w.r,w.actual,w.front,w.win,w.before,w.handAction])}))
}
