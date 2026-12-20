export const names =
  '해골병사 해골궁수 늑대 박쥐 슬라임 독거미 오크 고블린 트롤 주술사 화염정령 골렘 오우거왕 거미여왕 고대드래곤'.split(
    ' ',
  )
export const grades = ['일반', '고급', '희귀', '정예', '희귀 정예', '보스']
export const colors = ['#e1e4ee', '#7ce791', '#63baff', '#c589ff', '#ffae51', '#ff555d']
export const stats = [
  [185, 16, 30, 1.3, 0.9, 1.5, 2],
  [95, 22, 5, 1.4, 4, 1.4, 0],
  [120, 17, 8, 0.9, 0.9, 2.6, 0],
  [90, 14, 5, 0.8, 1, 2.5, 0],
  [155, 12, 10, 1.5, 0.9, 1.2, 1],
  [105, 12, 5, 1.1, 3, 1.6, 0],
  [155, 24, 15, 1.4, 1, 1.7, 1],
  [90, 19, 5, 1.6, 3.5, 1.6, 0],
  [210, 17, 12, 1.7, 1, 1.3, 2],
  [100, 12, 5, 1.5, 3.5, 1.5, 0],
  [90, 23, 5, 1.7, 4, 1.3, 0],
  [245, 15, 38, 1.9, 1, 1.1, 3],
  [330, 32, 22, 1.8, 1.2, 1.35, 3],
  [235, 22, 12, 1.3, 3.5, 1.45, 0],
  [270, 32, 16, 1.6, 3, 1.6, 0],
]
export const skills = [
  '3타마다 기절',
  '4타 직선 관통',
  '3초 후 후열 도약',
  '흡혈 35%',
  '사망 시 둘로 분열',
  '독 5중첩 폭발',
  '빈사 시 광폭화',
  '3타 광역 폭탄',
  '초당 체력 2% 회복',
  '3초마다 아군 치료',
  '화염 폭발',
  '광역 기절',
  '대지 강타',
  '속박과 거미 소환',
  '비행과 브레스',
]
export const gifts = [
  '5초 방어 +20',
  '4타 후방 화살',
  '4타 추가 공격',
  '흡혈 15%',
  '사망 시 분열',
  '독 중첩',
  '광폭 공속 +25%',
  '4타 폭탄',
  '초당 1% 회복',
  '5초마다 치료',
  '5타 화염 폭발',
  '5타 기절',
  '4타 충격파',
  '첫 공격 거미 2마리',
  '4타 용염 폭발',
]
export const upgrades = [
  ['기사 · 저지 +1', '죽음의 기사 · 광역 기절'],
  ['3타 관통', '인접 화살'],
  ['착지 2연타', '펜리르 · 재도약'],
  ['흡혈 보호막', '빈사 무적'],
  ['3마리 분열', '분열체 저지'],
  ['독 2중첩', '광역 독 폭발'],
  ['70% 광폭', '인접 타격'],
  ['폭탄 반경 증가', '2타 폭탄'],
  ['저지 +1', '빈사 재생 강화'],
  ['2인 치료', '해독'],
  ['화염지대', '4초 주기'],
  ['단일 기절', '기절 시 보호막'],
]
export const pairs = [
  [0, 6],
  [5, 4],
  [2, 1],
]
export const specials = {
  0: '거대 해골 기사',
  6: '파괴의 광전사',
  5: '맹독 여왕',
  4: '증식 슬라임',
  2: '화염 펜리르',
  1: '용염 궁수',
}
export const burst = {
  0: '시작 보호막',
  6: '전방 참격',
  5: '맹독 전파',
  4: '체력 감소 시 분열',
  2: '도약 화염길',
  1: '관통 폭발',
}
const titles = [
  ['해골 기사', '죽음의 기사'],
  ['망령 궁수', '명계의 명사수'],
  ['서리 늑대', '펜리르'],
  ['흡혈 박쥐', '밤의 군주'],
  ['수정 슬라임', '군체의 핵'],
  ['독침 거미', '역병의 직조자'],
  ['오크 전사', '피의 족장'],
  ['고블린 폭파병', '폭탄 대장'],
  ['트롤 수호병', '불사의 파수꾼'],
  ['혼령술사', '대주술사'],
  ['홍염 정령', '태양의 화신'],
  ['룬 골렘', '성채 거신'],
]
export const name = (u) =>
  u.title
    ? u.title
    : u.special
      ? specials[u.k] + (['', '', ' · 각성', ' · 초월'][u.lv] || '')
      : u.lv > 1
        ? titles[u.k][u.lv - 2]
        : names[u.k]
export function skill(u) {
  if (!(u.lv > 1)) return skills[u.k]
  const final = u.lv === 3
  return [
    final ? '3타 광역 기절 · 저지 +1' : '3타 기절 · 저지 +1',
    '3타 관통' + (final ? ' · 인접 화살' : ''),
    '도약 2연타' + (final ? ' · 첫 처치 후 재도약' : ''),
    '흡혈 35% · 보호막' + (final ? ' · 빈사 무적' : ''),
    final ? '저지 분열체 3마리' : '사망 시 셋으로 분열',
    '독 2중첩 · ' + (final ? '광역 폭발' : '5중첩 폭발'),
    '체력 70% 광폭' + (final ? ' · 인접 타격' : ''),
    (final ? '2' : '3') + '타 광역 폭탄 · 반경 1.8',
    '저지 +1 · 재생 2%' + (final ? ' · 빈사 2배' : ''),
    '2인 치료' + (final ? ' · 해독' : ''),
    (final ? '4' : '5') + '초마다 폭발 · 화염지대',
    '단일 적도 광역 기절' + (final ? ' · 보호막' : ''),
  ][u.k]
}
export const front = [0, 6, 4, 8, 11],
  back = [1, 5, 7, 10],
  teams = [
    [2, 2, 6, 6],
    [11, 8, 9, 1],
    [7, 7, 10, 0, 0],
  ]
export const tactics = ['돌파대', '철벽대', '포격대']
const family = [0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 2, 2]
export const cap = (r) => 2 + [3, 6, 9, 13, 17, 26].filter((n) => n <= r).length
export const table = [
  null,
  [3, 3, 38, 35],
  [3, 4, 42, 38],
  [4, 4, 46, 42],
  [4, 5, 48, 45],
  [5, 5, 47, 43],
  [5, 5, 51, 47],
  [5, 6, 54, 50],
  [6, 6, 56, 52],
  [6, 7, 58, 54],
  [2, 2, 55, 48],
  [8, 8, 43, 39],
  [6, 7, 70, 64],
  [7, 8, 76, 70],
  [7, 8, 82, 76],
  [8, 9, 110, 102],
]
// Soulbound stone campaign: [enemy HP %, attack %] from round six.
export const pressure = [
  [139, 125],
  [139, 126],
  [135, 122],
  [151, 137],
  [149, 134],
  [159, 144],
  [153, 139],
  [163, 151],
  [170, 158],
  [174, 160],
]
export const volley = 0.75
export function danger(s) {
  if ((!s.stones && s.mp == null) || s.r < 6) return []
  const row = (s.r - 5) % 5
  return [row, (row + 2) % 5]
}
export function rng(seed, r = 0, stream = 0) {
  let x = (seed ^ Math.imul(r, 1597334677) ^ Math.imul(stream, 3812015801)) >>> 0
  return (n) => {
    x = (x + 0x6d2b79f5) | 0
    let z = Math.imul(x ^ (x >>> 15), x | 1)
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61)
    return Math.floor((((z ^ (z >>> 14)) >>> 0) / 4294967296) * n)
  }
}
export function unit(id, k, g, pos) {
  return { id, k, g, pos, lv: 1, gift: -1, special: false }
}
export function wave(s) {
  const r = s.r,
    d = rng(s.seed, r, 1),
    pick = (a) => a[d(a.length)],
    [lo, hi] = table[r] || [cap(r) + 1, cap(r) + 2],
    n = (s.stones || s.mp != null) && r === 10 ? 5 : lo + d(hi - lo + 1)
  const pool = [0, 6, 3, 1, 7, 2, 4, 5, 8, 9, 10, 11].slice(0, [0, 3, 5, 7, 8, 8][r] ?? 12)
  if (r === 11) pool.splice(0, 12, 0, 3, 6, 7)
  const a = [],
    count = (k) => a.filter((x) => x === k).length
  const allowed = (k) => count(k) < (k === 9 || (r <= 10 && [2, 10, 11].includes(k)) ? 1 : r === 11 ? 3 : 2)
  const add = (list) => a.push(pick(list.filter(allowed)))
  if (r === 9) a.push(s.candidate)
  if (r === 5) for (let j = 0; j < 3; j++) add([0, 6, 3])
  if (r === 7) add(back)
  if (r === 12) {
    if (d(2)) a.push(2, 2)
    else for (let i = 0; i < 4; i++) add(back)
  }
  if (r === 13) a.push(2)
  if (r === 14) a.push(9)
  if (r === 15) a.push(...teams[s.team])
  while (a.filter((k) => front.includes(k)).length < ([4, 8, 14, 15].includes(r) ? 2 : 1))
    add(pool.filter((k) => front.includes(k)))
  while (a.length < n)
    add(
      pool.filter(
        (k) =>
          !back.includes(k) ||
          ![2, 7].includes(r) ||
          a.filter((x) => back.includes(x)).length < (r === 2 ? 1 : 2),
      ),
    )
  const tier = r <= 5 ? 0 : r <= 11 ? 1 : 2
  const units = a.map((k, i) => unit(100 + i, k, 0, -1))
  const forced = r === 9 && !s.rare
  if (forced) units[0].g = 2
  let left = tier + 1 - Number(forced)
  const bag = units.filter((u) => !u.g)
  while (bag.length && left) {
    const u = bag.splice(d(bag.length), 1)[0],
      x = d(1000)
    u.g = [
      [840, 940, 980, 995],
      [720, 870, 950, 990],
      [600, 780, 900, 970],
    ][tier].filter((t) => x >= t).length
    if (u.g) left--
  }
  if (r % 10 === 0) units.push(unit(120, 12 + ((s.boss - 12 + r / 10 - 1) % 3), 5, -1))
  const occupied = new Set()
  for (const u of units.slice().sort((a, b) => (b.k === 2) - (a.k === 2))) {
    const col = u.k === 2 ? 9 : stats[u.k][4] > 2 ? 9 : front.includes(u.k) || u.k === 12 ? 6 : 7
    const cells = Array.from({ length: 20 }, (_, i) => 6 + (i % 4) + 10 * Math.floor(i / 4)).filter(
      (x) => !occupied.has(x),
    )
    const cost = (x) =>
      Math.abs((x % 10) - col) * 10 +
      (u.k === 2 ? -Math.abs(Math.floor(x / 10) - 2) * 2 : r === 11 ? Math.abs(Math.floor(x / 10) - 2) : 0)
    const best = Math.min(...cells.map(cost))
    u.pos = pick(cells.filter((x) => cost(x) === best))
    occupied.add(u.pos)
  }
  if ((s.stones || s.mp != null) && r >= 6) for (const u of units) if (u.k < 12) u.pressure = pressure[r - 6]
  if (s.mp != null && r >= 12) {
    const scale = r <= 15 ? [158, 161, 163, 163][r - 12] : 164 + Math.floor((r - 16) * 3.85)
    for (const u of units) if (u.k < 12) u.pressure = [scale, scale - 15]
  }
  return units
}
export function start(seed) {
  const d = rng(seed, 0, 3),
    boss = 12 + d(3)
  const s = {
    version: 1,
    seed,
    r: 1,
    level: 2,
    phase: 'prep',
    life: 3,
    boss,
    candidate: pairs[boss - 12][d(2)],
    team: d(3),
    next: 3,
    army: [unit(1, 0, 0, 13), unit(2, 0, 0, 33)],
    souls: [],
    rare: false,
    evolved: false,
    history: [],
    uses: [],
    guarantees: [],
  }
  s.enemy = wave(s)
  return s
}
export const field = (s) => s.army.filter((u) => u.pos >= 0)
export function move(s, id, pos, swap) {
  const a = s.army.find((u) => u.id === id),
    b = s.army.find((u) => (swap ? u.id === swap : pos >= 0 && u.pos === pos))
  if (!a || s.phase !== 'prep' || !Number.isInteger(pos) || pos < -1 || pos >= 50 || pos % 10 > 3)
    return false
  if (
    !b &&
    ((a.pos < 0 && pos >= 0 && field(s).length >= cap(s.r)) ||
      (a.pos >= 0 && pos < 0 && s.army.length - field(s).length >= 4))
  )
    return false
  if (b) b.pos = a.pos
  a.pos = pos
  return true
}
export const points = (u, m) =>
  u && m && u.k < 12 && m.k < 12 ? (u.k === m.k ? 3 : family[u.k] === family[m.k] ? 2 : 1) : 0
// Minimize rare materials first, then surplus and the number of souls.
export function recommend(u, souls, pinned) {
  if (!u || u.k >= 12 || u.lv >= 3) return []
  const need = u.lv * 3
  const start = pinned && points(u, pinned) ? [pinned] : []
  const best = new Map([[start.length ? points(u, pinned) : 0, start]])
  const cost = (a) => a.reduce((v, x) => v + (x.g ? 10 ** (x.g + 1) : 0) + 1, 0)
  for (const m of souls) {
    const add = points(u, m)
    if (!add || start.includes(m)) continue
    for (const [n, a] of [...best]) {
      if (n >= need) continue
      const candidate = [...a, m],
        old = best.get(n + add)
      if (!old || cost(candidate) < cost(old)) best.set(n + add, candidate)
    }
  }
  const valid = [...best].filter(([n]) => n >= need)
  const score = ([n, a]) => cost(a) + 10 * (n - need)
  return (valid.sort((a, b) => score(a) - score(b))[0]?.[1] ?? best.get(Math.max(...best.keys()))).map(
    (m) => m.id,
  )
}
export const key = (m) => m.k * 10 + m.g
export function use(s, mode, id, ids = []) {
  const u = s.army.find((x) => x.id === id),
    ms = ids.map((i) => s.souls.find((x) => x.id === i)),
    m = ms[0]
  if (s.phase !== 'prep' || new Set(ids).size !== ids.length || ms.some((x) => !x)) return false
  if (mode === 'dismiss') {
    if (!u || s.army.length === 1 || ids.length) return false
    s.army.splice(s.army.indexOf(u), 1)
  } else if (mode === 'revive' || mode === 'fusion') {
    if (mode === 'fusion' && (ms.length !== 2 || !pairs[ms[1].k - 12]?.includes(m.k))) return false
    if ((mode === 'revive' && ms.length !== 1) || s.army.length >= cap(s.r) + 4) return false
    const pos =
      field(s).length < cap(s.r)
        ? [23, 13, 33, 3, 43, 22, 12, 32, 2, 42].find((x) => !s.army.some((u) => u.pos === x))
        : -1
    s.army.push({ ...unit(s.next++, m.k, m.g, pos), special: mode === 'fusion' })
  } else {
    if (!u || u.k >= 12 || !m) return false
    if (mode === 'gift' && ms.length === 1 && u.k !== m.k) u.gift = m.k
    else if (mode === 'special' && ms.length === 1 && !u.special && pairs[m.k - 12]?.includes(u.k))
      u.special = true
    else if (
      mode === 'evolve' &&
      u.lv < 3 &&
      ms.every((x) => points(u, x) > 0) &&
      ms.reduce((v, x) => v + points(u, x), 0) >= 3 * u.lv
    ) {
      u.lv++
      s.evolved = true
    } else return false
  }
  s.uses.push({ r: s.r, mode, id, k: mode === 'revive' || mode === 'fusion' ? m.k : u.k, materials: ms })
  s.souls = s.souls.filter((x) => !ids.includes(x.id))
  return true
}
export function drops(s, b) {
  const d = rng(s.seed, s.r, 2),
    killed = s.enemy.filter((u) => b.kills.includes(u.id)),
    pending = [],
    r = s.r
  const give = (u, why = '') => pending.push({ id: r * 1000 + u.id, k: u.k, g: u.g, source: u.id, why })
  for (const u of killed) {
    const roll = d(100)
    if (u.k >= 12) {
      if (b.win) give(u, '보스')
    } else if (r === 9 && u.id === 100) give(u, '후보')
    else if (roll < [50, 45, 40, 40, 50][u.g]) give(u)
  }
  const rest = killed.filter((x) => !pending.some((m) => m.source === x.id))
  while (b.win && rest.length && pending.length < (r === 1 ? 2 : 1))
    give(rest.splice(d(rest.length), 1)[0], '최소 보상')
  if (r === 4 && !s.evolved && ![...s.souls, ...pending].some((x) => !x.k && !x.g))
    give({ id: 900, k: 0, g: 0 }, '튜토리얼')
  if (r === 10 && b.win && s.deferred) give({ ...s.deferred, id: 901 }, '후보 이월')
  return pending
}
export function settle(s, b) {
  if (s.phase !== 'battle' || s.history.some((h) => h.r === s.r) || b.r !== s.r) return false
  const loot = drops(s, b),
    fatal = s.r % 5 === 0
  if (!b.win && !fatal) s.life--
  const over = (!b.win && (fatal || !s.life)) || s.r === 15
  if (!over) s.souls.push(...loot)
  if (s.r === 9 && !b.kills.includes(100)) s.deferred = s.enemy[0]
  s.rare ||= loot.some((m) => m.g >= 2)
  s.guarantees.push(...loot.filter((m) => m.why))
  s.history.push({ r: s.r, win: b.win, time: b.time, loot, stats: b.stats, first: b.first, life: s.life })
  s.phase = over ? 'end' : 'result'
  return true
}
export function advance(s) {
  if (s.phase !== 'result') return false
  s.r++
  s.level = cap(s.r)
  s.enemy = wave(s)
  s.phase = 'prep'
  return true
}
