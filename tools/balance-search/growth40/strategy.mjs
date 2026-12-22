// Inputs are restricted to the current party and visible training previews.
import {growthCells} from '../../../king/ranged-advice.mjs'
import {sealIds,sealRule} from '../../../king/raids.mjs'
export const party=team=>team.length===8&&team.every(a=>a.range>=2&&[1,2].includes(a.origin))&&
 [2,4].includes(team.filter(a=>a.origin===2).length)
export const layouts={
 wings:[11,31,1,41,21,0,40,20],wall:[21,11,31,1,41,20,0,40],
 cross:[21,11,31,0,40,10,30,20],spread:[1,41,21,10,30,0,40,20],
 side:[1,41,11,31,0,40,10,30],deep:[0,40,20,10,30,1,41,21],
 offset:[2,42,22,11,31,0,40,20],forward:[23,13,33,2,42,21,10,30],
 split:[12,32,1,41,21,10,30,20],flank:[3,43,13,33,1,41,10,30],
 reach:[23,3,43,12,32,0,40,20]
}
export const priority=['bulk','elf','priest']
export function line(s,actors,name,order){
 const team=actors.filter(a=>!a.side)
 if(!party(team))return
 const bulk=a=>10000*Number(a.line===0)+a.max*(1+a.def/100)
 const score=a=>order==='bulk'?bulk(a):order==='elf'?
  Number(a.origin===1)*1e6+a.atk*100+bulk(a)/10000:Number(a.origin===2)*1e6+bulk(a)
 team.sort((a,b)=>score(b)-score(a)||a.id-b.id)
 const spots=layouts[name]
 const out=team.map((a,i)=>[a.id,spots[i]])
 if(s.r===40&&sealIds(team.map((a,i)=>({...a,pos:spots[i]})),sealRule(s)).length)throw Error('unsafe row')
 return out
}
const focus={
 focus:(s,c,a)=>a[0],
 match:(s,c,a,t,R)=>c.origin===1&&(!R.trainingGain(s,c,t).match||R.trainingGain(s,c,a[0]).match)?a[0]:t,
 finish:(s,c,a,t,R)=>R.progressReady(s,R.estimate(s,a[0].id,c.id,true))?a[0]:t,
 carry:(s,c,a)=>a.slice().sort((u,v)=>v.g-u.g||v.abs-u.abs||u.id-v.id)[0]
}
export function policy(key){
 if(key==='base')return {}
 if(key==='played')return {cells:growthCells}
 if(key==='four'){
  const seq=policy('back40/flank/bulk')
  return {cells:(s,a)=>a.filter(x=>!x.side&&x.origin===2).length===4?seq.cells(s,a):undefined}
 }
 if(key==='keep')return {keep:true}
 if(key==='both')return {keep:true,train:focus.focus}
 if(key==='save')return {miss:true}
 if(key==='back'||key==='guard')return {cells:(s,actors)=>s.r<=39&&s.r!==35?
     line(s,actors,key==='back'?'wings':'wall',key==='back'?'elf':'bulk'):undefined}
 if(key.startsWith('save40/')||key.startsWith('back40/')){
  const early=policy(key.slice(0,4)),at40=policy(key.slice(4))
  return {...early,cells:(s,a)=>s.r===40?at40.cells(s,a):early.cells?.(s,a)}
 }
 if(key.startsWith('40/')){
  const [,name,order]=key.split('/')
  return {cells:(s,actors)=>s.r===40?line(s,actors,name,order):undefined}
 }
 const keep=key.startsWith('keep')
 const train=focus[keep?key.slice(4).toLowerCase():key]
 if(!train)throw Error(key)
 return {keep,train}
}
