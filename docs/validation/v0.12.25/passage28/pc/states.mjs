import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const fromRoot=path=>import(pathToFileURL(path))
const {play}=await fromRoot('tools/balance-search/passage28/engine.mjs')
const {formation}=await fromRoot('battle.mjs')
const {cells}=await fromRoot('tools/balance-search/passage28/policy.mjs')
const {chooseHand}=await fromRoot('tools/composition-audit.mjs')
export {chooseHand}
export const party=s=>[0,1,2,3,4].map(i=>s.army.filter(a=>a.pos>=0&&a.origin===i).length).join('')
export function positions(s){
 const own=formation(s).filter(a=>!a.side)
 const bulk=u=>10000*Number(u.line===0)+u.max*(1+u.def/100)
 const late=s.r>=26
 own.sort((a,b)=>(late?(b.origin===1)-(a.origin===1)||b.atk-a.atk:0)||bulk(b)-bulk(a)||a.id-b.id)
 const targets=s.r<26&&party(s)==='06200'?[21,11,31,1,41,20,0,40]:[11,31,1,41,21,0,40,20]
 const dest=own.map((a,i)=>[a.id,targets[i]])
 if(late)assert.deepEqual(dest,cells(s,formation(s),'wings','archer',true))
 return dest
}
export function samples(seed,id,until,dir){
 const ctrl=globalThis.__p28,place=ctrl.place,job=ctrl.job,record=ctrl.record
 const out={},stop=new Error('Enough states')
 const start=dir?JSON.parse(readFileSync(dir+'/'+seed+'-'+id+'.json')):null
 // Match the checkpoint replay's inclusion of post-battle highlights on 26~28R.
 if(until<30)ctrl.record=s=>s.r>=26&&s.r<=28
 ctrl.place=(s,formation,R)=>{
  if(s.r>=17&&s.r<=until)out[s.r]=structuredClone(s)
  if(s.r>=until)throw stop
  if(s.r>=26&&s.r<=29&&!['04400','06200'].includes(party(s)))return
  place(s,formation,R)
  if(s.r>=26&&s.r<=29&&['04400','06200'].includes(party(s))){
   for(const [uid,pos] of positions(s))assert.equal(R.get(s,uid).pos,pos)
  }
 }
 ctrl.job=(s,u,fallback)=>{
  if(s.r>=26&&s.r<=29&&u.lv===1&&u.g!==4&&u.origin===2&&party(s)==='04400'&&!out.pending)
   out.pending=structuredClone(s)
  return job(s,u,fallback)
 }
 try{play(seed,id,'wings/archer/keep',start,false,true)}
 catch(e){if(e!==stop)throw e}
 finally{ctrl.place=place;ctrl.job=job;ctrl.record=record}
 assert.ok(out[until],seed+' ended before '+until)
 return JSON.parse(JSON.stringify(out))
}
