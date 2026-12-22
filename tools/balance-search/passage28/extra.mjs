// Is returning to the old positioning in round 29 erasing the gains?
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {play} from './engine.mjs'
const [phase,slot,n,dir,out,mode]=process.argv.slice(2)
const winner=JSON.parse(readFileSync(out+'/selection.json')).pick
const chosen=mode==='place'?winner.replace(/[^/]+$/,'keep'):winner
const raw=execFileSync('xz',['-dc',out+'/'+phase+'.jsonl.xz'],{maxBuffer:80e6,encoding:'utf8'})
 .trim().split('\n').map(JSON.parse)
for(let i=Number(slot);i<raw.length;i+=Number(n)){
 const {seed,id,rows,same}=raw[i],ref=rows[same[chosen]??chosen]
 if(ref.end<29||!['04400','02600','06200'].includes(ref.w[3].actual))continue
 const state=JSON.parse(readFileSync(dir+'/'+seed+'-'+id+'.json'))
 const v=play(seed,id,chosen,state,false,true).row
 assert.deepEqual(v.w.slice(0,3),ref.w.slice(0,3))
 assert.deepEqual(v.dice,ref.dice)
 assert.equal(v.w[3].life,ref.w[3].life)
 console.log(JSON.stringify({seed,id,rows:{extend:v}}))
}
