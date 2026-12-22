// Replay all 26R entrants using the committed game advice, never a goal-based switch.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {play} from './engine.mjs'
import assert from 'node:assert/strict'
const [phase,slot,n,dir,out]=process.argv.slice(2)
const raw=execFileSync('xz',['-dc',out+'/base-'+phase+'.jsonl.xz'],{maxBuffer:32e6,encoding:'utf8'})
 .trim().split('\n').map(JSON.parse).filter(x=>x.rows.base.end>=26)
for(let i=Number(slot);i<raw.length;i+=Number(n)){
 const {seed,id,rows:{base}}=raw[i]
 const state=JSON.parse(readFileSync(dir+'/'+seed+'-'+id+'.json'))
 const v=play(seed,id,'played',state).row
 if(!v.w.some(w=>w.moves)){
  assert.deepEqual(v.w.map(w=>'earlyKill' in w?{...w,earlyKill:null}:w),base.w.slice(9))
  assert.deepEqual([v.end,v.clear,v.life],[base.end,base.clear,base.life])
 }
 console.log(JSON.stringify({seed,id,rows:{played:v}}))
}
