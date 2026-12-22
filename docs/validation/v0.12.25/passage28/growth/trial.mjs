// 0d27730, Node 24. Vary only one choice per arm, the training target or whether to keep a frontliner.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {healingOption,suggestedCells} from '../../../../../king/ranged-advice.mjs'
const url=path=>new URL(path,import.meta.url)
const root=url('../../../../../tools/composition-audit.mjs').href
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const hook=registerHooks({load(path,c,next){
  const m=next(path,c)
  if(path!==root)return m
  let code=String(m.source)
  const patch=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,b)}
  patch('u.g*.4\n      })','u.g*.4\n      })\n      target=globalThis.trial167(s,card,options,target,R)')
  patch('if(!swap){\n      const options=', 'if(swap&&globalThis.trial167.keep(s,card,swap,formation))swap=null\n    if(!swap){\n      const options=')
  patch('arrange(s,true)','if(s.r===30)globalThis.trial167.checkpoint(s)\n   arrange(s,true)')
  return {...m,source:code}
}})
const {run,plan}=await import('../../../../../tools/balance-search/streak19/engine.mjs').finally(()=>hook.deregister())
const historic=fileURLToPath(url('../../streak19/applied.jsonl.xz'))
const old=execFileSync('xz',['-dc',historic],{encoding:'utf8',maxBuffer:32<<20}).trim().split('\n').map(x=>JSON.parse(x))
const [mode,part,workers]=process.argv.slice(2)
assert.ok(['original','fresh','retention'].includes(mode))
assert.ok(Number.isInteger(+part)&&Number.isInteger(+workers)&&+part>=0&&+part<+workers)
const ctrl=globalThis.__s19
const {job,place,collect}=ctrl
let context
ctrl.job=(s,u,k)=>{
  const choice=job(s,u,k)
  if(!healingOption(s,u))return choice
  context.first.push([s.r,u.id])
  return 1
}
ctrl.place=(s,formation,R)=>{
  place(s,formation,R)
  if(s.r<17||s.r>19)return
  const cells=suggestedCells(s,formation(s))
  if(cells)for(const [id,p] of cells)if(R.get(s,id).pos!==p)assert.ok(R.move(s,id,p))
}
const unit=u=>[u.id,u.origin,u.g,u.lv,u.job,u.abs,u.xp||0,u.preStudy||0,u.practice||0,u.paths?.length||0]
function pick(s,card,options,target,R){
  if(s.r<31||s.r>39||s.r%5===0)return target
  const elves=options.filter(u=>u.origin===1&&u.lv===2&&u.pos>=0)
  const gap=u=>(R.goal(u)-u.abs)*100-(u.xp||0)
  elves.sort((a,b)=>gap(a)-gap(b)||a.id-b.id)
  if(!elves.length)return target
  const proposed=elves[0]
  assert.ok(target&&R.estimate(s,proposed.id,card.id,true))
  context.offers.push([s.r,unit(card),unit(target),unit(proposed)])
  return context.focus?proposed:target
}
pick.keep=(s,card,swap,formation)=>{
  if(!context.keep||s.r<31||s.r>39||s.r%5===0||![1,2].includes(card.origin)||card.g===4)return false
  const team=formation(s).filter(a=>!a.side)
  const front=team.filter(a=>a.range<2)
  if(front.length>3||!front.some(a=>a.id===swap.id)||team.filter(a=>[1,2].includes(a.origin)).length<5)return false
  context.keep.push([s.r,unit(swap),unit(card),front.length])
  return true
}
pick.checkpoint=s=>context.checkpoint=digest(s)
globalThis.trial167=pick
ctrl.collect=(w,setup,s,f)=>{
  collect(w,setup,s,f)
  if(w.r<30)return
  const actors=setup.filter(a=>!a.side),foes=setup.filter(a=>a.side)
  const group=actors.map(a=>[a.id,a.origin,a.g,a.lv,a.job,a.range,a.max,a.atk])
  const boss=foes.find(a=>a.champion)
  assert.equal(!!boss,w.r%5===0)
  context.battles.push({r:w.r,life:w.life,after:s.life,win:+w.win,hand:w.hand,use:w.handAction,
    before:+w.before,comp:w.actual,stars:w.stars3,rank:w.rank,hp:w.hp,atk:w.atk,foeHP:w.foeHP,
    front:w.front,early:w.firstDown,cause:w.firstCause,t:w.t,kills:w.enemyKilled,foes:w.enemyCount,
    dealt:w.damage-w.handDamage,heal:w.heal,taken:w.taken,shield:w.absorbed,actors:group,
    elf3:actors.filter(a=>a.origin===1&&a.lv===3).length,
    byRace:w.byRace.map(a=>[a.n,a.damage,a.heal,a.taken,a.absorbed]),
    enemy:digest(foes.map(a=>[a.id,a.k,a.pos,a.g,a.lv,a.max,a.atk,a.def,a.champion]))})
}
function play(seed,id,focus,reference,keep=null){
  context={focus,keep,offers:[],battles:[],first:[]}
  const {row}=run(seed,id)
  if(reference){
    for(const [r,uid] of context.first){
      const j=row.jobs.find(x=>x[0]===r&&x[1]===uid&&x[2]===1)
      if(j)j[6]=1
    }
    assert.deepEqual(row,reference)
  }
  const {offers,battles,checkpoint}=context
  assert.equal(battles.length,Math.max(0,row.end-29))
  return {end:row.end,life:row.life,clear:row.clear,before:digest(row.w.filter(w=>w[0]<30)),
    checkpoint:checkpoint||null,offers,battles}
}
const different=e=>e[2][0]!==e[3][0]
function pair(seed,id,reference){
  const baseline=play(seed,id,false,reference)
  let focus=null
  if(baseline.offers.some(different)){
    focus=play(seed,id,true)
    const first=baseline.offers.findIndex(different)
    assert.deepEqual(focus.offers.slice(0,first+1),baseline.offers.slice(0,first+1))
    const r=baseline.offers[first][0]
    assert.equal(focus.before,baseline.before)
    assert.equal(focus.checkpoint,baseline.checkpoint)
    for(let i=0;i<Math.min(focus.battles.length,baseline.battles.length);i++){
      const a=baseline.battles[i],b=focus.battles[i]
      if(a.r<r)assert.deepEqual(a,b)
      assert.equal(a.enemy,b.enemy)
    }
  }
  console.log(JSON.stringify({mode,id,seed,baseline,focus}))
}
if(mode==='fresh'){
  for(let seed=89001+Number(part);seed<=89100;seed+=Number(workers))
    for(const id of plan.groups)pair(seed,id)
}else if(mode==='retention'){
  const rows=execFileSync('xz',['-dc',process.argv[5]],{encoding:'utf8',maxBuffer:32<<20}).trim().split('\n').map(x=>JSON.parse(x)).filter(x=>x.baseline.end>=30)
  for(let i=+part;i<rows.length;i+=Number(workers)){
    const {mode:origin,id,seed,baseline}=rows[i]
    const keep=[]
    const candidate=play(seed,id,false,null,keep)
    assert.equal(baseline.before,candidate.before)
    assert.equal(baseline.checkpoint,candidate.checkpoint)
    for(let j=0;j<Math.min(baseline.battles.length,candidate.battles.length);j++){
      const a=baseline.battles[j],b=candidate.battles[j]
      assert.equal(a.enemy,b.enemy)
      if(!keep.length||a.r<keep[0][0])assert.deepEqual(a,b)
    }
    if(!keep.length)assert.deepEqual(candidate,baseline)
    console.log(JSON.stringify({mode:origin,id,seed,keep,candidate:keep.length?candidate:null}))
  }
}else{
  const ids=plan.groups
  const rows=old.filter(x=>ids.includes(x.id)&&x.rows.guided.end>=30)
  for(let i=+part;i<rows.length;i+=Number(workers)){
    const x=rows[i]
    pair(x.seed,x.id,x.rows.guided)
  }
}
