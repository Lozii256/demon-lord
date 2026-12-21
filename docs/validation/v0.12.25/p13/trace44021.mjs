// 저장소 루트에서 Node.js 24로 실행. node docs/validation/v0.12.25/p13/trace44021.mjs
// 실제 쉬움 단순 봇의 30R 결과를 결정한 뒤 복제본만 기록 모드로 재생한다.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {registerHooks} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'

const moduleURL=path=>pathToFileURL(path).href
const name=process.argv[2]
const seed=44021
if(!name){
  const cases=['current','p13','live']
  const results=Object.fromEntries(cases.map(arm=>[arm,JSON.parse(execFileSync(process.execPath,
    [fileURLToPath(import.meta.url),arm],{encoding:'utf8'}))]))
  assert.deepEqual(results.live,results.p13)
  const {current,live}=results
  assert.deepEqual(current.formation,live.formation)
  assert.equal(current.win,true)
  assert.equal(live.win,false)
  assert.deepEqual([current.phaseTick,live.phaseTick],[400,328])
  assert.deepEqual([current.hpAt328,live.hpAt328],[7044,6799])
  assert.equal(current.hpAt328-live.hpAt328,live.priestAt328-current.priestAt328)
  console.log(JSON.stringify({seed,mode:'easy',policy:'simple',ticksPerSecond:20,...results},null,2))
}else{
  assert.ok(['current','p13','live'].includes(name))
  if(name!=='live')await (await import(moduleURL('tools/balance-search/split/engine.mjs'))).install(name)
  const bot=moduleURL('tools/bot-audit-zero.mjs')
  const hook=registerHooks({load(url,ctx,next){
    const mod=next(url,ctx)
    if(url!==bot)return mod
    const src=String(mod.source)
    const marker='const before=s.life'
    assert.equal(src.split(marker).length,2)
    const watch='if(s.r===30)globalThis.review30(s,result,R.resumeBattle(structuredClone(s),true));'
    return {...mod,source:src.replace(marker,watch+marker)}
  }})
  const {run}=await import(bot).finally(()=>hook.deregister())
  const {formation}=await import(moduleURL('battle.mjs'))
  let row
  globalThis.review30=(s,actual,replay)=>{
    for(const key of ['win','time','stats','kills'])assert.deepEqual(actual[key],replay[key])
    const units=formation(s),boss=units.find(u=>u.side),priest=units.find(u=>u.origin===2&&!u.side)
    assert.equal(units.filter(u=>u.side).length,1)
    assert.equal(units.filter(u=>u.origin===2&&!u.side).length,1)
    const events=replay.events
    const phase=events.find(x=>x.kind==='타락 · 2페이즈')
    const damage=events.filter(x=>x.kind==='피해'&&x.b===boss.id)
    const sum=rows=>rows.reduce((n,x)=>n+x.value,0)
    const bossStats=replay.stats.find(u=>u.id===boss.id)
    assert.equal(bossStats.heal,0)
    assert.equal(sum(damage),bossStats.taken)
    assert.ok(!damage.some(x=>x.t===328))
    const early=damage.filter(x=>x.t<328)
    const byPriest=early.filter(x=>x.a===priest.id)
    row={
      formation:units.map(({id,title,max,atk,pos,job,g})=>({id,title,max,atk,pos,job,g})),
      hand:s.handDecision?.key,handDamage:sum(damage.filter(x=>x.source==='마왕의 파멸')),
      halfHP:boss.max/2,hpAt328:boss.max-sum(early),priestAt328:sum(byPriest),
      priestSourcesAt328:Object.fromEntries([...new Set(byPriest.map(x=>x.source))].map(k=>[k,sum(byPriest.filter(x=>x.source===k))])),
      phaseTick:phase.t,phaseSeconds:phase.t/20,
      pursuit:events.filter(x=>x.kind==='피해'&&x.source==='추격검'&&x.b===priest.id).map(x=>[x.t,x.value]),
      firstDeath:replay.first,damageByID:Object.fromEntries(replay.stats.filter(u=>!u.side).map(u=>[u.id,u.damage])),
      win:replay.win,time:replay.time,remainingBossHP:boss.max-bossStats.taken,
      survivors:replay.frames.at(-1).units.filter(u=>!u.side&&u.hp>0).length
    }
  }
  const runResult=run(seed,'easy','simple')
  assert.equal(runResult.win,row.win)
  assert.equal(row.hand,'break')
  console.log(JSON.stringify(row))
}
