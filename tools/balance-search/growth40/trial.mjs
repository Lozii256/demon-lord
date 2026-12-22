import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {play,plan} from './engine.mjs'
const [phase,i,n,dir,q]=process.argv.slice(2)
const ref=phase==='replicaMixed'?'mixed':phase==='extend'?'train':phase
const cases=execFileSync('xz',['-dc',q+'/base-'+ref+'.jsonl.xz'],{encoding:'utf8',maxBuffer:40e6})
 .trim().split('\n').map(JSON.parse).filter(x=>x.base.end>=31)
const keys=phase.startsWith('replica')?['base','four']:phase==='train'?[...plan.core,...plan.optional]:JSON.parse(readFileSync(q+'/selection.json')).test
if(phase==='extend')keys.splice(0,keys.length,'base',...keys.filter(k=>k.includes('40/')))
for(let j=+i;j<cases.length;j+=+n){
 const {seed,id,base}=cases[j],rows={},same={}
 const start=JSON.parse(readFileSync(dir+'/'+seed+'-'+id+'.json'))
 for(const arm of keys){
  // No first intervention possible without an actual 4+4 formation.
  if(arm==='four'&&!base.w.some(w=>w.r<=40&&w.r!==35&&w.actual==='04400')){
   same[arm]='base';continue
  }
  // If retention had no opportunity along exactly the same training policy, the route is identical.
  const prior=arm==='both'?'focus':arm==='keep'?'base':arm.startsWith('keep')?arm.slice(4).toLowerCase():null
  if(prior&&rows[prior]&&!rows[prior].keep.length){same[arm]=prior;continue}
  // Without an eligible 40R team the compound policy has the prefix's result.
  if(arm.includes('40/')&&phase!=='extend'){
   const prefix=arm.split('40/')[0]||'base'
   const w=rows[prefix].w[9]
   if(!w||!['04400','06200'].includes(w.actual)){same[arm]=prefix;continue}
  }
  const {row}=play(seed,id,arm,start)
  assert.equal(row.checkpoint,base.checkpoint)
  if(arm==='base')assert.deepEqual(row,base)
  rows[arm]=row
 }
 console.log(JSON.stringify({seed,id,rows,same}))
}
