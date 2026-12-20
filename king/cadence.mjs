// Combat ticks are 50 ms. Only the opening wind-up changes, never speed or range.
const defense = new Set(['수호 결계', '정화 결계', '방벽', '철벽', '수호 깃발', '황금 방벽'])
const healing = new Set(['응급 치유', '집중 치유', '성역', '구원'])
export function schedule(u) {
  const offset = (Math.floor(u.pos / 10) + (u.pos % 10)) % 3
  const wind = Math.round(u.interval * 10)
  if (u.king) {
    const phase =
      u.k === 1 ? 3 : u.k === 10 ? (u.origin === 2 ? 5 : 7) : u.origin === 3 ? 6 : u.origin === 4 ? 4 : 2
    u.wind = Math.min(wind - 1, phase + offset)
    const index = u.kit.findIndex((n) => defense.has(n))
    if (index >= 0) {
      u.precast = index
      u.prepareAt = 3 + offset * 2
    }
    if (healing.has(u.kit[0])) u.medic = true
  } else {
    u.wind = Math.min(wind - 1, ([4, 5, 4, 5, 4, 6, 3, 7, 3, 6, 6, 4][u.k] ?? 5) + offset)
    if (u.champion)
      u.skill =
        { 5: 12, 10: 20, 15: 21, 20: 34, 21: 12, 22: 21, 23: 20, 24: 21, 25: 19, 26: 22 }[u.champion] ?? 20
    else if (u.k === 2) u.skill = 40 + offset * 2
    else if (u.k === 9) u.skill = 16 + offset
    else if (u.k === 10) u.skill = 38 + offset * 2
    if (u.order) u.orderAt = { wall: 7, priest: 17, knight: 19, court: 27 }[u.order] + offset
    if (u.command) u.commandAt = u.command === 2 ? 10 : 21
  }
  u.wind = Math.max(1, u.wind)
}
export const every = (hit, period, early) => (early ? (hit - early) % period === 0 : hit % period === 0)
// A conditional first heal waits for a wound. Cleanse and self-heal never spend
// their first charge on an ally with no condition or an undamaged caster.
export function due(a, name, h, period, low, kin, t) {
  const primary = period === 3
  const ultimate = [
    '왕의 종말',
    '혈액 폭발',
    '일식',
    '폭풍의 검',
    '심판',
    '군단 성벽',
    '성역',
    '구원',
    '대재앙',
    '전장 저격',
  ].includes(name)
  const first = ultimate
    ? name === '성역' || name === '군단 성벽'
      ? 1
      : 2
    : primary || name === '집단 도발' || name === '호위' || name === '생명의 맹세'
      ? 1
      : 3
  if (h < first || h < (a.again?.[name] ?? 0)) return false
  if (name === '구원' || name === '응급 처치' || name === '치유의 물결') {
    if (low.hp > low.max * 0.8) return false
  }
  if (name === '투지' && a.hp >= a.max) return false
  if (name === '정화' && !kin.some((x) => x.stun > t || x.root > t)) return false
  a.again ??= {}
  a.again[name] = h + period
  return true
}
