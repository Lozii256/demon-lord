// Reproduce snapshots from a baseline checkout with SAVE_DIR, then replay
// both revisions with CASE_DIR pointing at that same dedicated directory.
import {simulate} from './simulate.mjs'
import {start} from './run.mjs'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
function measure(s,style) {
  const b=start(s,true)
  const team=b.stats.filter(x=>!x.side)
  const direct=(...kinds)=>b.events.reduce((n,e)=>n+(kinds.includes(e.kind)&&team.some(u=>u.id===e.b)?e.value:0),0)
  const shields=b.events.filter(e=>e.kind==='보호막 흡수'&&team.some(u=>u.id===e.b)).reduce((v,e)=>v+e.value,0)
  const remaining=frame=>frame.units.filter(x=>team.some(u=>u.id===x.id)).reduce((v,x)=>v+Math.min(1,x.hp/x.max),0)/team.length
  const hp=b.frames.map(remaining)
  console.log(JSON.stringify({seed:s.seed,style,w:s.r,n:team.length,theme:s.enemy[0].squad||'plain',win:b.win,time:b.time,
    taken:direct('피해'),heal:direct('회복','흡수'),shields,min:Math.min(...hp),hp:hp.at(-1),lost:team.length-b.frames.at(-1).units.filter(u=>!u.side&&team.some(x=>x.id===u.id)).length}))
}
const {CASE_DIR,SAVE_DIR}=process.env
if(CASE_DIR){
  for(const name of readdirSync(CASE_DIR).filter(x=>/^case-\d+-\d+\.json$/.test(x)).sort()){
    const {s,style}=JSON.parse(readFileSync(CASE_DIR+'/'+name))
    measure(s,style)
  }
}else for(let seed=7001;seed<=7000+Number(process.argv[2]||30);seed++){
  const style=['summon','even','focus'][(seed-7001)%3]
  simulate(seed,style,4,state=>{
    if(state.r!==20&&(state.r<=40||state.r%5===0))return
    const s=structuredClone(state)
    s.history=[]
    if(SAVE_DIR)writeFileSync(SAVE_DIR+'/case-'+seed+'-'+s.r+'.json',JSON.stringify({s,style}))
    measure(s,style)
  },'normal',true)
}
