import { limit } from './march.mjs'
import { grant, gatePool } from './expedition.mjs'
import { rollMark, planMarks } from './imprint.mjs'
import { rng } from '../game.mjs'
import { undead } from '../campaign.mjs'
import { dress, myth } from './roster.mjs'
export const cost = 3
export const states = ['안정', '활성', '공명', '최대 공명', '과부하', '붕괴']
// Opening-wave weights in basis points. Miss and artifact remain the first two bands.
export const MISS = -2
export const ITEM = -1
export const rates = [
  [1800, 200, 6000, 1700, 250, 45, 5],
  [2800, 200, 4600, 1900, 400, 90, 10],
  [3800, 200, 3200, 2000, 650, 135, 15],
  [800, 200, 6000, 3000, 0, 0, 0],
  [6800, 200, 1500, 1000, 400, 90, 10],
  [8800, 200, 600, 300, 50, 45, 5],
  [6800, 200, 0, 0, 2800, 180, 20],
]
export const limits = [
  [8, 26],
  [10, 29],
  [11, 31],
  [16, 41],
  [22, 50],
]
export const goal = (u) => (u?.origin != null ? limits[u.g][u.lv - 1] : undefined)
export const baseGain = (u) => 2 + u.g
export const gain = (u) => baseGain(u) + (u.bonusLV || 0) + Math.floor((u.abs - 1 - (u.unearned || 0)) * 0.9)
export function result(row, n) {
  for (let i = 0; i < row.length; i++) {
    n -= row[i]
    if (n < 0) return i + MISS
  }
  throw Error('Invalid summon distribution')
}
export const drawCost = (s) => cost - Number((!s.attempted && s.artifacts?.includes('coupon')) || false)
export function odds(s, index) {
  const row = rates[index].slice()
  // Scale against the entire expedition, including waves after a region reset.
  // Keep stabilization low-grade only and preserve the deep gate's 30% success.
  if (index !== 3 && s.r > 1) {
    const progress = Math.min(1, (s.r - 1) / (limit(s) - 1))
    const scale = index === 5 ? 0.3 : index === 4 ? 0.65 : 1
    const legendary = Math.round(480 * progress * scale)
    const mythical = Math.round(104 * progress * scale)
    row[index === 6 ? 4 : 2] -= legendary + mythical
    row[5] += legendary
    row[6] += mythical
  }
  if (s.nodes?.includes('hunt')) {
    row[0] -= 100
    row[1] += 100
  }
  if (s.nodes?.includes('luck') && row[2] >= 100) {
    row[2] -= 100
    row[3] += 100
  }
  return row
}
export function rollGate(s, mode) {
  const price = drawCost(s)
  const index = s.gate
  if (s.mp < price || (index === 3 && !['safe', 'deep'].includes(mode)) || (index !== 3 && mode != null))
    return false
  s.attempted = true
  s.paid = price
  const random = rng(s.seed, ++s.draw, 44)
  let g = result(odds(s, mode === 'deep' ? 6 : index), random(10000))
  s.refund = mode === 'deep' && g >= 0 && s.artifacts?.includes('abyss') ? price : 0
  if (g === MISS && s.artifacts.includes('wellspring') && rng(s.seed, s.draw, 8101)(100) < 18)
    s.refund = price
  if (!s.refund && g === MISS && s.artifacts?.includes('gamble') && s.refunds < 2) {
    s.refunds++
    s.refund = 1
  }
  if (g === MISS && !s.refund && s.nodes?.includes('refund') && rng(s.seed, s.draw, 7816)(100) < 12)
    s.refund = 1
  s.mp -= price - s.refund
  s.lastGate = index
  if (index === 3 || g >= 0) s.gate = Math.min(5, index + 1)
  delete s.lastItem
  delete s.lastProc
  if (g === ITEM) {
    const pool = gatePool(s)
    const k = pool[rng(s.seed, s.draw, 7811)(pool.length)] ?? 'complete'
    if (k === 'complete') s.mp++
    else grant(s, k)
    s.itemDraws++
    s.lastItem = k
    return true
  }
  if (g === MISS) {
    s.misses++
    return true
  }
  const proc = []
  const lucky = (id, n, stream) => s.artifacts.includes(id) && rng(s.seed, s.draw, stream)(100) < n
  if (g < 4 && lucky('contract', 10, 7812)) {
    g++
    proc.push('contract')
  }
  const o = g === 4 ? myth[random(3)] : random(5)
  s.offer = [dress(undead(-10, o, g, random(5)))]
  s.offer[0].mark = rollMark(s.seed, s.draw)
  const a = s.offer[0]
  if (lucky('crown', 5, 7813)) {
    a.abs = limits[g][0]
    proc.push('crown')
  }
  if (g && lucky('script', 10, 7814)) {
    Object.assign(a, planMarks(a, rollMark(s.seed + 17, s.draw)).fields)
    proc.push('script')
  }
  if (!s.refund && lucky('purse', 15, 7815)) {
    s.refund = 1
    s.mp++
    proc.push('purse')
  }
  if (s.artifacts.includes('spark')) {
    s.sparkCount = ((s.sparkCount || 0) + 1) % 4
    if (!s.sparkCount) {
      a.bonusLV = 1
      proc.push('spark')
    }
  }
  // Presentation only. A rare arrival can reopen the gate without rerolling.
  if (g === 2 && rng(s.seed, s.draw, 9501)(100) < 25) a.reopen = true
  const mirror = lucky('mirror', 8, 7817)
  const pair = g < 2 && rng(s.seed, s.draw, 9502)(100) < 2
  if (mirror || pair) {
    a.pairDraw = s.draw
    s.twin = { ...a, id: -11, transfers: [...(a.transfers || [])] }
    if (mirror) proc.push('mirror')
    else s.twin.naturalTwin = true
  }
  if (proc.length) s.lastProc = proc
  s.found[g]++
  return true
}
export const kinship = (n) => [0, 5, 9, 13][Math.min(3, Math.floor(n / 2))]
