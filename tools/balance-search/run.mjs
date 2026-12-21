// node tools/balance-search/run.mjs 후보 이름 시험종류 [첫시드] [끝시드]
import assert from 'node:assert/strict'
import {install,options} from './model.mjs'
const [name,task,start,end]=process.argv.slice(2)
if(name==='list'){ console.log(JSON.stringify(options));process.exit(0) }
await install(name)
const emit=row=>console.log(JSON.stringify({name,...row}))
if(['train','check','holdout','fresh'].includes(task)){
  const {guards}=await import('./guards.mjs')
  for(const row of guards(task))emit(row)
}else if(task==='replay'){
  // 기존 94편성의 1~59R 이력과 손 소모를 고정하고 60R을 다시 실행한다.
  if(name==='current')process.argv[2]='both'
  await import('../../docs/validation/v0.12.25/priority-1/replay.mjs')
}else{
  const {runBuild,builds}=await import('../composition-audit.mjs')
  const {run}=await import('../bot-audit-zero.mjs')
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
