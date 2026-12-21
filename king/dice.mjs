import {relics} from './dice-relics.mjs'
export {relics}
import {rng} from '../game.mjs'
import {undead} from '../campaign.mjs'
import {dress,myth,families} from './roster.mjs'
import {rollMark} from './imprint.mjs'
export const names=[...families,'유물']
export function shopRelic(s){
 const r=rng(s.seed,s.r,8653)
 return r(100)<25?Object.keys(relics)[r(Object.keys(relics).length)]:null
}
export function buy(s){
 const id=shopRelic(s)
 if(!id||s.phase!=='prep'||s.dice||s.offer||s.pending||s.artifacts.includes(id)||s.gold<relics[id][1])return false
 s.gold-=relics[id][1];s.artifacts.push(id);return true
}
export function begin(s){
 if(s.phase!=='prep'||s.dice||s.pending||s.offer||s.mp<1)return false
 const r=rng(s.seed,++s.draw,8670)
 s.mp--;s.dice={faces:Array.from({length:6},()=>r(6)),used:false}
 delete s.lastItem;delete s.lastProc
 return true
}
export function reroll(s,i){
 const d=s.dice
 if(!d||d.used||!Number.isInteger(i)||i<0||i>7)return false
 if(i<6){
  if(!s.artifacts.includes('finger')||s.fingerWave===s.r)return false
  s.fingerWave=s.r
 }else{
  if(!s.artifacts.includes('palm')||s.mp<1)return false
  s.mp--
 }
 const r=rng(s.seed,s.draw,8680+i)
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
 if(pattern==='2211')choices=[faces.find(i=>choices.includes(i))]
 if(pattern==='111111')choices=[0,1,2,3,4]
 if((pattern==='222'&&owns('triple'))||(pattern==='111111'&&owns('reverse')))grade=2
 const rand=rng(s.seed,s.draw,8691)
 if(grade===0&&s.nodes.includes('luck')&&rand(100)<1)grade=1
 if(pattern==='51'&&rand(100)<50)grade=3
 if(pattern==='6'||grade===3)grade=rand(100)<18?4:3
 const bonus=pattern==='321'?1+Number(owns('echo')):pattern==='51'?2:Number(pattern==='2211'&&owns('pair'))
 return {pattern,grade,choices,bonus,counts}
}
export function settleDice(s,i){
 if(!s.dice)return false
 const {pattern,grade,choices,bonus}=evaluate(s)
 if(choices.length?!choices.includes(i):i!==-1)return false
 const random=rng(s.seed,s.draw,8699)
 s.lastDice=s.dice.faces;delete s.dice
 if(pattern==='33'&&s.artifacts.includes('split'))s.mp++
 if(i===-1){
  s.misses++;s.waveMisses++
  if(s.artifacts.includes('mercy'))s.gold++
  if(s.nodes.includes('refund')&&random(100)<12)s.mp++
 }else if(i===5){
  const pool=Object.keys(relics).filter(k=>!s.artifacts.includes(k))
  const id=pool[random(pool.length||1)]
  if(id){s.artifacts.push(id);s.lastItem=id;s.itemDraws++}
  else s.gold+=3
  s.gold+=grade*2
 }else{
  const o=grade===4?myth[random(myth.length)]:i
  const u=dress(undead(-10,o,grade,random(5)))
  u.mark=rollMark(s.seed,s.draw)
  if(bonus)u.bonusLV=bonus
  s.offer=[u];s.found[grade]++
 }
 return true
}
