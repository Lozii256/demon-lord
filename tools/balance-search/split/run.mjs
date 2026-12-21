import assert from 'node:assert/strict'
import {install,options,plan} from './engine.mjs'
const [name,task,start,end]=process.argv.slice(2)
if(name==='list'){console.log(JSON.stringify(options));process.exit(0)}
if(name!=='live')await install(name)
const emit=row=>console.log(JSON.stringify({name,...row}))
if(['check','holdout','fresh','new'].includes(task)){
  const {guards,independentGuards}=await import('../guards.mjs')
  for(const row of task==='new'?independentGuards(plan.newGuardSeeds):guards(task))emit(row)
}else if(task==='replay'){
  if(name==='current')process.argv[2]='both'
  await import('../../../docs/validation/v0.12.25/priority-1/replay.mjs')
}else if(task==='trace'){
  const {trace}=await import('./easy.mjs')
  for(let seed=+start;seed<=+end;seed++)emit(await trace(seed))
}else{
  const {runBuild,builds}=await import('../../composition-audit.mjs')
  const {run}=await import('../../bot-audit-zero.mjs')
  const build=builds.find(x=>x.id===task)
  assert.ok(build || /^(easy|normal)-(simple|regular|expert)$/.test(task))
  assert.ok(Number.isSafeInteger(+start)&&Number.isSafeInteger(+end)&&+start>0&&+start<=+end)
  for(let seed=+start;seed<=+end;seed++){
    const r=build ? runBuild(seed,build) : run(seed,...task.split('-'))
    assert.ok(r.nodes.length===0&&r.pact===null)
    const {mode,policy,win,life,losses,heartLosses,handActions,reversals,goal,composition}=r
    const boss=r.waves?.filter(w=>w.r%20===0).map(w=>[w.r,w.attackPriest.damage,w.damage,w.handDamage,w.heal,w.absorbed,w.frontDown,w.exact])
    emit({task,seed,mode,policy,r:r.r,win,life,losses,heartLosses,handActions,reversals,goal,composition,boss})
  }
}
