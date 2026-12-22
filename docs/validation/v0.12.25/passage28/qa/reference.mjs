// Run from the isolated 0d27730 checkout. Interpose decisions on the reference bot only.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const source=pathToFileURL('tools/composition-audit.mjs').href
const {healingOption,suggestedCells}=await import(pathToFileURL('king/ranged-advice.mjs'))
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
const hook=registerHooks({load(url,c,next){
  const m=next(url,c)
  if(url!==source)return m
  let code=String(m.source)
  function at(anchor,replacement){
    assert.equal(code.split(anchor).length,2)
    code=code.replace(anchor,replacement)
  }
  at('goal=fixedGoal(s,build)',"goal=build.id==='flex'?flexibleGoal(s):fixedGoal(s,build)")
  at('R.evolve(s,expertPath(s,u,goal))','R.evolve(s,globalThis.__qa.branch(s,u,expertPath(s,u,goal)))')
  if(globalThis.__p28Playback){
    at('used+=Number(correctDice(s,policy,goal))','if(!globalThis.__qa.miss(s,D,formation))used+=Number(correctDice(s,policy,goal))')
    at('R.start(s,false)','R.start(s,s.r>=26&&s.r<=28)')
    at('R.resumeBattle(s,false)','R.resumeBattle(s,s.r>=26&&s.r<=28)')
  }
  at('arrange(s,true)','arrange(s,true);globalThis.__qa.place(s,formation(s),R)')
  at('const k=chooseHand(s,c,policy)','const k=globalThis.__qa.choose(s,c,chooseHand(s,c,policy))')
  at('assert.ok(R.settle(s,result))','assert.ok(R.settle(s,result));globalThis.__qa.settled(waves.at(-1),setup,result,s)')
  return {...m,source:code}
}})
export const {runBuild}=await import(source).finally(()=>hook.deregister())
export const run=(seed,id)=>{
  const g=id.split('.')[0]
  return runBuild(seed,g==='flex'?{id:g}:{id:g,goal:[...g].map(Number)})
}
export function branch(s,u,fallback,id){
  if(healingOption(s,u))return 1
  if(id==='02600.3'&&u.origin===2&&u.g!==4&&u.lv===1)
    return + (s.army.filter(v=>v!==u&&v.origin===2&&v.lv>1&&[2,5,6].includes(v.job)).length<3)
  return fallback
}
export function place(s,actors,R){
  const map=suggestedCells(s,actors)
  if(map)for(const [uid,p] of map)if(R.get(s,uid).pos!==p)assert.ok(R.move(s,uid,p))
  return map
}
export function digest(actors){
  const enemies=actors.filter(u=>u.side)
  return enemies.some(u=>u.champion)?hash(enemies.map(u=>[u.id,u.k,u.pos,u.g,u.lv,u.max,u.atk,u.def,u.champion])).slice(0,24):null
}
if(pathToFileURL(process.argv[1]).href===import.meta.url){
  const file='docs/validation/v0.12.25/streak19/applied.jsonl.xz'
  const raw=execFileSync('xz',['-dc',file],{encoding:'utf8',maxBuffer:50*1024*1024})
  const groups=['02600.3','04400.2','06200.2']
  const summary={base:'0d27730fdb2bd6cf757191907967627927b29344',runs:0,rounds:0,boss:0,rounds17:0,boss17:0,hand:0,guided:0,training:0,changed:0,goals:{},checkpoints:{}}
  const states=createHash('sha256')
  for(const x of raw.trimEnd().split('\n').map(JSON.parse)){
    const {seed,id,trace,rows:{guided:g}}=x
    if(!groups.includes(id))continue
    summary.goals[id]=(summary.goals[id]??0)+1
    summary.runs++
    assert.equal(seed,84000+summary.goals[id])
    const jobs=[],moves=[],training=[]
    let check
    globalThis.__qa={
      branch(s,u,fallback){
        const vote=branch(s,u,fallback,id)
        if(u.origin===2&&u.lv<3&&u.g!==4){
          const n=s.army.filter(v=>v!==u&&v.origin===2&&v.lv>=2&&[2,5,6].includes(v.job)).length
          jobs.push([s.r,u.id,u.lv,u.job,n,fallback,vote])
          if(healingOption(s,u)){
            summary.training++
            if(!fallback)summary.changed++
            training.push([s.r,u.id,fallback])
          }
        }
        return vote
      },
      place(s,actors,R){
        const map=place(s,actors,R)
        if(map){moves.push([s.r,...map]);summary.guided++}
        check=null
      },
      choose(s,c,fallback){
        assert.equal(s.hand,100)
        summary.hand++
        check=[fallback,c.dead,+c.casting,c.hp,null,c.alive]
        return fallback
      },
      settled(w,actors,f,s){
        const h=digest(actors),r=w.r
        assert.equal(Boolean(h),r%5===0)
        summary.rounds++;summary.boss+=+!!h
        states.update(hash([seed,id,r,actors,f,s]))
        if(r<17)return
        summary.rounds17++;summary.boss17+=+!!h
        const u=actors.filter(v=>!v.side)
        const eligible=+(r<=19&&u.length===8&&u.every(v=>v.range>=2))
        if(check)check[4]=w.foeHP
        const jobsByType=Array.from({length:7},(_,i)=>u.filter(v=>v.origin===2&&v.g!==4&&v.job===i).length)
        const previous=eligible?[13,33,2,42,21,0,40,10].map(pos=>u.find(v=>v.pos===pos)?.id??null):null
        const lineup=r<=19?u.map(v=>[v.id,v.pos,v.origin,v.g,v.lv,v.job]):null
        const rec=[r,w.actual,+w.win,w.life,s.life,w.hand,w.handAction,+w.before,eligible,eligible?check:null,
          jobsByType,w.stars3,w.rank,w.enemyKilled,w.firstDown,w.firstCause,w.t,w.damage-w.handDamage,w.heal,w.taken,w.absorbed,w.attackPriest.damage-w.attackPriest.hand,w.hp,w.atk,w.foeHP,h,previous,lineup,
          f.stats.filter(v=>!v.side).reduce((n,v)=>n+(v.heal??0),0)]
        assert.deepEqual(rec,g.w[r-17])
        if([17,18,19,20,25,26,27,28,29,30,40,60].includes(r)){
          const j=summary.checkpoints[r]??={n:0,life:[0,0,0],win:0,end:0}
          j.n++;j.life[w.life-1]++;j.win+=+w.win;j.end+=+(g.end===r)
        }
      }
    }
    const result=run(seed,id)
    assert.deepEqual([result.r,result.life,+result.win,jobs,moves,training],[g.end,g.life,g.clear,g.jobs,trace.moves,trace.training])
    assert.equal(g.w.length,Math.max(0,result.r-16))
  }
  assert.equal(summary.runs,300)
  summary.states=states.digest('hex')
  console.log(JSON.stringify(summary,null,2))
}
