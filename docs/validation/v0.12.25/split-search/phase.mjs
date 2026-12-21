// 저장소 루트에서 node phase.mjs trace.jsonl > phase.jsonl
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
const load=p=>pathToFileURL(p).href
const R=await import(load('king/run.mjs'))
const {choose}=await import(load('king/hand.mjs'))
const rows=readFileSync(process.argv[2],'utf-8').trim().split('\n').map(line=>JSON.parse(line))
const target=load('tools/bot-audit-zero.mjs')+'?examples'
const hook=registerHooks({load(id,ctx,next){
 const mod=next(id,ctx)
 if(id!==target)return mod
 const source=String(mod.source)
 assert.equal(source.split('let result=R.start(s,false)').length,2)
 return {...mod,source:source.replace('let result=R.start(s,false)','if(s.r===30)return {s,arrange}\n    let result=R.start(s,false)')}
}})
const {run}=await import(target).finally(()=>hook.deregister())
function sample(state,hand,expected){
 const s=structuredClone(state)
 const first=R.start(s,true)
 assert.ok(!first.win&&first.crisis)
 let result=first
 if(hand!=='hold'){
   assert.ok(choose(s,first.crisis,hand))
   result=R.resumeBattle(s,true)
 }
 const units=result.frames.at(-1).units
 const boss=s.enemy.find(u=>u.champion===26)
 assert.ok(boss)
 const phase=result.events.find(e=>e.kind==='타락 · 2페이즈')
 const summary={hand,win:result.win,phase2:phase?.t/20||null,firstDeath:result.first?.time??null,firstCause:result.first?.cause??null,firstUnit:result.first?.label??null,
   time:result.time,left:units.filter(u=>!u.side&&u.hp>0).length,allyHpLeft:units.filter(u=>!u.side&&u.hp>0).reduce((s,u)=>s+u.hp,0),bossHpLeft:units.find(u=>u.id===boss.id)?.hp??0}
 if(typeof expected==='boolean')assert.equal(result.win,expected)
 else for(const k of ['hand','win','firstDeath','firstCause','time','left','bossHpLeft'])assert.deepEqual(summary[k],expected[k])
 return summary
}

const part=Number(process.argv[3]??0), parts=Number(process.argv[4]??1)
for(const row of rows){
 if(row.seed%parts!==part || !row.alternatives || !Object.hasOwn(row.alternatives,'guard'))continue
 assert.equal(row.name,'current')
 assert.equal(row.final.hand,'break')
 const {s}=run(row.seed,'easy','simple')
 const normal=sample(s,'break',row.final)
 const guard=sample(s,'guard',row.alternatives.guard)
 console.log(JSON.stringify({seed:row.seed,normal,guard}))
}
