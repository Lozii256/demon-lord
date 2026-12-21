// 저장소 루트에서 실행. 9014a1f의 실제 주사위 모드에서 두 피해 배율만 분리한다.
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const [arm, shard='0', count='1', start='31001', end='31050'] = process.argv.slice(2)
assert.ok(['current','C'].includes(arm) && +shard>=0 && +shard<+count)
const url = file => pathToFileURL(file).href
if (arm==='C') registerHooks({load(id, context, next) {
  const mod = next(id,context)
  if (id!==url('battle.mjs')) return mod
  const head = 'export const damageFactor = (a,kind) => '
  const source = String(mod.source)
  assert.equal(source.split(head).length,2)
  const changed = "a.offensiveDamage===0.34 && a.origin===2 && [1,3,4].includes(a.job) && !externalHits.has(kind) ? (kind==='평타' ? 0.56 : 0.20) : "
  return {...mod, source:source.replace(head,head+changed)}
}})
const {run}=await import(url('tools/bot-audit-zero.mjs'))
const {runBuild,builds}=await import(url('tools/composition-audit.mjs'))
const {damageFactor}=await import(url('battle.mjs'))
const test={offensiveDamage:.34,origin:2,job:4}
assert.deepEqual(['평타','중독','마왕의 파멸'].map(k=>damageFactor(test,k)),arm==='C'?[.56,.2,1]:[.34,.34,1])
for (let seed=+start + (+shard);seed<=+end;seed+=+count){
  for(const policy of ['four24','six2','simple','regular','expert']){
    const build=builds.find(b=>b.id===policy)
    const r=build ? runBuild(seed,build) : run(seed,'easy',policy)
    assert.ok(r.nodes.length===0 && r.pact===null)
    const {mode,win,losses,composition,life}=r
    const bosses=r.waves?.filter(w=>w.r%20===0).map(w=>[w.r,w.attackPriest.damage,w.damage,w.attackPriest.n,w.handDamage])
    console.log(JSON.stringify({arm,seed,mode,policy,win,r:r.r,losses,composition,life,bosses}))
  }
}
