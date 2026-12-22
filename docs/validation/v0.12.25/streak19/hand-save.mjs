// Single-branch sensitivity tests on the same seeds. Start from 1R if a policy can diverge.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const read=execFileSync('xz',['-dc',process.argv[2]],{encoding:'utf8'}).trim().split('\n').map(JSON.parse)
assert.equal(read.length,72)
const audit=pathToFileURL('tools/composition-audit.mjs').href
let loaded=0,quota,policy,holds
const hook=registerHooks({load(href,context,next){
 const m=next(href,context)
 if(href!==audit)return m
 loaded++
 let src=String(m.source)
 function patch(from,to){
  assert.equal(src.split(from).length,2)
  src=src.replace(from,to)
 }
 patch('right<(goal[2]?2:1)','right<(goal[2]?globalThis.__saveProbe.quota():1)')
 patch('const k=chooseHand(s,c,policy)','const k=globalThis.__saveProbe.decide(s,c,setup,chooseHand(s,c,policy))')
 return {...m,source:src}
}})
const {runBuild}=await import(audit).finally(()=>hook.deregister())
assert.equal(loaded,1)
function preserve(r,life,hp,max){
 if(life<2)return false
 if(policy==='early')return r===16
 if(r<17||r>19)return false
 if(policy==='reserve')return r<19
 return 100*hp>=+policy*max
}
globalThis.__saveProbe={
 quota:()=>quota,
 decide(s,c,setup,original){
  const max=setup.filter(u=>u.side).reduce((a,u)=>a+u.max,0)
  if(!preserve(s.r,s.life,c.hp,max))return original
  assert.ok(s.r>=16&&s.r<=19&&!setup.some(u=>u.champion))
  if(original!=='hold')holds.push(s.r)
  return 'hold'
 }
}
for(const x of read){
 const {seed,id}=x
 const [goal,q]=id.split('.')
 quota=+q
 const by={}
 for(policy of ['early','reserve','75','80']){
  const first=x.rounds.find(w=>w.action&&w.action!=='hold'&&preserve(w.r,w.life,w.hp,w.max))
  if(!first)continue
  holds=[]
  const row=runBuild(seed,{id:goal,goal:[...goal].map(Number)})
  assert.equal(row.nodes.length,0);assert.equal(row.pact,null)
  assert.equal(first.r,holds[0])
  const rounds=row.waves.slice(0,25).map(w=>[w.life,w.hand,w.before,w.handAction,w.win])
  for(const w of x.rounds.slice(0,first.r-1)){
   assert.deepEqual(rounds[w.r-1],[w.life,w.before,w.natural,w.action,w.final])
  }
  assert.deepEqual(rounds[first.r-1],[first.life,first.before,first.natural,'hold',false])
  by[policy]={r:row.r,clear:row.win,life:row.life,holds,rounds}
 }
 console.log(JSON.stringify({seed,id,by}))
}
