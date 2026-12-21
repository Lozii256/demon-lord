import { connections, placements, growthOptions, runeFor } from './opportunities.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import { formation } from '../battle.mjs'
import { settleDecisions } from './simulate.mjs'
const start = () => R.fresh(3, undefined, 0, 'easy')
const resume = (s) => {
  const a = JSON.parse(JSON.stringify(s))
  R.upgrade(a)
  return a
}
const advance = (s) => {
  const b = R.start(s, false)
  assert(b && R.settle(s, b))
  settleDecisions(s, 'even')
  if (s.phase !== 'end') assert(R.next(s))
}
test('A saved draw does not consume MP, change odds, join battle, earn XP, or reroll on load', () => {
  const s = start()
  assert(!R.reserve(s))
  assert(R.draw(s))
  const card = structuredClone(s.offer[0])
  const checkpoint = formation(s)
  const before = [s.mp, s.draw, s.gate, s.trainingCredit, ...s.found]
  assert(R.reserve(s))
  assert(!s.offer)
  assert.deepEqual(formation(s), checkpoint)
  assert(!R.feed(s, 1, card.id))
  const copy = resume(s)
  assert(R.reserve(copy))
  assert.deepEqual(copy.offer[0], card)
  assert.deepEqual([copy.mp, copy.draw, copy.gate, copy.trainingCredit, ...copy.found], before)
  assert(R.feed(copy, 1, card.id, false))
  assert(!R.feed(copy, 1, card.id))
  assert(!R.reserve(copy))
  advance(s)
  assert.deepEqual(s.held, card)
  assert(R.reserve(s))
  assert.deepEqual(s.offer[0], card)
})
test('One occupied slot trades in both directions, including simultaneous mirror reveals', () => {
  const s = start()
  R.draw(s)
  Object.assign(s.offer[0], { g: 2, transfers: [19], bonusLV: 1 })
  const a = structuredClone(s.offer[0])
  R.reserve(s)
  R.draw(s)
  const b = structuredClone(s.offer[0])
  s.twin = { ...b, id: -11, mark: 8 }
  const c = structuredClone(s.twin)
  assert(R.reserve(s))
  assert.deepEqual(s.offer[0], a)
  assert.deepEqual(s.held, b)
  assert.deepEqual(s.twin, c)
  assert(R.reserve(s))
  assert.deepEqual(s.offer[0], b)
  assert(R.feed(s, 1, b.id, false))
  assert.deepEqual(s.offer[0], c)
  assert(R.reserve(s))
  assert.deepEqual(s.held, c)
  assert.deepEqual(s.offer[0], a)
  assert(R.replace(s, 0, 1, 0, false))
  assert(!s.offer)
  assert.equal(s.army.find((u) => u.id === 5).mark, a.mark)
  assert(R.reserve(s))
  assert(R.dismissOffer(s))
  assert(!R.reserve(s))
  assert.equal(s.draw, 2)
  assert.equal(s.mp, 9)
})
test('A saved candidate fills a new slot without a new draw, with pending evolution enforced', () => {
  const s = start()
  R.draw(s)
  s.offer[0].abs = R.goal(s.offer[0])
  R.reserve(s)
  assert.equal(s.level,8)
  s.mp = 0
  assert(R.reserve(s))
  assert(R.recruit(s, 0))
  assert.equal(s.army.length, 5)
  assert.equal(s.pending, 5)
  assert(!R.reserve(s))
  assert(R.evolve(s, 0))
  assert(!R.reserve(s))
})
test('No retrieval during battle or results. Staging survives the region boundary and ends with the run', () => {
  const s = start()
  R.draw(s)
  R.reserve(s)
  const card = structuredClone(s.held)
  s.r = 10
  const b = R.start(s, false)
  assert(!R.reserve(s))
  assert(b.win)
  R.settle(s, b)
  assert(!R.reserve(s))
  settleDecisions(s, 'even')
  assert(R.next(s))
  assert.equal(R.stageNo(s), 2)
  assert.deepEqual(s.held, card)
  assert(!R.fresh(5, s).held)
  s.r = 30
  advance(s)
  assert.equal(s.phase, 'end')
  assert(!s.held)
})

test('Threshold changes include all actual gains and losses, capped at six', () => {
  const u = (origin, el) => ({ origin, el })
  const a = u(0, 0),
    b = u(1, 1)
  const changes = connections([a, a, b], b, a)
  assert.deepEqual(
    changes.map((c) => [c.name, c.before, c.after, c.up]),
    [
      ['다크엘프', 1, 2, true],
      ['냉기', 1, 2, true],
      ['해골', 2, 1, false],
      ['화염', 2, 1, false],
    ],
  )
  assert.deepEqual(connections(Array(6).fill(a), a), [])
  assert.deepEqual(connections([a, a], a, a), [])
})
test('Shortcuts avoid overwriting protected, higher-grade or specialized allies and never mutate the roster', () => {
  const s = start()
  R.draw(s)
  for(let id=5;id<=8;id++)s.army.push({...s.army[0],id,locked:true})
  s.army[0].locked = true
  s.army[1].g = 2
  Object.assign(s.army[2], { lv: 3, abs: 26, paths: [1] })
  const before = structuredClone(s)
  const opts = placements(s, s.offer[0])
  assert.deepEqual(
    opts.map((p) => p.out.id),
    [4],
  )
  growthOptions(s, s.offer[0])
  assert.deepEqual(s, before)
})
test('Rerouting a held card can change the third-star rune without imprint transfer', () => {
  const s = start()
  R.draw(s)
  R.reserve(s)
  R.draw(s)
  Object.assign(s.army[0], { lv: 2, job: 1, abs: 25 })
  s.offer[0].el = 1
  s.held.el = 3
  const mark = s.army[0].mark
  const rune = () => runeFor(s.army[0], R.estimate(s, 1, s.offer[0].id, false), s.offer[0])
  assert.equal(rune(), 1)
  R.reserve(s)
  assert.equal(rune(), 3)
  assert(R.feed(s, 1, s.offer[0].id, false))
  assert(R.evolve(s, 0))
  assert.equal(s.army[0].mark, mark)
  assert.equal(s.army[0].rune, 3)
  assert.equal(s.held.el, 1)
})
