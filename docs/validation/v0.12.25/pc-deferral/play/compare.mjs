import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const dir=fileURLToPath(new URL('.',import.meta.url))
const [data=dir]=process.argv.slice(2)
const read=(folder,seed)=>JSON.parse(readFileSync(join(folder,seed+'.json')))
const base='5f19d9b637e63e0c88c44dc8850e2065a86bfb4b6047f2ea4b9d8481c5dda92a'
const isClick=k=>!k.startsWith('!')&&!k.startsWith('drag:')&&!/^R\d+$/.test(k)
const clicks=r=>r.actions.filter(isClick).length
const diff=[]
const builds=new Set()
for(const [mode,seed] of [['normal',1],['normal',3],['easy',3]]){
 const suffix=mode==='normal'?'':'-easy'
 const [a,b]=['before','after'].map(path=>read(join(data,path+suffix),seed))
 const label=mode+' / '+seed
 assert.equal(a.sha256,base)
 assert.notEqual(b.sha256,base)
 builds.add(b.sha256)
 if(mode==='normal'){
  const prior=read(join(dir,'../../pc-flow/play/after'),seed)
  for(const [key,value] of Object.entries(prior))if(key!=='chromium')assert.deepEqual(a[key],value,label+' original '+key)
  assert.deepEqual(a.prompts.map(v=>v.r),seed===3?Array.from({length:13},(_,i)=>28+i):[])
 }else{
  assert.deepEqual(a.prompts.map(v=>v.r),Array.from({length:9},(_,i)=>22+i))
 }
 for(const r of [a,b]){
  assert.deepEqual(r.start,{seed,mode,nodes:[],pact:null})
  assert.deepEqual(r.errors,[])
  assert.ok(r.final.clear||r.final.life===0)
  assert.equal(r.final.r,r.rounds.length)
  assert.equal(r.actions.filter(k=>k==='!f').length,r.final.r)
  assert.deepEqual(r.attempts.map(t=>t.r),r.rounds.map(t=>t.r))
  assert.deepEqual(r.checks.map(x=>x[1]),['result','prep','evolution','end'])
  assert.equal(r.actions.filter(k=>k===(r===a?'deferStudy':'snoozeStudy')).length,r.prompts.length)
  const seen=new Set()
  const expected=[]
  for(const t of r.attempts){
   assert.equal(t.door,!!t.ready.length,label+' manual entry R'+t.r)
   // No specialization is spent on these routes. Additional practice alone is not a new choice.
   const targets=t.ready.map(([id,step])=>[id,step])
   const fresh=targets.filter(row=>!seen.has(JSON.stringify(row)))
   if(fresh.length){
    expected.push(t.r)
    const dialog=r.prompts[expected.length-1]
    assert.equal(dialog?.r,t.r,label+' expected prompt R'+t.r)
    assert.deepEqual(dialog.rows.slice().sort(),fresh.sort(),label+' targets R'+t.r)
    if(r===b)for(const row of fresh)seen.add(JSON.stringify(row))
   }
  }
  assert.deepEqual(r.prompts.map(x=>x.r),expected)
 }
 for(const key of ['start','viewport','checks','rounds','final','attempts','chromium'])assert.deepEqual(a[key],b[key],label+' '+key)
 let round=0
 const expectedActions=a.actions.flatMap(k=>{
  if(/^R\d+$/.test(k))round=Number(k.slice(1))
  if(k!=='deferStudy')return [k]
  return b.prompts.some(t=>t.r===round)?['snoozeStudy']:[]
 })
 assert.deepEqual(b.actions,expectedActions,label+' inputs')
 diff.push({mode,seed,rounds:b.rounds.length,lost:b.rounds.filter(r=>!r.win).map(r=>r.r),
   stones:b.final.stones,clear:b.final.clear,checks:b.checks.length,
   prompts:[a.prompts.length,b.prompts.length],clicks:[clicks(a),clicks(b)],shown:b.prompts.map(t=>t.r)})
}
assert.equal(builds.size,1)
console.log(JSON.stringify({sha256:[...builds][0],diff},null,2))
