import {kit} from './tactics.mjs'
import {recovery} from './skills.mjs'
import {damageFactor} from '../battle.mjs'

export function damageRows(u) {
  if (!u.offensiveDamage) return []
  const proc = damageFactor(u,'화상'), poison = damageFactor(u,'중독')
  const rows = [['평타',damageFactor(u,'평타')],['기술·기타',damageFactor(u,'직격')],['발동·지속',proc]]
  if (poison !== proc) rows.push(['중독',poison])
  return rows
}
const text={
 '연속 베기':'검으로 한 번 더 공격', 검격:'공격력 75% 추가 타격', '대검 참격':'대상 주변을 함께 베기', 검기:'일직선 관통 공격',
 '파멸 회전':'주변 적을 베고 기절', 휠윈드:'회전하며 주변 적 공격', '화염 폭발':'대상 주변에 화염 피해', '연쇄 폭발':'광역 폭발 후 연속 폭격',
 '수호 결계':'주변 적 도발과 아군 보호막', '정화 결계':'아군 보호막과 중독·기절·속박 해제',
 '방패 강타':'추가 타격과 0.25초 기절', 혼절:'추가 타격과 0.75초 기절', 마력탄:'공격력 58% 추가 피해',
 '이중 사격':'공격력 64% 추가 사격', '집중 사격':'우선 표적에 집중 사격', '정밀 저격':'우선 표적에 강력한 한 발',
 '황혼 구체':'대상 주변에 마법 피해', '암흑 폭풍':'주변 적이 2.2초간 받는 피해 +20%', '빙하 파동':'광역 기절과 이동 둔화',
 화살비:'반경 2칸에 두 번 사격 · 0.35초 간격', '약점 사격':'1.75초간 대상 방어력 55% 감소', '다중 사격':'최대 4명에게 공격력 65% 피해',
 꿰뚫기:'사선에 있는 적을 관통', '응급 치유':'가장 위급한 아군 한 명 회복', '집중 치유':'한 명 회복과 보호막', 성역:'집중 치유·보호막과 주변 1명 회복',
 구원:'전원 회복과 중독·기절·속박 해제', 저주:'3.25초간 대상이 받는 피해 +20%', 심판:'체력 30% 미만 적에게 공격력 250% 피해', 역병:'주변 적을 중독시키고 저주',
 속박:'1.5초간 대상 이동 봉쇄', 쇠약:'2.25초간 대상이 받는 피해 +20%', 낙인:'2.25초간 대상이 받는 피해 +20%',
 흡혈:'추가 타격과 체력 흡수', 송곳니:'단일 대상 흡혈 공격', '마비 흡혈':'흡혈과 0.6초 기절', 출혈:'2.2초간 출혈 부여',
 '심장 적출':'후방의 적을 공격하고 흡혈', '피의 쐐기':'흡혈과 2초간 방어력 감소', '박쥐 떼':'출혈 후 후열 최대 2명까지 연속 흡혈', 혈폭풍:'광역 흡혈과 출혈', '핏빛 파동':'대상 주변 적에게 흡혈 공격',
 방벽:'자신에게 보호막', 철벽:'보호막 생성 · 이전 흡수량의 25%로 반격 (공격력 70% 한도)', 도발:'주변 적 도발과 받는 피해 18% 감소', '수호 깃발':'주변 아군이 받는 피해 18% 감소',
 '사슬 견인':'원거리 적을 끌어당겨 기절', 균열:'1.75초간 대상 방어력 55% 감소', 처형:'대상이 잃은 체력에 따라 피해 증가와 흡혈',
 '지면 분쇄':'광역 피해와 짧은 기절', 충격파:'광역 피해와 짧은 기절',
 '황제의 검격':'대상 주변 2칸을 베기', '황금 방벽':'아군 전원에게 보호막', '왕의 심판':'공격력 110% 피해와 0.6초 기절',
 '빙결진':'대상 주변 공격과 0.6초 기절', '마력 강탈':'단일 흡혈과 0.4초 기절', 포식:'공격력 125% 피해와 흡혈', '심연의 포효':'3초간 주변 적이 받는 피해 +20%',
}
export function skillIcon(n) {
  if (/불꽃|화염|폭발|폭풍/.test(n)) return 'fire'
  if (/회복|치유|성역|구원|재생|축복/.test(n)) return 'heart'
  if (/방벽|철벽|호위|수호|도발|결계|불굴/.test(n)) return 'helm'
  if (/흡혈|강탈|혈|심장|송곳니|포식/.test(n)) return 'drop'
  if (/빙|혼절|속박/.test(n)) return 'ice'
  if (/저주|쇠약|낙인|역병|포효|암흑/.test(n)) return 'dark'
  if (/격|검|베기|처형|회전|휠윈드/.test(n)) return 'sword'
  return 'spark'
}
export function guide(u,current) {
  const list=kit(u)
  const direct=damageFactor(u,'직격')
  return list.map((name,i)=>{
    if(u.g>=3 && i===list.length-1) return {name:'패시브',effect:name,icon:skillIcon(name)}
    const period=recovery(u,i)
    const last=current?.lastCast?.[i]
    const wait=last==null ? 0 : Math.max(0,last+period-current.hits)
    const healing=['응급 치유','집중 치유','성역','구원'].includes(name)
    const effect=name==='연속 베기' && u.job===4 ? '두 번째 베기로 주변 적까지 공격'
      : name==='심판' && u.offensiveDamage ? '체력 30% 미만 적에게 공격력 250% ×'+direct+' 피해'
      : name==='역병' && u.offensiveDamage ? '주변 적에게 저주와 중독 · 직접 피해 ×'+direct+' · 중독 ×'+damageFactor(u,'중독')
      : u.offensiveDamage && ['저주','쇠약','속박'].includes(name) ? text[name]+' · 직접 피해 ×'+direct
      : name==='휠윈드' && u.origin===4 && u.job===3 ? '주변 적에게 0.2초 간격으로 2회 회전 공격'
      : name==='종말의 불꽃' ? '대상 주변에 공격력 '+[0,74,148,230][u.lv]+'% 피해'
      : name==='연쇄 화염' ? '최대 3명에게 공격력 '+[0,37,56,72][u.lv]+'% 피해' : text[name]
    return {name,icon:skillIcon(name),effect:effect+(healing?' · 아군 체력 80% 이하':''),period,wait}
  })
}
