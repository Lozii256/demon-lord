// Repeat a single prespecified 80% threshold, on ordinary 17-19 encounters only.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
const url=pathToFileURL('tools/balance-search/streak19/engine.mjs').href
let opened=0
const hook=registerHooks({load(u,c,next){
 const m=next(u,c)
 if(u!==url)return m
 opened++
 const anchor="if(rule==='keep')return fallback",src=String(m.source)
 assert.equal(src.split(anchor).length,2)
 return {...m,source:src.replace(anchor,
  "if(rule==='hold80')return life>=2&&5*c.hp>=4*hp?'hold':fallback\n "+anchor)}
}})
const {plan,run,ref}=await import(url).finally(()=>hook.deregister())
assert.equal(opened,1)
const file=process.argv[2]
const input=file==='-'?readFileSync(0,'utf8'):execFileSync('xz',['-dc',file],{encoding:'utf8',maxBuffer:5e7})
const rows=input.trim().split('\n').filter(Boolean).map(JSON.parse)
const seen=new Set()
for(const {id,seed,rows:arms,same} of rows){
 assert.ok(plan.groups.includes(id)&&seed>=82001&&seed<=82100&&!seen.has(id+seed))
 seen.add(id+seed)
 const policy=ref(id)+'/old/keep'
 const orig=arms[policy]??arms[same[policy]]
 const first=orig.w.find(w=>w[8]&&w[9]&&w[3]>=2&&5*w[9][3]>=4*w[9][4]&&w[6]!=='hold')
 if(!first)continue
 const j=first[0]-17
 assert.ok(j>=0&&j<=2)
 const {row}=run(seed,id,ref(id),null,'hold80')
 assert.deepEqual(row.w.slice(0,j),orig.w.slice(0,j))
 const f=row.w[j]
 assert.equal(f[6],'hold');assert.equal(f[2],0)
 for(const k of [0,1,3,5,7,8,9,10,11,12,22,23,24,26,27])assert.deepEqual(f[k],first[k])
 for(const w of row.w){
  if(w[9]){
   assert.ok(w[8]&&w[0]<=19&&w[5]===100&&!w[25])
   assert.equal(w[6],w[3]>=2&&5*w[9][3]>=4*w[9][4]?'hold':w[9][0])
  }
  if(w[25]&&orig.end>=w[0])assert.equal(w[25],orig.w[w[0]-17][25])
 }
 console.log(JSON.stringify({id,seed,row}))
}
if(file!=='-')assert.equal(seen.size,300)
