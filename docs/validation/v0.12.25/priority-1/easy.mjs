// 분석 전용. 저장소 루트에서 Node 24로 실행한다. 실제 파일은 고치지 않는다.
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const [arm, shard='0', total='1']=process.argv.slice(2)
const factors={base:[1,1],priest:[.34,1],demon:[1,.90],both:[.34,.90]}
assert.ok(Object.hasOwn(factors,arm))
assert.ok(Number.isInteger(+shard)&&Number.isInteger(+total)&&+shard>=0&&+shard<+total)
const [p,d]=factors[arm]
const target=pathToFileURL('king/balance-v01224.mjs').href
if(arm!=='both')registerHooks({load(url,context,nextLoad){
 const mod=nextLoad(url,context)
 if(url!==target)return mod
 const code=String(mod.source)
 assert.equal(code.split('offensivePriestDamage: 0.34,').length,2)
 assert.equal(code.split('offensiveDemonAttack: 0.90,').length,2)
 return {...mod,source:code.replace('offensivePriestDamage: 0.34,','offensivePriestDamage: '+p+',')
   .replace('offensiveDemonAttack: 0.90,','offensiveDemonAttack: '+d+',')}
}})
const {run}=await import(pathToFileURL('tools/bot-audit-zero.mjs'))
const {tuning}=await import(target)
assert.deepEqual([tuning.offensivePriestDamage,tuning.offensiveDemonAttack],[p,d])
const seeds=[...Array.from({length:100},(_,i)=>1+i),...Array.from({length:20},(_,i)=>21001+i)]
for(let i=+shard;i<seeds.length;i+=+total){
 const r=run(seeds[i],'easy','simple')
 assert.ok(!r.nodes.length&&r.pact===null&&r.bought===0&&r.used===0&&r.swaps===0)
 console.log(JSON.stringify({arm,...r}))
}
