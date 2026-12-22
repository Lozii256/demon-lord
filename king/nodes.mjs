import {handStudies,studyProgress,studyReady} from './hand-studies.mjs'
import {pactNodes, activePact, pacts, pactRank} from './pacts.mjs'
export const trainingNodes = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'].map((rank, i) => ({
  id: 'training' + (i + 1),
  cost: [1, 2, 3, 5][i],
  name: '군단 훈련 ' + rank,
  effect: '강화 경험치 적립 +5% · 인원 무관',
  requires: i ? 'training' + i : null,
}))
export const utilityNodes = [
  ['luck', '행운의 눈', 1, '일반 → 고급 확률 1%p 이동'],
  ['ink', '각인 연구', 1, '능력치 각인의 이점 10% 강화'],
  ['hunt', '유물 탐색', 2, '상점 유물 등장 +5%p'],
  ['refund', '행동력 회수', 2, '실패 시 12% 확률로 행동력 1 환급'],
  ['trade', '상인 협약', 1, '상품 4개 · 각각 1 골드 할인'],
  ['manual', '전투 교본', 3, '특화·각성 14 / 32 / 54 · 쉬움 13 / 25 / 36'],
].map(([id, name, cost, effect]) => ({ id, name, cost, effect }))
const advanced = [
 ['luck2','행운 강화','luck','일반 병사 고급 승급 확률 1% → 3%'],
 ['ink2','각인 보급','ink','세 쌍으로 병사 소환 시 재료 레벨 +1'],
 ['hunt2','유물 추적','hunt','상점 유물 등장 확률 30% → 35%'],
 ['refund2','행동 회복','refund','꽝 행동력 환급 확률 12% → 15%'],
 ['trade2','보석 감정','trade','주사위 골드 보상 시 20% 확률로 1골드 추가'],
 ['manual2','정예 교본','manual','고급 이상 병사 소환 시 10% 확률로 재료 레벨 +1'],
].map(([id,name,requires,effect])=>({id,name,requires,effect,cost:3}))
export const coreNodes = [...trainingNodes, ...utilityNodes,...advanced]
export const allNodes = [...trainingNodes,...utilityNodes,...pactNodes,...advanced,...handStudies]
const retiredCost = 25
export const has = (s, id) => s?.nodes?.includes(id) ?? false
function rank(s, track) {
  const next = track.findIndex((n) => !has(s, n.id))
  return next < 0 ? track.length : next
}
export const slotLimit = () => 8
export const trainingRank = s => rank(s, trainingNodes)
export const trainingRate = s => 5 * trainingRank(s)
export const capacity = s => Math.max(slotLimit(), s.army.length)
export function progression(s) {
  const owned = s?.nodes ?? []
  const retired = new Set(owned.filter(id=>Number.isInteger(id)&&id>=0&&id<4))
  const balance = (s?.stones ?? Math.max(0,(s?.medals||0)-retired.size)*retiredCost)+retired.size*retiredCost
  const legacy = s?.portal && !s.stoneScale
  const refund = [1,3,5,8].reduce((sum,cost,i)=>sum+(owned.includes('slot'+(i+1))?cost:0),0)
  const nodes=[]
  for(const n of allNodes) if(owned.includes(n.id)&&(!n.requires||nodes.includes(n.requires)))nodes.push(n.id)
  const pact=activePact({nodes,pact:s?.pact})?.id ?? null
  return {...studyProgress(s,nodes),stoneScale:2,stones:(legacy?Math.ceil(balance/5):balance)+refund,nodes,pact}
}
export function setPact(s,i){
  const pact=pacts[i]
  if(!pact||!pactRank(s,pact.id)||s.phase==='battle')return false
  s.pact=s.pact===pact.id?null:pact.id
  return true
}
export function canLearn(s, i) {
  const n = allNodes[i]
  return !!(s.phase!=='battle'&&Number.isInteger(i)&&n&&(!n.study||studyReady(s,n))&&!has(s,n.id)&&s.stones>=n.cost&&(!n.requires||has(s,n.requires)))
}
export function learn(s, i) {
  if (!canLearn(s, i)) return false
  s.stones -= allNodes[i].cost
  if (!s.pact && allNodes[i].pact) s.pact=allNodes[i].pact
  s.nodes = allNodes.filter((n, index) => index === i || has(s, n.id)).map((n) => n.id)
  s.level = capacity(s)
  return true
}

export function resetNodes(s) {
  if (s.phase !== 'end' || !s.nodes.length) return false
  s.stones += allNodes.filter((n) => has(s, n.id)).reduce((sum, n) => sum + n.cost, 0)
  s.nodes = []
  s.pact = null
  s.handResearch = null
  s.level = capacity(s)
  return true
}
