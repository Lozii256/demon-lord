import {healthLayout} from './health-layout.mjs'
import {SAVE_KEY as key,readSave,storageWarning,backupHard,preserveUnreadable} from './save-store.mjs'
import { relicIcon } from './relic-art.mjs'
import {bonds,skillTier,bodyBonus} from './lineage.mjs'
import {mountHover} from './hover.mjs'
import {crest} from './heraldry.mjs'
import {gateCharge,choose} from './hand.mjs'
import {gauge,promptHand,showStudyUnlock,studyImpact,handImpact} from './hand-view.mjs'
import {mountDice,icon as dieIcon} from './dice-grid.mjs'
import * as D from './dice.mjs'
import { opener, openingPlan, openingTick } from './raids.mjs'
import { guide, skillIcon, damageRows } from './skill-guide.mjs'
import { exposed, escort, advice, secondSalvo, royalFront, raidTarget, lateHint } from './counters.mjs'
import { squads } from './squads.mjs'
import { insignia } from './spectacle.mjs'
import { comparePaths, branchInfo, samples } from './practice.mjs'
import { combatView } from './combat-view.mjs'
import { connections, growthOptions, runeFor } from './opportunities.mjs'
import * as M from './mastery.mjs'
import { drawCost } from './gate.mjs'
import { priceFor, specials, royal, lateDiscount } from './expedition.mjs'
import { united, compactTraining } from './march.mjs'

import { artifacts as legacyCatalog, diceCatalog, fieldBuffs, affinityText } from './expedition.mjs'
import { capacityOf, marks, slots as markSlots, planMarks, sockets, levelOf, effectText } from './imprint.mjs'
import portraits from './art/portraits.mjs'
import { choreograph } from './choreo.mjs'
import { sprite, animateIdle, skin, pixel } from './pixels.mjs'
import { boardSize, lane, project, road, colors as gradeColors, map as enemyMap, report, handLine } from './field.mjs'
import { healingOption } from './ranged-advice.mjs'
import { formationTip, frontlineNote } from './frontline-note.mjs'
import { contributions, personalFeats } from './highlights.mjs'
import { limits, kinship } from './gate.mjs'
import { bosses, sealRule, sealIds, sealSummary, sealAdvice, sealPower } from './raids.mjs'
import { soundtrack } from './music.mjs'
animateIdle()
import { timeline } from './motion.mjs'
import { activeCount, type, summary } from './tactics.mjs'
import * as R from './run.mjs'
import * as C from '../campaign.mjs'
import { field } from '../game.mjs'
import { formation, spawn, damageFactor } from '../battle.mjs'
import { ico } from './icons.mjs'
import { branches, families, foeInfo, role, skillText, dress, myth, enemies } from './roster.mjs'
const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)]
const arena = $('#field'),
  rail = $('#party'),
  go = $('#go'),
  veil = $('#veil')
road($('#road'))
const viewportSize=()=>({width:document.documentElement.clientWidth||innerWidth,height:document.documentElement.clientHeight||innerHeight})
function fit() {
  mobileLayout()
  const {width,height}=viewportSize()
  $('#screen').style.transform =
    'translate(-50%,-50%) scale(' + Math.min(width / 1600, height / 900) + ')'
}
window.addEventListener('resize', fit)
fit()
$$('[data-icon]').forEach((x) => (x.outerHTML = ['king','gear','bag'].includes(x.dataset.icon) ? crest(x.dataset.icon,x.dataset.w||28) : ico(x.dataset.icon,x.dataset.w)))
const diceRun=(...args)=>{
 const run=Object.assign(R.fresh(...args),{diceMode:true,mp:5,gold:5,hand:0})
 R.frontline(run)
 return run
}
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
// UI reminders are local to one expedition, independent of combat and account options.
const deferredStudies = new Map()
const studyDeferred = (u) => deferredStudies.get(u.id) === M.rank(u)
let s,
  opt = { music: 62, sfx: 78, speed: 1, fx: true, auto: false, sound: true, tips: true },
  nearQuota = false, checkedQuota = 0, saveFail = false, migrationBlocked = false
try {
  const data = readSave(localStorage, raw => {
    try { preserveUnreadable(localStorage, raw) } catch { migrationBlocked = saveFail = true }
  })
  if (data?.s?.portal) {
    if(data.s.mode==='hard'){
      try {
        backupHard(localStorage,data)
        s=diceRun(seed(),data.s,0,'normal')
      } catch {
        s=data.s
        migrationBlocked=saveFail=true
      }
    }else s = data.s
    opt = { ...opt, ...data.opt }
    if (s === data.s && Array.isArray(data.deferredStudies)) {
      for (const pair of data.deferredStudies) {
        if (Array.isArray(pair) && pair.length === 2 && pair.every(Number.isInteger))
          deferredStudies.set(pair[0], pair[1])
      }
    }
  }
} catch { migrationBlocked = saveFail = true }
s ??= diceRun(seed(), undefined, 0, 'easy')
if (![1,2,3].includes(opt.speed)) opt.speed=1
R.upgrade(s)
if(s.diceMode&&s.phase!=='battle')R.frontline(s)
const artifacts = s.diceMode ? diceCatalog : legacyCatalog
if(s.phase==="prep")gateCharge(s)
// Keep the first five equipped relics from older saves and pay for excess.
if(s.artifacts.length>5){
 const extra=s.artifacts.splice(5)
 for(const id of extra)s.gold+=D.value(id)
 s.legacySale=extra.length
}
function refreshStorageWarning(){
  const saveWarning=saveFail?'저장 불가':nearQuota?'저장 공간 확인 · 설정에서 백업':''
  $('#settings').title=saveWarning||'설정'
  $('#settings').classList.toggle('warnStorage',!!saveWarning)
}
function save(candidate = s) {
  if(migrationBlocked){saveFail=true;refreshStorageWarning();return false}
  try {
    for (const [id, rank] of deferredStudies) {
      const u = R.get(s, id)
      if (!M.ready(s, u) || M.rank(u) !== rank) deferredStudies.delete(id)
    }
    const data = { s:candidate, opt }
    if (deferredStudies.size) data.deferredStudies = [...deferredStudies]
    localStorage.setItem(key, JSON.stringify(data))
    if(Date.now()-checkedQuota>30000){
      checkedQuota=Date.now()
      nearQuota=storageWarning(localStorage)
    }
    saveFail = false
    return true
  } catch {
    saveFail = true
    return false
  } finally {
    refreshStorageWarning()
  }
}
const signs = ['fire', 'ice', 'poison', 'drop', 'dark']
// Saturated edges over grass, lighter text in the same hues on navy.
const inks = ['#f5f6fa', '#72ffc2', '#e2b3ff', '#ffd061', '#ff9191']
const named = (u) => `<span class="unitName" style="color:${inks[u.g]}">${u.title}</span>`
const identity = (u) => `data-soldier="${u.id}" style="--grade:${gradeColors[u.g]}"`
const face = (u) => sprite(u)
const stars = (u) => '<strong style="color:' + inks[u.g] + '">' + '★'.repeat(u.lv) + '</strong>'
const element = (u) => ico(signs[u.el], 21) + ' ' + C.elements[u.el]
const grade = (u) => '<b style="color:' + inks[u.g] + '">' + C.tiers[u.g] + '</b>'
// A single, solid rank plate independent of element, promotion stars and action colours.
const crests = [
  'M3 4H13V12H3Z',
  'M1 4L8 0L15 4V7L8 3L1 7ZM1 10L8 6L15 10V14L8 10L1 14Z',
  'M8 0L16 8L8 16L0 8ZM8 4L4 8L8 12L12 8Z',
  'M0 3L5 7L8 1L11 7L16 3L14 12H2ZM2 13H14V15H2Z',
  'M8 0L11 5L15 3L13 9L16 11L10 12L8 16L6 12L0 11L3 9L1 3L5 5Z',
]
const rankPlate = u => `<span class="rankPlate" style="--rank:${gradeColors[u.g]}"><svg aria-hidden="true" viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="${crests[u.g]}"/></svg>${C.tiers[u.g]}</span>`
const rankFace = u => `<span class="rankFace" style="--rank:${gradeColors[u.g]}">${face(u)}${rankPlate(u)}</span>`
const levelProgress = (u, goal = R.goal(u)) =>
  u.abs >= goal ? 'LV ' + u.abs + ' · 진화 조건 ' + goal + ' 달성' : 'LV ' + u.abs + ' / ' + goal
const level = (u) =>
  u.lv === 3
    ? M.rank(u) === 3
      ? '최종 각성'
      : '숙련 ' + points(u.practice) + ' / ' + M.target(s, u)
    : levelProgress(u)
const points = (n) => Number((n || 0).toFixed(5))
const exactLV = (u) => Math.floor(u.abs)
const gainedEXP=(a,b)=>(b.abs-a.abs)*100+(b.xp||0)-(a.xp||0)
const leftLV = (u) => points(Math.max(0, R.goal(u) - exactLV(u)))
function bonus(a, b) {
  const q = R.trainingGain(s, b, a)
  if (q.bank) return (q.same?'동족 · ':'')+'숙련 +'+q.bank/100
  return q.match ? '동일 각인 보너스' : q.same ? '동족 보너스' : ''
}
function amount(a, next) {
  if (!next) return '불가'
  const diff =
    a.lv === 3 ? points((next.practice || 0) - (a.practice || 0)) : gainedEXP(a,next)
  return diff ? '+' + diff + (a.lv === 3 ? ' 숙련' : ' EXP') : '전수만'
}
function swapCost(b, a, card = s.offer[0]) {
  const { exp, lost } = R.transfer(s, b, a, card)
  return R.transferPercent(card) + '% 이전 ' + exp + ' EXP · 손실 ' + lost + ' EXP'
}
const promotionText = (u) =>
  !R.ready(u) ? '' : u.g === 4 ? '성급 상승' : (u.abs >= limits[u.g][1] ? '3성' : '2성') + ' 진화 가능'

const advance = (u, next) =>
  M.ready(s, next) ? M.stepName(u) : '숙련 ' + points(u.practice) + ' → ' + points(next.practice)
// The scale spans this star up to the next threshold. Partial battle EXP is retained.
function progress(u, next = u) {
  const study = u.lv === 3
  if (study && !M.eligible(u)) return { study, full: true, pct: 100, extra: 0 }
  const start = study ? M.milestones(s)[M.rank(u) - 1] || 0 : u.lv === 1 ? 1 : limits[u.g][0]
  const goal = study ? M.target(s, u) : R.goal(u)
  const value = (a) => (study ? a.practice || 0 : a.abs + (a.xp || 0) / 100)
  const fill = (a) => Math.max(0, Math.min(100, ((value(a) - start) / (goal - start)) * 100))
  const pct = fill(u),
    extra = Math.max(0, fill(next) - pct)
  return { study, start, goal, pct, extra, value }
}
function meter(u, next = u) {
  const { study, start, goal, pct, extra, value, full } = progress(u, next)
  if (full) return '<span class="xpFull">최종 각성 완료</span>'
  const label = study
    ? '숙련 ' + points(u.practice) + ' / ' + goal
    : levelProgress(u, goal) + (u.abs >= goal ? '' : '　·　' + (u.xp || 0) + ' / 100 EXP')
  return `<span class="xpBlock"><span class="xpCaption">${label}${value(next) > value(u) ? '<b>+' + (study?points(value(next)-value(u))+' 숙련':gainedEXP(u,next)+' EXP') + '</b>' : ''}</span><span class="xpGauge" style="--slots:${Math.min(24, goal - start)}"><i style="width:${pct}%"></i><i class="forecast" style="width:${extra}%"></i></span></span>`
}
const lockLabel = (u) => (u.locked ? '보호 중' : '')
const unitLabel = (u) => C.tiers[u.g] + ' ' + u.title + ' · ' + level(u) + (lockLabel(u) ? ' · 보호 중' : '')
const btn = (action, label, style = '', disabled = false, title = '') =>
  `<button class="${style}" data-act="${action}" ${disabled ? 'disabled' : ''} ${title ? 'title="' + title + '"' : ''}>${label}</button>`
const row = (...a) => '<div class="opts">' + a.join('') + '</div>'
const get = (id) => R.get(s, id)
const sorted = () => s.army.slice().sort(R.order)
let back,
  selected = 0,
  panel = -1,
  toastTimer,
  ac,
  played = false,
  paused = false,
  clip,
  frame,
  drag
function toast(text) {
  clearTimeout(toastTimer)
  $('#toast').innerText = text
  const tip=$('#hoverStats')
  const actor=tip && actors.get(Number(tip.dataset.unit))
  if(actor)locate(tip,actor)
  toastTimer = setTimeout(() => ($('#toast').innerText = ''), 2100)
}
function close() {
  $('#screen header').inert = $('main').inert = $('footer').inert = false
  veil.className = ''
  veil.innerHTML = ''
  back = null
}
function modal(title, html, exit = close) {
  resetCarry()
  $('#toast').innerText = ''
  clearUnit()
  back = exit
  $('#screen header').inert = $('main').inert = $('footer').inert = true
  veil.innerHTML = `<div class="window" role="dialog" aria-label="게임 메뉴">${exit ? btn('back', '×', 'close', false, '닫기 · Esc') : ''}<h2>${title}</h2>${html}</div>`
  veil.className = 'show'
}
const sign = (i) => marks[i]?.[0] || '없음'
const tags = [
  '⚔',
  '⬟',
  '⬟',
  '➤',
  '⚔',
  '⬟',
  '➤',
  '✦',
  '⚔',
  '⚔',
  '♥',
  '⚔',
  '✦',
  '✦',
  '✦',
  '⬟',
  '♥',
  '⚔',
  '♥',
  '✦',
  '➤',
  '♥',
  '⚔',
  '⚔',
  '⬟',
  '✦',
  '✦',
  '✦', '✦', '➤', '⚔', '⚔',
]
const markTag = (i) =>
  '<span class="sigil s' +
  ['⚔', '⬟', '♥', '✦', '➤'].indexOf(tags[i]) +
  '">' +
  tags[i] +
  ' ' +
  sign(i) +
  '</span>'
const rankText = (n) => 'Lv.' + n + (n === 3 ? ' MAX' : '')
const markName = (id, n) => sign(id) + ' ' + rankText(n)
const stamp = (id, kind, split = false, n = 1, css = 'markLine') => {
  if (id == null) return ''
  const line = effectText(id, n, s.nodes?.includes('ink'))
    .split(' · ')
    .map((x) => {
      const loss = x.startsWith('받는 피해')
        ? x.includes('+')
        : (x.includes('−') && !x.includes('적 회복')) || x.startsWith('재사용')
      return '<span class="' + (loss ? 'drawback' : 'benefit') + '">' + x + '</span>'
    })
    .join(split ? '<br>' : ' · ')
  return `<span class="${css} lvl${n}"><b>${kind ? (split ? '<span class="markState">'+kind+'</span>' : kind + ' · ') : ''}${markTag(id)} <em>${rankText(n)}</em></b> ${line}</span>`
}
const markNames = (u) =>
  sockets(u)
    .map(({ id, level }) => markName(id, level))
    .join(' · ')
function imprints(u) {
  const list = sockets(u)
  if (!list.length) return ''
  const hint = list.length < capacityOf(u) ? '◆에 놓으면 새 각인 전수' : capacityOf(u)<u.g+1 ? '다음 진화에 슬롯 개방' : '가득 참 · 같은 각인만 성장'
  return `<div class="inscription"><small>각인 ${list.length}/${capacityOf(u)}　·　${hint}</small>
 ${list.map(({ id, level }, i) => stamp(id, i ? '전수 ' + i : u.g ? '태생 고정' : '현재', false, level)).join('')}</div>`
}
function changeText(u, card, inherit=true) {
  if (card.mark == null) return '전수할 각인 없음'
  const p = planMarks(u, card.mark)
  if (p.locked) return '진화 후 슬롯 개방 · 기존 유지'
  if (p.full) return '각인 가득 참 · 기존 유지'
  if (p.blocked) return markName(card.mark, 3) + ' · 전수 불가'
  if (p.count > 1) return sign(card.mark) + ' Lv.' + (p.count - 1) + ' → ' + rankText(p.count)
  return inherit ? '새 각인 추가 · ' + markName(card.mark, 1) : '강화만 · 새 각인은 ◆에 놓기'
}
function preview(a, b, inherit=true) {
  const p = planMarks(a, b.mark)
  if (p.locked || (p.count===1 && !inherit)) return '<small class="match">'+changeText(a,b,inherit)+'</small>'
  if (p.full) return '<small class="match">각인 가득 참 · 기존 유지</small>'
  if (p.blocked) return '<small class="match">' + sign(b.mark) + ' Lv.3 MAX · 기존 각인 유지</small>'
  return stamp(b.mark, p.count > 1 ? 'Lv.' + (p.count - 1) + ' →' : '새 각인 추가', false, p.count)
}
function numbers(a) {
  return (
    '<div class="numbers">' +
    [
      ['체력', a.hp],
      ['공격력', a.atk],
      ['방어력', a.def],
      ['사거리', a.range],
      ['속성', C.elements[a.el]!=null?element(a):'없음'],
      ['이동 속도', a.speed],
    ]
      .map(([k, v]) => '<div><span>' + k + '</span><b>' + v + '</b></div>')
      .join('') +
    '</div>'
  )
}
function stats(u, army = s.army) {
  return (
    formation({ ...s, army: army.map((x) => (x.id === u.id ? { ...u, pos: x.pos } : x)) }).find(
      (x) => x.id === u.id,
    ) || spawn(u, 0, s.r, false,s.portal&&s.diceMode)
  )
}
function delta(a, b, after = s.army, showDamage = false) {
  const x = stats(a, a.id < 0 ? after : s.army),
    y = stats(b, after)
  const changes = [
    ['체력', 'max'],
    ['공격', 'atk'],
    ['방어', 'def'],
    ['사거리', 'range'],
    ['속성', 'el'],
  ]
    .filter(([, k]) => x[k] !== y[k])
    .map(([n, k]) => k==='el'? '속성 '+element(a)+' → '+element(b):n + ' ' + +x[k].toFixed(2) + ' → ' + +y[k].toFixed(2))
  if (y.offensiveDamage && (showDamage || x.job !== y.job)) {
    const from = x.offensiveDamage ? '· ' : '×'+damageFactor(x,'평타')+' → '
    const [basic,skill,proc,poison] = damageRows(y).map(([name,value]) => name+' ×'+value)
    const first = '공격 피해 '+from+basic+(poison ? ' · '+poison : '')
    return [changes.join(' · '),first,skill+' · '+proc].filter(Boolean).join('<br>')
  }
  if (showDamage || x.offensiveDamage !== y.offensiveDamage) changes.push('공격 피해 ×'+damageFactor(y,'평타'))
  return changes.join(' · ') || '기본 능력치 유지'
}
let audio,
  scene = 'haven'
function unlockMusic() {
  if (!opt.sound || !window.AudioContext) return
  ac ??= new AudioContext()
  if (ac.state === 'suspended') ac.resume().catch(() => {})
  if (!audio) {
    audio = soundtrack(ac, opt)
    audio.scene(scene)
  }
}
function score(track) {
  scene = track
  audio?.scene(track)
}
function sound(g) {
  audio?.play(g)
}
for (const input of ['pointerdown', 'keydown', 'click']) document.addEventListener(input, unlockMusic, true)
document.addEventListener('visibilitychange', () => {
  if (!ac) return
  if (document.hidden) ac.suspend().catch(() => {})
  else if (opt.sound) unlockMusic()
})
document.addEventListener('input', (e) => {
  const channel = e.target.dataset.channel
  if (!['music', 'sfx'].includes(channel)) return
  opt[channel] = e.target.valueAsNumber
  e.target.nextElementSibling.textContent = opt[channel] + '%'
  audio?.sync()
  save()
})
document.addEventListener('change', (e) => {
  if (e.target.dataset.channel === 'sfx') sound('study')
})
const slots = Array.from({ length: 20 }, (_, i) => Math.floor(i / 4) * 10 + (i % 4))
const column = (x) =>
  x <= 3 ? 8 + 8.2 * x : x >= 6 ? 89.5 + 7.6 * (x - 9) : 32.6 + ((66.7 - 32.6) * (x - 3)) / 3
const coords = (p) => [column(p % 10), lane(Math.floor(p / 10))]
function place(a, x, y) {
  a.style.left = x + '%'
  a.style.top = y + '%'
}
const actors = new Map(),
  icons = new Map()
function addActor(u) {
  const a = document.createElement('button')
  a.className = 'actor' + (u.side ? ' foe' : '') + (u.champion ? ' boss' : '')
  if (s.quick === u.id) a.classList.add('quickTarget')
  if (M.rank(u) === 3) a.classList.add('awakened')
  a.style.setProperty('--tier', gradeColors[u.g] || gradeColors[0])
  a.style.setProperty('--ink', inks[u.g] || inks[0])
  a.dataset.rank = u.g
  a.dataset.id = u.id
  a.dataset.act = (u.side ? 'enemy:' : 'unit:') + u.id
  if (!u.side) a.dataset.soldier = u.id
  a.setAttribute('aria-label', u.side ? u.title : unitLabel(u))
  a.innerHTML = `<i class="health" data-unit="${u.side ? u.title : C.tiers[u.g] + ' · ' + u.title}"><i></i><span class="actorLabel">${u.side ? u.title : C.tiers[u.g] + ' · ' + u.title}</span></i>${sprite(u)}<small></small><b class='unitStars'>${u.champion ? '♛' : u.side || u.lv === 1 ? '' : stars(u)}</b>${u.side ? '' : '<span class="pointer" aria-hidden="true"></span>'}`
  if (M.rank(u) === 3) a.insertAdjacentHTML('beforeend', insignia(u))
  actors.set(u.id, a)
  arena.append(a)
  if (!u.side) bindDrag(a, u)
  return a
}
// Stage only fields changed by node operations. Publish after storage succeeds.
function nodeChange(apply){
 const candidate={...s,nodes:s.nodes.slice()}
 if(!apply(candidate))return false
 if(!save(candidate)){
   nodePane.querySelector('.nodeError')?.remove()
   const notice=document.createElement('div')
   notice.className='nodeError'
   notice.setAttribute('role','alert')
   notice.textContent='저장 실패 · 마석과 노드는 변경되지 않았습니다. 저장 공간과 권한을 확인한 뒤 다시 시도하세요.'
   nodePane.querySelector('h2').after(notice)
   notice.scrollIntoView({block:'nearest'})
   return false
 }
 Object.assign(s,candidate)
 return true
}
const nodePane = $('#nodePane')
let selectedNode = 0
let resumeAfterNodes = false,
  refreshOffer = false
function updateBank() {
  const ready = R.allNodes.some((n, i) => R.canLearn(s, i))
  const bank=$('#stoneBank')
  const prompt=s.handUnlocked && canEquipStudy(s) && !played
  const label=prompt?(s.handResearch?'연구 변경':'연구 장착'):'군단 노드'
  bank.title=prompt?'이번 준비 단계에서 권능 연구 1개를 무료로 장착하거나 변경할 수 있습니다.':'마석과 노드 보기'
  bank.innerHTML =
    '<strong>'+label+' ' +
    (ready ? '↑' : '') +
    '</strong><kbd>N</kbd>' +
    crest('stone',24) +
    '마석 ' +
    s.stones
  $('#stoneBank').classList.toggle('ready', ready)
}
function nodeStatus(n) {
  if (R.has(s, n.id)) return '해금 완료'
  if (n.requires && !R.has(s, n.requires)) return n.cost + '개 · 잠김'
  if (played) return n.cost + '개 · 전투 후 해금'
  return s.stones >= n.cost ? n.cost + '개 · 해금' : n.cost + '개 · ' + (n.cost - s.stones) + '개 부족'
}
import {pacts,activePact,pactRank} from './pacts.mjs'
import {handStudies,canEquipStudy,equipStudy,studyReady} from './hand-studies.mjs'
let realmTab=0,selectedPact=0,studyGroup=0
const studyGroups=[...new Set(handStudies.map(n=>n.group))]
const selectedStudy=()=>handStudies.find(n=>n.key===s.handResearch&&R.has(s,n.id))
const handLabels={break:'파멸',raise:'귀환',guard:'수호',rage:'광폭'}
function studyWindow(){
 const next=R.stageNo(s)*R.modeOf(s).size+1
 return next<=R.limit(s)?'다음 장착 기회 '+next+'R 준비 단계':'다음 원정 1R에서 장착 가능'
}
function studyMap(){
 const unlocked=s.handUnlocked,change=!played&&canEquipStudy(s)
 const hint=!unlocked?'마왕의 손을 처음 사용하면 열립니다. 아끼기는 제외됩니다.':
  '권능 연구 1개 · '+(change?'지금 무료 장착·변경 가능':studyWindow())
 const tabs=studyGroups.map((name,i)=>{
   const nodes=handStudies.filter(n=>n.group===name)
   return btn('studyGroup:'+i,name+' · '+nodes.filter(n=>R.has(s,n.id)).length+'/'+nodes.length,i===studyGroup?'hot':'tool')
 }).join('')
 const rows=handStudies.map((n,i)=>{
  if(n.group!==studyGroups[studyGroup])return ''
  const owned=R.has(s,n.id),on=selectedStudy()===n,j=R.allNodes.findIndex(x=>x.id===n.id)
  const status=!unlocked?'권능 사용 필요':!studyReady(s,n)?n.rank===4?'분야 3개 필요':'기초 1개 필요':nodeStatus(n)
  const action=owned?btn('equipStudy:'+i,on?'장착 중 · 해제':'장착',on?'tool':'hot',!change):
    btn('learn:'+j,status,'hot',!!played||!R.canLearn(s,j))
  return `<div class="${on?'activeStudy':''}"><span><b>${n.name}</b> · ${n.keys.map(k=>handLabels[k]).join(' / ')}
    <small>${['기초','기초','전문','전문','궁극'][n.rank]} · ${n.cost}마석 ${owned?'· 보유':''}</small></span><span>${['residue','burst','judgment','warp','roar','dominate'].includes(n.key)?'<strong class="onlyMob">일반 적 전용 · 보스 미적용</strong>':''}${n.effect}</span>${action}</div>`
 }).join('')
 return `<p class="legend17">${hint}</p><div class="realmHead studyTabs">${tabs}</div><div class="oathInfo studyRows">${rows}</div>`
}
const branchesMap = [
 [33,50,'sword'],[51,50,'sword'],[69,50,'sword'],[87,50,'sword'],
 [9,17,'dark'],[42,17,'scroll'],[75,17,'map'],[9,83,'gem'],[42,83,'bag'],[75,83,'book'],
 [24,17,'dark'],[57,17,'scroll'],[90,17,'map'],[24,83,'gem'],[57,83,'bag'],[90,83,'book'],
]
function pactMap(){
 const p=pacts[selectedPact],rank=pactRank(s,p.id),on=activePact(s)===p
 // Preview the same opening lineup and conditions used for the combat bonuses.
 const team=field(s)
 const targets=pacts.map(o=>team.filter(u=>o.accept(u,team,s)).length)
 const count=targets[selectedPact]
 const state=on?(count?count+'명 적용 중':'장착 · 조건 미충족'):rank?'미장착':'미해금'
 const choices=pacts.map((o,i)=>{
   const equipped=o===activePact(s)
   const scope=targets[i]?'대상 '+targets[i]+'명':'조건 미충족'
   const detail=(equipped?'장착 · ':'')+pactRank(s,o.id)+' / '+o.effects.length+' · '+scope
   return btn('pickPact:'+i,ico(o.icon,24)+o.name+'<small>'+detail+'</small>',equipped?'equipped17':i===selectedPact?'view17':'tool')
 }).join('')
 const steps=p.effects.map((e,i)=>{
 const j=R.allNodes.findIndex(node=>node.id===p.id+'-'+(i+1)),n=R.allNodes[j]
 return '<div class="'+(i<rank?'owned':'')+'">'+(i+1)+' · '+e.replace(/공격 간격 −(\d+)%/,'공격 주기 $1% 단축')+btn('learn:'+j,i<rank?'✓ 보유':i>rank?'잠김':s.stones<n.cost?'마석 '+n.cost+'개 필요':n.cost+' 마석 해금','hot',!R.canLearn(s,j)||!!played)+'</div>'
 }).join('')
 return `<p class="legend17">서약은 한 계열만 장착할 수 있습니다. 마석으로 단계를 열고 편성 조건을 맞추면 효과가 적용됩니다.</p><div class="pactMap"><div class="oaths">${choices}</div>
 <div class="oathInfo"><div><strong>${p.name}</strong> · ${p.condition} · ${state} ${btn('equipPact:'+selectedPact,on?'해제':'장착',on?'tool':'hot',!rank||!!played)}</div>
 ${steps}<small>${played?'전투 종료 후 변경 가능':'한 번에 한 계열만 적용 · 미장착 상태에서 해금하면 자동 장착'}</small></div></div>`
}






function nodeMap() {
  const links=[], buttons=[]
  R.coreNodes.forEach((n,i)=>{
    const [x,y,icon]=branchesMap[i]
    const parent=R.allNodes.findIndex(p=>p.id===n.requires)
    const [fromX,fromY]=branchesMap[parent]||[13,50]
    const owned=R.has(s,n.id)
    const state=owned?'lit':R.canLearn(s,R.allNodes.indexOf(n))?'open':n.requires&&!R.has(s,n.requires)?'locked':'short'
    const name=i<4?'훈련 '+['Ⅰ','Ⅱ','Ⅲ','Ⅳ'][i]:n.name
    links.push(`<line class="${state}" x1="${fromX}" y1="${fromY}" x2="${x}" y2="${y}"/>`)
    buttons.push(`<button class="talent ${state}" data-act="inspectNode:${i}" style="left:${x}%;top:${y}%" aria-pressed="${i===selectedNode}" aria-label="${n.name} · ${nodeStatus(n)}">
      <span>${ico(icon,30)}<b>${owned?'✓':n.cost}</b></span>${name}</button>`)
  })
  return `<p class="legend17">전체 노드 ${s.nodes.length} / ${R.allNodes.length}　·　훈련 ${R.coreNodes.filter(n=>R.has(s,n.id)).length} / ${R.coreNodes.length}　·　${played?'전투 종료 후 변경 가능':'회색 미해금　·　금색 해금 가능'}</p><div class="realmMap"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${links.join('')}</svg>
    <div class="realmHeart">${ico('king',52)}</div>${buttons.join('')}</div>`
}
function nodeDetail(){
  if(selectedNode<0)return '<div class="realmDetail">훈련을 선택하면 효과와 해금 비용을 볼 수 있어요. 숫자는 필요한 마석, ✓는 해금 완료입니다.</div>'
  const n=R.coreNodes[selectedNode]
  const parent=R.allNodes.find(p=>p.id===n.requires)
  const status=parent&&!R.has(s,parent.id)?parent.name+' 필요':nodeStatus(n)
  return `<div class="realmDetail" aria-live="polite"><div><strong>${n.name}</strong> · ${n.effect}
    <small>${selectedNode<4?'훈련 적립 '+s.trainingCredit+' / 100 · 100마다 강화 재료 +1 LV':'원정이 끝나도 유지 · 종료 후 무료 초기화 가능'}</small></div>
    ${btn('learn:'+R.allNodes.indexOf(n),status,'hot',!R.canLearn(s,R.allNodes.indexOf(n))||!!played)}</div>`
}
function stoneGuide(focusAction = 'closeNodes') {
  if (!nodePane.open) {
    resumeAfterNodes = played && !paused
    if (resumeAfterNodes) pause()
    refreshOffer = false
    realmTab=s.handUnlocked && canEquipStudy(s) && !played ? 2 : 0
    studyGroup=Math.max(0,studyGroups.indexOf(selectedStudy()?.group))
    selectedNode=-1
    selectedPact=Math.max(0,pacts.indexOf(activePact(s)))
  }
  nodePane.innerHTML = `<h2>${ico('stone',32)} 군단의 별자리 <b>마석 ${s.stones}개</b></h2>
  <div class="realmHead"><span>출전 ${s.army.length} / 8명 · 승리 훈련 +${R.drillBonus(s)}%</span>
 ${btn('nodeTab:0','군단 훈련',realmTab===0?'hot':'tool')}${btn('nodeTab:1','군단의 서약 · '+(activePact(s)?.name||'미장착'),realmTab===1?'hot':'tool')}${btn('nodeTab:2','권능 연구 · '+(selectedStudy()?.name||'미장착'),realmTab===2?'hot':'tool')}<span>강화 적립 +${R.trainingRate(s)}%</span></div>
 ${realmTab===2?studyMap():realmTab===1?pactMap():nodeMap()+nodeDetail()}
 <div class="stoneRewards"><span>5R 보스 <b>+1</b></span><span>10R 보스 <b>+2</b></span><span>지역 보스 <b>+5</b></span><span>최종 보스 <b>+8</b></span></div>


 ${s.phase === 'end' && s.nodes.length ? btn('refundNodes', '전체 초기화', 'tool') : ''} ${btn('closeNodes', '돌아가기', 'tool')}`
  if (!nodePane.open) nodePane.showModal()
  // Rebuild without sending Enter to Close or to the next paid upgrade.
  const target = nodePane.querySelector('[data-act="' + focusAction + '"]')
  target.focus({preventScroll:true})
}
nodePane.onclose = () => {
  if (refreshOffer && !s.pending && !talk && !played && promptPractice()) {
    refreshOffer = resumeAfterNodes = false
    return
  }
  if (refreshOffer && s.phase === 'prep' && !s.pending && !played && !talk) {
    resources()
    if (veil.className && $('.expShop')) shop()
  }
  if (refreshOffer && s.offer && !s.pending) {
    if (!veil.className) offers()
    else {
      if (tray.classList.contains('compare')) compareCard(s.offer[0])


    }
  }
  if (resumeAfterNodes && played && paused) pause()
  resumeAfterNodes = refreshOffer = false
}
function updatePopulation() {
  const drill=compactTraining(s)
  $('.pop').title=drill.xp?'소수 정예 훈련 · 승리 경험치/숙련 +'+drill.xp+'%'+(drill.hp?' · 2성 이상 체력 +'+drill.hp+'% / 공격 +'+drill.atk+'%':''):'군단 인원'
  $('.pop').innerHTML =
    crest('helm',35) + '군단 인원<span><b>' + s.army.length + '</b><small> / ' + s.level + '</small></span>' + (drill.hp?'<i class="drillBadge" aria-label="소수 정예 훈련">↑</i>':'')
}
function formationGoal() {
  if (s.mode !== 'easy' || s.r !== 30) return ''
  return united(C.counts(s))
    ? '결속 활성 · 보스 공격력 −15%'
    : '같은 속성 2명씩 두 쌍 또는 4명 → 보스 공격력 −15%'
}
function automation() {
  if (!R.idle(s) || played || talk || rolling) return
  const u = get(s.quick)
  const toggle = (key, i, label, hint = '') =>
    btn(
      key + ':' + i,
      ((s[key] || []).includes(i) ? '✓ ' : '') + label,
      (s[key] || []).includes(i) ? 'hot' : 'tool',
      false,
      hint,
    )
  modal(
    '빠른 강화 · ' + (u ? u.title : '대상 미지정'),
    `<p>전장에서 병사를 선택해 빠른 강화 대상으로 지정하세요. 체크한 등급은 강화 확인창을 자동으로 엽니다. 확정 전에는 소모되지 않습니다.</p>
  ${row(toggle('autoGrades', 0, '일반'), toggle('autoGrades', 1, '고급'), btn('chain', '연속 소환 ' + (opt.auto ? '켜짐' : '꺼짐'), 'tool'))}
  <p>희귀 이상 · 진화나 특화 가능 · 유물 획득 시 멈춥니다. 연속 소환 중 Esc로 중단합니다.</p>
  <h3>이 각인이 나오거나 사라지면 멈추기</h3>
  <div class="watchGrid">${marks.map(([name, desc], i) => toggle('watch', i, name, desc)).join('')}</div>${row(btn('back', '확인', 'hot'))}`,
  )
}
function switchRule(key, i) {
  const list = s[key] || []
  s[key] = list.includes(i) ? list.filter((v) => v !== i) : [...list, i]
  save()
  resources()
  automation()
}
function autoTrain(repeatId) {
  const u = get(repeatId || s.quick),
    card = s.offer?.[0]
  if (!u || !card || (repeatId ? card.g > 1 : !s.autoGrades?.includes(card.g)) || s.stopChain) return false
  const next = R.estimate(s, u.id, card.id,false)
  const watch = s.watch || []
  if (
    !next ||
    !M.eligible(u) ||

    R.ready(card) ||
    R.ready(next) ||
    M.ready(s, next) ||
    growthOptions(s, card).stack ||
    s.army.some((a) => R.trainingGain(s, card, a).match) ||
    watch.includes(card.mark)
  ) {
    s.stopChain = true
    save()
    return false
  }
  confirmFeed(u.id, card.id)
  return true
}
function resources() {
  gauge(s)
  if ($('#handMeter').parentElement !== $('#field')) $('#field').append($('#handMeter'))
  $('#reserveShelf').innerHTML = R.idle(s) ? heldCard() : ''
  $('#automation').hidden=true
  $('#automation').disabled = (!R.idle(s) || !!played || !!talk || rolling)
  $('#automation').textContent = get(s.quick) && s.autoGrades?.length ? '빠른 강화 ON' : '빠른 강화'
  updateBank()
  $('#mp').innerHTML = crest('bolt',27)+s.mp+'<span>'+crest('coin',27)+s.gold+'</span>'
  $('#hearts').innerHTML =
    crest('heart',36).repeat(s.life) +
    '<span style="filter:grayscale(1);opacity:.35">' +
    crest('heart',36).repeat(3 - s.life) +
    '</span>'
  const boss = s.enemy.find((e) => e.champion)


  $('#bondGoal').title = ''

  $('#bondGoal').textContent = ''
  $('#difficulty').textContent = `난이도　${R.modeOf(s).name} ▾`
  $('#difficulty').disabled = s.phase !== 'prep'
  const region = R.stageNo(s)
  if (arena.dataset.region !== String(region)) {
    arena.dataset.region = region
    road($('#road'), region)
  }
  const theme = squads[s.enemy[0]?.squad]
  const warning = $('#threat')
  warning.hidden = !theme || !!boss || s.phase !== 'prep'
  if (theme) {
    warning.style.setProperty('--accent', theme.color)
    warning.innerHTML = `<b>${theme.name}</b><span>${theme.threat}</span><i aria-hidden="true">›</i>`
    warning.setAttribute('aria-label', theme.name + ' · ' + theme.threat + ' · 적군 정보')

  } else warning.replaceChildren()

  const note = boss
    ? (s.r % 10 ? '호위대 · ' : '영웅 · ') + boss.title
    : ['', '마계 국경', '왕국 성채', '왕실 수도'][region]
  $('.round>div').innerHTML =
    `<b>${R.stageNo(s)}지역　WAVE ${R.waveNo(s)}<span> / ${R.modeOf(s).size}</span></b><small>${s.r===R.limit(s)&&s.phase==='prep'?'최종전 · 패배 시 남은 목숨과 관계없이 종료':note}</small>`
  updatePopulation()
  const buffs = C.counts(s)
    .map((n, i) =>
      C.tier(n)
        ? '<span class="tag" tabindex="0" data-bond="element" data-index="'+i+'">' +
          ico(signs[i], 21) +
          C.elements[i] +
          ' ' +
          ['', 'Ⅰ', 'Ⅱ', 'Ⅲ'][C.tier(n) / 2] +
          '</span>'
        : '',
    )
    .join('')
  const bonds = families
    .map((f, o) => {
      const n = s.army.filter((x) => x.origin === o).length
      return kinship(n) ? '<span class="tag" tabindex="0" data-bond="race" data-index="'+o+'">' + f + ' ' + n + (skillTier(s,o,n)>Math.min(6,n)?' ⚑':'') + '</span>' : ''
    })
    .join('')
  $('.buff').innerHTML = '조합 ' + (buffs + bonds || '<span class="tiny">없음</span>')
  $('#buffList').innerHTML = ico('helm', 24) + ' 전장 버프 ' + s.fieldBuffs.length
  $('.bag .head').innerHTML =
    ico('king', 23) + ' 유물 ' + s.artifacts.length + '/5　' + btn('ledger', '전체 보기 ›', 'allArtifacts')
  const bag = s.artifacts.slice(0,5).map(id=>{
    const [name,desc,icon] = artifacts[id]
    const art = D.relics[id] ? relicIcon(id) : ico(icon,46)
    const tier = D.relics[id]?.[3] ?? 0
    return '<button type="button" class="empty owned ledger relicSlot" data-act="ledger" data-tier="'+tier+'" aria-label="'+name+' · '+desc+'">'+art+'</button>'
  })
  $('.bagGrid').innerHTML=bag.join('')+'<div class="empty relicSlot" aria-hidden="true">◇</div>'.repeat(5-bag.length)
  $('.gate').classList.toggle('poor', s.mp < drawCost(s) && !s.offer)
  $('.gate').title = s.offer ? '선택 중인 후보 보기' : '소환 · ' + drawCost(s) + ' 행동력 (M)'
  $('#choices').hidden=true
  const bonus = D.summonBonus(s)
  $('#gateCost').innerHTML = '<span class="rollPower">'+crest('bolt',23)+' 행동력 <b>'+s.mp+'</b></span>'+
    '<span class="rollBonus">소환 확률 상승 <b>'+(bonus?'+'+bonus:'0')+'%</b></span>'
  if(!rolling)diceView.show(s.lastDice||[0,1,4,2,3,5])
  $('#shop').innerHTML=ico('bag',30)+' 상점'+(D.shopRelic(s)&&!s.artifacts.includes(D.shopRelic(s))?' ✦':'')
  refreshStorageWarning()
  const meter=$('#pityMeter')
  if(meter){
    const n=bonus/10
    meter.dataset.step=n
    meter.title='연속 꽝 '+n+'회 · 기본 굴림 소환 '+(40+bonus)+'% · 꽝마다 손 +5%p (최대 100%)'
    meter.innerHTML=[1,2,3,4].map(i=>'<i class="'+(i<=n?'lit':'')+'"></i>').join('')+(n===4?'다음 기본 굴림 보상 확정':'소환 '+(40+bonus)+'%')
  }
}
function railMarks(u) {
  const rows = sockets(u)
  return Array.from({ length: u.g + 1 }, (_, i) => {
    const n = rows[i]?.level
    return `<span class="notch n${n || 0}">${n || (i>=capacityOf(u) ? '–' : '·')}</span>`
  }).join('')
}
function railProgress(u, preview = u) {
  const { pct, extra, study, full } = progress(u, preview)
  const promotes = R.progressReady(s, preview)
  const almost = !promotes && !study && R.goal(u) - u.abs <= 1
  const title = full
    ? '최종 각성'
    : study
      ? '숙련 ' + Math.floor(u.practice || 0)
      : 'LV ' + u.abs
  return `<span class="railInfo ${promotes ? 'ready' : almost ? 'near' : ''}" aria-hidden="true">
 <span class="railLevel">${title}${promotes ? ' ↑' : ''}</span>
 <span class="railGauge"><span style="width:${pct}%"></span><span class="forecast" style="width:${extra}%"></span></span>
 <span class="railMarks">${railMarks(u)}</span></span>`
}
function railLabel(u) {
  return unitLabel(u) + ' · 각인 ' + markSlots(u).length + '/' + capacityOf(u) + ' · ' + markNames(u)
}
function refreshRail(card) {
  for (const u of s.army) {
    const next = card && R.estimate(s, u.id, card.id, false)
    const node = icons.get(u.id)
    if (!node) continue
    node.querySelector('.railInfo').outerHTML = railProgress(u, next || u)
    node.setAttribute(
      'aria-label',
      railLabel(u) + (next && R.progressReady(s, next) ? (u.lv < 3 ? ' · 진화 가능' : ' · 숙련 달성') : ''),
    )
  }
}
function paint() {
  clearUnit()
  resources()
  actors.forEach((a) => a.remove())
  actors.clear()
  rail.replaceChildren()
  icons.clear()
  for (const u of formation(s).filter((u) => !u.side)) addActor(u)
  positionArmy()

  for (const u of sorted()) {
    const b = document.createElement('button')
    b.setAttribute('aria-label', railLabel(u))
    b.dataset.soldier = u.id
    b.setAttribute('aria-pressed', 'false')
    b.dataset.act = 'unit:' + u.id
    b.style.setProperty('--grade', gradeColors[u.g])
    b.innerHTML =
      face(u) +
      '<small>' +
      stars(u) +
      '</small>' +
      railProgress(u) +
      (lockLabel(u) ? '<i class="padlock" aria-label="보호 중"></i>' : '')
    if (s.quick === u.id) b.classList.add('quickTarget')
    rail.append(b)
    icons.set(u.id, b)
  }
  rail.hidden = !s.army.length
  $('#hint').innerText = !opt.tips ? '' : !s.army.length
    ? '← 주사위 (M) · 첫 마왕군 소환'
    : s.offer
      ? '빈 곳에 영입 · 아군 위에 강화'
      : s.r<=3
        ? (s.mp>=drawCost(s)&&R.free(s)?'주사위 (M) · 병사 영입 / 강화':'전투 시작 (F) · 자동 전투')
        : ''

  go.innerHTML = '<i>' + crest('sword',68) + '</i><b>전투 시작</b>'
  refreshStudyControls()
  go.disabled = !s.army.length || !!s.offer || s.phase !== 'prep'
  if (s.offer && !s.pending) return offers()
  resetTray()
  panels()
}
function panels(n) {
  if(n===4)return
  if (n != null) {
    panel = n === panel ? -1 : n
    clearUnit()
  }
  const headers = ['아군 정보', '적군 정보', '조합 정보', '이전 전투 피해량']
  let body = ''
  if (panel === 0)
    body =
      sorted()
        .map(
          (u) =>
            `<button class="unit" ${identity(u)} data-act="unit:${u.id}">${face(u)}${named(u)}<small>${stars(u)}</small>${ico(signs[u.el], 20)}</button>`,
        )
        .join('') || '<p>주사위을 여세요.</p>'
  if (panel === 1)
    body = s.enemy
      .map((u) =>
        btn(
          'enemy:' + u.id,
          sprite(u) + u.title + '<small>' + (enemyHint(u)) + '</small>',
          'unit',
        ),
      )
      .join('')
  const theme = squads[s.enemy[0]?.squad]
  $('#threat').setAttribute('aria-expanded', String(panel === 1))
  if (panel === 1 && theme)
    body = `<div class="squadInfo"><strong style="color:${theme.color}">${theme.name}</strong></div>` + body
  if (panel === 2)
    body = C.counts(s)
      .map((v, i) =>
        btn(
          'combo:' + i,
          ico(signs[i], 25) +
            C.elements[i] +
            ' ' +
            v +
            '<div class="gauge">' +
            Array.from(
              { length: 6 },
              (_, j) => '<i style="--c:' + C.hues[i] + '" class="' + (v > j ? 'on' : '') + '"></i>',
            ).join('') +
            '</div><small>' +
            (C.tier(v) ? C.tier(v) / 2 + '단계' : '미활성') +
            '</small>',
          'syRow',
        ),
      )
      .join('')
  if (panel === 2) body += '<p>병종 2 · 4 · 6명　공격·체력 +5 · 9 · 13%</p>'+families.map((f,i)=>{
    const n=s.army.filter(u=>u.origin===i).length
    const rank=skillTier(s,i,n)
    const flag=rank>n?' ⚑ '+rank+'인 기술':''
    return '<details class="bloodGuide"><summary>'+f+' '+n+'명'+flag+(rank>=4?' ✦':'')+'</summary>'+
      (bodyBonus[i]?'<p class="'+(n>=4?'lit':'')+'">실제 4명 · '+bodyBonus[i]+'</p>':'')+
      bonds[i].map((desc,k)=>'<p class="'+(rank>=4+2*k?'lit':'')+'">'+(4+2*k)+'인 기술 · '+desc+'</p>').join('')+'</details>'
  }).join('')
  if (panel === 3) body = report(s.history.at(-1))

  $('#right').innerHTML =
    headers
      .map((text, i) =>
        btn(
          'panel:' + i,
          crest(['helm','sword','spark','chart','map'][i],32),
          'icon ' + (panel === i ? 'active' : ''),
          played,
          text,
        ),
      )
      .join('') +
    (panel < 0
      ? ''
      : '<div class="panel">' + btn('panel:' + panel, headers[panel] + '<i></i>', 'head') + body + '</div>')
  syncSelection()
  $$('#right .icon').forEach((b, i) => b.setAttribute('aria-label', headers[i]))
}
function enemy(id) {
  const u = s.enemy.find((x) => x.id === id)
  if (!u || played) return
  modal(
    u.title,
    '<div class="row foeinfo">' +
      sprite(u) +
      '<div><h3>' +
      (enemyHint(u)) +
      '</h3>' +
      numbers(formation(s).find((a) => a.side && a.id === id)) +
      '</div></div>',
  )
}
function combo(i) {
  modal(
    ico(signs[i], 32) + C.elements[i] + ' 조합',
    affinityText[i].map((b, j) => '<p class="notice">' + (j + 1) * 2 + '명　' + b + '</p>').join('') +
      '<p>' +
      C.exceptions[i] +
      '</p>',
  )
}
// One id across all live views. Pending actions are independent of inspection.
let sheetFocus = 0,
  returning = 0,
  receiving = 0
function syncSelection() {
  const active = selected || sheetFocus
  for (const node of $$('[data-soldier]')) {
    const id = Number(node.dataset.soldier)
    const chosen = !!active && id === active
    node.classList.toggle('chosen', chosen)
    node.classList.toggle('returning', !!returning && id === returning)
    node.classList.toggle('receiving', !!receiving && id === receiving)
    if (node.matches('button,.soldierSummary')) node.setAttribute('aria-pressed', String(chosen))
  }
}
function markSelection(id, out = 0, gain = 0) {
  sheetFocus = id
  returning = out
  receiving = gain
  syncSelection()
}
function link(node) {
  const id = node?.closest('[data-soldier]')?.dataset.soldier
  for (const peer of $$('[data-soldier]'))
    peer.classList.toggle('linked', !!id && peer.dataset.soldier === id)
  hoverUnit(node)
}
function miniStatsContent(u,v,current=null) {
  return `<strong>${u.title}</strong><div>${stars(u)} · LV ${exactLV(u)}</div>
    <span>${ico('heart',18)} 체력 <b>${current ? current.hp+'/'+current.max : v.hp}</b></span>
    <span>${ico('sword',18)} 공격 <b>${v.atk}</b></span>
    ${v.offensiveDamage ? '<div>공격 피해</div>'+damageRows(v).map(([name,value])=>
      '<span>'+name+' <b>×'+value+'</b></span>').join('') : ''}
    <span>${ico('helm',18)} 방어 <b>${v.def}</b></span>
    <span>${ico(signs[u.el],18)} 속성 <b>${C.elements[u.el]}</b></span>`
}
function hoverUnit(node) {
  const old=$('#hoverStats')
  // A single readout only; clicks still open the skill sheet. Live battle
  // shows health and numeric feedback without hover labels.
  const target=node?.closest('#field .actor[data-soldier],#party button[data-soldier]')
  const id=Number(target?.dataset.soldier)
  const u=get(id), a=actors.get(id)
  if (!u||!a||a.hidden||played||s.phase!=='prep'||selected||carrying||drag?.active||rolling||veil.className||$('#screen').inert) {
    old?.remove()
    return
  }
  if(old?.dataset.unit===String(id))return
  old?.remove()
  const box=document.createElement('div')
  box.id='hoverStats'
  box.className='miniStats'
  box.dataset.unit=id
  box.style.setProperty('--grade',gradeColors[u.g])
  box.innerHTML=miniStatsContent(u,stats(u))
  arena.append(box)
  locate(box,a)
}
for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) {
  document.addEventListener(type, (e) => {
    if (carrying || !e.target.closest('[data-soldier]')) return
    const target = type.endsWith('out') ? e.relatedTarget : e.target
    link(target instanceof Element ? target : null)
  })
}
function clearUnit() {
  selected = 0
  $('#quick')?.remove()
  $('#hoverStats')?.remove()
  $('#skillGuide')?.remove()
  syncSelection()
}
function unit(id) {
  if (review) {
    if (review.oldId) {
      if ((id === review.oldId ? 0 : id) !== review.target) reviewSwap(id)
    } else if (review.b.id < 0 && id !== review.a.id) confirmFeed(id, review.b.id, review.inherit)
    return
  }
  if (swapping) return reviewSwap(id)
  if (played && !paused) pause()
  if (!played && (s.phase === 'end' || s.phase === 'result')) return
  // An existing ally always requires a review before spending.
  if (sideBack) {
    const peer = tray.querySelector(`.choice[data-soldier="${id}"]:enabled`)
    if (peer) return peer.click()
    if (tray.querySelector('.choice[disabled][data-soldier="' + id + '"]'))
      return toast(lockLabel(get(id)) || '강화할 수 없는 대상입니다.')
  }
  if (selected === id) return clearUnit()
  clearUnit()
  const u = played ? clip.initial.find((x) => x.id === id) : get(id),
    a = actors.get(id)
  if (!u || !a || a.hidden) return
  selected = id
  syncSelection()
  const v = played ? u : stats(u)
  const current = played ? frame.units.find((x) => x.id === id) : null
  const box = document.createElement('div')
  box.id = 'quick'
  box.className = 'miniStats'
  box.style.setProperty('--grade',gradeColors[u.g])
  box.innerHTML = miniStatsContent(u,v,current)
  arena.append(box)
  locate(box,a)
  const panel=document.createElement('aside')
  panel.id='skillGuide'
  panel.style.setProperty('--grade',gradeColors[u.g])
  const skills=guide(v,current).map(({name,icon,effect,period,wait})=>
    `<li>${ico(icon,26)}<div><b>${name}</b>${period ? '<em>'+(current ? (wait ? '기본 공격 '+wait+'회 남음':'조건 대기') : '기본 공격 '+period+'회')+'</em>':''}<p>${effect}</p></div></li>`).join('')
  const mastery=M.learned(u).map(([name,effect])=>`<li>${ico(skillIcon(name),24)}<div><b>${name}</b><p>${effect}</p></div></li>`).join('')
  const damageHint = v.offensiveDamage
    ? '<small>발동·지속 배율은 화상·출혈·연쇄 번개·잔상'+(damageFactor(v,'중독')!==damageFactor(v,'화상')
        ? '에 적용돼요. 중독은 별도 배율을 써요.' : '과 중독에 적용돼요.')+'</small>'
    : ''
  const tip = opt.tips && !played && !sideBack ? formationTip(s, id) : ''
  panel.innerHTML=`<header>${face(u)}<div>${grade(u)} · ${element(u)}<strong>${named(u)} ${stars(u)}</strong></div>${btn('clear','×','tool')}</header>
    <section>${tip ? '<div class="formationTip"><b>배치 도움말</b> ' + tip + '</div>' : ''}${u.preStudy?'<small>미리 쌓은 숙련 '+u.preStudy/100+'/14 · 지금 전투력에 반영되고 3성 때 특화에 쓰여요.</small>':''}<h3>보유 스킬</h3><ul>${skills}</ul>${nextSkill(u)}
    ${damageHint}<small>사용 후 표시된 횟수만큼 기본 공격하면 다시 쓸 수 있어요. 한 번에 한 기술만 발동해요.</small>
    ${mastery?'<h3>특화</h3><ul>'+mastery+'</ul>':''}
    <details><summary>각인 ${sockets(u).length}/${capacityOf(u)} · ${markNames(u)}</summary>${imprints(u)}</details></section>
    ${played||sideBack||s.offer?'':`<footer>${M.ready(s,u)?btn('studyMenu:'+id,'특화 선택','hot'):''}${btn('quick:'+id,s.quick===id?'빠른 강화 해제':'빠른 강화 지정','tool')}${row(btn('entry:'+id,'도감'),btn('lock:'+id,u.locked?'보호 중':'보호'),btn('grow:'+id,'성장','hot'))}</footer>`}`
  ;(played ? arena : $('.side')).append(panel)
}
function locate(box, a) {
  const w = box.offsetWidth,
    h = box.offsetHeight
  const avoid = [
    a,
    rail,
    $('.round'),
    go,
    $('#boss'),
    ...$$('#right .panel,#right .icon'),
    ...$$('.actor:not([hidden])').filter((x) => x !== a),
  ]
  const f = arena.getBoundingClientRect(),
    z = f.width / arena.offsetWidth
  const toastBox=$('#toast')
  if(toastBox.textContent)avoid.push(toastBox)
  const rects = avoid.map((node) => {
    const r = node.getBoundingClientRect()
    return { toast:node===toastBox, x: (r.x - f.x) / z, y: (r.y - f.y) / z, w: r.width / z, h: r.height / z }
  })
  const u = rects[0]
  let best
  for (let y = 6; y + h <= arena.offsetHeight - 6; y += 4)
    for (let x = 10; x + w <= arena.offsetWidth - 10; x += 6) {
      let score = Math.hypot(x + w / 2 - u.x - u.w / 2, y + h / 2 - u.y - u.h / 2)
      for (const [i, r] of rects.entries()) {
        const dx = Math.min(r.x + r.w + 4, x + w) - Math.max(x, r.x - 4),
          dy = Math.min(r.y + r.h + 4, y + h) - Math.max(y, r.y - 4)
        if (dx > 0 && dy > 0) score += r.toast ? 1e10 : dx * dy * (i < 3 ? 1000 : 1)
      }
      if (!best || score < best.score) best = { x, y, score }
    }
  place(box, (best.x * 100) / arena.offsetWidth, (best.y * 100) / arena.offsetHeight)
}
function point(e) {
  const r = arena.getBoundingClientRect()
  return [((e.clientX - r.left) * 100) / r.width, ((e.clientY - r.top) * 100) / r.height]
}
function closest(x, y) {
  let d = 10,
    cell = -1
  for (const p of slots) {
    const [a, b] = coords(p),
      dist = Math.hypot((a - x) * 1.8, b - y)
    if (dist < d) {
      d = dist
      cell = p
    }
  }
  return cell
}
function enemyHint(u) {
  const rule=u.champion && opener(s.enemy)
  if (rule) return rule.name+' · '+openingTick/20+'초'
  if (u.command===3 && royalFront(s,s.army).length) return '3초 후 최전열 포격 · 3명 이상이면 5초 뒤 재포격 · 처치 시 취소'
  return u.pattern || foeInfo[u.k]
}
function sealBadge(index,live=false) {
  const line=s.r===40
  const label=line ? '관통 '+Math.round(100*sealPower(40,index))+'%' : '왕관 흡수 표적'
  return '<span class="'+(live?'sealLive':'risk')+'" title="'+label+'">'+(line?index+1:'!')+'</span>'
}
function positionArmy() {
  const units = formation(s)
  const { width:w, height:h } = boardSize(arena)
  project([{units}], new Set(units.filter(u=>u.champion).map(u=>u.id)), column, w, h)
  for (const u of units) if (!u.side) place(actors.get(u.id), u.px*100/w, u.py*100/h)
}
function arrange() {

  positionArmy()
}
function moveTo(id, p) {
  if (R.move(s, id, p)) {
    arrange()
    clearUnit()
    save()
  }
}
function release() {
  if (!drag) return
  drag.b.classList.remove('moving')
  drag = null
  $$('.spot').forEach((m) => m.remove())
  arrange()
}
function bindDrag(b, u) {
  const i = u.id
  b.ondragstart = () => false
  b.onpointerdown = (e) => {
    if (phoneMode() || played || e.button !== 0 || drag || sideBack || !R.idle(s)) return
    b.setPointerCapture(e.pointerId)
    const [x, y] = point(e)
    drag = { i, b, x, y, left:parseFloat(b.style.left), top:parseFloat(b.style.top), id: e.pointerId }
  }
  b.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId || drag.b !== b) return
    const [x, y] = point(e)
    if (!drag.active && Math.hypot(x - drag.x, y - drag.y) < 1) return
    if (!drag.active) {
      clearUnit()
      drag.active = true
      b.classList.add('moving')
      for (const slot of slots) {
        const m = document.createElement('i')
        m.className = 'spot'
        m.dataset.cell = slot
        place(m, ...coords(slot))
        arena.append(m)
      }
    }
    const px = x - drag.x + coords(get(i).pos)[0],
      py = y - drag.y + coords(get(i).pos)[1]
    place(b, drag.left+x-drag.x, drag.top+y-drag.y)
    drag.cell = closest(px, py)
    $$('.spot').forEach((m) => m.classList.toggle('focus', +m.dataset.cell === drag.cell))
  }
  b.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return
    if (drag.active) {
      moveTo(i, drag.cell)
      const block = (e) => {
        e.stopImmediatePropagation()
        e.preventDefault()
      }
      document.addEventListener('click', block, { capture: true, once: true })
      setTimeout(() => document.removeEventListener('click', block, true), 80)
    }
    release()
  }
  b.onpointercancel = b.onlostpointercapture = release
}
arena.addEventListener('click', (e) => {
  if (e.target !== arena) return
  clearUnit()
})
function commit() {
  const returning = !s.offer && !summons.hidden
  parkStudy()
  $('#screen').classList.remove('summary')
  for (const e of $$('.gate,.library,#settings,#shop,.bagGrid button')) e.disabled = false
  close()
  save()
  paint()
  if (returning && opt.fx && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const face = $('.cardBack')
    face.classList.add('closing97')
    setTimeout(() => { if (!rolling) face.classList.remove('closing97') }, 220)
  }
}
function promptPractice() {
  if (s.phase !== 'prep' || s.pending) return false
  const ready = s.army.find(R.ready)
  if (!ready) return false
  s.pending = ready.id
  commit()
  if (ready.lv < 3 && ready.g === 4) {
    actions.evolve(0)
    return true
  }
  evolution()
  return true
}

const combatStats = [['공격','atk'],['방어','def'],['체력','max']]
const dragIcons={max:'heart',atk:'sword',def:'helm',interval:'spark'}
function dragStats(u,card,inherit,next) {
  if (carrying.statId !== u.id || carrying.withMark !== inherit) {
    carrying.withMark = inherit
    carrying.statId = u.id
    const old = stats(u), after=stats(next)
    const rows=[['체력','max'],['공격','atk'],['방어','def']]
    if(u.el!==next.el)rows.push(['속성','el'])
    carrying.statText = '<div class="dragStats">' + rows.map(([name,k]) => {
      if(k==='el')return '<div>속성 '+element(u)+' → '+element(next)+'</div>'
      const format=n=>n
      const changed=after[k]!==old[k], better=k==='interval'?after[k]<old[k]:after[k]>old[k]
      return '<div><span>'+ico(dragIcons[k],18)+' '+name+'</span><b>'+format(old[k])+
        (changed?' <i>→</i> <strong class="'+(better?'up':'down')+'">'+format(after[k])+'</strong>':'')+'</b></div>'
    }).join('') + '</div>'
  }
  return carrying.statText
}
function dragMark(u,card,inherit) {
  const p=planMarks(u,card.mark)
  if(card.mark==null)return ''
  if(p.count>1 && !p.blocked)return '각인 '+sign(card.mark)+' Lv.'+(p.count-1)+' → '+p.count
  if(p.changed&&p.count===1&&inherit)return '각인 + '+markName(card.mark,1)
  // Do not restate all mark descriptions during an ordinary feed.
  return '기존 각인 유지'
}
function compactDrop(u,card,inherit,next) {
  const promotion=u.lv<3&&R.ready(next)
  const progressText=u.lv===3?(M.canTrain(s,u)?advance(u,next):'최종 각성'):
    'LV '+exactLV(u)+' → '+exactLV(next)
  const gain=R.trainingGain(s,card,u)
  const family=gain.match?'동일 각인 ×2':gain.same?'동족 ×1.5':''
  const outcome=u.lv===3?(M.ready(s,next)?'특화 가능':''):
    promotion?promotionText(next):'진화까지 '+leftLV(next)+' LV'
  return `<div class="dragCompact" style="--grade:${gradeColors[u.g]}"><strong>${u.title} ${stars(u)}</strong>
    <span class="dragLevel">${progressText}</span>
    ${dragStats(u,card,inherit,next)}
    ${outcome||family?`<small class="dragProgress">${[family,outcome].filter(Boolean).join(' · ')}</small>`:''}
    <small class="dragMark">${dragMark(u,card,inherit)}</small></div>`
}

function countGrowth(banner, actor, from, to, promotion) {
  const row = document.createElement('div')
  row.className = 'statRoll'
  const values = combatStats.map(([name,k])=>{
    const change = to[k]-from[k]
    const cell = document.createElement('div')
    cell.className = change > 0 ? 'up' : change < 0 ? 'down' : ''
    cell.innerHTML = name + '<strong>'+from[k]+'</strong><small>' +
      (change ? (change>0?'+':'')+change : '유지') + '</small>'
    row.append(cell)
    return {node:cell.querySelector('strong'),key:k,change}
  })
  banner.append(row)
  const left = Math.max(8,Math.min(arena.clientWidth-banner.offsetWidth-8,actor.offsetLeft-banner.offsetWidth/2))
  banner.style.left = left+'px'
  banner.style.top = Math.max(6, actor.offsetTop-actor.offsetHeight-banner.offsetHeight-(promotion?43:10))+'px'
  const animate = opt.fx && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const start = performance.now()
  function step(now) {
    if (!banner.isConnected) return
    let done = true
    values.forEach(({node,key,change},i)=>{
      if (!change) return
      const t = animate ? Math.min(1,Math.max(0,(now-start-80-i*65)/(promotion?560:390))) : 1
      const value = Math.round(from[key]+change*(1-(1-t)**2))
      if (node.textContent !== String(value)) node.textContent = String(value)
      if (t < 1) done = false
      else if (animate && !node.dataset.done) {
        node.dataset.done = '1'
        node.animate([{scale:1.23},{scale:1}],170)
      }
    })
    if (!done) requestAnimationFrame(step)
  }
  step(start)
}
function showGrowth(before, unit, kind, from) {
  if (!unit || !before) return
  const actor = actors.get(unit.id)
  if (!actor) return
  const study = kind === 'study'
  const awakened = study && M.rank(unit) === 3
  const promotion = kind === 'evolve' || study
  const diff =
    unit.lv === 3 ? (unit.practice || 0) - (before.practice || 0) : points(exactLV(unit) - exactLV(before))
  const raised = !promotion && sockets(unit).find((r) => r.level > levelOf(before, r.id))
  if (!promotion && diff <= 0 && !raised) return
  const headline = raised
    ? markName(raised.id, raised.level)
    : study
      ? M.learned(unit).at(-1)[0]
      : promotion
        ? unit.title
        : unit.lv === 3
          ? '숙련 +' + points(diff)
          : 'LV ' + exactLV(before) + ' → ' + exactLV(unit)
  const label = raised
    ? (raised.level === 1 ? '새 각인 전수' : '각인 레벨업')
    : study
      ? awakened
        ? '최종 각성'
        : '특화 습득'
      : promotion
        ? unit.lv + '성 진화' + (capacityOf(unit)>capacityOf(before) ? ' · ◆ 슬롯 개방' : '')
        : M.ready(s, unit)
          ? '특화 가능'
          : '강화 성공'
  const details = raised
    ? effectText(raised.id, raised.level, s.nodes?.includes('ink'))
    : study
      ? M.learned(unit).at(-1)[1]
      : unit.lv === 3 && !promotion
        ? M.ready(s, unit)
          ? '하단에서 ' + M.stepName(unit) + ' 선택'
          : '숙련 ' + points(unit.practice) + ' / ' + M.target(s, unit)
        : unit.preStudy ? '3성 준비 · 숙련 '+unit.preStudy/100+'/14' : ''
  const banner = document.createElement('div')
  banner.className =
    'growthCall' +
    (raised?.level === 3 ? ' goldSeal' : '') +
    (awakened ? ' crown' : '') +
    (promotion ? ' promotion' : '')
  banner.innerHTML = `<div>${promotion && !study ? sprite(before) + '<i>›</i>' : ''}${sprite(unit)}</div><section><small>${label}</small><b>${headline}</b><span>${details}</span></section>`
  arena.querySelector('.growthCall')?.remove()
  arena.append(banner)
  if (!study) countGrowth(banner,actor,from,stats(unit),promotion)
  banner.onanimationend = (e) => {
    if (e.target === banner) banner.remove()
  }
  if (!opt.fx || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const icon = icons.get(unit.id)
  icon?.animate(
    [
      { filter: 'brightness(1.8)', translate: '0 -7px' },
      { filter: 'brightness(1)', translate: '0 0' },
    ],
    560,
  )
  if (!promotion) {
    sound(raised?.level === 3 ? 'study' : 'cast')
    actor.animate(
      [
        { filter: 'brightness(1.9)', scale: 1.15 },
        { filter: 'brightness(1)', scale: 1 },
      ],
      380,
    )
    const meter = icon?.querySelector('.railGauge span')
    meter?.animate([{ width: progress(before).pct + '%' }, { width: progress(unit).pct + '%' }], 560)
  }
}
function criticalEvents(b) {
  if (!b.moments?.length) return ''
  const available = b.stats === lastFight?.stats
  const detail = m => m.detail.endsWith(' · 마왕의 파멸') ? '마왕의 손 · 파멸' : m.detail
  return `<aside class="moments"><h3>${ico('duel', 29)} 전투 전환점</h3>${b.moments.map((m) => `<button data-act="replayBattle:${m.t}" ${available ? '' : 'disabled'}><time>${(m.t / 20).toFixed(1)}초</time><span><b>${m.name}</b><small>${detail(m)}</small></span>${available ? '▶' : ''}</button>`).join('')}${available ? '<footer>선택한 장면 직전부터 다시보기</footer>' : ''}</aside>`
}

function afterPick(u, text, repeatId) {
  if (!u) return
  commit()
  if (s.pending && get(s.pending).g === 4 && get(s.pending).lv < 3) return actions.evolve(0)
  if (s.pending) return evolution()
  if (repeatId && !s.offer) return summon(undefined, repeatId)
  toast(text + ' · 각인 ' + markSlots(u).length + '/' + capacityOf(u))
  if (
    opt.auto &&
    !s.stopChain &&
    !s.offer &&
    s.mp >= drawCost(s) &&
    (R.free(s) || s.army.some((a) => M.canTrain(s, a)))
  ) {
    summon()
  }
}
function choice(u, action, extra = '', disabled = false) {
  return `<button class="choice" ${identity(u)} data-act="${action}" ${disabled ? 'disabled' : ''}>
    ${face(u)}<span class="details"><span>${named(u)} ${stars(u)}</span>
    <span>${grade(u)} · ${element(u)}　${level(u)}</span>
    ${u.mark != null ? '<small>각인 ' + markSlots(u).length + '/' + capacityOf(u) + ' · ' + sign(u.mark) + '</small>' : ''}
    </span><span class="accent">${extra}</span></button>`
}
const summaryRow = (u, label, detail = level(u)) =>
  `<div class="soldierSummary" ${identity(u)}>${face(u)}<span>${named(u)} ${stars(u)}<small>${grade(u)} · ${detail}</small></span><b>${label}</b></div>`
const grid = (rows) => '<div class="choices">' + rows.join('') + '</div>'
function grow(id) {
  if (s.offer && !s.pending) return offers()
  const a = get(id)
  if (!a || s.phase !== 'prep') return
  sheet(
    '마왕군 강화',
    `${summaryRow(a, a.lv === 3 ? (M.canTrain(s, a) ? '전투 · 강화로 숙련' : '전수만') : '진화까지 ' + leftLV(a) + ' LV')}
 <div class="notice">빈칸에 자동 추가 · 같은 각인은 Lv.3까지 성장 · 기존 각인 고정</div>
 ${grid(
   sorted()
     .filter((x) => x !== a)
     .map((b) =>
       choice(
         b,
         'confirm:' + id + ':' + b.id,
         lockLabel(b) || amount(a, R.estimate(s, id, b.id)),
         !R.estimate(s, id, b.id),
       ),
     ),
 )}
 ${row(btn('targetDraw:' + id, '주사위 소환 · ' + drawCost(s) + ' 행동력', 'hot', s.mp < drawCost(s)))}`,
  )
  markSelection(id, 0, id)
}
// Only the original draw opens the gate. Reopening a held card or restoring a
// save never replays the entrance or consumes another draw.
function summonEntrance(u, duration) {
  const scene = document.createElement('div')
  const mythic = u.g === 4
  scene.className = 'summonEntrance ' + (mythic ? 'rift' : 'coronation')
  scene.setAttribute('aria-hidden', 'true')
  scene.style.setProperty('--entrance', duration + 'ms')
  scene.innerHTML = `<div class="summonCrest">
    <div class="gateLight"></div>
    <div class="summonHero">${recruitArt(u)}</div>
    ${mythic ? '<i class="doorLeaf"></i><i class="doorLeaf rightLeaf"></i>' : ''}
  </div><div class="summonTitle"><small>◆　${C.tiers[u.g]}　◆</small>${u.title}</div>`
  arena.append(scene)
  return scene
}
const diceView=mountDice($('#diceBoard'),()=>opt)
let rolling = false, chargeStart=null, chargeFrame, power=0, resultTimer, finishRoll
let spaceCharging = false
function cancelCharge(){
 cancelAnimationFrame(chargeFrame)
 spaceCharging=false
 chargeStart=null;diceView.charge(0)
}
function beginCharge(){
 if(rolling||chargeStart!==null||s.offer||s.pending||!R.idle(s)||!s.mp)return
 chargeStart=performance.now()
 function tick(){
  const n=Math.min(1,(performance.now()-chargeStart)/800)
  diceView.charge(n)
  if(n<1)chargeFrame=requestAnimationFrame(tick)
 }
 tick()
}
function releaseCharge(){
 power=chargeStart===null?0:Math.min(1,(performance.now()-chargeStart)/800)
 cancelCharge()
 try{summon()}finally{power=0}
}
function summon(mode, repeatId) {
  if (rolling||s.dice) return
  if (mode && (s.offer || s.pending)) return toast('진화/후보 선택을 먼저 완료하세요')
  if (s.offer && !s.pending) return offers()
  if (s.pending) return evolution()
  if (!R.idle(s)) return
  if (s.mp < drawCost(s)) return toast('소환에는 ' + drawCost(s) + ' 행동력이 필요합니다.')
  if(!D.begin(s))return
  s.dice.repeatId=repeatId;resetTray();save();rollDice()
}
function diceTiles(faces,active=false,action='shake'){
 const groups=D.evaluate({...s,dice:{faces}}).counts
 return faces.map((o,i)=>{
  const body='<span style="width:66%;display:flex;color:'+dieIcon(o).color+'">'+dieIcon(o).svg+'</span>'
  const style='aria-label="'+D.names[o]+'" class="dieFace '+(groups[o]>=2?'linkedDice':'')+'" style="--tint:'+dieIcon(o).color+'"'
  return active && !(action==='shake'&&i===s.dice?.pin)?'<button '+style+' data-act="'+action+':'+i+'">'+body+'</button>':'<span '+style+'>'+body+'</span>'
 }).join('')
}
function rollDice(){
 rolling=true;resources()
 $('#screen').inert=true
 function complete(){
  clearTimeout(resultTimer);resultTimer=null;finishRoll=null
  $('#screen').inert=false;rolling=false
  diceChoice()
 }
 if(!opt.fx||matchMedia('(prefers-reduced-motion: reduce)').matches||(fastMarch()&&D.evaluate(s).grade<2&&!D.evaluate(s).choices.includes(5))){diceView.quickSound();diceView.show(s.dice.faces);return complete()}
 diceView.play(s.dice.faces,power,delay=>{
  if(!delay)return complete()
  finishRoll=complete
  resultTimer=setTimeout(complete,delay)
 },s.dice.moving,D.evaluate(s).grade<0)
}
function diceChoice(){
 if(!s.dice)return
 const {choices,grade,pattern,bonus,gold}=D.evaluate(s)
 const single=D.fingerReady(s)
 const line=!s.dice.used&&s.artifacts.includes('palm')&&s.mp>0
 const fate=D.fateReady(s)
 const pin=D.pinReady(s),wild=D.wildOptions(s)
 if(!pin&&!wild.length&&!fate&&!single&&!line&&choices.length<2)return takeDice(choices[0]??-1)
 const options=choices.length?choices:[-1]
 const text=gold?'골드 +1':choices.length===1&&choices[0]===5?'유물':grade<0?(pattern==='2211'?'꽝 · 두 쌍':'꽝 · 한 쌍'):C.tiers[grade]
 sound(grade>=2?'charged':'unseal')
 modal('악마의 주사위　⚡ '+s.mp,
  '<div class="diceChoice"><div class="diceGrid">'+diceTiles(s.dice.faces,single)+'</div>'+
  '<h3>'+pattern.split('').join(' + ')+'　·　'+text+(bonus?'　재료 +'+bonus+' LV':'')+'</h3>'+
  (single?(s.dice.used?'<p>핀 + 손가락 · 고정한 눈 외 1개 무료 재굴림</p>':'<p>주사위 하나를 눌러 무료 재굴림 · 웨이브당 1회</p>'):'')+
  (pattern==='222'&&s.artifacts.includes('split')&&s.artifacts.includes('triple')&&s.splitWave!==s.r?'<p>삼중 공명 + 쌍극의 인장 · 확정 시 ⚡ +1</p>':'')+
  (line?row(btn('shake:6','윗줄 뒤집기 ⚡1'),btn('shake:7','아랫줄 뒤집기 ⚡1')):'')+
  (fate?row(btn('chooseFate','운명의 지배자 · 눈 지정','hot')):'')+
  (pin?row(btn('pinSelect:0','핀 · 하나 고정 후 5개 재굴림'),line?btn('pinSelect:1','핀 + 손바닥 · 같은 줄 2개 ⚡1'):''):'')+
  (wild.length?row(btn('wildSelect','보석 하나를 종족으로 변환','hot')):'')+
  row(...options.map(i=>btn('takeDice:'+i,gold?'골드 +1 획득':i<0?'실패 확정':i===5?'유물 획득':grade===4?'신화 소환':D.names[i]+' 소환','hot')))+
  '</div>',null)
}
function takeDice(i){
 const previousGold=s.gold, previousHand=s.hand, priorBonus=D.summonBonus(s)
 const outcome=s.dice && D.evaluate(s)
 const failedPair=outcome?.pattern==='2211'
 const repeatId=s.dice?.repeatId
 if(!D.settleDice(s,i))return
 close();save();paint()
 if(s.missStreak){
  sound('pity'+s.missStreak)
  const a=$('#pityMeter')?.getBoundingClientRect(), b=$('#handMeter')?.getBoundingClientRect()
  if(a?.width&&b?.width&&s.hand>previousHand&&opt.fx&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const dot=document.createElement('b')
   dot.className='pityFlight'
   dot.textContent='+'+(s.hand-previousHand)+'%'
   document.body.append(dot)
   const at=r=>'translate('+r.x+'px,'+r.y+'px)'
   dot.animate([{transform:at(a)},{transform:at(b)}],{duration:620/opt.speed,easing:'ease-out'}).finished.finally(()=>dot.remove())
  }
 }else if(priorBonus>=20){
  sound('pityWin')
  $('#pityMeter')?.animate([{color:'#ffea72',textShadow:'0 0 9px gold'},{color:'#cfedff'}],800/opt.speed)
 }
 if(s.offer?.[0]?.g>=2||['6','51','33','42'].includes(outcome.pattern)){
  const unit=s.offer?.[0]
  const match=({'6':'여섯 눈 일치','51':'다섯 눈 일치','33':'세 눈 두 쌍','42':'네 눈과 한 쌍'})[outcome.pattern]||'희귀 소환'
  acclaim(match,unit?C.tiers[unit.g]+' · '+unit.title:'유물 획득',unit?gradeColors[unit.g]:'#ffd45c')
  if(unit?.g===2&&opt.fx)sound('charged')
 }
 if(s.incoming)return chooseSlot()
 if(s.soldRelic)return toast(D.relics[s.soldRelic][0]+' 중복 판매 +'+D.value(s.soldRelic)+' G')
 if(s.lastItem)return showArtifact(s.lastItem)
 if(s.offer){
  const u=s.offer[0]
  if(opt.fx){
   offers(true)
   if(u.g>=3){
    const duration=u.g===4?1520:960
    const intro=summonEntrance(u,duration)
    sound(u.g===4?'mythicDraw':'legendDraw')
    setTimeout(()=>intro.remove(),duration)
   }
  }else sound(u.g)
  return autoTrain(repeatId)
 }
 if(outcome?.gold)return toast('두 쌍 + 보석 한 개 · 골드 +'+(s.gold-previousGold))
 if(i===5)sound('relic')
 toast(i===5?'유물 수집 완료 · 골드 획득':(failedPair?'꽝 · 두 쌍':'꽝 · 한 쌍')+' · 손 '+(s.hand>previousHand?'+'+(s.hand-previousHand)+'%p':'충전 완료')+' · '+(s.missStreak===4?'다음 기본 굴림 보상 확정':'소환 '+D.summonChance(s)+'%'))
}

const panelCard = (u, body) =>
  `<article class="card rank${u.g}" style="--frame:${gradeColors[u.g]}"><div class="art" data-skill="${skillText(u)[0]}">${sprite(u)}<span>${grade(u)}</span><em>${element(u)}</em></div><div class="info"><strong>${named(u)}</strong> ${stars(u)}${body}</div></article>`
let swapping = null,
  review = null
const tray = $('#tray'),
  summons = $('#summons')
let carrying = null,
  sideBack
function resetCarry() {
  carrying = null
  $('#carry')?.remove()
  arena.classList.remove('carrying')
  $$('.landing').forEach((e) => e.classList.remove('landing'))
  $$('.summonSpot,.markDrop').forEach((x) => x.remove())
}
function resetTray() {
  for (const node of icons.values()) node.removeAttribute('data-chance')
  $('#routes').hidden = true
  $('#routes').replaceChildren()
  review = null
  if (swapping) restoreSwap()
  resetCarry()
  $('.side').classList.remove('drawn')
  if (summons.parentNode !== arena) arena.append(summons)
  clearUnit()
  markSelection(0)
  link(null)
  tray.classList.remove('transferMode', 'compare')
  sideBack = null
  tray.replaceChildren()
  $('.side').classList.remove('sheet')
  summons.hidden = true
  summons.replaceChildren()
}
function sheet(title, body, exit = () => (s.offer ? offers() : resetTray())) {
  close()
  resetTray()
  $('.side').classList.add('sheet')
  sideBack = exit
  tray.innerHTML =
    '<div class="row"><h3>' +
    title +
    '</h3><span class="spacer"></span>' +
    (exit ? btn('cancelSheet', '돌아가기', 'tool') : '') +
    '</div>' +
    body
  tray.scrollTop = 0
}
function dropInfo(e) {
  const el = document.elementFromPoint(e.clientX, e.clientY)
  const u = get(Number(el?.closest('.actor:not(.foe),#party button,.compareRow')?.dataset.soldier))
  if (swapping) return swapInfo(u)
  const card = s.offer[carrying.i]
  if (u) {
    const inherit = !!el?.closest('.markDrop')
    const next = R.estimate(s, u.id, card.id,inherit)
    if (!next)
      return {
        label: u.title + ' · ' + changeText(u, card,inherit),
        node: actors.get(u.id),
      }
    return {u,inherit,node:actors.get(u.id),label:compactDrop(u,card,inherit,next)}
  }
  const [x, y] = point(e)
  if (el === arena || el?.classList.contains('summonSpot')) {
    if (!R.free(s)) return { label: '출전 한도 도달 · 아군 위에서 강화' }
    if (x > 45 || y < 14 || y > 88) return { label: '전장 왼쪽 아군 진영에 배치' }
    const cell = el.classList.contains('summonSpot')
      ? Number(el.dataset.cell)
      : slots
          .filter((p) => !s.army.some((a) => a.pos === p))
          .sort((a, b) => {
            const d = (p) => Math.hypot((coords(p)[0] - x) * 1.6, coords(p)[1] - y - 5)
            return d(a) - d(b)
          })[0]
    return { cell, label: card.title + ' · 여기에 배치', node: $('.summonSpot[data-cell="' + cell + '"]') }
  }
  return { label: R.free(s) ? '아군 진영의 빈 곳에 배치' : '강화할 아군을 선택하세요' }
}
function follow(e) {
  const ghost = $('#carry'),
    box = $('#screen').getBoundingClientRect(),
    scale = box.width / 1600
  const v = dropInfo(e)
  const x = (e.clientX - box.left) / scale,
    y = (e.clientY - box.top) / scale
  ghost.style.left = x + 'px'
  ghost.style.top = y + 'px'
  const tip = ghost.lastElementChild
  if (carrying.label !== v.label) {
    tip.innerHTML = v.label
    carrying.label = v.label
  }
  if(v.u&&!swapping){
    const field=arena.getBoundingClientRect(), a=v.node?.getBoundingClientRect(), roster=rail.getBoundingClientRect()
    const l=(field.left-box.left)/scale+8, r=(field.right-box.left)/scale-8-tip.offsetWidth
    const top=(field.top-box.top)/scale+8, bottom=(roster.top-box.top)/scale-8-tip.offsetHeight
    const w=tip.offsetWidth,h=tip.offsetHeight
    const ax=a?(a.left-box.left)/scale:x,ay=a?(a.top-box.top)/scale:y
    const aw=a?a.width/scale:0,ah=a?a.height/scale:0
    const avoid=[...$$('#field .actor:not([hidden])'),go,$('.round')].filter(el=>el&&el.getClientRects().length).map(el=>{
      const q=el.getBoundingClientRect()
      return {x:(q.left-box.left)/scale,y:(q.top-box.top)/scale,w:q.width/scale,h:q.height/scale}
    })
    let best
    for(const [left,up] of [[ax+aw+10,ay],[ax-w-10,ay],[ax+(aw-w)/2,ay-h-10],
      [ax+(aw-w)/2,ay+ah+10],[ax+aw+10,ay-h/2],[ax-w-10,ay-h/2]]){
      const px=Math.max(l,Math.min(r,left)),py=Math.max(top,Math.min(bottom,up))
      const overlap=avoid.reduce((sum,q)=>sum+Math.max(0,Math.min(px+w,q.x+q.w)-Math.max(px,q.x))*
        Math.max(0,Math.min(py+h,q.y+q.h)-Math.max(py,q.y)),0)
      const score=overlap*100+Math.hypot(px+w/2-ax-aw/2,py+h/2-ay-ah/2)
      if(!best||score<best.score)best={px,py,score}
    }
    tip.style.left=best.px-x+'px'
    tip.style.top=best.py-y+'px'
  }else{
    tip.style.left = (x + tip.offsetWidth + 76 > 1600 ? -tip.offsetWidth - 24 : 66) + 'px'
    tip.style.top = Math.max(12 - y, Math.min(-12, 882 - y - tip.offsetHeight)) + 'px'
  }
  ghost.classList.toggle('edge', x > 1535)
  ghost.classList.toggle('targeting', !!v.u)
  if (carrying.node !== v.node) {
    $$('.landing').forEach((n) => n.classList.remove('landing'))
    if (v.u) {
      icons.get(v.u.id)?.classList.add('landing')
      tray.querySelector(`[data-soldier="${v.u.id}"]`)?.classList.add('landing')
    }
    v.node?.classList.add('landing')
    carrying.node = v.node
  }
  return v
}
function grab(i, e) {
  resetCarry()
  clearUnit()
  if (!s.offer?.[i]) return
  carrying = { i, x: e.clientX, y: e.clientY, down: true }
  const card = s.offer[i]
  arena.classList.add('carrying')
  for (const u of s.army) {
    const plan = planMarks(u,card.mark)
    if (!plan.changed || plan.count !== 1 || !R.estimate(s,u.id,card.id,true)) continue
    actors.get(u.id)?.insertAdjacentHTML('beforeend','<span class="markDrop" aria-label="강화와 각인 전수">◆<em>전수</em></span>')
  }
  $('#hint').innerText = '몸에 놓으면 강화 · ◆에 놓으면 강화 + 전수 · 같은 각인은 자동 성장'
  if (R.free(s))
    for (const p of slots.filter((p) => !s.army.some((u) => u.pos === p))) {
      const el = document.createElement('i')
      el.className = 'spot summonSpot'
      el.dataset.cell = p
      place(el, ...coords(p))
      arena.append(el)
    }
  $('#screen').insertAdjacentHTML('beforeend', '<div id="carry">' + sprite(card) + '<div></div></div>')
  follow(e)
}
function cancelPick() {
  if (swapping || review) {
    offersOrExit()
    return
  }
  if (!carrying) return
  resetCarry()
  if (s.offer) offers()
}
function drop(e) {
  const { i } = carrying
  const { u, cell, inherit } = follow(e)
  // Keep holding on invalid targets. Only a valid drop resolves the paid choice.
  if (!u && cell == null) return
  resetCarry()
  if (swapping) return reviewSwap(u.id)
  if (u) return pickFeed(u.id, s.offer[i].id,inherit)
  const a = R.recruit(s, i)
  if (a) {
    R.move(s, a.id, cell)
    afterPick(a, a.title + ' 배치')
  }
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (e.button !== 0) {
      if (e.button === 2 && (carrying || review || swapping)) {
        e.preventDefault()
        cancelPick()
      }
      return
    }
    if (carrying && e.target.closest('#nodePane')) return
    const src = e.target.closest('[data-pick]')
    if (src) {
      if(phoneMode())return
      e.preventDefault()
      grab(+src.dataset.pick, e)
    } else if (carrying) {
      if (swapping && e.target.closest('#tray button')) return
      if (!arena.contains(e.target) && !e.target.closest('.compareRow')) {
        cancelPick()
        return
      }
      e.stopImmediatePropagation()
      e.preventDefault()
      carrying.down = true
      carrying.placing = true
    }
  },
  true,
)
document.addEventListener('contextmenu', (e) => {
  if (s.offer && e.target.closest('[data-pick]')) {
    e.preventDefault()
    return
  }
  if (review || swapping) {
    e.preventDefault()
    offersOrExit()
    return
  }
  if (carrying || !summons.hidden || s.offer) {
    e.preventDefault()
    cancelPick()
  }
})
document.addEventListener('pointermove', (e) => {
  lastPointer = { clientX: e.clientX, clientY: e.clientY }
  if (carrying) follow(e)
})
document.addEventListener('pointerup', (e) => {
  if (!carrying?.down || e.button !== 0) return
  carrying.down = false
  // The first release after a short click picks up the unit; the next places it.
  if (carrying.placing || Math.hypot(e.clientX - carrying.x, e.clientY - carrying.y) > 9) drop(e)
})
// A drop can replace the underlying actor before the compatibility click fires.
arena.addEventListener(
  'click',
  (e) => {
    if (carrying || e.target.closest('[data-pick]')) {
      e.stopImmediatePropagation()
      if (!carrying && e.detail === 0) {
        const card = e.target.closest('[data-pick]'),
          rect = card.getBoundingClientRect()
        grab(+card.dataset.pick, { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 })
        carrying.down = false
      }
    }
  },
  true,
)
summons.addEventListener('click', (e) => {
  const card = e.target.closest('[data-pick]')
  if (!card) return
  e.stopPropagation()
  if (e.detail === 0 && !carrying) {
    const rect = card.getBoundingClientRect()
    grab(0, { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 })
    carrying.down = false
  }
})
document.addEventListener('pointercancel', () => {
  if (carrying) cancelPick()
})
window.addEventListener('blur', () => {
  $('#hoverStats')?.remove()
  if (carrying) cancelPick()
})
// Show gains and losses while the candidate is still in hand. The same soldier IDs drive all views.
function changeList(changes) {
  return changes.map((c) => c.name + ' ' + c.before + '→' + c.after + '명').join(' · ')
}
function linksAfter(card, removed) {
  return changeList(connections(s.army, card, removed))
}
function runeLine(u, next, material) {
  const el = runeFor(u, next, material)
  return el == null
    ? ''
    : `<div class="runeGift">${ico(signs[el], 21)} 3성 룬 · ${C.elements[el]}　${C.runes[el]}</div>`
}
function heldCard() {
  const u = s.held
  if (!u) return ''
  const reminder=s.offer?'':R.free(s)?'빈자리 있음':'출전 8명'









  return btn(
    'openHeld',
    rankFace(u) +
      '<span><small>보관 중' +
      ' · ' +
      element(u) +
      '</small><b>' +
      named(u) +
      ' · ' +
      sign(u.mark) +
      '</b></span><strong>' +
      (s.offer ? '맞바꾸기' : '꺼내기') +
      ' ›' +
      (reminder ? '<small>' + reminder + '</small>' : '') +
      '</strong>',
    'heldCard',
    false,
    '이번 원정에서만 보관 · 행동력 소모 없음 · ' + unitLabel(u),
  )
}
function instantTarget(u,card) {
  return !!u && card.g<3 && !s.watch?.includes(card.mark) && !R.ready(card)
}
function pickFeed(id,donor,inherit=false) {
  const card=s.offer?.[0], u=get(id)
  if (rolling || carrying || review || swapping || card?.id!==donor || !u) return
  if (!R.estimate(s,id,donor,inherit)) return toast(R.estimate(s,id,donor,true) ? '전장 ◆에 놓아 각인을 추가하세요.' : '강화와 각인 성장이 모두 완료됐습니다.')
  if (!instantTarget(u,card)) return confirmFeed(id,donor,inherit)
  finishFeed(id,donor,inherit)
}
function compareCard(card) {
  refreshRail(card)
  tray.classList.add('compare')
  const rows = []
  for (const u of sorted()) {
    const node = icons.get(u.id)
    node?.removeAttribute('data-chance')
    const next = R.estimate(s,u.id,card.id,false)
    if (!next) continue
    const promotion = !R.ready(u) && R.ready(next)
    const before = levelOf(u,card.mark), after = levelOf(next,card.mark)
    const stack = before > 0 && after > before
    if (!promotion && !stack) continue
    const chance = promotion ? (stack ? 'both' : 'job') : 'mark'
    const title = [promotion && '전직',stack && (sign(card.mark)+' Lv.'+before+' → '+after)].filter(Boolean).join(' + ')
    node?.setAttribute('data-chance',chance)
    rows.push({priority:Number(promotion)*2+Number(stack),html:
      `<button class="compareRow opportunity ${chance}" ${identity(u)} data-act="pickFeed:${u.id}:${card.id}" aria-label="${u.title} · ${title} · ${instantTarget(u,card)?'즉시 강화':'확인 후 강화'}">${face(u)}<small>${u.title}</small><b>${title}</b></button>`})
  }
  tray.innerHTML = rows.length ? '<div class="compareHead">'+crest('spark',22)+' 특별 강화</div><div class="chanceList">'+rows.sort((a,b)=>b.priority-a.priority).map(r=>r.html).join('')+'</div>' : ''
  syncSelection()
}
function recruitArt(u) {
  // Use the original grade plate only for a matching recruit, never a promotion.
  if (u.job || u.origin==null) return sprite(u)
  const src = u.g===4 ? pixel(skin(u),0,true) : portraits[u.origin*4+(u.g??0)]
  return src ? '<img alt="" draggable="false" class="pixel portraitHD" src="'+src+'">' : sprite(u)
}
function portalSoldier(u) {

  return `<span class="portrait unit95">

    <span class="rank95">${rankPlate(u)}</span><em class="element95">${element(u)}</em>
    <span class="walk95">${recruitArt(u)}</span>

  </span>`
}
function offers(animate = false) {
  if (!s.offer || rolling) return
  close()
  resetTray()
  panel = -1
  panels()
  const u = s.offer[0],
    free = R.free(s),
    g = u.g
  $('.side').classList.add('drawn')
  tray.before(summons)
  compareCard(u)
  summons.innerHTML = `<div class="arrival tier${g}" style="--frame:${gradeColors[g]}">
 <div class="rays"><div class="halo"></div></div>
 <button class="card rank${g}" data-pick="0" title="${skillText(u).join(" · ")}" aria-label="${C.tiers[g]} ${u.title} 집기">
 ${portalSoldier(u)}
 <span class="bio"><b>${named(u)}</b><small>${type(u).split(' · ')[0]}</small></span>
 ${stamp(u.mark, '', false, levelOf(u, u.mark))}</button>
 <div class="rosterActions">${free ? btn('join:0', '영입', 'hot') : ''}${btn('replace:0', '교체', free?'tool':'hot', !s.army.some(R.fodder))}${btn('reserve', s.held ? '맞바꾸기' : '보관', 'reserveAction', false, s.held ? '보관한 ' + s.held.title + '와 교환' : '병사 한 명을 이번 원정 동안 보관')}${btn('pass', '귀환', 'tool')}</div>
 </div>`
  summons.hidden = false
  go.disabled = true
  $('#hint').innerText = ''
  if (!animate || !opt.fx) return
  const el = summons.firstChild
  el.classList.add('appearing')
  sound(g)
  if (g >= 2) {
    const burst = document.createElement('i')
    burst.className = 'portalBurst'
    burst.style.setProperty('--flare', gradeColors[g])
    $('.side').append(burst)
    burst.animate(
      [
        { opacity: 0, scale: 0.18 },
        { opacity: g === 4 ? 0.85 : 0.55, scale: 1, offset: 0.3 },
        { opacity: 0, scale: 1.4 },
      ],
      { duration: 240 + 100 * g, easing: 'ease-out' },
    ).onfinish = () => burst.remove()
    const n = [0, 0, 10, 18, 28][g]
    for (let i = 0; i < n; i++) {
      const spark = document.createElement('i'),
        angle = (i * 6.283) / n
      spark.className = 'summonSpark'
      el.append(spark)
      const length = 165 + g * 25 + (i % 4) * 40
      spark.animate(
        [
          { opacity: 0, transform: 'scale(0)' },
          { opacity: 1, offset: 0.17 },
          {
            opacity: 0,
            transform:
              'translate(' +
              length * Math.cos(angle) +
              'px,' +
              length * Math.sin(angle) +
              'px) rotate(270deg)',
          },
        ],
        { duration: 400 + g * 125, easing: 'ease-out' },
      ).onfinish = () => spark.remove()
    }
    $('.side').animate(
      [0, -2, 2, -1, 1, 0].map((x) => ({ translate: x * (g - 1) + 'px' })),
      100 + g * 45,
    )
  }
}
function offersOrExit() {
  if (s.offer) offers()
  else sideBack?.()
}
function confirmFeed(id, donor, inherit=donor>0) {
  const a = get(id),
    b = R.material(s, donor)
  if (!R.estimate(s, id, donor, inherit)) return toast('강화할 수 없는 대상입니다.')
  sheet('강화 확인', '', () => (s.offer ? offers() : grow(id)))
  review = { a, b, inherit }
  markSelection(id, donor, id)
  setReview()
}
// All mutation is deferred until the last button. Even reloading a preview
// restores the paid offer with the original army still intact.
// Repeat buys exactly one card. Stop at promotions and risk choices.
function canRepeat(b, next) {
  return (
    !opt.auto &&
    b.id < 0 &&
    b.g < 2 &&
    b.id !== -11 &&

    next &&
    !R.progressReady(s, next) &&
    M.eligible(next) &&
    s.mp >= drawCost(s)
  )
}
function setReview() {
  if (!review) return
  const { a, b, oldId, target, i } = review
  const next = oldId ? R.swapPreview(s,i,oldId,target) : R.estimate(s,a.id,b.id,review.inherit)
  const label = oldId ? '교체 확정' : '강화 확정'
  const job = oldId ? 'swap:' + i + ':' + oldId + ':' + target : 'train:' + a.id + ':' + b.id
  const gain = next || a
  const note = oldId
    ? linksAfter(s.offer[i], b) || '조합 단계 유지'
    : b.id > 0
      ? '출전 ' + s.army.length + ' → ' + (s.army.length - 1) + '명'
      : ''
  const warning = [
    b.preStudy ? '미리 쌓은 숙련 '+b.preStudy/100+' 소멸' : '',
    b.lv === 3 ? '숙련 ' + points(b.practice) + ' · 특화 초기화' : '',
    !oldId && b.g >= 2 ? C.tiers[b.g] + ' ' + b.title + ' 사용 · 되돌릴 수 없음' : '',
  ].filter(Boolean).join(' · ')
  const change = oldId ? swapCost(b, a, s.offer[i]) : M.canTrain(s, a) ? bonus(a, b) : ''
  const join =
    oldId && target
      ? [
          s.offer[i].title + ' 영입 LV ' + exactLV(s.offer[i]),
          markNames(s.offer[i]),
          promotionText(s.offer[i]),
        ]
          .filter(Boolean)
          .join(' · ')
      : ''
  // A returning ally no longer contributes family, affinity or relic bonuses.
  const after = s.army.filter((u) => u.id !== b.id)
  if (oldId) after.push({ ...s.offer[i], pos: b.pos })
  const panel = tray.querySelector('.reviewBody') || document.createElement('section')
  panel.className = 'reviewBody'
  panel.innerHTML = `
 ${meter(a, gain)}
 ${summaryRow(a, oldId && !target ? '신규 영입' : '강화 대상', a.lv === 3 ? (M.eligible(a) ? '숙련 ' + points(a.practice) + ' → ' + points(gain.practice) : '최종 각성') : 'LV ' + exactLV(a) + ' → ' + exactLV(gain))}
 ${summaryRow(b, '재료 · 귀환', 'LV ' + exactLV(b) + (b.mark == null ? '' : ' · ' + sign(b.mark) + ' Lv.' + levelOf(b, b.mark)))}
 <div class="upgradeNote">${!next ? '경험치 상승 불가 · 각인 전수만 가능' : R.progressReady(s, gain) ? (a.lv === 3 ? M.stepName(a) + ' 가능' : promotionText(gain)) : a.lv === 3 ? amount(a, gain) : '진화까지 ' + leftLV(gain) + ' LV'}${change ? '<small>' + change + '</small>' : ''}<small>${delta(a, gain, after)}</small></div>
 <p class="markPlan">${changeText(a,b,oldId || review.inherit)}</p>
 ${runeLine(a,next,b)}
 ${note || warning || join ? '<small class="spendNote">' + [join, note, warning].filter(Boolean).join(' · ') + '</small>' : ''}
 ${oldId ? frontlineNote(s, oldId, s.offer[i]) : ''}
 <div class="reviewActions">
 ${!oldId && canRepeat(b, next) ? btn('trainNext:' + a.id + ':' + b.id, '강화 후 다음 소환　' + ico('gem', 19) + ' ' + drawCost(s) + ' 행동력', 'nextDraw', false, '추가 병사 등장 시 행동력 소모 없이 멈춤 · 다음 강화는 직접 확정') : ''}
 ${row(btn('cancelSheet', '취소', 'tool'), btn(job, label, 'hot', !next))}</div>`
  tray.append(panel)
  syncSelection()
}
function swapLabel(card, a) {
  const next = R.swapPreview(s, 0, a.id, 0)
  const list = connections(s.army, card, a)
  const rows = [true, false]
    .map((up) => {
      const names = list.filter((c) => c.up === up).map((c) => (up ? '+' : '−') + c.name)
      return names.length ? `<i class="${up ? 'gainLink' : 'lossLink'}">${names.join(' ')}</i>` : ''
    })
    .join('')
  return `<span class="swapLinks">LV ${exactLV(next)}${R.ready(next) ? '↑' : ''} · ${R.transfer(s, a, card).lost}${rows || '<span>조합 유지</span>'}</span>`
}
function swap(i) {
  refreshRail()
  const u = s.offer[i]
  sheet(
    named(u) + ' · 교체',
    '<p>나갈 아군 선택 · 영입 LV · 손실 EXP</p>' +
      grid(
        sorted().map((a) =>
          choice(a, 'transfer:' + i + ':' + a.id, lockLabel(a) || swapLabel(u, a), !R.fodder(a)),
        ),
      ),
    () => offers(),
  )
  tray.querySelector('.choices').classList.add('swapChoices')
}
function restoreSwap() {
  const { nodes } = swapping
  for (const [node, original] of nodes) {
    node.innerHTML = original.html
    node.style.cssText = original.style
    if (original.rank != null) node.dataset.rank = original.rank
    node.classList.toggle('awakened', original.awake)
    node.classList.toggle('quickTarget', original.quick)
    node.setAttribute('aria-label', original.label)
    node.classList.remove('swapPreview')
  }
  swapping = null
}
function transfer(i, id) {
  const b = get(id),
    card = s.offer?.[i]
  if (!R.fodder(b) || !card) return
  sheet(
    '교체 미리보기',
    `${summaryRow(card, '영입 예정')}${summaryRow(b, '경험치 전달')}
 <div class="notice">${swapCost(b, card)}<br>LV ${exactLV(card)} → ${exactLV(R.swapPreview(s, i, b.id, 0))} ${promotionText(R.swapPreview(s, i, b.id, 0))} · ${changeText(card, b)}<br>${linksAfter(card, b) || '조합 단계 유지'}</div>
 ${frontlineNote(s, b.id, card)}
 <p class="notice">경험치를 받을 아군이나 새 병사를 선택하세요.<br>우클릭 또는 Esc로 취소할 수 있어요.</p>
 ${row(btn('swapTarget:' + id, '새 병사에게 전달', 'hot'))}`,
    () => offers(),
  )
  const nodes = new Map()
  for (const node of [actors.get(id), icons.get(id)]) {
    nodes.set(node, {
      html: node.innerHTML,
      style: node.style.cssText,
      rank: node.dataset.rank,
      awake: node.classList.contains('awakened'),
      quick: node.classList.contains('quickTarget'),
      label: node.getAttribute('aria-label'),
    })
    node.classList.add('swapPreview')
    node.classList.remove('awakened', 'quickTarget')
    if (node.dataset.rank != null) node.dataset.rank = card.g
    node.style.setProperty('--tier', gradeColors[card.g])
    node.style.setProperty('--ink', inks[card.g])
    node.style.setProperty('--grade', gradeColors[card.g])
    node.querySelector('img.pixel').outerHTML = face(card)
    node.querySelector('.unitStars,small').innerHTML = card.lv===1?'':stars(card)
    const plate = node.querySelector('.actorLabel')
    if (plate) {
      plate.textContent = C.tiers[card.g] + ' · ' + card.title
      plate.parentElement.dataset.unit = plate.textContent
    }
    const info = node.querySelector('.railInfo')
    if (info) info.outerHTML = railProgress(card)
    node.setAttribute('aria-label', info ? railLabel(card) : unitLabel(card))
  }
  swapping = { i, b, card, nodes }
  markSelection(id)
  carrying = { i, down: false }
  arena.classList.add('carrying')
  $('#screen').insertAdjacentHTML('beforeend', '<div id="carry">' + face(b) + '<div></div></div>')
  const rect = actors.get(id).getBoundingClientRect()
  follow(lastPointer || { clientX: rect.x, clientY: rect.y })
}
let lastPointer
function swapInfo(u) {
  const { i, b, card } = swapping
  if (!u) return { label: b.title + ' · 전달할 아군 선택　/　우클릭 취소' }
  const a = u === b ? card : u
  const next = R.swapPreview(s, i, b.id, u === b ? 0 : u.id, true)
  if (!next) return { label: '최종 각성 완료 · 다른 병사를 선택하세요' }
  return {
    u,
    node: actors.get(u.id),
    label:
      meter(a, next) +
      '<b>' +
      named(a) +
      '</b>' +
      (a.lv === 3 ? advance(a, next) : 'LV ' + exactLV(a) + ' → ' + exactLV(next)) +
      '<span>' +
      swapCost(b, a) +
      '</span><span>' +
      promotionText(next) +
      ' · ' +
      changeText(a, b) +
      '</span>',
  }
}
function reviewSwap(id) {
  if (!swapping) return
  const { i, b, card } = swapping
  const target = b.id === id ? 0 : id
  if (!R.swapPreview(s, i, b.id, target, true)) return toast('강화 가능한 아군을 선택하세요.')
  resetCarry()
  const a = target ? get(target) : card
  tray.innerHTML = '<h3>교체 · 강화 확인</h3>'
  review = { a, b, oldId: b.id, target, i }
  markSelection(id, target ? b.id : 0, id)
  setReview()
}

function parkStudy() {
  if (s.pending && get(s.pending)?.lv === 3) {
    delete s.pending
    if (s.queuedEvolution) {
      s.pending = s.queuedEvolution
      delete s.queuedEvolution
    }
  }
}
function deferStudy(startBattle = false) {
  parkStudy()
  studyId = 0
  close()
  save()
  paint()
  if (s.pending) return evolution()
  if (startBattle) battle(false, true)
}
let studyId = 0,
  sampleIndex = 0
const studies = () => sorted().filter((u) => M.ready(s, u))
const needsStudyReminder = (u) => !studyDeferred(u)
function refreshStudyControls() {
  const ready = studies()
  const count = ready.length
  const reminders = ready.filter(needsStudyReminder).length
  if (!s.offer) {
    for (const u of ready) {
      const icon = icons.get(u.id)
      if (!icon) continue
      icon.classList.add('canStudy')
      icon.setAttribute('aria-label', railLabel(u) + ' · ' + M.stepName(u) + ' 가능')
    }
  }
  $('#studyDoor').hidden = !count || s.phase !== 'prep' || !!s.offer
  $('#studyDoor').innerHTML = '✦　특화 가능　' + count + '명　›'
  const label = go.querySelector('b')
  if (label) label.textContent = reminders && !s.offer ? '특화 ' + reminders + '명 확인' : '전투 시작'
  go.setAttribute('aria-label', reminders && !s.offer ? '전투 전 특화 확인' : '전투 시작')
}
function studyMenu(id = 0) {
  if (played || talk || carrying || sideBack || review || s.offer || s.phase !== 'prep') return
  const ready = studies()
  const a = ready.find((x) => x.id === id) || ready[0]
  if (!a) return
  studyId = a.id
  const known = M.learned(a).map((x) => x[0])
  const tabs = ready
    .map((u) =>
      btn(
        'studyMenu:' + u.id,
        face(u) +
          '<span>' +
          named(u) +
          '<small>' +
          M.stepName(u) + (studyDeferred(u) ? ' · 미룸' : '') + '</small></span>',
        u === a ? 'current' : '',
      ),
    )
    .join('')
  const options = M.choices(a)
    .map(([title, desc], i) => {
      const info = branchInfo(s.army, a, i)
      return `<div class="talentCard">
    <small>${info.role}　·　${info.count ? '같은 특화 ' + info.count + '명' : '군단 첫 습득'}</small>
    <b>${title}</b><span>${desc}</span>
    <div class="testResults"></div>
    ${btn('evolve:' + i, title + ' 선택', 'hot')}
   </div>`
    })
    .join('')
  const tests = samples(s)
  const controls = tests
    .map((v, i) =>
      btn(
        'trialPaths' + (i ? ':' + i : ''),
        (v.r % 10 === 0 ? '보스전' : v.r % 5 === 0 ? '관문' : '일반전') + ' · ' + v.r + 'R',
        'tool',
      ),
    )
    .join('')
  modal(
    '군단 특화　' + ready.length + '명',
    `
 <div class="schoolPanel">
 <nav>${tabs}<p>원하는 순서로 선택하세요. 미뤄도 숙련은 유지됩니다.</p></nav>
 <section>
 <div class="pathHead">${sprite(a)}<div>${named(a)}　${M.stepName(a)} <small>${known.join('　›　') || '첫 특화'}　·　숙련 ${points(a.practice)} / ${M.target(s, a)}</small></div>
 ${studyDeferred(a) ? btn('remindStudy', '전투 전 다시 알림', 'tool') : ''}</div>
 <div class="sparring">${tests.length ? '무료 모의전　' + controls : '다음 전투 후 모의전 가능'}</div>
 <div class="talentGrid">${options}</div>
 <div class="practiceHint">현재 편성으로 이전 상대와 비교 · 실제 전투와 결과가 달라질 수 있습니다.</div>
 </section></div>`,
    () => deferStudy(),
  )
  if (tests.length) trialPaths(Math.min(sampleIndex, tests.length - 1))
}
function trialPaths(index = 0) {
  const a = get(studyId)
  if (!a || !M.ready(s, a)) return
  const trials = comparePaths(s, a, index)
  if (trials.length !== 2) return
  sampleIndex = index
  $$('.sparring button').forEach((node, i) => node.classList.toggle('picked', i === index))
  const cards = $$('.talentCard')
  for (const [i, x] of trials.entries()) {
    cards[i].querySelector('.testResults').innerHTML = `
   <div class="trialSkill"><em class="${x.win ? 'won' : 'lost'}">${x.win ? '승리' : '패배'}</em> ${x.time}초　·　${x.uses == null ? '지속 효과' : '발동 ' + x.uses + '회'}</div>
   <div class="gift">${x.impact}</div>
   <div>본인　피해 ${x.damage.toLocaleString()} · 회복 ${x.heal.toLocaleString()}</div>
   <div>군단　받은 피해 ${x.taken.toLocaleString()} · 전사 ${x.fallen}명</div>`
  }
}

function nextSkill(u) {
  if (u.lv >= 3) return ''
  const next = {...u, lv:u.lv+1}
  const gain = activeCount(next) > activeCount(u)
  return '<small>★' + next.lv + (gain ? ' 승급 시 스킬 1개 추가' : ' 승급 시 주력기 변경') + '</small>'
}
function promotionSkills(a,u) {
  const old = skillText(a), now = skillText(u)
  const extra = activeCount(u)>activeCount(a)
  const lines = []
  if (old[0] !== now[0]) lines.push('주력기 · '+now[0])
  else if (now[0] === '휠윈드' && u.job === 3) lines.push('강화 · 휠윈드 2연타')
  if (extra) lines.push('해금 · '+now[activeCount(u)-1])
  return lines.join('<br>')
}
function priestPath(a, u) {
  if (a.lv === 2) {
    const [primary] = guide(stats(u))
    const focus = {
      3: '단일 마무리 · 저주와 방어 감소',
      4: '범위 공격 · 중독과 방어 감소',
      5: '집중 치유 · 위급한 아군 보호',
      6: '전체 치유 · 상태 이상 해제',
    }[u.job]
    const extra = activeCount(u) > activeCount(a) ? skillText(u)[activeCount(u) - 1] : ''
    return `<p class="priestPath">
      <b class="priestFocus ${u.job >= 5 ? 'heal' : 'curse'}">${focus}</b>
      <b>${skillText(a)[0]} → ${primary.name}</b>
      <span>${primary.effect}</span>
      ${extra ? '<span>해금 · ' + extra + '</span>' : ''}
    </p>`
  }
  const [primary, secondary] = guide(u)
  const healing = u.job === 2
  return `<p class="priestPath">
    <b class="priestRole ${healing ? 'heal' : 'curse'}">${healing ? '치유 · 보호' : '공격 · 약화'}${healing && opt.tips && healingOption(s, a) ? ' · 생존 추천' : ''}</b>
    <b>${skillText(a)[0]} → ${primary.name}</b>
    <span>${primary.effect}</span>
    <span>해금 · ${secondary.name}</span>
  </p>`
}
function evolution() {
  const a = get(s.pending)
  if (a.lv === 3) return studyMenu(a.id)
  const priest = a.origin === 2 && a.g !== 4
  const first = priest && a.lv === 1
  const healers = first ? s.army.filter(u => u.origin === 2 && u.g !== 4 && [0,2,5,6].includes(u.job)) : []
  const count = healers.filter(u => u.job !== 0).length
  const cards = branches(a)
    .map((u, j) =>
      panelCard(
        u,
        (priest ? priestPath(a, u) : '<p>' + role(u) + '<br><b>' + promotionSkills(a,u) + '</b></p>') +
          '<div class="gain">' +
          delta(a, u, s.army, first) +
          '</div>' +
          row(btn('evolve:' + j, priest ? u.title + ' 선택' : u.g === 4 ? '성급 상승' : '이 방향으로 진화', 'hot')),
      ),
    )
    .join('')
  modal(
    '진화　' + a.title + ' · ' + level(a) +
      (first ? `<span class="priestCount">${ico('heart', 20)}현재 치유 가능 ${healers.length}명 · 치유 전직 사제 ${count}명</span>` : ''),
    (a.lv === 2 && a.lastElement != null
      ? '<div class="runeGift">3성 룬 · ' +
        C.elements[a.lastElement] +
        '　' +
        C.runes[a.lastElement] +
        '</div>'
      : '') +
      (a.lv === 2 && R.startingPractice(a) ? '<small>3성 시작 숙련 '+R.startingPractice(a)+'</small>' : '') +
      imprints(a) +
      '<div class="cards evolve">' +
      cards +
      '</div>',
    null,
  )
  $$('.evolve .card').forEach((card, i) => {
    card.onclick = (e) => {
      if (!e.target.closest('button')) actions.evolve(i)
    }
  })
  sound('approach')
}
// Only record opponents actually encountered. Do not reveal the next formation.
function logFoes(list) {
  const known=opt.foeBook??={}
  for (const u of list) if(u.side && u.title && !u.owner) known[u.title]=skin(u)
}
function library(side=0,g=0) {
  side=Number(side===1)
  const seen=new Set(s.seen)
  const found=new Set([...(s.history||[]).flatMap(b=>(b.stats||[]).filter(x=>x.side).map(x=>x.label)),...Object.keys(opt.foeBook||{})])
  for (const i of opt.seen||[]) if(bosses[i]) found.add(bosses[i][1])
  const hidden='<div class="unknown"><i aria-hidden="true"></i><span>???</span></div>'
  let collected=0,total=0
  function cell(unit,known) {
    total++
    if(!known) return hidden
    collected++
    return '<div>'+sprite(unit)+'<span>'+unit.title+'</span></div>'
  }
  let pages=''
  if(side) {
    const foes=new Map(enemies.map((name,k)=>[name,73+k]))
    for(const [id,[,name]] of Object.entries(bosses)) foes.set(name,88+Number(id)-21)
    for(const [name,id] of [['방패 기사',81],['성채 사제',82],['왕실 근위기사',84],['성채 수비관',81],['왕실 지휘관',84]]) foes.set(name,id)
    for(const [name,id] of Object.entries(opt.foeBook||{})) foes.set(name,id)
    pages=[...foes].map(([title,costume])=>cell({title,costume,side:1},found.has(title))).join('')
  } else {
    const jobs=g===4?[0,1,3]:[0,1,2,3,4,5,6]
    pages=(g===4?myth:[0,1,2,3,4]).map(origin=>jobs.map(job=>{
      const u=dress({origin,g},job)
      return cell(u,seen.has([origin,g,job].join('-'))||s.army.some(a=>a.origin===origin&&a.g===g&&a.job===job))
    }).join('')).join('')
  }
  const tabs=['아군','적군'].map((name,k)=>btn('library:'+k+':'+g,name,k===side?'hot':'')).join('')
  const filter=side?'':C.tiers.slice(0,5).map((name,k)=>btn('library:0:'+k,name,k===g?'hot':'')).join('')
  modal(ico('book',32)+'도감','<section class="collection"><nav>'+tabs+'<b>'+collected+' / '+total+'</b>'+filter+'</nav><div class="bookGrid'+(g===4&&!side?' myth':'')+'">'+pages+'</div></section>')
}
function relicLabel(id){
 if(!D.relics[id] || !s.diceMode)return legacyCatalog[id]?.[0] || '구 유물'
 const [name,,,tier]=D.relics[id]
 return '<strong class="relicTier rt'+tier+'">'+(D.grades[tier]+' · '+name)+'</strong>'
}
function chooseSlot(){
 const id=s.incoming
 modal('유물 교체　5 / 5',
  '<div class="expLedger"><h3>'+relicLabel(id)+'</h3><p>'+D.relics[id][2]+'</p>'+
  s.artifacts.map((k,i)=>'<div>'+relicLabel(k)+'<span>'+D.relics[k][2]+'</span>'+btn('swapRelic:'+i,'교체 +'+D.value(k)+' G','tool')+'</div>').join('')+
  '</div>'+row(btn('swapRelic:-1','새 유물 판매 +'+D.value(id)+' G','hot')),null)
}
function ledger() {
  const entries = s.artifacts
    .slice()
    .reverse()
    .map((id) => {
      const [name, desc, icon] = artifacts[id]
      return `<div>${D.relics[id]?relicIcon(id):ico(icon,34)}${relicLabel(id)}<span>${desc}</span>${R.idle(s)?btn('sellAsk:'+s.artifacts.indexOf(id),'판매 +'+D.value(id)+' G','tool'):''}</div>`
    })
    .join('')
  modal(
    '유물 ' + s.artifacts.length + '/5 · 중복은 자동 판매',
    `<div class="expLedger">${entries || '<p>주사위 소환 또는 보스전에서 유물을 얻을 수 있습니다.</p>'}</div>`,
  )
}
function buffRows() {
  return (
    s.fieldBuffs
      .map((id) => {
        const [name, , desc, icon] = fieldBuffs[id]
        return `<div>${ico(icon, 30)}<b>${name}</b><span>${desc}</span></div>`
      })
      .join('') || '<p>상점에서 구매하면 모든 전투에 자동으로 적용됩니다.</p>'
  )
}
function buffInfo() {
  const resume = played && !paused
  if (resume) pause()
  modal(
    '전장 버프 ' + s.fieldBuffs.length + '개 · 매 전투 발동 횟수 초기화',
    '<div class="expLedger">' + buffRows() + '</div>',
    () => {
      close()
      if (resume && paused) pause()
    },
  )
}
function shop() {
  const id=D.shopRelic(s), sale=id&&!s.artifacts.includes(id)?D.relics[id]:null
  const stock = s.shop
    .map((id, i) => {
      const [name, , desc, icon] = fieldBuffs[id],
        price = priceFor(s, id),
        owned = s.fieldBuffs.includes(id)
      return (
        '<div class="relic ' +
        (owned ? 'purchased' : '') +
        '">' +
        ico(icon, 52) +
        '<strong>' +
        (specials.includes(id) ? '★ ' : '') +
        name +
        '</strong><span>' +
        desc +
        '</span>' +
        btn(
          'equip:' + i,
          owned ? '적용 중' : (s.sale === id ? '특가 ' : '') + price + ' G　구매',
          'tool',
          owned || s.gold < price,
        ) +
        '</div>'
      )
    })
    .join('')
  modal(
    ico('gem', 34) + ' 마왕군 상점　' + s.gold + ' G',
    `<div class="expShop">${sale?'<div class="notice">✦ '+relicIcon(id)+' '+relicLabel(id)+' · '+sale[2]+' '+btn('buyDice',sale[1]+' G 구매','hot',s.gold<sale[1])+'</div>':''}<h3>전장 버프　<small>구매 즉시 원정 내내 적용 · ★ 관문 한정 상품 · 특가 -2 G${lateDiscount(s)?' · 후반 지원 -'+lateDiscount(s)+' G (최소 3)':''}</small></h3>
 ${stock ? '<div class="expCards">' + stock + '</div>' : '<p>모든 전장 버프를 구매했습니다.</p>'}
 <h3>적용 중　${s.fieldBuffs.length}개</h3><div class="expLedger purchasedBuffs">${buffRows()}</div></div>${row(btn('back', '돌아가기', 'hot'))}`,
  )
}
function settings() {
  modal(
    '설정 · 마계 방어전',
    ` ${row(btn('sound', '소리 ' + (opt.sound ? '켜짐' : '꺼짐')), btn('speed', '전투 ×' + opt.speed), btn('effects', '소환·진화 연출 ' + (opt.fx ? '켜짐' : '꺼짐')), btn('toggleAuto', '연속 소환 ' + (opt.auto ? '켜짐' : '꺼짐')))}
 ${row(btn('marchFast','31R부터 빠른 진행 '+(opt.marchFast===false?'꺼짐':'켜짐'),'tool'))}
 <p>일반전 기본 2배속 · 일반전 승리 결과 자동 넘김 · 일반 주사위 연출 단축. 관문과 선택 보상은 직접 확인합니다.</p>
 <p>권능 100%에서 ‘권능까지 스킵’은 첫 위기에 멈춥니다. ‘바로 스킵’은 승리할 때 권능 선택을 건너뜁니다. 위기가 없으면 둘 다 결과로 넘어갑니다.</p>
 <div class="soundLevels">${[
   ['music', '배경 음악'],
   ['sfx', '효과음'],
 ]
   .map(
     ([key, name]) =>
       `<label>${name}<input type="range" min="0" max="100" step="1" value="${opt[key]}" data-channel="${key}" ${opt.sound ? '' : 'disabled'}><output>${opt[key]}%</output></label>`,
   )
   .join('')}</div>
${row(btn('automation','빠른 강화 설정','tool',!R.idle(s)||!!played||rolling),btn('tips','조작·배치 안내 '+(opt.tips?'켜짐':'꺼짐'),'tool'))}
 <details class="combatGuide"><summary>3가지 기본 조작</summary><div class="notice"><span class="pcHelp">① M · 주사위에서 소환, 빈 자리에 끌어 영입<br>② 아군 위에 놓아 강화, ◆에 놓아 새 각인 전수. 동일 각인 자동 성장<br>③ F · 전투 시작 및 다음 웨이브</span><span class="tapHelp">① 굴리기로 병사 소환 · 위치 지정으로 영입<br>② 강화 · 전수에서 대상을 선택하고 확정<br>③ 배치에서 병사와 목적지를 차례로 탭</span></div></details>
<details class="combatGuide"><summary>소환 · 성장 · 전투 보상 안내</summary>
 <div class="notice">한 번에 행동력 1을 사용합니다. 꽝이 나오면 소환 확률이 올라갑니다. 같은 병사나 보석이 세 개 이상 모이면 병사나 유물을 얻습니다.</div></details>
 <p>출전 한도 ${s.level}명　·　군단 훈련 ${R.trainingRank(s)}단계　·　강화 +${R.trainingRate(s)}%</p><p>노드 N　·　소환 M　·　상점 S　·　도감 B　·　다음/전투 시작 F　·　닫기 Esc　·　일시 정지 Space　·　배속 1 / 2 / 3</p>
 ${row(btn('exportSave','저장 사본 내보내기','tool'))}
 <p class="tiny">${nearQuota?'저장 공간 부족 가능성 · 사본을 보관하세요. ':''}${saveFail ? '자동 저장 실패 · 저장 권한을 확인하세요.' : '이 브라우저에 자동 저장됩니다.'}　v0.12.27 · 악마의 주사위</p>
 ${row(btn('restart', '새 게임'), btn('back', '돌아가기', 'hot'))}`,
  )
}
function restart() {
  modal(
    '새 게임',
    '<p>현재 진행을 종료하고 1라운드부터 시작합니다. 노드와 마석, 도감만 유지됩니다.</p>' +
      row(btn('fresh:0', '새 원정 시작', 'hot')),
    s.phase === 'end' ? restartEnd : close,
  )
}
let clock = 0,
  tick = 0,
  anim = 0
function pace(){return fastMarch()&&!clip.replay&&s.r%5!==0&&opt.speed===1&&!clip.manualPace?2:opt.speed}
function speed(requested) {
  opt.speed = requested ?? (played ? pace() : opt.speed) % 3 + 1
  if (played) clip.manualPace = true
  save()
  if (played) $('#playback [data-act=speed]').innerText = '×' + pace()
  else settings()
}
export function runTrial(state) {
  if (played) endBattle()
  deferredStudies.clear()
  s = state
  opt.speed = 1
  commit()
  battle()
}
let entry = 0
// Keep the boss bar mounted across playback ticks. Store primitives because
// the same combatant object may be updated in place.
let bossHud
function updateBoss(b) {
  const bar = $('#boss')
  if (bar.hidden !== !b) bar.hidden = !b
  if (!b) return
  if (bossHud?.name.parentNode !== bar) {
    bar.innerHTML = '<b></b><div><i></i><span></span></div>'
    bossHud = {name:bar.firstElementChild, fill:bar.querySelector('i'), label:bar.querySelector('span')}
  }
  const hud = bossHud
  if (hud.title !== b.title) {
    hud.title = b.title
    hud.name.textContent = '♛　' + b.title
  }
  const hp = Math.max(0,b.hp)
  const shield = b.shield ? '　◆ ' + Math.round(b.shield) : ''
  if (hud.hp === hp && hud.max === b.max && hud.shield === shield) return
  if (hud.hp !== hp || hud.max !== b.max)
    hud.fill.style.width = Math.min(100,100*hp/b.max) + '%'
  hud.label.textContent = hp.toLocaleString() + ' / ' + b.max.toLocaleString() + shield
  hud.hp = hp
  hud.max = b.max
  hud.shield = shield
}
function crownEffects() {
  return opt.fx && !matchMedia('(prefers-reduced-motion: reduce)').matches
}
let talk
function intro(boss) {
  const [, name, , threat, reply] = bosses[boss.champion]
  const troop = s.army[0]
  const answer = {
    5: '곡식 창고 앞은 저희가 지키겠습니다!',
    10: '여기서 물러설 순 없어요!',
    15: '주민들이 빠져나갔다! 이제 저 불을 끄자!',
    20: '마왕님, 마지막 한 사람까지 지키겠습니다!',
  }
  const line = $('#line')
  talk = {
    boss,
    index: 0,
    lines: [
      [name, face(boss), threat],
      ['마왕', ico('king', 86), reply],
      [troop.title, face(troop), answer[boss.champion] || '이웃들이 기다리고 있습니다. 함께 돌아갑시다!'],
    ],
  }
  $('#screen').classList.add('talking')

  updateBoss(boss)
  const accent = crownEffects()
  $('#boss').classList.toggle('crownArrival', accent)
  for (const e of formation(s).filter((a) => a.side)) {
    const el = addActor(e)
    place(el, ...coords(e.pos))
    if (accent && e.champion) {
      el.animate([
        {translate:'190px -14px',opacity:0},
        {translate:'-5px 0',opacity:1,offset:.72},
        {translate:'0px 0'},
      ], {duration:550,easing:'ease-out'})
    } else if (accent) el.animate([{ translate: '500px 0' }, { translate: '0px 0' }], 550)
  }
  for (const el of $$('header > :not(#stoneBank),footer,.side,#right,#field > :not(#line)')) el.inert = true
  line.hidden = false
  score('crown')
  sound('boss')
  speak()
}
function speak() {
  const [name, icon, text] = talk.lines[talk.index]
  const line = $('#line')
  line.innerHTML =
    btn(
      'talkNext',
      `<i>${icon}</i><span><b>${name}</b><span class="speech"></span></span><small>${talk.index + 1} / 3　${talk.index === 2 ? '전투 시작' : '다음'} ▸</small>`,
      'dialogue',
    ) + btn('skipTalk', '대화 건너뛰기 ▸▸', 'tool')
  line.querySelector('.speech').textContent = text
}
function talkNext() {
  if (!talk) return
  if (++talk.index === talk.lines.length) return finishTalk()
  speak()
}
function finishTalk() {
  if (!talk) return
  opt.seen = [...new Set([...(opt.seen || []), talk.boss.champion])]
  talk = null
  $('#boss').classList.remove('crownArrival')
  $('#line').hidden = true
  $('#line').replaceChildren()
  $('#screen').classList.remove('talking')
  for (const el of $$('header > :not(#stoneBank),footer,.side,#right,#field > :not(#line)')) el.inert = false
  paint()
  battle(true)
}
function prize(id) {
  const [name, desc, icon] =
    id === 'complete' ? ['1 행동력 환급', '일반 유물을 모아 마력 1을 돌려받았습니다.', 'gem'] : artifacts[id]
  return `<div class="prize"><i>${D.relics[id]?relicIcon(id):ico(icon,56)}</i><div><b>${id === 'complete' ? '수집 완료' : '유물 획득'}　${D.relics[id]?relicLabel(id):name}</b><span>${desc}</span></div></div>`
}
function showArtifact(id) {
  sound(id === 'complete' ? 'voucher' : 'relic')
  modal(
    '마왕군 소환',
    `<div class="treasure relicDraw">${prize(id)}<p>${id === 'complete' ? '' : '이번 원정에 적용됐습니다. 왼쪽 유물 목록에서 확인하세요.'}</p>${btn('claimArtifact', '확인', 'hot')}</div>`,
    null,
  )
}
function collect() {
  const icon = $('.prize img')
  const target = $$('.bagGrid .ledger').at(-1)
  if (!icon || !target || !opt.fx) return
  const a = icon.getBoundingClientRect(),
    b = target.getBoundingClientRect()
  const copy = icon.cloneNode()
  copy.style.cssText =
    'position:fixed;pointer-events:none;z-index:2000;left:' +
    a.left +
    'px;top:' +
    a.top +
    'px;width:' +
    a.width +
    'px;height:' +
    a.height +
    'px'
  document.body.append(copy)
  copy.animate(
    [
      { transform: 'none' },
      {
        transform:
          'translate(' +
          (b.left + b.width / 2 - a.left - a.width / 2) +
          'px,' +
          (b.top + b.height / 2 - a.top - a.height / 2) +
          'px) scale(.45)',
      },
    ],
    { duration: 440, easing: 'ease-in' },
  ).onfinish = () => {
    copy.remove()
    $$('.bagGrid .ledger')
      .at(-1)
      ?.animate([{ background: '#ffe89a' }, { background: '#3e3660' }], 500)
  }
}
// Replay keeps a single resolved event stream in memory, never settles it twice.
let lastFight
function replayBattle(moment = 0) {
  if (played || !lastFight || lastFight.stats !== s.history.at(-1)?.stats) return
  $('#screen').classList.remove('summary')
  summons.hidden = true
  summons.replaceChildren()
  playClip(lastFight, false, true, Math.max(0, moment - 40))
}
// Keep the confirmation tied to the displayed soldiers, even if N opens the node panel.
let shownStudies = []
function promptStudy() {
  const ready = studies().filter(needsStudyReminder)
  if (!ready.length) return false
  shownStudies = ready.map(u => [u.id, M.rank(u)])
  modal('전투 전 특화 · ' + ready.length + '명',
    '<p>미뤄도 숙련은 유지됩니다. 준비 화면의 ‘특화 가능’에서 언제든 선택할 수 있습니다.</p>' +
    '<div class="studyList">' + ready.map(u => summaryRow(u, M.stepName(u))).join('') + '</div>' +
    '<p>계속 미루면 위 특화만 다시 묻지 않습니다. 새 병사와 다음 단계는 알려드립니다.</p>' +
    row(btn('deferStudy', '이번만 미루고 전투', 'tool'), btn('snoozeStudy', '계속 미루고 전투'),
        btn('studyNow', '특화 선택', 'hot')), () => deferStudy())
  return true
}
function battle(afterIntro = false, defer = false) {
  if(s.diceMode)R.frontline(s)
  if (talk||s.dice) return
  if (played) return pause()
  if (s.phase !== 'prep') return
  resetTray()
  if (s.offer && !s.pending) return offers()
  if (!s.army.length) return toast('왼쪽 주사위에서 아군을 먼저 영입하세요.')
  if (s.pending && get(s.pending)?.lv !== 3) return evolution()
  if (!afterIntro && !defer && promptStudy()) return
  release()
  clearUnit()
  panel = -1
  save()
  const speaker = formation(s).find((a) => a.champion)
  if (speaker && !afterIntro) return intro(speaker)

  if (!R.beginBattle(s)) return
  if (!save()) {
    s.phase = 'prep'
    resources()
    return toast('저장 실패 · 저장 공간을 확인한 뒤 전투를 시작하세요')
  }
  lastFight = { initial: formation(s), ...R.resumeBattle(s) }
  playClip(lastFight, afterIntro, false)
}
// Full charge always offers both routes, without revealing the simulated outcome.
function canSkipToHand() {
  return !clip.replay && s.hand === 100 && !s.handDecision
}
function skipButtons() {
  if (clip.replay) return btn('skipBattle', '결과로 돌아가기', 'tool')
  if (!canSkipToHand()) return btn('skipBattle', '전투 스킵 ▸▸', 'tool')
  return btn('skipBattle', '바로 스킵<small>승리 시 권능 생략</small>', 'tool') +
    btn('skipToHand', '권능까지 스킵<small>첫 위기에서 정지</small>', 'tool')
}
function playClip(record, afterIntro, replay, seek = 0, manualPace = false) {
  arena.querySelector('.growthCall')?.remove()
  clip?.dispose?.()
  clip = {
    replay,
    manualPace,
    stop: 0,
    ...record,
  }
  $('#gateCost').replaceChildren()
  if (!clip.frames) return
  if (!replay) logFoes(clip.initial)
  played = true
  const screen = $('#screen')
  const continuing = screen.classList.contains('playing')
  screen.classList.add('playing')
  // Freeze the logical battlefield for the clip. Resizing/rotation only scales it.
  if (!continuing) {
    const view = viewportSize()
    const wide = view.width > view.height && view.width >= 640
    const width = phoneMode() ? (wide ? 1144 : 760) : arena.clientWidth
    const height = phoneMode() ? (wide ? 450 : 900) : arena.clientHeight
    screen.style.setProperty('--playWidth', width + 'px')
    screen.style.setProperty('--playHeight', height + 'px')
  }
  // The phone results sheet temporarily uses the arena as a full-width
  // container. Restore the board before measuring it for replay or a seek.
  if (phoneMode()) {
    document.documentElement.dataset.phase = 'play'
    mobileLayout()
  }
  paused = true
  tick = 0
  frame = null
  panels()
  tray.replaceChildren()
  syncSelection()
  for (const btn of $$('.gate,.library,header .tool:not(#stoneBank),#shop,.bagGrid button'))
    btn.disabled = true
  icons.forEach((b) => b.classList.add('fighting'))
  $('#hint').innerText = ''
  $('.round small').innerText = replay
    ? '전투 다시보기'
    : s.r % 10 === 0
      ? '영웅 결투'
      : s.r % 5 === 0
        ? '호위대 격파'
        : '전투 중'
  const boss = clip.initial.find((a) => a.champion)
  clip.sealOrder=boss?.seal
  if (clip.sealOrder?.length)
    clip.sealEnd=clip.events.find(e=>e.kind==='낙인 폭발' && e.a===boss.id)?.t ?? Infinity
  score(boss ? 'crown' : 'march')
  updateBoss(boss)
  if (boss && !afterIntro) sound('boss')
  $('#shop').after(go)
  // Restoring a pending choice starts from a disabled preparation button.
  go.disabled = false
  go.setAttribute('aria-label', '일시 정지')

  $('#shop').insertAdjacentHTML(
    'afterend',
    '<div class="row" id="playback"><small id="playTime"></small>' +
      btn('speed', '×' + pace(), 'tool', false, '전투 배속 · 숫자키 1 / 2 / 3') +
      skipButtons() +
      '</div>',
  )
  $('#shop').hidden = true
  clip.readout = combatView(clip, arena)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  clip.rigged = true
  clip.visual = timeline(clip, arena, actors, column, sound, seek, opt.fx && !reduced)
  choreograph(clip, actors, opt.fx && !reduced, reduced)
  tick = seek
  drawFrame(seek)
  clip.perform(seek)
  healthLayout(arena, actors)
  if (seek) {
    clip.readout(0, seek, pace(), new Map())
    clip.slow = 480
    clip.firstFall = clip.events.some((e) => e.t <= seek && e.kind === '사망' && icons.has(e.b))
    clip.visual(seek, seek, pace())
  }
  entry = afterIntro || seek ? 0 : boss ? 880 : 610
  if (!afterIntro && !seek)
    for (const e of clip.initial.filter((u) => u.side)) {
      const el = actors.get(e.id)
      el.animate([{ translate: clip.board.width - el.offsetLeft + 90 + 'px 0' }, { translate: '0px 0' }], {
        duration: boss ? 880 : 570,
        easing: 'cubic-bezier(.2,.56,.32,1)',
      })
    }
  pause()
}
function drawFrame(n) {
  if (played) {
    const clockLabel = $('#playTime'), time = (n / 20).toFixed(1) + '초'
    if (clockLabel.textContent !== time) clockLabel.textContent = time
  }
  const prev = frame
  frame = clip.frames[n]
  for (const a of frame.units)
    if (!actors.has(a.id)) {
      const extra = addActor(
        clip.initial.find((u) => u.id === a.id) || { ...a, title: a.side ? '지원병' : '잔영' },
      )
      if (a.title === '그림자 분신') {
        const owner = clip.initial.find((x) => x.id === a.owner)
        if (owner) {
          const img = extra.querySelector('img')
          img.dataset.skin = skin(owner)
          img.src = pixel(skin(owner))
          extra.classList.add('shadeCopy')
        }
      }
      extra.style.pointerEvents = 'none'
    }
  const live = new Map(frame.units.map((x) => [x.id, x]))
  if (!prev) {
    // Within the actor layer, nearer lanes cover farther lanes.
    const lanes=clip.frames[Math.min(n+24,clip.frames.length-1)].units
    for (const u of [...lanes].sort((a,b)=>a.py-b.py)) {
      const el=actors.get(u.id)
      if (el) arena.append(el)
    }
  }
  const upcoming = new Map(clip.frames[n+1]?.units.map(u=>[u.id,u]))
  const { width, height } = clip.board
  clip.steps = []
  clip.stepTick = n
  for (const [id, el] of actors) {
    const u = live.get(id)
    if (el.hidden !== !u) el.hidden = !u
    const icon = icons.get(id)
    if (icon) {
      icon.classList.toggle('out', !u)
      icon.style.setProperty('--hp', u ? (100 * u.hp) / u.max + '%' : '0%')
      if (icon.disabled !== !u) icon.disabled = !u
    }
    el.style.translate = u?.lift ? '0px '+(-u.lift)+'px' : ''
    if (!u) continue
    if (clip.sealOrder?.includes(id)) {
      const badge=el.querySelector('.sealLive')
      if (n>=clip.sealEnd) badge?.remove()
      else if (!badge) el.insertAdjacentHTML('beforeend',sealBadge(clip.sealOrder.indexOf(id),true))
    }
    place(el, (u.px / width) * 100, (u.py / height) * 100)
    const dest = upcoming.get(id)
    if (dest) {
      const dx = dest.px-u.px, dy = dest.py-u.py
      // Preserve actual jumps/teleports instead of sliding across the map.
      const distance = dx*dx + dy*dy
      if (distance > 0.0001 && distance < 120*120) clip.steps.push({el,dx,dy,lift:u.lift,nextLift:dest.lift})
    }
    el.style.setProperty('--shield', Math.min(100, (100 * u.shield) / u.max) + '%')
    el.style.zIndex = u.py > height * .685 ? '2' : '1'
    el.style.setProperty('--hp', (100 * u.hp) / u.max + '%')
    const status = el.querySelector('small')
    const symbol = u.curse
      ? '☠'
      : u.frozen
        ? '❄'
        : u.stun
          ? '✦'
          : u.root
            ? '⛓'
            : u.poison
              ? '☠'
              : u.shield
                ? '◆'
                : u.burning
                  ? '♨'
                  : ''
    if (status.textContent !== symbol) status.textContent = symbol
    el.classList.toggle('giant', !!u.giant)
  }
  const boss = clip.initial.find((x) => x.champion)
  if (boss) updateBoss(live.get(boss.id) || { ...boss, hp: 0 })
  if (!prev) return
  clip.visual(prev.t, n, pace())
  clip.readout(prev.t, n, opt.speed, actors)
  for (let t = prev.t + 1; t <= n; t++)
    for (const e of clip.log[t]) {
      if (e.kind === '사망' && icons.has(e.b) && !clip.firstFall) {
        clip.firstFall=true
        clip.slow=400
        sound('fall')
      }
      if (e.kind === '사망' && boss && e.b===boss.id) {
        sound('finish')
        clip.stop=Math.max(clip.stop,115)
        clip.slow=480
        if(opt.fx && !matchMedia('(prefers-reduced-motion: reduce)').matches)
          arena.animate([{translate:'0'},{translate:'5px -3px'},{translate:'-4px 1px'},{translate:'0'}],185)
      }
      if (e.kind === '범위' && e.targets?.length >= 3) clip.stop = Math.max(clip.stop, 32)
    }
}
function availableCrisis(){
 return canSkipToHand() && clip.crisis
}
function intervene(skip,restored=false){
 const c=availableCrisis()
 if(!c||document.querySelector('#handDialog'))return
 if(!paused)pause()
 entry=0
 tick=c.at
 if(frame!==clip.frames[tick])drawFrame(tick)
  clip.perform(tick)
  healthLayout(arena, actors)
 s.handWindow={skip,at:c.at}
 if(clip.manualPace && fastMarch() && opt.speed===1 && s.r%5!==0) s.handWindow.manualPace=true
 save()
 sound('bossWindup')
 promptHand(c,key=>{
  const windowState=s.handWindow,unlocked=s.handUnlocked
  if(!choose(s,c,key))return
  if(!save()){
   s.hand=100;delete s.handDecision;s.handWindow=windowState;s.handUnlocked=unlocked
   return
  }
  return ()=>{
   gauge(s)
   if(key==='hold'){
    if(skip)return endBattle()
    $('#playback [data-act=skipToHand]').remove()
    $('#playback [data-act=skipBattle]').textContent='전투 스킵 ▸▸'
    return pause()
   }
   lastFight={initial:formation(s),...R.resumeBattle(s)}
   $('#playback').remove()
   arena.querySelectorAll('.vfx,.float,.bolt').forEach(el=>el.remove())
   playClip(lastFight,true,false,c.at,clip.manualPace)
   if(studyImpact(selectedStudy(),key,c,sound,opt.fx,opt.speed,skip))return
   if(opt.fx){
    clip.stop=420
    audio?.silence()
    handImpact(key,c.casting&&key==='break',cue=>{audio?.pause(paused);sound(cue)})
   }
   else sound('bossImpact-quake')
  }
 },restored,skip,{
   study:selectedStudy(),
   portraits:(c.raiseIds||[]).map(get).filter(Boolean).map(u=>'<span title="'+unitLabel(u)+'">'+face(u)+'<span>'+u.title+'</span></span>').join('')
 })
}
function loop(now) {
  if (!played || paused) return
  const dt = clock ? Math.min(now - clock, 180) : 0
  clock = now
  if (entry > 0) {
    entry -= dt
    clip.perform(0,0,Math.max(0,entry))
    healthLayout(arena, actors)
    anim = requestAnimationFrame(loop)
    return
  }
  if (clip.stop > 0) {
    healthLayout(arena, actors)
    clip.stop -= dt
    anim = requestAnimationFrame(loop)
    return
  }
  const slowed = clip.slow > 0
  if (slowed) clip.slow -= dt
  tick += dt * pace() * (slowed ? 0.65 : 1) / 50
  const crisis=availableCrisis()
  if(crisis&&tick>=crisis.at)return intervene(false)
  const n = Math.min(Math.floor(tick), clip.frames.length - 1)
  if (frame !== clip.frames[n]) drawFrame(n)
  const fraction=clip.stop>0 || n===clip.frames.length-1 ? 0 : tick-n
  if (n < clip.frames.length - 1) clip.glide(fraction)
  clip.perform(n,fraction)
  healthLayout(arena, actors)
  if (n === clip.frames.length - 1 && clip.stop <= 0) {
    if (tick - n > 8) return endBattle()
    clip.visual(n, Math.floor(tick), pace())
  }
  anim = requestAnimationFrame(loop)
}
function pause() {
  paused = !paused
  audio?.pause(paused)
  go.setAttribute('aria-label', paused ? '전투 재개' : '일시 정지')
  go.innerHTML = paused ? '▶　전투 재개' : 'Ⅱ　일시 정지'
  clock = 0
  cancelAnimationFrame(anim)
  for (const fx of arena.getAnimations({ subtree: true })) paused ? fx.pause() : fx.play()
  if (!paused) {
    clearUnit()
    anim = requestAnimationFrame(loop)
  }
}
function endBattle() {
  if (!played||document.querySelector('#handDialog')) return
  if(!clip.win&&availableCrisis())return intervene(true)
  clip.dispose?.()
  document.querySelector('.handImpact')?.remove()
  cancelAnimationFrame(anim)
  $$('.vfx,.float,.bolt').forEach((x) => x.remove())
  clearUnit()
  if (!clip.replay) {
    R.settle(s, clip)
    save()
  }
  played = false
  paused = false
  $('#screen').classList.remove('playing')
  $('#screen').style.removeProperty('--playWidth')
  $('#screen').style.removeProperty('--playHeight')
  $('#playback').remove()
  $('#boss').hidden = $('#line').hidden = true
  arena.append(go)
  audio?.pause(false)
  score('haven')
  sound(clip.win ? 'win' : 'loss')
  $('#shop').hidden = false
  for (const b of $$('.gate,.library,header .tool:not(#stoneBank),#shop')) b.disabled = false
  paint()
  const record=s.history.at(-1)
  if(fastMarch()&&!clip.replay&&clip.win&&s.r%5!==0&&s.phase==='result'&&!record.draft&&!record.story&&!record.artifact&&!record.hand&&!s.pending){
    const wave=s.r
    next()
    if(s.r!==wave){
      toast(wave+'R 승리 · +2 G · 행동력 +2')
      return
    }
  }
  results(0)
  // Only a newly settled win qualifies. Replays, tabs and reloads rebuild plain results.
  if (!clip.replay && record?.win && clip.initial.some(u=>u.champion) && crownEffects())
    $('#results').classList.add('crownVictory')
  if (!clip.replay && s.history.at(-1).artifact) sound('prize')
}
function resultName(u) {
  return '<span class="resultName">'+named(u)+'</span>'
}
function recap() {
  const b = s.history.at(-1)
  const { allies, handDamage, unsplit } = contributions(b)
  const dealt = allies.reduce((sum, x) => sum + x.damage, 0)
  const first = allies.filter((x) => x.down != null).sort((a, b) => a.down - b.down)[0]
  const tally = (table, lookup = {}) =>
    Object.entries(table || {})
      .map(([k, n]) => (lookup[k]?.[0] || k) + ' ×' + n)
      .join('　') || '—'
  const leader = (key) => allies.reduce((a, x) => (x[key] > a[key] ? x : a))
  const honors = [
    ['damage', '공격'],
    ['absorbed', '보호막 흡수'],
    ['shared', '대신 받음'],
    ['heal', '회복'],
  ]
    .map(([key, name]) => {
      if (unsplit && key === 'damage') return ''
      const x = leader(key)
      return x[key] ? '<span>' + name + '　' + named(get(x.id)) + '</span>' : ''
    })
    .join('')
  const rows = allies
    .map(
      (
        x,
      ) => `<tr><th>${named(get(x.id))}</th>${['damage', 'taken', 'stopped', 'absorbed', 'shared', 'heal'].map((k) => '<td>' + (x[k] ?? '—') + '</td>').join('')}</tr>
 <tr><td colspan="7">기술　${tally(x.skills)}　 ·　각인　${tally(x.marks)}</td></tr>`,
    )
    .join('')
  modal(
    '전투 상세　·　' + b.r + ' 웨이브',
    `<div class="recap"><div class="honors">${honors}</div><p>${first ? '첫 전사　' + named(get(first.id)) + ' · ' + first.down + '초' : '전사자 없음'}　 |　 유물　${tally(b.relics, artifacts)}</p>
 ${handDamage ? `<div class="damageTotal">병사 피해 ${dealt.toLocaleString('ko-KR')}${handLine(handDamage, false, b)}<b>총 피해 ${(dealt + handDamage).toLocaleString('ko-KR')}</b></div>` : handLine(0, unsplit, b)}
 <table><thead><tr><th>병사</th><th>피해</th><th>받음</th><th>경감</th><th>보호막</th><th>대신 받음</th><th>회복</th></tr></thead><tbody>${rows}</tbody></table>
 <small>경감은 방어와 무효화로 막은 추정량입니다. 보호막은 흡수량, 회복은 실제 회복량입니다. 각인은 조건부 발동만 집계합니다.</small></div>`,
  )
}
function results(tab) {
  $('#screen').classList.add('summary')
  for (const e of $$('.gate,.library,#settings,#shop,.bagGrid button')) e.disabled = true
  const b = s.history.at(-1)
  const key = ['damage', 'taken', 'heal'][tab] || 'damage'
  const { allies, handDamage, unsplit } = contributions(b)
  const winners = allies.slice()
    .sort((a, b) => b[key] - a[key])
    .slice(0, 3)
  summons.hidden = false
  const h = b.highlights
  const mvp = allies
    .flatMap((x) =>
      [
        ['공격', x.damage],
        ['수호', 1.4 * ((x.stopped || 0) + (x.absorbed || 0) + (x.shared || 0) + x.taken * 0.3)],
        ['치유', x.heal * 2.5],
      ].map(([role, score]) => ({ role, score, id: x.id })),
    )
    .sort((a, b) => b.score - a.score)[0]
  const detail = tab === 3 && h
  const note = !unsplit && mvp?.score > 0 ? '<div class="heroLine">'+mvp.role+' MVP　'+named(get(mvp.id))+'</div>' : ''
  // Each EXP award is at most 100. A remainder below the award crossed a level.
  const leveled = s.army.filter((u) => u.lv < 3 && u.xp < b.xp)
  const wave =
    R.modeOf(s).name + '　' + R.stageNo(s) + '지역 ' + R.waveNo(s) + ' / ' + R.modeOf(s).size + ' 웨이브'
  const rewards = [
    `<span>${ico('gem', 23)} +${b.mp} 행동력 · +${b.gold||0} G</span>`,
    b.stones ? `<span class="stoneGain">${ico('stone', 22)} 마석 +${b.stones ?? 0}</span>` : '',
    b.xp ? `<span>1~2성 +${b.xp} EXP</span>` : '',
    b.experience ? `<span>3성 숙련 +${b.experience}</span>` : '',
  ].join('')
  const remaining = h?.remaining
  const breakdown = detail
    ? h.rows
        .map((x) => {
          const u = get(x.id)
          const feats = personalFeats(x, allies.find(stat => stat.id === x.id), unsplit)
          return `<div class="contribution">${face(u)}<div>${named(u)} ${stars(u)}<small class="featMarks">${markNames(u)}</small><small>${feats.join(' · ')}</small>${x.synergies.length ? '<small>' + x.synergies.join(' · ') + '</small>' : ''}</div></div>`
        })
        .join('')
    : ''
  summons.innerHTML = `<div id="results" class="${b.win ? 'victory' : 'defeat'}">
 <div class="resultHeading"><h2>${b.win ? (R.stageEnd(s) ? R.stageNo(s) + '지역 돌파' : '승리') : '패배'}</h2>${lastFight?.stats === b.stats ? btn('replayBattle', '↻ 다시보기', 'tool') : ''}<strong>${wave}</strong></div>
 ${leveled.length ? `<div class="levelGains" aria-label="전투 레벨 상승">LV ↑ ${leveled.map((u) => `<span title="${unitLabel(u)}">${face(u)}${u.abs}${R.ready(u) ? ' 진화' : ''}</span>`).join('')}</div>` : ''}
 <div class="rewardStrip">${rewards}</div>
 ${b.handOpened?'<div class="studyOpen">권능 연구 개방 · 군단 노드(N) · '+studyWindow()+'</div>':''}
 ${!b.win&&s.r===R.limit(s)?'<div class="studyOpen">최종전 패배로 원정이 종료됩니다.</div>':''}
 ${b.artifact && !s.artifacts.includes(b.artifact) && !s.incoming ? '<p class="lootNote">'+D.relics[b.artifact][0]+' 판매 +'+D.value(b.artifact)+' G</p>' : b.artifact ? prize(b.artifact) : b.loot === 'complete' ? '<p class="lootNote">모든 유물 수집 완료</p>' : ''}
 ${remaining && !b.win ? `<p class="remaining">${remaining.title} 잔여 체력 ${remaining.hp} / ${remaining.max}</p>` : ''}
 ${!b.win && b.openingReport?.damage ? '<div class="openingSummary" role="status">첫 기술 '+b.openingReport.name+' · '+b.openingReport.hit+'명 체력 피해 '+b.openingReport.damage+'</div>' : ''}
 ${!b.win && b.raidReport ? '<div class="sealSummary" role="status">'+raidSummary(b.raidReport)+'</div>':''}
 ${!b.win && b.sealReport ? '<div class="sealSummary" role="status">' + ('낙인 '+b.sealReport.targets+'명 · 피해 '+b.sealReport.damage) + '</div>' : ''}
 ${!detail ? note : ''}
 ${handLine(handDamage, unsplit, b)}
 ${row(...['가한 피해', '받은 피해', '회복량', ...(h ? ['활약상'] : [])].map((x, i) => btn('results:' + i, x, i === tab ? 'hot' : '')), btn('recap', '전투 상세', 'tool'))}
 ${detail ? '<div class="breakdown">' + breakdown + '</div>' : winners.map((x, i) => '<div class="unit">' + (i + 1) + face(get(x.id)) + resultName(get(x.id)) + '<b>' + x[key].toLocaleString() + '</b></div>').join('')}
 ${btn('next', b.draft ? '유물 선택　›' : b.story ? '마계 소식　›' : s.phase === 'end' ? '원정 결과' : R.stageEnd(s) ? '다음 지역으로　›' : '다음 라운드　›', 'action go')}</div>${detail?criticalEvents(b):''}`
}
function raidSummary(report){
  const name=get(report.target)?.title||'후열'
  if(report.landed) return name+'  급습 피격'
  if(report.blocked) return name+' 보호 · 호위 '+report.blocked+'회 성공'
  return '급습 없이 교전 종료'
}
function decision(b) {
  if (b.draft)
    return modal(
      '승리 보상 · 유물 하나 선택',
      `<p>${b.stones?'마석은 이미 지급됐습니다.':''} ${s.phase === 'end' ? '마지막 유물은 원정 기록에 남고 다음 원정에는 이월되지 않습니다.' : '선택한 유물은 이번 원정에 즉시 적용됩니다.'}</p><div class="expCards">${b.draft
        .map((id, i) => {
          const [name, desc, icon] = artifacts[id]
          return `<button class="boon" data-act="relicPick:${i}">${D.relics[id]?relicIcon(id):ico(icon,64)}${relicLabel(id)}<span>${desc}</span><b>${s.artifacts.includes(id)?'중복 판매 +'+D.value(id)+' G':'선택'}</b></button>`
        })
        .join('')}</div>`,
    )
  const [title, text, ...opts] = R.describeStory(s)
  modal(
    '지역 이벤트 · '+title,
    `<p>지역 3~4번째 전투 승리 시 한 번 등장합니다. 보상 하나를 선택하세요.</p><p>“${text}”</p><div class="expCards storyChoice">${[0, 1].map((i) => `<button class="boon" data-act="response:${i}">${ico(i ? 'helm' : 'heart', 50)}<strong>${opts[i * 2]}</strong><span>${opts[i * 2 + 1]}</span></button>`).join('')}</div>`,
  )
}
function next() {
  const result = s.history.at(-1)
  if (result?.draft || result?.story) return decision(result)
  if (s.phase === 'end') return restartEnd()
  if (s.history.at(-1)?.artifact) collect()
  if (R.next(s)) {
    if(s.diceMode)R.frontline(s)
    panel = -1
    commit()
    if (promptPractice()) return
    if (R.waveNo(s) === 1) toast(R.stageNo(s) + '지역 진입 · 군단과 유물, 전장 버프, 행동력을 이어갑니다')

  }
}
function restartEnd() {
  if (s.history.at(-1)?.draft) return results(0)
  const clear = s.r === R.limit(s) && s.history.at(-1).win
  sheet(
    clear ? R.modeOf(s).name + ' ' + R.limit(s) + '웨이브 클리어' : '원정 종료',
    `<p>${clear ? '인간 왕국의 대장군을 물리치고 마계를 지켰습니다.' : s.r + '라운드 · ' + (s.r % 5 === 0 ? '생존 관문에서 패배했습니다.' : '남은 생명이 없습니다.')}</p>
 <h3 class="stoneGain">${ico('stone', 26)} 마석 ${s.stones}개 · 이번 원정 +${s.history.reduce((n, h) => n + (h.stones || 0), 0)}</h3>
 <p>출전 한도 ${s.level}명 · 군단 훈련 ${R.trainingRank(s)}단계</p>
 ${btn('stoneGuide', '군단 훈련 · 서약 · 권능 연구 열기', 'tool')}
 ${row(btn('fresh:0', '다시 시작', 'hot'), btn('difficulty', '난이도 선택'))}`,
    null,
  )
}
const modeKeys = Object.keys(R.modes)
function difficulty() {
  if (played || rolling || s.phase === 'result') return
  modal(
    '난이도 선택',
    `<p>세 스테이지를 한 군단으로 돌파하세요. 지역을 넘어가도 생명, 행동력, 골드, 성장과 전장 버프가 유지됩니다.</p><p>쉬움에서 소환과 진화를, 보통에서 조합과 배치를 익히세요. 본편인 어려움은 현재 미개발 상태로 정식 출시 때 열립니다.</p>
    <div class="march">${modeKeys
      .map((key, i) => {
        const { name, size } = R.modes[key]
        if(key==='hard')return btn('lockedHard','<b>어려움 · 본편</b><span>미개발</span><strong>정식 출시 때 개방</strong>','tool lockedHard',true)
        return btn(
          'chooseMode:' + i,
          `<b>${name} · ${['입문','훈련','본편'][i]}</b><span>${size}웨이브 × 3지역</span><strong>총 ${size * 3}웨이브</strong>`,
          key === s.mode ? 'hot' : 'tool',
        )
      })
      .join('')}</div>
    <p>현재 원정　${R.modeOf(s).name} · ${s.r} / ${R.limit(s)} 웨이브</p>
    <small>새 원정을 시작하면 노드와 마석, 도감만 남습니다.</small>`,
  )
}
function chooseMode(i) {
  if(modeKeys[i]==='hard')return difficulty()
  const { name, size } = R.modes[modeKeys[i]]
  modal(
    name + ' · ' + size * 3 + '웨이브',
    `<p>지금 원정을 종료하고 1지역부터 시작할까요?</p>
    <p>군단과 각인, 전장 버프, 유물, 행동력과 골드가 초기화됩니다. 노드와 마석, 도감은 유지됩니다.</p>
    ${row(btn('difficulty', '돌아가기'), btn('fresh:0:' + i, '새 원정 시작', 'hot'))}`,
    difficulty,
  )
}
function finishFeed(id, donor, inherit, repeatId) {
  const old = { ...get(id) }
  const from = get(id) && stats(old)
  const a = R.feed(s, id, donor, inherit)
  if (!a) return
  afterPick(a, a.title + ' · ' + level(a) + '　경험치 전달 완료', repeatId)
  if (!s.pending && !rolling) showGrowth(old, a, 'train', from)
}
const actions = {
  takeDice,
  pinSelect(mode){
    if(D.pinReady(s))modal('고정할 주사위 선택','<div class="diceGrid">'+diceTiles(s.dice.faces,true,'pinApply:'+mode)+'</div><p>'+(mode?'같은 줄의 나머지 두 개만 다시 굴립니다 · ⚡1':'다른 다섯 개를 다시 굴립니다 · 무료')+'</p>',diceChoice)
  },
  pinApply(mode,i){if(D.pinRoll(s,i,!!mode)){close();save();rollDice()}},
  wildSelect(){
    const targets=D.wildOptions(s)
    if(!targets.length)return
    modal('보석 하나 변환',row(...targets.map(face=>{
      const copy=structuredClone(s);D.convertGem(copy,face)
      const result=D.evaluate(copy)
      return btn('wildApply:'+face,D.names[face]+' · '+result.pattern.split('').join('+'))
    })),diceChoice)
  },
  wildApply(face){if(D.convertGem(s,face)){close();save();rollDice()}},
  shake(i){if(D.reroll(s,i)){close();save();rollDice()}},
  chooseFate(){
    if(D.fateReady(s))modal('바꿀 주사위 선택','<div class="diceGrid">'+diceTiles(s.dice.faces,true,'fateIndex')+'</div>',diceChoice)
  },
  fateIndex(i){
    if(D.fateReady(s))modal('원하는 문양 선택','<div class="diceGrid">'+diceTiles([0,1,2,3,4,5],true,'setFate:'+i)+'</div>',diceChoice)
  },
  setFate(i,f){if(D.setFace(s,i,f)){close();save();rollDice()}},
  sellAsk(i){
    const id=s.artifacts[i]
    if(!R.idle(s)||!id)return
    modal('장착 유물 판매','<p>'+relicLabel(id)+' · 이번 원정에서 효과가 사라집니다.</p>'+row(btn('ledger','취소'),btn('sellNow:'+i,'판매 +'+D.value(id)+' G','hot')),ledger)
  },
  sellNow(i){
    if(!R.idle(s)||!s.artifacts[i])return
    const [id]=s.artifacts.splice(i,1)
    s.gold+=D.value(id)
    save();resources();ledger()
  },
  swapRelic(index){
    if(!D.resolve(s,index))return
    close();save();resources()
    if(s.phase==='prep')paint()
    else results(0)
    toast(index<0?'새 유물 판매 완료':'유물 교체 완료')
  },
  buyDice(){if(D.buy(s)){save();resources();sound('relic');if(s.incoming)chooseSlot();else shop()}},

  offerSkills() {
    const u=s.offer?.[0]
    if (!u || rolling) return
    modal(u.title+' · 보유 스킬',guide(stats(u)).map(({name,period,effect})=>
      `<p><b>${name}</b>${period?' · 재사용까지 기본 공격 '+period+'회':''}<br>${effect}</p>`).join('')+nextSkill(u))
  },
  pickFeed,
  studyNow() {
    close()
    studyMenu(shownStudies[0][0])
  },
  deferStudy() {
    deferStudy(true)
  },
  snoozeStudy() {
    for (const [id, rank] of shownStudies) deferredStudies.set(id, rank)
    deferStudy(true)
  },
  remindStudy() {
    if (!deferredStudies.delete(studyId)) return
    save()
    refreshStudyControls()
    studyMenu(studyId)
  },
  automation,
  tips(){opt.tips=!opt.tips;save();paint();settings()},
  chain() {
    opt.auto = !opt.auto
    save()
    automation()
  },
  autoGrades(i) {
    switchRule('autoGrades', i)
  },
  watch(i) {
    switchRule('watch', i)
  },
  relicPick(i) {
    delete s.soldRelic
    if (R.chooseRelic(s, i)) {
      save()
      close()
      resources()
      results(0)
      if(s.incoming)return chooseSlot()
      if(s.soldRelic)toast('중복 판매 +'+D.value(s.soldRelic)+' G')
      sound('relic')
    }
  },
  response(i) {
    if (R.answer(s, i)) {
      save()
      close()
      next()
    }
  },
  difficulty,
  chooseMode,
  back: () => back?.(),
  clear: clearUnit,
  unit,
  enemy,
  combo,
  panel: panels,
  grow,
  library,
  entry: (id) => library(0, get(id).g),
  lock(id) {
    if (R.setLock(s, id)) {
      paint()
      save()
      unit(id)
    }
  },


  join(i) {
    const a = R.recruit(s, i)
    if (a) afterPick(a, a.title + ' 영입')
  },
  targetDraw() {
    resetTray()
    summon()
  },
  openHeld() {
    actions.reserve()
  },
  reserve() {
    if (rolling || played || talk || carrying || sideBack || s.pending) return
    const previous = s.held
    const active = s.offer?.[0]
    if (!R.reserve(s)) return
    commit()
    if (opt.fx && !rolling) sound('charge')
    if (active && !previous) toast(active.title + ' 보관 · 이번 원정 중 무료로 꺼내기')
  },
  routeJoin() {
    actions.join(0)
  },
  directSwap(id) {
    if (!s.offer || !R.fodder(get(id)) || swapping) return
    transfer(0, id)
    reviewSwap(id)
  },
  pass() {
    sheet(
      '후보 귀환',
      '<p>소환한 병사가 마계로 돌아갑니다. 사용한 행동력은 돌려받지 못합니다.</p>' +
        row(btn('cancelSheet', '취소'), btn('discard', '귀환', 'hot')),
      () => offers(),
    )
  },
  discard() {
    R.dismissOffer(s)
    commit()
  },
  replace: swap,
  swapTarget: reviewSwap,
  transfer,
  cancelSheet: () => sideBack?.(),
  confirm: confirmFeed,
  swap(i, id, target) {
    if (review?.oldId !== id || review.target !== target) return
    restoreSwap()
    afterPick(R.replace(s, i, id, target), '교체 및 경험치 전달 완료')
  },

  trainNext(id, b) {
    if (review && !review.oldId && canRepeat(review.b, R.estimate(s, id, b, review.inherit)))
      actions.train(id, b, id)
  },
  train(id, b, repeatId) {
    if (!review || review.oldId || review.a.id !== id || review.b.id !== b) return
    finishFeed(id, b, review.inherit, repeatId)
  },
  evolve(i) {
    s.stopChain = true
    if (studyId && $('.schoolPanel') && M.ready(s, get(studyId))) s.pending = studyId
    const isStudy = get(s.pending)?.lv === 3
    const previous = { ...get(s.pending) }
    const from = stats(previous)
    studyId = 0
    const before = skin(get(s.pending)),
      a = R.evolve(s, i)
    if (!a) return

    commit()
    const actor = actors.get(a.id),
      img = actor.querySelector('img'),
      final = a.lv === 3
    const finish = () => {
      $('#screen').inert = false

      if (promptPractice()) return

      if (s.pending) afterPick(a, a.title + ' ' + a.lv + '성 진화')
    }
    const reveal = (animate) => {
      if(final&&!isStudy)acclaim('★ ★ ★   최종 진화',a.title,'#ffcf5c')
      showGrowth(previous, a, isStudy ? 'study' : 'evolve',from)
      if (!isStudy) {
        const gained=promotionSkills(previous,a).replace('<br>','　')
        const banner=arena.querySelector('.growthCall')
        if (banner && gained.length) banner.insertAdjacentHTML('beforeend','<div class="learnedSkill">'+gained+'</div>')
        if (animate){
          const burst=document.createElement('i')
          burst.className='jobBurst'
          actor.append(burst)
          burst.onanimationend=()=>burst.remove()
        }
      }
      sound(
        isStudy && M.rank(a) === 3
          ? 'crown-' + M.school(a)
          : isStudy
            ? 'study'
            : final
              ? 'evolve3'
              : 'evolve2',
      )
    }
    if (!opt.fx || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reveal(false)
      return finish()
    }
    sound('rise')
    actor.classList.add('rise', 'changing')
    img.src = pixel(before)
    $('#screen').inert = true
    actor.insertAdjacentHTML('beforeend', '<i class="ascend"></i>')
    img.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(4)' }, { filter: 'brightness(1)' }], 550)
    for (let i = 0; i < (final ? 16 : 9); i++) {
      const mote = document.createElement('i'),
        ang = i * 2.4
      mote.className = 'mote'
      actor.append(mote)
      mote.animate(
        [
          { transform: 'translate(' + Math.cos(ang) * 86 + 'px,' + Math.sin(ang) * 86 + 'px)' },
          { transform: 'none' },
        ],
        300,
      ).onfinish = () => mote.remove()
    }
    setTimeout(() => {
      actor.classList.remove('changing')
      img.dataset.skin = skin(a)
      delete img.dataset.pose
      img.src = pixel(skin(a))
      reveal(true)
      actor.insertAdjacentHTML(
        'beforeend',
        '<i class="shock"></i><b class="newJob">' +
          (isStudy
            ? (M.rank(a) === 3 ? '각성 · ' : '특화 · ') + M.learned(a).at(-1)[0]
            : a.title + ' ' + stars(a)) +
          '</b>',
      )
      actor.querySelector('.shock').animate(
        [
          { scale: '.3', opacity: 1 },
          { scale: final ? '3' : '1.9', opacity: 0 },
        ],
        440,
      )
      setTimeout(() => actor.querySelectorAll('.ascend,.newJob,.shock').forEach((e) => e.remove()), 1600)
    }, 305)
    setTimeout(finish, 795)
  },
  buffInfo,
  ledger,

  talkNext,
  skipTalk: finishTalk,

  claimArtifact() {
    if (s.lastItem !== 'complete') collect()
    close()
  },
  equip(i) {
    if (R.equip(s, i)) {
      resources()
      save()
      sound(1)
      shop()
      toast(fieldBuffs[s.shop[i]][0] + ' 등록 · 이번 원정 끝까지')
    }
  },
  toggleAuto() {
    opt.auto = !opt.auto
    save()
    settings()
  },
  sound() {
    opt.sound = !opt.sound
    unlockMusic()
    audio?.sync()
    save()
    sound(1)
    settings()
  },
  speed,
  marchFast(){opt.marchFast=opt.marchFast===false;save();settings()},
  effects() {
    opt.fx = !opt.fx
    save()
    settings()
  },
  restart,
  exportSave(){
    try{
      const entries=Object.keys(localStorage).filter(k=>k.startsWith('demon-lord-')).map(k=>[k,localStorage.getItem(k)])
      if(!entries.length)return toast('저장 사본이 없습니다.')
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify(Object.fromEntries(entries))],{type:'application/json'}))
      a.download='demon-lord-'+Date.now()+'.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    }catch{toast('저장소 접근 불가')}
  },
  stoneGuide,
  studyGroup(i){studyGroup=i;stoneGuide('studyGroup:'+i)},
  equipStudy(i){
    const n=handStudies[i],prior=s.handResearch
    if(!played&&n&&nodeChange(x=>equipStudy(x,prior===n.key?null:n.key))){
      updateBank()
      stoneGuide('equipStudy:'+i)
    }
  },
  nodeTab(i){realmTab=i;stoneGuide('nodeTab:'+i)},
  pickPact(i){selectedPact=i;stoneGuide('pickPact:'+i)},
  equipPact(i){if(!played&&nodeChange(x=>R.setPact(x,i))){refreshOffer=true;updateBank();stoneGuide('pickPact:'+i)}},
  inspectNode(i) {
    selectedNode=i
    for (const node of nodePane.querySelectorAll('.talent'))
      node.setAttribute('aria-pressed',String(node.dataset.act==='inspectNode:'+i))
    nodePane.querySelector('.realmDetail').outerHTML=nodeDetail()
    if(phoneMode())nodePane.querySelector('.realmDetail').scrollIntoView({block:'nearest'})
  },
  refundNodes() {
    if (s.phase !== 'end') return
    const n = R.allNodes.filter((n) => R.has(s, n.id)).reduce((sum, n) => sum + n.cost, 0)
    nodePane.innerHTML =
      '<h2>노드를 모두 초기화할까요?</h2><p>마석 ' +
      n +
      '개를 돌려받습니다. 다음 원정은 출전 8칸으로 시작합니다.</p>' +
      row(btn('stoneGuide', '취소', 'tool'), btn('resetNodes', '초기화 확정', 'hot'))
    nodePane.querySelector('[data-act=stoneGuide]').focus()
  },
  resetNodes() {
    if (nodeChange(R.resetNodes)) {
      updateBank()
      restartEnd()
      stoneGuide()
    }
  },
  quick(id) {
    if (!R.idle(s)) return
    if (s.quick === id) delete s.quick
    else s.quick = id
    commit()
    toast(s.quick ? '지정 완료 · 빠른 강화 버튼 사용' : '빠른 강화 해제')
  },
  closeNodes() {
    nodePane.close()
  },
  learn(i) {
    if (!nodeChange(x=>R.learn(x,i))) return
    if (R.allNodes[i].id === 'manual' && s.phase === 'prep' && !s.offer && !played) {
      refreshStudyControls()
      if ($('.studyList')) promptStudy()
      else if ($('.schoolPanel')) studyMenu(studyId)
    }
    updateBank()
    updatePopulation()
    sound(1)
    if (nodePane.open) {
      refreshOffer = true
      stoneGuide(realmTab===2?'studyGroup:'+studyGroup:realmTab===1 ? 'pickPact:' + selectedPact : 'inspectNode:' + selectedNode)
      if (s.phase === 'end') restartEnd()
      const learned=handStudies.find(n=>n.id===R.allNodes[i].id)
      if(learned?.rank===4)showStudyUnlock(learned,sound,opt.fx)
    } else restartEnd()
  },
  fresh(trait, i) {
    if(modeKeys[i]==='hard')return difficulty()
    deferredStudies.clear()
    s = diceRun(seed(), s, trait, modeKeys[i])
    panel = -1
    commit()
  },
  studyMenu,
  trialPaths,
  replayBattle,
  skipToHand() {
    if (!played || !canSkipToHand() || $('#handDialog')) return
    if (availableCrisis()) return intervene(true)
    endBattle()
  },
  skipBattle: endBattle,
  recap,
  results,
  next,
}
document.addEventListener('click', (e) => {
  if (carrying && e.target.closest('.compareRow')) return
  if (e.target === veil) return back?.()
  const b = e.target.closest('button[data-act]')
  if (!b || b.disabled || !b.isConnected || (veil.className && !veil.contains(b) && !nodePane.contains(b)))
    return
  const [k, ...args] = b.dataset.act.split(':')
  actions[k](...args.map(Number))
})
const diceGate=$('.gate')
function ignoreShortcut(e) {
  return e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.isComposing ||
    e.keyCode === 229 || e.target.isContentEditable ||
    (e.key !== 'Escape' && e.target.matches?.('input, textarea, select'))
}
function canChargeWithSpace() {
  return !played && !talk && !veil.className && !$('dialog[open]') && !$('#screen').inert &&
    !sideBack && !drag && !carrying && s.phase === 'prep' && !s.offer && !s.pending && !s.dice
}
function cancelSpaceCharge() {
  if (spaceCharging) cancelCharge()
}
diceGate.onpointerdown=e=>{if(e.button===0&&e.isPrimary)beginCharge()}
diceGate.onpointerleave=diceGate.onpointercancel=()=>{if(!spaceCharging)cancelCharge()}
window.addEventListener('blur',cancelCharge)
window.addEventListener('focusin',cancelSpaceCharge)
diceGate.onclick=releaseCharge
window.addEventListener('pointerdown',e=>{
 cancelSpaceCharge()
 if(rolling&&e.button===0){e.preventDefault();e.stopImmediatePropagation();finishRoll?finishRoll():diceView.skip()}
},true)
window.addEventListener('keydown',e=>{
  const ignored = ignoreShortcut(e)
  if (e.code !== 'Space' || ignored) {
    cancelSpaceCharge()
    // Browsers can still generate a native button click after a modified key.
    if (ignored && e.target.matches?.('button') &&
        (e.code === 'Space' || e.key === 'Enter')) e.preventDefault()
    return
  }
  if ($('dialog[open]')) return
  if (rolling) {
    e.preventDefault()
    e.stopImmediatePropagation()
    if (!e.repeat) finishRoll ? finishRoll() : diceView.skip()
    return
  }
  // Space activates a focused control. On the board it charges the dice.
  if (e.target !== diceGate && e.target.matches?.('button:focus-visible, summary, a[href]')) return
  if (!canChargeWithSpace()) return
  e.preventDefault()
  e.stopImmediatePropagation()
  if (!e.repeat && chargeStart === null) {
    beginCharge()
    spaceCharging = chargeStart !== null
  }
},true)
window.addEventListener('keyup',e=>{
  if (e.code !== 'Space' || !spaceCharging) return
  if (ignoreShortcut(e) || !canChargeWithSpace()) return cancelCharge()
  e.preventDefault()
  releaseCharge()
})
$('#shop').onclick = () => (s.offer ? toast('먼저 소환 후보를 선택하세요') : shop())
$('#settings').onclick = settings
$('.library').onclick = library
go.onclick = () => battle()
document.addEventListener('keydown', (e) => {
  if (ignoreShortcut(e) || $('dialog[open]')) return
  if (
    e.key === 'Escape' &&
    opt.auto &&
    (rolling || (!s.offer && R.idle(s) && !veil.className && !selected && !sideBack && !talk && !played))
  ) {
    opt.auto = false
    s.stopChain = true
    save()
    toast('연속 소환 중지')
    return
  }
  if (!e.repeat && e.code === 'KeyN' && !rolling && !$('#screen').inert && !drag && !carrying) {
    stoneGuide()
    return
  }

  if (talk) return
  if (e.repeat || rolling || $('#screen').inert) return
  if (e.key === 'Escape') {
    if (carrying) cancelPick()
    else if (veil.className) back?.()
    else if (sideBack) sideBack()
    else if (selected) clearUnit()
    else if (panel >= 0) panels(panel)
    else if (played) pause()
    return
  }
  if (veil.className || drag || carrying) return
  if (!played && (s.phase === 'result' || s.phase === 'end')) {
    if (e.code === 'KeyF' && $('#results')) next()
    return
  }
  if (played) {
    if (!e.shiftKey && /^[123]$/.test(e.key)) {
      e.preventDefault()
      return speed(Number(e.key))
    }
    if (e.code === 'Space') {
      e.preventDefault()
      pause()
    }
    return
  }
  if (e.code === 'KeyM') $('.gate').click()
  if (e.code === 'KeyS') $('#shop').click()
  if (e.code === 'KeyB') library()
  if (e.code === 'KeyF') go.click()
})
let restoreHand=false
const interrupted = s.phase === 'battle'
if (interrupted) {
  lastFight = { initial: formation(s), ...R.resumeBattle(s) }
  restoreHand=!!(lastFight.crisis&&(s.handWindow||!lastFight.win))
  if(!restoreHand)R.settle(s, lastFight)
  save()
}
paint()
if (s.refundedMP) toast('이전 소모품 환불 · +' + s.refundedMP + ' 행동력')
delete s.refundedMP
save()
if(s.legacySale){toast('기존 유물 초과분 '+s.legacySale+'개 판매');delete s.legacySale;save()}
if(restoreHand){
 playClip(lastFight,true,false,lastFight.crisis.at,s.handWindow?.manualPace)
 intervene(s.handWindow?.skip??true,true)
}
else if(s.incoming)chooseSlot()
else if (s.phase === 'end' || s.phase === 'result') results(0)
else if(s.dice)diceChoice()
else if (!s.pending) promptPractice()
else if (s.pending) get(s.pending).g === 4 && get(s.pending).lv < 3 ? actions.evolve(0) : evolution()

if (interrupted && !restoreHand) toast('중단된 전투를 같은 편성으로 계산해 결과를 확정했습니다.')

mountHover(()=>s,()=>!!(phoneMode()||carrying||drag?.active||veil.className||document.querySelector('dialog[open]')))

function gateRisk(){
  return s.diceMode && ['easy','normal'].includes(s.mode) && s.r<R.limit(s)
    ? '패배 시 하트 1개 소모 · 0개가 되면 원정 종료'
    : '패배 시 원정 종료'
}

// Mobile controls use the same run, placement and review actions as the desktop.
function phoneMode(){
 const {width:w,height:h}=viewportSize()
 return w<=760 || (matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0) && Math.min(w,h)<1050 || h<=510&&w<=1024
}
function mobileLayout(){
 const root=document.documentElement, {width:w,height:h}=viewportSize(), wide=w>h&&w>=640
 root.classList.toggle('phone',phoneMode())
 root.classList.toggle('widePhone',wide)
 if(!phoneMode())return
 const side=wide?Math.min(390,w*.38):Math.min(w,500)
 root.style.setProperty('--mSide',side+'px')
 root.style.setProperty('--mScale',side/456)
 root.style.setProperty('--mField',(wide?w-side:w)/1144)
 const screen = $('#screen')
 if (screen.classList.contains('playing')) {
   const width = parseFloat(screen.style.getPropertyValue('--playWidth')) || 1144
   const height = parseFloat(screen.style.getPropertyValue('--playHeight')) || 714
   const availableHeight = Math.max(120, h - (wide ? 62 : 100) - 8)
   root.style.setProperty('--mPlayScale', Math.min(w / width, availableHeight / height))
 }
 root.style.setProperty('--mDialog',Math.min(1,(w-16)/530))
}
function attachPhone(){
 const bar=document.createElement('div'), box=document.createElement('dialog')
 bar.id='mobileBar';box.id='mobilePanel'
 document.body.append(bar,box)
 const mb=(id,label,cls='',off=false)=>'<button type="button" class="'+cls+'" data-mobile="'+id+'" '+(off?'disabled':'')+'>'+label+'</button>'
 let origin=0, mode='',last='',previous='',raf
 const dismiss=()=>{box.close();origin=0;mode=''}
 const show=(title,body)=>{
  box.innerHTML='<div class="mTitle"><strong>'+title+'</strong>'+mb('close','닫기')+'</div>'+body
  if(!box.open)box.showModal()
 }
 function grid(id=0,join=false,done=''){
  origin=id;mode=join?'join':'move'
  const from=get(id)
  const caption=join?'새 병사를 놓을 빈칸을 탭하세요':from?from.title+' · 빈칸은 이동, 아군은 자리 교환':'옮길 병사를 먼저 탭하세요'
  const tiles=slots.map(p=>{
   const u=s.army.find(x=>x.pos===p)

   return mb('cell:'+p,u?face(u)+'<span>'+u.title+'</span>':'<b>＋</b>',u?(u.id===id?'chosen':'occupied'):'empty',join?!!u:!id&&!u)
  }).join('')
  show(join?'영입 위치 선택':'전열 배치','<p role="status">'+(done?done+' · ':'')+caption+'</p><div class="mDirection">후열 <span>전열　→ 적군</span></div><div class="mGrid">'+tiles+'</div>'+(from?'<div class="mRow">'+mb('detail:'+id,'능력 · 스킬')+mb('move','선택 해제')+'</div>':''))
 }
 function material(){
  const card=s.offer?.[0]
  if(!card||rolling||review)return
  mode='feed'
  show(card.title+' 활용','<p>강화할 아군을 탭하면 변경 내용을 먼저 확인할 수 있어요.</p>'+
   (R.free(s)?mb('join','빈칸에 영입','gold'):'')+sorted().map(u=>{
    const normal=R.estimate(s,u.id,card.id,false)
    const inherit=R.estimate(s,u.id,card.id,true)
    const plan=planMarks(u,card.mark)
    return '<div class="mTarget">'+face(u)+'<span>'+u.title+'<small>'+stars(u)+'</small></span>'+mb('feed:'+u.id,'강화','',!normal)+(plan.changed&&inherit?mb('inherit:'+u.id,'전수','gold'):'')+'</div>'
   }).join(''))
 }
 function menu(){
  mode='menu'
  show('원정 메뉴','<div class="mMenu">'+[['panel:0','아군'],['panel:1','적군'],['panel:2','조합'],['panel:3','이전 전투 결과'],['shop','상점'],['ledger','유물'],['stoneGuide','마석 · 노드'],['automation','빠른 강화'],['difficulty','난이도'],['book','도감'],['settings','설정']].map(([k,l])=>mb(k,l)).join('')+'</div>')
 }
 function use(key){
  const [k,arg]=key.split(':'),n=Number(arg)
  if(k==='close')return dismiss()
  if(k==='cell'){
   const u=s.army.find(x=>x.pos===n)
   if(mode==='join'){
    if(!s.offer||!R.free(s)||u)return
    const a=R.recruit(s,0)
    if(a){dismiss();R.move(s,a.id,n);afterPick(a,a.title+' 배치')}
    return
   }
   if(!R.idle(s))return dismiss()
   if(!origin||origin===u?.id)return grid(origin?0:u?.id)
   if(R.move(s,origin,n)){commit();grid(0,false,u?'교환 완료':'이동 완료')}
   return
  }
  if(k==='move'){clearUnit();return grid()}
  if(k==='join')return grid(0,true)
  if(k==='use')return material()
  if(k==='menu')return menu()
  dismiss()
  if(k==='detail'){unit(n);$('.side').scrollIntoView({block:'center'});return}
  if(k==='feed'||k==='inherit'){if(s.offer)confirmFeed(n,s.offer[0].id,k==='inherit');return}
  if(k==='roll'){clearUnit();return summon()}
  if(k==='go')return go.click()
  if(k==='back'){if(selected)clearUnit();if(panel>=0)panels(panel);return}
  if(k==='book')return $('.library').click()
  if(k==='panel')return panels(n)
  if(k==='shop'||k==='settings')return $('#'+k).click()
  document.querySelector('[data-act="'+key+'"]')?.click()
 }
 function refresh(){
  raf=0
  if(!phoneMode()){if(box.open)dismiss();const v=veil.querySelector('.window');if(v)v.style.zoom='';return}
  const result=!!$('#results')&&!summons.hidden
  const sheet=$('.side').classList.contains('sheet')
  const stage=result?'result':played?'play':talk?'talk':sheet?'sheet':s.offer?'offer':s.dice||rolling?'roll':'prep'
  const key=[stage,s.r,s.mp,s.gold,s.life,s.hand,!!s.handDecision,selected,panel,!!s.pending,paused,played?pace():opt.speed,!!veil.className].join('/')
  if(key!==last){
   last=key
   const blocked=sheet||rolling||!!s.dice||!!s.pending
   const status='<div class="mStatus"><b>'+R.modeOf(s).name+' '+s.r+'/'+R.limit(s)+'</b>'+(stage==='prep'?mb('book','도감','mobileBook'):'')+'<span>♥ '+s.life+'</span><span>⚡ '+s.mp+'</span><span>'+s.gold+' G</span><span>손 '+(s.hand||0)+'%</span></div>'
   const skip=played && canSkipToHand()
    ? mb('skipBattle','바로 스킵')+mb('skipToHand','권능까지 스킵','gold')
    : mb('skipBattle',played && clip.replay?'결과로':'전투 스킵','gold')
   let buttons=played?mb('go',paused?'계속':'정지')+mb('speed','× '+pace())+skip:result?mb('next',s.phase==='end'?'원정 결과':'다음으로','gold'):stage==='offer'?mb('join','위치 지정','',!R.free(s))+mb('use','강화 · 전수','gold'):talk?mb('skipTalk','대화 건너뛰기'):blocked?'':mb('move','배치')+mb('roll','⚄ 굴리기','gold',s.mp<1)+mb('go','전투')+mb('menu','메뉴')
   bar.innerHTML=status+(buttons?'<div class="mRow">'+buttons+'</div>':'')
   document.documentElement.dataset.phase=stage
   if(stage!==previous){
    if(stage==='sheet'||stage==='offer')window.scrollTo(0,0)
    if(['sheet','offer','roll'].includes(stage))$('.side').scrollTop=0
    if(['prep','play','result','talk'].includes(stage))window.scrollTo(0,0)
    previous=stage
   }
  }
  const win=veil.querySelector('.window')
  if(win&&veil.className){
   const z=Math.min(1,(document.documentElement.clientWidth-16)/Math.max(win.offsetWidth,1))
   if(Math.abs((parseFloat(win.style.zoom)||1)-z)>.005)win.style.zoom=z
  }
 }
 function request(){if(!raf)raf=requestAnimationFrame(refresh)}
 new MutationObserver(request).observe($('#screen'),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','inert','class']})
 window.addEventListener('resize',()=>{last='';request()})
 document.addEventListener('click',e=>{
  if(!phoneMode())return
  const button=e.target.closest('button')
  if(!button||button.disabled)return
  const key=button.dataset.mobile
  if(key){e.stopImmediatePropagation();use(key);request();return}
  if(button.hasAttribute('data-pick')){e.stopImmediatePropagation();material();return}
  const act=button.dataset.act||''
  if(act==='join:0'&&s.offer){e.stopImmediatePropagation();grid(0,true);return}
  if(act.startsWith('unit:')&&!played&&!sideBack&&!talk&&!s.offer&&R.idle(s)&&!selected){
   e.stopImmediatePropagation();if(panel>=0)panels(panel);grid(+act.split(':')[1])
  }
 },true)
 box.addEventListener('click',e=>{if(e.target===box&&e.clientY<box.getBoundingClientRect().top)dismiss()})
 refresh()
}
attachPhone()

// Paint only resolved combat events. Reuse the combat school's visual identity.
function acclaim(label,title,ink){
 if(!opt.fx)return
 document.querySelector('.acclaim13')?.remove()
 const el=document.createElement('div')
 el.className='acclaim13'
 el.setAttribute('role','status')
 el.style.color=ink
 const top=document.createElement('b'),name=document.createElement('strong')
 top.textContent='✦  '+label+'  ✦';name.textContent=title
 el.append(top,name)
 for(let i=0;i<8;i++){
  const mote=document.createElement('i')
  mote.style.setProperty('--ray',i*45+'deg')
  el.append(mote)
 }
 document.body.append(el)
 setTimeout(()=>el.remove(),1350)
}
function fastMarch(){return s.r>30&&opt.marchFast!==false}
