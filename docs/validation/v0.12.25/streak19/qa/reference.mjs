// Compare unchanged reference strategies with every corresponding growth26 L campaign.
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const {run}=await import(pathToFileURL('tools/balance-search/streak19/engine.mjs'))
const raw=execFileSync('xz',['-dc','docs/validation/v0.12.25/growth26/test.jsonl.xz'],{encoding:'utf8',maxBuffer:4e7})
const result={}
const keys=[0,1,2,4,5,3,18,19,10,7,43,6,12,14,13,15,16,26]
const observed=[0,1,2,3,6,7,11,12,13,14,15,16,17,18,19,20,21,24]
for(const {seed,id,paths} of raw.trim().split('\n').map(JSON.parse)){
 const old=paths.L.g0d0h0N
 const {row}=run(seed,id)
 const tally=result[id]??={starts:0,battles:0,r20:0,h20:0,r25:0,h25:0,clears:0}
 tally.starts++;tally.clears+=row.clear
 assert.deepEqual([row.end,row.life,row.clear,row.w.length],[old.r,old.life,+old.clear,old.w.length])
 for(const [i,w] of row.w.entries()){
  const b=old.w[i]
  assert.deepEqual(observed.map(k=>w[k]),keys.map(k=>[2,3].includes(k)?+b[k]:b[k]))
  assert.equal(w[8],w[0]<=19?b[44]:0)
  assert.equal(w[4],w[3]-1+w[2]);tally.battles++
  if(w[0]===20||w[0]===25){tally['r'+w[0]]++;tally['h'+w[0]]+=w[3]}
 }
}
assert.deepEqual(Object.values(result).map(x=>x.starts),[100,100,100,100])
console.log(JSON.stringify(result,null,2))
