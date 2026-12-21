import {rng} from '../game.mjs'
export const grades=['일반','고급','희귀','전설']
export const sell=[2,4,7,12]
export const relics={}
const add=(id,tier,name,desc)=>{relics[id]=[name,[8,14,24,38][tier],desc,tier]}
add('mercy',0,'패자의 은화','소환 실패 시 골드 +1')
add('pair',0,'짝의 계약','두 쌍 중 한 쌍이 보석이면 다른 쌍의 병사 소환 · 재료 +1 LV')
;['해골','다크엘프','이단심문관','뱀파이어','데몬'].forEach((race,i)=>{
 add('seal'+i,0,race+' 부적',race+' 셋 이상 일치로 소환 시 재료 +1 LV')
 add('coin'+i,0,race+' 주화',race+' 소환 시 골드 +1')
 add('crest'+i,1,race+' 깃발',race+' 일반 소환 시 40% 확률로 고급 승급 · 2명으로 4인 기술, 4명으로 6인 기술')
})
add('triple',1,'삼중 공명','세 쌍을 희귀로 승급')
add('split',1,'쌍극의 인장','3+3 확정 시 행동력 1 환급 · 삼중 공명 보유 시 매 웨이브 첫 세 쌍도 환급')
add('reverse',1,'뒤집힌 운명','모두 다르면 희귀 선택')
add('echo',1,'공명의 종','3+2+1 재료 +1 LV 추가')
add('pin',1,'도박사의 핀','웨이브당 1회 한 눈 고정 후 나머지 무료 재굴림 · 손바닥 보유 시 해당 줄만 ⚡1')
add('finger',2,'악마의 손가락','웨이브당 주사위 한 개 무료 재굴림 · 핀 사용 직후 고정하지 않은 한 눈도 가능')
add('palm',2,'마왕의 손바닥','행동력 1로 한 줄 재굴림')
add('rescue',2,'불운의 대가','매 웨이브 첫 실패 시 행동력 1 환급')
add('quartet',2,'사중주','4+1+1을 희귀로 승급')
add('forge',2,'마왕의 모루','고급 이상 소환 시 재료 +2 LV')
add('leap',2,'비약의 돌','3+2+1을 고급으로 승급')
add('fate',3,'운명의 지배자','5웨이브 구간마다 한 번 주사위 하나의 눈 지정')
add('wild',3,'혼돈의 주사위','12% 확률로 끝 눈 복제 · 보석 둘 이상이면 웨이브당 한 번 보석 하나를 나온 종족으로 변환')
add('greed',3,'탐욕의 마왕','다섯 이상 일치 시 재료 +5 LV, 여섯 일치 시 행동력 +2')
export const weights={3:[85,15,0,0],4:[30,60,10,0],5:[0,30,65,5],6:[0,0,70,30],shop:[60,30,9,1],boss:[0,65,33,2]}
const pools=grades.map((_,i)=>Object.keys(relics).filter(id=>relics[id][3]===i))
export function pickRelic(source,r,exclude=[]){
 let n=r(100)
 const tier=weights[source].findIndex(w=>(n-=w)<0)
 const pool=pools[tier].filter(id=>!exclude.includes(id))
 return pool[r(pool.length)]
}
export function bossChoices(s){
 const r=rng(s.seed,s.r,8801),draft=[pickRelic('boss',r)]
 const pool=pools[relics[draft[0]][3]].filter(id=>id!==draft[0])
 while(draft.length<3)draft.push(pool.splice(r(pool.length),1)[0])
 return draft
}
export const value=id=>sell[relics[id][3]]
export function receive(s,id){
 if(!Object.hasOwn(relics,id)||s.incoming)return false
 if(s.artifacts.includes(id)){s.gold+=value(id);s.soldRelic=id}
 else if(s.artifacts.length>=5)s.incoming=id
 else s.artifacts.push(id)
 return true
}
export function resolve(s,index){
 if(!s.incoming||!Number.isInteger(index)||index< -1||index>=s.artifacts.length)return false
 const old=index===-1?s.incoming:s.artifacts[index]
 if(index>=0)s.artifacts[index]=s.incoming
 s.gold+=value(old)
 delete s.incoming
 return true
}
