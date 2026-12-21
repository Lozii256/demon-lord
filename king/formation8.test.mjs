import {surround} from './contact.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {pattern} from './raids.mjs'
import {fight} from '../battle.mjs'
import {markFixture} from './mark-fixture.mjs'
import {dress} from './roster.mjs'

function second(champion,seal,live) {
  const boss={champion,seal,cycle:1,hp:100,max:100,shield:0,x:9,y:2}
  const hits=[]
  pattern(boss,live.map(id=>({id,hp:10,max:10,x:id,y:2})),[boss],100,{
    hit(a,b,p,stun,kind){if(kind==='낙인 폭발')hits.push([b.id,Math.round(p*100)])},
    proc(){},area(){},
  })
  return {hits,shield:boss.shield}
}
test('40 keeps locked penetration depth after a death, 60 counts survivors and caps the ward',()=>{
  assert.deepEqual(second(24,[1,2,3,4],[4,1,3,5]),{hits:[[4,315],[1,120],[3,250]],shield:0})
  assert.deepEqual(second(26,[1,2,3,4],[4,3,5]),{hits:[[4,112],[3,112]],shield:10})
  const seven=[1,2,3,4,5,6,7]
  assert.equal(second(26,seven,seven).shield,30)
  assert.deepEqual(second(26,[],seven),{hits:[],shield:0})
})
for(const [origin,job,source] of [[0,4,'가로 베기'],[1,4,'잔류 화살비'],[2,5,'성역'],[3,6,'박쥐 추격'],[4,5,'방패 파동']]){
  test('3★ recorded and skipped combat agree · '+source,()=>{
    const i=origin===4||origin===2?0:origin
    const s=markFixture(17,i,[4])
    const a=s.army[i]=dress({...s.army[i],origin},job)
    const full=fight(s,true)
    assert.deepEqual(full.stats,fight(s).stats)
    const events=full.events.filter(e=>e.a===a.id)
    const effect=events.find(e=>e.source===source)
    assert.ok(effect)
    if(origin===1){
      const first=events.find(e=>e.source==='화살비' && e.kind==='범위')
      assert.deepEqual([effect.x,effect.y,effect.t],[first.x,first.y,first.t+7])
    }
    if(origin===2) assert.ok(events.some(e=>e.kind==='회복' && e.t===effect.t && e.b!==effect.b))
    if(origin===3) assert.ok(events.some(e=>e.kind==='박쥐 떼' && e.t===effect.t-4 && e.b!==effect.b))
    if(origin===4) assert.ok(effect.t>events.find(e=>e.kind==='철벽').t)
  })
}

test('Reassigning the ring keeps soldiers in reach planted while newcomers close in',()=>{
  const enemy={side:1,x:5,y:2,hp:50,root:0,stun:0}
  const team=[4.15,5.85,3.1,6.8].map((x,id)=>({
    id,x,y:2,target:enemy,king:true,range:1,speed:2,root:0,stun:0,retreat:0
  }))
  for(const size of [3,4,3]){
    const before=team[2].x
    surround(team.slice(0,size),[enemy],10)
    assert.deepEqual(team.slice(0,2).map(a=>[a.x,a.y]),[[4.15,2],[5.85,2]])
    assert.ok(team[2].x>before)
  }
})
