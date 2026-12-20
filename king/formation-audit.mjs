// Compare both engines on identical old campaign snapshots; depths stay in the same order.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {fight} from '../battle.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const baseline=process.argv[2]||'.', file=process.argv[3]
const load=p=>import(pathToFileURL(resolve(baseline,p)))
const {simulate}=await load('king/simulate.mjs'),{fight:old}=await load('battle.mjs')
const states=[]
if(file&&existsSync(file)) states.push(...JSON.parse(readFileSync(file)))
else {
 for(const cap of [5,6])for(let seed=7001;seed<=7006;seed++){
  simulate(seed,'summon',cap,s=>{
    if(![40,60].includes(s.r))return
    const copy=structuredClone(s)
    copy.history=[]
    states.push(copy)
  },'normal',cap===6,cap===6?17:0)
  console.error(cap,seed,states.length)
 }
 if(file)writeFileSync(file,JSON.stringify(states))
}
const data={}
for (const state of states)for(const layout of ['base','spread','packed']){
 const s=structuredClone(state)
 if(layout!=='base'){
   const slots=layout==='spread'?[23,3,43,12,32,0,40,20]:[23,13,22,12,21,11,20,10]
   ;[...s.army].sort((a,b)=>b.pos%10-a.pos%10||a.id-b.id).forEach((u,i)=>u.pos=slots[i])
 }
 for(const [name,engine] of [['old',old],['new',fight]]){
   const c=engine(structuredClone(s))
   const key=[s.army.length>5?'large':'small',s.r,layout,name].join(' ')
   const z=data[key]??=[0,0,0,0,0,0]
   z[0]++;z[1]+=+c.win;z[2]+=c.sealReport.marked;z[3]+=c.sealReport.damage;z[4]+=c.stats.filter(u=>!u.side&&u.down).length;z[5]+=+(c.time>=60)
 }
}
for(const [key,row] of Object.entries(data))console.log(key,...row)
