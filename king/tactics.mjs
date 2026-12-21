// Each row describes a job's signature. The same identifiers drive cards, actions and playback.
const signature = [
  ['연속 베기', '검격', '화염 폭발', '수호 결계', '연속 베기', '연쇄 폭발', '정화 결계'],
  ['이중 사격', '집중 사격', '황혼 구체', '정밀 저격', '화살비', '암흑 폭풍', '빙하 파동'],
  ['응급 치유', '저주', '집중 치유', '심판', '역병', '성역', '구원'],
  ['흡혈', '송곳니', '핏빛 파동', '심장 적출', '마비 흡혈', '혈폭풍', '박쥐 떼'],
  ['지면 분쇄', '휠윈드', '방벽', '휠윈드', '처형', '철벽', '수호 깃발'],
]
const mythical = {
  0: ['황제의 검격', '황금 방벽', '휠윈드', '왕의 심판', '군단 공격 +8%'],
  2: ['종말의 불꽃', '낙인', '연쇄 화염', '빙결진', '처치 시 연쇄 폭발'],
  4: ['마력 강탈', '지면 분쇄', '포식', '심연의 포효', '사망 흡수 · 1회 부활'],
}
const passive = [
  '불굴 · 방어 +12',
  '매의 눈 · 사거리 +1',
  '축복 · 치유 +25%',
  '갈증 · 추가 흡혈',
  '재생 · 초당 2%',
]
// The final entry of legendary and mythic kits is innate, never a cast.
export function activeCount(u) {
  return Math.min(u.lv + Number(u.g === 4), [2, 2, 3, 3, 4][u.g])
}
export function kit(u) {
  const all = fullKit(u)
  const active = all.slice(0, activeCount(u))
  if (u.g >= 3) active.push(all.at(-1))
  return active
}
function fullKit(u) {
  const { origin: o, job: j, g } = u
  if (g === 4) return mythical[o]
  if (o === 1 && u.k === 10)
    return [signature[o][j], '마력탄', g === 3 ? '연쇄 화염' : '속박', passive[1]].slice(0, [2, 2, 3, 4][g])
  const mage = o === 0 && u.k === 10
  const second = [
    mage ? '마력탄' : '방패 강타',
    '약점 사격',
    '쇠약',
    '출혈',
    j === 2 || j >= 5 ? '도발' : '균열',
  ][o]
  const extra = [
    '혼절',
    g === 3 ? '다중 사격' : '꿰뚫기',
    '속박',
    '피의 쐐기',
    g === 3 ? '사슬 견인' : '충격파',
  ][o]
  const primary =
    g === 3 && o === 0
      ? ['대검 참격', '검기', '화염 폭발', '수호 결계', '파멸 회전', '연쇄 폭발', '정화 결계'][j]
      : signature[o][j]
  return [primary, second, extra, passive[o]].slice(0, [2, 2, 3, 4][g])
}
export const frontline = (u) =>
  u.king && (u.line === 0 || (u.k === 8 && (u.g === 4 || ![1, 3, 4].includes(u.job))) || u.k === 0)
export const type = (u) =>
  frontline(u)
    ? '전열 · 방어'
    : u.k === 1
      ? '원거리 · 사격'
      : u.k === 10
        ? u.g !== 4 && u.origin === 2 && [0, 2, 5, 6].includes(u.job)
          ? '지원 · 회복'
          : '원거리 · 마법'
        : u.k === 3
          ? '근접 · 흡혈'
          : '근접 · 공격'
export const skillText = (u) =>
  kit(u).map((n, i) => (u.g >= 3 && i === kit(u).length - 1 ? '패시브 ' + n : n))
export function prepare(u) {
  u.kit = kit(u)
  u.guard = false
  if (u.g === 3 && u.origin === 0) u.def += 12
  if (u.g === 3 && u.origin === 1) u.range++
  if (u.origin === 0 && u.job === 1) u.def += 12
  if (frontline(u)) u.block = Math.max(u.block, 3)
  else if (u.range < 2) u.range = 1.4
}
// Choose the healthiest defender among equally close anchors. Never follow a dead anchor.
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export function orders(kin, foes, t) {
  const tanks = kin.filter(frontline)
  const lead = tanks.sort(
    (a, b) => Number(b.line === 0) - Number(a.line === 0) || b.x - a.x || b.hp - a.hp,
  )[0]

  const clusters = new Map()
  for (const target of foes) {
    const crowd = foes.filter((x) => dist(x, target) < 1.65).length
    clusters.set(target, crowd + (lead && dist(target, lead) < 1.8 ? 1 : 0))
    if (lead && target.range < 2 && dist(target, lead) < 2.35 && !(target.until > t)) {
      target.taunt = lead
      target.until = t + 12
    }
  }
  for (const a of kin) {
    if (!a.king || frontline(a)) continue
    const melee = a.range < 2
    const anchor = lead || a
    a.anchor = anchor
    a.hold = melee && !!lead && a.x > anchor.x + (a.hold ? -0.22 : 0.12)
    if (melee) continue
    let best = -Infinity
    a.focus = null
    for (const x of foes) {
      if (dist(a, x) > a.range) continue
      const score =
        a.line === 4 ? x.atk + x.range * 4 - (x.hp / x.max) * 3 : clusters.get(x) * 4 - dist(x, anchor)
      if (score > best) {
        best = score
        a.focus = x
      }
    }
  }
}

// Recruitment cards are always one star. Keep the quick descriptions short enough
// to read on a summon card.
export function summary(u) {
  const brief = {
    '대검 참격': '범위 검격',
    '연속 베기': '추가 타격',
    '방패 강타': '기절',
    혼절: '긴 기절',
    '이중 사격': '추가 화살',
    '약점 사격': '방어 감소',
    꿰뚫기: '직선 관통',
    '다중 사격': '최대 4명',
    '응급 치유': '부상자 회복',
    쇠약: '피해 증폭',
    속박: '이동 봉쇄',
    흡혈: '체력 회복',
    출혈: '지속 피해',
    '피의 쐐기': '방어 감소',
    '지면 분쇄': '광역 기절',
    균열: '방어 감소',
    '사슬 견인': '원거리 적 끌기',
    충격파: '광역 기절',
    '황제의 검격': '광역 공격',
    '황금 방벽': '아군 보호',
    휠윈드: '주변 공격',
    '왕의 심판': '기절',
    '종말의 불꽃': '광역 공격',
    낙인: '피해 증폭',
    '연쇄 화염': '최대 3명',
    빙결진: '광역 기절',
    '마력 강탈': '흡혈 기절',
    포식: '흡혈',
    '심연의 포효': '광역 약화',
  }
  return skillText(u).map((name) => (brief[name] ? name + ' · ' + brief[name] : name))
}
