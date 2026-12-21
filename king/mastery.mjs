import {priestRecovery,priestHealPercent} from './balance-v01224.mjs'
import { due } from './cadence.mjs'
import { cluster, focus } from './aim.mjs'
// Mastery belongs to the trained soldier. Swaps cannot duplicate or recycle it.
export const rank = (u) => u.paths?.length || 0
export const milestones = (s) => {
  const book = s.nodes?.includes('manual')
  return s.mode === 'easy' ? (book ? [13, 25, 36] : [14, 28, 40]) : book ? [14, 32, 54] : [15, 35, 60]
}
export const target = (s, u) => (u.lv === 3 ? milestones(s)[rank(u)] : undefined)
export const ready = (s, u) => u?.lv === 3 && (u.practice || 0) >= target(s, u)
export const eligible = (u) => u.lv < 3 || rank(u) < 3
// A deferred choice can still accumulate points up to the final threshold.
export const canTrain = (s, u) => eligible(u) && (u.lv < 3 || (u.practice || 0) < milestones(s)[2])
export function school(u) {
  if (u.origin === 3) return 'blood'
  if (u.origin === 2 && u.job >= 5) return 'support'
  if ((u.origin === 4 && u.job >= 5) || (u.origin === 0 && [3, 6].includes(u.job))) return 'guard'
  if (u.origin === 1 && u.job <= 4) return 'arrow'
  if (u.origin === 2 || u.origin === 1 || (u.origin === 0 && u.job === 5)) return 'spell'
  return 'blade'
}
// Each adjacent pair is a mutually exclusive choice.
const books = {
  guard: [
    ['반사 갑주', '직격 피해의 15% 반사'],
    ['철벽', '시작 시 최대 체력 18% 보호막'],
    ['집단 도발', '기본 공격 1회째부터 4회마다 · 주변 적을 2초간 도발'],
    ['호위', '기본 공격 1회째부터 4회마다 · 가장 약한 아군에게 보호막'],
    ['불사 방벽', '첫 치명상에 3초간 생존'],
    ['군단 성벽', '기본 공격 1회째부터 5회마다 · 군단에 보호막 45'],
  ],
  arrow: [
    ['관통 사격', '기본 공격 1회째부터 3회마다 · 사선의 적을 관통'],
    ['쾌속 연사', '기본 공격 1회째부터 3회마다 · 추가 화살 2발'],
    ['갑옷 관통', '직격 시 방어력 45% 무시'],
    ['재장전', '치명타 또는 기본 공격 3회째부터 5회마다 · 다음 사격 가속'],
    ['왕의 종말', '기본 공격 2회째부터 4회마다 · 보스에게 강한 저격'],
    ['전장 저격', '기본 공격 2회째부터 5회마다 · 모든 적 저격'],
  ],
  blood: [
    ['혈의 장막', '초과 흡혈을 보호막으로 전환'],
    ['핏빛 추격', '흡혈 시 추가 공격 · 초당 1회'],
    ['헌혈', '흡혈량의 40%를 부상자에게 전달'],
    ['열상', '기본 공격 1회째부터 3회마다 · 상처를 쌓아 추가 피해 · 최대 4중첩'],
    ['혈액 폭발', '기본 공격 2회째부터 4회마다 · 광역 피해와 체력 회복'],
    ['불사의 밤', '첫 치명상에 체력 40% 회복'],
  ],
  support: [
    ['치유의 물결', '체력 80% 이하인 아군이 있으면 군단 치유 · 기본 공격 3회 간격'],
    ['응급 처치', '체력 80% 이하인 아군이 있으면 집중 치유 · 기본 공격 3회 간격'],
    ['생명의 맹세', '기본 공격 1회째부터 4회마다 · 가장 약한 아군에게 보호막'],
    ['정화', '기본 공격 3회째부터 4회마다 · 군단의 기절과 속박 해제'],
    ['성역', '기본 공격 1회째부터 5회마다 · 군단에 보호막 45'],
    ['구원', '2타부터 체력 80% 이하인 아군이 있으면 군단 최대 체력 '+priestHealPercent(12,true)+'% 회복(주사위 원정) · 기본 공격 5회 간격'],
  ],
  spell: [
    ['별똥비', '기본 공격 1회째부터 3회마다 · 대상 주변 광역 피해'],
    ['마력 창', '기본 공격 1회째부터 3회마다 · 단일 대상 마법 피해'],
    ['약화', '기본 공격 3회째부터 4회마다 · 주변 적 방어력 감소'],
    ['빙결', '기본 공격 3회째부터 4회마다 · 광역 기절'],
    ['대재앙', '기본 공격 2회째부터 5회마다 · 전장 전체 마법 공격'],
    ['일식', '기본 공격 2회째부터 4회마다 · 강한 단일 마법과 저주'],
  ],
  blade: [
    ['연속 베기', '기본 공격 1회째부터 3회마다 · 두 번 추가 베기'],
    ['회전 참격', '기본 공격 1회째부터 3회마다 · 근접 광역 베기'],
    ['파쇄', '기본 공격 3회째부터 4회마다 · 적 방어력 감소'],
    ['투지', '기본 공격 3회째부터 4회마다 · 체력 10% 회복'],
    ['폭풍의 검', '기본 공격 2회째부터 4회마다 · 2연속 회전 참격'],
    ['심판', '기본 공격 2회째부터 4회마다 · 체력이 낮은 적에게 강한 일격'],
  ],
}
export const choices = (u) => books[school(u)].slice(rank(u) * 2, rank(u) * 2 + 2)
export const learned = (u) => (u.paths || []).map((n, i) => books[school(u)][i * 2 + n])
export const stepName = (u) => ['1차 특화', '2차 특화', '최종 각성', '각성 완료'][rank(u)]
export function specialize(s, u, index) {
  if (!ready(s, u) || ![0, 1].includes(index)) return false
  ;(u.paths ??= []).push(index)
  if (!ready(s, u)) delete s.pending
  return u
}
export function empower(u) {
  if (!rank(u)) return
  u.talents = new Set(learned(u).map((p) => p[0]))
  if (u.talents.has('철벽')) {
    u.openingWard = { before: u.shield, amount: Math.round(u.max * 0.18) }
    u.shield += u.openingWard.amount
  }
  if (u.talents.has('반사 갑주')) u.thorns = (u.thorns || 0) + 0.15
}
export function cast(a, original, h, t, kin, foes, { proc, area, hit, heal, line, grant, affect }) {
  const low = kin.reduce((p, q) => (p.hp / p.max < q.hp / q.max ? p : q))
  for (const name of a.talents) {
    const b = ['일식', '마력 창', '심판'].includes(name)
      ? focus(a, original, foes, name) || original
      : cluster(a, original, foes, name)
    const go = (who = b) => proc(a, who, name)
    if (
      [
        '관통 사격',
        '쾌속 연사',
        '연속 베기',
        '치유의 물결',
        '응급 처치',
        '마력 창',
        '회전 참격',
        '별똥비',
        '열상',
      ].includes(name) &&
      due(a, name, h, 3, low, kin, t)
    ) {
      if (name === '관통 사격') {
        for (const x of foes) if (x === b || line(a, b, x, 0.9)) hit(a, x, 0.75, 0, name)
        go()
      }
      if (name === '쾌속 연사' || name === '연속 베기') {
        for (let i = 0; i < 2; i++) hit(a, b, 0.53, 0, name)
        go()
      }
      if (name === '치유의 물결') {
        for (const x of kin) heal(a, x, priestRecovery(a,a.atk * 0.34), false, false, name)
        go(a)
      }
      if (name === '응급 처치') {
        heal(a, low, priestRecovery(a,a.atk * 1.25), false, false, name)
        go(low)
      }
      if (name === '마력 창') {
        hit(a, b, 1.35, 0, name)
        go()
      }
      if (name === '회전 참격' || name === '별똥비') {
        area(a, name === '회전 참격' ? a : b, 2, 0.8, 0, name)
        go()
      }
      if (name === '열상') {
        b.wounds = Math.min(4, (b.wounds || 0) + 1)
        hit(a, b, b.wounds * 0.36, 0, name)
        go()
      }
    }
    if (
      [
        '집단 도발',
        '호위',
        '생명의 맹세',
        '정화',
        '약화',
        '파쇄',
        '빙결',
        '투지',
        '왕의 종말',
        '혈액 폭발',
        '일식',
        '폭풍의 검',
        '심판',
      ].includes(name) &&
      due(a, name, h, 4, low, kin, t)
    ) {
      if (name === '집단 도발') {
        for (const x of foes)
          if (Math.hypot(a.x - x.x, a.y - x.y) < 3) {
            affect(a, x, name)
            x.taunt = a
            x.until = t + 40
          }
        go(a)
      }
      if (name === '호위' || name === '생명의 맹세') {
        grant(a, low, Math.round(a.max * 0.09), name)
        go(low)
      }
      if (name === '정화') {
        for (const x of kin) {
          if (x.stun > t || x.root > t) affect(a, x, name)
          x.stun = x.root = 0
        }
        go(a)
      }
      if (name === '약화' || name === '파쇄') {
        for (const x of foes)
          if (x === b || (name === '약화' && Math.hypot(x.x - b.x, x.y - b.y) < 2)) {
            affect(a, x, name)
            x.broken = t + 42
          }
        go()
      }
      if (name === '빙결') {
        area(a, b, 2, 0.5, 0.85, name)
        go()
      }
      if (name === '투지') {
        heal(a, a, a.max * 0.1, false, false, name)
        go(a)
      }
      if (name === '왕의 종말') {
        // Resolve and announce the shot only after the opening hit has landed.
        hit(a, b, 1.5, 0, name)
      }
      if (name === '혈액 폭발') {
        area(a, b, 2, 1.3, 0, name)
        heal(a, a, a.atk, true, false, name)
        go()
      }
      if (name === '일식') {
        b.curse = t + 40
        hit(a, b, 2.1, 0, name)
        go()
      }
      if (name === '폭풍의 검') {
        for (let i = 0; i < 2; i++) area(a, a, 2.5, 0.85, 0, name)
        go(a)
      }
      if (name === '심판') {
        hit(a, b, b.hp / b.max < 0.45 ? 3.4 : 1.8, 0, name)
        go()
      }
    }
    if (
      ['재장전', '군단 성벽', '성역', '구원', '대재앙', '전장 저격'].includes(name) &&
      due(a, name, h, 5, low, kin, t)
    ) {
      if (name === '재장전') {
        a.cooldown = t + 5
        go(a)
      }
      if (name === '군단 성벽' || name === '성역') {
        for (const x of kin) grant(a, x, 45, name)
        go(a)
      }
      if (name === '구원') {
        for (const x of kin) heal(a, x, priestRecovery(a,x.max * 0.12), false, false, name)
        go(a)
      }
      if (name === '대재앙' || name === '전장 저격') {
        for (const x of foes) hit(a, x, 1.6, 0, name)
        go()
      }
    }
  }
}
// Short expeditions have far fewer spare cards. This only scales post-3-star practice.
export const practiceRate = (s) =>
  (({ easy: 2, normal: 1, hard: 0.7 })[s.mode] || 1) * (s.artifacts.includes('textbook') ? 1.25 : 1)
