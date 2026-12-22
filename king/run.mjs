import {gateCharge} from "./hand.mjs"
import { assignSquad } from "./squads.mjs"
import { turningPoints } from './turning.mjs'
import { story } from './crossroads.mjs'
export { answer, describeStory } from './crossroads.mjs'
export { chooseRelic } from './expedition.mjs'
import * as M from './mastery.mjs'
export { utilityNodes, resetNodes } from './nodes.mjs'
import { learn as unlock, capacity, progression, trainingRate } from './nodes.mjs'
export {
  slotLimit,
  coreNodes, setPact,
  trainingNodes,
  allNodes,
  trainingRank,
  trainingRate,
  canLearn,
  has,
} from './nodes.mjs'
import { stock, award, migrate, loot } from './expedition.mjs'
export { equip, dropRate, loot } from './expedition.mjs'
import { highlights } from './highlights.mjs'
import { levelOf, planMarks, normalizeMarks, rollMark } from './imprint.mjs'
import { cost, goal, gain, baseGain, rollGate, limits } from './gate.mjs'
import { raid, regional } from './raids.mjs'
export { cost, goal, gain }
import * as C from '../campaign.mjs'
import { rng } from '../game.mjs'
import { dress, enemies, branches } from './roster.mjs'
import { fight } from '../battle.mjs'

import { modes, limit, profile, stageEnd, challenge, compactTraining, enemyTempo } from './march.mjs'
export { modes, limit, modeOf, stageNo, waveNo, stageEnd } from './march.mjs'
export function learn(s, i) {
  const trade = s.nodes.includes('trade')
  if (!unlock(s, i)) return false
  // Opening the fourth slot must never reroll or repopulate the three visible offers.
  if (!trade && s.nodes.includes('trade') && s.shop?.length === 3) {
    const copy = { ...s, fieldBuffs: [...new Set([...s.fieldBuffs, ...s.shop])] }
    stock(copy)
    if (copy.shop.length) s.shop.push(copy.shop[0])
  }
  return true
}
function opponents(s) {
  const r = profile(s)
  return assignSquad(s, C.encounter({ ...s, r, seed: s.seed + (s.r - r) * 719 }))
}
export const stonePayout = { normal:0, mid:1, boss:2, region:5, final:8 }
export function stoneReward(s, win) {
  if (!win || s.r%5) return 0
  if (s.r===limit(s)) return stonePayout.final
  if (stageEnd(s)) return stonePayout.region
  return s.r%10 ? stonePayout.mid : stonePayout.boss
}
// Normal expeditions: a small squad trains faster without surrendering free slots.
export const drillBonus=s=>compactTraining(s).xp
const escort = [
  0, 1, 1.12, 1.18, 1.3, 1.34, 0.92, 0.95, 0.96, 0.97, 0.49, 1.03, 1.06, 1.08, 1.11, 1.2, 1.29, 1.34, 1.38,
  1.41, 0.84,
]
export const get = C.get
export const ready = (u) => u && u.lv < 3 && u.abs >= goal(u)
export const free = (s) => s.army.length < s.level
export const idle = (s) => s.phase === 'prep' && !s.incoming && !s.dice && !s.offer && !s.pending
export const order = (a, b) => b.g - a.g || b.lv - a.lv || b.abs - a.abs || a.id - b.id
export const fodder = (u) => C.food(u)
function remember(s, u) {
  const key = [u.origin, u.g, u.job].join('-')
  if (!s.seen.includes(key)) s.seen.push(key)
}
// Split the budget of the first escorts across real units, once per wave.
export function frontline(s){
  s.frontline=true
  if(s.phase!=='prep'||s.r>9||s.lineWave===s.r)return
  s.lineWave=s.r
  if(s.mode==='easy')return
  const troops=s.enemy.filter(e=>!e.champion&&e.pressure)
  const target=(s.r<3?5:s.r<=5?6:7)-Number(s.enemy.some(e=>e.champion))
  if(!troops.length||troops.length>=target)return
  const ratio=troops.length/target
  let id=Math.max(...s.enemy.map(e=>e.id))
  const cells=[26,6,46,16,36,27,17,37,7,47,18,38,28]
  for(let i=troops.length;i<target;i++){
    const pos=cells.find(x=>!s.enemy.some(e=>e.pos===x))
    if(pos===undefined)break
    const k=i%3===1?6:0
    s.enemy.push({...troops[0],id:++id,k,title:enemies[k],pos,g:0,reinforcement:true})
  }
  for(const e of s.enemy)if(!e.champion&&e.pressure)
    e.pressure=e.pressure.map((v,i)=>v*ratio*(i===0?1.04:.92))
}
export function stage(s) {
  gateCharge(s)
  s.level = capacity(s)
  s.gate = 0
  s.waveMisses = 0
  delete s.lastItem
  delete s.lastProc
  const r = profile(s)
  if (r % 5 === 0) s.enemy = raid({ ...s, r })
  for (const e of s.enemy) {
    if (e.champion) {
      e.power = e.power.map((n, i) => n * (s.mode === 'easy' && s.r === 30 && i === 1 ? 1.18 : challenge(s)) * enemyTempo(s,true)[i])
      continue
    }
    e.title = enemies[e.k]
    e.pressure = e.pressure.map(
      (n, i) =>
        n * challenge(s) * escort[r] * enemyTempo(s,false)[i] * (i === 1 && r >= 11 ? (r < 15 ? 0.94 : r >= 16 ? 0.94 : 1) : 1),
    )
  }
  regional(
    s,
    Math.ceil(s.r / modes[s.mode].size),
    s.r === limit(s),
    1 + ((s.r - 1) % modes[s.mode].size),
    modes[s.mode].size,
  )
  if (s.harvest > 0) {
    s.harvest--
    s.mp += 2
  }
  if (s.mode==='normal' && s.r>=6 && s.r<=9 && !s.enemy.some(e=>e.reinforcement)) {
    const pos=[17,37,27,18,38,28,19,39,29].find(pos=>!s.enemy.some(e=>e.pos===pos))
    const base=s.enemy.find(e=>e.pressure && !e.champion)
    if (pos!=null && base) s.enemy.push({...base,id:Math.max(...s.enemy.map(e=>e.id))+1,
      k:0,title:enemies[0],g:0,pos,reinforcement:true,pressure:base.pressure.map(n=>n*0.85)})
  }
  if(s.frontline)frontline(s)
  stock(s)
  return s
}
export function fresh(seed, last, trait = 0, mode = last?.mode ?? 'normal') {
  const s = C.createRun(seed, last, trait)
  s.mp = 15
  s.army = [0, 1, 2, 4].map((o, i) =>
    dress(C.undead(i + 1, o, 0, rng(seed, 0, 716 + i)(5), [23, 11, 31, 13][i])),
  )
  s.next = 5
  const readyRun = stage(
    Object.assign(s, {
      version: 72,
      mode: Object.hasOwn(modes, mode) ? mode : 'normal',
      portal: true,
      inscribed: true,
      misses: 0,
      found: [0, 0, 0, 0, 0],
      ...progression(last),
      trainingCredit: 0,
      itemDraws: 0,
      fieldBuffs: [],
      fieldVersion: 1,
      campaign8: true,
      artifacts: [],
      seen: last?.seen?.slice() || [],
    }),
  )
  delete readyRun.souls
  for (const u of readyRun.army) {
    u.mark = rollMark(seed, -u.id)
    remember(readyRun, u)
  }
  return readyRun
}
export function draw(s, mode) {
  return !s.diceMode && idle(s) && rollGate(s, mode)
}
function revealTwin(s) {
  if (s.twin) {
    s.offer = [s.twin]
    s.secondEntrance = true
    s.stopChain = true
    delete s.twin
    s.lastProc = s.offer[0].naturalTwin ? [] : ['mirror']
  }
}
// Move the actual card, not a copy. Only the visible offer can be spent.
// A mirror twin is a separate pending reveal, never a second reserve slot.
export function reserve(s) {
  if (s.phase !== 'prep' || s.pending || (!s.offer?.[0] && !s.held)) return false
  const current = s.offer?.[0]
  const held = s.held
  if (current) s.held = current
  else delete s.held
  delete s.lastProc
  if (held) s.offer = [held]
  else {
    delete s.offer
    revealTwin(s)
  }
  s.stopChain = true
  return true
}
function take(s, i) {
  const a = C.choose(s, i)
  revealTwin(s)
  remember(s, a)
  return a
}
export function recruit(s, i) {
  if (s.pending || !s.offer?.[i] || !free(s) || s.phase !== 'prep') return false
  const a = take(s, i)
  if (ready(a)) s.pending = a.id
  return a
}
// Preserve the existing branch slot, progress, open offer and portal state.
export function upgrade(s) {
  if (!s.portal) return
  if(!s.stoneScale) for(const log of s.history||[]) log.stones=stoneReward({...s,r:log.r},log.win)
  Object.assign(s, progression(s))
  s.level = capacity(s)
  delete s.designation
  delete s.designated
  delete s.medals
  s.itemDraws ??= 0
  s.trainingCredit ??= 0
  if (!s.mode) {
    s.mode = 'normal'
    if (s.phase === 'end' && s.r === 20 && s.history.at(-1)?.win) s.phase = 'result'
  }
  migrate(s)
  s.attempted ??= !!s.offer || s.gate > 0
  s.fieldBuffs ??= s.relics || []
  delete s.relics
  // Retired items cannot be activated anymore. Refund their old shop price once.
  const refund =
    (s.bag || []).reduce((sum, n, i) => sum + n * ([15, 10, 15, 6, 6][i] || 0), 0) +
    (s.buffs?.length || 0) * 6 +
    (s.change ? 15 : 0)
  if (refund) {
    s.refundedMP = refund
    s.mp += refund
  }
  delete s.buffs
  delete s.bag
  delete s.change
  delete s.attempt
  if (!s.fieldVersion || !s.campaign8) {
    s.campaign8 = true
    if (s.phase === 'prep') s.enemy = stage({ ...s, enemy: opponents(s) }).enemy
    s.fieldVersion = 1
  }
  if (!s.shop) stock(s)
  delete s.deepMisses // Retire the legacy counter without rerolling an open offer.
  for (const u of [...s.army, ...(s.offer || []), s.held, s.twin])
    if (u) {
      // Refresh display names only. Preserve saved combat stats and pending decisions.
      if (!u.side && u.origin != null && u.g != null && !u.owner)
        u.title = dress(u, u.job ?? 0).title
      delete u.keepMark
      if (u.inherited != null || u.transfers) normalizeMarks(u)
    }
  if (s.inscribed) return
  for (const u of [...s.army, ...(s.offer || []), s.held, s.twin].filter(Boolean)) {
    u.mark ??= rollMark(s.seed, u.id < 0 ? s.draw : -u.id)
    if (u.origin === 1) Object.assign(u, dress(u, u.job))
  }
  if (s.phase === 'prep') {
    const tmp = stage({ ...s, enemy: opponents(s) })
    s.enemy = tmp.enemy
  }
  s.inscribed = true
}
export function setLock(s, id) {
  const u = get(s, id)
  if (!u || s.phase !== 'prep' || s.pending || u.essence) return false
  u.locked = !u.locked
  return true
}
export function move(s, id, p) {
  return idle(s) && p >= 0 && C.move(s, id, p)
}
export function material(s, id) {
  return id < 0 ? s.offer?.find((u) => u.id === id) : get(s, id)
}
// Unit progress uses whole EXP (100 per LV). The node bank retains the
// original whole-LV payout; never round a fractional feed up to a level.
export const BASE_PERCENT = 84
export const invested = (u) => Math.max(0, (u.abs - 1 - (u.unearned || 0)) * 100 + (u.xp || 0))
const precision = (n) => Number(n.toFixed(5))
export function trainingGain(s, b, a) {
  const same = Number.isInteger(a?.origin) && a.origin === b.origin
  const match = same && Number.isInteger(b.mark) && levelOf(a, b.mark) > 0
  const credit = (s.trainingCredit || 0) + (b.id < 0 ? baseGain(b) * trainingRate(s) : 0)
  const extra = Math.floor(credit / 100)
  // Family multipliers belong to this material, never to a recycled army's
  // bank of prior levels. A crown on a newly drawn card retains its old value.
  const old = gain(b)
  const material = b.id < 0 ? old : baseGain(b) + (b.bonusLV || 0)
  const multiplier = match ? 2 : same ? 1.5 : 1
  const base = (material + extra) * BASE_PERCENT * multiplier
  // Train a second-star soldier for their future specialty. A full bank
  // routes the entire next material back to promotion, including overflow.
  const split = s.mode==='normal' && a?.lv===2 && a.g<3 && b.id<0 && !match
  const bank = split ? Math.min(Math.max(0,1400-(a.preStudy||0)), Math.floor(base*(same ? 1/3 : 0.75))) : 0
  const exp = base-bank + (b.id < 0 ? 0 : Math.floor((invested(b) * 9) / 10))
  return { total: exp / 100, extra, credit: credit % 100, exp, same, match, ...(bank ? {bank} : {}) }
}
// Route one and the same investment to the new recruit OR one remaining
// ally. No grade grant, mastery recycling or second multiplier on a swap.
// Rate depends on the summoned recruit even when the player redirects EXP.
export const transferPercent = (recruit) => [70, 75, 80, 90, 100][recruit.g]
export function transfer(s, b, a, recruit = s.offer?.[0] ?? a) {
  const budget = invested(b)
  const amount = Math.floor((budget * transferPercent(recruit)) / 100)
  const room =
    a.lv === 3
      ? Math.floor(precision(((M.milestones(s)[2] - (a.practice || 0)) * 100) / M.practiceRate(s)))
      : Math.max(0, (limits[a.g][1] - a.abs) * 100 - (a.xp || 0))
  const exp = Math.min(amount, Math.max(0, room))
  return { budget, exp, lost: budget - exp }
}
function trainingMarks(a, b, inherit) {
  return inherit || levelOf(a, b.mark) ? planMarks(a,b.mark) : { changed:false, fields:{} }
}
function previewGrowth(s, a, b, exp, inherit) {
  const next = { ...a, ...trainingMarks(a,b,inherit).fields }
  if (a.lv === 3) {
    if (M.canTrain(s, a))
      next.practice = Math.min(
        M.milestones(s)[2],
        precision((a.practice || 0) + (exp * M.practiceRate(s)) / 100),
      )
  } else {
    const sum = (a.xp || 0) + exp
    next.abs += Math.floor(sum / 100)
    next.xp = sum % 100
    if (ready(next)) next.lastElement = b.el
  }
  return next
}
export function estimate(s, id, donor, inherit = true) {
  const a = get(s, id),
    b = material(s, donor)
  if (
    !a ||
    a === b ||
    !fodder(b) ||
    s.phase !== 'prep' ||
    s.pending ||
    Boolean(s.offer) !== donor < 0 ||
    (!M.canTrain(s, a) && !trainingMarks(a,b,inherit).changed)
  )
    return
  const q = trainingGain(s,b,a)
  const next = previewGrowth(s,a,b,q.exp,inherit)
  if(q.bank) next.preStudy = (a.preStudy||0)+q.bank
  return next
}
function commitProgress(s, u, next) {
  // choose() has already assigned an ID and board position to a recruit.
  Object.assign(u, next, { id: u.id, pos: u.pos })
  if (progressReady(s, u)) s.pending = u.id
  return u
}
export function feed(s, id, donor, inherit = true) {
  const next = estimate(s, id, donor, inherit)
  if (!next) return false
  const a = get(s, id),
    b = material(s, donor)
  if (donor < 0) {
    if (M.canTrain(s, a)) s.trainingCredit = trainingGain(s, b, a).credit
    dismissOffer(s)
  } else {
    s.army.splice(s.army.indexOf(b), 1)
    s.level = capacity(s)
  }
  if (s.quick === donor) delete s.quick
  return commitProgress(s, a, next)
}
export function swapPreview(s, i, oldId, target, inherit = true) {
  const card = s.offer?.[i],
    b = get(s, oldId),
    a = target === 0 ? card : get(s, target)
  if (!card || !fodder(b) || !a || a === b || !M.canTrain(s, a) || s.phase !== 'prep' || s.pending)
    return
  return previewGrowth(s, a, b, transfer(s, b, a, card).exp, inherit)
}
export function replace(s, i, oldId, target, inherit = true) {
  const next = swapPreview(s, i, oldId, target, inherit)
  if (!next) return false
  const b = get(s, oldId)
  s.army.splice(s.army.indexOf(b), 1)
  const u = take(s, i)
  u.pos = b.pos
  if (s.quick === oldId) delete s.quick
  const a = target === 0 ? u : get(s, target)
  commitProgress(s, a, next)
  if (target && ready(u)) {
    if (s.pending) s.queuedEvolution = u.id
    else s.pending = u.id
  }
  return a
}
export function dismissOffer(s) {
  if (s.phase !== 'prep' || s.pending || !s.offer || !s.army.length) return false
  delete s.offer
  revealTwin(s)
  return true
}
// Event practice is in levels. Banked practice and excess XP are in hundredths.
export const startingPractice = u =>
  precision((u.practice || 0) + ((u.preStudy || 0) + (u.xp || 0)) / 100)
export function evolve(s, index) {
  const u = get(s, s.pending)
  if (s.phase === 'prep' && u?.lv === 3) {
    const result = M.specialize(s, u, index)
    if (result && !s.pending && s.queuedEvolution) {
      s.pending = s.queuedEvolution
      delete s.queuedEvolution
    }
    return result
  }
  if (s.phase !== 'prep' || !ready(u)) return false
  const next = branches(u)[index]
  if (!next) return false
  Object.assign(u, next)
  remember(s, u)
  if (u.lv === 3) {
    u.rune = u.lastElement
    if (u.preStudy || u.xp) u.practice = startingPractice(u)
    delete u.preStudy
    delete u.xp
  }
  if (!ready(u)) {
    delete s.pending
    delete u.lastElement
    if (s.queuedEvolution) {
      s.pending = s.queuedEvolution
      delete s.queuedEvolution
    }
  }
  return u
}
export function beginBattle(s) {
  if (!idle(s) || !s.army.length) return false
  gateCharge(s)
  s.phase = 'battle'
  return true
}
export function resumeBattle(s, record = true) {
  return s.phase === 'battle' && fight(s, record)
}
export function start(s, record = true) {
  return beginBattle(s) && resumeBattle(s, record)
}
// Milestones are exclusive: the boss replaces the gate bonus. Stage clearance stacks.
export const openingMP = mode => mode === 'normal' ? [9,15,21] : [12,18,24]
export const laterMP = [3,6,9]
// Keep the same guaranteed full-run MP budget and opening draws. Move eight
// easy and four normal paid draws to later rounds, not new rarity rolls.
export function rewardShift(mode,r){
  if(mode==='easy')return r>=12&&r<=19?-3:r>=21&&r<=28?3:0
  if(mode==='normal'){
    const old=r>=20&&r<=56&&r%2===0&&!([24,28,32,36].includes(r))
    return old||[43,47,51,55].includes(r)?3:0
  }
  return 0
}
export function rewardMP(s, win) {
  if (!win) return s.r % 5 === 0 ? 0 : 3
  if (s.r === limit(s)) return 0
  const tier = s.r % 10 === 0 ? 2 : s.r % 5 === 0 ? 1 : 0
  const base = s.r < 20 ? openingMP(s.mode) : laterMP
  return base[tier] + (stageEnd(s) ? 12 : 0) + rewardShift(s.mode,s.r)
}
export function rewards(s, win = true) {
  const kind = win ? loot(s) : 'none'
  if(s.diceMode)return {mp:s.r===limit(s)?0:win?(s.r<=15?3:2)+Number(s.r%5===0):1,stones:stoneReward(s,win),kind}
  return { mp: rewardMP(s, win), stones: stoneReward(s, win), kind }
}
export const battleXP = (wave, win) => (!win ? 15 : wave % 10 === 0 ? 100 : wave % 5 === 0 ? 50 : 30)
export const progressReady = (s, u) => ready(u) || M.ready(s, u)
export function settle(s, b) {
  if (s.phase !== 'battle' || !b || b.r !== s.r) return false
  const { mp, stones } = rewards(s, b.win)
  const gold=s.diceMode&&b.win?(s.r%5===0?5:2):0
  if(s.diceMode)s.gold+=gold
  C.settleRound(s, b, () => s.diceMode?{mp,stones,gold}:{mp,stones}, limit(s))
  if(s.handDecision)s.history.at(-1).hand=s.handDecision.key
  if(s.handDecision?.handOpened)s.history.at(-1).handOpened=true
  if(b.studyReport)s.history.at(-1).studyReport={...b.studyReport}
  delete s.handDecision
  delete s.handWindow
  if (s.phase === 'end') delete s.held
  s.stones += stones
  s.history.at(-1).relics = b.relics || {}
  if (b.openingReport) s.history.at(-1).openingReport = {...b.openingReport}
  if (b.raidReport) s.history.at(-1).raidReport = {...b.raidReport}
  if (b.sealReport) s.history.at(-1).sealReport = { ...b.sealReport }
  if (b.frames?.length) {
    s.history.at(-1).highlights = highlights(s.army, s.enemy, b)
    s.history.at(-1).moments = turningPoints(s.army, s.enemy, b)
    s.practiceEnemy = { r: s.r, enemy: structuredClone(s.enemy) }
    if (s.r % 5 !== 0) s.practiceField = s.practiceEnemy
    else if (s.r % 10 === 0 || !s.practiceBoss) s.practiceBoss = s.practiceEnemy
  }
  const log = s.history.at(-1)
  if (s.r % 5 === 0) delete s.escort
  const drill=b.win?drillBonus(s):0
  const amount = precision({ easy: 1.25, normal: 0.55, hard: 0.24 }[s.mode]*(1+drill/100))
  for (const u of s.army) {
    if (u.lv < 3) {
      log.xp = Math.min(100,Math.round(battleXP(s.r,b.win)*(1+drill/100)))
      const total = (u.xp || 0) + log.xp
      u.xp = total % 100
      u.abs += Math.floor(total / 100)
      if (ready(u)) u.lastElement = u.el
    } else if (M.canTrain(s, u)) {
      u.practice = Math.min(M.milestones(s)[2], precision((u.practice || 0) + amount))
      log.experience = amount
    }
  }
  award(s)
  story(s, log)
  return true
}
export function next(s) {
  if(s.incoming)return false
  if (s.history.at(-1)?.draft || s.history.at(-1)?.story) return false
  if (s.r >= limit(s) || !C.nextRound(s, opponents)) return false
  stage(s)
  return true
}
