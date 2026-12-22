// Four paired isolated replays per preparation. Never feed outcomes back into a run.
import {pathToFileURL} from 'node:url'
import {readdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const {base,option,set,R,formation,choose,choices,chooseHand,eligible}=await import(pathToFileURL('tools/balance-search/ranged18/engine.mjs'))
const candidate=option('d30h2k15')
const [train,hold]=process.argv.slice(2)
const healer=u=>u.origin===2&&u.g!==4&&[2,5,6].includes(u.job)
const healing=['응급 치유','집중 치유','성역','구원']
const front=u=>u.pos===13||u.pos===33
const weight=u=>u.max*(1+u.def/100)
function swap(s,team){
 const targets=team.filter(u=>front(u)&&healer(u)).sort((a,b)=>a.pos-b.pos)
 const others=team.filter(u=>!front(u)&&!u.kit.some(k=>healing.includes(k))).sort((a,b)=>weight(b)-weight(a)||a.id-b.id)
 const plan=targets.map((a,i)=>[a.id,others[i].id,a.pos,others[i].pos])
 const next=structuredClone(s),proof=structuredClone(s)
 for(const [a,b,x,y] of plan){
   assert.ok(R.move(next,a,y))
   R.get(proof,a).pos=y
   R.get(proof,b).pos=x
 }
 assert.deepEqual(next,proof)
 return {next,plan}
}
function simulate(state,opt){
 const s=structuredClone(state)
 set(opt,'ranged')
 const first=R.start(s,false)
 assert.ok(first)
 let f=first,handAction=null
 if(!first.win&&first.crisis){
  const c=first.crisis
  handAction=chooseHand(s,c,'expert')
  assert.ok(choices(c).some(([id])=>id===handAction)&&choose(s,c,handAction))
  if(handAction!=='hold')f=R.resumeBattle(s,false)
 }
 const own=f.stats.filter(x=>!x.side)
 const sum=k=>own.reduce((n,x)=>n+x[k],0)
 return {before:first.win,win:f.win,t:f.time,firstDown:f.first?.time??null,
   healerFirst:!!f.first&&healer(R.get(s,f.first.id)),handAction,
   firstKill:f.obs18.kill,alive:f.obs18.alive,kills:new Set(f.kills).size,
   damage:sum('damage'),taken:sum('taken'),heal:sum('heal'),absorbed:sum('absorbed')}
}
for(const [label,dir,ranges,count] of [['training',train,[[1,100],[71001,71100]],140],['holdout',hold,[[73001,73100]],73]]){
 let n=0
 for(const file of readdirSync(dir).filter(f=>/^\d+-18\.json$/.test(f)).sort((a,b)=>parseInt(a)-parseInt(b))){
  const seed=parseInt(file)
  if(!ranges.some(([lo,hi])=>seed>=lo&&seed<=hi))continue
  const {s,w}=JSON.parse(readFileSync(join(dir,file)))
  if(!w.exact)continue
  assert.ok(s.seed===seed&&s.mode==='normal'&&s.r===18&&s.phase==='prep'&&w.actual==='04400'&&w.goal==='04400'&&!s.nodes.length&&s.pact===null)
  const all=formation(s)
  assert.ok(eligible(s,all,'ranged'))
  const {next,plan}=swap(s,all.filter(u=>!u.side))
  const arms=[simulate(s,base),simulate(next,base),simulate(s,candidate),simulate(next,candidate)]
  for(const k of ['before','win','t','firstDown','handAction','damage','taken','heal','absorbed'])assert.equal(arms[0][k],w[k],seed+' '+k)
  if(!plan.length)for(const i of [0,2])assert.deepEqual(arms[i],arms[i+1])
  console.log(JSON.stringify({label,seed,plan,arms}))
  n++
 }
 assert.equal(n,count)
}
