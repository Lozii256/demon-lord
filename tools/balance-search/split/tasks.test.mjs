import {test} from 'node:test'
import assert from 'node:assert/strict'
import {guards,independentGuards} from '../guards.mjs'

test('기존 네 단계와 별도 시드를 전투 실행기까지 전달한다',()=>{
  for(const [stage,seed] of [['check',33001],['holdout',41001],['fresh',45001]]){
    const row=guards(stage).next().value
    assert.equal(row.seed,seed)
    assert.equal(row.field,'solo')
    assert.ok(row.first>0)
    assert.deepEqual(independentGuards([seed]).next().value,row)
  }
  const [first]=guards('train')
  assert.equal(first.seed,33002)
  assert.throws(()=>independentGuards([33001,33001]).next())
})

test('쉬움 30R 진형과 손 실험은 동일 원정의 최종 결과를 변경하지 않는다',async()=>{
  const {trace}=await import('./easy.mjs')
  const {run}=await import('../../bot-audit-zero.mjs')
  for (const seed of [44021,44002]){
    const r=trace(seed),control=run(seed,'easy','simple')
    for(const k of ['seed','win','r','life','losses','heartLosses','handActions','reversals','composition'])
      assert.deepEqual(r[k],control[k])
    if(seed===44021){
      assert.equal(r.final.hand,'break')
      assert.equal(r.final.win,true)
      assert.ok(r.arranged && r.alternatives)
    }else{
      assert.equal(r.final,null)
      assert.equal(r.arranged,null)
    }
  }
})
