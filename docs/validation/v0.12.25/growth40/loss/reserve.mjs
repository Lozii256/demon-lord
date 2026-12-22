// Restrict the alternative to a real crisis at 38–39R with a spare heart.
// The only hook is the expert player's choice. The encounter code is unmodified.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
const src=new URL('../../../../../tools/composition-audit.mjs',import.meta.url).href
const ctrl=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==src)return m
 const prev='const k=chooseHand(s,c,policy)'
 const code=String(m.source)
 assert.equal(code.split(prev).length,2)
 return {...m,source:code.replace(prev,'const k=globalThis.reserve40(s,chooseHand(s,c,policy))')}
}})
const {play}=await import('../../../../../tools/balance-search/passage28/engine.mjs').finally(()=>ctrl.deregister())
globalThis.__p28.record=s=>s.r>=26&&s.r<=28
const collect=globalThis.__p28.collect
const kills=new Map()
globalThis.__p28.collect=(w,setup,s,f)=>{
 collect(w,setup,s,f)
 if(w.r>=26&&w.r<=28){
  const loss=f.events.find(e=>e.kind==='사망'&&f.kills.includes(e.b))
  kills.set(w.r,loss?loss.t/20:null)
 }
}
let rule
globalThis.reserve40=(s,orig)=>rule&&[38,39].includes(s.r)&&s.life>1?'hold':orig
function run(seed,id,enabled){
 rule=enabled
 kills.clear()
 const {row}=play(seed,id,'played')
 for(const [r,t] of kills)row.w[r-17].earlyKill=t
 return {...row,w:row.w.slice(9)}
}
const raw=phase=>execFileSync('xz',['-dc',fileURLToPath(new URL('../../passage28/played-'+phase+'.jsonl.xz',import.meta.url))],
 {encoding:'utf8',maxBuffer:16<<20}).trim().split('\n').map(JSON.parse)
for(const {seed,id,rows:{played}}of ['holdout','confirm'].flatMap(raw)){
 const opportunity=played.w.find(w=>[38,39].includes(w.r)&&w.handAction&&w.handAction!=='hold'&&w.life>1)
 if(!opportunity)continue
 const before=run(seed,id,false)
 assert.deepEqual(before,played)
 const after=run(seed,id,true)
 assert.deepEqual(before.w.slice(0,opportunity.r-26),after.w.slice(0,opportunity.r-26))
 assert.equal(after.w[opportunity.r-26].handAction,'hold')
 for(const w of after.w)if(w.boss&&before.end>=w.r)assert.equal(w.boss,before.w[w.r-26].boss)
 console.log(JSON.stringify({seed,id,before,after}))
}
