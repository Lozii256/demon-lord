import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as C from '../campaign.mjs'
import { profile } from './march.mjs'
import { squads, themeRate, squadKey } from './squads.mjs'

test('Themed waves preserve enemy budget, opening, regional roles and bosses across all modes', () => {
  const variants = new Map(Object.keys(squads).map(k=>[k,new Set()]))
  for (const mode of ['easy','normal','hard']) for (let seed=1; seed<=36; seed++) {
    const s = R.fresh(seed,null,0,mode)
    let last
    for (let wave=2;wave<=R.limit(s);wave++) {
      const r = profile({...s,r:wave})
      const original = C.encounter({...s,r,seed:seed+(wave-r)*719})
      s.phase='result'
      assert(R.next(s))
      const expected = squadKey(seed,wave)
      if (!expected) {
        assert.deepEqual(s.enemy,R.stage({...s,enemy:original}).enemy)
        continue
      }
      assert(wave>5 && wave%5 !== 0)
      assert.notEqual(expected,last)
      last=expected
      if(mode==="normal" && wave<=9)original.push({g:0})
      assert.equal(s.enemy.length,original.length)
      assert.deepEqual(s.enemy.map(u=>u.g),original.map(u=>u.g))
      assert.deepEqual(s.enemy.slice(1,3).map(u=>u.k),squads[expected].core)
      assert(s.enemy.every(u=>u.squad===expected && u.pos>=6 && u.pos<=49 && u.pos%10>=6))
      assert.equal(new Set(s.enemy.map(u=>u.pos)).size,s.enemy.length)
      assert.equal(s.enemy.filter(u=>u.k===9).length<=1,true)
      if (R.stageNo(s)>1) assert(s.enemy[0].command && s.enemy.at(-1).order)
      variants.get(expected).add(s.enemy.map(u=>u.k).join(','))
    }
  }
  for(const list of variants.values()) assert(list.size>10)
})
test('Expedition-wide theme probability excludes bosses and preserves the introduction',()=>{
  const totals = new Map()
  for(let r=1;r<=90;r++){
    const rate= r<=5 || r%5===0 ? 0 : r<=10?20:r<=20?40:r<=40?60:75
    assert.equal(themeRate(r),rate)
    const record=totals.get(rate) || [0,0]
    for(let seed=0;seed<500;seed++) {
      record[0]+=Number(!!squadKey(seed,r))
      record[1]++
    }
    totals.set(rate,record)
  }
  for(const [rate,[n,t]] of totals) {
    console.log(rate,n,t,(100*n/t).toFixed(2))
    assert(Math.abs(100*n/t-rate)<2.5)
  }
})

import { exposed, escort } from './counters.mjs'
test('Opening counters follow deployed rows, diagonals and surviving escorts',()=>{
  const team=[11,13,22,40].map(pos=>({pos,hp:10,range:1}))
  team[0].range=4
  assert.deepEqual(exposed(team,'volley').map(u=>u.pos),[13,11])
  assert.deepEqual(exposed(team,'siege').map(u=>u.pos),[22,11,13])
  assert.equal(escort(team,team[0]),team[2])
  team[2].hp=0
  assert.equal(escort(team,team[0]),undefined)
  team[0].pos=0
  assert.deepEqual(exposed(team,'volley'),[])
  assert.deepEqual(exposed(team,'siege'),[])
})
test('Special attacks stay off through wave ten and telegraphed volleys match replay',()=>{
  for(const r of [8,16]){
    let seed=1
    while(squadKey(seed,r)!=='volley') seed++
    const s=R.fresh(seed)
    s.r=r-1
    s.phase='result'
    assert(R.next(s))
    const plain=structuredClone(s)
    plain.enemy.forEach(u=>delete u.squad)
    const fast=R.start(structuredClone(s),false)
    const replay=R.start(s,true)
    assert.deepEqual(fast.stats,replay.stats)
    const baseline=R.start(plain,false)
    if(r===8) assert.deepEqual(fast.stats,baseline.stats)
    else {
      const picked=exposed(s.army,'volley').map(u=>u.id)
      for(const u of s.enemy.filter(u=>u.k===1))
        assert.deepEqual(replay.opening[u.id].targets,picked)
    }
  }
})

import { secondSalvo } from './counters.mjs'
test('Late salvos repeat only against packed formations in normal region three',()=>{
  for (const [seed,key,kind,min] of [[5,'volley','관통',3],[3,'siege','폭탄',4]]) {
    for(const mode of ['easy','hard']) assert.equal(secondSalvo({mode,r:49},key),undefined)
    for(const r of [39,40,45,60]) assert.equal(secondSalvo({mode:'normal',r},key),undefined)
    for(const packed of [true,false]){
      const s=R.fresh(seed)
      s.r=48;s.phase='result';assert(R.next(s))
      assert.equal(s.enemy[0].squad,key)
      assert.equal(secondSalvo(s,key).min,min)
      // Keep the starting team alive through both salvos in this isolated fixture.
      s.enemy.forEach(u=>u.pressure[1]*=.12)
      s.army.forEach((u,i)=>{u.pos=(packed?[11,12,13,22]:[11,12,33,30])[i]})
      const fast=R.start(structuredClone(s),false)
      const b=R.start(s,true)
      assert.deepEqual(fast.stats,b.stats)
      const repeat=b.events.filter(e=>e.kind===kind&&e.t===88)
      assert.equal(repeat.length>0,packed)
      for(const e of repeat) assert(b.events.some(x=>x.t===8&&x.a===e.a&&x.kind===kind))
    }
  }
})

import {royalFront} from './counters.mjs'
import {formation} from '../battle.mjs'
test('Royal cannon locks only the deployed front and cannot stack with a salvo or a boss',()=>{
  const s=R.fresh(7)
  s.r=41;s.phase='result';assert(R.next(s))
  s.enemy.forEach(x=>delete x.squad)
  s.army.forEach((u,i)=>{u.pos=[23,13,32,0][i]})
  const ids=()=>royalFront(s,s.army).map(u=>u.id)
  assert.deepEqual(ids(),[1,2])
  R.move(s,2,12)
  assert.deepEqual(ids(),[1])
  for(const squad of ['ambush','volley','siege']){
    s.enemy[0].squad=squad
    assert.deepEqual(ids(),[])
  }
  delete s.enemy[0].squad
  for (const mode of ['hard','easy']) assert.deepEqual(royalFront({...s,mode},s.army),[])
  for (const r of [20,39,40,45,50,55,60]) assert.deepEqual(royalFront({...s,r},s.army),[])
  s.enemy.forEach(e=>e.pressure[1]*=.08)
  const b=R.start(structuredClone(s),true)
  assert.deepEqual(b.events.filter(e=>e.kind==='왕실 포격').map(e=>[e.t,e.b]),[[60,1]])
  assert.deepEqual(R.start(s,false).stats,b.stats)
})
test('Only normal first-region Leon has a longer enraged skill interval',()=>{
  for(const mode of ['easy','normal','hard']){
    const s=R.fresh(17,null,0,mode)
    s.r=19;s.phase='result';assert(R.next(s))
    assert.equal(formation(s).find(u=>u.champion).rageDelay,mode==='normal'?60:undefined)
  }
})

import {raidTarget,lateField} from './counters.mjs'
test('Late raids lock the leftmost central ranged ally and respect live escorts and mode boundaries',()=>{
 const s=R.fresh(7001)
 s.r=48;s.phase='result';assert(R.next(s))
 assert.equal(s.enemy[0].squad,'ambush')
 for(const mode of ['easy','hard'])assert(!lateField({...s,mode}))
 for(const r of [5,10,39,40,45,55,60])assert(!lateField({...s,r}))
 s.enemy.forEach(e=>e.pressure[1]*=.06)
 for(const protectedRear of [true,false]){
  s.army.forEach((u,i)=>u.pos=[protectedRear?21:23,20,0,43][i])
  assert.equal(raidTarget(s,formation(s)).id,2)
  const b=R.start(structuredClone(s),true)
  assert.deepEqual(b.stats,R.start(structuredClone(s),false).stats)
  assert.equal(b.raidReport.target,2)
  assert.equal(b.raidReport.blocked>0,protectedRear)
  assert.equal(b.raidReport.landed>0,!protectedRear)
  assert(b.events.some(e=>e.kind==='급습 예고'&&e.t===20&&e.b===2))
  for(const e of b.events.filter(e=>e.kind==='도약'))assert.equal(e.b,protectedRear?1:2)
  if(protectedRear)assert(!b.events.some(e=>e.kind==='추격 참격'))
 }
})
test('Royal cannon repeats only for three or more initial frontliners, not replacements',()=>{
 for(const packed of [true,false]){
  const s=R.fresh(7)
  s.r=41;s.phase='result';assert(R.next(s))
  s.enemy.forEach(e=>{delete e.squad;e.pressure[1]*=.02})
  s.army.forEach((u,i)=>u.pos=[23,13,packed?33:32,0][i])
  const b=R.start(s,true)
  const repeat=b.events.filter(e=>e.kind==='왕실 포격'&&e.t>=160)
  assert.deepEqual(repeat.map(e=>e.b),packed?[1,2,3]:[])
 }
})
test('The last region wall changes stance once after ten seconds',()=>{
 let seed=1
 while(squadKey(seed,41)!=='wall')seed++
 const s=R.fresh(seed)
 s.r=40;s.phase='result';assert(R.next(s))
 s.enemy.forEach(e=>e.pressure[1]*=.02)
 const b=R.start(s,true)
 assert.deepEqual(b.events.filter(e=>e.kind==='공세 전환').map(e=>e.t),[200])
})
