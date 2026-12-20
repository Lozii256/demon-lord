// Pass another checkout to compare the exact same pre-fight formations.
import {fight,formation} from '../battle.mjs'
import {simulate} from './simulate.mjs'
import {frontline} from './tactics.mjs'
import {resolve} from 'node:path'
const baseline=process.argv[2]
const old=baseline ? await import(resolve(baseline,'battle.mjs')) : null
const run=baseline ? (await import(resolve(baseline,'king/simulate.mjs'))).simulate : simulate
const groups={}
function measure(engine,s,name){
 const team=engine.formation(s).filter(u=>u.king&&!u.side)
 const front=team.filter(frontline).map(u=>u.id)
 const c=engine.fight(s,true)
 const k=name+(s.r%10===0?'Boss':'Field')
 const g=groups[k]??={times:[],loss:[],uses:[],wins:0,timeout:0}
 g.times.push(c.time)
 if(front.length)g.loss.push((c.events.find(e=>e.kind==='사망'&&front.includes(e.b))?.t??c.time*20)/20)
 g.uses.push(team.reduce((n,u)=>n+c.events.filter(e=>e.a===u.id&&u.kit.includes(e.kind)&&!e.mastery).length,0)/team.length)
 g.wins+=+c.win
 g.timeout+=+(c.time>=60)
}
for(let seed=7001;seed<=7000+Number(process.argv[3]||4);seed++)
 run(seed,'summon',5,s=>{
  if(![1,4,7,10,13,18,20,24,27,30,36,40,42,48,50,52,56,59,60].includes(s.r))return
  if(old)measure(old,structuredClone(s),'before')
  measure({formation,fight},structuredClone(s),'after')
 },'normal')
for(const [k,g] of Object.entries(groups)){
 const mid=a=>{if(!a.length)return null;a.sort((x,y)=>x-y);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2}
 console.log(k,g.times.length,g.wins,g.timeout,mid(g.times),mid(g.loss),mid(g.uses))
}
