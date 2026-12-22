import test from 'node:test'
import assert from 'node:assert/strict'
import {A,live,single,allowed,protect,find,candidates,run} from './engine.mjs'

test('only normal 8 ranged and never champion or round-end fights',()=>{
 const team=Array.from({length:8},()=>({range:2}))
 const s={r:18,mode:'normal',portal:true,diceMode:true}
 assert.equal(allowed(s,team,A),true)
 for(const diff of [{mode:'easy'},{mode:'hard'},{portal:false},{diceMode:false}]){
  assert.equal(allowed({...s,...diff},team,A),false)
 }
 for(const u of [team.slice(1),team.concat({side:1,champion:true}),[{range:1},...team.slice(1)]]){
  assert.equal(allowed(s,u,A),false)
 }
 for(let r=1;r<=60;r++){
  assert.equal(allowed({...s,r},team,A),r>=17&&r<=19)
  assert.equal(allowed({...s,r},team,single),r===18)
  assert.equal(allowed({...s,r},team,{...A,late:true}),r>=17&&r%10!==0)
 }
 assert.equal(new Set(candidates.map(c=>c.id)).size,48)
 assert.throws(()=>find('missing'))
})

test('post-growth protection excludes healing substitutes and respects the 90% floor',()=>{
 const R={get:(s,id)=>s[id],move:(s,id,dest)=>{
   const other=s.find(u=>u.pos===dest)
   ;[s[id].pos,other.pos]=[dest,s[id].pos]
   return true
 }}
 const make=max=>[
  {id:0,pos:13,max:100,def:0,origin:2,job:2,kit:['집중 치유']},
  {id:1,pos:12,max,def:0,origin:1,job:1,kit:[]},
  {id:2,pos:32,max:120,def:0,origin:2,job:0,kit:['응급 치유']}
 ]
 for(const [pos,hp,expected] of [['back',60,1],['keep',100,0],['near',89,0],['near',90,1]]){
  const s=make(hp)
  assert.equal(protect(s,structuredClone(s),R,pos),expected)
  assert.deepEqual(s.map(u=>u.pos),expected?[12,13,32]:[13,12,32])
 }
})

test('fresh, checkpoint and truncated 19R runs agree after settlement',()=>{
 const {row,saved}=run(74001,'04400',live,{save:true})
 const clone=structuredClone(saved)
 for(const arm of [live,single,A,find('d20h1k30p60-near')]){
  const full=arm===live?row:run(74001,'04400',arm).row
  const resumed=run(74001,'04400',arm,{start:saved}).row
  assert.deepEqual(resumed,full)
  const short=run(74001,'04400',arm,{start:saved,cut:19}).row
  assert.deepEqual(short.w,full.w.slice(0,3))
  assert.equal(short.r===19&&short.life>0,full.r>=20)
 }
 assert.deepEqual(saved,clone)
})
