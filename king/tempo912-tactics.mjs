// Pair the same fixed policy and seed; only apply actual optional advice once per boss.
import {simulate} from './simulate.mjs'
import {deployment} from './deployment.mjs'
import {move,limit} from './run.mjs'
for(const style of ['even','guard']){
 for(let seed=7101;seed<=7104;seed++){
  let changes=0,marks=[]
  const s=simulate(seed,style,8,s=>{
   if(s.r%5!==0)return
   const d=deployment(s),m=d?.suggestion
   if(m&&move(s,m.id,m.to)){changes++;marks.push({r:s.r,first:[d.current.plan.ids.length,m.after.plan.ids.length],seal:[d.current.sealed.length,m.after.sealed.length]})}
  },'normal',false,0,0)
  console.log(JSON.stringify({style,seed,clear:s.r===limit(s)&&s.history.at(-1).win,end:s.r,life:s.life,changes,marks,last:s.history.at(-1).time}))
 }
}
