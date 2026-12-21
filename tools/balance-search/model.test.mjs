// node --test tools/balance-search/model.test.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { factor, install, options, plan } from './model.mjs'

const procHits = ['중독', '화상', '출혈', '연쇄 번개', '잔상']
const external = ['마왕의 파멸', '메아리 돌', '반격 바늘', '가시 반사', '역린', '상흔', '분산', '수호', '희생',
  '눈보라', '계승', '레온의 검집', '셀린의 화로']

// 엔진이 한 번 로드된 프로세스에서 다른 후보의 값이 섞이지 않도록 각각 분리한다.
async function probe(name) {
  if (name !== 'original') {
    await install(name)
    await assert.rejects(install('current'), /별도 프로세스/)
  }
  const p = name==='original' ? options.p13 : options[name]
  const { damageFactor, fight, formation, spawn } = await import('../../battle.mjs')
  const { dress, myth } = await import('../../king/roster.mjs')
  const { fresh, frontline, battleXP } = await import('../../king/run.mjs')
  const { bossTuning } = await import('../../king/balance-v01224.mjs')
  const s = Object.assign(fresh(29), {diceMode:true, hand:0, mp:5, gold:5})
  frontline(s)
  let forms = 0, selected = 0
  for (let origin=0; origin<5; origin++) for (let g=0; g<5; g++) {
    if (g===4 && !myth.includes(origin)) continue
    for (const job of g===4 ? [0,1,3] : [0,1,2,3,4,5,6]) {
      const u=dress({...s.army[2], origin,g,abs:12}, job)
      const a=spawn(u,0,20,false,true)
      const attack=origin===2 && g<4 && [1,3,4].includes(job)
      forms++
      if (attack) selected++
      assert.equal(damageFactor(a,'평타'), attack ? p.basic : 1)
      assert.equal(damageFactor(a,'직격'), attack ? p.skill : 1)
      for (const k of procHits)
        assert.equal(damageFactor(a,k), !attack ? 1 : job===4 && k==='중독' ? p.plaguePoison : p.proc)
      for (const k of external) assert.equal(damageFactor(a,k),1)
      assert.equal(damageFactor(spawn({...u,pressure:[100,100]},1,20,false,true),'평타'),1)
      assert.equal(damageFactor(spawn(u,0,20,false,false),'평타'),1)
      if (origin===2) assert.equal(a.priestHealing,0.85)
    }
  }
  assert.deepEqual([forms,selected],[149,12])
  assert.deepEqual([battleXP(20,false),battleXP(20,true)], [15,100])
  for (const [r,hp,atk] of [[20,.82,.86],[40,.76,.86]])
    assert.deepEqual(bossTuning({portal:true,diceMode:true,mode:'normal',r},{side:1,champion:true}), {hp,atk})

  // 등급 0 역병형의 첫 직격과 중독을 실제 전투 이벤트에서 대조한다.
  s.army=[dress({...s.army[2],abs:12},4)]
  s.enemy=[{...s.enemy[0],id:100,k:6,pos:26,pressure:[2000,1]}]
  const [a,b]=formation(s)
  const recorded=fight(structuredClone(s),true), skipped=fight(structuredClone(s),false)
  for (const k of ['stats','win','kills','time']) assert.deepEqual(recorded[k],skipped[k])
  const first=k=>recorded.events.find(e=>e.a===a.id && e.kind==='피해' && e.source===k).value
  assert.equal(first('직격'),Math.round(a.atk*p.skill*1.2*.85*100/(100+b.def*.45)))
  assert.equal(first('중독'),Math.round(a.atk*p.plaguePoison*1.2*.2))

  const { guards }=await import('./guards.mjs')
  const row=guards('train').find(r=>r.seed===33002 && r.g===1 && r.field==='squad17' && r.phase==='plague')
  assert.ok(row)
  return {row,stats:recorded.stats,first:['평타','직격','중독'].map(first)}
}

if (process.argv[2]==='--probe') {
  console.log(JSON.stringify(await probe(process.argv[3])))
} else {
  const { test }=await import('node:test')
  const run=name=>JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url),'--probe',name], {encoding:'utf8'}))
  test('탐색 격자를 중복 없이 구성하고 탐색과 검증의 원정 시드를 분리한다',()=>{
    const {current,C,...grid}=options
    const expected=[]
    for (const basic of plan.basic) for (const skill of plan.skill) for (const proc of plan.proc)
      expected.push({basic,skill,proc,plaguePoison:plan.plaguePoison})
    assert.deepEqual(Object.values(grid),expected)
    assert.ok(expected.length>1)
    assert.equal(new Set(Object.values(options).map(v=>JSON.stringify(v))).size,expected.length+2)
    assert.ok(plan.train.first+Math.max(plan.train.policy,plan.train.composition)<=plan.holdout.first)
  })
  test('대상 외부 피해와 신화·아군 외·비사제·치유형은 기존 배율 그대로다',()=>{
    const attacker={king:true,side:0,origin:2,g:1,job:1}
    for (const p of Object.values(options)) {
      for (const override of [{king:false},{side:1},{origin:0},{origin:4},{g:4},{job:0},{job:2},{job:5},{job:6}])
        assert.equal(factor({...attacker,...override},'평타',.34,p),.34)
      for (const k of external) assert.equal(factor(attacker,k,1,p),1)
    }
  })
  test('실제 개발판은 P13과 같고 구 대조군 current와 개선안 C의 33002 등급 1 역병 17R 승→패를 재현한다',()=>{
    const original=run('original'), reference=run('p13'), current=run('current'), candidate=run('C')
    assert.deepEqual(original,reference)
    const result=({row})=>[row.win,row.total,row.kills,row.time]
    assert.deepEqual(result(original),[1,4068,2,41.35])
    assert.deepEqual(result(current),[1,4586,4,48.15])
    assert.deepEqual(result(candidate),[0,3124,2,38.85])
  })
  test('격자 후보를 실제 엔진 149형태에 적용하고 기록과 스킵의 결과를 대조한다',()=>{
    const low=run('p01'), high=run(Object.keys(options).at(-1))
    assert.ok(high.first[0]>low.first[0])
    assert.equal(high.first[2],low.first[2])
  })
}
