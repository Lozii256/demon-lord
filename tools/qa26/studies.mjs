// Re-run existing policies unchanged, instrument immediately before the real choice.
// These alternative resolutions never feed back into the run.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {handStudies} from '../../king/hand-studies.mjs'
import * as R from '../../king/run.mjs'
import {choose,choices} from '../../king/hand.mjs'
import assert from 'node:assert/strict'
const folder=new URL('../',import.meta.url)
const hook='const k=chooseHand(s,c,policy)'
const source=fs.readFileSync(new URL('bot-audit-zero.mjs',folder),'utf8')
assert(source.includes(hook))
const script=source.replaceAll("from '../","from '"+new URL('../',folder).href).replace(hook,hook+';globalThis.checkStudy(s,c,k,policy)')
const {run}=await import('data:text/javascript;base64,'+Buffer.from(script).toString('base64'))
globalThis.checkStudy=(s,c,pick,policy)=>{
 const row={mode:s.mode,policy,seed:s.seed,r:s.r,pick,reason:c.reason,options:{}}
 for(const [power] of choices(c)){
  if(power==='hold')continue
  const measure=n=>{
   const x=structuredClone(s)
   if(n){x.nodes=[...handStudies.filter(a=>a.group===n.group).map(a=>a.id)];x.handUnlocked=true;x.handResearch=n.key}
   assert(choose(x,c,power))
   const b=R.resumeBattle(x,false)
   assert.equal(x.hand,0)
   return [b.win,b.time,...['damage','taken','heal'].map(k=>b.stats.filter(a=>!a.side).reduce((v,u)=>v+u[k],0))]
  }
  row.options[power]={base:measure(null)}
  for(const n of handStudies.filter(a=>a.keys.includes(power)))row.options[power][n.key]=measure(n)
 }
 console.log(JSON.stringify(row))
}
for(const mode of ['easy','normal'])for(const p of ['simple','regular','expert'])for(let i=1;i<=6;i++)run(i,mode,p)
