import { cap, field, rng, unit, wave } from './game.mjs'
import {
  undead,
  thresholds,
  emptyCell,
  counts,
  tier,
  elements,
  paths as oldPaths,
  bonuses as oldBonuses,
  innate as oldInnate,
} from './legion.mjs'
export { cap, field, counts, tier, elements, thresholds, undead }
export { colors, hues, odds, tiers, titles, roles, lore, goal } from './legion.mjs'
export const runes = [
  '4타마다 주변에 공격력 60% 폭발',
  '5타마다 0.6초 빙결 · 보스 방어 −10% 2초',
  '3초간 초당 공격력 10% 중독 · 재적중 시 갱신',
  '직접 피해 5% 회복',
  'HP 30% 이하 적에게 직접 피해 +20%',
]
export const bonuses = oldBonuses.map((x) => x.slice())
bonuses[1][1] = '5타마다 빙결 · 보스 방어 −10% 2초'
bonuses[4][2] = 'HP 15% 이하 처형 · 보스는 추가 피해'
bonuses[3][2] = '초과 흡혈 → 보호막 (최대 HP 20%)'
export const exceptions = [
  '화상 5회마다 120% 폭발',
  '방어 약화 종료 시 폭발',
  '5중첩 후 추가 중독마다 40% 피해 · 초당 2회',
  '지속 피해와 반격은 흡혈 제외',
  '15% 이하 초당 최대 1회 · 보스 HP 0.5%와 공격력 150% 중 작은 값',
]
export const innate = oldInnate.map((x) => x.slice())
innate[2][4] = '3타 죽음의 의식 · 해골 소환'
export const paths = [
  ['주변 도발 · 방어 +25', '방패 강타로 주변 아군 보호막'],
  ['단일 연속 베기', '마지막 검기가 전열 관통'],
  ['정면 피격 시 반격', '반격 후 주변 공격 +10%'],
  ['같은 표적에 연발', '남은 화살이 다음 적을 추적'],
  ['가장 먼 적 조준', '고위력 단발 저격 후 재장전'],
  ['직선 관통', '부채꼴 3방향 관통'],
  ['밀집 지점 폭발', '주변에 순차 폭격'],
  ['전열에 임시 해골 1기', '전열 양쪽에 수호 해골 · 최대 2기'],
  ['강한 적에게 약화 표식', '주변으로 표식 전파 · 받는 피해 증가'],
  ['후열 도약 · 기습', '기습 직후 원위치로 복귀'],
  ['회피 후 반격', '회피 지점에 대역 분신'],
  ['처치 시 다음 공격 강화', '다음 적에게 즉시 도약 · 연속 3회'],
  ['저체력 재생', '잃은 체력에 비례해 재생'],
  ['처치 시 거대화 · 체력 증가', '포식한 수만큼 강타 범위 증가 · 최대 3회'],
  ['돌진해 첫 적 저지', '진로의 적을 밀어 집결'],
].map((pair, i) => [...oldPaths[i].slice(0, 2), ...pair])
export const traits = [
  [5, '뼈의 계약', '첫 소환에서 한 장의 계열 지정'],
  [10, '밀거래', '첫 상점 수동 갱신 무료'],
  [20, '운명의 손', '한 판에 한 번 후보 한 장 교체'],
  [30, '예지', '계승 확정 전 모의 전투 1회'],
  [40, '군주의 잔영', '전투마다 첫 아군 사망 시 잔영 5초'],
]
export const bosses = {
  13: [
    '거미 여왕',
    2,
    '속박 · 새끼 거미 최대 2기',
    '5타마다 거미줄 속박',
    '구울',
    '포식 거미',
    '거미줄로 묶고 물어서 회복',
  ],
  12: [
    '오우거 왕',
    3,
    '전열 지면 강타',
    '6타마다 전방 충격파',
    '해골 기사',
    '파괴의 군주',
    '방패 강타로 방어 파괴',
  ],
  14: [
    '고대 드래곤',
    0,
    '부채꼴 브레스',
    '5타마다 짧은 브레스',
    '리치',
    '용혈의 리치',
    '영혼 폭발이 화염 지대를 생성',
  ],
}
export const bossAt = (r) => [null, 13, 12, 14, 15][r / 10]
export const bench = (s) => s.army.filter((u) => u.pos < 0)
export const full = (s) => bench(s).length >= 6
export const get = (s, id) => s.army.find((x) => x.id === id)
// Rebuild only the active formation, using the same range-based rule as recruits.
export function arrange(s) {
  if (s.phase !== 'prep') return
  const party = field(s)
  for (const x of party) x.pos = -1
  for (const x of party) x.pos = emptyCell(s, x)
  return true
}
export function move(s, id, pos) {
  const a = get(s, id),
    b = s.army.find((x) => pos >= 0 && x.pos === pos)
  if (
    !a ||
    s.phase !== 'prep' ||
    !Number.isInteger(pos) ||
    pos < -1 ||
    pos >= 50 ||
    pos % 10 > 3 ||
    a.pos === pos
  )
    return false
  if (!b && ((a.pos < 0 && pos >= 0 && field(s).length >= s.level) || (pos < 0 && full(s)))) return false
  if (b) b.pos = a.pos
  a.pos = pos
  return true
}
export function swapEffects(s, id, pos) {
  const copy = { ...s, army: s.army.map((x) => ({ ...x })) }
  if (!move(copy, id, pos)) return
  return changedBonuses(s, copy)
}
function changedBonuses(before, after) {
  const c = counts(before)
  return counts(after).flatMap((v, i) =>
    tier(v) === tier(c[i])
      ? []
      : [
          elements[i] +
            ' ' +
            c[i] +
            ' → ' +
            v +
            '명 · ' +
            bonuses[i][Math.max(tier(v), tier(c[i])) / 2 - 1] +
            (v > c[i] ? ' 획득' : ' 상실'),
        ],
  )
}
function discover(s, u, event) {
  if (u.origin == null) return
  const entry = (s.book.units[u.origin * 5 + u.g] ??= {
    n: 0,
    lv: 0,
    stars: 0,
    els: [],
    wins: 0,
    paths: [],
  })
  if (!entry.els.includes(u.el)) entry.els.push(u.el)
  if (event === 'seen') return
  if (event === 'join') {
    entry.n++
    entry.first ??= s.run + '회차 ' + s.r + 'R'
  }
  entry.lv = Math.max(entry.lv, u.abs)
  entry.stars = Math.max(entry.stars, u.lv)
  if (u.line != null) for (const a of [s.book.paths, entry.paths]) if (!a.includes(u.line)) a.push(u.line)
  if (event === 'win') entry.wins++
}
export const prices = [10, 20, 35, 80]
export const refreshCost = (s) => (s.trait === 10 && !s.used ? 0 : 5)
function stock(s) {
  const rand = rng(s.seed, ++s.rolls, 83)
  s.shop = Array.from({ length: 3 }, (_, i) => {
    if (s.shop[i]?.locked) return s.shop[i]
    const x = rand(100),
      grade = x < 50 ? 0 : x < 85 ? 1 : x < 98 ? 2 : 3
    return { ...undead(-1 - i, rand(5), grade, rand(5)), price: prices[grade] }
  })
}
export function refresh(s) {
  if (s.phase !== 'prep' || s.refreshes >= 2 || s.gold < refreshCost(s) || s.shop.every((x) => x?.locked))
    return
  s.gold -= refreshCost(s)
  if (s.trait === 10) s.used = true
  s.refreshes++
  stock(s)
  return true
}
export function lock(s, i) {
  if (s.phase !== 'prep' || !s.shop[i]) return
  s.shop[i].locked = !s.shop[i].locked
  return true
}
function join(s, u) {
  u.id = s.next++
  if (s.next === 100) s.next = 1000
  if (field(s).length < s.level) u.pos = emptyCell(s, u)
  s.army.push(u)
  discover(s, u, 'join')
  return u
}
export function buy(s, i) {
  const x = s.shop[i]
  if (s.phase !== 'prep' || !x || full(s) || s.gold < x.price) return
  s.shop[i] = null
  s.gold -= x.price
  s.metrics.purchases = (s.metrics.purchases || 0) + 1
  const { price, locked, ...u } = x
  return join(s, u)
}
function card(roll, i, origin) {
  const v = roll(1000)
  return undead(-10 - i, origin ?? roll(5), [650, 900, 980, 998].filter((n) => v >= n).length, roll(5))
}
export function offer(s, times = 1, origin) {
  if (s.phase !== 'prep' || s.offer || s.mp < 10 || ![1, 2, 3].includes(times)) return
  if (origin != null && !(s.trait === 5 && !s.draw && Number.isInteger(origin) && origin >= 0 && origin < 5))
    return
  const roll = rng(s.seed, ++s.draw, 44)
  s.offer = [0, 1, 2].map((i) => card(roll, i, i === 0 ? origin : null))
  s.left = Math.min(Math.floor(s.mp / 10), Math.max(1, Math.min(times, 3))) - 1
  s.mp -= 10
  if (full(s)) s.metrics.full++
  return s.offer
}
export function reroll(s, i) {
  if (s.phase !== 'prep' || s.trait !== 20 || s.used || !s.offer?.[i]) return
  s.used = true
  return (s.offer[i] = card(rng(s.seed, s.draw, 48), i))
}
function resolved(s, stop) {
  const left = s.left
  s.left = 0
  delete s.offer
  if (left && !stop) offer(s, left)
}
export function choose(s, i) {
  if (s.phase !== 'prep' || !s.offer?.[i] || (full(s) && field(s).length >= s.level)) return
  const u = join(s, s.offer[i])
  resolved(s, false)
  return u
}
export const food = (u) => u?.origin != null && !u.locked && !u.essence
export const grows = (u) => u?.origin != null && u.lv < 3
export const gain = (u) => [2, 4, 8, 14, 24][u.g] + Math.floor((u.abs - 1) * 0.8)
export function preview(a, b, path) {
  if (!grows(a) || !food(b) || a.id === b.id) return
  const abs = a.abs + gain(b),
    [second, third] = thresholds[a.g]
  const lv = abs >= third ? 3 : abs >= second ? 2 : 1
  const line =
    a.line ?? (lv > 1 && [0, 1, 2].includes(path - a.origin * 3) && Number.isInteger(path) ? path : null)
  return { ...a, abs, lv, line, rune: lv === 3 ? b.el : null, pos: a.pos < 0 ? b.pos : a.pos }
}
export function sacrificeEffects(s, a, b) {
  const grown = preview(a, b)
  if (!grown || b.pos < 0) return []
  const after = { army: s.army.filter((u) => u.id !== b.id).map((u) => (u.id === a.id ? grown : u)) }
  const n = field(s).length
  return [...(a.pos >= 0 ? [`출전 ${n} → ${n - 1}명`] : [a.title + ' 출전']), ...changedBonuses(s, after)]
}
// Validate the complete choice before charging or generating a recruit.
export function buyAndAbsorb(s, id, i, path) {
  const a = get(s, id)
  if (!a || a.pos < 0) return
  const result = preview(a, s.shop[i], path)
  if (!result || (result.lv > 1 && result.line == null)) return
  const donor = buy(s, i)
  if (donor) return absorb(s, id, donor.id, path)
}
export function absorb(s, id, donor, path) {
  if (s.phase !== 'prep') return
  const i = -10 - donor,
    a = get(s, id),
    b = donor < 0 ? s.offer?.[i] : get(s, donor),
    u = preview(a, b, path)
  if (!u || (u.lv > 1 && u.line == null)) return
  const stop = u.lv !== a.lv
  if (donor < 0) {
    discover(s, b, 'seen')
    resolved(s, stop)
  } else s.army = s.army.filter((x) => x !== b)
  Object.assign(a, u)
  discover(s, a)
  if (a.lv === 3) s.metrics.first3 ??= s.r
  return a
}
export function dismiss(s, id) {
  const x = get(s, id)
  if (s.phase !== 'prep' || !food(x) || x.pos >= 0) return
  s.army.splice(s.army.indexOf(x), 1)
  return true
}
export function bossResult(s, k, mode, id) {
  if (s.phase !== 'prep' || !s.souls.includes(k)) return
  const [title, el, , , base, special] = bosses[k]
  if (mode === 'revive')
    return full(s) ? undefined : { ...unit(s.next, k, 5, -1), title, el, essence: k, revived: true }
  const a = get(s, id)
  if (a?.origin == null || a.essence) return
  if (mode === 'gift') return { ...a, essence: k, gift: k }
  if (mode === 'evolve' && a.lv >= 2 && a.title === base) return { ...a, essence: k, form: k, title: special }
}
export function claim(s, k, mode, id) {
  const u = bossResult(s, k, mode, id)
  if (!u) return
  s.souls.splice(s.souls.indexOf(k), 1)
  if (mode === 'revive') return join(s, u)
  return Object.assign(get(s, id), u)
}
export function trial(s, k, id) {
  if (s.trait !== 30 || s.used || !field(s).some((u) => u.id === id)) return
  const copy = structuredClone(s)
  if (!claim(copy, k, 'gift', id)) return
  s.used = true
  return copy
}
// Provisional enemy budgets. Elite ranks spend part of the body count.
export function encounter(s) {
  const r = s.r,
    rand = rng(s.seed, r, 27)
  const list = wave(s),
    boss = list.find((u) => u.k >= 12)
  if (boss) {
    boss.k = r === 40 ? 12 : bossAt(r)
    boss.lord = r === 40
    boss.title = boss.lord ? '죽음의 군주' : bosses[boss.k][0]
    boss.power = [
      [0, 0],
      [3.4, 1.25],
      [4.3, 1.55],
      [6.25, 2.02],
      [11.75, 2.65],
    ][r / 10]
  }
  const mob = list.filter((x) => x !== boss)
  if (r <= 10 && mob.some((x) => x.k === 2)) for (const u of mob) if (u.k === 11) u.k = 0
  if (r >= 6 && rand(100) < (r >= 21 ? 46 : 22)) {
    mob[0].g = 3 + rand(2)
    mob.pop()
  }
  const strength =
    r <= 5
      ? [0, 37, 46, 55, 67, 74][r]
      : r <= 10
        ? 120 + (r - 6) * 7
        : r <= 16
          ? 158 + (r - 11) * 7
          : 195 + (r - 17) * 5.65
  for (const u of mob) u.pressure = [strength, strength * 0.86]
  return boss ? [...mob, boss] : mob
}
export function fresh(seed, previous, trait = 0) {
  const s = createRun(seed, previous, trait)
  s.gold = 10
  stock(s)
  return s
}
export function createRun(seed, previous, trait = 0) {
  const roll = rng(seed, 0, 3)
  const book = structuredClone(previous?.book || { units: {}, paths: [], bosses: [], unlocked: [] })
  const s = {
    version: 6,
    seed,
    book,
    run: (previous?.run || 0) + 1,
    trait: book.unlocked.includes(trait) ? trait : 0,
    used: false,
    r: 1,
    level: 2,
    phase: 'prep',
    life: 3,
    mp: 30,
    draw: 0,
    rolls: 0,
    refreshes: 0,
    shop: [],
    army: [],
    next: 1,
    souls: [],
    history: [],
    boss: 13,
    team: roll(3),
    candidate: [0, 6, 5, 1][roll(4)],
    metrics: { full: 0 },
  }
  s.enemy = encounter(s)
  return s
}
export function finish(s, b) {
  return settleRound(s, b, (dead, boss) => {
    const r = s.r
    const mp = dead.filter((x) => x.k < 12).length * 2 + (b.win ? 10 : r % 5 ? 5 : 0) + (boss ? 20 : 0)
    const gold = (b.win ? 8 : r % 5 ? 6 : 0) + (boss && b.win ? 12 : 0)
    s.gold += gold
    return { mp, gold }
  })
}
export function settleRound(s, b, payout, finishAt = 40) {
  if (s.phase !== 'battle' || s.r !== b.r) return
  const r = s.r,
    dead = s.enemy.filter((u) => b.kills.includes(u.id)),
    boss = dead.find((u) => u.k >= 12)
  if (boss && b.win) {
    if (!s.portal && r < finishAt) s.souls.push(boss.k)
    if (!s.book.bosses.includes(r)) s.book.bosses.push(r)
  }
  const useHearts = s.portal && s.diceMode && ['easy','normal'].includes(s.mode)
  const fatalGate = !useHearts && r % 5 === 0
  if (!b.win && !fatalGate) s.life--
  const over = r === finishAt || !s.life || (!b.win && fatalGate)
  const payment = payout(dead, boss)
  const { mp } = payment
  s.mp += mp
  const unlock = b.win && traits.some(([n]) => n === r) && !s.book.unlocked.includes(r)
  if (unlock) s.book.unlocked.push(r)
  if (r === finishAt && b.win) for (const u of field(s)) discover(s, u, 'win')
  s.history.push({
    r,
    ...payment,
    unlock,
    win: b.win,
    stats: b.stats,
    time: b.time,
    first: b.first,
    formation: field(s).map((u) => ({ id: u.id, title: u.title, pos: u.pos, el: u.el })),
    soul: !s.portal && boss && r < finishAt && b.win ? boss.k : null,
  })
  s.phase = over ? 'end' : 'result'
}
export function next(s) {
  if (!nextRound(s)) return
  stock(s)
  return true
}
export function nextRound(s, buildEncounter = encounter) {
  if (s.phase !== 'result') return
  s.r++
  s.level = cap(s.r)
  s.phase = 'prep'
  s.refreshes = 0
  for (const u of bench(s)) {
    if (field(s).length >= s.level) break
    move(s, u.id, emptyCell(s, u))
  }
  s.enemy = buildEncounter(s)
  return true
}
export { emptyCell }
