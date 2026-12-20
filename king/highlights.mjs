import { kinship } from './gate.mjs'
import { elements, tier } from '../campaign.mjs'

// Derive compact, replay-independent results from resolved events. No estimates from spell radii.
export function highlights(army, enemy, battle) {
  const live = battle.frames.at(-1)?.units || []
  const boss = enemy.find((u) => u.champion)
  const left = live.find((u) => u.id === boss?.id)
  const remaining = left ? { hp: left.hp, max: left.max, title: boss.title } : null
  const rows = army.map((u) => {
    let regen = 0,
      markDrain = 0,
      shadow = 0,
      guard = 0
    const copies = new Set(
      battle.frames[0].units.filter((x) => x.owner === u.id && x.title === '그림자 분신').map((x) => x.id),
    )
    const mastery = new Map()
    const totals = {},
      control = new Set(),
      recipients = new Map()
    let saves = 0,
      drain = 0,
      crits = 0
    for (const e of battle.events) {
      if (e.kind === '피해' && copies.has(e.a)) shadow += e.value
      if (e.b === u.id && e.source === '수호' && e.kind === '피해') guard += e.value
      if (e.a === u.id) {
        if (e.mastery) mastery.set(e.kind, (mastery.get(e.kind) || 0) + 1)
        if (e.source === '재생' && e.kind === '회복') regen += e.value
        if (e.source === '흡혈' && e.kind === '흡수') markDrain += e.value
        if (e.kind === '피해') totals[e.source] = (totals[e.source] || 0) + e.value
        if (e.kind === '회복' && e.b !== u.id) {
          recipients.set(e.b, (recipients.get(e.b) || 0) + e.value)
          if (e.critical) saves++
        }
        if (e.kind === '흡수') drain += e.value
        if (e.kind === '빙결' || e.kind === '냉기 기절') control.add(e.b)
        if (e.kind === '치명타') crits++
      }
    }
    const [patient, healed] = [...recipients].sort((a, b) => b[1] - a[1])[0] || []
    const stat = battle.stats.find((x) => x.id === u.id)
    const [skill, damage] =
      Object.entries(totals)
        .filter(([k]) => !['직격', '평타', '가시 반사'].includes(k))
        .sort((a, b) => b[1] - a[1])[0] || []
    const reflection = totals['가시 반사'] || 0
    // Prefer the strongest actual event within each category. Small incidental
    // procs must not hide the ability that carried a fight.
    const candidates = [
      [regen, '재생 회복 ' + regen],
      [shadow, '분신 피해 ' + shadow],
      [guard, '수호로 대신 받은 피해 ' + guard],
      [saves * 100, `빈사 아군 회복 ${saves}회`],
      [reflection, `가시 반사 ${reflection} 피해`],
      [control.size * 40, `빙결·냉기 기절 ${control.size}명`],
      [drain, `흡혈로 ${drain} 회복${markDrain ? ' (각인 ' + markDrain + ')' : ''}`],
      [healed, `${army.find((a) => a.id === patient)?.title || '아군'} 회복 ${healed}`],
      [damage, `${skill} ${damage} 피해`],
      [crits * 12, `치명타 ${crits}회`],
    ]
      .filter(([amount]) => amount > 0)
      .sort((a, b) => b[0] - a[0])
    const feats = candidates.map(([, text]) => text)
    const score = candidates[0]?.[0] || 0
    if (!feats.length)
      feats.push(stat.taken > stat.damage ? `받은 피해 ${stat.taken}` : `가한 피해 ${stat.damage}`)
    if (mastery.size) feats.unshift('특화 발동　' + [...mastery].map(([k, n]) => k + ' ×' + n).join(' · '))
    const bond = kinship(army.filter((x) => x.origin === u.origin).length)
    const affinity = tier(army.filter((x) => x.el === u.el).length)
    const synergies = [
      bond && `병종 체력·공격 +${bond}%`,
      affinity && `${elements[u.el]} ${affinity / 2}단계`,
    ].filter(Boolean)
    return { id: u.id, feats, synergies, score }
  })
  rows.sort((a, b) => b.score - a.score)
  return { rows: rows.map(({ score, ...row }) => row), remaining }
}
