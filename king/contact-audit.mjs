// Run against two checkouts using the same saved preparations.
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
const [root,file]=process.argv.slice(2)
const {formation,fight}=await import(pathToFileURL(root+'/battle.mjs'))
const {project}=await import(pathToFileURL(root+'/king/field.mjs'))
const column=x=>x<=3?8+8.2*x:x>=6?89.5+7.6*(x-9):32.6+34.1*(x-3)/3
for(const s of JSON.parse(readFileSync(file))){
 const b=fight(s,true),init=formation(s),team=init.filter(u=>u.king&&!u.side)
 project(b.frames,new Set(init.filter(u=>u.champion).map(a=>a.id)),column,1144,720)
 const first=new Map()
 let rangedTravel=0,meleeTravel=0,steps=0,walk=0,travel=0,back=0,approach=0,ready=0
 for(const e of b.events)if(e.kind==='공격'&&!first.has(e.a))first.set(e.a,e.t)
 let prev=new Map()
 for(const f of b.frames){
  const live=new Map(f.units.map(u=>[u.id,u]))
  for(const a of team){
   const u=live.get(a.id),v=prev.get(a.id)
   if(!u||!v||!(first.get(a.id)<f.t))continue
   const d=Math.hypot(u.px-v.px,u.py-v.py)
   if(d>=120)continue
   steps++;walk+=+u.walk;travel+=d
   const world=Math.hypot(u.x-v.x,u.y-v.y)
   if(a.range>=2)rangedTravel+=world
   else meleeTravel+=world
   if(u.px<v.px-2)back++
   const target=live.get(u.target)
   if(a.range<2&&target&&!u.stun&&!u.root){
    ready++
    if(Math.hypot(target.x-u.x,target.y-u.y)>a.range+.12)approach++
   }
  }
  prev=live
 }
 console.log(JSON.stringify({seed:s.seed,r:s.r,win:b.win,time:b.time,steps,walk,back,travel,rangedTravel,meleeTravel,ready,approach,hits:b.events.filter(e=>e.kind==='공격'&&team.some(a=>a.id===e.a)).length}))
}
