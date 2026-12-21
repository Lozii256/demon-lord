// Born marks are independent of grade, element, and the third-star elemental rune.
import { rng } from '../game.mjs'
export const marks = [
  ['광기', '공격 +16% · 받는 피해 +14%', 16, 0, 14, 0],
  ['철갑', '받는 피해 −14% · 공격 −9%', -9, 0, -14, 0],
  ['거인', '체력 +18% · 공격 속도 −10%', 0, 18, 0, -10],
  ['질풍', '공격 속도 +15% · 체력 −12%', 0, -12, 0, 15],
  ['정밀', '치명타 확률 +15%'],
  ['가시', '직격·수호 피해 20% 반사 · 공격 −6%', -6, 0, 0, 0, 20],
  ['광전사', '체력 절반 이하 공속 +24%'],
  ['불굴', '치명상 후 0.65초간 생존'],
  ['처형', '체력 30% 이하에 직격 +28%'],
  ['연쇄', '3타마다 다른 적 1명에게 공격 62%'],
  ['흡혈', '직격 피해 9% 회복'],
  ['폭주', '처치마다 공격 +8% · 최대 3회'],
  ['과충전', '공격 기술 5회마다 한 번 재시전'],
  ['선봉', '시작 후 6초간 직격 피해 +20%'],
  ['자폭', '사망 시 주변에 공격 140% 피해'],
  ['수호', '인근 아군 직격 피해 14% 대신 받기'],
  ['재생', '3초마다 체력 4% 회복'],
  ['고통의 축복', '피격·수호 시 공격 +3% · 5중첩 시 다음 평타 +50%'],
  ['피의 광란', '잃은 체력 비례 흡혈 최대 18% · 반피 이하 공속 +10%'],
  ['마력 역류', '보호막 소진 시 주변에 공격 85% 피해 · 2초 간격'],
  ['복수', '아군 전사마다 공속·이속 +9% · 최대 3회'],
  ['과잉 치유', '초과 회복의 40%를 보호막으로 · 체력 20% 한도'],
  ['정조준', '멈춘 시간 1초당 직격 +5% · 최대 4초'],
  ['사신', '처치 시 추격 · 다음 평타 +65%'],
  ['희생', '전사 시 주변 아군에게 체력 12% 보호막'],
  ['불안정한 마력', '공격 기술 30% 확률로 피해 +60%'],
  ['상흔', '직격 후 3초간 회복 −35% · 방해량의 절반 피해'],
  ['맹독', '평타·연쇄·잔상으로 4초 중독 · 최대 2중첩'],
  ['전염', '중독된 적 처치 시 주변 1명에게 독 전파'],
  ['약점 포착', '치명타 +5% · 치명타 시 3초간 방어 −20%'],
  ['잔상', '평타 시 20% 확률로 공격 60% 추가 타격'],
  ['최후의 발악', '전사 시 마지막 공격 기술 1회 · 위력 80%'],
]
export const rollMark = (seed, i) => rng(seed, i, 781)(marks.length)

// Transfer order belongs to the socket, not to individual levels. The oldest
// inherited socket stays oldest when its level increases.
export const imprintOf = (u) => u?.mark
// Decode the entire legacy inventory before applying the star gate to new additions.
export const capacityOf = u => {
  const tier = u.g + 1
  if (u.g === 4) return tier
  const unlocked = (u.lv ?? 1) + (u.g === 3 ? 1 : 0)
  return Math.min(tier, Math.max(unlocked, sockets(u).length))
}
export const MAX_LEVEL = 3
export function sockets(u) {
  const queue = u.transfers ?? (u.inherited == null ? [] : [u.inherited])
  const list = u.g === 0 ? [queue.at(-1) ?? u.mark] : [u.mark, ...queue]
  const rows = []
  for (const id of list) {
    if (!Number.isInteger(id) || !marks[id]) continue
    const row = rows.find((r) => r.id === id)
    if (row) row.level = Math.min(MAX_LEVEL, row.level + 1)
    else if (rows.length < u.g + 1) {
      const saved = u.markLevels?.[id]
      rows.push({ id, level: Number.isInteger(saved) ? Math.max(1, Math.min(MAX_LEVEL, saved)) : 1 })
    }
  }
  return rows
}
export const slots = (u) => sockets(u).map((r) => r.id)
export const levelOf = (u, id) => sockets(u).find((r) => r.id === id)?.level || 0
function fields(rows) {
  const [mark, ...transfers] = rows.map((r) => r.id)
  const markLevels = Object.fromEntries(rows.filter((r) => r.level > 1).map((r) => [r.id, r.level]))
  return { mark, transfers, markLevels }
}
export function normalizeMarks(u) {
  const rows = sockets(u)
  delete u.inherited
  if (
    rows.length &&
    (u.transfers?.length !== rows.length - 1 ||
      u.transfers?.some((m, i) => m !== rows[i + 1]?.id) ||
      u.mark !== rows[0].id)
  )
    Object.assign(u, fields(rows))
}
export function planMarks(u, m) {
  const rows = sockets(u)
  const same = rows.find((r) => r.id === m)
  const unchanged = { changed: false, blocked: false, fields: {}, count: same?.level || 0 }
  if (!Number.isInteger(m) || !marks[m]) return unchanged
  if (same?.level === MAX_LEVEL) return { ...unchanged, blocked: true }
  if (same) same.level++
  else {
    if (rows.length >= capacityOf(u)) return { ...unchanged, full:true, locked:rows.length < u.g + 1 }
    rows.push({ id: m, level: 1 })
  }
  const count = same?.level || 1
  return {
    changed: true,
    blocked: false,
    count,
    fields: fields(rows),
  }
}
export function applyMarks(a, boost = false) {
  let atk = 0,
    hp = 0,
    damage = 0,
    speed = 0,
    reflect = 0
  a.traits = {}
  for (const { id: i, level } of sockets(a)) {
    const m = marks[i]
    if (!m) continue
    a.traits[m[0]] = level
    if (m.length === 2) continue
    const benefit = (x) => level * (boost && x > 0 ? x * 1.1 : x)
    atk += benefit(m[2])
    hp += benefit(m[3])
    damage -= benefit(-m[4])
    speed += benefit(m[5])
    reflect += benefit(m[6] || 0)
  }
  a.hp = a.max = Math.round(a.max * (1 + hp / 100))
  a.atk = Math.round(a.atk * (1 + atk / 100))
  a.interval /= 1 + speed / 100
  a.incoming = 1 + damage / 100
  a.thorns = reflect / 100
}

// Use the combat coefficients for both sides of a transfer preview. Only the
// beneficial base stats receive the ink node multiplier. Durations and caps
// stay fixed unless combat actually scales them.
export function effectText(id, n = 1, ink = false) {
  const value = (x) => Number((n * x * (ink ? 1.1 : 1)).toFixed(2))
  return [
    `공격 +${value(16)}% · 받는 피해 +${14 * n}%`,
    `받는 피해 −${value(14)}% · 공격 −${9 * n}%`,
    `체력 +${value(18)}% · 공속 −${10 * n}%`,
    `공속 +${value(15)}% · 체력 −${12 * n}%`,
    `치명타 확률 +${15*n}%`,
    `직격·수호 피해 ${value(20)}% 반사 · 공격 −${6 * n}%`,
    `체력 절반 이하 공속 +${24 * n}%`,
    `치명상 후 ${(65 * n) / 100}초 생존`,
    `체력 30% 이하 적에게 직격 +${28 * n}%`,
    `3타마다 다른 적 ${n}명에게 공격 62%`,
    `직격 피해 ${9 * n}% 회복`,
    `처치마다 공격 +${8 * n}% · 최대 3회`,
    `공격 기술 ${6-n}회마다 0.3초 후 재시전`,
    `시작 후 6초간 직격 피해 +${20*n}%`,
    `사망 시 주변에 공격 ${140 * n}% 피해`,
    `인근 아군 직격 피해 ${14 * n}% 대신 받기`,
    `3초마다 체력 ${4 * n}% 회복`,
    `피격·수호 시 공격 +${3*n}% · 5중첩 시 다음 평타 +${50*n}%`,
    `잃은 체력 비례 흡혈 최대 ${18*n}% · 반피 이하 공속 +${10*n}%`,
    `보호막 소진 시 주변에 공격 ${85 * n}% · 2초 간격`,
    `아군 전사마다 공속·이속 +${9*n}% · 최대 3회`,
    `초과 회복 ${40 * n}% 보호막 전환 · 체력 20% 한도`,
    `정지 1초당 직격 +${5 * n}% · 최대 4초`,
    `처치 시 추격 · 다음 평타 +${65*n}%`,
    `전사 시 주변 아군에게 체력 ${12*n}% 보호막`,
    `공격 기술 30% 확률로 피해 +${60*n}%`,
    `직격 후 3초간 회복 −${Math.min(100,35*n)}% · 방해량의 절반 피해`,
    `평타·연쇄·잔상으로 4초 중독 · 최대 ${n+1}중첩`,
    `중독된 적 처치 시 주변 ${n}명에게 독 전파`,
    `치명타 +5% · 치명타 시 3초간 방어 −${20*n}%`,
    `평타 시 ${20*n}% 확률로 공격 60% 추가 타격`,
    `전사 시 마지막 공격 기술 1회 · 위력 ${50+30*n}%`,
  ][id]
}
