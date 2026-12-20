// Run from the repository root. Compare JSON lines between revisions.
import {simulate} from './simulate.mjs'
import {start,move} from './run.mjs'
import {writeFileSync} from 'node:fs'
const layouts = {original:null, spread:[23,3,43,12,32,0,40,21], packed:[23,13,22,12,21,11,20,10]}
for (let seed=7001;seed<=7000+Number(process.argv[2]||12);seed++) {
  const style=['summon','even','focus'][(seed-7001)%3]
  let wave=0
  simulate(seed,style,4,s=>{
    wave=s.r
    if (![40,60].includes(wave)) return
    for(const [layout,positions] of Object.entries(layouts)) {
      const copy=structuredClone(s)
      if(positions) [...copy.army].sort((a,b)=>b.pos%10-a.pos%10||a.id-b.id).forEach((a,i)=>move(copy,a.id,positions[i]))
      if(process.env.SAVE_DIR) writeFileSync(process.env.SAVE_DIR+'/'+seed+'-'+wave+'-'+layout+'.json',JSON.stringify(copy))
      const b=start(copy,true)
      const taken=b.stats.filter(a=>!a.side).reduce((n,a)=>n+a.taken,0)
      const damage=b.events.filter(e=>e.kind==='피해'&&e.source==='낙인 폭발').reduce((n,e)=>n+e.value,0)
      if(b.sealReport && b.sealReport.damage!==damage) throw Error('seal damage mismatch')
      console.log(JSON.stringify({seed,style,wave,layout,win:b.win,time:b.time,taken,damage}))
    }
  },'normal',true,0,0,{result:b=>{
    if(wave>40 && wave%5) console.log(JSON.stringify({seed,style,wave,layout:'regular',win:b.win,time:b.time}))
  }})
}
