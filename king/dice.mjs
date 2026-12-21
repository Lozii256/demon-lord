import {relics,pickRelic,receive} from './dice-relics.mjs'
export * from './dice-relics.mjs'
import {MISS_CHARGE} from './hand.mjs'
import {rng} from '../game.mjs'
import {undead} from '../campaign.mjs'
import {dress,myth,families} from './roster.mjs'
import {rollMark} from './imprint.mjs'
export const names=[...families,'유물']
export function shopRelic(s){
 const r=rng(s.seed,s.r,8653)
 if(s.relicBought===s.r)return null
 return r(100)<(s.nodes.includes('hunt2')?35:s.nodes.includes('hunt')?30:25)?pickRelic('shop',r):null
}
export function buy(s){
 const id=shopRelic(s)
 if(!id||s.incoming||s.phase!=='prep'||s.dice||s.offer||s.pending||s.artifacts.includes(id)||s.gold<relics[id][1])return false
 s.gold-=relics[id][1];s.relicBought=s.r;return receive(s,id)
}
const streak=s=>Math.max(0,Math.min(4,Math.trunc(s.missStreak)||0))
export const summonBonus=s=>10*streak(s)
export const summonChance=s=>40+summonBonus(s)

// Sample conditional on the base prize. Ignore modifiers here so that a
// contract still rescues gem pairs. For 3+3, count an available soldier first.
function basePrize(faces){
 const a=evaluate({dice:{faces},artifacts:[],nodes:[],seed:0,draw:0})
 return a.gold?'gold':a.grade<0?'miss':a.choices.some(i=>i!==5)?'unit':'relic'
}
function initialFaces(s){
 const pick=rng(s.seed,s.draw,8671)(100)
 const target=pick<6?'relic':pick<20?'gold':pick<20+summonChance(s)?'unit':'miss'
 const roll=rng(s.seed,s.draw,8670)
 let faces
 do{faces=Array.from({length:6},()=>roll(6))}while(basePrize(faces)!==target)
 return faces
}
export function begin(s){
 if(s.incoming||s.phase!=='prep'||s.dice||s.pending||s.offer||s.mp<1)return false
 s.draw++;s.mp--;s.dice={faces:initialFaces(s),used:false}
 if(s.artifacts.includes('wild')&&rng(s.seed,s.draw,8672)(100)<12){
  const f=s.dice.faces.slice(0,5)
  const freq=x=>f.filter(y=>y===x).length
  const faces=[...f,[...f].sort((a,b)=>freq(b)-freq(a))[0]]
  const candidate={faces,used:false,wild:true}
  const before=evaluate(s),after=evaluate({...s,dice:candidate})
  if(after.grade>=before.grade && (!before.choices.length||after.choices.length) &&
     (!before.choices.some(i=>i!==5)||after.choices.some(i=>i!==5)))s.dice=candidate
 }
 delete s.soldRelic
 delete s.lastItem;delete s.lastProc
 return true
}
export const pinReady=s=>!!s.dice&&!s.dice.used&&s.artifacts.includes('pin')&&s.pinWave!==s.r
export function pinRoll(s,index,rowOnly=false){
 if(!pinReady(s)||!Number.isInteger(index)||index<0||index>5)return false
 if(rowOnly&&(!s.artifacts.includes('palm')||s.mp<1))return false
 const d=s.dice,roll=rng(s.seed,s.draw,9020+index+Number(rowOnly)*6)
 d.moving=[]
 d.faces=d.faces.map((v,i)=>{
  if(i===index||rowOnly&&Math.floor(i/3)!==Math.floor(index/3))return v
  d.moving.push(i)
  return roll(6)
 })
 d.pin=index;d.used=true;s.pinWave=s.r
 if(rowOnly)s.mp--
 return true
}
export function wildOptions(s){
 const d=s.dice
 if(!d||s.wildWave===s.r||!s.artifacts.includes('wild')||d.fated||d.faces.filter(v=>v===5).length<2)return []
 if(!d.faces.some((v,i)=>v===5&&i!==d.pin))return []
 return [...new Set(d.faces.filter(v=>v!==5))]
}
export function convertGem(s,face){
 if(!wildOptions(s).includes(face))return false
 const d=s.dice,i=d.faces.findLastIndex((v,j)=>v===5&&j!==d.pin)
 d.faces[i]=face;d.moving=[i];d.used=true;d.converted=true;s.wildWave=s.r
 return true
}
export const fateReady=s=>s.artifacts.includes('fate')&&s.fateStage!==Math.ceil(s.r/5)&&!!s.dice&&!s.dice.used
export function setFace(s,i,face){
 if(!fateReady(s)||![i,face].every(x=>Number.isInteger(x)&&x>=0&&x<6))return false
 s.dice.fated=true;s.dice.moving=[i];s.dice.faces[i]=face;s.dice.used=true;s.fateStage=Math.ceil(s.r/5)
 return true
}
// Only a pinned throw can be corrected once. Gem conversion ends the chain.
export const fingerReady=s=>!!s.dice && s.artifacts.includes('finger') && s.fingerWave!==s.r &&
 (!s.dice.used || (Number.isInteger(s.dice.pin) && !s.dice.converted && !s.dice.fated))
export function reroll(s,i){
 const d=s.dice
 if(!d||!Number.isInteger(i)||i<0||i>7||(d.used && i>=6))return false
 if(i<6){
  if(!fingerReady(s)||i===d.pin)return false
  s.fingerWave=s.r
 }else{
  if(!s.artifacts.includes('palm')||s.mp<1)return false
  s.mp--
 }
 const r=rng(s.seed,s.draw,8680+i)
 d.moving=i<6?[i]:i===6?[0,1,2]:[3,4,5]
 d.faces=d.faces.map((n,j)=>(i<6?i===j:Math.floor(j/3)===i-6)?r(6):n)
 d.used=true
 return true
}
export function evaluate(s){
 const faces=s.dice.faces
 const counts=names.map((_,i)=>faces.filter(x=>x===i).length)
 const pattern=counts.filter(Boolean).sort((a,b)=>b-a).join('')
 const owns=id=>s.artifacts.includes(id)
 let grade=({21111:-1,2211:0,3111:0,321:0,222:1,411:1,111111:1,42:2,33:2,51:2,6:3})[pattern]
 let choices=counts.flatMap((n,i)=>n===+pattern[0]?[i]:[])
 if(pattern==='21111')choices=[]
 if(pattern==='222')choices=choices.filter(i=>i!==5)
 if(pattern==='2211'){
  // Only a matched gem pair can activate the contract.
  if(counts[5]!==2||!owns('pair')){
   const gold=Number(counts[5]===1)
   return {pattern,grade:gold?0:-1,choices:[],bonus:0,counts,gold}
  }
  choices=choices.filter(i=>i!==5)
 }
 if(pattern==='111111')choices=[0,1,2,3,4]
 if((pattern==='222'&&owns('triple'))||(pattern==='111111'&&owns('reverse')))grade=2
 if(pattern==='411'&&owns('quartet'))grade=2
 if(pattern==='321'&&owns('leap'))grade=1
 const rand=rng(s.seed,s.draw,8691)
 if(grade===0&&s.nodes.includes('luck')&&rand(100)<(s.nodes.includes('luck2')?3:1))grade=1
 if(grade===0&&owns('crest'+choices[0])&&rng(s.seed,s.draw,8901)(100)<40)grade=1
 if(pattern==='51'&&rand(100)<(s.dice.used||s.dice.wild?12:50))grade=3
 if(pattern==='6'||grade===3)grade=rand(100)<18?4:3
 const bonus=pattern==='321'?1+Number(owns('echo')):pattern==='51'?2:Number(pattern==='2211'&&owns('pair'))
 return {pattern,grade,choices,bonus,counts,gold:0}
}
export function settleDice(s,i){
 if(!s.dice)return false
 const {pattern,grade,choices,bonus,gold}=evaluate(s)
 if(choices.length?!choices.includes(i):i!==-1)return false
 s.missStreak=grade<0?Math.min(4,streak(s)+1):0
 const random=rng(s.seed,s.draw,8699)
 delete s.soldRelic
 if(pattern==='6'&&s.artifacts.includes('greed'))s.mp+=2
 s.lastDice=s.dice.faces;delete s.dice
 if(s.artifacts.includes('split') && (pattern==='33'||(pattern==='222'&&s.artifacts.includes('triple')&&s.splitWave!==s.r))){
  s.mp++
  if(pattern==='222')s.splitWave=s.r
 }
 if(gold){
  s.gold+=gold+Number(s.nodes.includes("trade2")&&rng(s.seed,s.draw,8750)(100)<20)
 }else if(i===-1){
  s.hand=Math.min(100,(s.hand||0)+MISS_CHARGE)
  s.misses++;s.waveMisses++
  if(s.artifacts.includes('mercy'))s.gold++
  if(s.artifacts.includes('rescue')&&s.rescueWave!==s.r){s.mp++;s.rescueWave=s.r}
  else if(s.nodes.includes('refund')&&random(100)<(s.nodes.includes('refund2')?15:12))s.mp++
 }else if(i===5){
  const id=pickRelic(pattern[0],random)
  receive(s,id);s.itemDraws++
  if(!s.soldRelic&&!s.incoming)s.lastItem=id
 }else{
  if(s.artifacts.includes('coin'+i))s.gold++
  const o=grade===4?myth[random(myth.length)]:i
  const u=dress(undead(-10,o,grade,random(5)))
  u.mark=rollMark(s.seed,s.draw)
  const extra=bonus+Number(s.artifacts.includes('seal'+i)&&+pattern[0]>=3)
   +2*Number(grade>=1&&s.artifacts.includes('forge'))+5*Number(+pattern[0]>=5&&s.artifacts.includes('greed'))
  const training=extra+Number(pattern==='222'&&s.nodes.includes('ink2'))+Number(grade>=1&&s.nodes.includes('manual2')&&rng(s.seed,s.draw,8751)(100)<10)
  if(training)u.bonusLV=training
  s.offer=[u];s.found[grade]++
 }
 return true
}
