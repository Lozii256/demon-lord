import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('.',import.meta.url))
const [before=join(dir,'before'),after=join(dir,'after')]=process.argv.slice(2)
const output=[]
for(const seed of [1,3]){
 const [a,b]=[before,after].map(path=>JSON.parse(readFileSync(join(path,seed+'.json'))))
 for(const r of [a,b]){
  assert.deepEqual(r.start,{seed,mode:'normal',nodes:[],pact:null})
  assert.deepEqual(r.errors,[])
  assert.ok(r.final.clear||r.final.life===0)
  assert.equal(r.final.r,r.rounds.length)
  assert.deepEqual(r.checks.map(x=>x[1]),['result','prep','evolution','end'])
  assert.equal(r.actions.filter(k=>k==='!f').length,r.final.r)
 }
 for(const k of ['start','viewport','checks','rounds','final'])assert.deepEqual(a[k],b[k],seed+' '+k)
 assert.deepEqual(a.actions,b.actions,seed+' input sequence')
 const count=key=>b.actions.filter(k=>k.split(':')[0]===key).length
 output.push({seed,rounds:b.rounds.length,lost:b.rounds.filter(r=>!r.win).map(r=>r.r),
   stones:b.final.stones,clear:b.final.clear,checks:b.checks.length,skips:b.final.skips,
   ...Object.fromEntries(['!m','join','pickFeed','drag','train','evolve','deferStudy','!s','equip','@raise','@break','relicPick','response','swapRelic'].map(k=>[k,count(k)]))})
}
console.log(JSON.stringify(output,null,2))
