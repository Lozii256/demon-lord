// Compare a fixed recruitment policy on two checkouts with the same seeds and no purchased perks.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const [root='.',n='4',style='summon',mode='normal']=process.argv.slice(2)
const {simulate}=await import(pathToFileURL(resolve(root,'king/simulate.mjs')))
for (const cap of [4,6,8]) {
 const rows=[]
 for(let seed=7001;seed<7001+Number(n);seed++){
  let first=null, losses=0, wins=0, count=0, start=0, time=0
  const s=simulate(seed,style,cap,s=>{
   if(!first&&s.army.some(a=>a.lv===3))first=s.r
  },mode,false,0,0,{result(b){
   if(b.r<=10){count++;wins+=+b.win;time+=b.time;losses+=b.stats.filter(x=>!x.side&&x.down).length}
   if(b.r===20)start=+b.win
  }})
  rows.push([s.r,Number(s.history.at(-1).win&&s.r===60),start,wins,count,losses,first,time])
 }
 console.log(cap,JSON.stringify(rows))
}
