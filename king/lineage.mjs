// 4 and 6 are deployment thresholds. Never recount after deaths or summons.
export const bonds=[
 ['첫 해골 전사 시 체력 25%로 1회 귀환','두 번째 해골까지 귀환 · 귀환 후 공속 +20%'],
 ['4타마다 추가 화살 55%','추가 화살이 다른 적 한 명도 관통'],
 ['3타마다 3초 낙인 · 아군 피해 +8%','낙인 중 처치 시 생존 아군 체력 4% 회복'],
 ['흡혈 누적이 최대 체력 8%에 도달하면 다음 평타에 혈폭 90% · 혈폭 피해의 30% 흡혈','혈폭 110% · 주변 아군도 체력 4% 회복'],
 ['직격 피격마다 공속 +4% · 최대 5회','5중첩 시 공격 +15%']
]
export const bondText=(o,k)=>k<4?'':bonds[o].slice(0,k===6?2:1).join(' · ')
