import test from 'node:test'
import assert from 'node:assert/strict'
import {fight} from '../battle.mjs'
import {marks,effectText} from './imprint.mjs'
import {markFixture} from './mark-fixture.mjs'

test('32 stable IDs and descriptions at all ranks',()=>{
  assert.equal(marks.length,32)
  for(let i=0;i<32;i++)for(let n=1;n<=3;n++){
    assert(effectText(i,n)&&!/NaN|undefined/.test(effectText(i,n)))
  }
})
for(const [r,i,ids,expected] of [
  [2,1,[27,9,28],['맹독','전염']],
  [17,1,[27,9,28],['맹독','연쇄']],
  [10,1,[4,29,30],['정밀','약점 포착','잔상']],
  [10,0,[12,25,18],['과충전','불안정한 마력','피의 광란']],
  [10,0,[14,31,24],['자폭','희생','최후의 발악']],
  [30,0,[26,23,30],['상흔','잔상']],
]){
  test('Recorded and skipped mark reactions agree: '+expected.join(', '),()=>{
    const s=markFixture(r,i,ids)
    const full=fight(s,true), skipped=fight(s)
    assert.deepEqual(full.stats,skipped.stats)
    assert.equal(full.time,skipped.time)
    assert.equal(full.win,skipped.win)
    const id=s.army[i].id
    const stats=full.stats.find(x=>x.id===id)
    for(const name of expected)assert(stats.marks[name]>0,name)
    const events=full.events.filter(x=>x.a===id)
    if(ids.includes(12)){
      const echoes=events.filter(e=>e.kind==='각인 발동'&&e.source==='과충전')
      assert(echoes.length<=stats.casts/4)
      for(const e of echoes)assert(events.some(a=>a.t===e.t && stats.skills[a.kind] && events.some(b=>b.t===a.t-6 && b.kind===a.kind)))
    }
    if(ids.includes(31)){
      assert.equal(stats.marks['최후의 발악'],1)
      assert.equal(stats.marks.자폭,1)
      const t=events.find(e=>e.kind==='각인 발동'&&e.source==='최후의 발악').t
      assert(events.some(e=>e.t===t && stats.skills[e.kind]))
      const revived=structuredClone(s)
      revived.army=[revived.army[i]]
      revived.fieldBuffs=['feather']
      const log=fight(revived,true).events
      const saved=log.find(e=>e.kind==='귀환 깃털'&&e.b===id)
      assert(saved)
      assert(!log.some(e=>e.a===id&&e.t<=saved.t&&['최후의 발악','희생','자폭'].includes(e.source)))
    }
    if(ids.includes(29))assert.equal(events.filter(e=>e.kind==='피해'&&e.critical).length,stats.marks['약점 포착'])
  })
}
