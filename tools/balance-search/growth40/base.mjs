import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {play,plan} from './engine.mjs'
const [phase,i,n,dir]=process.argv.slice(2)
const tasks=[]
if(phase==='train'){
 for(const file of ['holdout','confirm']){
  const path='docs/validation/v0.12.25/passage28/played-'+file+'.jsonl.xz'
  const rows=execFileSync('xz',['-dc',path],{encoding:'utf8',maxBuffer:32e6})
  for(const {seed,id,rows:{played:v}} of rows.trim().split('\n').map(JSON.parse))
   if(v.end>=31)tasks.push([seed,id,v])
 }
 assert.equal(tasks.length,28)
}else if(phase.startsWith('replica')){
 const f=JSON.parse(readFileSync(new URL('follow.json',import.meta.url)))
 const [a,b]=f[phase]
 for(let seed=a;seed<=b;seed++)
  for(const id of plan.groups)if(id==='04400.2'||seed-a<f.otherGoals)tasks.push([seed,id])
}else{
 for(let seed=plan[phase][0];seed<=plan[phase][1];seed++)
  for(const id of phase==='mixed'?plan.controls:plan.groups)tasks.push([seed,id])
}
for(let j=+i;j<tasks.length;j+=+n){
 const [seed,id,prev]=tasks[j]
 const {row,saved}=play(seed,id,'base',null,true)
 if(prev){
  for(const k of ['end','clear','life'])assert.equal(row[k],prev[k])
  for(const w of row.w)for(const k of ['actual','life','after','win','before','hand','stars','rank','hp','atk','first','t','kills','damage','heal','taken','boss'])
    assert.equal(w[k],prev.w[w.r-26][k],seed+' '+w.r+' '+k)
 }
 if(saved)writeFileSync(dir+'/'+seed+'-'+id+'.json',JSON.stringify(saved))
 console.log(JSON.stringify({seed,id,base:row}))
}
