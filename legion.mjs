import { start, unit, rng, field, move, advance, skills, gifts, names } from './game.mjs'
import { emptyCell, blessings, spent } from './necro.mjs'
export { emptyCell, blessings, spent }
export const tiers = ['일반', '고급', '희귀', '전설', '신화']
export const colors = ['#e0e6f3', '#63bcff', '#ce98ff', '#ffb151', '#ff6374']
export const thresholds = [
  [5, 12],
  [7, 16],
  [10, 22],
  [15, 32],
  [22, 45],
]
export const scale = [1, 1.25, 1.55, 1.95, 2.5]
export const elements = ['화염', '냉기', '독', '혈기', '암흑']
export const hues = ['#ff965e', '#84deff', '#b6e56f', '#ff7388', '#c29bff']
export const bonuses = [
  ['공격력 +10%', '평타로 3초 화상', '불타는 적 사망 시 폭발'],
  ['평타로 2초간 이동 둔화 10%', '매 5타 빙결 · 보스 지속시간 절반', '해빙 시 주변 폭발'],
  ['평타로 4초 중독', '최대 5중첩', '중독된 적 사망 시 주변 전염'],
  ['피해의 5% 흡혈', '흡혈 15%로 강화', '초과 흡혈을 보호막으로 전환'],
  ['치명타 확률 +10%', '치명타 배율 150% → 200%', '체력 15% 이하 처형 · 보스 3%'],
]
export const counts = (s) => elements.map((_, i) => field(s).filter((x) => !x.owner && x.el === i).length)
export const tier = (n) => Math.min(6, 2 * Math.floor(n / 2))
export const titles = [
  ['해골 병사', '해골 검사', '해골 기사', '데스나이트', '흑기사 모르칸'],
  ['해골 궁수', '해골 사수', '그림자 궁수', '데스아처', '사신궁 에레시아'],
  ['해골 마법사', '해골 주술사', '리치', '아크리치', '불멸의 벨자르'],
  ['망령', '악령', '레이스', '리퍼', '영혼수확자 네크라'],
  ['구울', '식인 구울', '시체 거인', '어보미네이션', '탐식왕 그라툼'],
]
export const roles = ['근접 전사', '원거리 사수', '마법 공격', '후열 암살', '전열 탱커']
export const lore = [
  '성문 앞에서 맹세한 수호자들. 죽음조차 그들의 보초를 끝내지 못했다.',
  '달빛이 들지 않는 지하에서도 심장 뛰는 소리로 과녁을 찾는다.',
  '잊힌 주문을 갈비뼈 안쪽에 새긴 망자의 기록관들.',
  '무덤을 갖지 못한 자들이 적의 그림자를 빌려 걷는다.',
  '전장의 잔해를 삼켜 잃어버린 육체를 되찾는다.',
]
export const innate = [
  ['검격', '2타 연속 베기', '3타 방패 기절', '3타 원형 검기', '3타 대검 · 군단 공격 +8%'],
  ['화살', '2타 이중 사격', '3타 직선 관통', '3타 유도 화살', '3타 전장 화살비'],
  ['영혼탄', '3타 소형 폭발', '3타 영혼 폭발', '3타 연쇄 저주', '3타 죽음의 의식 · 망령 소환'],
  ['영혼 베기', '회피 18%', '후열 순간이동', '처치 후 연속 도약', '처치 시 공격 +20%'],
  [
    '할퀴기',
    '처치 시 체력 30% 회복',
    '3타 광역 강타',
    '끌어당기기 · 초당 재생 2%',
    '3타 포식 · 처치 시 거대화',
  ],
]
export const paths = [
  ['수호병', '불멸의 방패', '도발 · 방어 +25', '도발 · 아군 보호막'],
  ['검투사', '학살의 검사', '연속 베기', '방어 관통 광역 베기'],
  ['전투병', '백골 지휘관', '피격 시 반격', '반격 · 아군 공격 +10%'],
  ['속사수', '폭풍 사수', '공격 간격 −18%', '간격 −30% · 추가 사격'],
  ['저격수', '사신의 눈', '사거리 +1 · 강타', '사거리 +2 · 방어 무시 저격'],
  ['관통 사수', '백골 포격수', '직선 관통', '관통 · 다중 화살'],
  ['폭격술사', '파멸의 별', '광역 폭격', '대형 폭격 · 기절'],
  ['소환술사', '망자의 왕', '첫 발동 시 망령 소환', '망령 둘 소환 · 재소환'],
  ['저주술사', '황혼의 예언자', '방어 −20', '광역 방어 −20 · 속박'],
  ['암살자', '그림자 칼날', '후열 도약 · 급습', '급습 · 빈사 적 추가 피해'],
  ['허상', '불멸의 악령', '회피 +15%', '회피 +25% · 빈사 무적'],
  ['영혼 사냥꾼', '영혼 수확자', '생명력 흡수', '흡혈 · 처치 시 공격 +12%'],
  ['재생체', '불사의 거인', '체력 +20% · 재생', '체력 +35% · 재생 강화'],
  ['포식자', '무덤의 아귀', '포식 · 처치 회복', '포식 · 처치 시 체력 성장'],
  ['돌격병', '시체 파쇄자', '돌진 · 기절', '돌진 · 광역 기절'],
]
export const skill = (u) =>
  u.origin == null
    ? skills[u.k]
    : innate[u.origin][u.g] +
      (u.gift >= 12 ? ' · ' + gifts[u.gift] : '') +
      (u.blessing ? ' · ' + blessings[u.blessing - 12] : '')
export const goal = (u) => (u?.origin != null ? thresholds[u.g][u.lv - 1] : undefined)
export const readyJob = (u) => !!goal(u) && u.abs >= goal(u)
const weights = [650, 250, 80, 18, 2]
export const odds = tiers.map((t, i) => t + ' ' + weights[i] / 10 + '%').join(' · ')
export const prices = [12, 20, 35, 60],
  refreshCost = 5
export const tree = [
  ['철벽', '근접 체력 +24%', '아군 방어 +18', '근접 흡혈 +12%'],
  ['파괴', '원거리 공격 +20%', '아군 공격 +12%', '원거리 공격 간격 −9%'],
  ['탐식', '흡수 LV +1', '제물의 누적 LV 100% 이전', '3성 체력·공격 +14%'],
]
export function undead(id, origin, g, el, pos = -1) {
  return {
    ...unit(id, [0, 1, 10, 3, 8][origin], g, pos),
    origin,
    el,
    title: titles[origin][g],
    abs: 1,
    line: null,
  }
}
function discover(s, u, add = false, win = false) {
  if (u.origin == null) return
  const entry = (s.book.units[u.origin * 5 + u.g] ??= { n: 0, lv: 0, stars: 0, els: [], wins: 0 })
  entry.n += Number(add)
  entry.lv = Math.max(u.abs, entry.lv)
  entry.stars = Math.max(u.lv, entry.stars)
  if (!entry.els.includes(u.el)) entry.els.push(u.el)
  entry.wins += Number(win)
  if (u.line != null && !s.book.paths.includes(u.line)) s.book.paths.push(u.line)
}
export function fresh(seed, meta) {
  const s = start(seed),
    roll = rng(seed, 0, 45)
  delete s.souls
  Object.assign(s, {
    version: 5,
    mp: 30,
    gold: 20,
    draw: 0,
    rolls: 0,
    shop: [],
    nodes: meta?.nodes.slice() || [0, 0, 0],
    points: meta?.points || 0,
    book: structuredClone(meta?.book || { units: {}, paths: [], bosses: [] }),
    army: [undead(1, 0, 0, roll(5), 23), undead(2, 1, 0, roll(5), 21)],
  })
  for (const u of s.army) {
    u.nodes = s.nodes
    discover(s, u, true)
  }
  restock(s)
  return s
}
export const full = (s) => s.army.length >= s.level + 4
function join(s, u) {
  u.id = s.next++
  if (s.next === 100) s.next = 1000
  u.nodes = s.nodes
  s.army.push(u)
  if (field(s).length < s.level) move(s, u.id, emptyCell(s, u))
  discover(s, u, true)
  return u
}
export function offer(s) {
  if (s.phase !== 'prep' || s.mp < 10 || full(s)) return
  const roll = rng(s.seed, ++s.draw, 44),
    pool = [0, 1, 2, 3, 4]
  s.offer = Array.from({ length: 3 }, () => {
    const origin = pool.splice(roll(pool.length), 1)[0]
    let n = roll(1000)
    return {
      ...undead(
        s.next,
        origin,
        weights.findIndex((w) => (n -= w) < 0),
        roll(5),
      ),
      nodes: s.nodes,
    }
  })
  s.mp -= 10
  s.phase = 'pick'
  return s.offer
}
export function choose(s, i) {
  if (s.phase !== 'pick' || !Number.isInteger(i) || !s.offer[i]) return
  const x = s.offer[i]
  delete s.offer
  s.phase = 'prep'
  return join(s, x)
}
function restock(s) {
  const roll = rng(s.seed, ++s.rolls, 83)
  s.shop = Array.from({ length: 4 }, (_, i) => {
    if (s.shop[i]?.locked) return s.shop[i]
    const n = roll(100)
    const g = n < 50 ? 0 : n < 80 ? 1 : n < 96 ? 2 : 3
    return { ...undead(-1 - i, roll(5), g, roll(5)), locked: false, price: prices[g], nodes: s.nodes }
  })
}
export function lock(s, i) {
  if (s.phase !== 'prep' || !Number.isInteger(i) || !s.shop[i]) return
  s.shop[i].locked = !s.shop[i].locked
  return true
}
export function refresh(s) {
  if (s.phase !== 'prep' || s.gold < refreshCost || s.shop.every((x) => x?.locked)) return
  s.gold -= refreshCost
  restock(s)
  return true
}
export function buy(s, i) {
  const item = s.shop[i]
  if (s.phase !== 'prep' || full(s) || !Number.isInteger(i) || !item || item.price > s.gold) return
  s.gold -= item.price
  s.shop[i] = null
  const { price, locked, ...u } = item
  return join(s, u)
}
export const gain = (b) =>
  [2, 4, 8, 14, 24][b.g] + Number(b.nodes?.[2] >= 1) + Math.floor((b.abs - 1) * (b.nodes?.[2] >= 2 ? 1 : 0.8))
export function preview(a, b) {
  if (a?.origin == null || b?.origin == null || a.id === b.id) return
  return { ...a, abs: a.abs + gain(b), pos: a.pos < 0 ? b.pos : a.pos }
}
export function absorb(s, id, donor) {
  if (s.phase !== 'prep') return
  const get = (i) => s.army.find((x) => x.id === i)
  const u = preview(get(id), get(donor))
  if (!u) return
  s.army = s.army.filter((x) => x.id !== donor).map((x) => (x.id === id ? u : x))
  discover(s, u)
  return u
}
export function jobs(u) {
  if (u?.origin == null || u.lv === 3) return []
  return u.lv === 2 ? [u.line] : [0, 1, 2].map((i) => u.origin * 3 + i)
}
export function future(u, i) {
  if (jobs(u).includes(i)) return { ...u, line: i, lv: u.lv + 1 }
}
export function promote(s, id, i) {
  const u = s.army.find((x) => x.id === id)
  if (s.phase !== 'prep' || !readyJob(u) || !jobs(u).includes(i)) return
  Object.assign(u, future(u, i))
  discover(s, u)
  return u
}
export function bossResult(s, mode, id) {
  const k = s.bossSoul
  if (s.phase !== 'prep' || ![12, 13, 14].includes(k)) return
  if (mode === 'revive')
    return s.army.length < s.level + 4 ? { ...unit(s.next, k, 5, -1), title: '사령 ' + names[k] } : undefined
  const x = s.army.find((u) => u.id === id && u.origin != null)
  if (!x) return
  if (mode === 'gift') return { ...x, gift: k }
  if (mode === 'evolve') return { ...x, blessing: k, abs: Math.max(x.abs, goal(x) || 0) }
}
export function claim(s, mode, id) {
  const x = bossResult(s, mode, id)
  if (!x) return
  delete s.bossSoul
  if (mode === 'revive') return join(s, x)
  s.army = s.army.map((u) => (u.id === id ? x : u))
  discover(s, x)
  return x
}
export function finish(s, b) {
  if (s.phase !== 'battle' || s.r !== b.r) return
  const dead = s.enemy.filter((x) => b.kills.includes(x.id))
  const boss = dead.find((x) => x.k >= 12)
  if (s.r === 10 && boss && b.win) s.bossSoul = boss.k
  if (boss && !s.book.bosses.includes(s.r)) s.book.bosses.push(s.r)
  const mp = dead.filter((x) => x.k < 12).length * 2 + (b.win ? 10 : 5) + (boss ? 20 : 0)
  const gold = (b.win ? 6 : 4) + (boss ? 12 : 0)
  s.gold += gold
  s.mp += mp
  if (!b.win && s.r % 5) s.life--
  const over = s.r === 40 || !s.life || (!b.win && s.r % 5 === 0)
  const reward = Math.min(5 - s.points, Number((b.win && s.r % 5 === 0) || (over && s.r <= 5)))
  s.points += reward
  if (s.r === 40 && b.win) for (const x of field(s)) discover(s, x, false, true)
  s.history.push({ r: s.r, reward, win: b.win, mp, gold, kills: dead.length, stats: b.stats, time: b.time })
  s.phase = over ? 'end' : 'result'
}
export function next(s) {
  if (!advance(s)) return
  restock(s)
  for (const u of s.army.filter((x) => x.pos < 0)) {
    if (field(s).length >= s.level) break
    move(s, u.id, emptyCell(s, u))
  }
  const boss = s.enemy.find((u) => u.k >= 12)
  if (boss) {
    boss.k = [null, 13, 12, 14, 12][s.r / 10]
    if (s.r === 40) {
      boss.lord = true
      boss.title = '죽음의 군주'
    }
  }
  if (s.r >= 6) {
    const r = s.r
    const scale =
      r <= 10 ? 151 + (r - 6) * 6 : r <= 15 ? 169 + (r - 11) * 6 : 191 + Math.floor((r - 16) * 6.2)
    for (const u of s.enemy) if (u.k < 12) u.pressure = [scale, scale - 18]
  }
  return true
}
export function invest(s, i) {
  if (
    s.phase !== 'end' &&
    !(s.phase === 'prep' && s.r === 1 && !s.draw && s.army.length === 2 && s.next === 3)
  )
    return false
  if (i === 3) s.nodes.fill(0)
  else if (Number.isInteger(i) && spent(s) < s.points && s.nodes[i] < 3) s.nodes[i]++
  else return false
  for (const u of [...s.army, ...s.shop]) if (u) u.nodes = s.nodes
  return true
}
