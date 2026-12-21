// Same seed and policy on an old or current source tree. No bought nodes.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const [root='.',count='6',first='7001',mode='normal',policy='all']=process.argv.slice(2)
const {simulate}=await import(pathToFileURL(resolve(root,'king/simulate.mjs')))
const {limit}=await import(pathToFileURL(resolve(root,'king/run.mjs')))
const configs=policy==='all'?[[4,'summon'],[6,'summon'],[8,'summon'],[8,'even']]:[[8,policy]]
for(const [cap,style] of configs) {
 for(let seed=+first;seed<+first+ +count;seed++){
  let cards=0,feed=0,early=0,time=0,wins=0,dead=0,peak=0
  const checkpoints={}, losses=[]
  let snap
  const s=simulate(seed,style,cap,s=>{
   snap={r:s.r,stars:s.army.map(a=>a.lv),grades:s.army.map(a=>a.g),practice:s.army.map(a=>a.practice||0),draw:s.draw}
   peak=Math.max(peak,...snap.grades)
  },mode,false,0,0,{card(_s,kind){cards++;if(kind==='feed')feed++},result(b){
    time+=b.time;wins+=Number(b.win);if(b.r<=10)early+=Number(b.win)
    const casualties=b.stats.filter(x=>!x.side&&x.down).length
    dead+=casualties
    if(b.r%10===0)checkpoints[b.r]={...snap,win:b.win,casualties,time:b.time}
    if(!b.win)losses.push({wave:b.r,casualties,stars:snap.stars,grades:snap.grades})
   }})
   console.log(JSON.stringify({cap,style,seed,mode,clear:s.r===limit(s)&&s.history.at(-1).win,end:s.r,early,wins,dead,cards,feed,draws:s.draw,peak,life:s.life,time:+time.toFixed(2),checkpoints,losses}))
 }
}
