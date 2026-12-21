import {relics,bossChoices,receive} from './dice-relics.mjs'
import { rng } from '../game.mjs'

// Stable string IDs also serve as save keys. Charges live only inside fight().
export const specials = ['drum', 'candle', 'pursuit', 'silence', 'lastStand']
export const fieldBuffs = {
  drum: ['전장의 북', 10, '아군의 기본 공격 횟수가 1부터 시작합니다. 첫 공격은 2회째로 셉니다.', 'flag'],
  candle: ['수호의 촛불', 8, '처음 체력이 절반 이하가 된 생존자에게 보호막 55를 줍니다.', 'fire'],
  pursuit: ['추격의 장화', 7, '적을 처치한 병사는 다음 공격까지 이동 속도가 두 배가 됩니다.', 'ice'],
  silence: ['침묵의 부적', 6, '적의 첫 부상자 치료를 90% 감소시킵니다.', 'dark'],
  lastStand: ['마왕의 깃발', 9, '마지막 한 명이 된 병사가 한 번에 한해 2초간 생존합니다.', 'king'],
  bell: ['새벽종', 12, '군단이 처음 받는 타격 1회를 무효화합니다.', 'helm'],
  salve: ['구급 가방', 10, '처음 체력이 35% 이하가 된 생존자에게 체력 60을 회복합니다.', 'drop'],
  boots: ['바람 장화', 8, '아군의 첫 이동 속도가 2초간 빨라집니다.', 'ice'],
  charm: ['해방의 부적', 9, '군단에 처음 걸리는 기절을 한 번 막습니다.', 'spark'],
  needle: ['반격 바늘', 9, '첫 근접 피격 때 공격자에게 고정 피해 55를 돌려줍니다.', 'sword'],
  wick: ['도깨비 심지', 8, '첫 적 처치 시 부상당한 아군을 각각 20 회복합니다.', 'fire'],
  feather: ['귀환 깃털', 13, '처음 쓰러진 아군 1명이 체력 35로 한 번 일어섭니다.', 'king'],
  stone: ['메아리 돌', 10, '군단의 첫 치명타에 고정 피해 65를 더합니다.', 'gem'],
  lantern: ['파수 등불', 9, '전투 시작 5초 후 가장 위태로운 아군에게 보호막 55를 줍니다.', 'dark'],
}
export const royal = ['standard', 'specter', 'communion', 'wellspring', 'chaos', 'duet', 'resolve']
export const artifacts = {
  standard: ['마왕의 군기', '일반·고급 한 명마다 해당 등급 전원의 체력과 공격 +4% · 최대 24%', 'flag'],
  specter: ['불멸의 왕관', '첫 전사자의 망령이 7초간 원래 공격의 65%로 싸웁니다.', 'king'],
  communion: ['피의 성배', '흡혈량의 35%를 가장 위태로운 다른 아군과 나눕니다.', 'drop'],
  wellspring: ['마력의 심장', '소환 실패 시 18% 확률로 소모 MP 전액 환급 · 다른 환급과 중복 불가', 'gem'],
  chaos: ['혼돈의 계약', '서로 다른 속성 한 종류마다 군단의 기본 공격 간격이 4% 짧아집니다.', 'dark'],
  duet: ['쌍둥이의 운명', '기본 공격 4회마다 같은 직업의 다른 아군 한 명이 직업 기술을 한 번 더 씁니다.', 'spark'],
  resolve: ['최후의 군단', '생명 1개일 때 전투 시작 시 군단 전체에 최대 체력 35% 보호막을 줍니다.', 'helm'],
  return: ['불멸의 군단', '전투마다 처음 쓰러지는 병사 한 명이 체력 25%로 부활합니다.', 'king'],
  blood: ['피의 계약', '모든 병사가 직접 가한 피해의 5%를 흡혈합니다.', 'drop'],
  haste: ['마력 폭주', '군단의 공격 간격이 7% 짧아져 연속 공격 기술도 빨리 발동합니다.', 'fire'],
  common: ['약자의 반란', '일반과 고급 병사의 최대 체력과 공격력이 9% 증가합니다.', 'helm'],
  revenge: [
    '복수의 갑옷',
    '피격 시 직격 피해의 8%를 반사합니다. 가시 각인 보유자는 16%를 반사합니다. 기존 가시와 합산됩니다.',
    'sword',
  ],
  twins: ['쌍둥이 계약', '같은 병종이 둘 이상이면 해당 병사는 전투 시작 시 보호막 45를 얻습니다.', 'spark'],
  gamble: ['도박사의 축복', '매 라운드 처음 두 번의 소환 실패에 각각 1 MP를 돌려받습니다.', 'gem'],
  abyss: ['심연의 부름', '심연에 성공하면 3 MP를 돌려받습니다.', 'dark'],
  echo: ['죽음의 메아리', '아군 병사가 쓰러질 때마다 생존한 병사에게 보호막 45를 줍니다.', 'ice'],
  contract: ['황금 계약서', '첫 병사 10% 승급 · 희귀에 발동하면 강화 재료로 쓸 때 +1 LV', 'scroll'],
  crown: [
    '각성의 왕관',
    '병사 소환 시 5% 확률로 2성 진화 조건을 채웁니다. 영입하면 진로를 선택합니다.',
    'king',
  ],
  banner: ['볼프의 군기', '매 전투 시작 시 최대 체력이 가장 높은 병사에게 보호막 70을 줍니다.', 'flag'],
  net: ['로웬의 그물', '공격력이 가장 높은 병사가 기본 공격 5회마다 대상 주변을 2초간 묶습니다.', 'ice'],
  flame: ['셀린의 화로', '공격력이 가장 높은 병사가 기본 공격 5회마다 부채꼴 범위에 화염을 뿜습니다.', 'fire'],
  wave: ['레온의 검집', '공격력이 가장 높은 병사가 기본 공격 6회마다 전방에 0.5초 기절 충격파를 날립니다.', 'sword'],
  shade: ['그림자 왕관', '공격력이 가장 높은 병사는 시작 후 6초간 직격 피해 +30%.', 'dark'],
  purse: [
    '탐욕의 주머니',
    '병사 소환 시 15% 확률로 1 MP를 돌려받습니다. 심연 전액 환급과 중복되지 않습니다.',
    'bag',
  ],
  script: ['각인의 펜', '고급 이상 소환 시 10% 확률로 빈칸에 각인을 추가합니다. 빈칸이 없거나 중복이면 태생 각인이 성장합니다.', 'book'],
  spark: ['마력 증폭기', '소환 병사 4명마다 네 번째 병사의 강화 재료 가치가 1 LV 증가합니다.', 'spark'],
  moss: ['생명의 이끼', '매 전투 8초 후 살아 있는 병사들의 체력을 각각 25 회복합니다.', 'leaf'],
  pure: ['순혈의 서약', '4인 이상 속성 조합을 이룬 병사는 전투 중 4초마다 체력 28을 회복합니다.', 'drop'],
  mirror: ['쌍생의 인장', '단독 병사 소환 시 8% 확률로 동일 병사 한 명 추가', 'spark'],
  coupon: ['행운의 동전', '웨이브마다 첫 소환 비용이 1 MP 감소합니다.', 'gem'],
  textbook: ['고대의 교본', '3성 병사에게 전달되는 숙련도가 25% 증가합니다.', 'book'],
  heart: ['불사의 심장', '최초로 쓰러질 병사가 3초 동안 버팁니다.', 'drop'],
  scale: ['역린', '피해를 반사하면 공격자 주변의 다른 적에게 반사량 50% 피해를 줍니다.', 'sword'],
  chalice: ['핏빛 성배', '초과 흡혈의 절반을 최대 체력 20%까지 보호막으로 바꿉니다.', 'drop'],
  prism: ['공명의 수정', '같은 속성 4명 이상 시 해당 병사의 공격 기술 피해가 12% 증가합니다.', 'ice'],
  fury: ['광전사의 깃발', '아군 병사가 쓰러질 때 남은 병사들의 공격 속도가 6% 증가합니다. 최대 3회.', 'flag'],
  elite: ['정예 부대', '다섯 명 이하로 출전하면 군단의 최대 체력과 공격력이 13% 증가합니다.', 'king'],
}
// Legacy and dice saves both use 'echo' but refer to different items.
export const diceCatalog=Object.fromEntries(Object.entries(relics).map(([id,[name,,desc]])=>[id,[name,desc,'gem']]))
export const affinityText = [
  ['공격 +10% · 화상', '주변 2명에게 화상 확산', '불붙은 적 처치 시 연쇄 폭발 · 보스 5타 폭발'],
  ['2초간 이동 −10% · 기본 공격 간격 +8%', '5타마다 빙결 · 보스 방어 감소', '해빙 폭발 · 5초마다 눈보라'],
  ['4초 중독 · 최대 2중첩', '독 최대 5중첩', '처치 시 전염 · 보스에게 독 폭발'],
  ['직격 피해 5% 흡혈', '15% 흡혈 · 초과분 보호막', '5타마다 혈기 폭발과 흡혈'],
  ['치명타 10%', '치명타 피해 2배 · 4타마다 그림자 추격', '처형 · 시작 후 6초간 직격 피해 +20%'],
]
function pick(pool, excluded, random, size) {
  const deck = Object.keys(pool).filter((id) => !excluded.includes(id))
  const chosen = []
  while (deck.length && chosen.length < size) chosen.push(deck.splice(random(deck.length), 1)[0])
  return chosen
}
export function stock(s) {
  const random = rng(s.seed, s.r, 7201),
    count = s.nodes?.includes('trade') ? 4 : 3
  const featured = s.r % 5 === 0 ? specials.filter((id) => !s.fieldBuffs.includes(id)) : []
  const offer = []
  if (featured.length) offer.push(featured[random(featured.length)])
  const fit = [
    ...new Set(s.army.map((u) => ['bell', 'stone', 'lantern', 'wick', 'needle'][u.origin])),
  ].filter((k) => k && !s.fieldBuffs.includes(k))
  if (fit.length && random(100) < 40) offer.push(fit[random(fit.length)])
  const ordinary = pick(fieldBuffs, [...s.fieldBuffs, ...specials, ...offer], random, count - offer.length)
  s.shop = [...offer, ...ordinary]
  s.sale = s.shop.length && s.r > 1 && random(100) < 23 ? s.shop[random(s.shop.length)] : null
  s.attempted = false
  s.refunds = 0
}
export const remaining = (s) => Object.keys(s.diceMode?relics:artifacts).filter((id) => !s.artifacts.includes(id))
export const gatePool = (s) => remaining(s).filter((id) => !royal.includes(id))
const regionalReward=s=>{
 const size={easy:10,normal:20,hard:30}[s.mode]
 return s.r===size||s.r===2*size
}
export const dropRate = (s) => s.diceMode?Number(regionalReward(s))*100:(s.r % 5 ? 0 : s.r % 10 ? (s.nodes?.includes('hunt') ? 25 : 20) : 100)
// Keep the probability visible before combat without leaking the actual roll.
export function loot(s) {
  const rate = dropRate(s)
  if (!rate) return 'none'
  if(s.diceMode)return 'guaranteed'
  if (!(s.r % 10 ? gatePool(s) : remaining(s)).length) return 'complete'
  return rate === 100 ? 'guaranteed' : 'chance'
}
export function grant(s, id) {
  if (!Object.hasOwn(artifacts, id) || s.artifacts.includes(id)) return false
  s.artifacts.push(id)
  if (id === 'spark') s.sparkCount = 0
  return true
}
const gateArt = new Set([
  'mirror',
  'coupon',
  'textbook',
  'contract',
  'crown',
  'gamble',
  'abyss',
  'script',
  'purse',
  'spark',
])
export function award(s) {
  const b = s.history.at(-1)
  if (!b?.win || b.r !== s.r || b.loot) return
  b.loot = loot(s)
  if (b.loot === 'none' || rng(s.seed, s.r, 7203)(100) >= dropRate(s)) return
  if(s.diceMode){b.draft=bossChoices(s);return}
  const all = remaining(s)
  if (!all.length) return
  const rare = all.filter((id) => royal.includes(id)),
    common = gatePool(s)
  if (s.r % 10 === 0) {
    const primary = s.r % { easy: 10, normal: 20, hard: 30 }[s.mode] === 0 ? rare : common
    const rand = rng(s.seed, s.r, 8110)
    b.draft = pick(Object.fromEntries(primary.map((k) => [k, true])), [], rand, 3)
    b.draft.push(...pick(s.diceMode?relics:artifacts, [...s.artifacts, ...b.draft], rand, 3 - b.draft.length))
    if (b.draft.length === 1) chooseRelic(s, 0)
    return
  }
  if (!common.length) {
    b.loot = 'complete'
    return
  }
  const combat = common.filter((id) => !gateArt.has(id))
  const pool = combat.length ? combat : common
  b.artifact = pool[rng(s.seed, s.r, 7202)(pool.length)]
  grant(s, b.artifact)
}
// Retain acquired passives, resolve old pending choices and records without awarding historical waves twice.
export function migrate(s) {
  s.artifacts ??= [...new Set(s.powers || [])]
  delete s.powers
  const old = [...(s.souls || [])]
  if (s.change?.essence && s.army.some((a) => a.id === s.change.id && a.essence === s.change.essence)) {
    delete s.change.essence
    s.change.gift = -1
  }
  for (const a of [...s.army, ...(s.offer || []), s.change].filter(Boolean)) {
    if (a.essence || a.gift >= 12) {
      old.push(a.essence || a.gift)
      a.gift = -1
      delete a.essence
    }
  }
  delete s.souls
  for (const k of old) {
    const id = { 11: 'banner', 12: 'wave', 13: 'net', 14: 'flame' }[k]
    if (id && !grant(s, id)) s.stones++
  }
  if (s.choices) {
    const id = s.choices.find((k) => artifacts[k] && !s.artifacts.includes(k))
    if (id && s.phase === 'result' && s.history.at(-1)?.win && grant(s, id)) s.history.at(-1).artifact = id
    delete s.choices
  }
}
export function chooseRelic(s, index) {
  const b = s.history.at(-1)
  if (
    !['result', 'end'].includes(s.phase) ||
    !b?.win ||
    !Number.isInteger(index) ||
    !b.draft?.[index] ||
    b.artifact
  )
    return false
  const id = b.draft[index]
  if (!(s.diceMode?receive(s,id):grant(s,id))) return false
  b.artifact = id
  delete b.draft
  return id
}
// Existing buffs remain permanent within this expedition, at an affordable late price.
export const lateDiscount = s => s.mode==='normal'&&s.r>=41 ? 3 : s.mode==='easy'&&s.r>=21 ? 2 : 0
export const priceFor = (s, id) =>
  Math.max(3,fieldBuffs[id][1] - (s.sale === id ? 2 : 0) - Number(s.nodes?.includes('trade') || false) - lateDiscount(s))
export function equip(s, i) {
  const id = s.shop[i]
  if (
    s.phase !== 'prep' ||
    s.pending ||
    s.offer ||
    !Number.isInteger(i) ||
    !fieldBuffs[id] ||
    s.fieldBuffs.includes(id) ||
    s.incoming || s.dice || (s.diceMode?s.gold:s.mp) < priceFor(s, id) + (s.diceMode||s.army.length ? 0 : 3)
  )
    return false
  s[s.diceMode?"gold":"mp"] -= priceFor(s, id)
  s.fieldBuffs.push(id)
  return true
}
