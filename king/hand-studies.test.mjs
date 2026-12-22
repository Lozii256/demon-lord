import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {handStudies} from './hand-studies.mjs'
import {choose} from './hand.mjs'
import {studyText} from './study-metrics.mjs'
import {handLine} from './field.mjs'

// Real seeded battles, isolated at the round under test. These are not completion runs.
function fixture(round,seed=1){
  const s=Object.assign(R.fresh(seed),{diceMode:true,hand:100,r:round-1,phase:'result',handUnlocked:true})
  assert.ok(R.next(s))
  return s
}
const unit=(b,t,id)=>b.frames[t].units.find(u=>u.id===id)
const damage=(b,a,source='평타')=>b.events.filter(e=>e.kind==='피해'&&e.a===a&&e.source===source)
const effects=(b,source)=>b.events.filter(e=>e.source===source)

function compare(id,key,round=5,seed=1){
  const study=handStudies.find(n=>n.key===id)
  assert.ok(study.keys.includes(key))
  const base=fixture(round,seed)
  const crisis=R.start(base).crisis
  const studied=structuredClone(base)
  studied.handResearch=id
  studied.nodes.push(study.id)
  const before=R.resumeBattle(studied)
  assert.deepEqual(before.crisis,crisis)
  for(const s of [base,studied]){
    assert.ok(choose(s,crisis,key))
    assert.equal(s.hand,0)
    assert.equal(choose(s,crisis,key),false)
  }
  const old=R.resumeBattle(base),now=R.resumeBattle(studied)
  const t=crisis.at+1
  assert.deepEqual(now.frames.slice(0,t),old.frames.slice(0,t))
  assert.deepEqual(now.events.filter(e=>e.t<t),before.events.filter(e=>e.t<t))
  assert.equal(now.crisis,undefined)
  const skipped=R.resumeBattle(JSON.parse(JSON.stringify(studied)),false)
  assert.deepEqual(skipped.stats,now.stats)
  assert.deepEqual(skipped.studyReport,now.studyReport)
  const info=now.studyReport
  assert.equal(info.key,id)
  assert.equal(info.power,key)
  assert(studyText(info).includes(study.name))
  assert.doesNotMatch(studyText(info),/undefined|NaN/)
  assert.equal(info.baseDamage+info.studyDamage,now.stats.reduce((n,x)=>n+(x.handDamage??0),0))
  if(id==='burst'){
    assert.equal(info.baseDamage,0)
    assert.doesNotMatch(handLine(info.studyDamage,false,{hand:key,studyReport:info}),/파멸/)
  }
  if(key==='raise'){
    const raised=now.events.filter(e=>e.kind==='귀환')
    assert.deepEqual(raised.map(e=>e.a),crisis.raiseIds)
    assert.deepEqual(raised,old.events.filter(e=>e.kind==='귀환'))
  }
  return {old,now,t}
}

test('residue has periodic damage only on ordinary enemies',()=>{
  const {now,t}=compare('residue','break')
  const hits=effects(now,'파멸의 잔재').filter(e=>e.kind==='피해')
  assert.ok(hits.length)
  assert.ok(hits.every(e=>[100,101].includes(e.b)&&e.t>t&&e.t<=t+60))
})
test('residue deals exactly 6% rounded in three pulses without a shield',()=>{
  const {now,t}=compare('residue','break',6)
  const hits=effects(now,'파멸의 잔재').filter(e=>e.kind==='피해'&&e.b===101)
  assert.deepEqual(hits.map(e=>e.t-t),[20,40,60])
  assert.equal(hits.reduce((sum,e)=>sum+e.value,0),Math.round(unit(now,t,101).max*.06))
})
test('fury increases basic attack damage during rage',()=>{
  const {old,now,t}=compare('fury','rage')
  const basic=b=>damage(b,2).find(e=>e.t>=t)
  assert.equal(basic(now).t,basic(old).t)
  assert.ok(Math.abs(basic(now).value-basic(old).value*1.15)<1)
})
test('revenge boosts first offensive skill of raised soldier, not the basic attack',()=>{
  const {old,now,t}=compare('revenge','raise',6)
  const first=(b,source)=>damage(b,1,source).find(e=>e.t>=t).value
  assert.equal(now.events.filter(e=>e.kind==='복수의 귀환'&&e.a===1).length,1)
  assert.equal(first(old),first(now))
  assert.ok(Math.abs(first(now,'연속 베기')-first(old,'연속 베기')*1.3)<1)
})
test('burst hits nearby non-bosses after depleting the shield',()=>{
  const {now,t}=compare('burst','guard')
  const hits=effects(now,'폭발하는 방벽').filter(e=>e.kind==='피해')
  assert.ok(hits.length)
  assert.ok(hits.some(e=>e.value===Math.round(unit(now,t,e.a).max*.08)))
  for(const e of hits){
    assert.ok(e.t>t&&[100,101].includes(e.b))
    assert.equal(unit(now,e.t,e.a).shield,0)
  }
})
test('judgment executes the critically wounded enemy at the instant of intervention',()=>{
  const {now,t}=compare('judgment','break',8,2)
  const enemy=unit(now,t-1,100)
  assert.ok(enemy.hp>0&&enemy.hp<=enemy.max*.12)
  assert.ok(effects(now,'마왕의 심판').some(e=>e.kind==='피해'&&e.b===100&&e.t===t&&e.value===enemy.hp))
})
test('veil heals missing HP, preserving all original shield amounts',()=>{
  const {old,now,t}=compare('veil','guard')
  const u=unit(now,t-1,1)
  const shields=b=>b.events.filter(e=>e.kind==='수호막')
  assert.deepEqual(shields(now),shields(old))
  assert.equal(unit(now,t,1).hp-u.hp,Math.round((u.max-u.hp)*.12))
  assert.ok(unit(now,t,1).hp>u.hp)
})
test('soul grants 12% shields to the previewed revival targets only',()=>{
  const {now,t}=compare('soul','raise',6)
  const revived=now.events.filter(e=>e.kind==='귀환')
  assert.deepEqual(effects(now,'영혼의 보호').filter(e=>e.kind==='수호막').map(e=>[e.b,e.value]),
    revived.map(e=>[e.b,Math.ceil(unit(now,t,e.b).max*.12)]))
})
test('drain heals from basic attacks only during rage',()=>{
  const {now,t}=compare('drain','rage')
  const heals=effects(now,'생명의 격노').filter(e=>e.kind==='흡수')
  assert.ok(heals.length>0)
  assert.ok(heals.every(e=>e.t>=t&&e.t<t+60&&e.a===e.b&&
    damage(now,e.a).some(d=>d.t===e.t&&e.value<=Math.round(d.value*.08))))
})
test('rest reduces incoming hits after destruction',()=>{
  const {old,now,t}=compare('rest','break')
  const first=b=>damage(b,100).find(e=>e.t>=t)
  assert.ok(first(now).value<first(old).value)
  assert.ok(Math.abs(first(now).value-first(old).value*.88)<1)
})
test('sanctuary protects a surviving ally below 30% HP when using return',()=>{
  const {old,now,t}=compare('sanctuary','raise',18)
  const u=unit(now,t-1,2)
  assert.ok(u.hp<=u.max*.30)
  const first=b=>damage(b,103,'직격').find(e=>e.t>=t&&e.b===2)
  assert.ok(Math.abs(first(now).value-first(old).value*.75)<1)
})
function distance(b,start,end,id){
  const a=unit(b,start,id),z=unit(b,end,id)
  return Math.hypot(a.x-z.x,a.y-z.y)
}
test('warp slows ordinary enemy movement after destruction',()=>{
  const {old,now,t}=compare('warp','break',6)
  assert.ok(Math.abs(distance(now,t+24,t+30,101)/distance(old,t+24,t+30,101)-.70)<1e-6)
})
test('bond accelerates shielded ally movement',()=>{
  const {old,now,t}=compare('bond','guard')
  assert.ok(Math.abs(distance(now,t-1,t,3)/distance(old,t-1,t,3)-1.20)<1e-6)
})
test('hunt retargets an in-range foe with less remaining HP during rage',()=>{
  const {old,now,t}=compare('hunt','rage')
  const target=b=>damage(b,2).find(e=>e.t>=t).b
  assert.equal(target(old),100)
  assert.equal(target(now),101)
})
test('roar delays attacks by enemies near a revived soldier',()=>{
  const {old,now,t}=compare('roar','raise',6)
  const second=b=>damage(b,103).filter(e=>e.t>=t)[1].t
  assert.ok(Math.abs(second(now)-t-(second(old)-t)/.8)<1)
})
test('dominate turns the strongest ordinary enemy against another enemy without changing sides',()=>{
  const {now,t}=compare('dominate','break',15)
  const controlled=now.events.filter(e=>e.kind==='마왕의 지배')
  assert.deepEqual(controlled.map(e=>e.a),[103])
  const hits=damage(now,103).filter(e=>e.t>=t&&e.t<t+60)
  assert.ok(hits.length>0)
  assert.ok(hits.every(e=>e.b!==103&&unit(now,e.t-1,e.b).side))
  assert.ok(now.frames.slice(t,t+60).every(f=>f.units.every(u=>u.id!==103||!!u.side)))
  assert.ok(damage(now,103).some(e=>e.t>=t+60&&e.b<100))
})
test('boss-only battle is unchanged by control, execute, residue and slow',()=>{
  for(const id of ['dominate','judgment','residue','warp']){
    const {now,old}=compare(id,'break',10)
    assert.deepEqual(now.stats,old.stats)
    assert.deepEqual(now.events,old.events)
  }
})
test('hold preserves all 100 charge and never triggers the equipped effect',()=>{
  const s=fixture(5)
  s.handResearch='dominate'
  s.nodes.push('study-dominate')
  const b=R.start(s)
  assert.ok(choose(s,b.crisis,'hold'))
  assert.equal(s.hand,100)
  assert.equal(choose(s,b.crisis,'break'),false)
  assert.deepEqual(R.resumeBattle(s).events,b.events)
})

test('first use survives settlement, mismatches and old logs stay honest',()=>{
  const s=fixture(5)
  s.handUnlocked=false
  const c=R.start(s).crisis
  assert(choose(s,c,'guard'))
  const b=R.resumeBattle(s)
  assert(R.settle(s,b))
  const h=JSON.parse(JSON.stringify(s.history.at(-1)))
  assert.equal(h.handOpened,true)
  assert.equal(studyText(h.studyReport),'')
  assert.match(studyText({...h.studyReport,key:'fury'}),/적용되지 않음/)
  assert.doesNotMatch(handLine(159,false,{hand:'guard'}),/파멸/)
  assert.match(handLine(159,false,{hand:'guard'}),/폭발하는 방벽/)
  assert.match(handLine(0,true,{hand:'break'}),/기록 없음/)
})
