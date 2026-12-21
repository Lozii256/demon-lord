// node king/contact-duel-audit.mjs <version root> <saved battle states JSON>
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
const [root,file]=process.argv.slice(2)
const {formation,fight}=await import(pathToFileURL(resolve(root,'battle.mjs')))
const {project}=await import(pathToFileURL(resolve(root,'king/field.mjs')))
const column=x=>x<=3?8+8.2*x:x>=6?89.5+7.6*(x-9):32.6+34.1*(x-3)/3
let rows=[]
for(const s of JSON.parse(readFileSync(file))){
 const b=fight(s,true),init=formation(s),melee=new Map(init.filter(u=>u.range<2).map(u=>[u.id,u.range])),ranged=new Map(init.filter(u=>u.range>=2).map(u=>[u.id,u.range]))
 project(b.frames,new Set(init.filter(u=>u.champion).map(a=>a.id)),column,1144,720)
 const first=new Map()
 for(const e of b.events)if(e.kind==='공격'&&!first.has(e.a))first.set(e.a,e.t)
 let back=0,backDist=0,backScreen=0,contact=0,duel=0,pairs=0,gap=0,span=0,allies=0,meleeMove=0,samples=0
 let prev=new Map()
 for(const f of b.frames){
  const us=f.units.filter(u=>!u.side),es=f.units.filter(u=>u.side),live=new Map(f.units.map(u=>[u.id,u]))
  for(const u of us){
   const p=prev.get(u.id)
   if(!p||!(first.get(u.id)<f.t))continue
   const dist=Math.hypot(u.x-p.x,u.y-p.y)
   if(melee.has(u.id)){
    samples++;meleeMove+=dist
    if(u.x<p.x-.006 && dist<1){back++;backDist+=p.x-u.x}
    if(u.px<p.px-2)backScreen++
    const v=live.get(u.target)
    if(v && Math.hypot(v.x-u.x,v.y-u.y)<=melee.get(u.id)+.001)contact++
   }
   else if(ranged.has(u.id)&&us.some(x=>melee.has(x.id))){
    const m=us.filter(x=>melee.has(x.id)).sort((a,b)=>Math.hypot(u.x-a.x,u.y-a.y)-Math.hypot(u.x-b.x,u.y-b.y))[0]
    allies++;span+=Math.hypot(u.x-m.x,u.y-m.y)
   }
   if(ranged.has(u.id)){
    const targets=es.filter(v=>ranged.has(v.id)).sort((a,b)=>Math.hypot(u.x-a.x,u.y-a.y)-Math.hypot(u.x-b.x,u.y-b.y))
    if(targets.length){const v=targets[0],d=Math.hypot(u.x-v.x,u.y-v.y)
     pairs++;gap+=d
     if(d<=Math.min(ranged.get(u.id),ranged.get(v.id))+.001)duel++}
   }
  }
  prev=live
 }
 rows.push({r:s.r,seed:s.seed,win:b.win,time:b.time,back,backDist,backScreen,contact,duel,pairs,gap,span,allies,meleeMove,samples})
}
console.log(JSON.stringify(rows))
