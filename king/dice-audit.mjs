import * as R from './run.mjs'
import * as D from './dice.mjs'
const base=R.fresh(1,null,0,'normal')
for(const variant of ['gate','dice','finger']){
 const diceMode=variant!=='gate'
 const total=[0,0,0,0,0],runs=2000
 let legendary=0,mythic=0,rolls=0
 for(let seed=1;seed<=runs;seed++){
 const s={...base,seed,diceMode,found:[0,0,0,0,0],artifacts:variant==='finger'?['finger']:[],mp:diceMode?5:15,gold:5}
 for(s.r=1;s.r<=60;s.r++){
 s.gate=0
 while(s.mp>=(diceMode?1:3)){
 if(diceMode){
 if(!D.begin(s))throw Error('blocked')
 const first=D.evaluate(s)
 if(variant==='finger'&&first.grade<1){
  const index=s.dice.faces.findIndex(i=>first.counts[i]===1)
  if(index>=0)D.reroll(s,index)
 }
 const {choices}=D.evaluate(s)
 D.settleDice(s,choices[0]??-1)
 }else if(!R.draw(s,s.gate===3?'safe':undefined))throw Error('blocked')
 delete s.offer;delete s.twin;s.artifacts=variant==='finger'?['finger']:[];rolls++
 }
 s.mp+=R.rewards(s,true).mp
 }
 s.found.forEach((x,i)=>total[i]+=x)
 legendary+=Number(s.found[3]>0);mythic+=Number(s.found[4]>0)
 }
 console.log({variant,rolls:rolls/runs,units:total.map(n=>n/runs),legendary,mythic,runs})
}
