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
  [1800, 200, 6050, 1700, 250, 0, 0],
  [2800, 200, 4700, 1900, 400, 0, 0],
  [3800, 200, 3350, 2000, 650, 0, 0],
  [800, 200, 6000, 3000, 0, 0, 0],
  [6800, 200, 1600, 1000, 400, 0, 0],
  [8800, 200, 650, 300, 50, 0, 0],
  [6800, 200, 0, 0, 3000, 0, 0],
]
export const limits = [
  [8, 26],
  [10, 29],
  [11, 31],
  [16, 41],
  [22, 50],
]
// Two-star practice counts toward combat readiness but cannot promote a unit.
export const combatLevel = u => u.lv===2 && u.preStudy
  ? Math.min(limits[u.g][1]-1,u.abs+Math.floor(u.preStudy/100)) : u.abs
export const goal = (u) => (u?.origin != null ? limits[u.g][u.lv - 1] : undefined)
export const baseGain = (u) => (2 + u.g) * (u.id === -11 && u.naturalTwin && u.g < 3 ? 0.5 : 1)
export const gain = (u) => baseGain(u) + (u.bonusLV || 0) + Math.floor((u.abs - 1 - (u.unearned || 0)) * 0.9)
export function result(row, n) {
  for (let i = 0; i < row.length; i++) {
    n -= row[i]
    if (n < 0) return i + MISS
  }
  throw Error('Invalid summon distribution')
}
export const drawCost = (s) => s.diceMode?1:cost - Number((!s.attempted && s.artifacts?.includes('coupon')) || false)
// First arrivals never carry legendary or mythic grades.
export const twinGrades = [4000,3846,2000,125,29] // basis points
export function twinGrade(n, safe=false) {
  if (safe) return n < 5000 ? 0 : 1
  return result([0,0,...twinGrades],n)
}
export function odds(s,index) {
  const row = rates[index].slice()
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
    s.waveMisses=(s.waveMisses||0)+1
    return true
  }
  const proc = []
  const lucky = (id, n, stream) => s.artifacts.includes(id) && rng(s.seed, s.draw, stream)(100) < n
  const promoted = lucky('contract', 10, 7812)
  const extraTraining = promoted && g===2
  if (promoted) {
    if (!extraTraining) g++
    proc.push('contract')
  }
  const o = random(5)
  s.offer = [dress(undead(-10, o, g, random(5)))]
  s.offer[0].mark = rollMark(s.seed, s.draw)
  const a = s.offer[0]
  if (extraTraining) {
    a.contractTraining = true
    a.bonusLV = 1
  }
  if (lucky('crown', 5, 7813)) {
    a.abs = limits[g][0]
    proc.push('crown')
  }
  if (g && lucky('script', 10, 7814)) {
    const gift = planMarks(a, rollMark(s.seed + 17, s.draw))
    Object.assign(a, gift.changed ? gift.fields : planMarks(a, a.mark).fields)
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
      a.bonusLV = (a.bonusLV || 0) + 1
      proc.push('spark')
    }
  }
  // Roll conditional on a unit, to give 12% per paid attempt (10% at collapse).
  const pool = 10000 - odds(s,mode==='deep'?6:index)[0] - odds(s,mode==='deep'?6:index)[1]
  const pair = rng(s.seed,s.draw,9601)(pool) < 1200
  const mirror = !pair && lucky('mirror',8,7817)
  if (pair || mirror) {
    a.pairDraw = s.draw
    const roll = rng(s.seed,s.draw,9602)
    const grade = mirror ? g : twinGrade(roll(10000),mode==='safe')
    const origin = grade===4 ? myth[roll(myth.length)] : o
    s.twin = mirror ? {...a,id:-11,transfers:[...(a.transfers||[])]}
      : {...dress(undead(-11,origin,grade,roll(5))), mark:rollMark(s.seed+9603,s.draw),naturalTwin:true,pairDraw:s.draw}
    if (mirror) proc.push('mirror')
    s.bonusUnits = (s.bonusUnits || 0)+1
    s.found[grade]++
  }
  if (proc.length) s.lastProc = proc
  s.found[g]++
  return true
}
export const kinship = (n) => [0, 5, 9, 13][Math.min(3, Math.floor(n / 2))]
