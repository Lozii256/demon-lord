import {ultimateCue} from './ultimate.mjs'
export {showStudyUnlock} from './ultimate.mjs'
import {choices,handChargeRules} from './hand.mjs'

const eye='<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M3 30 Q60 -23 117 30 Q60 83 3 30" fill="#ffbf66"/><path d="M60 5 Q40 30 60 55 Q80 30 60 5" fill="#281320"/></svg>'
const palm='<svg shape-rendering="crispEdges" class="voidPalm" viewBox="0 0 360 430" aria-hidden="true"><path stroke="#ffa350" stroke-width="4" fill="#1c102f" d="M109 421L114 349 26 229 10 155 47 176 87 228 52 71 69 28 98 62 128 184 119 32 144 2 163 35 174 170 194 28 220 5 235 45 217 187 262 77 293 64 295 104 253 233 311 172 348 159 328 227 249 349 257 421Z"/><path d="M98 254L175 180 252 254 175 326Z" fill="#4b1834" stroke="#ff9348" stroke-width="6"/><path d="M117 254Q176 191 234 254Q176 316 117 254" fill="#ffe193"/><path d="M175 222Q149 254 175 286Q201 254 175 222" fill="#210e27"/></svg>'
const style=document.createElement('style')
style.textContent=`
#handMeter{display:inline-flex;align-items:center;gap:6px;color:#ffe4be;font-size:17px;font-weight:bold;padding:6px 8px;border-radius:7px;background:linear-gradient(90deg,#733653 var(--fill),#212437 var(--fill));border:1px solid #77546b}
#handMeter svg{width:31px}#handMeter.full{border-color:#ffc264;box-shadow:0 0 14px #ff772577}
#handDialog{margin:auto;padding:0;border:0;color:#fff;background:none;width:min(90vw,810px);overflow:visible;text-align:center;font-family:inherit}
#handDialog::backdrop{background:#060412cd;animation:blackout .42s ease-out}
#handDialog .eye{margin:auto;width:96px;filter:drop-shadow(0 0 18px #f54);animation:blinkHand .45s ease-out}
#handDialog h2{font-size:clamp(23px,2.2vw,34px);color:#ffda98;margin:0 0 8px}
#handDialog p{margin:0 0 22px;font-size:18px}
#handDialog .powers{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
#handDialog button{font:inherit;cursor:pointer;background:#191931;border:1px solid #9b83b7;color:#eee;padding:18px 12px;border-radius:10px;line-height:1.5;white-space:normal}
#handDialog .handEstimate{display:block;margin:8px auto 0;color:#a3e6ff;font-size:16px;font-weight:bold;font-variant-numeric:tabular-nums;word-break:keep-all}
#handDialog .studyLimit{display:block;color:#ffc695;font-weight:bold;font-size:16px}
#handDialog .powers button{word-break:keep-all}
@media(max-height:660px){#handDialog[open] .eye{display:none}#handDialog .powers button{padding:8px}}
@media(prefers-reduced-motion:reduce){#handDialog .eye,#handDialog::backdrop{animation:none}}
#handDialog button:hover,#handDialog button:focus-visible{border-color:#ffd383;background:#3d2948}
#handDialog strong{display:block;color:#ffd18a;font-size:24px;margin-bottom:6px}
#handDialog [data-power=hold]{grid-column:1/-1;justify-self:center;padding:8px 18px;background:#131726}
#handDialog [data-power=hold] strong{display:inline;font-size:17px;margin-right:12px}
.handImpact{position:fixed;inset:0;pointer-events:none;z-index:999999;display:grid;place-items:center;background:radial-gradient(#ff913c9e,transparent 70%);animation:handOut .82s both;overflow:hidden;--a:#ff9752;--b:#e33117}
.voidPalm{height:96vh;filter:drop-shadow(0 0 24px var(--b));animation:handFall .7s both}
.handImpact i{position:absolute;left:50%;top:50%;width:8vw;height:3vw;background:#ffe497;clip-path:polygon(0 50%,100% 0,75% 80%);animation:shatter .48s .24s both;background:var(--a)}

.handImpact[data-cue=guard],.handImpact[data-cue=raise]{--a:#94f9ff;--b:#137bba;background:radial-gradient(#67dfff80,transparent 70%)}
.handImpact[data-cue=rage]{--a:#ffca4a;--b:#c62757}
.handImpact .voidPalm path:first-child{stroke:var(--a)}
.handImpact .voidPalm path:nth-child(3){fill:var(--a)}
.handImpact:before,.handImpact:after{content:"";position:absolute;width:56vmin;aspect-ratio:1;border-radius:50%;border:5px double var(--a);box-shadow:0 0 36px var(--b),inset 0 0 30px var(--b);animation:handRing .52s .24s both}
.handImpact:after{animation-delay:.29s;border-width:1px}
.handImpact .handSigil{shape-rendering:crispEdges;aspect-ratio:1;height:73vmin;position:absolute;width:73vmin;color:#ffdb9d;filter:drop-shadow(0 0 9px #fb5b14);animation:sealSnap .38s both}
@keyframes sealSnap{0%{opacity:0;transform:scale(1.25)}59%{opacity:1;transform:scale(.9) rotate(18deg)}68%{filter:brightness(3)}100%{opacity:0;transform:scale(1.3) rotate(12deg)}}
@keyframes handRing{from{opacity:0;transform:scale(.3)}12%{opacity:1}to{transform:scale(3);opacity:0}}
@keyframes shatter{from{transform:rotate(var(--r)) scale(0)}to{transform:rotate(var(--r)) translateX(43vw);opacity:0}}
@keyframes blackout{from{background:#030107}}
@keyframes blinkHand{from{transform:scaleY(.02)}}
@keyframes handFall{0%{transform:translateY(-70%) scale(1.6);opacity:0}26%{transform:translateY(-12%) scale(1.16)}35%{transform:scale(.82)}47%{transform:scale(.98)}100%{transform:scale(.93)}}
@keyframes handOut{0%,25%{opacity:1;background-color:#060213cf}31%{background-color:#fff5c981}43%,60%{opacity:1;background-color:transparent}100%{opacity:0}}
`
document.head.append(style)
const meter=document.createElement('span')
meter.id='handMeter'
meter.title='마왕의 손 · '+handChargeRules().join(' / ')
document.querySelector('#hearts').before(meter)
export function gauge(s){
 const amount=s.hand||0
 meter.style.setProperty('--fill',amount+'%')
 meter.classList.toggle('full',amount===100)
 meter.innerHTML=eye+'<span class="powerTrack"><i><b>'+amount+'%</b></i></span>'
}
function studyScope(c,study,key){
 // Only dim the research bonus. The original power is still available.
 const id=study.key
 if(id==='burst'&&!c.regularCount)return {reason:'방벽 폭발 대상 없음'}
 if(id==='roar')return c.roarCount?{scope:'주변 일반 적 '+c.roarCount+'명'}:{reason:'귀환 지점 주변 일반 적 없음'}
 if(id==='veil')return c.injured?{scope:'부상자 '+c.injured+'명'}:{reason:'부상자 없음'}
 if(id==='sanctuary'&&key==='raise')return {scope:'귀환 포함 아군 '+(c.alive+c.raiseIds.length)+'명'}
 if(id==='judgment')return c.judgmentCount?{scope:'예상 처형 '+c.judgmentCount+'명'}:{reason:'예상 처형 대상 없음'}
 if(key==='raise')return {scope:'귀환 '+c.raiseIds.length+'명'}
 if(key==='break'&&id!=='rest'){
   if(!c.regularCount)return {reason:'일반 적 없음'}
   return {scope:id==='dominate'?'일반 적 1명':'일반 적 '+c.regularCount+'명 생존'}
 }
 return {scope:'생존 아군 '+c.alive+'명'}
}
function estimate(c,key){
 const p=c.preview
 if(!p)return ''
 const n=value=>value.toLocaleString('ko-KR')
 switch(key){
  case 'guard':return '예상 보호막 합계 +'+n(p.guardShield)
  case 'raise':return '예상 부활 체력 합계 '+n(p.raiseHP)
  case 'rage':return '가속 대상 '+p.rageAttackers+'명'
  case 'break':return c.casting?'예상 적 체력 −'+n(p.breakHP)+(p.breakShield?' · 보호막 −'+n(p.breakShield):''):'시전 없음 · 기절과 방어 약화'
  default:return ''
 }
}
export function studyImpact(study,key,c,sound,fx=true,speed=1,skip=false){
 if(study?.rank!==4||!study.keys.includes(key))return false
 const {scope,reason}=studyScope(c,study,key)
 if(reason)return false
 const detail=study.key==='sanctuary'?'3초간 저체력 아군 피해 감소':
  study.key==='dominate'?'일반 적 1명 · 3초간 지배':scope
 return ultimateCue(study,detail,sound,fx,speed,skip)
}
export function promptHand(c,commit,restored=false,skip=false,{study,portraits}={}){
 const d=document.createElement('dialog')
 d.id='handDialog'
 d.setAttribute('aria-label','마왕의 손')
 const powers=choices(c)
 const hold=powers.find(([key])=>key==='hold')
 hold[2]='이번 전투 재선택 불가 · 100% 유지 · '+(skip?'결과로 이동':'전투 계속')
 if(!c.casting)powers.unshift(powers.splice(1,1)[0])
 d.innerHTML='<div class="eye">'+eye+'</div><h2 tabindex="-1" autofocus>마왕의 손 · '+c.reason+'</h2><p>아군 생존 '+c.alive+' / '+c.total+'　·　남은 적 체력 '+Math.ceil(c.hp).toLocaleString('ko-KR')+'</p><div class="handWait">선택할 때까지 정지 · 권능 사용 시 100% 소모</div><div class="powers">'+powers.map(([key,name,detail])=>'<button data-power="'+key+'"><strong>'+name+'</strong>'+detail+'</button>').join('')+'</div>'
 for(const button of d.querySelectorAll('[data-power]')){
  const value=estimate(c,button.dataset.power)
  if(value){
   const preview=document.createElement('span')
   preview.className='handEstimate'
   preview.textContent=value
   button.append(preview)
  }
 }
 if(portraits){
  d.querySelector('[data-power=raise]')?.insertAdjacentHTML('beforeend','<span class="revivePreview">'+portraits+'</span>')
 }
 if(study){
  const caption=document.createElement('div')
  caption.className='handStudy'
  caption.textContent='장착 연구 · '+study.name
  d.querySelector('.handWait').after(caption)
  let matched=false
  for(const button of d.querySelectorAll('[data-power]')){
   const key=button.dataset.power
   if(!study.keys.includes(key))continue
   const {scope,reason}=studyScope(c,study,key)
   matched=true
   const note=document.createElement('span')
   note.className='studyBonus'
   if(!reason)button.classList.add('studied')
   note.textContent=reason?reason+' · 기본 효과만':scope+' · '+study.effect
   if(['residue','burst','judgment','warp','roar','dominate'].includes(study.key)){
    const limit=document.createElement('span')
    limit.className='studyLimit'
    limit.textContent='일반 적 전용 연구 · 보스 제외'
    note.prepend(limit)
   }
   button.append(note)
  }
  if(!matched)caption.textContent+=c.dead?' · 전사자가 있어 수호 대신 귀환':' · 전사자가 없어 귀환 대신 수호'
 }
 if(restored){
  const notice=document.createElement('div')
  notice.className='handResume'
  notice.id='handResume'
  notice.textContent='전투를 불러왔어요. 마왕의 손을 선택해 주세요.'
  d.setAttribute('aria-describedby',notice.id)
  d.querySelector('h2').after(notice)
 }
 d.oncancel=e=>e.preventDefault()
 // Enter held on Skip and Space intended for Pause must never spend the gauge.
 d.onkeydown=e=>{
  e.stopPropagation()
  if((e.key==='Enter'||e.code==='Space') &&
     (e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||!e.target.closest('button')))e.preventDefault()
 }
 d.onclick=e=>{
  e.stopPropagation()
  const b=e.target.closest('button')
  if(!b||!d.open)return
  const resume=commit(b.dataset.power)
  if(!resume){d.querySelector('p').textContent='저장 실패 · 저장 공간을 확인한 뒤 다시 선택하세요';return}
  d.close();d.remove();resume()
 }
 document.body.append(d);d.showModal()
}
export function handImpact(key,shatter,sound){
 const f=document.createElement('div')
 f.className='handImpact'
 f.dataset.cue=key
 const seal='<svg class="handSigil" viewBox="-100 -100 200 200" fill="none" stroke="currentColor" stroke-width="2"><circle r="96"/><circle r="86" stroke-dasharray="2 5"/><path d="M0 -85L74 42H-74Z M0 85L74 -42H-74Z"/><circle r="46"/></svg>'
 f.innerHTML=palm+(shatter?seal+Array.from({length:26},(_,i)=>'<i style="--r:'+i*13.85+'deg;width:'+(3+i%7)+'vw"></i>').join(''):'')
 document.body.append(f)
 setTimeout(()=>{if(f.isConnected)sound(shatter?'handShatter':'handStrike')},240)
 setTimeout(()=>f.remove(),830)
}
