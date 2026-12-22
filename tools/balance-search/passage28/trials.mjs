import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {play} from './engine.mjs'
import {plan,acceptMiss} from './policy.mjs'

const [phase,slot,n,dir,out]=process.argv.slice(2)
const all=execFileSync('xz',['-dc',out+'/base-'+phase+'.jsonl.xz'],{maxBuffer:32e6,encoding:'utf8'})
 .trim().split('\n').map(JSON.parse).filter(x=>x.rows.base.end>=26)
const powers=plan.power
const variants=Object.keys(plan.layout).flatMap(k=>(k==='old'?['tank']:plan.order)
 .flatMap(o=>powers.map(p=>k+'/'+o+'/'+p)))
const key=(l,o,p)=>l==='old'&&p==='keep'?'base':[l,o,p].join('/')
const grid=variants.map(v=>key(...v.split('/')))
const selected=phase==='train'?grid:JSON.parse(readFileSync(out+'/selection.json')).test
assert.equal(new Set(grid).size,93)
assert.ok(selected.every(a=>grid.includes(a))&&selected[0]==='base')
for(let i=Number(slot);i<all.length;i+=Number(n)){
 const {seed,id,rows:{base}}=all[i]
 const state=JSON.parse(readFileSync(dir+'/'+seed+'-'+id+'.json'))
 const rows={},same={}
 for(const a of selected){
  const [l,o,p]=(a==='base'?'old/tank/keep':a).split('/')
  const prior=key(l,o,'keep')
  if(phase!=='train'&&a!=='base'&&!rows.base.dice.length&&
     !rows.base.w.some(w=>w.r<=28&&['04400','02600','06200'].includes(w.actual))){
   // No eligible placement or rolled miss in the unchanged prefix.
   same[a]='base'
   continue
  }
  // A path can be shared only if the replacement rule would never trigger.
  if(p!=='keep'&&rows[prior]&&!rows[prior].dice.some(d=>acceptMiss(d[1],p))){
   same[a]=prior
   continue
  }
  const v=play(seed,id,a,state).row
  if(a==='base'){
   assert.deepEqual([v.end,v.clear,v.life,v.dice],[base.end,base.clear,base.life,base.dice])
   assert.deepEqual(v.w.map(w=>'earlyKill' in w?{...w,earlyKill:null}:w),base.w.slice(9))
  }
  rows[a]=v
 }
 console.log(JSON.stringify({seed,id,rows,same}))
}
