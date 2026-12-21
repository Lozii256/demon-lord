import {surround,supportAdvance} from './contact.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {pattern} from './raids.mjs'
import {fight,formation} from '../battle.mjs'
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

test('Distinct boss opening targets are locked, replay agrees, protection is respected',async()=>{
  const R=await import('./run.mjs')
  const {openingPlan,openingTick}=await import('./raids.mjs')
  const names=new Set()
  for(const r of [5,10,15,20,25,30,35,40,45,50,55,60]){
    const s=R.fresh(11)
    s.r=r;R.stage(s)
    s.army.forEach((u,i)=>u.pos=[3,12,23,32][i])
    const plan=openingPlan(s.enemy,formation(s).filter(u=>!u.side))
    assert.ok(plan,r)
    names.add(plan.name)
    const b=fight(s,true)
    const ev=b.events.filter(e=>['보스 경고','보스 강타'].includes(e.kind))
    assert.deepEqual(ev.map(e=>e.t),[1,openingTick],r)
    for(const e of ev){
      assert.deepEqual(e.locked,plan.ids,r)
      assert.equal(e.fx,plan.fx)
      assert.ok(e.ids.every(id=>plan.ids.includes(id)))
    }
    assert.deepEqual(b.stats,fight(s).stats)
    if(r===5){
      assert.deepEqual(plan.ids,[s.army[0].id,s.army[2].id])
      assert.equal(b.frames[openingTick].units.filter(u=>u.stun&&!u.side).length,2)
      s.fieldBuffs=['charm']
      const saved=fight(s,true)
      assert.equal(saved.frames[openingTick].units.filter(u=>u.stun&&!u.side).length,1)
    }
  }
  assert.equal(names.size,10)
})
test('Opening shape changes reward a deliberate deployment without retargeting',async()=>{
 const {openingPlan}=await import('./raids.mjs')
 const plan=(id,positions)=>openingPlan([{champion:id}],positions.map((pos,i)=>({pos,id:i+1,range:i<2?1:4,max:100+i})))
 assert.equal(plan(5,[3,13,23,33]).ids.length,4)
 assert.equal(plan(5,[3,12,21,30]).ids.length,1)
 assert.equal(plan(10,[0,1,2,3]).ids.length,4)
 assert.equal(plan(10,[0,11,22,33]).ids.length,1)
 for(const id of [15,20,22,26]){
  assert.ok(plan(id,[0,1,10,11]).ids.length>plan(id,[0,3,30,33]).ids.length)
 }
 assert.equal(plan(25,[0,1,10,11,22,33]).ids.length,2)
 const prepared=plan(23,[0,1])
 assert.ok(prepared.power<plan(23,[0,33]).power)
})

test('Existing clone slots, darkness and crown empower the bearer without adding opening actors',async()=>{
  const R=await import('./run.mjs')
  const s=R.fresh(11)
  s.artifacts=['shade']
  s.army=[3,11,12,21,23,33].map((pos,i)=>({...s.army[i%4],id:i+1,pos,el:4,mark:13,markLevels:{13:2}}))
  const allies=formation(s).filter(u=>!u.side)
  for(const a of allies){
    assert.equal(a.traits.선봉,2)
    assert.ok(Math.abs(a.openingPower-(a.artifactBearer ? 0.9:0.6))<1e-6)
  }
  const b=fight(s,true)
  assert.equal(b.frames[0].units.filter(u=>!u.side).length,6)
  assert.deepEqual(b.stats,fight(s).stats)
})

test('Ranged support advances on either side only behind a live contact',()=>{
  const a={x:1,y:2,side:0,range:4}, tank={x:4.5,y:2,range:1},
    foe={x:5.4,y:2,range:1}, archer={x:9,y:2,range:4}
  const aim=supportAdvance(a,[a,tank],[foe,archer])
  assert.ok(aim.x>=3.5 && aim.x<=3.6)
  assert.equal(aim.y,2)
  const reflected=u=>({...u,x:10-u.x,side:1})
  assert.equal(supportAdvance(reflected(a),[reflected(a),reflected(tank)],[reflected(foe),reflected(archer)]).x,10-aim.x)
  assert.equal(supportAdvance({...a,x:4.1},[tank],[foe,archer]),undefined)
  assert.equal(supportAdvance(a,[{...tank,x:3.5}],[foe,archer]),undefined)
  const flank={...tank,x:6.3}
  assert.ok(supportAdvance(a,[a,flank],[foe,archer]).x<=foe.x-1.25+.0001)
})

test('Opposed archers reach mutual range behind a stable melee duel',async()=>{
  const {fresh}=await import('./run.mjs')
  const s=fresh(11)
  s.army=[dress({...s.army[0],id:1,origin:0,pos:23,mark:0},0),dress({...s.army[1],id:2,origin:1,pos:20,mark:0},0)]
  s.enemy=[{id:100,k:0,g:0,lv:1,pos:26,title:'훈련병',pressure:[500,20]},
    {id:101,k:1,g:0,lv:1,pos:29,title:'궁수',pressure:[500,20]}]
  const b=fight(s,true), frames=b.frames.slice(80,200)
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  for(const {units} of frames){
    const get=id=>units.find(u=>u.id===id)
    assert.ok(distance(get(2),get(101))<=4)
    assert.ok(distance(get(2),get(1))>1 && distance(get(2),get(1))<1.65)
    assert.ok(distance(get(1),get(100))<=.901)
    assert.equal(get(1).x,frames[0].units.find(u=>u.id===1).x)
    assert.equal(get(100).x,frames[0].units.find(u=>u.id===100).x)
  }
  assert.deepEqual(fight(s).stats,b.stats)
})
