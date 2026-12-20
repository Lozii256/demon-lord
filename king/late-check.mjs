// Compare normal campaign attrition without changing the auto-player's choices.
import {simulate} from './simulate.mjs'
import {start,move} from './run.mjs'
const groups = {}, ends = {}
const slots = {base:null,spread:[23,3,43,12,32,0,40,21],packed:[23,13,22,12,21,11,20,10]}
for (let seed=7001;seed<=7000+Number(process.argv[2]||30);seed++) {
  const style=['summon','even','focus'][(seed-7001)%3]
  const run=simulate(seed,style,4,s=>{
    if (s.r<=40 || s.r%5===0) return
    const type=s.enemy[0]?.squad
    for(const [layout,cells] of Object.entries(slots)){
      const risk=['volley','siege'].includes(type)
      if(cells&&!risk) continue
      const copy=structuredClone(s)
      if(cells) [...copy.army].sort((a,b)=>b.pos%10-a.pos%10||a.id-b.id).forEach((a,i)=>move(copy,a.id,cells[i]))
      const b=start(copy,true)
      const own=frame=>frame.units.filter(u=>!u.side && s.army.some(a=>a.id===u.id))
      const left=own(b.frames.at(-1))
      const hp=left.reduce((n,u)=>n+Math.min(1,u.hp/u.max),0)/own(b.frames[0]).length
      for(const key of [layout==='base'?'all':null,risk?layout:null].filter(Boolean)){
        const g=groups[key]??={n:0,wins:0,losses:0,hp:[],seconds:[]}
        g.n++;g.wins+=Number(b.win);g.losses+=s.army.length-left.length
        g.hp.push(hp);g.seconds.push(b.time)
      }
    }
  },'normal',true)
  ends[run.r]=(ends[run.r]||0)+1
}
const quantiles=a=>[.1,.5,.9].map(q=>Number(a.sort((x,y)=>x-y)[Math.floor(a.length*q)].toFixed(3)))
for(const g of Object.values(groups)){
  g.hp=quantiles(g.hp);g.seconds=quantiles(g.seconds)
}
console.log(JSON.stringify({ends,groups}))
