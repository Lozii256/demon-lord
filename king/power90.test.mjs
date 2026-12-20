import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from './run.mjs'
import { dress, myth } from './roster.mjs'
import { limits } from './gate.mjs'
import { undead, tiers } from '../campaign.mjs'
import { formation, fight } from '../battle.mjs'

// Benchmark the same promotion point against a single foe and a cluster.
// The index combines starting HP and actual sustained DPS. It is not a win
// probability and deliberately does not score healing, control, or resurrection.
const measurements = new Map()
function measure(origin, job, grade, count) {
  const key = [origin, job, grade, count].join('/')
  if (measurements.has(key)) return measurements.get(key)
  const s = fresh(1907)
  const u = dress(undead(1, origin, grade, 2, 23), job)
  u.abs = u.lv === 1 ? 1 : limits[grade][u.lv - 2]
  s.army = [u]
  s.enemy = [26, 16, 36].slice(0, count).map((pos, i) => ({
    id: 100 + i, k: 6, g: 0, lv: 1, pos, title: '훈련병', pressure: [100000, 1],
  }))
  const actor = formation(s)[0]
  const result = fight(s)
  const output = result.stats[0].damage / result.time
  assert(Number.isFinite(output) && output > 0)
  const score = Math.sqrt(actor.max * output)
  measurements.set(key, score)
  return score
}
test('matched promotion and role benchmarks across five grades', () => {
  for (const [star, jobs] of [[1, [0]], [2, [1, 2]], [3, [3, 4, 5, 6]]]) {
    const indices = tiers.slice(0, 5).map((_, grade) => {
      const observations = []
      for (const origin of grade === 4 ? myth : [0, 1, 2, 3, 4]) {
        for (const job of grade === 4 ? [[0, 1, 3][star - 1]] : jobs) {
          // Named myths use their fixed roles: swordsman, caster, defender.
          const baseJob = grade === 4 ? {0: [0, 1, 4], 2: [0, 2, 5], 4: [0, 2, 5]}[origin][star-1] : job
          const baseOrigin = grade === 4 && origin === 2 && star > 1 ? 0 : origin
          for (const count of [1, 3]) {
            observations.push(measure(origin, job, grade, count) / measure(baseOrigin, baseJob, 0, count))
          }
        }
      }
      return Math.round(100 * observations.reduce((sum, v) => sum + v, 0) / observations.length)
    })
    console.log(star + '★', indices)
    for (const [g, target] of [100, 115, 135, 170, 230].entries()) {
      assert(Math.abs(indices[g] - target) <= target * 0.05, tiers[g] + ' ' + star + '★ index ' + indices[g])
    }
  }
})
