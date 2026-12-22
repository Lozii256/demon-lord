// Node 24, repository root. Capture real pre-battle states without changing game code.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
const [out,id,first='73001',last='73100']=process.argv.slice(2)
assert.ok(out && (id==='flex'||(/^\d{5}$/.test(id)&&Array.from(id,Number).reduce((x,y)=>x+y)===8)))
assert.ok(Number.isSafeInteger(+first)&&+first>0&&Number.isSafeInteger(+last)&&+last>=+first)
const spec=id==='flex'?{id}:{id,goal:Array.from(id,Number)}
const file=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(url,ctx,next){
  const m=next(url,ctx)
  if(url!==file)return m
  let c=String(m.source)
  const patch=(a,b)=>{assert.equal(c.split(a).length,2);c=c.replace(a,b)}
  patch('goal=fixedGoal(s,build)',"goal=build.id==='flex'?flexibleGoal(s):fixedGoal(s,build)")
  patch('let result=R.start(s,false)','if(s.r===18)globalThis.capture18(s); let result=R.start(s,false)')
  const mark='waves.push(battleSummary(s,setup,result,before,handAction,goal,preHand))'
  patch(mark,mark+'; if(s.r===18)return {r:18,waves}')
  return {...m,source:c}
}})
const {runBuild}=await import(file).finally(()=>hook.deregister())
mkdirSync(join(out,id),{recursive:true})
for(let seed=+first;seed<=+last;seed++){
  let s
  globalThis.capture18=x=>{assert.ok(!s);s=structuredClone(x)}
  const {r,waves}=runBuild(seed,spec)
  assert.equal(waves.length,r)
  if(!s){assert.ok(r<18);console.log(JSON.stringify({id,seed,r}));continue}
  assert.ok(r===18&&s.r===18&&s.seed===seed&&s.mode==='normal'&&s.phase==='prep')
  assert.deepEqual(s.nodes,[]);assert.equal(s.pact,null)
  const w=waves.at(-1)
  assert.equal(w.r,r)
  if(id!=='flex')assert.equal(w.goal,id)
  assert.equal(w.exact,w.goal===w.actual)
  const raw=JSON.stringify({s,w})
  const sha256=createHash('sha256').update(raw).digest('hex')
  writeFileSync(join(out,id,seed+'-18.json'),raw)
  const {goal,actual,exact,front,before,win,life,handAction,t,damage,heal,taken,absorbed,down,firstDown,stars3,rank}=w
  console.log(JSON.stringify({id,seed,r,sha256,goal,actual,exact,front,before,win,life,handAction,t,damage,heal,taken,absorbed,down,firstDown,stars3,rank}))
}
