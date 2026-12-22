// Compare the same elapsed time on both sides of the pairing. A quick kill can
// cause a second target to be hit, hiding concentration in a fixed five seconds.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {route,replay} from './engine.mjs'
const [source,slot='0',count='1']=process.argv.slice(2)
const file=execFileSync('xz',['-dc',source],{encoding:'utf8',maxBuffer:20000000})
let hits
const observe=globalThis.__ff.start
globalThis.__ff.start=(...args)=>{
 const tracer=observe(...args)
 hits=[]
 const hit=tracer.hit
 tracer.hit=function(a,b,t,n,kind,pre,alive){
  if(t<=100&&n>0&&!a.side&&b.side&&kind!=='마왕의 파멸')hits.push([t,b.id,n,+(kind==='평타'||kind==='저격')])
  return hit.call(this,a,b,t,n,kind,pre,alive)
 }
 return tracer
}
for(const line of file.trim().split('\n')){
 const {seed,id,tests}=JSON.parse(line)
 if((seed-75001)%Number(count)!==Number(slot))continue
 const [goal,quota]=id.split('.')
 const data={}
 if(Object.keys(tests).length){
  const states=new Map()
  route(seed,goal,'A',{states,quota:+quota})
  for(const [r,s] of states){
   const events={}
   for(const k of ['L','F','A','AF']){
    assert.deepEqual(replay(s,k),tests[r][k])
    events[k]=hits
   }
   data[r]=events
  }
 }
 console.log(JSON.stringify({seed,id,data}))
}
