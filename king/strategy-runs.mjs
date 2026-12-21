// Normal, no nodes or purchases. Skip until a losing fight, commit one
// deterministic choice, never replace an outcome with the best of three.
import * as R from './run.mjs'
import * as D from './dice.mjs'
import {choose} from './hand.mjs'
import {plan,path,settleDecisions} from './simulate.mjs'
import assert from 'node:assert/strict'
const casual=process.argv.includes('--casual')
const totals={runs:0,fights:0,lossBefore:0,spent:0,reversed:0,results:[]}
const seeds=process.argv.includes('--lucky')?[2296,2787,3845,4464,5797]:Array.from({length:Number(process.argv[2]||8)},(_,i)=>i+1)
for(const seed of seeds){
 const s=Object.assign(R.fresh(seed),{diceMode:true,mp:5,gold:5,hand:0,swaps:0})
 totals.runs++
 const train=()=>{while(s.pending){const u=R.get(s,s.pending);assert.ok(R.evolve(s,casual&&u.g!==4&&u.lv<3?(u.id+s.seed+u.lv)%2:path(s,u,'even')))}}
 while(s.phase==='prep'){
  for(const u of s.army)while(R.progressReady(s,u)){s.pending=u.id;train()}
  while(s.mp>0){
   assert.ok(D.begin(s))
   assert.ok(D.settleDice(s,D.evaluate(s).choices[0]??-1))
   if(s.incoming)D.resolve(s,-1)
   if(!s.offer)continue
   let {i,target,swap}=plan(s,'even')
   if(casual&&target){
    const pool=s.army.filter(u=>u.lv<3)
    target=pool[(s.draw+s.seed)%pool.length]||target
   }
   if(R.free(s))assert.ok(R.recruit(s,i))
   else if(!target)R.dismissOffer(s)
   else if(swap)assert.ok(R.replace(s,i,swap.id,0,true))
   else if(!R.feed(s,target.id,s.offer[i].id,true))R.dismissOffer(s)
   train()
  }
  if(!casual){
   const positions=[23,3,43,11,31,0,40,20]
   const priority=u=>u.line===0?0:u.k===0||u.k===8?1:u.k===3?2:3
   const sorted=[...s.army].sort((a,b)=>priority(a)-priority(b)||b.lv-a.lv)
   sorted.forEach((u,i)=>{if(u.pos!==positions[i])R.move(s,u.id,positions[i])})
  }
  if(process.env.CAPTURE&&s.r===60) (await import("node:fs")).writeFileSync(process.env.CAPTURE+seed+".json",JSON.stringify(s))
  let result=R.start(s,false)
  assert.ok(result)
  totals.fights++
  if(!result.win){
   totals.lossBefore++
   if(result.crisis){
    const c=result.crisis
    assert.ok(choose(s,c,c.casting?'break':c.dead?'raise':'rage'))
    result=R.resumeBattle(s,false)
    totals.spent++;totals.reversed+=Number(result.win)
    totals.results.push([seed,s.r,s.handDecision.key,result.win])
   }
  }
  assert.ok(R.settle(s,result))
  settleDecisions(s,'even')
  if(s.incoming)D.resolve(s,-1)
  if(!R.next(s)){assert.equal(s.phase,'end');break}
 }
 console.log(JSON.stringify({casual,seed,r:s.r,win:s.r===60&&s.history.at(-1).win,found:s.found,misses:s.misses,spent:totals.spent,reversed:totals.reversed}))
}
