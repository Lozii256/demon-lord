// REQ-251. Run this against a checkout (or git archive) of 2708507.
// node tools/qa27/parity.mjs /path/to/baseline
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const root=new URL("../../",import.meta.url)
assert(process.argv[2],'supply a baseline directory')
const oldRoot=pathToFileURL(resolve(process.argv[2])+'/')
assert.notEqual(root.href,oldRoot.href)
async function engine(dir){
  const load=name=>import(new URL('king/'+name+'.mjs',dir))
  return {R:await load('run'), ...await load('hand'),...await load('hand-studies')}
}
const old=await engine(oldRoot), current=await engine(root)
assert.deepEqual(current.handStudies,old.handStudies)
const cases=[]
for(const mode of ['easy','normal']){
  const final=mode==='easy'?30:60
  const add=(r,key,study=null,seed=1)=>cases.push({mode,seed,r,key,study})
  for(const n of old.handStudies)for(const key of n.keys){
    add(key==='raise'?(mode==='easy'?18:6):5,key,n.key)
  }
  for(const key of ['guard','rage','break','hold'])add(final,key)
  add(18,'raise')
  add(15,'break','dominate')
  add(20,'hold','rest')
  add(10,'break','residue')
  add(20,'break','judgment')
  add(18,'raise','sanctuary')
  add(5,'rage','rest') // unmatched research
}
for(const [r,key,study,seed] of [[8,'break','judgment',2],[6,'break','warp',1],[6,'break','residue',1]])
    cases.push({mode:'normal',seed,r,key,study})
const totals={cases:0,zeroNode:0,holds:0,studyReports:0,frames:0,events:0,recordedAndSkippedPairs:0}
const digest=createHash('sha256')
function start(engine,{mode,seed,r,study}){
  const {R}=engine
  const s=Object.assign(R.fresh(seed,null,0,mode),{diceMode:true,hand:100,mp:5,gold:5,r:r-1,phase:'result'})
  R.frontline(s)
  if(study){
    s.handUnlocked=true
    s.nodes=engine.handStudies.map(n=>n.id)
    s.handResearch=study
  }
  assert(R.next(s))
  const battle=R.start(s,false)
  assert(battle.crisis)
  return {s,battle}
}
function resolveBattle(engine,state,record){
  const s=JSON.parse(JSON.stringify(state))
  const b=engine.R.resumeBattle(s,record)
  assert(engine.R.settle(s,b))
  return {b,s}
}
for(const c of cases){
  const a=start(old,c), b=start(current,c)
  delete b.battle.crisis.preview
  assert.deepEqual(a,b)
  for(const [candidate,{s,battle}] of [[old,a],[current,b]]){
    assert(candidate.choose(s,battle.crisis,c.key))
    assert.equal(s.hand,c.key==='hold'?100:0)
    assert.equal(candidate.choose(s,battle.crisis,c.key),false)
  }
  const opened=!c.study && c.key!=='hold'
  const copy=structuredClone(b.s)
  assert.equal(copy.handDecision.handOpened,opened?true:undefined)

  assert.deepEqual(a.s,copy)
  const measured=[]
  for (const record of [true,false]){
    const before=resolveBattle(old,a.s,record),after=resolveBattle(current,b.s,record)
    const report=after.b.studyReport
    assert.deepEqual(report,after.s.history.at(-1).studyReport)
    if(c.key==='hold')assert.equal(report,undefined)
    else {
      assert.equal(report.key,c.study)
      assert.equal(report.power,c.key)
      assert.equal(report.baseDamage+report.studyDamage,after.b.stats.reduce((n,u)=>n+(u.handDamage??0),0))
      if(record)totals.studyReports++
    }
    assert.equal(after.s.history.at(-1).handOpened,opened?true:undefined)

    // Only allow the dedicated new report on the battle result and the latest history record.
    if(report){delete report.guardGranted;delete report.guardUsed;delete after.s.history.at(-1).studyReport.guardGranted;delete after.s.history.at(-1).studyReport.guardUsed}
    assert.deepEqual(after,before,JSON.stringify({...c,record}))
    digest.update(JSON.stringify(after))
    totals.frames+=after.b.frames?.length??0
    totals.events+=after.b.events?.length??0
    measured.push([after.b.stats,after.b.time,after.b.win,after.s.life,after.s.stones,after.s.gold,after.s.mp,report])
    totals.recordedAndSkippedPairs++
  }
  assert.deepEqual(measured[0],measured[1],JSON.stringify(c))
  totals.cases++
  if(!c.study)totals.zeroNode++
  if(c.key==='hold')totals.holds++
}
const fingerprint=dir=>Object.fromEntries(['battle.mjs','king/hand.mjs','king/run.mjs'].map(p=>[p,
  createHash('sha256').update(readFileSync(new URL(p,dir))).digest('hex')]))
console.log(JSON.stringify({baseline:fingerprint(oldRoot),candidate:fingerprint(root),totals,
  studies:new Set(cases.map(c=>c.study).filter(Boolean)).size,matchedDigest:digest.digest('hex')},null,2))
