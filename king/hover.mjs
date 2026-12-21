import {bondText,skillTier,bodyBonus,bannerHint} from './lineage.mjs'
import {elements,counts,tier} from '../campaign.mjs'
import {families} from './roster.mjs'
import {kinship} from './gate.mjs'
import {affinityText,fieldBuffs} from './expedition.mjs'
import {guide} from './skill-guide.mjs'
import {relics,grades} from './dice.mjs'

const steps=[2,4,6]
export function synergy(s,kind,i){
 const race=kind==='race'
 const n=race?s.army.filter(u=>u.origin===i).length:counts(s)[i]
 const level=tier(n),name=(race?families:elements)[i]
 const at=k=>{
  if(race)return '공격력·체력 +'+kinship(k)+'% · 다른 종족 공격력·체력 +'+(k>=4?8:1)+'% (가장 큰 지원만 적용)'+(k>=4&&bodyBonus[i]?' · '+bodyBonus[i]:'')+(skillTier(s,i,k)>=4?' · '+(skillTier(s,i,k)>k?'⚑ ':'')+bondText(i,skillTier(s,i,k)):'')
  if(i===3&&k===4)return '직격 흡혈 15% · 초과 흡혈은 보호막'
  return affinityText[i][k/2-1]
 }
 const active=race?at(level):steps.filter(k=>k<=level && !(i===3&&level>=4&&k===2)).map(at).join(' · ')
 const next=level+2
 return [name+' '+n+'명  ·  '+(race?'같은 병종':'같은 속성')+' 적용',active,
   level===6?'최고 단계':next+'명까지 '+(next-n)+'명 더\n'+at(next)]
}
const actions={
 join:['영입','빈자리에 배치합니다.'], replace:['교체','교체할 아군을 선택하고 결과를 확인합니다.'],
 reserve:['보관','한 명만 보관합니다. 보관한 병사가 있으면 맞바꿉니다.'],
 pass:['귀환','병사를 돌려보냅니다. 행동력은 환급되지 않습니다.']
}
function details(el,s){
 if(el.dataset.bond)return synergy(s,el.dataset.bond,+el.dataset.index)
 if(el.matches('.buff'))return ['조합','같은 속성이나 병종을 2·4·6명 배치하면 효과가 열립니다.','각 조합에 마우스를 올려 효과 확인']
 if(el.matches('.owned')){
  const id=s.artifacts[Array.from(el.parentNode.querySelectorAll('.owned')).indexOf(el)]
  const r=relics[id]
  if(r)return [r[0]+' · '+grades[r[3]],r[2],/^crest[0-4]$/.test(id)?bannerHint(s,+id.at(-1)):'클릭하면 보유 유물 확인']
 }
 if(el.matches('.bagGrid .empty'))return ['빈 유물 칸','최대 5개 장착 · 중복은 자동 판매']
 if(el.matches('#summons .card')&&s.offer){
  const u=s.offer[0]
  return [u.title+' · 보유 기술',...guide(u).map(x=>x.name+(x.period?' · 기본 공격 '+x.period+'회':'')+'　'+x.effect)]
 }
 if(el.matches('.opportunity'))return [el.getAttribute('aria-label'),'같은 각인은 자동으로 중첩됩니다.']
 if(el.matches('.rosterActions button'))return actions[el.dataset.act.split(':')[0]]
 switch(el.id){
 case 'buffList':return ['전장 버프 · '+s.fieldBuffs.length,...(s.fieldBuffs.length?s.fieldBuffs.map(id=>fieldBuffs[id][0]):['상점에서 구매한 버프가 여기에 표시됩니다.']),'클릭하면 상세 효과 확인']
 case 'handMeter':return ['마왕의 손 · '+(s.hand||0)+'%','100%에서 전투 위기 시 한 번 개입','꽝 확정 +5% · 관문 +10%','보스 +15% · 지역 최종 보스 +25%']
 case 'mp':return ['행동력 '+s.mp+'  ·  골드 '+s.gold,'주사위 한 번에 행동력 1','골드는 상점에서 버프·유물 구매에 사용']
 case 'hearts':return ['남은 생명 · '+s.life,'패배하면 생명을 잃습니다.']
 case 'stoneBank':return ['군단 노드 · N','마석으로 원정에 적용할 효과를 해금합니다.']
 case 'shop':return ['상점 · S','전장 버프와 판매 중인 유물을 골드로 구매합니다.']
 }
}
export function mountHover(state,blocked){
 const target='.buff [data-bond],.buff,#buffList,#handMeter,#mp,#hearts,#stoneBank,#shop,.bagGrid .empty,#summons .card,.rosterActions button,.opportunity'
 const box=document.createElement('div')
 box.id='hudTip';box.role='tooltip';box.hidden=true
 document.body.append(box)
 let owner,original,frame
 function hide(){
  if(!owner)return
  if(original && !owner.title)owner.title=original
  owner.removeAttribute('aria-describedby')
  owner=null;box.hidden=true;cancelAnimationFrame(frame)
 }
 function watch(){
  if(!owner?.isConnected||!owner.getClientRects().length||blocked())return hide()
  frame=requestAnimationFrame(watch)
 }
 function show(e){
  if(e.buttons||blocked())return hide()
  const el=e.target.closest?.(target)
  if(!el)return hide()
  if(el===owner)return
  hide()
  const rows=details(el,state())
  if(!rows)return
  owner=el;original=el.title;el.removeAttribute('title')
  el.setAttribute('aria-describedby',box.id)
  box.replaceChildren(...rows.map((text,i)=>{
   const line=document.createElement(i===0?'strong':el.dataset.bond&&i===2?'em':'div')
   line.textContent=text
   return line
  }))
  box.hidden=false
  const r=el.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight
  let x=r.left+(r.width-w)/2,y=r.top-h-10
  if(el.dataset.bond)x=Math.max(x,document.querySelector('#field').getBoundingClientRect().left+6)
  if(y<8)y=r.bottom+10
  if(el.matches('#summons .card,.opportunity,.rosterActions button,.bagGrid .empty')){
   x=r.right+12;y=r.top
  }
  box.style.left=Math.max(8,Math.min(innerWidth-w-8,x))+'px'
  box.style.top=Math.max(8,Math.min(innerHeight-h-8,y))+'px'
  watch()
 }
 for(const event of ['pointerover','focusin'])document.addEventListener(event,show)
 for(const event of ['pointerout','focusout'])document.addEventListener(event,e=>{
   if(owner && !owner.contains(e.relatedTarget))hide()
 })
 for(const event of ['pointerdown','keydown','blur','resize','scroll'])window.addEventListener(event,hide,true)
}
