// Save the baseline's preparation states only once, then replay both engines on identical armies.
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
const [root,file,mode='score',count='9']=process.argv.slice(2)
const load=name=>import(pathToFileURL(root+'/'+name+'.mjs'))
const {simulate}=await load('king/simulate'),{start}=await load('king/run'),{formation}=await load('battle')
if(mode==='save'){
 const list=[]
 for(let i=0;i<+count;i++)simulate(7001+i,['summon','even','focus'][i%3],8,s=>{
   if(s.r>40 && s.r%5)list.push({...structuredClone(s),history:[]})
 })
 writeFileSync(file,JSON.stringify(list))
}else{
 for(const s of JSON.parse(readFileSync(file))){
  const key=s.enemy[0].squad||'plain'
  for(const layout of ['original',...(['ambush','volley','siege'].includes(key)?['safe','risk']:[])]){
   const copy=structuredClone(s),team=formation(copy).filter(u=>!u.side)
   if(layout!=='original'){
    const safe=layout==='safe'
    const cells=safe?[13,33,2,22,42,0,40,20]:[23,13,22,12,21,11,20,10]
    const units=key==='ambush'?team.sort((a,b)=>b.range-a.range):team.sort((a,b)=>b.pos%10-a.pos%10||a.id-b.id)
    if(key==='ambush'){
     const guard=units.findIndex(u=>u.range<2)
     if(guard<=0)continue
     const [g]=units.splice(guard,1)
     units.splice(1,0,g)
     const order=safe?[20,21,0,40,12,32,13,33]:[20,23,0,40,12,32,13,33]
     cells.splice(0,8,...order)
    }
    units.forEach((u,i)=>copy.army.find(v=>v.id===u.id).pos=cells[i])
   }
   const b=start(copy,true)
   const deaths=b.events.filter(e=>e.kind==='사망'&&team.some(u=>u.id===e.b))
   const back=deaths.filter(e=>team.some(u=>u.id===e.b&&u.range>=2))
   const leap=b.events.filter(e=>e.kind==='피해'&&e.source==='도약').reduce((n,e)=>n+e.value,0)
   console.log(JSON.stringify({key,seed:s.seed,r:s.r,layout,time:b.time,win:b.win,first:deaths[0]?.t/20||null,down:deaths.length,back:back.length,leap}))
  }
 }
}
