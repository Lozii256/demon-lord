// 후보 비교용 모듈. 실제 게임과 테스트를 수정하지 않고 실행 프로세스에서만 평타와 기타 피해를 분리한다.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [arm,mode,shard='0',total='1']=process.argv.slice(2)
assert.ok(['basic2','basic23','split','lean'].includes(arm))
assert.ok(['duel','easy','replay'].includes(mode))
assert.ok(Number.isInteger(+shard)&&Number.isInteger(+total)&&+shard>=0&&+shard<+total)
const basic=arm==='lean' ? .56 : .60
const other=arm==='lean' ? .20 : arm==='split' ? .26 : .34
const target=pathToFileURL('battle.mjs').href
registerHooks({load(url,context,nextLoad){
 const mod=nextLoad(url,context)
 if(url!==target)return mod
 const code=String(mod.source)
 const before='export const damageFactor = (a,kind) => '
 assert.equal(code.split(before).length,2)
 const jobs=arm==='basic2'?'[1]':'[1,3,4]'
 const condition="kind==='평타' && a.offensiveDamage===0.34 && a.origin===2 && "+jobs+".includes(a.job)"
 const outside="a.offensiveDamage===0.34 && a.origin===2 && !externalHits.has(kind)"
 return {...mod,source:code.replace(before,before+'('+condition+') ? '+basic+' : ('+outside+') ? '+other+' : ')}
}})
const {damageFactor}=await import(target)
for(const job of [1,3,4]){
 const a={origin:2,job,offensiveDamage:.34}
 assert.equal(damageFactor(a,'평타'),(arm!=='basic2'||job===1) ? basic : .34)
 for(const k of ['저주','역병','심판','직격','중독','화상'])assert.equal(damageFactor(a,k),other)
 assert.equal(damageFactor(a,'마왕의 파멸'),1)
 assert.equal(damageFactor({origin:2,job},'평타'),1)
}
if(mode==='replay'){
 await import('./replay.mjs')
}else if(mode==='duel'){
 await import('./priest/probe.mjs')
}else{
 const {run}=await import(pathToFileURL('tools/bot-audit-zero.mjs'))
 const seeds=[...Array.from({length:100},(_,i)=>1+i),...Array.from({length:20},(_,i)=>21001+i)]
 for(let i=+shard;i<seeds.length;i+=+total){
  const r=run(seeds[i],'easy','simple')
  assert.ok(!r.nodes.length&&r.pact===null&&r.bought===0&&r.used===0&&r.swaps===0)
  console.log(JSON.stringify({arm,...r}))
 }
}
