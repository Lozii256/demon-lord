// 현재 게임 수치 고정. 단순 봇의 비신화 사제 첫 전직 선택만 두 번째 버튼으로 바꾼다.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [shard='0',total='1']=process.argv.slice(2)
assert.ok(Number.isInteger(+shard)&&Number.isInteger(+total)&&+shard>=0&&+shard<+total)
// oneHealer는 현재 편성에서 비신화 치유 사제가 없을 때에만 비신화 사제를 치유로 전직한다.
const arm=process.argv[4]??'healerChoice'
assert.ok(['healerChoice','oneHealer'].includes(arm))
const bot=pathToFileURL('tools/bot-audit-zero.mjs').href
registerHooks({load(url,context,nextLoad){
 const mod=nextLoad(url,context)
 if(url!==bot)return mod
 const code=String(mod.source)
 const from="const index=policy==='simple'?0:"
 const guard=arm==='oneHealer'?' && !s.army.some(a=>a.origin===2 && a.g!==4 && [2,5,6].includes(a.job))':''
 const to="const index=policy==='simple'?Number(u.lv===1 && u.g!==4 && u.origin===2"+guard+"):"
 assert.equal(code.split(from).length,2)
 return {...mod,source:code.replace(from,to)}
}})
const {run}=await import(bot)
const seeds=[...Array.from({length:100},(_,i)=>1+i),...Array.from({length:20},(_,i)=>21001+i)]
for(let i=+shard;i<seeds.length;i+=+total){
 const r=run(seeds[i],'easy','simple')
 assert.ok(!r.nodes.length&&r.pact===null&&r.bought===0&&r.used===0&&r.swaps===0)
 console.log(JSON.stringify({arm,...r}))
}
