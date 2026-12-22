import * as R from '../../king/run.mjs'
import * as D from '../../king/dice.mjs'
import {choose} from '../../king/hand.mjs'
import assert from 'node:assert/strict'
function trial(seed){
 const s=Object.assign(R.fresh(seed,undefined,0,'normal'),{diceMode:true,mp:5,gold:5,hand:0,swaps:0})
 R.frontline(s)
 const powers=[]
 while(s.phase==='prep'){
  while(s.mp>0){
   assert(D.begin(s))
   assert(D.settleDice(s,D.evaluate(s).choices[0]??-1))
   if(s.incoming)D.resolve(s,-1)
   if(!s.offer)continue
   if(R.free(s))R.recruit(s,0)
   else{
    const card=s.offer[0], u=s.army.filter(a=>R.estimate(s,a.id,card.id,false)).sort((a,b)=>(a.lv===3)-(b.lv===3)||((b.origin===card.origin)-(a.origin===card.origin))||b.lv-a.lv||b.abs-a.abs)[0]
    if(!u||!R.feed(s,u.id,card.id,false))return
   }
   while(s.pending)if(!R.evolve(s,R.get(s,s.pending).origin===2?1:0))return
  }
  if(s.gold>=6)for(let i=0;i<s.shop.length;i++)if(R.equip(s,i))break
  let r=R.start(s,false)
  if(!r)return
  if(!r.win&&r.crisis){
   const k=r.crisis.casting?'break':r.crisis.dead?'raise':'guard'
   if(choose(s,r.crisis,k)){powers.push([s.r,k]);r=R.resumeBattle(s,false)}
  }
  assert(R.settle(s,r))
  const b=s.history.at(-1)
  if(b.draft)R.chooseRelic(s,0)
  if(b.story)R.answer(s,0)
  if(s.incoming)D.resolve(s,-1)
  if(!R.next(s)){console.log(seed,s.r,b.win,powers);return s.r===60&&b.win}
  R.frontline(s)
 }
}
for(let n=+process.argv[2];n<=+process.argv[3];n++)if(trial(n))break
