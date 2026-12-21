// Project the very same replay through both cameras. No state is reused across projections.
import {simulate} from './simulate.mjs'
import {start} from './run.mjs'
import {pathToFileURL} from 'node:url'
import {project} from './field.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const old=(await import(pathToFileURL(process.argv[2]))).project
const width=1144,height=720
const column=x=>x<=3?8+8.2*x:x>=6?89.5+7.6*(x-9):32.6+34.1*(x-3)/3
const totals=[old,project].map(()=>({frames:0,span:0,close:0,steps:0,fast:0,jerk:0}))
function measure(b,s){
 const bosses=new Set(s.enemy.filter(u=>u.champion).map(u=>u.id))
 for(const [i,fn] of [old,project].entries()){
  const frames=structuredClone(b.frames),v=totals[i]
  fn(frames,bosses,column,width,height)
  let last=new Map()
  for(const {units} of frames){
   const ys=units.map(u=>u.py)
   if(ys.length<2)continue
   v.frames++
   v.span+=(Math.max(...ys)-Math.min(...ys))/height
   for(const u of units){
    const a=last.get(u.id)
    if(a){
     u.dx=u.px-a.px;u.dy=u.py-a.py
     const d=Math.hypot(u.dx,u.dy)
     if(d<120){
      v.steps++
      if(d>20)v.fast++
      if(a.dx!=null&&Math.hypot(a.dx,a.dy)<120)v.jerk+=Math.hypot(u.dx-a.dx,u.dy-a.dy)
     }
    }
    if(units.some(w=>u!==w&&Math.hypot(u.px-w.px,u.py-w.py)<44))v.close++
   }
   last=new Map(units.map(u=>[u.id,u]))
  }
  for(const [k,f] of frames.entries())for(const [j,u] of f.units.entries()){
   const src=b.frames[k].units[j]
   assert(u.x===src.x&&u.y===src.y&&u.hp===src.hp)
  }
 }
}
simulate(7001,'summon',8,s=>{
 if(![1,8,11,20,32,40,42,55,60].includes(s.r))return
 const b=start(structuredClone(s),true)
 if(process.env.FIXTURES) writeFileSync(process.env.FIXTURES+'/wave'+s.r+'.json',JSON.stringify(s))
 measure(b,s)
 console.log(s.r,b.win,b.time)
})
for(const v of totals)console.log({...v,span:v.span/v.frames,jerk:v.jerk/v.steps})
