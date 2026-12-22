// Node 24. Inspect option enumeration without launching a trial, then
// exercise a synthetic, explicitly non-campaign roster for damage isolation.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const url=rel=>pathToFileURL(resolve(process.argv[2]||'../demon-lord',rel)).href
const route=url('tools/balance-search/ranged3/run.mjs')
const hook=registerHooks({load(href,ctx,next){
 const m=next(href,ctx)
 if(href===url('battle.mjs')){
  const c=String(m.source)
  return {...m,source:c.replace('n *= 1 + 2.4 * pressure','n *= 1 + 2.4 * pressure; const observedQA=n')
    .replace('if (b.incoming) n *= b.incoming','globalThis.fixtureQA(a,b,kind,externalHits.has(kind),observedQA,n); if (b.incoming) n *= b.incoming')}
 }
 if(!href.startsWith(route+'?'))return m
 const c=String(m.source)
 assert.equal(c.split('for(let seed=').length,2)
 const {searchParams:q}=new URL(href)
 const prefix=c.slice(0,c.indexOf('for(let seed='))
 return {...m,source:prefix.replace('process.argv.slice(2)',JSON.stringify([q.get('group'),'0','1',q.get('id')]))
  .replace('JSON.parse(readFileSync(selected)).pick','selected')+'export {unique,cut}'}
}})
globalThis.fixtureQA=()=>{}
const {A,live,find,candidates,R,run,formation}=await import(url('tools/balance-search/ranged3/engine.mjs'))
const {dress}=await import(url('king/roster.mjs'))
let checks=0
for(const p of candidates)for(const group of ['train','holdout','mixed']){
 const {unique,cut}=await import(route+'?group='+group+'&id='+p.id)
 const base=p.id.split('-')[0]
 const common=[A.id,p.id,p.id+'-late']
 const expected=group==='train'?['A18','A-back',...candidates.map(c=>c.id)]:
   group==='mixed'?common:[...common,'A18','A-back','d30h2k15p0-near',base+'-keep',base+'-near',
   p.id.replace('h'+p.h,'h'+(p.h===1?2:1)),p.id.replace('p'+p.p,'p0')]
 assert.equal(cut,group==='train'?19:60)
 assert.equal(unique.length,new Set(expected).size)
 assert.deepEqual(new Set(unique.map(c=>c.id)),new Set(expected))
 checks++
}
hook.deregister()
let fixture
run(74001,'04400',find('d30h2k15p60-keep'),{cut:19,observe(s){if(s.r===17)fixture=structuredClone(s)}})
assert.ok(fixture)
const cases=[[0,0],[1,0],[2,0],[3,1],[4,1],[5,1],[6,1],[3,4]]
const hits={}
fixture.army=fixture.army.map((a,i)=>{
 const [job,g]=cases[i]
 return dress({...a,origin:2,g,abs:job===0?1:job<=2?20:70},job)
})
const same=formation(fixture).filter(a=>!a.side)
assert.ok(same.length===8&&same.every(a=>a.range>=2))
globalThis.fixtureQA=(a,b,kind,excluded,n,m)=>{
 if(a.side||!b.side||a.origin!==2)return
 const boosted=a.g<4&&[1,3,4].includes(a.job)&&!excluded
 assert.equal(m,n*(boosted?1.6:1))
 const label='job'+a.job+'-grade'+a.g+'-'+(boosted?'boosted':'unmodified')
 hits[label]=(hits[label]||0)+1
}
assert.ok(R.start(fixture,false))
for(const [j,g] of cases)assert.ok(hits['job'+j+'-grade'+g+'-'+(g<4&&[1,3,4].includes(j)?'boosted':'unmodified')])
console.log(JSON.stringify({status:'PASS',routeSHA256:createHash('sha256').update(readFileSync(new URL(route))).digest('hex'),enumerations:checks,synthetic:true,hits},null,2))
