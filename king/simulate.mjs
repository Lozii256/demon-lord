import { slots, sockets } from './imprint.mjs'
import * as R from './run.mjs'
import { eligible, rank } from './mastery.mjs'
import { drawCost, goal } from './gate.mjs'
import { counts } from '../campaign.mjs'
// Test policy only. Reserve a rare+ card otherwise destined for feeding when
// a new deployment slot is within the next victory reward plus five stones.
export function saveForSlot(s, kind) {
  if (s.held || kind !== 'feed' || s.offer[0].g < 2 || s.r >= R.limit(s)) return false
  const slot = R.nodes[R.slotLimit(s) - 4]
  return !!slot && slot.cost <= s.stones + R.stoneReward(s, true) + 5
}
export const styles = ['summon', 'focus', 'even', 'shop', 'synergy']
export function plan(s, style) {
  if (style === 'bloodGuard') style = 'blood'
  if (style === 'preserve') style = 'even'
  const c = counts(s),
    leader = c.indexOf(Math.max(...c))
  const i = 0
  let grow = s.army.filter((u) => u.lv < 3)
  const study = s.army.filter((u) => u.lv === 3 && eligible(u))
  if (
    !grow.length ||
    (style === 'focus' &&
      s.army.filter((u) => u.lv >= 2).length === s.army.length &&
      study.length &&
      !s.army.some((u) => rank(u) === 3))
  )
    grow = study
  if (grow[0]?.lv === 3) grow.sort((a, b) => (b.practice || 0) - (a.practice || 0) || a.id - b.id)
  // A player designating one archer for priority reinforcement from wave one.
  if (style === 'lead' && !s.army.some((u) => rank(u) === 3)) {
    const selected = s.army.find((u) => u.origin === 1) || s.army[0]
    grow = [selected]
  }
  const weakest = s.army
    .filter(
      (u) =>
        R.fodder(u) &&
        (style !== 'summon' ||
          u.origin === s.offer[i].origin ||
          (u.origin !== 2 && u.origin !== 0 && u.origin !== 4) ||
          s.army.some((x) => x !== u && x.origin === u.origin)),
    )
    .sort((a, b) => a.g - b.g || a.abs - b.abs)[0]
  let target =
    grow[0]?.lv === 3 && style !== 'even'
      ? grow[0]
      : grow[0]?.lv === 3
        ? grow.at(-1)
        : style === 'focus'
          ? grow[0]
          : style === 'even'
            ? grow.sort((a, b) => a.lv - b.lv || a.abs / goal(a) - b.abs / goal(b))[0]
            : grow[(s.seed + s.draw) % grow.length]
  const preference = {
    guard: [
      [5, 15, 17, 19, 24, 21],
      [0, 4],
    ],
    blood: [
      [10, 18, 6, 0, 20],
      [3, 4],
    ],
    arcane: [
      [25, 26, 12, 9, 22],
      [1, 2],
    ],
  }[style]
  if (preference && grow.length) {
    const [marks, family] = preference
    const fit = (u) => family.includes(u.origin)
    const score = (u) =>
      (fit(u) && marks.includes(s.offer[i].mark) ? 5 : 0) -
      (fit(u) && slots(u).some((m) => marks.includes(m)) && u.g === 0 ? 2 : 0) -
      u.lv +
      Number(fit(u)) * 0.5
    target = [...grow].sort((a, b) => score(b) - score(a) || a.abs - b.abs)[0]
  }
  return {
    i,
    target,
    swap:
      weakest &&
      ((style === 'blood' &&
        s.offer[i].origin === 3 &&
        !s.army.some((u) => u.origin === 3) &&
        weakest.lv === 1) ||
        (style === 'summon' && s.offer[i].g >= Math.max(2, weakest.g + 2)) ||
        (style === 'synergy' && s.offer[i].el === leader && weakest.el !== leader && weakest.lv === 1) ||
        (s.offer[i].g >= 3 && weakest.g === 0 && weakest.lv < 3))
        ? weakest
        : null,
  }
}
export function path(s, a, style) {
  if (style === 'bloodGuard') style = a.origin === 4 ? 'guard' : 'blood'
  if (a.lv === 3 && ['guard', 'blood', 'arcane'].includes(style))
    return Number(style === 'arcane' || (style === 'guard' && rank(a) === 2))
  if (a.g !== 4 && style === 'arcane' && a.origin === 1 && a.lv === 1) return 1
  if (a.g !== 4 && style === 'blood' && a.origin === 4) return a.lv === 1 ? 0 : 1
  if (a.lv === 3) return (a.id + rank(a) + s.seed) % 2
  if (a.g === 4) return 0
  return (a.lv === 1 ? [0, 0, 1, 1, 1] : [0, 0, 0, 1, 1])[a.origin]
}
export function pickReward(s, style) {
  if (style === 'bloodGuard') style = 'blood'
  if (style === 'preserve') style = 'even'
  const order = {
    guard: ['standard', 'specter', 'resolve', 'revenge', 'scale', 'heart', 'banner', 'twins'],
    blood: ['communion', 'resolve', 'chaos', 'blood', 'chalice', 'heart', 'fury'],
    arcane: ['chaos', 'duet', 'wellspring', 'haste', 'flame', 'prism', 'spark'],
    summon: ['standard', 'wellspring', 'chaos', 'specter', 'common', 'haste', 'contract', 'purse', 'mirror'],
    synergy: ['duet', 'communion', 'chaos', 'prism', 'twins', 'pure', 'blood'],
    shop: ['specter', 'resolve', 'standard', 'heart', 'banner', 'return', 'revenge', 'scale'],
    focus: ['communion', 'wellspring', 'standard', 'spark', 'textbook', 'haste', 'mirror'],
    even: ['standard', 'chaos', 'wellspring', 'common', 'banner', 'prism', 'spark'],
  }[style] || ['chaos', 'haste', 'blood']
  const draft = s.history.at(-1).draft
  const id = order.find((id) => draft.includes(id))
  return Math.max(0, draft.indexOf(id))
}
export function settleDecisions(s, style) {
  const b = s.history.at(-1)
  if (b.draft) R.chooseRelic(s, pickReward(s, style))
  if (b.story) R.answer(s, Number(style === 'shop' || style === 'synergy'))
}
export function simulate(
  seed,
  style = 'summon',
  capacity = 4,
  observe = () => {},
  difficulty = 'normal',
  expand = false,
  bank = 0,
  training = 0,
  hooks = {},
) {
  // Existing tools pass booleans for no nodes or full progression.
  const cap = capacity === true ? 8 : capacity === false ? 4 : capacity
  if (!Number.isInteger(cap) || cap < 4 || cap > 8) throw Error('Expected capacity 4–8')
  const nodes = [...R.nodes.slice(0, cap - 4), ...R.trainingNodes.slice(0, training)].map((n) => n.id)
  const s = R.fresh(seed, { nodes, stones: bank }, 0, difficulty)
  s.swaps = 0
  while (s.phase === 'prep') {
    if (style === 'shop' && [3, 7, 12].includes(s.r)) {
      const order = ['bell', 'feather', 'salve', 'lantern', 'wick', 'needle', 'charm', 'boots', 'stone']
      const id = order.find((k) => s.shop.includes(k))
      if (id) R.equip(s, s.shop.indexOf(id))
    }
    if (expand) while (R.slotLimit(s) < 8 && R.learn(s, R.slotLimit(s) - 4)) {}
    hooks.prepare?.(s)
    const startDraw = s.draw
    while (
      s.offer ||
      ((style !== 'casual' || s.draw - startDraw < 2) &&
        style !== 'idle' &&
        s.mp >= drawCost(s) &&
        (R.free(s) || s.army.some(eligible)))
    ) {
      const mode = s.gate === 3 ? (style === 'summon' || style === 'synergy' ? 'deep' : 'safe') : undefined
      if (!s.offer && !R.draw(s, mode)) throw Error('draw')
      if (!s.offer) continue
      const { i, target, swap } = plan(s, style)
      const kind = R.free(s) ? 'recruit' : !target ? 'dismiss' : swap ? 'swap' : 'feed'
      if (hooks.keep?.(s, kind)) {
        if (!R.reserve(s)) throw Error('reserve')
        continue
      }
      hooks.card?.(s, kind, target)
      if (!R.free(s) && !target) {
        R.dismissOffer(s)
        continue
      }
      if (R.free(s)) R.recruit(s, i)
      else if (swap) {
        if (!R.replace(s, i, swap.id, 0, style !== 'preserve')) throw Error('swap')
        s.swaps++
      } else if (!R.feed(s, target.id, s.offer[i].id, style !== 'preserve')) throw Error('feed')
      while (s.pending) {
        const a = R.get(s, s.pending)
        if (!R.evolve(s, path(s, a, style))) throw Error('evolve')
      }
    }
    observe(s)
    const combat = R.start(s, false)
    if (!R.settle(s, combat)) throw Error('battle')
    hooks.result?.(combat)
    settleDecisions(s, style)
    if (R.next(s)) {
      for (const a of s.army)
        while (R.progressReady(s, a)) {
          s.pending = a.id
          if (!R.evolve(s, path(s, a, style))) throw Error('practice')
        }
    } else if (s.phase !== 'end') throw Error('blocked')
  }
  return s
}
if (process.argv[1]?.endsWith('/simulate.mjs')) {
  const [n = '100', style = 'summon', from = '1', meta = 'off', difficulty = 'normal'] = process.argv.slice(2)
  const cap = meta === 'on' ? 8 : meta === 'off' ? 4 : Number(meta)
  const rounds = {},
    first = [],
    elite = { legend: [0, 0], myth: [0, 0], neither: [0, 0] }
  let clears = 0,
    swaps = 0,
    draws = 0,
    misses = 0,
    itemDraws = 0,
    artifacts = 0,
    stones = 0,
    found = [0, 0, 0, 0, 0]
  for (let seed = +from; seed < +from + +n; seed++) {
    const s = simulate(
      seed,
      style,
      cap,
      (s) => {
        const z = (rounds[s.r] ??= {
          runs: 0,
          won: 0,
          stars: [0, 0, 0],
          allMax: 0,
          draws: 0,
          capacity: 0,
          filled: 0,
          double: 0,
        })
        z.runs++
        z.draws += s.draw
        for (const a of s.army) {
          z.stars[a.lv - 1]++
          const active = slots(a)
          z.capacity += a.g + 1
          z.filled += active.length
          if (sockets(a).some((r) => r.level > 1)) z.double++
        }
        if (s.army.length === s.level && s.army.every((a) => a.lv === 3)) z.allMax++
      },
      difficulty,
    )
    for (const b of s.history) if (b.win) rounds[b.r].won++
    const win = Number(s.r === R.limit(s) && s.history.at(-1).win)
    if (win && first.length < 10) first.push(seed)
    const group =
      elite[s.army.some((a) => a.g === 4) ? 'myth' : s.army.some((a) => a.g === 3) ? 'legend' : 'neither']
    group[0]++
    group[1] += win
    clears += win
    swaps += s.swaps
    draws += s.draw
    misses += s.misses
    itemDraws += s.itemDraws
    artifacts += s.artifacts.length
    stones += s.stones
    s.found.forEach((n, i) => (found[i] += n))
  }
  console.log(
    JSON.stringify({
      style,
      n: +n,
      from: +from,
      meta,
      difficulty,
      clears,
      first,
      swaps,
      draws,
      misses,
      itemDraws,
      artifacts,
      stones,
      found,
      elite,
      rounds,
    }),
  )
}
