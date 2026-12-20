import { front, rng, stats } from '../game.mjs'

// Enemy kind IDs follow roster.enemies. Reserve the middle of the roster for
// signature units so later regions can still dress the captain and the flank.
export const squads = {
  wall: {
    name: '왕국 철벽 부대', threat: '방패와 재생', core: [4, 8],
    pool: [0, 1, 4, 5, 6, 8, 9], color: '#aad6ff',
    advice: '방패병이 앞을 막고 중갑기사가 체력을 회복합니다. 방어 감소와 집중 공격을 활용하세요.',
  },
  volley: {
    name: '왕실 저격 부대', threat: '관통 사격', core: [1, 1],
    pool: [0, 3, 4, 5, 5, 6, 8], color: '#8ef2c5',
    advice: '궁수가 첫 사격부터 관통합니다. 전열과 후열을 일직선에 세우지 마세요.',
  },
  ambush: {
    name: '용사의 암살단', threat: '후열 급습', core: [2, 3],
    pool: [0, 1, 2, 3, 4, 5, 6], color: '#dfbbff',
    advice: '기습병이 후열로 도약하고 암살자는 흡혈합니다. 후열 가까이에 호위할 병사를 두세요.',
  },
  siege: {
    name: '이단 토벌대', threat: '폭탄과 화염', core: [7, 10],
    pool: [0, 1, 3, 4, 6, 7, 10], color: '#ffb38b',
    advice: '폭탄병과 화염술사가 범위 피해를 줍니다. 병사 사이에 간격을 두세요.',
  },
  order: {
    name: '왕국 성기사단', threat: '치료와 재생', core: [8, 9],
    pool: [0, 1, 3, 4, 5, 6, 8], color: '#ffdc89',
    advice: '사제가 다친 병사를 치료합니다. 회복을 줄이는 상흔 각인이나 후열 공격을 활용하세요.',
  },
}
const keys = Object.keys(squads)
export const themeRate = r => r <= 5 || r % 5 === 0 ? 0 : r <= 10 ? 20 : r <= 20 ? 40 : r <= 40 ? 60 : 75

// Independent streams allow retries, save reloads and direct wave previews
// to agree without using the summon RNG or persisting a second timeline.
export function squadKey(seed, round) {
  let last
  for (let r = 6; r <= round; r++) {
    const roll = rng(seed, r, 9301)
    if (roll(100) >= themeRate(r)) continue
    const choices = keys.filter(key => key !== last)
    last = choices[roll(choices.length)]
    if (r === round) return last
  }
  return null
}

export function assignSquad(s, units) {
  const key = squadKey(s.seed, s.r)
  if (!key || units.length < 4 || units.some(u => u.champion || u.k >= 12)) return units
  const roll = rng(s.seed, s.r, 9302)
  const pick = list => list[roll(list.length)]
  const {core, pool} = squads[key]
  const kinds = [...core]
  const allowed = k => kinds.filter(x => x === k).length < (k === 9 || (s.r <= 10 && [2, 10].includes(k)) ? 1 : 2)
  while (kinds.length < units.length) {
    const needFront = kinds.filter(k => front.includes(k)).length < 2
    kinds.push(pick(pool.filter(k => allowed(k) && (!needFront || front.includes(k)))))
  }
  const rest = kinds.slice(core.length)
  // Leave an ordinary frontliner in the commander slot when the core permits it.
  const lead = rest.findIndex(k => front.includes(k))
  const order = [rest.splice(lead < 0 ? 0 : lead, 1)[0], ...core, ...rest]
  const cells = Array.from({length:20}, (_,i) => 6 + i%4 + 10*Math.floor(i/4))
  const team = units.map((u,i) => ({...u, k:order[i], squad:key}))
  for (const u of [...team].sort((a,b) => Number(b.k === 2) - Number(a.k === 2))) {
    const col = u.k === 2 || stats[u.k][4] > 2 ? 9 : front.includes(u.k) ? 6 : 7
    const cost = cell => Math.abs(cell%10 - col)*10 - (u.k === 2 ? Math.abs(Math.floor(cell/10)-2) : 0)
    const best = Math.min(...cells.map(cost))
    u.pos = pick(cells.filter(cell => cost(cell) === best))
    cells.splice(cells.indexOf(u.pos),1)
  }
  return team
}
