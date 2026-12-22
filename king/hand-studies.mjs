import {waveNo} from './march.mjs'

const rows = [
 ['residue','파멸의 잔재',['break'],'생존 일반 적에게 3초간 최대 체력 총 6% 지속 피해'],
 ['fury','분노의 불꽃',['rage'],'광폭 중 기본 공격 피해 +15%'],
 ['revenge','복수의 귀환',['raise'],'부활한 병사의 첫 공격 기술 피해 +30%'],
 ['burst','폭발하는 방벽',['guard'],'수호막 소진 시 주변 일반 적 최대 3명에게 병사 최대 체력 8% 피해'],
 ['judgment','마왕의 심판',['break'],'파멸 직후 체력 12% 이하 일반 적 최대 3명 처형'],
 ['veil','치유의 장막',['guard'],'아군이 잃은 체력의 12% 회복'],
 ['soul','영혼의 보호',['raise'],'부활한 병사 최대 체력 12% 보호막'],
 ['drain','생명의 격노',['rage'],'광폭 중 기본 공격의 실제 체력 피해 8% 흡혈'],
 ['rest','파멸의 안식',['break'],'3초간 아군이 받는 피해 −12%'],
 ['sanctuary','성역 강림',['guard','raise'],'3초간 체력 30% 이하 아군이 받는 피해 −25%'],
 ['warp','시간 왜곡',['break'],'4초간 일반 적 이동속도 −30%'],
 ['bond','결속의 명령',['guard'],'수호막 유지 중 이동속도 +20% · 최대 4초'],
 ['hunt','사냥의 명령',['rage'],'광폭 중 사거리 안에서 체력 비율이 가장 낮은 적 우선 공격'],
 ['roar','망자의 포효',['raise'],'부활 지점 주변 일반 적 공격속도 −20% · 3초'],
 ['dominate','마왕의 지배',['break'],'공격력 최고 일반 적 1명이 3초간 다른 적만 기본 공격'],
]
export const handStudies = rows.map(([key,name,keys,effect],i)=>({
 id:'study-'+key,key,name,keys,effect,rank:i%5,group:['파괴','수호','지배'][Math.floor(i/5)],
 cost:[5,10,16,23,31][i%5],requires:null,study:true
}))
export function studyReady(s,node){
 if(!s.handUnlocked)return false
 const owned=handStudies.filter(n=>n.group===node.group&&s.nodes.includes(n.id))
 return node.rank<2 || (node.rank===4 ? owned.length>=3 : owned.some(n=>n.rank<2))
}
export const canEquipStudy=s=>s.phase==='prep'&&waveNo(s)===1
export function equipStudy(s,key){
 if(!canEquipStudy(s)||!s.handUnlocked)return false
 if(key!==null&&!handStudies.some(n=>n.key===key&&s.nodes.includes(n.id)))return false
 s.handResearch=key
 return true
}
export function studyProgress(s,nodes){
 const used=key=>['rage','raise','guard','break'].includes(key)
 const handUnlocked=!!(s?.handUnlocked||used(s?.handDecision?.key)||s?.history?.some(h=>used(h.hand))||
   handStudies.some(n=>nodes.includes(n.id)))
 const handResearch=handStudies.find(n=>n.key===s?.handResearch&&nodes.includes(n.id))?.key??null
 return {handUnlocked,handResearch}
}
