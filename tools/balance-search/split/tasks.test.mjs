import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'

// 배율 주입 전에 guards.mjs에서 실제 전투 엔진을 미리 불러오지 않는다.
if(process.argv[2]==='--trace'){
  const name=process.argv[3]
  if(name!=='live'){
    const {install}=await import('./engine.mjs')
    await install(name)
  }
  const {trace}=await import('./easy.mjs')
  const {run}=await import('../../bot-audit-zero.mjs')
  const rows={}
  for(const seed of name==='current'?[44021,44002]:[44021,44002,52014]){
    const r=rows[seed]=trace(seed),control=run(seed,'easy','simple')
    for(const k of ['seed','win','r','life','losses','heartLosses','handActions','reversals','composition'])
      assert.deepEqual(r[k],control[k])
    if(seed===44002){
      assert.ok(r.r<30)
      assert.equal(r.final,null)
      assert.equal(r.arranged,null)
      assert.equal(r.alternatives,null)
    }else{
      assert.equal(r.final.beforeWin,false)
      assert.equal(r.final.hand,'break')
      const reversed=name==='current'||seed===52014
      assert.equal(r.final.win,reversed)
      assert.equal(r.reversals.includes(30),reversed)
      assert.ok(r.arranged && r.alternatives)
    }
  }
  console.log(JSON.stringify(rows))
}else{
  const {test}=await import('node:test')
  const {guards,independentGuards}=await import('../guards.mjs')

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

  test('쉬움 30R 계측은 동일 원정을 보존하고 개발판은 P13의 44021 패배·44002 미도달·52014 역전과 일치한다',async()=>{
    const probe=async name=>JSON.parse((await promisify(execFile)(process.execPath,
      [fileURLToPath(import.meta.url),'--trace',name])).stdout)
    const [base,reference,live]=await Promise.all(['current','p13','live'].map(probe))
    assert.equal(base[44021].win,true)
    assert.deepEqual(live,reference)
  })
}
