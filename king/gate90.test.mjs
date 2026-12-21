import test from 'node:test'
import assert from 'node:assert/strict'
import { odds, rates, result, twinGrade, twinGrades } from './gate.mjs'
import { limit } from './march.mjs'
import { survey } from './measure-gates90.mjs'

test('Gate progression preserves all opening odds, failure, loot and stabilization', () => {
  for (const mode of ['easy', 'normal', 'hard']) {
    for (const nodes of [[], ['luck', 'hunt']]) {
      const s = { mode, nodes, r: 1 }
      for (const index of rates.keys()) {
        s.r = 1
        const opening = odds(s, index)
        if (!nodes.length) assert.deepEqual(opening, rates[index])
        assert.equal(result(opening,9999),index===3?1:2)
        let prev = opening
        for (s.r = 2; s.r <= limit(s); s.r++) {
          const row = odds(s, index)
          assert.ok(row.every(x => Number.isInteger(x) && x >= 0))
          assert.equal(row.reduce((a, b) => a + b), 10000)
          assert.deepEqual(row.slice(0, 2), opening.slice(0, 2))
          assert.ok(row[5] >= prev[5] && row[6] >= prev[6])
          if (index === 3) assert.deepEqual(row, opening)
          if (index === 6) assert.equal(row[4] + row[5] + row[6], 3000)
          prev = row
        }
        assert.deepEqual(prev.slice(5),[0,0])
      }
    }
  }
})

test('Normal 60-wave summon budget meets elite targets for both resonance choices', () => {
  for (const policy of ['safe', 'deep']) {
    const x = survey(policy, 1000)
    assert.ok(Math.abs(x.legendRuns - 0.20) < 0.035, JSON.stringify(x))
    assert.ok(Math.abs(x.mythRuns - 0.05) < 0.02, JSON.stringify(x))
    assert.ok(x.multipleMyths < 0.01, JSON.stringify(x))
  }
})

test('All 10000 twin bands and the safe gate match the published distribution',()=>{
  for(const safe of [false,true]){
    const hist=[0,0,0,0,0]
    for(let n=0;n<10000;n++)hist[twinGrade(n,safe)]++
    assert.deepEqual(hist,safe?[5000,5000,0,0,0]:[4000,3846,2000,125,29])
  }
})

test('Movement smooths crowd jitter without crossing teleports or changing game positions',async()=>{
  const {smoothTracks}=await import('./field.mjs')
  const frames=[0,5,10,23,20,25,30,200,205,210].map(x=>({units:[{id:1,x,px:x,py:2}]}))
  smoothTracks(frames)
  const a=frames.map(f=>f.units[0])
  assert.equal(a[3].x,23)
  assert.equal(a[3].px,18)
  assert.equal(a[6].px,30)
  assert.equal(a[7].px,200)
  assert.equal(a[7].walk,false)
  assert.equal(a[8].px,205)
})

test('All jobs and mythics expose their current techniques and passive descriptions',async()=>{
  const {guide}=await import('./skill-guide.mjs')
  const {dress,myth}=await import('./roster.mjs')
  for(let g=0;g<=4;g++)for(const origin of g===4?myth:[0,1,2,3,4])for(let job=0;job<7;job++){
    const u=dress({origin,g,abs:1},job)
    const rows=guide(u)
    assert.equal(rows.length,[[1,2,2],[1,2,2],[1,2,3],[2,3,4],[3,4,5]][g][u.lv-1])
    for(const r of rows) assert.ok(r.effect && !r.effect.includes('undefined'),r.name)
  }
})
test('Combat projection keeps the five ranks on the road and never shifts simulation positions',async()=>{
 const {project}=await import('./field.mjs')
 const frames=Array.from({length:30},(_,t)=>({units:Array.from({length:16},(_,id)=>({
   id,x:id<8?2+(id%2)+t*.05:8-(id%2)-t*.05,y:.5+(id%5),hp:100
 }))}))
 const positions=()=>frames.map(f=>f.units.map(u=>[u.id,u.x,u.y,u.hp]))
 const original=positions()
 project(frames,new Set(),x=>x*10,1144,720)
 assert.deepEqual(positions(),original)
 for(const {units} of frames)for(const u of units){
  assert(u.py>=.56*720-.001 && u.py<=.81*720+.001)
  assert(u.lift>=0&&u.lift<=2.5)
  for(const v of units)if(v!==u)assert(Math.hypot(u.px-v.px,u.py-v.py)>=44)
 }
})
