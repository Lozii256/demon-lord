import { learned } from './mastery.mjs'

// Only resolved ticks appear in the record. Group deaths caused by the same blow.
export function turningPoints(army, enemy, b) {
  const allies = new Map(army.map((u) => [u.id, u]))
  const boss = enemy.find((x) => x.champion)
  const entries = [],
    losses = new Map(),
    fallen = new Set(),
    last = new Map(),
    casts = new Set()
  const add = (e, name, detail, importance) => entries.push({ t: e.t, name, detail, importance })
  for (const e of b.events) {
    const actor = allies.get(e.a)
    if (e.kind === '피해') last.set(e.b, e)
    if (actor && e.mastery && learned(actor)[2]?.[0] === e.kind && !casts.has(e.a)) {
      casts.add(e.a)
      const same = entries.find((m) => m.name === e.kind && m.t === e.t)
      if (same) {
        same.count = (same.count || 1) + 1
        same.detail = same.count + '명 동시 각성 발동'
      } else add(e, e.kind, actor.title + ' · 첫 각성 발동', 4)
    }
    if (e.kind === '타락 · 2페이즈') add(e, '보스 변신', boss?.title || '2단계', 3)
    if (e.kind === '회복' && e.critical && e.a !== e.b && !entries.some((x) => x.name === '긴급 치유'))
      add(e, '긴급 치유', (allies.get(e.b)?.title || '아군') + ' +' + e.value, 2)
    if (e.kind !== '사망') continue
    const hit = last.get(e.b)
    if (e.b === boss?.id)
      add(e, '보스 격파', (allies.get(hit?.a)?.title || '마왕군') + ' · ' + (hit?.source || '결정타'), 7)
    const victim = allies.get(e.b)
    if (!victim || fallen.has(e.b)) continue
    const cause = hit?.t === e.t ? hit.source : ''
    const key = e.t + '/' + cause
    if (!losses.has(key)) {
      add(e, cause || '아군 전사', victim.title + ' 전사', fallen.size ? 1 : 6)
      losses.set(key, { item: entries.at(-1), names: [victim.title] })
    } else {
      const { item, names } = losses.get(key)
      names.push(victim.title)
      item.detail =
        names.slice(0, 2).join(' · ') + (names.length > 2 ? ' 외 ' + (names.length - 2) + '명' : '') + ' 전사'
      item.importance = 7
    }
    fallen.add(e.b)
    if (
      fallen.size === army.length - 1 &&
      !b.events.some(
        (other) =>
          other !== e &&
          other.t === e.t &&
          other.kind === '사망' &&
          allies.has(other.b) &&
          !fallen.has(other.b),
      )
    )
      add(e, '최후의 생존자', army.find((x) => !fallen.has(x.id)).title, 3)
  }
  const end = b.frames.at(-1)
  if (!b.win) {
    const left = end.units.find((x) => x.id === boss?.id)
    add(
      end,
      fallen.size === army.length ? '군단 전멸' : '패배',
      left
        ? '보스 잔여 체력 ' + ((100 * left.hp) / left.max).toFixed(1) + '%'
        : '생존 적 ' + end.units.filter((u) => u.side).length + '명',
      8,
    )
  } else if (!boss) add(end, '전투 승리', '아군 ' + (army.length - fallen.size) + '명 생존', 1)
  return entries
    .sort((a, b) => b.importance - a.importance)
    .slice(0, 5)
    .sort((a, b) => a.t - b.t || a.importance - b.importance)
}
