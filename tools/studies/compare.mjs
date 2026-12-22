import * as R from '../../king/run.mjs'
import {choose,choices} from '../../king/hand.mjs'
import {handStudies} from '../../king/hand-studies.mjs'
import assert from 'node:assert/strict'
for(const mode of ['easy','normal','hard'])for(const seed of [1,2])for(const r of [5,6,10]){
 const base=Object.assign(R.fresh(seed,null,0,mode),{diceMode:true,hand:100,r:r-1,phase:'result',handUnlocked:true})
 assert(R.next(base))
 const c=R.start(base,false).crisis
 if(!c)continue
 for(const [power] of choices(c)){
  if(power==='hold')continue
  const s=structuredClone(base)
  assert(choose(s,c,power))
  const run=state=>{
   const b=R.resumeBattle(state,false)
   const allies=b.stats.filter(u=>!u.side)
   return [b.win,b.time,...['damage','heal','taken'].map(k=>allies.reduce((n,u)=>n+(u[k]||0),0))]
  }
  const old=run(s)
  for(const n of handStudies.filter(n=>n.keys.includes(power))){
   const x=structuredClone(s)
   x.handResearch=n.key
   x.nodes.push(n.id)
   const now=run(x)
   assert.equal(x.hand,0)
   console.log(JSON.stringify({mode,seed,r,power,study:n.key,old,now}))
  }
 }
}
