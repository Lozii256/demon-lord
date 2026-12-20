// Compare real thresholds, never raw headcount or a combat power estimate.
import { tier, elements } from '../campaign.mjs'
import { families } from './roster.mjs'
import { planMarks } from './imprint.mjs'
import { kinship, limits } from './gate.mjs'
import * as M from './mastery.mjs'
import * as R from './run.mjs'

export function connections(army, card, out) {
  const changes = []
  for (const [key, labels] of [
    ['origin', families],
    ['el', elements],
  ]) {
    for (const value of new Set([card[key], out?.[key]])) {
      if (value == null) continue
      const before = army.filter((u) => u[key] === value).length
      const after = before + Number(card[key] === value) - Number(out?.[key] === value)
      if (tier(before) === tier(after)) continue
      changes.push({
        key,
        value,
        name: labels[value],
        before,
        after,
        up: after > before,
        level: tier(after),
        bond: key === 'origin' ? kinship(after) : 0,
      })
    }
  }
  return changes.sort((a, b) => Number(b.up) - Number(a.up))
}

export function placements(s, card) {
  const free = R.free(s)
  const options = free ? [null] : s.army.filter(R.fodder)
  return (
    options
      .map((out) => {
        const changes = connections(s.army, card, out)
        const gains = changes.filter((x) => x.up).length
        return {
          out,
          changes,
          gains,
          losses: changes.length - gains,
          next: out ? R.swapPreview(s, 0, out.id, 0, false) : card,
        }
      })
      // This shortcut never suggests sacrificing a higher grade, losing stars
      // or wiping specialization. All legal manual swaps stay available.
      .filter(
        ({ out, next }) =>
          next &&
          (!out ||
            (out.g <= card.g && !M.rank(out) && (out.lv === 1 || next.abs >= limits[card.g][out.lv - 2]))),
      )
      .sort(
        (a, b) =>
          a.losses - b.losses ||
          b.gains - a.gains ||
          a.out.lv - b.out.lv ||
          a.out.g - b.out.g ||
          a.out.abs - b.out.abs ||
          a.out.id - b.out.id,
      )
  )
}

export function runeFor(u, next, material) {
  return u.lv < 3 && next?.abs >= limits[u.g][1] ? material.el : undefined
}
export function growthOptions(s, card) {
  const rows = s.army.map((u) => {
    const next = R.estimate(s, u.id, card.id, false)
    const mark = planMarks(u, card.mark)
    const ratio = u.lv === 3 ? (u.practice || 0) / M.target(s, u) : u.abs / R.goal(u)
    return {
      u,
      next,
      mark,
      affinity: R.trainingGain(s, card, u),
      ratio,
      ready: !!next && R.progressReady(s, next),
    }
  })
  const grow = rows
    .filter((r) => r.next)
    .sort(
      (a, b) =>
        Number(b.ready) - Number(a.ready) ||
        Number(b.affinity.match) - Number(a.affinity.match) ||
        Number(b.affinity.same) - Number(a.affinity.same) ||
        a.u.lv - b.u.lv ||
        a.ratio - b.ratio ||
        a.u.id - b.u.id,
    )[0]
  const stack = rows
    .filter((r) => r.mark.changed && r.mark.count >= 2)
    .sort(
      (a, b) =>
        b.mark.count - a.mark.count || Number(a.mark.removed != null) - Number(b.mark.removed != null),
    )[0]
  return { grow, stack }
}
