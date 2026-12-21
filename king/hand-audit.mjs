import {dress} from './roster.mjs'
// Synthetic normal-mode encounters with the starting four. No farming or
// gear, full gauge. Repeat exactly the same seed and lineup for every arm.
import * as D from './dice.mjs'
import * as R from './run.mjs'
import {choose,choices} from './hand.mjs'
import assert from 'node:assert/strict'
const m={total:0,win:0,loss:0,tries:0,saved:0,atLeastOne:0,arms:{}}
const grown=process.argv.includes('--recruits')
for(let seed=1;seed<=(grown?24:12);seed++)for(const r of grown?[10,15,20]:[2,3,4,5,6,7,8,9,10]){
 const s=Object.assign(R.fresh(seed),{diceMode:true,hand:100,r:r-1,phase:'result'})
 R.next(s)
 if(grown){
  s.mp=20
  while(s.mp>0&&R.free(s)){
   assert.ok(D.begin(s))
   D.settleDice(s,D.evaluate(s).choices[0]??-1)
   if(s.offer)R.recruit(s,0)
   if(s.incoming)D.resolve(s,-1)
  }
  if(process.argv.includes("--trained"))s.army=s.army.map((u,i)=>dress(u,i%2?1:2))
  s.hand=100
 }
 const b=R.start(s,false)
 m.total++
 if(b.win){m.win++;continue}
 m.loss++
 if(!b.crisis)continue
 let any=false
 for(const [key] of choices(b.crisis).slice(0,3)){
  const copy=structuredClone(s)
  assert.ok(choose(copy,b.crisis,key))
  const result=R.resumeBattle(copy,false)
  const arm=m.arms[key]??={n:0,won:0}
  arm.n++;arm.won+=Number(result.win)
  if(result.win)any=true
  if(key===(b.crisis.casting?'break':'raise')){
   m.tries++;m.saved+=Number(result.win)
   if(result.win)console.log('save',seed,r,key)
  }
 }
 m.atLeastOne+=Number(any)
}
console.log(JSON.stringify(m))
