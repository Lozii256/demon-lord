// Measure only the summon economy. Guarantee each win and spend all MP.
// Include gate artifacts and their procs, exclude shop, node, event and boss loot.
import { fresh, rewardMP, limit } from './run.mjs'
import { drawCost, rollGate } from './gate.mjs'
export function survey(policy, runs = 1000, start = 7001) {
  let draws = 0, legendary = 0, mythical = 0, noMyth = 0, multipleMyths = 0
  const first = []
  for (let seed = start; seed < start + runs; seed++) {
    const s = fresh(seed, null, 0, 'normal')
    let firstLegend = null
    for (; s.r <= limit(s); s.r++) {
      s.gate = 0
      s.attempted = false
      s.refunds = 0
      while (s.mp >= drawCost(s)) {
        if (!rollGate(s, s.gate === 3 ? policy : undefined)) throw Error('Invalid draw')
        s.offer = s.twin = undefined
      }
      if (s.found[3]) firstLegend ??= s.r
      s.mp += rewardMP(s, true)
    }
    if (firstLegend) first.push(firstLegend)
    draws += s.draw
    legendary += s.found[3]
    mythical += s.found[4]
    if (!s.found[4]) noMyth++
    if (s.found[4] >= 2) multipleMyths++
  }
  const arrivals = first.sort((a, b) => a - b)
  return { policy, runs, start, draws: draws / runs, legendary: legendary / runs, mythical: mythical / runs,
    legendRuns: first.length / runs, mythRuns: (runs - noMyth) / runs, noMyth: noMyth / runs, multipleMyths: multipleMyths / runs,
    firstLegendMedianIfFound: arrivals[Math.floor(arrivals.length / 2)] ?? null }
}
if (process.argv[1]?.endsWith('/measure-gates90.mjs'))
  for (const policy of ['safe', 'deep']) console.log(survey(policy, Number(process.argv[2] || 1000)))
