// Only the chosen oath affects combat. Predicates use opening units, never clones.
export const pacts = [
  ['lone','고독한 군주','king','4명 이하',(_,team)=>team.length<=4,
    ['체력 +10%','공격 +8%','공격 간격 −8%','불굴 +1 · 치명상 후 잠시 생존']],
  ['elite','정예 근위대','helm','5~6명',(_,team)=>team.length>=5&&team.length<=6,
    ['시작 보호막 5%','체력 +5%','공격 +4%','정밀 +1 · 치명타 확률 증가']],
  ['legion','대군주의 행진','flag','7~8명',(_,team)=>team.length>=7,
    ['이동 속도 +10%','시작 보호막 4%','공격 간격 −3%','희생 +1 · 전사 시 주변에 보호막']],
  ['nameless','무명의 반란','sword','일반 병사만',u=>u.g===0,
    ['공격 +8%','체력 +10%','받는 피해 −6%','3성에게 잔상 +1 · 평타 추가 타격 기회']],
  ['kin','혈통의 결속','drop','같은 종족 3명 이상인 병사',(u,team)=>team.filter(v=>v.origin===u.origin).length>=3,
    ['체력 +7%','공격 +6%','피해 반사 +8%','흡혈 +1 · 직격 피해로 회복']],
  ['union','혼돈의 연합','spark','다섯 종족 출전',(_,team)=>new Set(team.map(u=>u.origin)).size===5,
    ['공격 +4%','시작 보호막 5%','이동 속도 +12%','복수 +1 · 아군 전사 시 가속']],
  ['undying','불멸의 군단','heart','모든 병사',()=>true,
    ['시작 보호막 3%','체력 +3%','피해 반사 +4%','전투당 첫 전사자 1명 체력 20%로 부활']],
  ['greed','탐욕의 문','gem','이번 웨이브 소환 실패 시',(_,team,s)=>s.waveMisses>0,
    ['꽝마다 공격 +3% · 최대 3회','꽝마다 보호막 3% · 최대 3회','꽝마다 공격 간격 −2% · 최대 3회','꽝 2회부터 처형 +1 · 빈사 적에게 추가 피해']],
].map(([id,name,icon,condition,accept,effects])=>({id,name,icon,condition,accept,effects}))
export const pactNodes=pacts.flatMap(p=>p.effects.map((effect,i)=>({
  id:p.id+'-'+(i+1),pact:p.id,requires:i?p.id+'-'+i:null,
  name:p.name+' '+['Ⅰ','Ⅱ','Ⅲ','Ⅳ'][i],cost:[1,3,5,8][i],effect,
})))
export function pactRank(s,id){
  let rank=0
  while(rank<4&&s.nodes?.includes(id+'-'+(rank+1)))rank++
  return rank
}
export function activePact(s){
  return pacts.find(p=>p.id===s.pact && pactRank(s,p.id)>0)
}
export function applyPact(s,team){
  const p=activePact(s)
  if(!p)return
  const level=pactRank(s,p.id)
  const miss=Math.min(3,s.waveMisses||0)
  for(const u of team){
    if(!u.king||!p.accept(u,team,s))continue
    const hp=x=>u.hp=u.max=Math.round(u.max*(1+x/100))
    const atk=x=>u.atk=Math.round(u.atk*(1+x/100))
    const shield=x=>u.shield+=Math.round(u.max*x/100)
    const trait=name=>{u.traits[name]=Math.min(3,(u.traits[name]||0)+1)}
    const effects={
      lone:[()=>hp(10),()=>atk(8),()=>u.interval*=0.92,()=>trait('불굴')],
      elite:[()=>shield(5),()=>hp(5),()=>atk(4),()=>trait('정밀')],
      legion:[()=>u.speed*=1.1,()=>shield(4),()=>u.interval*=0.97,()=>trait('희생')],
      nameless:[()=>atk(8),()=>hp(10),()=>u.incoming*=0.94,()=>u.lv===3&&trait('잔상')],
      kin:[()=>hp(7),()=>atk(6),()=>u.thorns+=0.08,()=>trait('흡혈')],
      union:[()=>atk(4),()=>shield(5),()=>u.speed*=1.12,()=>trait('복수')],
      undying:[()=>shield(3),()=>hp(3),()=>u.thorns+=0.04,()=>u.pactRevive=true],
      greed:[()=>atk(3*miss),()=>shield(3*miss),()=>u.interval*=1-0.02*miss,()=>miss>=2&&trait('처형')],
    }
    for(const apply of effects[p.id].slice(0,level))apply()
  }
}
