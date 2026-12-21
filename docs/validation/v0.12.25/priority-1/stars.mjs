// 데몬과 나머지 조건은 현행 그대로, 공격형 사제의 피해 계수가 적용되는 성급만 분리한다.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [arm,shard='0',total='1']=process.argv.slice(2)
assert.ok(['only2','only3'].includes(arm))
assert.ok(Number.isInteger(+shard)&&Number.isInteger(+total)&&+shard>=0&&+shard<+total)
const target=pathToFileURL('king/balance-v01224.mjs').href
registerHooks({load(url,context,nextLoad){
 const mod=nextLoad(url,context)
 if(url!==target)return mod
 const code=String(mod.source)
 const before='damage:attackBranch(u,2)?'
 assert.equal(code.split(before).length,2)
 return {...mod,source:code.replace(before, 'damage:attackBranch(u,2)&&'+(arm==='only2'?'u.job===1':'u.job!==1')+'?')}
}})
const {run}=await import(pathToFileURL('tools/bot-audit-zero.mjs'))
const {playerTuning}=await import(target)
const test=(origin,job)=>playerTuning({origin,job,g:0,king:true},0,true)
assert.deepEqual([0,1,2,3,4,5,6].map(j=>test(2,j).damage),
 arm==='only2'?[1,.34,1,1,1,1,1]:[1,1,1,.34,.34,1,1])
assert.deepEqual([1,3,4].map(j=>test(4,j).atk),[.90,.90,.90])
const seeds=[...Array.from({length:100},(_,i)=>1+i),...Array.from({length:20},(_,i)=>21001+i)]
for(let i=+shard;i<seeds.length;i+=+total){
 const r=run(seeds[i],'easy','simple')
 assert.ok(!r.nodes.length&&r.pact===null&&r.bought===0&&r.used===0&&r.swaps===0)
 console.log(JSON.stringify({arm,...r}))
}
