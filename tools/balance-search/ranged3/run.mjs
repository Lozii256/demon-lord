// Node 24. Each branch starts at the top of the 17R preparation loop, before purchases.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {A,live,single,back,candidates,find,run,plan} from './engine.mjs'
const [phase,part='0',total='1',selected]=process.argv.slice(2)
assert.ok(['train','holdout','mixed'].includes(phase))
assert.ok(Number.isInteger(+total)&&Number.isInteger(+part)&&+part>=0&&+part<+total)
const fit=phase==='train'
const [begin,end]=plan[phase]
const pick=fit?null:find(JSON.parse(readFileSync(selected)).pick)
const final=fit?[]:[single,A,back,find(A.id.replace("keep","near")),
 find(pick.id.replace(/p[0-9]+-/,"p0-")),find(pick.id.replace(/h[12]/,"h"+(3-pick.h))),
 find(pick.id.replace(/-(keep|near)$/,'-keep')),find(pick.id.replace(/-(keep|near)$/,'-near')),pick,{...pick,id:pick.id+'-late',late:true}]
const options=fit?[single,back,...candidates]:phase==='mixed'?[A,pick,{...pick,id:pick.id+'-late',late:true}]:final
const unique=Array.from(new Map(options.map(a=>[a.id,a])).values())
const cut=fit?19:60
for(let seed=begin;seed<=end;seed++){
 if((seed-begin)%Number(total)!==Number(part))continue
 for(const goal of phase==='mixed'?plan.controls:plan.groups){
  const {row,saved}=run(seed,goal,live,{save:true,cut})
  const rows={live:row}
  assert.equal(!!saved,row.r>=17)
  // If there was no 17R, no intervention could have run.
  if(saved)for(const c of unique){
   const {row:test}=run(seed,goal,c,{start:saved,cut})
   if(!test.w.some(w=>w[21]))assert.deepEqual(test,row)
   rows[c.id]=test
  }
  console.log(JSON.stringify({seed,goal,rows}))
 }
}
