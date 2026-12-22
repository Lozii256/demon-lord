// Re-run the actual displayed ranking from the 31R checkpoint. Compare every wave to the frozen study.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {play} from './engine.mjs'
import {growthCells} from '../../../king/ranged-advice.mjs'
import {formationTip} from '../../../king/frontline-note.mjs'
const [phase,i,n,dir,q]=process.argv.slice(2)
const xs=execFileSync('xz',['-dc',q+'/trial-'+phase+'.jsonl.xz'],{encoding:'utf8',maxBuffer:48e6}).trim().split('\n').map(JSON.parse)
const ctrl=globalThis.__g40,place=ctrl.place
let tally
ctrl.place=(s,formation,R)=>{
 const cells=s.r<31||s.r>40?null:growthCells(s,formation(s))
 if(cells){
  tally.rounds++
  if(s.r===40)tally.cain++
  assert.equal(cells.size,8)
  for(const [id,p] of cells){
   const text=formationTip(s,id)
   const pos=R.get(s,id).pos
   const where=pos===p?'지금 칸이 추천 위치예요.':'왼쪽에서 '+(p%10+1)+'열, 위에서 '+(Math.floor(p/10)+1)+'번째 칸을 추천해요.'
   assert.ok(text.includes(where),text+' '+where)
   tally.tips++
  }
 }
 place(s,formation,R)
}
for(let j=+i;j<xs.length;j+=+n){
 const {seed,id,rows,same}=xs[j]
 const start=JSON.parse(readFileSync(dir+'/'+seed+'-'+id+'.json'))
 tally={rounds:0,cain:0,tips:0}
 const {row}=play(seed,id,'played',start)
 assert.deepEqual(row,rows[same.four||'four'])
 console.log(JSON.stringify({seed,id,...tally,end:row.end,clear:row.clear}))
}
