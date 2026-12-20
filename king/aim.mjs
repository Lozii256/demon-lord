// Only targeted blows can change victims. Fixed zones, volleys, reflects and
// piercing rays keep their original footprint, even if a victim has fallen.
const radius = new Map(
  Object.entries({
    화살비: 2,
    '연쇄 폭발': 1.65,
    '화염 폭발': 1.65,
    '황혼 구체': 1.45,
    '빙하 파동': 1.75,
    '암흑 폭풍': 1.95,
    역병: 2,
    '박쥐 떼': 1.6,
    혈폭풍: 1.6,
    '핏빛 파동': 1.6,
    충격파: 1.55,
    '지면 분쇄': 1.55,
    '황제의 검격': 2,
    빙결진: 1.4,
    별똥비: 2,
    약화: 2,
    빙결: 2,
    '혈액 폭발': 2,
  }),
)
const reach = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= a.range + 0.25
export const singles = new Set([
  '왕의 종말',
  '마력 창',
  '일식',
  '심판',
  '쾌속 연사',
  '연속 베기',
  '집중 사격',
  '정밀 저격',
  '연발',
  '송곳니',
  '흡혈',
  '마비 흡혈',
  '포식',
  '처형',
  '마력 강탈',
  '검격',
  '방패 강타',
  '혼절',
  '마력탄',
  '이중 사격',
])
export function focus(a, b, foes, kind) {
  const royal = kind === '왕의 종말'
  if (royal) {
    const boss = foes.find((x) => x.champion && x.hp > 0)
    if (boss) return boss
  }
  let best = b?.hp > 0 ? b : null
  for (const x of foes) {
    if (x.hp <= 0 || (!royal && !reach(a, x))) continue
    if (!best || (kind === '심판' || kind === '처형' ? x.hp / x.max < best.hp / best.max : x.hp > best.hp))
      best = x
  }
  return best
}
export function cluster(a, b, foes, kind) {
  let r = radius.get(kind)
  if (kind === '종말의 불꽃') r = 1.2 + a.lv * 0.4
  if (!r || foes.length < 3) return b
  if (a.origin === 3 && a.g === 3) r = 2.25
  const count = (v) =>
    foes.reduce((n, x) => n + Number(x.hp > 0 && Math.hypot(v.x - x.x, v.y - x.y) <= r + 0.001), 0)
  let best = b,
    score = count(b)
  for (const x of foes)
    if (x !== b && x.hp > 0 && reach(a, x)) {
      const n = count(x)
      if (n > score) {
        best = x
        score = n
      }
    }
  return best
}
