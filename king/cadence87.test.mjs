import test from 'node:test'
import assert from 'node:assert/strict'
import { due, every, schedule } from './cadence.mjs'
import { fresh, stage } from './run.mjs'
import { dress } from './roster.mjs'
import { fight, formation } from '../battle.mjs'
import { undead } from '../campaign.mjs'

test('Opening advances independently of the recurring skill interval', () => {
  const hits = Array.from({ length: 13 }, (_, i) => i + 1)
  assert.deepEqual(
    hits.filter((h) => every(h, 4, 1)),
    [1, 5, 9, 13],
  )
  assert.deepEqual(
    hits.filter((h) => every(h, 3, 2)),
    [2, 5, 8, 11],
  )
  assert.deepEqual(
    hits.filter((h) => every(h, 3, false)),
    [3, 6, 9, 12],
  )
  const u = {}
  assert.deepEqual(
    hits.filter((h) => due(u, '일식', h, 5)),
    [2, 7, 12],
  )
  assert.deepEqual(
    hits.filter((h) => due(u, '군단 성벽', h, 5)),
    [1, 6, 11],
  )
})
test('First heal and cleanse wait for a wound and an active control effect', () => {
  const a = { hp: 92, max: 100, stun: 0, root: 0 }
  assert.equal(due(a, '구원', 2, 5, a), false)
  a.hp = 80
  assert.equal(due(a, '구원', 3, 5, a), true)
  assert.equal(due(a, '구원', 7, 5, a), false)
  assert.equal(due(a, '구원', 8, 5, a), true)
  assert.equal(due(a, '정화', 3, 4, a, [a], 100), false)
  a.stun = 110
  assert.equal(due(a, '정화', 4, 4, a, [a], 101), true)
})
test('Enemy openers vary by role and deployment without increasing attack speed', () => {
  const soldiers = [2, 9, 10, 2].map((k, i) => ({
    k,
    pos: [11, 21, 31, 41][i] + (i === 3 ? 1 : 0),
    interval: 1.5,
  }))
  soldiers.forEach(schedule)
  assert.deepEqual(
    soldiers.map((u) => u.skill),
    [44, 16, 40, 40],
  )
  assert(soldiers.every((u) => u.interval === 1.5 && u.wind < 15))
})
test('Shield precedes melee contact and the sniper awakens on the second shot in live and recorded combat', () => {
  const s = fresh(6002, {}, 0, 'normal')
  s.r = 60
  stage(s)
  s.army = [11, 21, 31, 41].map((pos, i) =>
    dress({ ...undead(i + 1, i, 0, i, pos), mark: i, practice: 60, abs: 30, paths: [0, 0, 0] }, 3),
  )
  const b = fight(s, true),
    quick = fight(s)
  assert.equal(b.win, quick.win)
  assert.deepEqual(b.stats, quick.stats)
  const events = (id, kind) => b.events.filter((e) => e.kind === kind && e.a === id).map((e) => e.t)
  assert.equal(events(1, '수호 결계')[0], formation(s)[0].prepareAt)
  assert(events(1, '수호 결계')[0] < events(1, '공격')[0])
  assert.equal(events(2, '왕의 종말')[0], events(2, '공격')[1])
  assert(events(2, '왕의 종말')[0] < events(3, '대재앙')[0])
})
