// Reproduce the effect of the optional in-game suggestion on fixed saved formations.
import {writeFileSync} from 'node:fs'
import {simulate} from './simulate.mjs'
import * as R from './run.mjs'
import {deployment} from './deployment.mjs'
const seeds=process.argv.slice(2).map(Number)
for(const seed of seeds.length?seeds:[7001,7004]){
 simulate(seed,'even',8,s=>{
  if(![40,60].includes(s.r))return
  if(process.env.TACTIC_STATES)writeFileSync(process.env.TACTIC_STATES+'/'+seed+'-'+s.r+'.json',JSON.stringify(s))
  const d=deployment(s),base=R.start(structuredClone(s))
  if(!d?.suggestion){
   console.log(JSON.stringify({seed,wave:s.r,move:false,win:base.win,first:d?.current.plan.ids.length,seal:d?.current.sealed.length}));return
  }
  const copy=structuredClone(s),{id,to,after}=d.suggestion
  if(!R.move(copy,id,to))throw Error('invalid suggestion')
  const b=R.start(copy)
  console.log(JSON.stringify({seed,wave:s.r,move:true,first:[d.current.plan.ids.length,after.plan.ids.length],seal:[d.current.sealed.length,after.sealed.length],
   win:[base.win,b.win],openingDamage:[base.openingReport.damage,b.openingReport.damage],sealDamage:[base.sealReport.damage,b.sealReport.damage],dead:[base.stats.filter(x=>!x.side&&x.down).length,b.stats.filter(x=>!x.side&&x.down).length],time:[base.time,b.time]}))
 },'normal',false,0,0)
}
