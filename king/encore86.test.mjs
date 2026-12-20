import test from 'node:test'
import assert from 'node:assert/strict'
import { cluster, focus } from './aim.mjs'
import { milestones } from './mastery.mjs'
import { contribution, samples } from './practice.mjs'
import { turningPoints } from './turning.mjs'
import { fresh, stage } from './run.mjs'
import { dress } from './roster.mjs'
import { fight } from '../battle.mjs'
import { undead } from '../campaign.mjs'

test('A fallen victim cannot receive the next aimed blow and ordinary attacks keep their reach', () => {
  const a = { x: 0, y: 0, range: 4 }
  const dead = { x: 1, y: 0, hp: 0 },
    weak = { x: 2, y: 0, hp: 10, max: 50 },
    strong = { x: 3, y: 1, hp: 40, max: 50 },
    boss = { x: 7, y: 1, hp: 1, max: 100, champion: 10 }
  const foes = [dead, weak, strong, boss]
  assert.equal(focus(a, dead, foes, '마력 창'), strong)
  assert.equal(focus(a, dead, foes, '심판'), weak)
  assert.equal(focus(a, dead, foes, '왕의 종말'), boss)
  assert.equal(focus(a, dead, [dead], '왕의 종말'), null)
  const ally = { ...strong, x: 3, y: 2 }
  assert.equal(cluster(a, weak, [weak, strong, ally, { ...ally, y: 2.5 }], '별똥비'), strong)
  assert.equal(cluster(a, weak, foes, '검격'), weak)
})
test('Practice only lists distinct past encounters and shortens only the easy thresholds', () => {
  const s = {
    r: 11,
    mode: 'easy',
    practiceEnemy: { r: 10 },
    practiceBoss: { r: 10 },
    practiceField: { r: 9 },
  }
  assert.deepEqual(
    samples(s).map((x) => x.r),
    [10, 9],
  )
  s.practiceField.r = 11
  assert.equal(samples(s).length, 1)
  assert.deepEqual(milestones(s), [14, 28, 40])
  s.nodes = ['manual']
  assert.deepEqual(milestones(s), [13, 25, 36])
  assert.deepEqual(milestones({ ...s, mode: 'normal' }), [14, 32, 54])
  assert.deepEqual(milestones({ mode: 'hard' }), [15, 35, 60])
})
test('Actual shield absorption does not exceed grants and recorded encounters preserve combat results', () => {
  const s = fresh(6050, {}, 0, 'hard')
  s.r = 60
  stage(s)
  s.army = [11, 21, 31, 41].map((pos, i) =>
    dress({ ...undead(i + 1, 0, 0, i, pos), mark: i, practice: 60, abs: 30, paths: [1, 1, 1] }, 3),
  )
  s.artifacts = ['standard', 'banner']
  const b = fight(s, true),
    clean = fight(s, false)
  assert.equal(b.win, clean.win)
  assert.deepEqual(b.stats, clean.stats)
  assert(b.events.some((e) => e.kind === '특화 방어'))
  for (const u of s.army) {
    const own = b.events.filter((e) => e.a === u.id && e.source === '철벽')
    const granted = own.find((e) => e.kind === '특화 보호').value
    const used = own.filter((e) => e.kind === '특화 방어').reduce((n, e) => n + e.value, 0)
    assert(used <= granted)
    assert.equal(contribution(own, u.id, '철벽'), '생성 ' + granted + ' · 실제 흡수 ' + used)
  }
})
test('A simultaneous wipe is one cause and one terminal entry with real boss health', () => {
  const army = [
      { id: 1, title: '가디언' },
      { id: 2, title: '스나이퍼' },
    ],
    boss = { id: -1, champion: 20, hp: 121, max: 200 }
  const events = army.flatMap((u) => [
    { t: 100, a: -1, b: u.id, kind: '피해', source: '왕관 절단' },
    { t: 100, a: -1, b: u.id, kind: '사망' },
  ])
  const m = turningPoints(army, [boss], { events, frames: [{ t: 100, units: [boss] }], win: false })
  assert.equal(m.at(-1).detail, '보스 잔여 체력 60.5%')
  assert.equal(m.filter((x) => x.name === '왕관 절단').length, 1)
  assert(m.some((x) => x.detail === '가디언 · 스나이퍼 전사'))
  assert(!m.some((x) => x.name === '최후의 생존자'))
})
test('Deferred mastery keeps old saves above the cap, with no wasted XP-only transfer', async () => {
  const R = await import('./run.mjs')
  const s = fresh(22, {}, 0, 'easy')
  const leader = dress({ ...s.army[0], origin: 0, abs: 40, practice: 54, paths: [1, 1] }, 3)
  s.army[0] = leader
  s.offer = [{ ...s.army[1], id: -1 }]
  const before = structuredClone(s)
  assert.equal(R.feed(s, leader.id, -1, false), false)
  assert.deepEqual(s, before)
  delete s.offer
  s.phase = 'battle'
  assert(R.settle(s, fight(s, true)))
  assert.equal(leader.practice, 54)
})
