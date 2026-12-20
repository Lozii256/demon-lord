import { fight } from '../battle.mjs'
import { choices, learned, school, rank } from './mastery.mjs'

// Only a resolved encounter can be used. No preview of the next fight or settlement.
export function samples(s) {
  const found = [s.practiceEnemy, s.practiceField, s.practiceBoss].filter((x) => x && x.r < s.r)
  return found.filter((x, i) => found.findIndex((v) => v.r === x.r) === i)
}
export function comparePaths(s, u, index = 0) {
  const prev = samples(s)[index]
  if (!prev || u.lv !== 3 || !s.army.includes(u)) return []
  return choices(u).map(([title], i) => {
    const sandbox = structuredClone({ ...s, history: [], enemy: prev.enemy, r: prev.r, phase: 'battle' })
    sandbox.army.find((a) => a.id === u.id).paths = [...(u.paths || []), i]
    const fightLog = fight(sandbox, true)
    const passive = ['철벽', '반사 갑주', '혈의 장막', '갑옷 관통'].includes(title)
    const uses = passive
      ? null
      : fightLog.events.filter((e) => e.mastery && e.kind === title && e.a === u.id).length
    const own = fightLog.stats.filter((x) => !x.side)
    const self = own.find((x) => x.id === u.id)
    return {
      title,
      uses,
      time: fightLog.time,
      win: fightLog.win,
      impact: contribution(fightLog.events, u.id, title),
      damage: self.damage,
      heal: self.heal,
      fallen: own.filter((x) => x.down != null).length,
      taken: own.reduce((sum, x) => sum + x.taken, 0),
      shield: own.reduce((sum, x) => sum + x.absorbed, 0),
    }
  })
}

const styles = {
  guard: ['반격', '시작 보호막', '적 유인', '약한 아군 보호', '자신 생존', '전원 보호'],
  arrow: ['직선 관통', '연사', '중장갑 대응', '공격 간격 단축', '보스 집중', '전장 전체'],
  blade: ['단일 연격', '근접 광역', '방어 파괴', '자가 회복', '근접 광역', '마무리'],
  support: ['분산 치유', '집중 치유', '집중 보호', '상태 이상 해제', '피해 예방', '전원 회복'],
  blood: ['잉여 흡혈 활용', '흡혈 연격', '아군 지원', '장기전', '광역 흡혈', '치명상 회복'],
  spell: ['밀집 대응', '단일 집중', '방어 파괴', '적 행동 차단', '전장 전체', '단일 저주'],
}
export function branchInfo(army, u, i) {
  const name = choices(u)[i][0]
  const others = army.filter((a) => a !== u && learned(a).some(([skill]) => skill === name))
  return { role: styles[school(u)][rank(u) * 2 + i], count: others.length }
}

export function contribution(events, id, title) {
  const own = events.filter((e) => e.a === id)
  const from = own.filter((e) => e.source === title)
  const sum = (kind, filter = () => true) =>
    from.filter((e) => e.kind === kind && filter(e)).reduce((v, e) => v + e.value, 0)
  const damage = sum('피해', (e) => e.study || title === '핏빛 추격')
  const heal = sum('회복') + sum('흡수')
  const guard = sum('특화 보호')
  const targets = sum('특화 적용')
  if (guard) return '생성 ' + guard + ' · 실제 흡수 ' + sum('특화 방어')
  if (damage || heal) return [damage && '피해 ' + damage, heal && '회복 ' + heal].filter(Boolean).join(' · ')
  if (targets) return (title === '정화' ? '상태 해제 ' : '누적 적용 ') + targets + '명'
  if (title === '반사 갑주')
    return (
      '전체 반사 피해 ' +
      own.filter((e) => e.source === '가시 반사' && e.kind === '피해').reduce((s, e) => s + e.value, 0)
    )
  if (title === '갑옷 관통') return '직격 시 방어 무시 45%'
  if (title === '불사 방벽') return '치명상 방어 ' + own.filter((e) => e.kind === '불사 유지').length + '회'
  const times = own.filter((e) => e.mastery && e.kind === title)
  if (title === '재장전') return '사격 가속 ' + times.length + '회'
  if (title === '불사의 밤' && times.length) return '치명상에서 생존'
  if (title === '정화') return '해제한 상태 없음'
  if (from.some((e) => e.kind === '대상 소멸')) return '공격 전 대상 소멸'
  return times.length ? '직접 기여 수치 없음' : '발동 조건 미충족'
}
