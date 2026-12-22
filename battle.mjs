import {playerTuning,priestRecovery,priestDamageFactor,bossTuning} from './king/balance-v01224.mjs'
import {skillTier} from './king/lineage.mjs'
import {applyPact} from './king/pacts.mjs'
import { exposed, escort, secondSalvo, royalFront, raidTarget, lateField, salvoDelay } from './king/counters.mjs'
import { surround, supportAdvance } from './king/contact.mjs'
import { schedule, every } from './king/cadence.mjs'
import { focus, singles } from './king/aim.mjs'
import { empower, cast } from './king/mastery.mjs'
const countUse = (u, k, group = 'marks') => {
  const table = (u.log[group] ??= {})
  table[k] = (table[k] || 0) + 1
}
import { united, compactTraining } from './king/march.mjs'
import { applyMarks } from './king/imprint.mjs'
import { kinship, limits, combatLevel } from './king/gate.mjs'
import {handController,breakDamage,regularFoe} from './king/hand.mjs'
import { openingPlan, openingTick, pattern, sealRule, sealIds } from './king/raids.mjs'
import { prepare, orders, frontline } from './king/tactics.mjs'
import { technique } from './king/skills.mjs'
import { counts, tier, paths, innate, thresholds } from './campaign.mjs'
import { scale } from './legion.mjs'
import { rng, field, stats, front, name } from './game.mjs'
const artifactAttacks = [
  ['wave', 6, 0.55, 1.85, 0.5, '레온의 검집'],
  ['flame', 5, 0.8, 1.65, 0, '셀린의 화로'],
]
// These hits borrow an actor for attribution or redirect damage already computed.
const externalHits = new Set([
  '마왕의 파멸','메아리 돌','반격 바늘','가시 반사','역린','상흔','분산','수호','희생',
  '눈보라','계승',...artifactAttacks.map(row=>row[5]),
])
export const damageFactor = (a,kind) => a.offensiveDamage && !externalHits.has(kind) ? priestDamageFactor(a,kind) : 1
const crowdAllowance = 0.12
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const nearby = (list, p, r) => list.filter((x) => D(x, p) <= r + 0.001)
const closest = (a, list, weight = 0) => {
  let score = Infinity,
    best
  for (const b of list) {
    const v = D(a, b) + weight * Math.abs(a.y - b.y)
    if (v < score || (v === score && b.id < best.id)) {
      score = v
      best = b
    }
  }
  return best
}
const clip = (x, n) => Math.max(0.28, Math.min(n - 0.28, x))
// The 1-star multipliers are fixed. The promotion bonuses are balance parameters.
export const finalStar = [2.12, 1.86, 1.69, 1.62, 1.56]
const cone = (a, b, c, cos = 0.866) =>
  (c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y) >= cos * D(a, b) * D(a, c)
const line = (a, b, c, r = 0.65) =>
  cone(a, b, c, 0) && Math.abs((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) <= r * D(a, b)
// One stat budget per grade. Extra techniques, passives and unique kits
// account for the rest of the effective power measured in power90.test.mjs.
const kingScale = [1, 1.15, 1.31, 1.63, 1.86]
const kingSecond = [1.58, 1.55, 1.52, 1.49, 1.32]
const kingThird = [1.88, 1.83, 1.81, 1.68, 1.51]
// High grades promote at higher levels. Interpolate their bonus to avoid
// double-counting the extra 1% per level and guarantee a non-decreasing curve.
function kingPromotion(u) {
  if (u.lv === 1) return 1
  if (u.lv === 3) return kingThird[u.g]
  const [from, to] = limits[u.g]
  const progress = Math.max(0, Math.min(1, (combatLevel(u) - from) / (to - from)))
  return kingSecond[u.g] + (kingThird[u.g] - 0.01 - kingSecond[u.g]) * progress
}
export function spawn(u, side, r, ink = false, diceMode = false) {
  const tune=playerTuning(u,side,diceMode)
  const [baseHP, a, armor, delay, reach, speed, block] = stats[u.k]
  const h = !side && u.king && u.origin === 3 ? 110 : baseHP
  const player = u.origin != null
  const ratio = player
    ? (u.king ? kingScale[u.g] : scale[u.g]) *
      (u.king ? kingPromotion(u) : [0, 1, 1.39, finalStar[u.g]][u.lv]) *
      (1 + (u.king ? 0.01 : 0.006) * (Math.min(u.king ? combatLevel(u) : u.abs, (u.king ? limits : thresholds)[u.g][1]) - 1))
    : 1
  const elite = 1 + [0, 0.1, 0.2, 0.5, 0.65, 0][u.g]
  const [life, damage] =
    u.power ?? (u.revived ? [2.1, 1.75] : side ? u.pressure.map((x) => (x * elite) / 100) : [ratio, ratio])
  const hp = Math.round(h * life * (u.line === 12 ? 1.18 : 1) * tune.hp),
    atk = Math.round(a * damage * tune.atk)
  const range = reach + (u.line === 4 ? u.lv - 1 : 0)
  const log = {
    inherit: u.gift >= 12,
    form: u.form,
    id: u.id,
    label: name(u),
    side,
    stopped: 0,
    absorbed: 0,
    shared: 0,
    damage: 0,
    taken: 0,
    heal: 0,
    kills: 0,
    casts: 0,
    mark: 0,
    markHeal: 0,
    markN: 0,
    gift: 0,
    giftN: 0,
    rune: u.rune,
    essence: u.essence,
    lv: u.lv,
    line: u.line,
    el: u.el,
  }
  const actor = {
    ...u,
    side,
    ...(tune.damage<1?{offensiveDamage:tune.damage}:{}),
    ...(tune.heal!==1?{priestHealing:tune.heal}:{}),
    hp,
    max: hp,
    atk,
    def: armor + (u.line === 0 ? 25 : 0),
    range,
    speed,
    interval:
      delay *
      (u.king && u.g !== 4 && u.origin === 4 && [1, 3].includes(u.job) ? (u.job === 3 ? 0.68 : 0.85) : 1) *
      (u.line === 4 && u.lv === 3 ? 1.32 : 1),
    block: block + Number(u.line === 0),
    dodge: (u.origin === 3 && u.g === 1 ? 0.18 : 0) + (u.line === 10 ? (u.lv === 3 ? 0.3 : 0.2) : 0),
    x: (u.pos % 10) + 0.5,
    y: Math.floor(u.pos / 10) + 0.5,
    guard: front.includes(u.k) && (side ? u.pos % 10 >= 8 : u.pos % 10 < 2),
    log,
    skill: player || u.lord ? Infinity : ([, , 3, , , , , , , 3, 5, 0, 3, 2, 3][u.k] ?? Infinity) * 20,
    hits: 0,
    stun: 0,
    root: 0,
    immune: 0,
    retreat: 0,
    flee: 0,
    poison: 0,
    shield: 0,
    boost: 1,
    affinity: 0,
    chain: 0,
    eaten: 0,
  }
  if (u.champion) {
    actor.cycle = 0
    actor.skill = u.champion === 20 ? 48 : 24
  }
  if (u.king) {
    prepare(actor)
    applyMarks(actor, ink)
    empower(actor)
  }
  return actor
}
// Role-based endurance. Classify after role, grade and range have been resolved.
export function endurance(u) {
  if (u.champion) return 1.85
  if (u.side) return [0,8,11].includes(u.k) ? 2.65 : u.range < 2 ? 2.25 : 1.78
  if (u.line === 0 || (u.origin===4 && (u.g===4 || [2,5,6].includes(u.job)))) return 3
  if (u.k===3) return 2.05
  if (u.range<2) return 2.3
  if (u.k===1) return 1.8
  return u.origin===2 && u.g!==4 && [0,2,5,6].includes(u.job) ? 1.9 : 1.7
}
export function formation(s) {
  const freq = counts(s),
    own = field(s).map((u) => spawn(u, 0, s.r, s.nodes?.includes('ink'),s.portal&&s.diceMode))
  const morale = own.some((u) => u.origin === 0 && u.g === 4) ? 1.08 : 1
  for (const u of own) {
    if (!u.king && s.buffs?.includes(4)) u.def += 15
    const bond = s.portal ? kinship(own.filter((v) => v.origin === u.origin).length) : 0
    if (s.diceMode && u.king && bond) {
      const rank=skillTier(s,u.origin,own.filter(v=>v.origin===u.origin).length)
      if(rank>=4)u.lineage=rank
    }
    if (bond) u.hp = u.max = Math.round(u.hp * (1 + bond / 100))
    u.affinity = tier(freq[u.el])
    u.atk = Math.round(
      u.atk *
        (s.portal && s.diceMode && u.origin === 4 ? 0.75 : 1) *
        (1 + bond / 100) *
        (!u.king && s.buffs?.includes(3) ? 1.15 : 1) *
        morale *
        (u.el === 0 && u.affinity >= 2 ? 1.1 : 1),
    )
    if (u.king) {
      const perks = s.diceMode ? [] : s.artifacts || []
      const scale =
        (perks.includes('common') && u.g < 2 ? 1.09 : 1) *
        (perks.includes('elite') && own.length <= 5 ? 1.13 : 1)
      u.hp = u.max = Math.round(u.hp * scale)
      u.atk = Math.round(u.atk * scale)
      if (perks.includes('twins') && bond) u.shield += 45
      if (perks.includes('haste')) u.interval *= 0.93
      if (perks.includes('revenge')) u.thorns += u.thorns ? 0.16 : 0.08
    }
  }
  if (s.portal && s.diceMode) {
    // Only the largest allied race assists. Count deployed units once, before combat.
    const sizes = Array(5).fill(0)
    for (const u of own) sizes[u.origin]++
    for (const u of own) {
      const allies = Math.max(...sizes.map((n,i)=>i===u.origin?0:n))
      const aid = allies>=4 ? 0.08 : allies>=2 ? 0.01 : 0
      const focus = sizes[u.origin]>=4
      const hp = focus ? [0.10,0,0.08,0,0][u.origin] : 0
      const atk = focus ? [0,0.16,0,0,0][u.origin] : 0
      u.hp = u.max = Math.round(u.max * (1 + aid + hp))
      u.atk = Math.round(u.atk * (1 + aid + atk))
    }
  }
  if (s.portal && own.length) {
    const drill=compactTraining(s,own.length)
    for(const u of own)if(u.king && u.lv>=2){
      u.hp=u.max=Math.round(u.max*(1+drill.hp/100))
      u.atk=Math.round(u.atk*(1+drill.atk/100))
    }
    const leader = own.reduce((a, b) => (a.atk >= b.atk ? a : b))
    leader.artifactBearer = true
    const low = own.filter((u) => u.g < 2).length
    for (const u of own) {
      // Opening bonuses belong to the equipped soldier, never to an extra body.
      u.openingPower = (u.traits?.선봉 || 0) * 0.20 +
        (u.el === 4 && u.affinity === 6 ? 0.20 : 0) +
        (u.artifactBearer && !s.diceMode && s.artifacts?.includes('shade') ? 0.30 : 0)
      if (!s.diceMode && s.artifacts?.includes('standard') && u.g < 2) {
        const k = 1 + Math.min(6, low) * 0.04
        u.hp = u.max = Math.round(u.max * k)
        u.atk = Math.round(u.atk * k)
      }
      if (!s.diceMode && s.artifacts?.includes('chaos')) u.interval *= 1 - 0.04 * new Set(own.map((x) => x.el)).size
      if (!s.diceMode && s.artifacts?.includes('resolve') && s.life === 1) u.shield += Math.round(u.max * 0.35)
      if (s.fieldBuffs?.includes('drum')) u.hits = 1
    }
    if (s.escort && s.r % 5 === 0) for (const u of own) u.shield += 40
    if (!s.diceMode && s.artifacts?.includes('banner')) own.reduce((a, b) => (a.max >= b.max ? a : b)).shield += 70
  }
  const foes = s.enemy.map((u) => spawn(u, 1, s.r))
  if (s.portal && s.mode === 'normal' && s.r === 20)
    for (const u of foes) if (u.champion === 20) {
      u.rageDelay = 60
      u.atk = Math.round(u.atk * 0.90)
    }
  const frontIds = royalFront(s,own).map(u=>u.id)
  if (frontIds.length) foes.find(u=>u.command===3).frontIds = frontIds
  const rule = s.portal && sealRule(s)
  if (rule) {
    const boss=foes.find(u=>u.champion)
    boss.seal=sealIds(own,rule)
    boss.atk=Math.round(boss.atk*(s.r===60?1.12:1.10))
  }
  if (s.portal && s.mode === 'easy' && s.r === 30 && united(freq)) {
    for (const enemy of foes) if (enemy.champion) enemy.atk = Math.round(enemy.atk * 0.85)
  }
  if (s.portal && s.diceMode && s.mode === 'easy' && s.r>15) {
    const scale = s.r===20 ? 1.12 : s.r===30 ? 0.79 : 0.90
    for (const u of foes) {
      u.atk = Math.round(u.atk * scale)
      u.hp = u.max = Math.round(u.max * scale)
    }
  }
  // More exchanges in ordinary fights. Preserve boss timing and damage patterns.
  if (s.portal && s.mode === 'normal') {
    const boss = s.r % 10 === 0
    if (s.diceMode && [30,40,50,55,60].includes(s.r)) {
      const pressure = s.r===60 ? 1.05 : s.r===50 ? 2.25 : s.r===55 ? 2.10 : s.r===40 ? 1.85 : 1.50
      for (const u of foes) {
        u.atk = Math.round(u.atk * pressure)
        u.hp = u.max = Math.round(u.max * pressure)
      }
    }
    for (const u of [...own, ...foes]) {
      // The first region and the 40/60 boss telegraphs retain their original tuning.
      const late = s.diceMode && u.side && !boss && s.r>20 ? (s.r>40?1.08:1.04) : (s.diceMode && u.side && s.r>=16 && s.r<=19 ? 0.96 : 1)
      const stamina = late * (boss ? 1 : 1.18) * (!u.side && s.r >= 10 && u.g <= 2 ? (boss ? 1.20 : 1.12) : 1)
      u.hp = u.max = Math.round(u.max * stamina)
    }
  }
  for(const u of foes){
    const tune=bossTuning(s,u)
    if(tune){u.hp=u.max=Math.round(u.max*tune.hp);u.atk=Math.round(u.atk*tune.atk)}
  }
  if (s.portal) for (const actor of [...own, ...foes]) {
    const scale = endurance(actor)
    actor.endurance = scale
    actor.hp = actor.max = Math.round(actor.max * scale)
    schedule(actor)
  }
  if(s.portal)applyPact(s,own)
  return [...own, ...foes]
}
export function fight(s, record = false) {
  const initial = formation(s),
    roll = rng(s.seed, s.r, 51),
    markRoll = rng(s.seed, s.r, 853)
  const bossPlan = s.portal && openingPlan(s.enemy,initial.filter(u=>!u.side))
  const commander = bossPlan && initial.find(u=>u.side && u.champion)
  const hand=(s.hand===100||s.handDecision)?handController(s,initial,commander,openingTick):null
  const research=s.diceMode&&s.handDecision?s.handResearch:null
  // Isolate counters from fighter logs, event playback and combat decisions.
  const metrics=s.handDecision && s.handDecision.key!=='hold' ? {
    report:{key:research??null,power:s.handDecision.key,baseDamage:0,studyDamage:0,hits:0,amount:0,count:0},
    layers:new Map(),affected:new Set()
  } : null
  const tally=metrics?.report
  const targets = commander ? bossPlan.ids.map(id=>initial.find(u=>u.id===id)) : []
  // Let the opening impact read clearly before the recurring skills begin.
  if(commander) commander.skill=Math.max(commander.skill,40)
  const openingReport = bossPlan && {name:bossPlan.name,hint:bossPlan.hint,marked:bossPlan.ids.length,hit:0,damage:0}
  const seal = initial.find(u => u.side && u.seal)?.seal
  const sealReport = seal && { wave:s.r, marked: seal.length, targets: 0, damage: 0 }
  const theme = s.enemy[0]?.squad
  const tactics = s.r > 10 && theme
  const marked = tactics === 'volley' || tactics === 'siege'
    ? exposed(initial.filter(u=>!u.side),theme) : []
  const quarry=raidTarget(s,initial)
  if(quarry){
    const raiders=initial.filter(u=>u.side && u.k===2 && u.squad==='ambush')
    raiders.sort((a,b)=>a.skill-b.skill).forEach((u,i)=>{u.skill+=30*i})
  }
  let warnedSalvo=false
  const raidReport=quarry && {target:quarry.id,blocked:0,landed:0}
  const late=lateField(s)
  const breakRanks=late && ['wall','order'].includes(tactics)
  const repeat = secondSalvo(s,tactics)
  const followUp = repeat && marked.length >= repeat.min
  let live = initial.slice(),
    serial = 10000,
    t = 0,
    first,
    win = false,
    echo = false
  const charges = new Set(s.fieldBuffs || []),
    perks = new Set(s.diceMode ? [] : s.artifacts || [])
  let boneReturns = initial.find(u=>u.origin===0 && u.lineage)?.lineage===6 ? 2 : 1
  let pactLife = initial.some(u=>u.pactRevive),
    immortal = perks.has('return'),
    heart = perks.has('heart'),
    fury = 0
  let phantom = perks.has('specter')
  const relics = {}
  function trigger(id) {
    relics[id] = (relics[id] || 0) + 1
  }
  for (const id of ['haste', 'banner', 'revenge', 'shade']) if (perks.has(id)) trigger(id)
  if (perks.has('elite') && s.army.length <= 5) trigger('elite')
  if (perks.has('common') && s.army.some((u) => u.g < 2)) trigger('common')
  if (perks.has('twins') && s.army.some((u) => s.army.some((v) => v !== u && v.origin === u.origin)))
    trigger('twins')
  if (perks.has('standard') && s.army.some((u) => u.g < 2)) trigger('standard')
  if (perks.has('chaos')) trigger('chaos')
  if (perks.has('resolve') && s.life === 1) trigger('resolve')
  const frames = [],
    kills = [],
    events = [],
    zones = [],
    pending = [],
    opening = {}
  const emit = (kind, a, b, value = 0, detail) => {
    if(kind==='종족 연계')countUse(a,detail.source,'links')
    if (record) events.push({ t, kind, a: a.id, b: b.id, value, ...detail })
  }
  function react(a,b,source,chain) {
    countUse(a,source)
    emit('각인 발동',a,b,0,chain?{source,chain}:{source})
  }
  const proc = (a, b, kind, mastery = false) => {
    if(kind==='왕관 흡수' && sealReport) sealReport.ward=a.sealWard
    a.log.casts++
    countUse(a, kind, 'skills')
    emit(kind, a, b, 0, record && mastery ? { mastery: true } : undefined)
  }
  // Attribute shield consumption in grant order without changing total protection.
  function grant(a, b, n, source) {
    if (record && n > 0) {
      b.wards ??= []
      b.wards.push({ a: { id: a.id }, source, amount: n, before: b.shield })
      emit('특화 보호', a, b, n, { source })
    }
    b.shield += n
  }
  function affect(a, b, source) {
    if (record) emit('특화 적용', a, b, 1, { source })
  }
  function summon(a, kind, n) {
    const shadow = kind === '그림자 분신'
    const spider = kind === '새끼 거미',
      clone = kind === '분신',
      shade = kind === '군주의 잔영'
    const limit = shadow ? n : shade || clone ? 1 : a.lord ? 3 : 2
    let slots = limit - live.filter((x) => x.owner === a.id && x.title === kind && x.hp > 0).length
    while (n-- > 0 && slots-- > 0) {
      const k = spider ? 5 : clone ? 3 : 0
      const z = spawn({ id: serial++, k, g: 0, pos: a.pos, lv: 1, pressure: [100, 100] }, a.side, s.r)
      const hp = Math.round(
        shadow
          ? a.max * 0.18
          : shade
            ? 325
            : clone
              ? a.max * 0.34
              : spider
                ? 85
                : a.lord
                  ? 225
                  : a.max * 0.52,
      )
      Object.assign(z, {
        owner: a.id,
        title: kind,
        origin: spider ? undefined : clone ? 3 : 0,
        log: a.log,
        skill: Infinity,
        guard: false,
        range: shadow ? a.range : 1,
        block: clone ? 5 : 1,
        x: clip(a.x + (a.side ? -0.6 : clone ? 0 : 1.5), 10),
        y: clip(a.y + (clone ? 0 : n % 2 ? 0.95 : -0.95), 5),
        hp,
        max: hp,
        atk: Math.round(shadow ? a.atk * 0.26 : shade ? 68 : clone ? 0 : spider ? 15 : a.atk * 0.44),
        vanish: shadow ? t + 120 : shade ? t + 100 : clone ? t + 55 : Infinity,
      })
      live.push(z)
      emit(kind, a, a)
    }
  }
  function snapshot() {
    if (record)
      frames.push({
        t,
        units: live.map((a) => ({
          id: a.id,
          hits: a.hits,
          lastCast: a.lastCast?.slice(),
          title: a.title,
          el: a.el,
          lord: a.lord,
          form: a.form,
          rune: a.rune,
          burning: !!a.burner,
          frozen: a.frozen > t,
          giant: a.giant,
          job: a.job,
          curse: a.curse > t,
          ward: a.ward > t,
          origin: a.origin,
          line: a.line,
          k: a.k,
          g: a.g,
          side: a.side,
          range: a.range,
          x: a.x,
          y: a.y,
          hp: a.hp,
          max: a.max,
          shield: a.shield,
          stun: a.stun > t,
          poison: a.poison || a.toxin > t,
          root: a.root > t,
          lv: a.lv,
          owner: a.owner,
          target: a.target?.id,
        })),
      })
  }
  for (const u of initial)
    if (u.king) {
      if (u.traits.선봉) countUse(u, '선봉')
      if (charges.has('boots')) u.speed *= 1.4
    }
  if (record)
    for (const a of initial)
      if (a.openingWard) {
        a.wards = [{ a: { id: a.id }, source: '철벽', ...a.openingWard }]
        emit('특화 보호', a, a, a.openingWard.amount, { source: '철벽' })
      }
  snapshot()
  for (t = 1; t <= 1200; t++) {
    hand?.check(t,live,targets,pending)
    hand?.apply(t,live,pending,emit,metrics)
    for (const u of live) if (u.vanish === t) u.hp = 0
    // Both sides break stalemates after 35 seconds, independent of playback speed.
    const pressure = s.portal ? Math.max(0, (t-700)/500) : 0
    live = live.filter((u) => u.hp > 0)
    const groups = [live.filter((x) => !x.side), live.filter((x) => x.side)]
    if (!groups[0].length || !groups[1].length) {
      win = !!groups[0].length
      break
    }
    const assault=breakRanks && t>=200
    if (assault && t===200) emit('공세 전환',groups[1][0],groups[1][0])
    if (quarry && t===20 && quarry.hp>0 && groups[1].some(u=>u.k===2)) emit('급습 예고',quarry,quarry)
    if (charges.has('lastStand')) {
      const survivors = groups[0].filter((u) => u.king)
      if (survivors.length === 1) {
        const u = survivors[0]
        charges.delete('lastStand')
        u.endure = Math.max(u.endure || 0, t + 40)
        proc(u, u, '마왕의 깃발')
      }
    }
    const mult = 1 + Math.max(0, t - 900) / 200,
      queue = [],
      moves = [],
      locks = new Map(),
      seats = new Map()
    let study = false
    function hit(a, b, p = 1, stun = 0, kind = '직격', passive = false, leech = 0) {
      if (!b) return
      if (sealReport && kind === '낙인 폭발') sealReport.targets++
      queue.push({ a, b, p, stun, kind, passive, leech, study })
      if (record && a.side && !a.owner) {
        const o = (opening[a.id] ??= { t, kind, targets: [], x: a.x, y: a.y })
        if (o.t === t && !o.targets.includes(b.id)) o.targets.push(b.id)
      }
    }
    if(hand)for(const foe of groups[1])if(foe.handHit){
      hit(groups[0][0],foe,1,0,'마왕의 파멸',true)
      delete foe.handHit
    }
    // Queue research damage alongside ordinary hits so shield, death, kill
    // credit and replay processing all follow the same path.
    if (research==='judgment' && s.handDecision.key==='break' && s.handDecision.at+1===t) {
      // Judge after the interrupt damage is resolved, before unrelated attacks.
      queue.push({judgment:true})
    }
    if(research==='residue')for(const foe of groups[1]){
      const elapsed=t-foe.handResidue
      if(elapsed===20||elapsed===40||elapsed===60){
        const total=Math.round(foe.max*.06)
        const damage=Math.round(total*elapsed/60)-Math.round(total*(elapsed-20)/60)
        if(damage)hit(groups[0][0],foe,damage,0,'파멸의 잔재',true)
      }
    }
    if (commander && (t===1 || t===openingTick)) {
      const victims=targets.filter(u=>u.hp>0)
      const impact=t===openingTick
      const able=commander.hp>0 && victims.length>0 && !(impact&&s.handDecision?.key==='break'&&s.handDecision.casting&&s.handDecision.at<t)
      if (able || impact) {
        emit(impact?(able?'보스 강타':'보스 취소'):'보스 경고',commander,commander,able?victims.length:0,
          {source:bossPlan.name,ids:able?victims.map(u=>u.id):[],locked:bossPlan.ids,shape:bossPlan.shape,
            label:bossPlan.label,fx:bossPlan.fx,stun:bossPlan.stun})
        if (impact && able) {
          countUse(commander,bossPlan.name,'skills')
          for(const u of victims) hit(commander,u,bossPlan.power,bossPlan.stun,bossPlan.name)
        }
      }
    }
    const heal = (a, b, n, drain = false, mark = false, source) => {
      if (b.side && s.portal && n > 0) {
        if (assault) n *= .2
        if (b.scarUntil > t) {
          const lost = Math.min(n, Math.max(0,b.max-b.hp)) * Math.min(1,b.scar)
          n *= Math.max(0, 1 - b.scar)
          if (lost>=1 && b.scarOwner.atk>0) {
            hit(b.scarOwner,b,lost*0.5/(b.scarOwner.atk*mult),0,'상흔',true)
            react(b.scarOwner,b,'상흔')
          }
        }
        if (b.hp < b.max && charges.delete('silence')) {
          n *= 0.1
          emit('침묵의 부적', b, b)
        }
      }
      n *= 1 - pressure * 0.9
      if (n > 0) (b.heals ??= []).push([a, Math.round(n), drain, mark, source, study])
    }
    const zone = (a, b, r, kind) => {
      const victims = nearby(groups[1 - a.side], b, r)
      if (record && s.version === 72)
        emit('범위', a, b, r, { x: b.x, y: b.y, source: kind, targets: victims.map((u) => u.id) })
      return victims
    }
    const area = (a, b, r, p, stun = 0, kind = '광역', passive = false) => {
      for (const x of zone(a, b, r, kind)) hit(a, x, p, stun, kind, passive)
    }
    function poison(a, b, n = 1, transfer = false, cap = null) {
      if (b.k >= 12 && b.poison >= 5 && a.affinity === 6 && !transfer) {
        b.ticks = (b.ticks || []).filter((x) => x > t - 20)
        if (b.ticks.length < 2) {
          hit(a, b, 0.4, 0, '독 폭발', true)
          b.ticks.push(t)
          proc(a, b, '독 폭발')
        }
      }
      if (!transfer) b.infected = false
      const limit = cap ?? (a.el === 2 && a.affinity < 4 ? (s.diceMode?2:1) : 5)
      b.poison = Math.max(b.poison, Math.min(limit,b.poison+n))
      b.venom = a
      b.expire = t + 80
      b.tick ??= t + 20
    }
    function affinities(a, b, h) {
      const level = a.affinity,
        boss = b.k >= 12
      if (a.el === 0 && level >= (a.king ? 2 : 4)) {
        b.burner = a
        if (a.king && level >= 4) {
          for (const x of nearby(groups[1], b, 2.2)
            .filter((x) => x !== b)
            .slice(0, 2)) {
            if (!x.burner) emit('화염 확산', a, x)
            x.burner = a
            x.burnEnd = t + 60
            x.burnTick ??= t + 20
          }
        }
        b.burnEnd = t + 60
        b.burnTick ??= t + 20
        if (boss && level === 6) {
          b.burnCount = (b.burnCount || 0) + 1
          if (b.burnCount === 5) {
            hit(a, b, 1.2, 0, '연소 폭발', true)
            b.burnCount = 0
            proc(a, b, '연소 폭발')
          }
        }
      }
      if (a.king) {
        if (a.el === 3 && level === 6 && h % 5 === 0) {
          for (const x of zone(a, b, 1.9, '혈기 폭발')) hit(a, x, 0.7, 0, '혈기 폭발', false, 0.25)
        }
        if (a.el === 4 && level >= 4 && h % 4 === 0) hit(a, b, 0.55, 0, '그림자 추격', true)
        if (a.traits.연쇄 && h % 3 === 0) {
          const targets = groups[1].filter(x=>x!==b).sort((x,y)=>D(x,b)-D(y,b)).slice(0,a.traits.연쇄)
          if (targets.length) countUse(a,'연쇄')
          for (const x of targets) hit(a,x,0.62,0,'연쇄 번개',true)
        }
      }
      if (a.el === 1 && level >= 2) {
        b.slow = t + 40
        if(s.diceMode)b.frostTempo=t+40
      }
      if (a.el === 2 && level >= 2) poison(a, b)
      const ice = a.el === 1 && level >= 4 && h % 5 === 0,
        frost = a.rune === 1 && h % 5 === 0
      if (ice || frost) {
        if (frost) a.log.markN++
        if (ice && level === 6) b.ice = a
        if (boss) b.chilled = t + 40
        else {
          b.frozen = Math.max(b.frozen || 0, t + (ice ? 16 : 12))
          b.stun = Math.max(b.stun, b.frozen)
        }
        proc(a, b, boss ? '방어 ↓' : '빙결')
      }
      if (a.rune === 0 && h % 4 === 0) {
        area(a, b, 1.5, 0.6, 0, '각인', true)
        proc(a, b, '각인 폭발')
        a.log.markN++
      }
      if (a.rune === 2) {
        b.toxins ??= new Map()
        b.toxins.set(a, { end: t + 60, tick: b.toxins.get(a)?.tick ?? t + 20 })
        b.toxin = t + 60
        a.log.markN++
      }
      if (a.artifactBearer) {
        if (h % 5 === 0 && perks.has('net')) {
          trigger('net')
          for (const x of nearby(groups[1], b, 1.5)) x.root = Math.max(x.root, t + 40)
          proc(a, b, '로웬의 그물')
        }
        for (const [id, step, arc, ratio, stun, label] of artifactAttacks) {
          if (h % step || !perks.has(id)) continue
          trigger(id)
          for (const x of groups[1])
            if (D(a, x) <= Math.max(a.range + 1, 3) && cone(a, b, x, arc)) hit(a, x, ratio, stun, label)
          proc(a, b, label)
        }
      }
      if (a.gift >= 12 && h % (a.gift === 12 ? 6 : 5) === 0) {
        a.log.giftN++
        if (a.gift === 13) {
          for (const x of nearby(groups[1], b, 1.5)) x.root = t + 40
          proc(a, b, '계승 · 거미줄')
        } else {
          for (const x of groups[1])
            if (D(a, x) <= Math.max(a.range + 1, 3) && cone(a, b, x, a.gift === 12 ? 0.55 : 0.8))
              hit(a, x, a.gift === 12 ? 1.85 : 1.65, a.gift === 12 ? 0.5 : 0, '계승')
          proc(a, b, a.gift === 12 ? '계승 · 충격파' : '계승 · 브레스')
        }
      }
    }
    function strike(a, b, h, foes, prepared, repeat = false, scale = 1) {
      const final = a.lv === 3,
        rank = a.g,
        path = a.line,
        kin = groups[0],
        pulse = h % (final ? 2 : 3) === 0
      const pierce = (p, fan = false) => {
        const theta = Math.atan2(b.y - a.y, b.x - a.x)
        const rays = (fan ? [-0.46, 0, 0.46] : [0]).map((v) => ({
          x: a.x + Math.cos(theta + v),
          y: a.y + Math.sin(theta + v),
        }))
        for (const x of foes) if (rays.some((ray) => line(a, ray, x))) hit(a, x, p, 0, '관통')
      }
      const ability = innate[a.origin][rank].replace(/^[23]타 /, '').split(' · ')[0]
      if (a.king) {
        const start=queue.length, delayed=pending.length
        const index=technique(a, b, h, {
          repeat,
          prepared,
          kin,
          foes,
          hit,
          heal,
          area,
          zone,
          proc,
          nearby,
          pierce,
          poison,
          t,
          pending,
        })
        if (index==null || (queue.length===start && pending.length===delayed)) return
        if(a.handRevenge){
          tally.count++
          a.handRevenge=false
          scale*=1.3
          emit('복수의 귀환',a,a)
        }
        // One roll per attack skill, shared by its projectiles. Echoes never charge themselves.
        if (!repeat) {
          a.lastAttack=index
          const charge=a.traits.과충전
          if (charge && (a.charges=(a.charges||0)+1) >= 6-charge) {
            a.charges=0
            pending.push({a,b,t:t+6,kind:'과충전',index})
          }
          const surge=a.traits['불안정한 마력']
          if (surge && markRoll(100)<30) {
            scale+=0.6*surge
            react(a,a,'불안정한 마력')
          }
        }
        for(let i=start;i<queue.length;i++)queue[i].p*=scale
        for(let i=delayed;i<pending.length;i++)pending[i].scale=scale
        return
      }
      if (a.form === 13 && h % 3 === 0) {
        b.root = t + 35
        hit(a, b, 1, 0, '포식', false, 0.8)
        proc(a, b, '속박 포식')
      }
      if (a.origin === 0) {
        if (rank === 1 && h % 2 === 0) {
          hit(a, b, 0.6)
          proc(a, b, ability)
        }
        if (rank >= 2 && h % 3 === 0) {
          if (rank === 2) {
            hit(a, b, 0.75, 0.75)
            if (a.form === 12) b.broken = t + 60
          }
          if (rank === 3) area(a, a, 1.75, 1)
          if (rank === 4) pierce(1.65)
          proc(a, b, a.form === 12 ? '방어 파괴' : ability)
        }
      }
      if (a.origin === 1) {
        if (rank === 1 && h % 2 === 0) {
          hit(a, b, 0.65)
          proc(a, b, ability)
        }
        if (rank >= 2 && h % 3 === 0) {
          if (rank === 2 && path === 5) {
            if (!pulse) pierce(0.92, final)
          } else if (rank === 2) pierce(0.74)
          else
            for (const x of foes
              .slice()
              .sort((x, y) => D(x, b) - D(y, b))
              .slice(0, rank === 3 ? 4 : foes.length))
              hit(a, x, rank === 3 ? 0.78 : 0.72)
          proc(a, b, ability)
        }
      }
      if (a.origin === 2 && rank && h % 3 === 0) {
        if (rank === 3) {
          for (const x of foes
            .slice()
            .sort((x, y) => D(x, b) - D(y, b))
            .slice(0, 4)) {
            hit(a, x, 0.73)
            x.curse = t + 60
          }
        } else area(a, b, [0, 1.1, 1.5, 0, 2][rank], rank === 1 ? 0.55 : 0.84)
        if (rank === 4) summon(a, '수호 해골', 1)
        if (a.form === 14) zones.push({ a, x: b.x, y: b.y, start: t, end: t + 60 })
        proc(a, b, a.form === 14 ? '화염 지대' : ability)
      }
      if (a.origin === 4) {
        if (rank === 2 && h % 3 === 0) {
          area(a, b, 1.35, 0.68, 0.35)
          proc(a, b, '강타')
        }
        if (rank === 3 && (h === 1 || h % 4 === 0)) {
          const x = foes.slice().sort((x, y) => D(a, y) - D(a, x))[0]
          if (x.k < 12) {
            x.x = clip(a.x + 0.65, 10)
            x.y = a.y
            hit(a, x, 0.45, 0.45)
            proc(a, x, '사슬 견인')
          }
        }
        if (rank === 4 && h % 3 === 0) {
          hit(a, b, 1.5, 0.4, '탐식', false, 0.45)
          proc(a, b, '탐식')
        }
      }
      if (path == null || !pulse) return
      switch (path) {
        case 0:
          if (!final) return
          for (const x of nearby(kin, a, 2.4)) x.shield = Math.max(x.shield, Math.round(x.max * 0.13))
          break
        case 1:
          hit(a, b, 0.7)
          if (final) pierce(0.84)
          break
        case 3:
          for (let j = 1; j <= (final ? 3 : 2); j++)
            pending.push({ a, b, t: t + 3 * j, kind: '연발', follow: final })
          break
        case 5:
          pierce(rank === 2 ? 0.96 : 0.72, final)
          break
        case 6:
          area(a, b, 1.32, 0.85)
          if (final)
            for (const j of [-1, 1])
              pending.push({ a, b: { x: b.x, y: b.y + j * 0.85 }, t: t + (j + 2) * 4, kind: '폭격' })
          break
        case 7:
          summon(a, '수호 해골', final ? 2 : 1)
          break
        case 8:
          for (const x of final ? nearby(foes, b, 1.85) : [b]) {
            x.curse = t + 75
            hit(a, x, 0.5)
          }
          break
        case 9:
          hit(a, b, 0.86)
          break
        case 13:
          area(a, b, 0.83 + (final ? a.eaten * 0.46 : 0), 0.86)
          break
        case 14:
          area(a, b, 1.22, 0.62, 0.45)
          break
        default:
          return
      }
      proc(a, b, paths[path][final ? 1 : 0])
    }
    for (let i = pending.length - 1; i >= 0; i--) {
      const e = pending[i]
      if (e.t > t) continue
      pending.splice(i, 1)
      const b = e.b.hp > 0 ? e.b : closest(e.b, groups[1])
      const power=e.scale??1
      if (e.kind==='잔류 화살비') {
        if (e.a.hp>0) area(e.a,{id:e.b.id,x:e.x,y:e.y},2,0.43*power,0,e.kind)
        continue
      }
      if (e.kind==='박쥐 추격') {
        if (e.a.hp>0 && e.b.hp>0) {
          hit(e.a,e.b,0.78*power,0,e.kind,false,0.32)
          emit(e.kind,e.a,e.b)
        }
        continue
      }
      if (e.kind==='과충전') {
        if (e.a.hp>0 && b) {
          react(e.a,e.a,'과충전')
          strike(e.a,b,e.a.hits,groups[1],e.index,true)
        }
        continue
      }
      if (e.kind==='잔상') {
        if (e.a.hp>0 && b) {
          react(e.a,b,'잔상')
          hit(e.a,b,0.6,0,'잔상',true)
        }
        continue
      }
      if (e.kind === '휠윈드' || e.kind === '연속 베기') {
        if (e.a.hp <= 0) continue
        if (e.kind === '휠윈드') area(e.a, e.a, 2.1, 0.56*power, 0, e.kind)
        else if (e.b.hp > 0 && D(e.a, e.b) <= e.a.range + 0.25) {
          hit(e.a,e.b,0.56*power,0,e.kind)
          for (const x of nearby(groups[1],e.b,1.25))
            if (x!==e.b && D(e.a,x)<=e.a.range+0.6) hit(e.a,x,0.32*power,0,'가로 베기')
        }
        else continue
        emit(e.kind, e.a, b)
      } else if (e.kind === '연발') {
        if (e.b.hp > 0 || e.follow) {
          hit(e.a, b, 0.47*power, 0, '연발')
          emit('공격', e.a, b)
        }
      } else {
        area(e.a, e.b, 1.5, e.kind === '폭격' ? 0.49*power : 1.35, 0, e.kind, true)
        proc(e.a, b, e.kind)
      }
    }
    if (t === 160 && perks.has('moss')) trigger('moss')
    if (t === 160 && perks.has('moss'))
      for (const u of groups[0]) if (u.king) heal(u, u, 25, false, false, '생명의 이끼')
    if (t === 100 && charges.delete('lantern')) {
      const u = groups[0].filter((x) => x.king).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]
      if (u) {
        u.shield += 55
        emit('파수 등불', u, u, 55)
      }
    }
    if (t % 100 === 0) {
      const mage = groups[0].find((x) => x.king && x.el === 1 && x.affinity === 6)
      if (mage) {
        for (const x of groups[1]) {
          hit(mage, x, 0.82, 0.55, '눈보라')
          x.slow = t + 45
        }
        emit('눈보라', mage, mage)
      }
    }
    for (const z of zones)
      if (t <= z.end && (t - z.start) % 20 === 0) area(z.a, z, 1.55, 0.46, 0, '화염 지대', true)
    for (const u of groups[0].concat(groups[1])) {
      if (u.king) {
        if (t === 41 && charges.has('boots')) u.speed /= 1.4
        if (t % 60 === 0 && u.traits.재생 && u.hp < u.max) countUse(u, '재생')
        if (t % 80 === 0 && perks.has('pure') && u.affinity >= 4) trigger('pure')
        if (t % 60 === 0 && u.traits.재생 && u.hp < u.max)
          heal(u, u, u.max * 0.04 * u.traits.재생, false, false, '재생')
        if (t % 80 === 0 && perks.has('pure') && u.affinity >= 4) heal(u, u, 28, false, false, '순혈의 서약')
      }
      if (u.bleed && t <= u.bleedEnd && t % 20 === 0) hit(u.bleed, u, 0.22, 0, '출혈', false, 0.22)
      if (u.burner && u.burnTick === t) {
        hit(u.burner, u, 0.25, 0, '화상', true)
        u.burnTick += 20
        if (t >= u.burnEnd) {
          u.burner = null
          u.burnTick = null
        }
      }
      if (u.ice && (u.frozen === t || u.chilled === t)) {
        area(u.ice, u, 1.7, 1.25, 0, '해빙', true)
        proc(u.ice, u, '해빙 폭발')
        u.ice = null
      }
      if (u.toxins)
        for (const [a, v] of u.toxins)
          if (t === v.tick) {
            hit(a, u, 0.1, 0, '각인', true)
            v.tick += 20
            if (t >= v.end) u.toxins.delete(a)
          }
      if (u.poison && t === u.tick) {
        hit(u.venom, u, 0.2 * u.poison, 0, '중독', true)
        u.tick += 20
      }
      if (u.poison && t >= u.expire) {
        u.poison = 0
        u.tick = null
      }
      if (u.handDominate>t) continue
      if (t % 20 === 0) {
        if (u.king && u.origin === 2 && u.job === 6 && u.g === 3)
          for (const x of groups[0]) heal(u, x, priestRecovery(u,u.atk * 0.35))
        if (u.line === 12 && u.hp < u.max * 0.7) heal(u, u, u.lv === 3 ? (u.max - u.hp) * 0.12 : u.max * 0.03)
        if ((u.origin === 4 && u.g === 3) || (u.k === 8 && u.side)) heal(u, u, u.max * 0.02)
      }
      if ((u.line === 0 || (u.king && u.origin === 0 && u.job === 1)) && t % 45 === 1)
        for (const x of nearby(groups[1], u, 2.4)) {
          x.taunt = u
          x.until = t + (u.king && u.job === 1 ? 18 : 40)
        }
      if (u.returnAt === t) {
        Object.assign(u, u.home)
        u.target = null
        u.lock = null
        emit('귀환', u, u)
      }
      if (
        !u.king &&
        (u.leap || (t === 2 && (u.line === 9 || (u.origin === 3 && u.g >= 2) || u.line === 14)))
      ) {
        const charge = u.line === 14
        const b = charge || u.leap ? closest(u, groups[1]) : groups[1].slice().sort((a, b) => b.x - a.x)[0]
        if (charge && u.lv === 3)
          for (const x of groups[1])
            if (x.k < 12 && D(u, x) < D(u, b) + 1.6 && line(u, b, x, 1.12)) {
              x.x = b.x
              x.y = b.y
              x.root = t + 16
            }
        if (!charge && u.line === 9 && u.lv === 3 && !u.leap) {
          u.home = { x: u.x, y: u.y }
          u.returnAt = t + 14
        }
        u.x = clip(b.x - 0.45, 10)
        u.y = b.y
        u.target = b
        u.lock = null
        if (u.leap) u.cooldown = t + 1
        u.leap = false
        hit(u, b, charge ? 0.86 : u.line === 9 ? 1.55 : 0.72, charge ? 0.7 : 0)
        proc(u, b, charge ? '돌진' : '그림자 도약')
      }
      if (u.lord) {
        if (!u.enraged && u.hp <= u.max * 0.55) {
          u.enraged = true
          u.boost = 1.45
          summon(u, '망자 군단', 3)
          proc(u, u, '군주 · 2단계')
        }
        if (t % 160 === 45) summon(u, '망자 군단', u.enraged ? 3 : 2)
        if (t % 160 === 115) {
          for (const x of groups[0]) hit(u, x, u.enraged ? 0.89 : 0.68, 0, '영혼 흡수', false, 0.2)
          proc(u, u, '영혼 흡수')
        }
      }
    }
    if (groups[0].some((x) => x.king)) orders(groups[0], groups[1], t)
    const lines=s.frontline?groups.map(team=>team.filter(u=>u.range<2)):null
    // Allocate existing contacts before new ones. A guard can intercept a leap.
    for (const a of live)
      if (a.range < 2 && !(a.handDominate>t)) {
        const can = (b) => b.block > (locks.get(b) || 0) && D(a, b) <= (b.guard && t <= 100 ? 2.5 : 1.1)
        const b = a.lock?.hp > 0 && can(a.lock) ? a.lock : closest(a, groups[1 - a.side].filter(can))
        a.lock = b
        if (b) locks.set(b, (locks.get(b) || 0) + 1)
      }
    for (const a of live) {
      if(a.handDominate===t)a.target=a.lock=null
      if (a.stun > t) continue
      if(a.handDominate>t){
        // Do not switch sides. Other enemies remain valid targets for our army.
        const other=closest(a,groups[1].filter(u=>u!==a))
        a.target=other
        if(other&&a.root<=t&&a.range<2&&D(a,other)>a.range)
          moves.push([a,other,Math.min(D(a,other)-a.range,a.speed/20)])
        continue
      }
      const speed = a.speed * (a.handWarp > t ? 0.7 : a.handWard > 0 && a.handBond > t ? 1.2 : 1)
      const foes = groups[1 - a.side],
        ranged = a.range >= 2
      const near = closest(a, foes)
      if (!near) continue
      if (!lines && !s.portal && ranged && D(a, near) < (a.king ? 1.65 : 0.8) && a.flee <= t) {
        a.retreat = t + 12
        a.flee = t + 80
      }
      if (!lines && a.retreat > t) {
        if (a.root <= t) moves.push([a, near, -1 / 12])
        continue
      }
      // In frontline mode ranged units never retreat; melee pursue the actual
      // surviving back line as soon as the opposing frontline is gone.
      if (lines && !ranged && !lines[1-a.side].length) {
        const b = a.until > t && a.taunt?.hp > 0 ? a.taunt : near
        a.target = b
        const dist = D(a,b)
        if (a.root <= t && dist > a.range + .001)
          moves.push([a,b,Math.min(dist-a.range,speed*(a.slow>t?.9:1)/20)])
        a.stuck = 0
        a.lastDist = dist
        continue
      }
      const free = (b) => (seats.get(b) || 0) < (b.k >= 12 ? 8 : 4)
      let b = a.target
      if (a.lock) b = a.lock
      else if (ranged) b = near
      else if (a.guard && t <= 100) b = closest(a, nearby(foes, a, 2.5).filter(free))
      else if (!b || b.hp <= 0 || !free(b) || D(a, b) > a.range + 2 || a.stuck >= 20)
        b = closest(a, foes.filter(free), 1.5)
      if (ranged && [4, 6, 8].includes(a.line)) {
        const reach = nearby(foes, a, a.range)
        if (reach.length) {
          if (a.line === 4) b = reach.sort((x, y) => D(y, a) - D(x, a))[0]
          if (a.line === 6)
            b = reach.sort((x, y) => nearby(foes, y, 1.32).length - nearby(foes, x, 1.32).length)[0]
          if (a.line === 8) b = reach.sort((x, y) => y.atk - x.atk)[0]
        }
      }
      const engaged = s.portal && !ranged && a.target?.hp > 0 && D(a,a.target) <= a.range+.001
      if (a.king) {
        if (ranged) b = a.focus || (s.portal && b && D(a,b)<=a.range ? b : near)
        else if (!engaged && !frontline(a) && a.anchor && a.anchor !== a) {
          const guard = a.anchor
          // Close the gap to the line, then fight from its flank. No back-line jumps.
          const nearGuard = closest(guard, foes)
          b = D(a, near) <= a.range ? near : nearGuard
          // Once in contact, pursue until the target dies. Only close ranks on approach.
          if (a.chasing?.hp > 0) b = D(a, near) <= a.range ? near : a.chasing
          else if (D(a, b) <= a.range || D(guard, b) <= 1.85 || (a.waited || 0) >= 30) {
            a.chasing = b
            a.waited = 0
          } else if (D(a, guard) > 1.6 || a.hold) {
            a.waited = (a.waited || 0) + 1
            if (a.root <= t && D(a, guard) > 0.72 && (!s.portal || guard.x>a.x))
              moves.push([a, guard, Math.min(D(a, guard) - 0.72, speed / 20)])
            a.target = null
            continue
          }
        }
      }
      // A last survivor can still be attacked when all four preferred melee positions are taken.
      if (s.portal && !b && !ranged && !(a.guard && t <= 100)) b = near
      if (engaged) b = a.target
      else if (s.portal && !ranged && D(a,near)<=a.range+.001) b=near
      if (a.until > t && a.taunt.hp > 0 && (!engaged || D(a,a.taunt)<=a.range+.001)) b = a.taunt
      if(lines){
        const front=lines[1-a.side]
        const close=front.length && closest(a,front)
        const forced=a.until>t&&a.taunt?.hp>0
        if(!forced&&!ranged && close && (!b||b.range>=2||D(a,b)>a.range+.01))b=close
        if(!b)b=near
        a.target=b
        if(ranged)continue
        if(front.length && b.range<2 && (a.side?b.x<5.1:b.x>4.9)){
          const tx=a.side?5.34:4.66
          const step=speed*(a.slow>t ? .9 : 1)/20
          const dist=D(a,b)
          if(a.root<=t && dist>a.range+.001){
            // A long-reach boss can stop outside both normal and crowded
            // reach. Keep ordinary formation combat and crowding unchanged.
            const atLine=Math.abs(a.x-tx)<=.001
            const blocked=dist>a.range+(s.portal ? crowdAllowance : .001)
            const aligned=Math.abs(b.y-a.y)<=.36
            // Only continue a step begun on this line, never a leap behind it.
            const closeGap=(atLine && blocked) || (a.gapTick===t-1 && a.gapTarget===b)
            if(b.champion && aligned && closeGap && lines[a.side].some(ally=>D(b,ally)<=b.range+.001)){
              a.gapTick=t
              a.gapTarget=b
              moves.push([a,{x:b.x,y:b.y},Math.min(step,dist-a.range)])
            }else{
              const dest={x:tx,y:aligned?a.y:b.y}
              moves.push([a,dest,Math.min(step,D(a,dest))])
            }
          }
          continue
        }
      }
      a.target = b
      if (!b) continue
      if (!ranged) seats.set(b, (seats.get(b) || 0) + 1)
      const dist = D(a, b)
      if (dist > a.range + 0.001) {
        if (a.root <= t)
          moves.push([
            a,
            b,
            Math.min(dist - a.range, (speed * (a.pursuing ? 2 : 1) * (a.slow > t ? 0.9 : 1)) / 20),
          ])
        a.stuck = a.lastDist <= dist + 0.00001 ? (a.stuck || 0) + 1 : 0
      } else {
        a.stuck = 0
        if (s.portal && ranged && a.root <= t && !a.champion && !a.owner) {
          const aim = supportAdvance(a, groups[a.side], foes)
          if (aim) moves.push([a,aim,Math.min(D(a,aim),speed*.8/20)])
        }
      }
      a.lastDist = dist
    }
    if (s.portal&&!lines) surround(groups[0], groups[1], t)
    for (const [a, b, v] of moves) {
      if (v > 0 && b.ring?.has(a) && D(a, b) <= 2.35) continue
      const d = D(a, b) || 1
      if (Math.abs(v) > 0.001) a.moved = t
      if(Math.abs(v)>.001 && (a.handWarp>t || (a.handWard>0 && a.handBond>t)))
        tally.count=metrics.affected.add(a).size
      a.x = clip(a.x + ((b.x - a.x) * v) / d, 10)
      a.y = clip(a.y + ((b.y - a.y) * v) / d, 5)
    }
    const planted = new Set()
    if (s.portal) for (const a of live) {
      const b = a.target
      if (b?.hp > 0 && D(a,b) <= a.range + 0.001) {
        planted.add(a)
        if (a.range<2 && (b.range >= 2 || D(a,b) <= b.range + 0.001)) planted.add(b)
      }
    }
    for (let i = 0; i < live.length; i++)
      for (let j = 0; j < i; j++) {
        const a = live[i],
          b = live[j]
        if(lines)continue
        const pair = a.target?.ring
        const converge = pair && pair === b.target?.ring && pair.has(a) && pair.has(b)
        // At a crowded approach, allies can squeeze past instead of forcing
        // an engaged soldier to move backwards. The sprite layout still separates them.
        const entering = u=>u.range<2 && u.target?.ring?.jammed && D(u,u.target)>u.range+.001
        if(s.portal && a.side===b.side && (entering(a)||entering(b))) continue
        const gap = converge ? 0.55 : s.portal ? (a.champion || b.champion ? 0.87 : 0.69) : 0.56
        if (Math.abs(a.x - b.x) > gap || Math.abs(a.y - b.y) > gap) continue
        const d = D(a, b)
        if (d >= gap) continue
        // A newcomer yields to a planted fighter instead of shoving the line.
        const heldA = s.portal && planted.has(a)
        const heldB = s.portal && planted.has(b)
        if (heldA && heldB) continue
        const dx = (d ? (a.x - b.x) / d : 0) * (gap - d)
        const dy = (d ? (a.y - b.y) / d : 1) * (gap - d)
        const share = heldA ? 0 : heldB ? 1 : 0.5
        a.x = clip(a.x + dx * share, 10)
        a.y = clip(a.y + dy * share, 5)
        b.x = clip(b.x - dx * (1-share), 10)
        b.y = clip(b.y - dy * (1-share), 5)
      }
    for (const a of groups[0].concat(groups[1])) {
      // Discard one tick of cooldown progress in five for exactly 3s.
      if(a.handRoar>t && (a.handRoar-t)%5===0 && a.cooldown>t){
        a.cooldown++
        tally.count=metrics.affected.add(a).size
      }
      if (a.stun > t || a.retreat > t || !a.atk) continue
      if(a.handDominate>t){
        const other=a.target
        if(!other||other===a||!other.side||other.hp<=0||(!(lines&&a.range>=2)&&D(a,other)>a.range+.001))continue
        a.cooldown??=t+(a.wind??Math.round(a.interval*10))
        if(t>=a.cooldown){
          a.cooldown=t+Math.round(a.interval*20/a.boost)
          hit(a,other,1,0,'평타')
          emit('공격',a,other)
        }
        continue
      }
      let prioritized=false
      if(research==='hunt' && a.handHaste>t){
        const reach=lines&&a.range>=2?groups[1]:nearby(groups[1],a,a.range)
        prioritized=reach.length>0
        if(reach.length)a.target=reach.reduce((x,y)=>x.hp*y.max<=y.hp*x.max?x:y)
      }
      const foes = groups[1 - a.side],
        b = a.target,
        k = a.owner ? -1 : a.k
      if (a.pursueAt && t>=a.pursueAt && a.root<=t) {
        delete a.pursueAt
        if(foes.includes(quarry) && quarry.hp>0 && D(a,quarry)<=2.5){
          hit(a,quarry,5,0,'추격 참격')
          proc(a,quarry,'추격 참격')
        }
      }
      if (a.side && tactics && a.squad === tactics && marked.length && (!a.salvo ? t >= 8 : t >= a.salvo)) {
        const arrows = tactics === 'volley' && k === 1
        const bomb = tactics === 'siege' && k === 7
        if (arrows || bomb) {
          const second = !!a.salvo
          a.salvo = followUp && !second ? t + salvoDelay : Infinity
          if(followUp && !warnedSalvo){
            warnedSalvo=true
            emit('재공격 예고',a,a,salvoDelay/20)
          }
          const victims = marked.filter(u=>u.hp>0)
          const name = arrows ? '관통' : '폭탄'
          if (victims.length) {
            for (const victim of victims) {
              const power = arrows ? (victim === marked[0] ? 1 : 2.6) : Math.min(3.6, 0.65*marked.length)
              hit(a, victim, power * (second ? 2 : 1), 0, name)
            }
            proc(a, victims[0], name)
          }
        }
      }
      if (a.king && a.precast != null && t >= a.prepareAt) {
        strike(a, b || foes[0], a.hits + 1, foes, a.precast)
        delete a.precast
        a.opened = true
      }
      if (a.medic && a.lastCast?.[0] == null && groups[0].some((u) => u.hp <= 0.8 * u.max)) {
        strike(a, b || foes[0], a.hits + 1, foes, 0)
        a.opened = true
      }
      if (a.order && t >= a.orderAt && (a.order !== 'priest' || groups[1].some((u) => u.hp <= 0.8 * u.max))) {
        a.orderAt = t + 84
        const near = groups[1].reduce((p, q) => (p.hp / p.max < q.hp / q.max ? p : q))
        if (a.order === 'priest') {
          heal(a, near, Math.round(a.atk * 1.55), false, false, '성채 기도')
          proc(a, near, '성채 기도')
        }
        if (a.order === 'wall') {
          a.ward = t + 44
          near.shield += 34
          proc(a, near, '방패 대형')
        }
        if (a.order === 'knight' && b) {
          hit(a, b, 1.18, 0.35, '기사 돌격')
          proc(a, b, '기사 돌격')
        }
        if (a.order === 'court') {
          const cluster = foes.reduce((p, q) =>
            nearby(foes, p, 1.6).length >= nearby(foes, q, 1.6).length ? p : q,
          )
          area(a, cluster, 1.6, 0.96, 0, '궁정 마법')
          proc(a, cluster, '궁정 마법')
        }
      }
      if (a.frontIds && t >= (a.secondCannon || 60)) {
        for (const u of foes) if (a.frontIds.includes(u.id) && u.hp > 0) {
          hit(a,u,a.secondCannon ? 10 : 5,0,'왕실 포격')
          proc(a,u,'왕실 포격')
        }
        if(a.frontIds.length>=3 && !a.secondCannon){
          a.secondCannon=t+100
          emit('재포격 준비',a,a)
        } else delete a.frontIds
      }
      if (a.command && t >= a.commandAt) {
        a.commandAt = t + 100
        const kin = groups[1],
          patient = kin.reduce((x, y) => (x.hp / x.max < y.hp / y.max ? x : y))
        if (a.command === 2) {
          patient.shield += 20
          proc(a, patient, '성벽 엄호')
        } else {
          heal(a, patient, 24)
          patient.banner = t + 36
          proc(a, patient, '왕실 지휘')
        }
      }
      if (a.champion === 20 && !a.cycle && t >= a.skill && !nearby(foes, a, 2.45).length) a.skill = t + 1
      if (a.champion && t >= a.skill) pattern(a, foes, groups[1], t, { area, hit, proc, zones, line, heal })
      else if (t >= a.skill) {
        if (k === 2 && a.root <= t) {
          let dest = foes
            .slice()
            .sort((x, y) => (y.range >= 2) - (x.range >= 2) || Math.abs(x.y - a.y) - Math.abs(y.y - a.y))[0]
          const raid = tactics === 'ambush' && a.squad === tactics
          if (raid && quarry) {
            if(!foes.includes(quarry)||quarry.hp<=0){a.skill=Infinity;continue}
            dest=quarry
          }
          const guard = raid && dest.range >= 2 && escort(foes,dest)
          if(raid && quarry){
            if(guard){
              raidReport.blocked++
              emit('호위 성공',guard,quarry)
            }else{
              a.pursueAt=t+30
              raidReport.landed++
              emit('호위 돌파',a,quarry)
            }
          }
          if (guard) dest = guard
          a.x = clip(dest.x + 0.55, 10)
          a.y = dest.y
          a.lock = null
          a.target = dest
          hit(a, dest, raid && dest.range >= 2 ? (quarry ? 7 : 3.5) : 1.5, 0, '도약')
          proc(a, dest, '도약')
          a.skill = Infinity
          continue
        }
        if (k === 9) {
          const patient = nearby(groups[a.side], a, 4)
            .filter((x) => x.hp < x.max && (!s.portal || x.hp <= x.max * 0.8))
            .sort((x, y) => x.hp / x.max - y.hp / y.max)[0]
          if (patient) {
            const order = tactics === 'order' && a.squad === tactics
            heal(a, patient, a.atk * (order ? 3.4 : 2.2))
            a.skill = t + (order ? 36 : 60)
            proc(a, patient, '치료')
          }
        }
        if (k === 10 && b && D(a, b) <= 4) {
          area(a, b, 1.5, 1.65, 0, '화염')
          proc(a, b, '화염')
          a.skill = t + 100
        }
        if ((k === 11 || k === 12) && nearby(foes, a, 2).length >= (k === 11 ? 2 : 1)) {
          area(a, a, 2, k === 11 ? 1.2 : 1.75, 1, '지면 강타')
          proc(a, a, '지면 강타')
          a.skill = t + 100
        }
        if (k === 13 && b && D(a, b) <= a.range + 0.01) {
          for (const x of nearby(foes, b, 1.5)) x.root = t + 40
          summon(a, '새끼 거미', 2)
          proc(a, b, '거미줄')
          a.skill = t + 100
        }
        if (k === 14 && b && D(a, b) <= 4) {
          for (const x of nearby(foes, a, 4)) if (cone(a, b, x)) hit(a, x, 2.2, 0, '브레스')
          proc(a, b, '브레스')
          a.skill = t + 110
        }
      }
      // Crowding may push a melee attacker a few pixels back after each step.
      // Count repeated blocked approaches only. Root and stun never grant reach.
      if (s.portal && b && a.range < 2) {
        a.crowded =
          a.contact === b && a.root <= t && D(a, b) > a.range + 0.001 && D(a, b) <= a.range + crowdAllowance
            ? (a.crowded || 0) + 1
            : 0
        a.contact = b
      }
      const firing=lines&&a.range>=2
      if (!b || (!firing&&D(a, b) > a.range + 0.001 && !(a.crowded >= 6 && (!lines || lines[1-a.side].length)))) continue
      if(firing&&t<Math.min(25,Math.max(0,(D(a,b)-a.range)*5)))continue
      if(a.handHaste>t&&a.cooldown>t)a.cooldown--
      if (a.cooldown == null) {
        a.cooldown = t + (a.wind ?? Math.round(a.interval * 10))
        if (a.line === 4 && (!a.king || a.cooldown - t < 8)) emit('조준', a, b)
      }
      if (t < a.cooldown) {
        if (a.line === 4 && a.cooldown - t === 8) emit('조준', a, b)
        continue
      }
      const rage = a.traits?.광전사 && a.hp <= a.max / 2 ? a.traits.광전사 : 0
      if (rage && !a.raging) countUse(a, '광전사')
      if (rage && !a.raging) emit('광전사', a, a)
      a.raging = rage
      a.cooldown = t + Math.round((a.interval * 20 * (a.frostTempo>t?1.08:1)) / a.boost / (1 + rage * 0.24 + (a.hp<=a.max/2 ? (a.traits?.['피의 광란']||0)*0.1 : 0)))
      if(prioritized)tally.count++
      const h = ++a.hits
      const sniper = a.line === 4
      hit(
        a,
        b,
        (sniper ? (a.lv === 3 ? (a.king ? 1.95 : 2.35) : 1.45) : 1) *
          (research==='fury'&&a.handHaste>t?1.15:1) *
          (a.harvest ? 1.8 : 1) *
          (a.reap ? 1 + 0.65 * a.reap : 1) * (1+(a.painStrike||0)),
        0,
        sniper ? '저격' : '평타',
        false,
        k === 3 && a.side ? 0.35 : a.king && a.origin === 3 ? (a.g === 3 ? 0.24 : 0.20) : 0,
      )
      if (a.lineage && a.origin===1 && h%4===0) {
        hit(a,b,0.55,0,'달빛 화살',true)
        const other=a.lineage===6 && foes.find(x=>x!==b && x.hp>0)
        if(other)hit(a,other,0.55,0,'관통 화살',true)
        emit('종족 연계',a,b,0,{source:other?'관통 화살':'달빛 화살'})
      }
      if(a.lineage && a.origin===2 && h%3===0){
        b.judged=t+60
        b.judge=a
        emit('종족 연계',a,b,0,{source:'심판의 낙인'})
      }
      if(a.lineage && a.origin===3 && a.pool>=a.max*0.08){
        a.pool-=a.max*0.08
        area(a,b,2,a.lineage===6?1.1:0.9,0,'진홍 혈폭',true)
        if(a.lineage===6)for(const x of nearby(groups[0],a,2))if(x.hp>0)heal(a,x,x.max*0.02,false,false,'진홍 혈폭')
        emit('종족 연계',a,b,0,{source:'진홍 혈폭'})
      }
      if (a.painStrike) {
        emit('각인 발동',a,b,0,{source:'고통의 축복'})
        a.painStrike=0
      }
      if (a.traits?.잔상 && markRoll(100)<20*a.traits.잔상)
        pending.push({a,b,t:t+4,kind:'잔상'})
      if (a.reap) {
        countUse(a, '사신')
        a.reap = 0
      }
      a.pursuing = false
      a.harvest = false
      emit('공격', a, b)
      if (sniper) proc(a, b, '저격')
      if (a.el != null) affinities(a, b, h)
      if (a.origin != null && !a.owner) {
        if (!a.opened) strike(a, b, h, foes)
        a.opened = false
        if (a.king && perks.has('duet') && h % 4 === 0) {
          const partner = groups[0].find(
            (x) => x !== a && x.king && x.origin === a.origin && x.title === a.title,
          )
          if (partner) {
            const original = partner.lastCast
            partner.lastCast = []
            strike(partner, b, partner.hits, foes)
            partner.lastCast = original
            trigger('duet')
            proc(partner, b, '쌍둥이의 운명')
          }
        }
        if (a.talents) {
          study = true
          cast(
            a,
            b,
            h,
            t,
            groups[0].filter((x) => x.king),
            foes,
            { proc: (a, b, name) => proc(a, b, name, true), area, hit, heal, line, grant, affect },
          )
          study = false
        }
        continue
      }
      if (k === 0 && every(h, 3, s.portal && 2)) {
        queue.at(-1).stun = 0.6
        proc(a, b, '기절')
      }
      if (k === 1 && every(h, 4, s.portal && 1)) {
        for (const x of foes) if (x !== b && line(a, b, x) && D(a, x) > D(a, b)) hit(a, x)
        proc(a, b, '관통')
      }
      if (k === 5) {
        poison(a, b)
        if (b.poison === 5) {
          b.poison = 0
          b.tick = null
          hit(a, b, 1.8)
          proc(a, b, '맹독')
        }
      }
      if (k === 7 && every(h, 3, s.portal && 2)) {
        area(a, b, 1.35, 0.8, 0, '폭탄')
        proc(a, b, '폭탄')
      }
    }
    // Resolve all attacks on the same tick before applying deaths.
    for (let index=0;index<queue.length;index++) {
      const blow=queue[index]
      if(blow.judgment){
        const doomed=groups[1].filter(u=>regularFoe(u)&&u.hp<=u.max*.12)
          .sort((x,y)=>x.hp/x.max-y.hp/y.max||x.id-y.id).slice(0,3)
        queue.splice(index+1,0,...doomed.map(b=>({
          a:groups[0][0],b,p:b.hp+b.shield,kind:'마왕의 심판',passive:true
        })))
        continue
      }
      const { a, stun, kind, passive, leech } = blow
      let { b, p } = blow
      if (a.king && !a.side && b.side && !passive && singles.has(kind)) {
        const royal = kind === '왕의 종말'
        if (royal || b.hp <= 0) {
          const next = focus(a, b, groups[1], kind)
          if (!next) {
            if (record) emit('대상 소멸', a, b, 0, { source: kind })
            continue
          }
          if (next !== b && record) emit('재조준', a, next, 0, { from: b.id, source: kind })
          b = next
          if (royal) {
            p = b.champion ? 3 : 1.5
            proc(a, b, kind, true)
          }
          if (kind === '심판' && blow.study) p = b.hp / b.max < 0.45 ? 3.4 : 1.8
          if (kind === '일식') b.curse = t + 40
        }
      }
      if (b.dodge && !passive && roll(100) < Math.round(b.dodge * 100)) {
        emit('회피', b, b)
        if (b.line === 10) {
          hit(b, a, 0.9, 0, '반격', true)
          if (b.lv === 3) {
            summon(b, '분신', 1)
            const copy = live.find((x) => x.owner === b.id && x.title === '분신')
            if (copy) {
              a.taunt = copy
              a.until = t + 50
            }
          }
        }
        continue
      }
      if (b.king && b.hp > 0 && !passive && charges.delete('bell')) {
        b.log.stopped += Math.round((a.atk * p * mult * 100) / (100 + b.def))
        emit('새벽종', b, b)
        continue
      }
      if (b.king && stun && b.hp > 0 && t >= b.immune && charges.delete('charm')) emit('해방의 부적', b, b)
      else if (stun && t >= b.immune) {
        b.stun = Math.max(b.stun, t + Math.round(stun * (b.k >= 12 ? 10 : 20)))
        b.immune = b.stun + 40
        if (record && s.version === 72 && ['빙하 파동', '빙결진'].includes(kind))
          emit('냉기 기절', a, b, 0, { source: kind })
      }
      const defense =
        b.def * (b.handBreak > t ? 0.5 : 1) *
        (a.talents?.has('갑옷 관통') && !passive ? 0.55 : 1) *
        (b.exposedUntil>t ? 1-b.armorLoss : 1) *
        (b.chilled > t ? 0.9 : 1) *
        (b.broken > t ? 0.45 : 1)
      let n =
        a.atk *
        p *
        damageFactor(a,kind) *
        (a.banner > t ? 1.1 : 1) *
        (b.curse > t ? 1.2 : 1) * (b.judged>t && !a.side ? 1.08 : 1) *
        mult *
        (passive && kind !== '반격' ? 1 : 100 / (100 + defense))
      if (tactics === 'wall' && b.side && b.squad === tactics && [4,8].includes(b.k) &&
          !passive && !(b.broken > t) && a.x < b.x && Math.abs(b.y-a.y) <= b.x-a.x)
        n *= assault ? .92 : .55
      if(assault && a.side && !b.side && !passive) n*=1.35
      let critical = false
      if (a.king && !passive) {
        if (t <= 120 && a.openingPower) n *= 1 + a.openingPower
        if (a.traits.정조준 && t - (a.moved || 0) >= 20) {
          n *= 1 + 0.05 * a.traits.정조준 * Math.min(4, Math.floor((t - (a.moved || 0)) / 20))
          countUse(a, '정조준')
        }
        if (a.traits.상흔) {
          b.scarUntil = t + 60
          b.scar = 0.35 * a.traits.상흔
          b.scarOwner=a
        }
        if (a.traits.처형 && b.hp <= b.max * 0.3) countUse(a, '처형')
        if (perks.has('prism') && a.affinity >= 4 && !['직격', '평타'].includes(kind)) {
          n *= 1.12
          trigger('prism')
        }
        if (a.traits.처형 && b.hp <= b.max * 0.3) n *= 1 + 0.28 * a.traits.처형
      }
      const darkCrit = a.el===4 && a.affinity>=2
      const weak = a.traits?.['약점 포착']
      const precision = a.traits?.정밀 || 0
      if (!passive && (darkCrit || precision || weak)) {
        const baseCrit=darkCrit && roll(100)<10
        if (baseCrit || ((precision||weak) && markRoll(100)<15*precision+(weak?5:0))) {
          n *= darkCrit && a.affinity >= 4 ? 2 : 1.5
          if (!baseCrit && precision) countUse(a,'정밀')
          if (weak) {
            b.exposedUntil=t+60
            b.armorLoss=weak*0.2
            react(a,b,'약점 포착',!baseCrit && precision?'정밀 → 약점 포착':null)
          }
          critical = true
          if (a.talents?.has('재장전') && a.cooldown > t + 5) {
            a.cooldown = t + 5
            proc(a, a, '재장전', true)
          }
          if (a.king && b.hp > 0 && charges.delete('stone'))
            hit(a, b, 65 / (a.atk * mult), 0, '메아리 돌', true)
          emit('치명타', a, b)
        }
        if (darkCrit && a.affinity === 6 && b.hp > 0 && b.hp <= b.max * 0.15) {
          if (b.k < 12) {
            n = b.hp + b.shield
            emit('처형', a, b)
          } else if (!(b.dark > t)) {
            n += Math.min(b.max * 0.005, a.atk * 1.5)
            b.dark = t + 20
            emit('암흑 절단', a, b)
          }
        }
      }
      if (!passive && a.rune === 4 && b.hp > 0 && b.hp <= b.max * 0.3) {
        a.log.markN++
        n *= 1.2
      }
      if (!passive && b.line === 2 && a.x >= b.x && !(b.counter > t)) {
        b.counter = t + 16
        hit(b, a, 0.75, 0, '반격', true)
        proc(b, a, '반격')
        if (b.lv === 3) {
          for (const x of nearby(groups[0], b, 2.6)) x.banner = t + 45
          emit('전투 깃발', b, b)
        }
      }
      if (b.counterEnd > t && !passive) hit(b, a, 0.27, 0, '방벽 반격', true)
      n *= 1 + 2.4 * pressure
      const raw = n
      if (b.incoming) n *= b.incoming
      if (kind === '가시 반사') n = a.atk * p * mult
      if (b.ward > t) n *= 0.82
      if (b.king && b.origin === 4 && b.g === 3 && b.job === 5) {
        n *= 0.8
        if (!passive) hit(b, a, 0.35, 0, '반사', true)
      }
      if(b.hp>0 && n>0 && (b.handRest>t || (b.handSanctuary>t&&b.hp<=b.max*.30)))tally.count++
      if(b.handRest>t)n*=.88
      if(b.handSanctuary>t&&b.hp<=b.max*.30)n*=.75
      if (b.king && !passive && b.hp > 0)
        b.log.stopped += Math.max(0, Math.round(raw * (1 + defense / 100)) - Math.round(n))
      n = Math.max(1, Math.round(n))
      if (!b.side && !passive && n > 1) {
        const guard = groups[0].find(
          (x) => x !== b && x.king && x.origin === 4 && x.g < 3 && x.job === 6 && x.hp > 0 && D(x, b) < 2.5,
        )
        if (guard) {
          const split = Math.floor(n * 0.2)
          n -= split
          if (split) hit(a, guard, split / (a.atk * mult), 0, '분산', true)
        }
      }
      if (b.king && b.hp > 0 && !passive && n > 1) {
        const guardian = groups[0].find((x) => x !== b && x.traits?.수호 && x.hp > 0 && D(x, b) <= 2.5)
        if (guardian) {
          const share = Math.floor(n * 0.14 * guardian.traits.수호)
          if (share) {
            countUse(guardian, '수호')
            n -= share
            hit(a, guardian, share / (a.atk * mult), 0, '수호', true)
          }
        }
      }
      if(kind==='마왕의 파멸')n=Math.ceil(b.max*(breakDamage(s)/100))
      const handExtra=kind==='마왕의 심판'||kind==='파멸의 잔재'||kind==='폭발하는 방벽'
      if(handExtra)n=p
      const absorbed = Math.min(n, b.shield)
      if (record && absorbed && s.version === 72) emit('보호막 흡수', b, b, absorbed)
      if (record && absorbed && b.wards) {
        for (const layer of b.wards) {
          const used = Math.min(layer.amount, Math.max(0, absorbed - layer.before))
          layer.before = Math.max(0, layer.before - absorbed)
          layer.amount -= used
          if (used) emit('특화 방어', layer.a, b, used, { source: layer.source })
        }
        b.wards = b.wards.filter((w) => w.amount)
      }
      // FIFO as for other tracked barriers. Count only the soul shield layer.
      if(absorbed && research==='soul' && metrics?.layers.has(b)){
        const layer=metrics.layers.get(b)
        const used=Math.min(layer.left,Math.max(0,absorbed-layer.before))
        layer.before=Math.max(0,layer.before-absorbed)
        layer.left-=used
        tally.count+=used
      }
      b.log.absorbed += absorbed
      b.shield -= absorbed
      if(absorbed&&b.handWard>0){
        b.handWard=Math.max(0,b.handWard-absorbed)
        if(!b.handWard&&research==='burst'){
          const victims=nearby(groups[1],b,2.5).filter(regularFoe)
            .sort((x,y)=>D(b,x)-D(b,y)||x.id-y.id).slice(0,3)
          for(const enemy of victims)hit(b,enemy,Math.round(b.max*.08),0,'폭발하는 방벽',true)
        }
      }
      if (absorbed && b.hp > 0 && !b.shield && b.traits?.['마력 역류'] && !(b.reverse > t)) {
        b.reverse = t + 40
        react(b,b,'마력 역류')
        area(b, b, 2.35, 0.85 * b.traits['마력 역류'], 0, '마력 역류', true)
      }
      n -= absorbed
      if (b.king && b.hp > 0 && n >= b.hp) {
        if (b.traits.불굴 && !b.endure) {
          countUse(b, '불굴')
          b.endure = t + 13 * b.traits.불굴
          emit('불굴', b, b)
        }
        if (!(t < b.endure) && !b.survived && b.talents?.has('불사 방벽')) {
          b.survived = true
          b.wallUntil = b.endure = t + 60
          proc(b, b, '불사 방벽', true)
        }
        if (!(t < b.endure) && heart) {
          heart = false
          b.endure = t + 60
          trigger('heart')
          proc(b, b, '불사의 심장')
        }
        if (t < b.endure) {
          if (record && t < b.wallUntil) emit('불사 유지', b, b, 1)
          n = b.hp - 1
        }
      }
      const actual = Math.min(Math.max(0, b.hp), n)
      // Lethal overkill cannot become hidden debt against a simultaneous heal.
      if (kind === '분산' || kind === '수호' || kind === '희생') b.log.shared += actual
      b.hp -= s.portal ? actual : n
      // Guard damage can trigger reactions, but never another redirect or a reflection loop.
      const reactive = !passive || kind === '수호'
      if (b.king && actual) {
        if(b.lineage && b.origin===4 && b.hp>0 && !passive && !(b.wrath>=5)){
          b.wrath=(b.wrath||0)+1
          b.boost+=0.04
          if(b.wrath===5){
            if(b.lineage===6)b.atk=Math.round(b.atk*1.08)
            emit('종족 연계',b,b,0,{source:'분노 폭발'})
          }
        }
        if (b.hp > 0 && b.hp <= b.max * 0.5 && charges.delete('candle')) {
          b.shield += 55
          emit('수호의 촛불', b, b)
        }
        if (b.hp > 0 && reactive && b.traits['고통의 축복'] && !(b.pain >= 5)) {
          b.pain = (b.pain || 0) + 1
          b.painBase ??= b.atk
          b.atk += Math.max(1, Math.round(b.painBase * 0.03 * b.traits['고통의 축복']))
          if (b.pain===5) b.painStrike=0.5*b.traits['고통의 축복']
          countUse(b, '고통의 축복')
        }
        if (!passive && D(a, b) <= 1.8 && charges.delete('needle'))
          hit(b, a, 55 / (b.atk * mult), 0, '반격 바늘', true)
        if (b.hp > 0 && b.hp <= b.max * 0.35 && charges.delete('salve'))
          heal(b, b, 60, false, false, '구급 가방')
        if (b.hp === 0) {
          if (b.origin === 4 && b.g === 4 && !b.returned) {
            b.returned = true
            b.hp = Math.round(b.max * (0.15 + 0.1 * b.lv))
            emit('부활', b, b)
          } else if (b.talents?.has('불사의 밤') && !b.survived) {
            b.survived = true
            b.hp = Math.round(b.max * 0.4)
            proc(b, b, '불사의 밤', true)
          } else if(b.lineage && b.origin===0 && !b.boneBack && boneReturns>0){
            boneReturns--
            b.boneBack=true
            b.hp=Math.max(1,Math.round(b.max*0.25))
            if(b.lineage===6)b.boost+=0.2
            emit('종족 연계',b,b,b.hp,{source:'백골 귀환'})
          } else if (immortal) {
            trigger('return')
            immortal = false
            b.hp = Math.round(b.max * 0.25)
            emit('불멸의 군단', b, b, b.hp)
          } else if (pactLife && b.pactRevive) {
            pactLife=false
            b.hp=Math.max(1,Math.round(b.max*0.2))
            emit('군단 귀환',b,b,b.hp)
          } else if (charges.delete('feather')) {
            b.hp = Math.min(35, b.max)
            emit('귀환 깃털', b, b, b.hp)
          } else {
            if (b.traits.자폭) {
              countUse(b, '자폭')
              area(b, b, 2.5, 1.4 * b.traits.자폭, 0, '자폭', true)
            }
            if (b.traits.희생) {
              for (const ally of nearby(groups[0],b,3)) if (ally.hp>0 && ally.king) {
                ally.shield+=Math.round(ally.max*0.12*b.traits.희생)
                react(b,ally,'희생')
              }
            }
            const last=b.traits['최후의 발악']
            const foes=groups[1].filter(u=>u.hp>0)
            if (last && foes.length) {
              const victim=closest(b,foes)
              const scale=0.5+0.3*last
              react(b,victim,'최후의 발악',b.traits.자폭?'자폭 → 최후의 발악':null)
              if (b.lastAttack!=null) strike(b,victim,b.hits,foes,b.lastAttack,true,scale)
              else hit(b,victim,scale,0,'최후의 발악',true)
            }
          }
        }
      }
      if (actual && b.side && !b.hp && !b.owner && charges.delete('wick')) {
        for (const ally of groups[0])
          if (ally.king && ally.hp < ally.max) heal(ally, ally, 20, false, false, '도깨비 심지')
      }
      if (b.thorns && actual && reactive && a.hp > 0) {
        if (b.traits?.가시) countUse(b, '가시')
        hit(b, a, (actual * b.thorns) / (b.atk * mult), 0, '가시 반사', true)
        if (perks.has('scale') && b.king) {
          for (const x of nearby(groups[1], a, 2))
            if (x !== a) {
              hit(b, x, (actual * b.thorns * 0.5) / (b.atk * mult), 0, '역린', true)
              trigger('scale')
            }
        }
      }
      // Hand hits borrow an ally for attribution. Retain the existing score
      // and separately identify its share for role audits.
      if(handExtra||kind==='마왕의 파멸')a.log.handDamage=(a.log.handDamage??0)+actual
      if(tally && actual>0){
        if(kind==='마왕의 파멸')tally.baseDamage+=actual
        if(handExtra){
          tally.studyDamage+=actual
          tally.hits++
        }
        if(research==='fury' && a.handHaste>t && (kind==='평타'||kind==='저격')){
          tally.hits++
          tally.amount+=actual
        }
        if(a.handDominate>t && kind==='평타' && b.side)tally.amount+=actual
      }
      a.log.damage += actual
      b.log.taken += actual
      // Direct HP damage only. Exclude shields, overkill and separately shared hits.
      if (sealReport && kind === '낙인 폭발') sealReport.damage += actual
      if (openingReport && t === openingTick && a===commander && kind===bossPlan.name && actual>0) {
        openingReport.hit++
        openingReport.damage+=actual
      }
      if (kind === '각인') a.log.mark += actual
      if (!passive && a.rune === 4 && b.hp + n <= b.max * 0.3)
        a.log.mark += Math.min(actual, Math.round(n / 6))
      if (kind === '계승') a.log.gift += actual
      if (actual) {
        if (a.traits?.맹독 && ['평타','저격','연쇄 번개','잔상'].includes(kind)) {
          poison(a,b,1,false,1+a.traits.맹독)
          react(a,b,'맹독',kind==='연쇄 번개'?'연쇄 → 맹독':kind==='잔상'?'잔상 → 맹독':null)
        }
        emit(
          '피해',
          a,
          b,
          actual,
          record && s.version === 72
            ? { source: kind, critical, drain: !!leech, ...(blow.study ? { study: true } : {}) }
            : undefined,
        )
        b.killer = a
        b.cause = kind
      }
      if(research==='drain'&&a.handHaste>t&&actual&&(kind==='평타'||kind==='저격'))
        heal(a,a,actual*.08,true,false,'생명의 격노')
      if(a.king && a.origin===3 && kind==='진홍 혈폭' && actual>0)heal(a,a,actual*0.30,true,false,kind)
      if (!passive) {
        if (a.king && actual) {
          if (a.traits['피의 광란'] && a.hp < a.max) {
            countUse(a, '피의 광란')
            heal(a, a, actual * 0.18 * a.traits['피의 광란'] * (1 - a.hp / a.max), true, false, '피의 광란')
          }
          if (a.traits.흡혈) countUse(a, '흡혈')
          if (perks.has('blood')) trigger('blood')
          if (a.traits.흡혈) heal(a, a, actual * 0.09 * a.traits.흡혈, true, false, '흡혈')
          if (perks.has('blood')) heal(a, a, actual * 0.05, true, false, '피의 계약')
        }
        if (a.el === 3 && a.affinity >= 2) heal(a, a, actual * (a.affinity >= 4 ? 0.15 : 0.05), true)
        if (a.rune === 3 && actual) {
          heal(a, a, actual * 0.05, true, true)
          a.log.markN++
        }
        if (leech) heal(a, a, actual * leech, true)
        if (actual && a.talents?.has('핏빛 추격') && leech && !(a.chase > t)) {
          a.chase = t + 20
          hit(a, b, 0.45, 0, '핏빛 추격', true)
          proc(a, b, '핏빛 추격', true)
        }
      }
    }
    for (const u of groups[0].concat(groups[1])) {
      for (const [a, n, drain, mark, source, trained] of u.heals || []) {
        if (s.portal && u.hp <= 0) continue
        const value = Math.min(n, u.max - u.hp)
        if(source==='생명의 격노' && value>0)tally.amount+=value
        a.log.heal += value
        if (record && s.version === 72 && value > 0)
          emit(drain ? '흡수' : '회복', a, u, value, {
            source,
            ...(trained ? { study: true } : {}),
            critical: a.id !== u.id && u.hp <= u.max * 0.25 && u.hp + value > u.max * 0.25,
          })
        if(drain && u.lineage && u.origin===3)u.pool=Math.min(u.max*0.16,(u.pool||0)+n)
        u.hp += value
        // A healer's mark must also work on allies. Preserve recipient-only
        // triggers and resolve the same heal once when both wear the mark.
        const owner = a.king && a.traits?.['과잉 치유'] ? a : u
        if (u.king && n > value && owner.traits['과잉 치유']) {
          const extra = Math.min(
            Math.round(u.max * 0.2) - u.shield,
            Math.round((n - value) * 0.4 * owner.traits['과잉 치유']),
          )
          if (extra > 0) {
            u.shield += extra
            react(owner,u,'과잉 치유')
          }
        }
        if (drain && u.king) {
          if (perks.has('communion')) {
            const target = groups[0]
              .filter((x) => x.king && x !== u && x.hp > 0 && x.hp < x.max)
              .sort((a, b) => a.hp / a.max - b.hp / b.max)[0]
            const v = target ? Math.min(target.max - target.hp, Math.round(n * 0.35)) : 0
            if (v) {
              target.hp += v
              u.log.heal += v
              trigger('communion')
              emit('회복', u, target, v, { source: '피의 성배' })
            }
          }
          if (n > value && (perks.has('chalice') || u.talents?.has('혈의 장막'))) {
            const shield = Math.max(
              u.shield,
              Math.min(
                Math.round(u.max * 0.2),
                u.shield + Math.round((n - value) * (u.talents?.has('혈의 장막') ? 1 : 0.5)),
              ),
            )
            if (shield > u.shield && perks.has('chalice') && !u.talents?.has('혈의 장막')) trigger('chalice')
            if (u.talents?.has('혈의 장막')) grant(u, u, shield - u.shield, '혈의 장막')
            else u.shield = shield
          }
          if (u.talents?.has('헌혈')) {
            const ally = groups[0]
              .filter((x) => x.king && x !== u && x.hp > 0 && x.hp < x.max)
              .sort((x, y) => x.hp / x.max - y.hp / y.max)[0]
            if (ally) {
              const amount = Math.min(ally.max - ally.hp, Math.round(n * 0.4))
              ally.hp += amount
              u.log.heal += amount
              emit('회복', u, ally, amount, { source: '헌혈' })
              proc(u, ally, '헌혈', true)
            }
          }
        }
        if (mark) a.log.markHeal += value
        if (drain && u.king && u.origin === 3 && u.job === 6 && u.g === 3 && n > value)
          for (const x of groups[0])
            x.shield = Math.max(x.shield, Math.min(Math.round(x.max * 0.2), x.shield + n - value))
        if (drain && u.el === 3 && u.affinity >= (u.king ? 4 : 6))
          u.shield = Math.max(u.shield, Math.min(Math.floor(u.max * 0.2), u.shield + n - value))
      }
      u.heals = null
      if (!(u.handDominate>t) && u.k === 6 && u.boost === 1 && u.hp < u.max * 0.5) {
        u.boost = 1.5
        proc(u, u, '광폭')
      }
    }
    for (const u of groups[0].concat(groups[1]))
      if (u.hp <= 0) {
        if(u.side && u.judged>t && u.judge?.lineage===6){
          for(const x of groups[0])if(x.hp>0){
            const amount=Math.min(x.max-x.hp,Math.round(priestRecovery(u.judge,x.max*0.04)))
            x.hp+=amount
            u.judge.log.heal+=amount
            if(amount)emit('회복',u.judge,x,amount,{source:'구원'})
          }
          emit('종족 연계',u.judge,u,0,{source:'낙인 구원'})
        }
        if (u.king) {
          u.log.down = t / 20
          for (const ally of groups[0])
            if (ally.traits?.복수 && ally.hp > 0 && !(ally.vows >= 3)) {
              ally.vows = (ally.vows || 0) + 1
              ally.revengeSpeed ??= ally.speed
              ally.speed += ally.revengeSpeed*0.09*ally.traits.복수
              ally.boost += 0.09 * ally.traits.복수
              countUse(ally, '복수')
            }
          if (phantom) {
            phantom = false
            const prev = serial
            summon(
              u,
              '그림자 분신',
              1 + live.filter((x) => x.title === '그림자 분신' && x.owner === u.id && x.hp > 0).length,
            )
            const ghost = live.find((x) => x.id === prev)
            if (ghost) {
              ghost.vanish = t + 140
              ghost.atk = Math.round(u.atk * 0.65)
              trigger('specter')
              emit('불멸의 왕관', u, ghost)
            }
          }
          if (perks.has('echo')) trigger('echo')
          if (perks.has('fury') && fury < 3) {
            fury++
            trigger('fury')
            for (const x of groups[0]) if (x.king && x.hp > 0) x.boost += 0.06
          }
        }
        if (u.king && perks.has('echo'))
          for (const ally of groups[0])
            if (ally.king && ally.hp > 0) {
              ally.shield += 45
              emit('죽음의 메아리', u, ally, 45)
            }
        for (const x of groups[0])
          if (x.king && x.g === 4 && x.origin === 4 && x.hp > 0 && x.eaten < 3) {
            x.eaten++
            x.giant = true
            x.max += Math.round(x.max * 0.12)
            x.atk = Math.round(x.atk * 1.1)
          }
        const a = u.killer
        if (a.king && charges.has('pursuit')) a.pursuing = true
        if (a.traits?.사신) {
          a.pursuing=true
          a.reap=a.traits.사신
          a.cooldown=Math.min(a.cooldown,t+5)
        }
        a.log.kills++
        if (a.traits?.폭주 && a.log.kills <= 3) {
          countUse(a, '폭주')
          a.basePower ??= a.atk
          a.atk += Math.round(a.basePower * 0.08 * a.traits.폭주)
          emit('폭주', a, a, a.log.kills)
        }
        if (u.burner?.affinity === 6 && u.cause !== '연소 폭발')
          pending.push({ a: u.burner, b: u, t: t + 1, kind: '연소 폭발' })
        if (u.poison && a.traits?.전염 && !u.infected) {
          const others=nearby(groups[1],u,3).filter(x=>x.hp>0).sort((x,y)=>D(x,u)-D(y,u))
          for(const x of others.slice(0,a.traits.전염)){
            poison(a,x,u.poison,true,5)
            x.infected=true
            react(a,x,'전염')
          }
        }
        if (u.poison && u.venom.affinity === 6 && !u.infected && u.cause !== '연소 폭발')
          for (const x of nearby(groups[1], u, 2))
            if (x.hp > 0) {
              poison(u.venom, x, u.poison, true)
              x.infected = true
              emit('전염', u.venom, x)
            }
        if (a.origin != null && !a.owner && a.hp > 0) {
          if (a.king && a.g === 4 && a.origin === 2 && u.cause !== '연쇄 폭발' && a.chain < 3) {
            a.chain++
            pending.push({ a, b: u, t: t + 1, kind: '연쇄 폭발' })
          }
          if (a.king && a.g === 3 && a.origin === 1 && a.job === 3) a.harvest = true
          if (a.origin === 3 && a.g === 3 && a.line !== 11 && !a.king) a.leap = true
          if (a.origin === 3 && a.g === 4) a.atk = Math.round(a.atk * 1.2)
          if (a.line === 11) {
            a.harvest = true
            emit('영혼 수확', a, a)
            if (a.lv === 3) {
              if (a.chain < 3) {
                a.chain++
                a.leap = true
              } else a.chain = 0
            }
          }
          if (!a.king && a.origin === 4 && (a.g === 4 || a.line === 13) && a.eaten < 3) {
            a.eaten++
            a.giant = true
            a.max += Math.round(a.max * 0.12)
            emit('거대화', a, a)
          }
          if (!a.king && a.origin === 4 && (a.g === 1 || a.g === 4 || a.line === 13)) {
            const v = Math.min(a.max - a.hp, Math.round(a.max * 0.3))
            a.hp += v
            a.log.heal += v
          }
        }
        emit('사망', a, u)
        if (!u.owner) {
          if (u.side) kills.push(u.id)
          else {
            first ??= {
              id: u.id,
              by: a.id,
              label: name(u),
              killer: name(a),
              cause: u.cause,
              time: t / 20,
              pos: u.pos,
            }
            if (s.trait === 40 && !echo) {
              summon(u, '군주의 잔영', 1)
              echo = true
            }
          }
          if (u.k === 4 && !s.portal) {
            summon(u, '분열체', 2)
            proc(u, u, '분열')
          }
        }
      }
    live = live.filter((x) => x.hp > 0)
    snapshot()
    if (initial.some((x) => x.lord && x.hp <= 0)) {
      win = true
      break
    }
    if (!live.some((x) => !x.side)) {hand?.wipe();break}
    if (!live.some((x) => x.side)) {
      win = true
      break
    }
  }
  // A non-damaging break is a known zero, unlike a legacy unrecorded hit.
  if (s.handDecision?.key === 'break' && !initial.some(u => u.log.handDamage != null)) {
    const ally = initial.find(u => !u.side)
    if (ally) ally.log.handDamage = 0
  }
  return {
    r: s.r,
    ...(hand?.crisis?{crisis:hand.crisis}:{}),
    ...(tally?{studyReport:tally}:{}),
    time: Math.min(t, 1200) / 20,
    win,
    first,
    kills,
    frames,
    events,
    opening,
    relics,
    ...(openingReport ? { openingReport } : {}),
    ...(sealReport ? { sealReport } : {}),
    ...(raidReport ? { raidReport } : {}),
    stats: initial.map((u) => u.log),
  }
}
