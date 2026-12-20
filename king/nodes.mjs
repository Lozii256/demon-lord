// Stable keys prevent reassignment of the retired numerical upgrades.
export const nodes = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'].map((rank, i) => ({
  id: 'slot' + (i + 1),
  cost: [18, 34, 58, 100][i],
  name: '군단 확장 ' + rank,
  effect: '출전 한도 ' + (i + 4) + '명 → ' + (i + 5) + '명',
  requires: i ? 'slot' + i : null,
}))
export const trainingNodes = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'].map((rank, i) => ({
  id: 'training' + (i + 1),
  cost: [10, 20, 30, 40][i],
  name: '군단 훈련 ' + rank,
  effect: '강화 +5% · ' + (5 + i) + '명 이상 추가 +5%',
  requires: i ? 'training' + i : null,
}))
export const utilityNodes = [
  ['luck', '마계의 문', 30, '일반 → 고급 확률 1%p 이동'],
  ['ink', '각인 연구', 20, '능력치 각인의 이점 10% 강화'],
  ['hunt', '유물 탐색', 25, '문 유물 +1%p · 중간 보스 +5%p'],
  ['refund', '마력 제어', 25, '실패 시 12% 확률로 1 MP 환급'],
  ['trade', '상인 협약', 15, '상품 4개 · 각각 1 MP 할인'],
  ['manual', '전투 교본', 35, '특화·각성 14 / 32 / 54 · 쉬움 13 / 25 / 36'],
].map(([id, name, cost, effect]) => ({ id, name, cost, effect }))
export const allNodes = [...nodes, ...trainingNodes, ...utilityNodes]
const retiredCost = 25
export const has = (s, id) => s?.nodes?.includes(id) ?? false
function rank(s, track) {
  const next = track.findIndex((n) => !has(s, n.id))
  return next < 0 ? track.length : next
}
export const slotLimit = (s) => 4 + rank(s, nodes)
export const trainingRank = (s) => rank(s, trainingNodes)
export function trainingRate(s) {
  const level = trainingRank(s)
  return 5 * (level + Math.min(level, Math.max(0, s.army.length - 4)))
}
// Existing over-cap armies can finish the current run without losing a soldier.
export const capacity = (s) => Math.max(slotLimit(s), s.army.length)
export function progression(s) {
  const owned = s?.nodes ?? []
  const retired = new Set(owned.filter((id) => Number.isInteger(id) && id >= 0 && id < 4))
  const unspent = s?.stones ?? Math.max(0, (s?.medals || 0) - retired.size) * retiredCost
  return {
    stones: unspent + retired.size * retiredCost,
    nodes: [
      ...nodes.slice(0, slotLimit(s) - 4),
      ...trainingNodes.slice(0, trainingRank(s)),
      ...utilityNodes.filter((n) => has(s, n.id)),
    ].map((n) => n.id),
  }
}
export function canLearn(s, i) {
  const n = allNodes[i]
  if (!Number.isInteger(i) || !n || has(s, n.id) || !(s.stones >= n.cost)) return false
  return (
    i >= nodes.length + trainingNodes.length ||
    (i < nodes.length ? i === slotLimit(s) - 4 : i === nodes.length + trainingRank(s))
  )
}
export function learn(s, i) {
  if (!canLearn(s, i)) return false
  s.stones -= allNodes[i].cost
  s.nodes = allNodes.filter((n, index) => index === i || has(s, n.id)).map((n) => n.id)
  s.level = capacity(s)
  return true
}

export function resetNodes(s) {
  if (s.phase !== 'end' || !s.nodes.length) return false
  s.stones += allNodes.filter((n) => has(s, n.id)).reduce((sum, n) => sum + n.cost, 0)
  s.nodes = []
  s.level = capacity(s)
  return true
}
