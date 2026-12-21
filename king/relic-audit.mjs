import * as R from './run.mjs'
import * as D from './dice.mjs'
import {award} from './expedition.mjs'
const base=R.fresh(1,null,0,'normal')
for(const policy of [0,1]){
 let legend=0,myth=0,high=0,rare=0,duplicate=0,draws=0,full=0
 const tier=id=>D.relics[id][3]
 for(let seed=1;seed<=1000;seed++){
  const s={...base,seed,mp:5,gold:5,diceMode:true,artifacts:[],history:[],found:[0,0,0,0,0]}
  function equip(){
   if(!s.incoming)return
   const a=s.artifacts.map(tier)
   D.resolve(s,tier(s.incoming)>Math.min(...a)?a.indexOf(Math.min(...a)):-1)
  }
  for(s.r=1;s.r<=60;s.r++){
   D.buy(s);equip()
   while(s.mp){
    if(!D.begin(s))throw Error('blocked')
    draws++
    const a=D.evaluate(s)
    if(policy?a.pattern.startsWith('4')&&a.choices[0]<5:a.grade<1){
     const i=s.dice.faces.findIndex(x=>policy?a.counts[x]!==4:a.counts[x]===1)
     if(i>=0)D.reroll(s,i)
    }
    D.settleDice(s,D.evaluate(s).choices[0]??-1);delete s.offer
    if(s.soldRelic)duplicate++
    equip()
   }
   if(s.r===30&&s.artifacts.length===5)full++
   s.mp+=R.rewards(s,true).mp;s.gold+=s.r%5?2:5
   s.history.push({r:s.r,win:true});award(s)
   const draft=s.history.at(-1).draft
   if(draft){
    s.phase='result';R.chooseRelic(s,draft.map(tier).indexOf(Math.max(...draft.map(tier))));equip();s.phase='prep'
   }
  }
  high+=Number(s.artifacts.some(id=>tier(id)===3));rare+=Number(s.artifacts.some(id=>tier(id)>=2))
  legend+=Number(s.found[3]>0);myth+=Number(s.found[4]>0)
 }
 console.log({policy,legend,myth,high,rare,duplicate,draws,full})
}
