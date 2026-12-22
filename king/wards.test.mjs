import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spendWard} from './wards.mjs'
import {handController,choose} from './hand.mjs'
import * as R from './run.mjs'

for(const handResearch of ['burst','bond','veil',null]){
  test('guard FIFO before and after grants · '+handResearch,()=>{
    const ally={max:101,hp:80,shield:40,pos:0,log:{heal:0}}
    const s={diceMode:true,handResearch,handDecision:{at:1,key:'guard'}}
    const metrics={report:{}}
    handController(s,[ally]).apply(2,[ally],[],()=>{},metrics)
    assert.equal(metrics.report.guardGranted,26)
    assert.deepEqual(ally.handWard,{before:40,amount:26})
    ally.shield+=20
    for(const [hit,expectedUsed,expectedLeft] of [[20,0,26],[25,5,21],[20,20,1],[8,1,0],[10,0,0]]){
      ally.shield-=hit
      assert.equal(spendWard(ally.handWard,hit),expectedUsed)
      assert.equal(ally.handWard.amount,expectedLeft)
    }
    assert.equal(ally.shield,3)
  })
}

test('preview caps overkill, separates enemy shields and follows actual revival priority',()=>{
  const team=[101,73,66,146,149].map((max,id)=>({max,id,pos:id,hp:id?0:max}))
  const foes=[{side:1,hp:10,max:100,shield:5},{side:1,hp:90,max:100,shield:70}]
  const h=handController({mode:'normal',diceMode:true,hand:100},team)
  h.check(4,[team[0],...foes],[],[{a:foes[0]}])
  assert.deepEqual(h.crisis.preview,{breakHP:10,breakShield:45,guardShield:26,raiseHP:368,rageAttackers:1})
  assert.deepEqual(h.crisis.raiseIds,[4,3,1])
})

test('guard telemetry agrees with emitted shields and fast replay',()=>{
  const s=Object.assign(R.fresh(1),{diceMode:true,hand:100,r:4,phase:'result',handUnlocked:true})
  assert.ok(R.next(s))
  const c=R.start(s).crisis
  assert.ok(choose(s,c,'guard'))
  const b=R.resumeBattle(s)
  const amount=b.events.filter(e=>e.t===c.at+1&&e.kind==='수호막').reduce((n,e)=>n+e.value,0)
  assert.equal(amount,c.preview.guardShield)
  assert.equal(amount,b.studyReport.guardGranted)
  assert.ok(b.studyReport.guardUsed>0&&b.studyReport.guardUsed<=amount)
  assert.deepEqual(b.studyReport,R.resumeBattle(JSON.parse(JSON.stringify(s)),false).studyReport)
})
