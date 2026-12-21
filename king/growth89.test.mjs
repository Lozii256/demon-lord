import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import { sockets, levelOf } from './imprint.mjs'
import { dress, branches } from './roster.mjs'
import { undead } from '../campaign.mjs'
import { fight } from '../battle.mjs'
import { growthOptions } from './opportunities.mjs'
import { limits } from './gate.mjs'
const card = (origin, g, mark, id = -10) => ({ ...dress(undead(id, origin, g, 2)), mark })
test('Every grade uses origin across evolutions; mark membership precedes transfer, including Lv.3', () => {
  for (let g = 0; g <= 4; g++)
    for (const same of [true, false])
      for (const mark of [0, 7, 12, undefined])
        for (const inherit of [true, false]) {
          const s = R.fresh(45)
          const u = (s.army[0] = dress(
            { ...s.army[0], abs: 11, xp: 73, g: 2, mark: 0, transfers: [7], markLevels: { 7: 3 } },
            2,
          ))
          const b = card(same ? 0 : 2, g, mark)
          assert.notEqual(b.k === u.k, same)
          s.offer = [b]
          const expected = (2 + g) * R.BASE_PERCENT * (!same ? 1 : mark === 0 || mark === 7 ? 2 : 1.5)
          const copy = structuredClone(s)
          const v = R.estimate(s, 1, -10, inherit)
          assert.deepEqual(s, copy)
          assert.equal(R.invested(v) - R.invested(u) + (v.preStudy || 0), expected)
          assert.deepEqual(R.feed(s, 1, -10, inherit), v)
          assert.equal(levelOf(u, 0), mark === 0 ? 2 : 1)
          assert.equal(levelOf(u, 7), 3)
          assert(!R.feed(s, 1, -10))
        }
})
test('Twin, reserve, fractional carry, save and two different recipients each pay once', () => {
  const s = R.fresh(10)
  s.army[0].mark = 0
  s.offer = [card(0, 0, 0)]
  s.twin = card(0, 0, 0, -11)
  assert.equal(growthOptions(s, s.offer[0]).stack.u.id, 1)
  assert(R.reserve(s))
  assert(R.feed(s, 2, -11, false))
  assert(!R.feed(s, 2, -11, false))
  const restored = JSON.parse(JSON.stringify(s))
  R.upgrade(restored)
  assert(R.reserve(restored))
  assert.equal(R.invested(R.feed(restored, 1, -10)), 4 * R.BASE_PERCENT)
  assert.equal(R.invested(restored.army[1]), 2 * R.BASE_PERCENT)
  assert(!restored.offer && !restored.twin && !restored.held)
  const a = restored.army[1]
  for (let i = 0; i < 2; i++) {
    restored.offer = [card(0, 0, 0)]
    assert(R.feed(restored, a.id, -10, false))
  }
  assert.equal(R.invested(a), 6 * R.BASE_PERCENT)
})
test('A swap has one recipient, no grade floor, no mastery replication and no silent promotion', () => {
  for (const target of [0, 2])
    for (const inherit of [true, false])
      for (const lv of [1, 2, 3]) {
        const s = R.fresh(8)
        const old = (s.army[0] = dress(
          {
            ...s.army[0],
            mark: 0,
            abs: [1, 17, 26][lv - 1],
            xp: lv === 2 ? 68 : 0,
            practice: lv === 3 ? 32 : 0,
          },
          [0, 1, 3][lv - 1],
        ))
        s.army[1].mark = 2
        s.offer = [card(4, 4, 7)]
        const before = structuredClone(s)
        const projected = R.swapPreview(s, 0, 1, target, inherit)
        const amount = [0, 1668, 2500][lv - 1]
        assert.equal(R.invested(projected), amount)
        assert.deepEqual(s, before)
        const received = R.replace(s, 0, 1, target, inherit)
        const newcomer = R.get(s, 5)
        assert.equal(R.invested(received), amount)
        assert.equal(R.invested(newcomer) + R.invested(R.get(s, 2)), amount)
        assert.equal(levelOf(received, 0), !target && inherit ? 1 : 0)
        assert.deepEqual(sockets(received), sockets(projected))
        assert.equal(newcomer.pos, old.pos)
        assert(!newcomer.paths && !newcomer.practice && !R.get(s, 1))
        assert.equal(newcomer.job, 0)
        assert.equal(branches(newcomer).length, 1)
        assert.equal(Boolean(s.pending), R.ready(received))
        assert(!R.replace(s, 0, 1, target, inherit))
      }
})
test('Three-star cap and repeated swaps cannot generate free EXP, queues survive reload', () => {
  const s = R.fresh(4)
  s.army[0] = dress({ ...s.army[0], abs: 50, g: 4, practice: 60 }, 3)
  s.offer = [card(1, 0, 1)]
  assert.deepEqual(R.transfer(s, s.army[0], s.offer[0]), { budget: 4900, exp: 2500, lost: 2400 })
  const u = R.replace(s, 0, 1, 0, false)
  assert.equal(u.lv, 1)
  for (const i of [1, 2]) {
    assert(!R.draw(s))
    assert(!R.start(s))
    assert(R.evolve(s, 1))
    assert.equal(u.lv, i + 1)
  }
  let last = u
  for (let i = 0; i < 30; i++) {
    const prior = R.invested(last)
    s.offer = [card(0, 4, 3)]
    last = R.replace(s, 0, last.id, 0, false)
    while (s.pending) assert(R.evolve(s, 0))
    assert.equal(R.invested(last), prior)
  }
  assert.equal(R.invested(last), 2500)
  const t = R.fresh(1)
  t.army[0].abs = 5
  t.army[1].abs = 7
  t.offer = [{ ...card(4, 4, 8), abs: limits[4][0] }]
  R.replace(t, 0, 1, 2)
  const saved = JSON.parse(JSON.stringify(t))
  R.upgrade(saved)
  assert.equal(saved.pending, 2)
  assert(R.evolve(saved, 1))
  assert.equal(saved.pending, 5)
  assert(!R.evolve(saved, 1))
  assert(R.evolve(saved, 0))
  assert(!saved.pending && !saved.offer && !saved.queuedEvolution)
})
function encounter(r) {
  const s = R.fresh(7001, {}, 0, 'normal')
  s.r = r
  R.stage(s)
  for (const [i, [origin, job, g, mark]] of [
    [4, 5, 0, 16],
    [1, 5, 0, 9],
    [2, 2, 2, 21],
    [3, 1, 0, 3],
  ].entries())
    s.army[i] = dress({ ...s.army[i], origin, g, mark, el: i, abs: job >= 3 ? 26 : 16 }, job)
  return s
}
test('Demon guard regenerates, haste speeds vampire lifesteal, chain lands on a second enemy', () => {
  const s = encounter(10)
  for (const e of s.enemy) e.power = e.power.map(n=>n*2)
  const b = fight(s, true)
  assert(b.stats[0].skills.철벽 && b.stats[0].marks.재생)
  assert(b.events.some((e) => e.source === '재생' && e.a === 1 && e.value > 0))
  assert(b.events.some((e) => e.kind === '흡수' && e.a === 4 && e.value > 0))
  const hits = (b) => b.events.filter((e) => e.a === 4 && e.kind === '공격' && e.t < 180)
  delete s.army[3].mark
  assert(hits(b).length > hits(fight(s, true)).length)
  const mob = fight(encounter(15), true)
  const chain = mob.events.find((e) => e.a === 2 && e.source === '연쇄 번개' && e.value > 0)
  assert(chain && mob.stats[1].skills['암흑 폭풍'])
  assert(mob.events.some((e) => e.kind === '공격' && e.t === chain.t && e.a === 2 && e.b !== chain.b))
})
test('Healer overheal on an ally creates a real shield and resolves only once', () => {
  const s = encounter(10)
  // Isolate the healer's shield from the recipient's independent lifesteal.
  s.army[3] = dress({ ...s.army[3], origin: 0, g: 1 }, 2)
  for (const e of s.enemy) e.power[1] *= 0.75
  const b = fight(s, true)
  assert.deepEqual(b.stats, fight(s).stats)
  assert(b.stats[2].marks['과잉 치유'] && b.stats[2].skills['집중 치유'])
  const base = structuredClone(s)
  delete base.army[2].mark
  const c = fight(base, true)
  const rows = (r) =>
    r.frames.flatMap((f) => f.units.filter((a) => !a.side && a.id !== 3).map((a) => [f.t, a.id, a.shield]))
  const row = rows(b).find(
    ([t, id, n]) => n > 0 && rows(c).some(([t2, id2, m]) => t === t2 && id2 === id && n > m),
  )
  assert(row)
  const u = s.army.find((x) => x.id === row[1])
  assert.notEqual(u.id, 3)
  assert(b.events.some((e) => e.a === 3 && e.b === u.id && e.kind === '회복' && e.t === row[0]))
  u.transfers = [21]
  assert(sockets(u).some(m => m.id === 21))
  const both = fight(s, true)
  u.transfers = []
  const caster = fight(s, true)

  // Compare all shield values through the healer's first effective overheal.
  const untilHeal = (r) => rows(r).filter((x) => x[0] <= row[0])
  assert.deepEqual(untilHeal(both), untilHeal(caster))
})

test('Recruit grade determines retention for both destinations, including fractional XP', () => {
  for (const [g, percent] of [70, 75, 80, 90, 100].entries()) {
    for (const target of [0, 2]) {
      const s = R.fresh(11)
      Object.assign(s.army[0], { abs: 5, xp: 73 })
      s.offer = [card(0, g, 3)]
      const expected = Math.floor(473 * percent / 100)
      const preview = R.swapPreview(s, 0, 1, target)
      assert.equal(R.invested(preview), expected)
      const actual = R.replace(s, 0, 1, target, false)
      assert.equal(R.invested(actual), expected)
      assert.equal(s.army.reduce((sum, u) => sum + R.invested(u), 0), expected)
      assert(!R.replace(s, 0, 1, target))
    }
  }
})

test('Normal two-star training conserves EXP, survives reload and pays practice once',()=>{
  const s=R.fresh(72,{},0,'normal')
  const a=s.army[0]=dress({...s.army[0],g:0,abs:8,xp:0,mark:1},1)
  const b=card(2,0,7)
  assert.equal(R.trainingGain(s,b,a).bank,126)
  assert.equal(R.trainingGain(s,card(0,0,7),a).bank,84)
  assert.equal(R.trainingGain(s,card(0,0,1),a).bank,undefined)
  for (const mode of ['easy','hard']) assert.equal(R.trainingGain({...s,mode},b,a).exp,168)
  for (const g of [3,4]) assert.equal(R.trainingGain(s,b,{...a,g}).exp,168)
  for (const lv of [1,3]) assert.equal(R.trainingGain(s,b,{...a,lv}).exp,168)
  s.offer=[b]
  const preview=R.estimate(s,a.id,b.id,false)
  assert.equal(preview.xp,42)
  assert.equal(preview.preStudy,126)
  assert.deepEqual(R.feed(s,a.id,b.id,false),preview)
  const loaded=JSON.parse(JSON.stringify(s))
  R.upgrade(loaded)
  const u=loaded.army[0]
  assert.equal(u.preStudy,126)
  assert.equal(R.transfer(loaded,u,card(2,2,0)).budget,742)
  Object.assign(u,{preStudy:1390,abs:25,xp:52})
  loaded.offer=[b]
  assert.equal(R.trainingGain(loaded,b,u).bank,10)
  R.feed(loaded,u.id,b.id,false)
  assert.equal(u.preStudy,1400)
  assert.equal(u.abs,27)
  assert.equal(u.xp,10)
  assert.ok(R.evolve(loaded,0))
  assert.equal(u.practice,14.1)
  assert.equal(u.preStudy,undefined)
  assert.equal(R.evolve(loaded,0),false)
  assert.equal(u.practice,14.1)
})

test('Wounded soldier practice survives saving, banking and promotion exactly once',()=>{
  for(const job of [0,1]){
    const s=R.fresh(11)
    const u=s.army[0]=dress({...s.army[0],origin:0,g:0,abs:8},job)
    s.phase='result'
    s.history.push({story:{type:1,id:u.id}})
    assert.equal(R.answer(s,0),true)
    assert.equal(u.practice,6)
    s.phase='prep'
    s.pending=u.id
    if(job===0) assert.ok(R.evolve(s,0))
    Object.assign(u,{abs:26,preStudy:126,xp:10})
    s.pending=u.id
    const loaded=JSON.parse(JSON.stringify(s))
    R.upgrade(loaded)
    const promoted=R.evolve(loaded,0)
    assert.equal(promoted.practice,7.36)
    assert.equal(promoted.preStudy,undefined)
    assert.equal(promoted.xp,undefined)
    assert.equal(R.evolve(loaded,0),false)
    assert.equal(promoted.practice,7.36)
  }
})
