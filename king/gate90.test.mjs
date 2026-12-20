import test from 'node:test'
import assert from 'node:assert/strict'
import { odds, rates, result } from './gate.mjs'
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
        if (index !== 3) assert.equal(result(opening, 9999), 4)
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
        if (index !== 3) assert.ok(prev[5] > opening[5] && prev[6] > opening[6])
      }
    }
  }
})

test('Normal 60-wave summon budget meets elite targets for both resonance choices', () => {
  for (const policy of ['safe', 'deep']) {
    const x = survey(policy, 250)
    assert.ok(x.legendary >= 3 && x.legendary <= 5, JSON.stringify(x))
    assert.ok(x.mythical >= 0.5 && x.mythical <= 1, JSON.stringify(x))
    assert.ok(x.noMyth > 0 && x.multipleMyths > 0, JSON.stringify(x))
  }
})
