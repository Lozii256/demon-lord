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
  // The repaired front line changes whether the bot needs a hand at all.
  // Keep the original seeds and cover each outcome on the current engine.
  for(const seed of name==='current'?[44021,44002,52001]:[44021,44002,52014,52001,52098]){
    const r=rows[seed]=trace(seed),control=run(seed,'easy','simple')
    for(const k of ['seed','win','r','life','losses','heartLosses','handActions','reversals','composition'])
      assert.deepEqual(r[k],control[k])
    if(seed===52098 || (seed===44002 && name==='current')){
      assert.equal(r.r,seed===52098?20:28)
      assert.equal(r.win,false)
      assert.equal(r.final,null)
      assert.equal(r.arranged,null)
      assert.equal(r.alternatives,null)
    }else{
      const unassisted=seed===44021 || seed===52014
      const reversed=seed===52001 && name!=='current'
      assert.equal(r.final.beforeWin,unassisted)
      assert.equal(r.final.hand,unassisted?null:'break')
      assert.equal(r.final.win,unassisted||reversed)
      assert.equal(r.reversals.includes(30),reversed)
      if(!unassisted)assert.ok(r.final.handDamage>0)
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

  test('쉬움 30R 계측과 P13 원정 일치, 보스 접근 수정 후 개입 없는 승리·파멸 역전·패배·미도달',async()=>{
    const probe=async name=>JSON.parse((await promisify(execFile)(process.execPath,
      [fileURLToPath(import.meta.url),'--trace',name])).stdout)
    const [base,reference,live]=await Promise.all(['current','p13','live'].map(probe))
    assert.equal(base[44021].win,true)
    assert.equal(base[52001].win,false)
    assert.equal(live[52001].win,true)
    assert.equal(live[44002].win,false)
    assert.deepEqual(live,reference)
  })
}
