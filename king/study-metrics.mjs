import {handStudies} from './hand-studies.mjs'

// Only observations from this fight. Boosted attacks stay in their owner's
// damage, and are never presented as a counterfactual increase.
export function studyText(report) {
  const node = report && handStudies.find(n => n.key === report.key)
  if (!node) return ''
  const {power, hits, amount, count, studyDamage} = report
  const prefix = node.name + ' · '
  if (!node.keys.includes(power)) return prefix + '선택한 권능에 적용되지 않음'
  const total = amount.toLocaleString('ko-KR')
  const damage = studyDamage.toLocaleString('ko-KR')
  const details = {
    residue: '지속 피해 ' + damage,
    fury: '강화 평타 ' + hits + '회 · 총 피해 ' + total,
    revenge: '부활 후 기술 강화 ' + count + '회',
    burst: '폭발 피해 ' + damage,
    judgment: '처형 타격 ' + hits + '회 · 피해 ' + damage,
    veil: '실제 회복 ' + total,
    soul: '보호막 부여 ' + total + ' · 흡수 ' + count.toLocaleString('ko-KR'),
    drain: '실제 흡혈 ' + total,
    rest: '피해 감소 적용 ' + count + '회',
    sanctuary: '위기 피해 감소 적용 ' + count + '회',
    warp: '둔화 중 이동한 적 ' + count + '명',
    bond: '가속 중 이동한 아군 ' + count + '명',
    hunt: '우선 표적 공격 ' + count + '회',
    roar: '공격이 지연된 적 ' + count + '명',
    dominate: '지배 중 적군 간 평타 피해 ' + total,
  }
  return prefix + details[node.key]
}
