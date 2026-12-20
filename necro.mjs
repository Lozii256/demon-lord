import { start, unit, field, move, advance, rng, stats, names, skills, gifts } from './game.mjs'
export const tiers = ['일반', '고급', '희귀', '전설', '신화']
export const colors = ['#e2e6fa', '#74f9aa', '#61c8ff', '#ffae53', '#ff657b']
export const base = ['해골 병사', '해골 궁수', '해골 마법사', '망령', '좀비']
export const thresholds = [
  [5, 12],
  [6, 14],
  [8, 18],
  [10, 20],
  [16, 28],
]
export const marks = ['뼈 갑옷', '연사', '불꽃', '흡혈', '재생']
export const effects = [
  '방어 +15',
  '4타마다 추가 화살',
  '4타마다 광역 화염',
  '평타 피해 15% 회복',
  '매초 체력 1% 회복',
]
export const blessings = ['매 3타 지진', '매 3타 거미줄', '매 3타 화염 폭발']
export const cost = 10
const weights = [650, 250, 80, 18, 2]
export const odds = tiers.map((t, i) => t + ' ' + weights[i] / 10 + '%').join(' · ')
const exp = [1, 2, 4, 7, 12]
export const lines = []
for (let a = 0; a < 5; a++) for (let b = a; b < 5; b++) lines.push([a, b])
export const paths = [
  ['해골 기사', '죽음의 기사', '방패 강타 · 기절과 보호막'],
  ['골창 사수', '백골 관통자', '골창 · 직선 관통'],
  ['봉인 기사', '결계의 군주', '망혼 감옥 · 속박과 방벽'],
  ['흡혈 기사', '피의 군주', '혈검 · 흡혈 돌진'],
  ['광전 시체', '파멸의 광전사', '광란 · 연속 베기'],
  ['폭렬 궁수', '화염의 명사수', '폭발 화살 · 범위 폭발'],
  ['주술 사수', '황혼의 포격수', '공습 · 후열 폭격'],
  ['저주 궁수', '역병의 추적자', '산성비 · 중독과 방어 -20'],
  ['공성 사수', '무덤의 파괴자', '대포 · 강타와 기절'],
  ['리치', '대리치', '혈월 · 광역 생명 흡수'],
  ['혼령술사', '사령의 지배자', '혈류 · 흡혈과 망령 소환'],
  ['시체술사', '죽음의 예언자', '핏빛 연타 · 생명 흡수'],
  ['악령', '영혼 수확자', '지축 붕괴 · 광역 기절'],
  ['장송 사제', '불사의 사도', '재생의 함성 · 아군 회복'],
  ['시체 거인', '누더기 군주', '회전 강타 · 주변 베기'],
]
const bodies = [0, 1, 0, 0, 8, 1, 10, 1, 1, 10, 10, 10, 3, 8, 8]
const types = [0, 1, 10, 3, 8]
export const skill = (u) =>
  u.origin == null
    ? skills[u.k]
    : (u.lv === 1
        ? ['검격', '화살', '영혼탄', '영혼 베기', '할퀴기'][u.origin]
        : (u.lv === 2 ? '3타 ' : '2타 ') + paths[u.line][2] + (u.lv === 3 ? ' · 연쇄' : '')) +
      (u.gift >= 12 ? ' · ' + gifts[u.gift] : '') +
      (u.blessing ? ' · ' + blessings[u.blessing - 12] : '')
export const goal = (u) => (u?.origin != null ? thresholds[u.g][u.lv - 1] : undefined)
export const readyJob = (u) => !!goal(u) && u.abs >= goal(u)
export function undead(id, origin, g, pos = -1) {
  return {
    ...unit(id, types[origin], g, pos),
    origin,
    title: base[origin],
    abs: 1,
    seen: [origin],
    marks: [],
    line: null,
  }
}
export function fresh(seed, meta) {
  const s = start(seed)
  delete s.souls
  s.army = [undead(1, 0, 0, 23), undead(2, 1, 0, 21)]
  s.nodes = meta?.nodes.slice() || [0, 0, 0]
  s.points = meta?.points || 0
  for (const u of s.army) u.nodes = s.nodes
  s.mp = 30
  s.draw = 0
  return s
}
export function offer(s) {
  if (s.phase !== 'prep' || s.mp < cost || s.army.length >= s.level + 4) return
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
      ),
      nodes: s.nodes,
    }
  })
  s.mp -= cost
  s.phase = 'pick'
  return s.offer
}
export function emptyCell(s, u) {
  const cols = stats[u.k][4] >= 2 ? [1, 0, 2, 3] : [3, 2, 1, 0]
  return cols
    .flatMap((c) => [20, 10, 30, 0, 40].map((r) => r + c))
    .find((p) => !s.army.some((x) => x.pos === p))
}
function join(s, u) {
  s.next++
  if (s.next === 100) s.next = 1000
  s.army.push(u)
  if (field(s).length < s.level) move(s, u.id, emptyCell(s, u))
  return u
}
export function choose(s, i) {
  if (s.phase !== 'pick' || !Number.isInteger(i) || !s.offer[i]) return
  const x = s.offer[i]
  delete s.offer
  s.phase = 'prep'
  return join(s, x)
}
export function gain(b, imprint = false) {
  return (
    (b.nodes?.[2] >= (imprint ? 2 : 1) ? (imprint ? 2 : 1) : 0) +
    exp[b.g] * (imprint ? 1 : 2) +
    Math.floor((b.abs - 1) * 0.8)
  )
}
export function preview(a, b, imprint = false) {
  if (a?.origin == null || b?.origin == null || a.id === b.id) return
  if (imprint && (a.marks.length >= a.g + 1 || a.marks.includes(b.origin))) return
  return {
    ...a,
    pos: a.pos < 0 ? b.pos : a.pos,
    abs: a.abs + gain(b, imprint),
    seen: [...new Set([...a.seen, b.origin])],
    marks: imprint ? [...a.marks, b.origin] : a.marks,
  }
}
export function absorb(s, id, donor, imprint = false) {
  if (s.phase !== 'prep') return
  const get = (i) => s.army.find((x) => x.id === i)
  const u = preview(get(id), get(donor), imprint)
  if (!u) return
  s.army = s.army.filter((x) => x.id !== donor).map((x) => (x.id === id ? u : x))
  return u
}
export function jobs(u) {
  if (u?.origin == null || u.lv === 3) return []
  return u.lv === 2 ? [u.line] : lines.flatMap(([a, b], i) => (a === u.origin || b === u.origin ? [i] : []))
}
export function future(u, i) {
  if (!jobs(u).includes(i)) return
  return { ...u, k: bodies[i], line: i, title: paths[i][u.lv - 1], lv: u.lv + 1 }
}
export function promote(s, id, i) {
  const x = s.army.find((u) => u.id === id)
  if (
    s.phase !== 'prep' ||
    !readyJob(x) ||
    !jobs(x).includes(i) ||
    !lines[i].every((n) => x.seen.includes(n))
  )
    return
  return Object.assign(x, future(x, i))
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
  return x
}
export function finish(s, b) {
  if (s.phase !== 'battle' || s.r !== b.r) return
  const killed = s.enemy.filter((x) => b.kills.includes(x.id))
  const boss = killed.find((x) => x.k >= 12)
  if (s.r === 10 && boss && b.win) s.bossSoul = boss.k
  const mp = killed.length * 2 + (b.win ? 10 : 5) + (boss ? 20 : 0)
  s.mp += mp
  if (!b.win && s.r % 5) s.life--
  const over = s.r === 40 || !s.life || (!b.win && s.r % 5 === 0)
  const reward = Math.min(5 - s.points, Number((b.win && s.r % 5 === 0) || (over && s.r <= 5)))
  s.points += reward
  s.history.push({ r: s.r, reward, win: b.win, mp, kills: killed.length, stats: b.stats, time: b.time })
  s.phase = over ? 'end' : 'result'
}
export function next(s) {
  if (!advance(s)) return
  for (const u of s.army.filter((x) => x.pos < 0)) {
    if (field(s).length >= s.level) break
    move(s, u.id, emptyCell(s, u))
  }
  if (s.r === 40 && !spent(s)) s.enemy.find((u) => u.k >= 12).ward = true
  return true
}
export const tree = [
  ['철벽', '근접 체력 +15%', '모든 하수인 방어 +12', '근접 흡혈 +12%'],
  ['파괴', '원거리 공격 +12%', '모든 하수인 공격 +8%', '원거리 공격 간격 −9%'],
  ['탐식', '변환 LV +1', '각인 LV +2', '각인 하나당 체력·공격 +7%'],
]
export const spent = (s) => s.nodes.reduce((a, b) => a + b, 0)
export function invest(s, i) {
  if (s.phase !== 'end' && !(s.phase === 'prep' && s.r === 1 && !s.draw && s.army.length === 2)) return false
  if (i === 3) s.nodes.fill(0)
  else if (spent(s) < s.points && s.nodes[i] < 3) s.nodes[i]++
  else return false
  for (const u of s.army) u.nodes = s.nodes
  return true
}
