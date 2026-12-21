// 저장소 루트에서 node examples.mjs trace.jsonl > examples.json
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
const load=p=>pathToFileURL(p).href
const {trace}=await import(load('tools/balance-search/split/easy.mjs'))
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
const firstGuard=rows.find(r=>!r.win&&r.alternatives?.guard)
const examples=[]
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
for(const seed of [52016,52019,firstGuard.seed]){
 const row=rows.find(x=>x.seed===seed)
 assert.deepEqual({name:'current',...trace(seed)},row)
 const {s,arrange}=run(seed,'easy','simple')
 const alt=structuredClone(s)
 arrange(alt,false)
 const positions=x=>x.army.map(u=>[u.id,u.pos])
 const metadata={seed,checkedAgainstTrace:true,hp:row.at30.hp,atk:row.at30.atk,bossHp:row.at30.enemyHP}
 examples.push({...metadata,initial:{pos:positions(s),noHand:sample(s,'hold',row.final.beforeWin),normal:sample(s,'break',row.final),guard:sample(s,'guard',row.alternatives.guard)},
  arranged:{pos:positions(alt),noHand:sample(alt,'hold',row.arranged.beforeWin),normal:sample(alt,'break',row.arranged)}})
}
console.log(JSON.stringify({mode:'easy',policy:'simple',name:'current',round:30,examples},null,2))
