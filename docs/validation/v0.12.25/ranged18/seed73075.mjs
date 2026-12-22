// Run from the repository root under Node 24. The two MP counterfactuals run only in memory.
// Equalize the action count after the 18R settlement, leaving actual XP, gold and life unchanged.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const audit=pathToFileURL('tools/composition-audit.mjs').href
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==audit)return m
 let text=String(m.source)
 for(const [a,b] of [
  ['if(!s.offer)continue',"globalThis.audit73075('draw',s); if(!s.offer)continue"],
  ['train();updateGoal()', "train();updateGoal();globalThis.audit73075('trained',s)"],
  ['arrange(s,true)',"arrange(s,true); globalThis.audit73075('prep',s)"],
  ['assert.ok(R.settle(s,result))',"assert.ok(R.settle(s,result)); globalThis.audit73075('settled',s)"]
 ]){
  assert.equal(text.split(a).length,2)
  text=text.replace(a,b)
 }
 return {...m,source:text}
}})
const {R,formation,runBuild,base,option,set,counters}=await import(pathToFileURL('tools/balance-search/ranged18/engine.mjs'))
hook.deregister()
const seed=73075,goal='06200',pick=option('d30h2k15'),snapshot=x=>JSON.parse(JSON.stringify(x))
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
function exchange(s){
 const x=R.get(s,3),y=R.get(s,9)
 const p=x.pos,q=y.pos
 assert.ok(R.move(s,3,q))
 assert.equal(R.get(s,3).pos,q)
 assert.equal(R.get(s,9).pos,p)
}
function trace(candidate,mp18=null,swap20=false){
 set(candidate,'ranged')
 const prep={},records={},action={}
 const start=counters.used
 globalThis.audit73075=(stage,s)=>{
  if(s.r<18||s.r>22)return
  const n=s.r
  if(stage==='draw'){
   action[s.draw]=s.army.map(u=>[u.id,u.abs,u.xp])
   ;(records[n]??={draw:[]}).draw.push([s.draw,s.offer?.[0].title??null])
  }else if(stage==='trained'){
   const before=action[s.draw]
   const changed=s.army.filter(u=>!before.some(([k,l,x])=>u.id===k&&u.abs===l&&u.xp===x)).map(u=>u.id)
   records[n].draw.at(-1).push(...changed)
  }else if(stage==='prep'){
   if(n===20&&swap20)exchange(s)
   prep[n]=snapshot(s)
  }else if(stage==='settled'){
   const {mp,xp,gold,win}=s.history.at(-1)
   Object.assign(records[n],{win,life:s.life,mp,xp,gold})
   if(n===18&&mp18!=null)s.mp=mp18
  }
 }
 const run=runBuild(seed,{id:goal,goal:[...goal].map(Number)})
 assert.equal(counters.used-start,Number(candidate!==base))
 delete globalThis.audit73075
 return {prep,records,run}
}
function fight(src,swap=false){
 const s=snapshot(src)
 if(swap)exchange(s)
 const setup=formation(s)
 const pair=[3,9].map(id=>{
  const u=setup.find(a=>a.id===id&&!a.side)
  assert.equal(u.def,5)
  return [u.pos,u.max]
 })
 const start=counters.used
 const f=R.start(s,true)
 assert.equal(start,counters.used)
 assert.ok(!f.crisis)
 const foeHP=f.frames.at(-1).units.filter(u=>u.side).reduce((n,u)=>n+u.hp,0)
 return {cleric:pair[0],archer:pair[1],win:f.win,time:f.time,first:[f.first.id,f.first.time],opening:f.openingReport?.damage,foeHP,heal:f.stats.filter(x=>!x.side).reduce((z,x)=>z+x.heal,0)}
}
const a=trace(base),b=trace(pick)
assert.deepEqual(a.prep[18],b.prep[18])
assert.deepEqual([a.run.r,b.run.r],[23,22])
const output={seed,goal,selection:pick.id,prep18sha:sha(a.prep[18]),base:a.records,candidate:b.records,fixed:{}}
for(const n of [20,22]){
 const x=a.prep[n],y=b.prep[n]
 assert.deepEqual(x.enemy,y.enemy)
 assert.equal(x.hand,y.hand)
 const result=output.fixed[n]={enemySha:sha(x.enemy),hand:x.hand,base:fight(x),baseSwap:fight(x,true),candidate:fight(y),candidateSwap:fight(y,true)}
 assert.deepEqual([result.base.win,result.baseSwap.win,result.candidate.win,result.candidateSwap.win],[true,false,false,true])
 for(const run of [a,b]){
  const expected=run.run.waves[n-1],row=run===a?result.base:result.candidate
  assert.equal(expected.win,row.win)
  assert.equal(expected.t,row.time)
  assert.equal(expected.heal,row.heal)
 }
}
output.research={}
for(const [key,c,mp] of [['baseExtraMP',base,2],['candidateLessMP',pick,1]]){
 const x=trace(c,mp)
 const r=fight(x.prep[20])
 output.research[key]={mp,draw20:x.records[20].draw,combat20:r}
}
const moved=trace(pick,null,true)
assert.equal(moved.run.waves[19].win,true)
output.onlyMove20={end:moved.run.r,life:moved.run.life,losses:moved.run.losses,win:moved.run.win}
console.log(JSON.stringify(output,null,2))
