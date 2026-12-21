import {priestHealPercent} from './balance-v01224.mjs'
// 4 and 6 are deployment thresholds. Never recount after deaths or summons.
export const bonds=[
 ['첫 해골 전사 시 체력 25%로 1회 귀환','두 번째 해골까지 귀환 · 귀환 후 공속 +20%'],
 ['4타마다 추가 화살 55%','추가 화살이 다른 적 한 명도 관통'],
 ['3타마다 3초 낙인 · 아군 피해 +8%','낙인 중 처치 시 생존 아군 체력 4% 회복'],
 ['흡혈 누적이 최대 체력 8%에 도달하면 다음 평타에 혈폭 90% · 혈폭 피해의 30% 흡혈','혈폭 110% · 주변 아군도 체력 2% 회복'],
 ['직격 피격마다 공속 +4% · 최대 5회','5중첩 시 공격 +8%']
]
export const bondText=(o,k,diceMode=false)=>k<4?'':bonds[o].slice(0,k===6?2:1).map((text,i)=>o===2&&i===1?text.replace('4% 회복',priestHealPercent(4,diceMode)+'% 회복'):text).join(' · ')

export const bodyBonus=['체력 +10%','공격 +16%','체력 +8%','','']
export const skillNames=['백골 귀환','달빛 화살','심판의 낙인','진홍 혈폭','분노 폭발']
export function skillTier(s,o,n){
 const actual=n>=6?6:n>=4?4:n>=2?2:0
 const banner=actual && s.diceMode && s.artifacts?.includes('crest'+o)
 return banner ? Math.min(6,actual+2) : actual
}
export function bannerHint(s,o){
 const n=s.army.filter(u=>u.origin===o).length
 return n<2?'연계까지 '+(2-n)+'명 더':n>=6?'6인 기술 완성':n>=4?'6인 기술 개방 · '+(o===2?bonds[o][1].replace('4% 회복',priestHealPercent(4,s.diceMode)+'% 회복'):bonds[o][1]):'4인 기술 개방 · '+skillNames[o]
}
export function linkSummary(stats){
 const totals={}
 for(const u of stats)if(!u.side)for(const [name,n] of Object.entries(u.links||{}))
  totals[name]=(totals[name]||0)+n
 return [...skillNames,'관통 화살','낙인 구원'].filter(k=>totals[k]).map(k=>k+' ×'+totals[k]).join(' · ')
}
