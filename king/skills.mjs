import {priestRecovery} from './balance-v01224.mjs'
import { activeCount } from './tactics.mjs'
import { cluster, focus } from './aim.mjs'
import { combatLevel, limits } from './gate.mjs'
export function recovery(u,i) {
  const trained = u.lv===2 && combatLevel(u)>=Math.ceil(limits[u.g][0]*0.6+limits[u.g][1]*0.4)
  return (i===2 ? 4 : u.lv===3 || trained ? 2 : 3)
}
// Cast one ready technique per strike. Healing and crowd control can wait for a useful target.
export function technique(
  a,
  b,
  h,
  { prepared, repeat, kin, foes, hit, heal, area, zone, proc, nearby, pierce, poison, t, pending },
) {
  const { g, lv, job: j, origin: o } = a
  const weak = kin.reduce((p, x) => (p.hp / p.max <= x.hp / x.max ? p : x))

  const limit = activeCount(a)
  const casts = (a.lastCast ??= [])
  const available = []
  for (let i = 0; i < limit; i++) {
    if (prepared != null && prepared !== i) continue
    const name = a.kit[i]
    if (!repeat && casts[i] != null && h-casts[i] < recovery(a,i)) continue
    const healing = ['응급 치유', '집중 치유', '성역', '구원'].includes(name)
    if (healing && weak.hp > weak.max * 0.8) continue
    const crowd = [
      '황혼 구체',
      '암흑 폭풍',
      '빙하 파동',
      '화살비',
      '휠윈드',
      '연쇄 폭발',
      '핏빛 파동',
      '혈폭풍',
      '지면 분쇄',
      '충격파',
      '종말의 불꽃',
      '역병',
      '화염 폭발',
      '연쇄 화염',
    ].includes(name)
    const score =
      (healing && weak.hp / weak.max <= 0.8
        ? 10
        : crowd && nearby(foes, cluster(a, b, foes, name), 1.65).length >= 2
          ? 6
          : 0) + Math.min(5, h - (casts[i] ?? i - 4))
    available.push({ name, i, score })
  }
  if (!available.length) return
  const { name, i } = available.sort((x, y) => y.score - x.score)[0]
  if (!repeat) casts[i] = h
  b = cluster(a, b, foes, name)
  if (name === '정밀 저격' || name === '집중 사격') b = focus(a, b, foes, name) || b
  const shield = (x, r) => (x.shield = Math.max(x.shield, Math.round(x.max * r / Math.sqrt(x.endurance || 1))))
  const clean = (x) => {
    x.poison = 0
    x.tick = null
    x.stun = x.root = 0
  }
  const drainRate = a.origin === 3 && g < 3 ? (g === 2 ? 0.60 : 0.45) : (g >= 2 ? 0.48 : 0.33)
  const leech = (p, stun = 0) => hit(a, b, p, stun, name, false, drainRate)
  let target = b
  switch (name) {
    case '연속 베기':
      hit(a, b, j === 4 ? 0.56 : 0.58, 0, name)
      if (j === 4) pending.push({ a, b, t: t + 3, kind: name })
      break
    case '검격':
      hit(a, b, 0.75, 0, name)
      break
    case '대검 참격':
      area(a, b, 1.25, 0.58, 0, name)
      break
    case '검기':
      pierce(0.75)
      break
    case '파멸 회전':
    case '휠윈드':
      {
        const rapid = o === 4 && j === 3
        area(a, a, 2.1, rapid ? 0.56 : lv === 3 ? 1.12 : 0.88, g === 3 ? 0.35 : 0, name)
        if (rapid) pending.push({ a, b, t: t + 4, kind: name })
      }
      break
    case '황혼 구체':
    case '암흑 폭풍':
    case '빙하 파동': {
      const dark = j === 5,
        ice = j === 6
      const radius = dark ? 1.95 : ice ? 1.75 : 1.45
      area(a, b, radius, dark ? 1.04 : ice ? 0.74 : 0.82, ice ? 0.58 : 0, name)
      for (const x of nearby(foes, b, radius)) {
        if (dark) x.curse = t + 44
        if (ice) x.slow = t + 52
      }
      break
    }
    case '마력탄':
      hit(a, b, 0.58, 0, name)
      break
    case '화염 폭발':
    case '연쇄 폭발':
      area(a, b, 1.65, 0.95, 0, name)
      if (g === 3) for (const x of nearby(foes, b, 1.65)) x.curse = t + 60
      if (lv === 3)
        for (const v of [-1, 1])
          pending.push({ a, b: { x: b.x, y: b.y + v * 0.85 }, t: t + (v + 2) * 4, kind: '폭격' })
      break
    case '정화 결계':
    case '수호 결계':
      if (j === 3)
        for (const x of nearby(foes, a, 2.5)) {
          x.taunt = a
          x.until = t + 45
        }
      for (const x of nearby(kin, a, j === 6 ? 5 : 2.5)) {
        shield(x, j === 6 ? 0.16 : 0.05)
        if (j === 6) clean(x)
      }
      target = a
      break
    case '방패 강타':
      hit(a, b, 0.44, 0.25)
      break
    case '혼절':
      hit(a, b, 0.72, 0.75)
      break
    case '이중 사격':
      hit(a, b, 0.64, 0, name)
      break
    case '집중 사격':
    case '정밀 저격':
      hit(a, b, j === 3 ? 0.88 : 0.72, 0, name)
      if (j === 3 && g === 3) hit(a, b, 0.55, 0, name, true)
      break
    case '직선 관통':
    case '꿰뚫기':
      pierce(j === 3 ? 0.88 : 0.72)
      if (j === 3 && g === 3) hit(a, b, 0.55, 0, name, true)
      break
    case '연발':
    case '추적 연발':
      for (let n = 1; n <= (lv === 3 ? 3 : 2); n++)
        pending.push({ a, b, t: t + 3 * n, kind: '연발', follow: lv === 3 })
      break
    case '화살비':
      area(a, b, 2, 0.66, 0, name)
      pending.push({ a, b, x:b.x, y:b.y, t:t+7, kind:'잔류 화살비' })
      if (g === 3) pierce(0.55, true)
      break
    case '약점 사격':
      b.broken = t + 35
      hit(a, b, 0.45)
      break
    case '다중 사격':
      for (const x of foes.slice(0, 4)) hit(a, x, 0.65, 0, name)
      break
    case '응급 치유':
    case '집중 치유':
    case '성역':
    case '구원':
      target = weak
      for (const x of j === 6 ? kin : [weak]) {
        heal(a, x, priestRecovery(a,a.atk * (g === 3 ? 1.25 : 1) * (!j ? 0.7 : j === 6 ? 1 : j === 5 ? 2.15 : 1.94)))
        if (j === 6) clean(x)
        if (j === 5) shield(x, 0.09)
        if (j === 2) shield(x, 0.075)
      }
      if (name==='성역') {
        const ally=nearby(kin,weak,2).filter(x=>x!==weak && x.hp<x.max)
          .sort((x,y)=>x.hp/x.max-y.hp/y.max)[0]
        if (ally) heal(a,ally,priestRecovery(a,a.atk*0.55),false,false,'성역')
      }
      break
    case '저주':
    case '심판':
    case '역병':
      if (j === 3)
        target = nearby(foes, a, a.range).reduce((p, x) => (x.hp / x.max < p.hp / p.max ? x : p), b)
      for (const x of j === 4 ? nearby(foes, b, 2) : [target]) {
        x.curse = t + 65
        if (lv === 3) x.broken = t + 55
        if (j === 4) {
          poison(a, x)
          if (g === 3) x.cooldown = Math.max(t, x.cooldown || 0) + 6
        }
        hit(a, x, j === 3 && x.hp < x.max * 0.3 ? 2.5 : 0.85)
      }
      break
    case '속박':
      b.root = t + 30
      hit(a, b, 0.56)
      break
    case '쇠약':
    case '낙인':
      b.curse = t + 45
      hit(a, b, 0.33)
      break
    case '흡혈':
    case '송곳니':
    case '마비 흡혈':
      leech(lv === 3 ? 1.15 : 0.72, j === 4 ? 0.6 : 0)
      break
    case '출혈':
      b.bleed = a
      b.bleedEnd = t + 44
      break
    case '심장 적출':
      target = foes.reduce((p, x) => (x.x > p.x ? x : p), b)
      hit(a, target, 1.15, 0, name, false, drainRate)
      break
    case '피의 쐐기':
      b.broken = t + 40
      leech(0.65)
      break
    case '박쥐 떼': {
      hit(a,b,1,0,name,false,0.32)
      b.bleed=a
      b.bleedEnd=t+44
      const rear=foes.filter(x=>x!==b).sort((x,y)=>y.x-x.x).slice(0,2)
      rear.forEach((x,i)=>pending.push({a,b:x,t:t+4*(i+1),kind:'박쥐 추격'}))
      break
    }
    case '혈폭풍':
    case '핏빛 파동':
      for (const x of zone(a, b, g === 3 ? 2.25 : 1.6, name)) {
        hit(a, x, lv === 3 ? 1 : 0.7, 0, name, false, 0.32)
        if (lv === 3) {
          x.bleed = a
          x.bleedEnd = t + 44
        }
      }
      break
    case '방벽':
    case '철벽':
      if (name==='철벽') {
        const absorbed=a.log?.absorbed||0
        const blocked=absorbed-(a.lastBlocked||0)
        a.lastBlocked=absorbed
        if (blocked>0) area(a,a,1.6,Math.min(0.7,blocked*0.25/Math.max(1,a.atk)),0,'방패 파동')
      }
      shield(a, j === 5 ? 0.2 : 0.14)
      target = a
      break
    case '도발':
      for (const x of nearby(foes, a, 2.5)) {
        x.taunt = a
        x.until = t + 45
      }
      a.ward = t + 42
      target = a
      break
    case '수호 깃발':
      for (const x of nearby(kin, a, 3)) {
        if (g === 3) x.banner = t + 55
        x.ward = t + 55
      }
      target = a
      break
    case '사슬 견인': {
      const x = foes.find((x) => x.k < 12 && x.range > 1.5)
      if (x) {
        x.x = Math.min(9.7, a.x + 0.72)
        x.y = a.y
        target = x
      }
      hit(a, target, 0.52, 0.4)
      break
    }
    case '균열':
      b.broken = t + 35
      hit(a, b, 0.38)
      break
    case '처형':
      hit(a, b, 1 + 1.65 * (1 - b.hp / b.max), 0, name, false, 0.33)
      break
    case '지면 분쇄':
    case '충격파':
      area(a, b, 1.55, 0.72, 0.33, name)
      break
    case '황제의 검격':
      area(a, b, 2, 1 + 0.35 * lv, 0, name)
      break
    case '황금 방벽':
      for (const x of kin) shield(x, 0.05 * lv)
      target = a
      break
    case '왕의 심판':
      hit(a, b, 1.1, 0.6)
      break
    case '종말의 불꽃':
      area(a, b, 1.2 + lv * 0.4, [0, 0.74, 1.48, 2.3][lv], 0, name)
      break
    case '연쇄 화염':
      for (const x of foes.slice(0, 3)) hit(a, x, [0, 0.37, 0.56, 0.72][lv])
      break
    case '빙결진':
      area(a, b, 1.4, [0, 0.31, 0.49, 0.65][lv], 0.6, name)
      break
    case '마력 강탈':
      leech(1.2 + 0.4 * lv, 0.4)
      break
    case '포식':
      leech(1.25)
      break
    case '심연의 포효':
      for (const x of nearby(foes, b, 2)) x.curse = t + 60
      break
    default:
      throw Error('Unknown ability ' + name)
  }
  proc(a, target, name)
  return i
}
