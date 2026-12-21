import {choices} from './hand.mjs'

const eye='<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M3 30 Q60 -23 117 30 Q60 83 3 30" fill="#ffbf66"/><path d="M60 5 Q40 30 60 55 Q80 30 60 5" fill="#281320"/></svg>'
const palm='<svg class="voidPalm" viewBox="0 0 360 430" aria-hidden="true"><path stroke="#ffa350" stroke-width="4" fill="#1c102f" d="M109 421L114 349 26 229 10 155 47 176 87 228 52 71 69 28 98 62 128 184 119 32 144 2 163 35 174 170 194 28 220 5 235 45 217 187 262 77 293 64 295 104 253 233 311 172 348 159 328 227 249 349 257 421Z"/><path d="M98 254L175 180 252 254 175 326Z" fill="#4b1834" stroke="#ff9348" stroke-width="6"/><path d="M117 254Q176 191 234 254Q176 316 117 254" fill="#ffe193"/><path d="M175 222Q149 254 175 286Q201 254 175 222" fill="#210e27"/></svg>'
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
#handDialog button:hover,#handDialog button:focus-visible{border-color:#ffd383;background:#3d2948}
#handDialog strong{display:block;color:#ffd18a;font-size:24px;margin-bottom:6px}
#handDialog [data-power=hold]{grid-column:1/-1;justify-self:center;padding:8px 18px;background:#131726}
#handDialog [data-power=hold] strong{display:inline;font-size:17px;margin-right:12px}
.handImpact{position:fixed;inset:0;pointer-events:none;z-index:999999;display:grid;place-items:center;background:radial-gradient(#ff913c9e,transparent 70%);animation:handOut .72s both}
.voidPalm{height:96vh;filter:drop-shadow(0 0 20px #ff6127);animation:handFall .55s both}
.handImpact i{position:absolute;left:50%;top:50%;width:8vw;height:3vw;background:#ffe497;clip-path:polygon(0 50%,100% 0,75% 80%);animation:shatter .42s .18s both}
@keyframes shatter{from{transform:rotate(var(--r)) scale(0)}to{transform:rotate(var(--r)) translateX(43vw);opacity:0}}
@keyframes blackout{from{background:#030107}}
@keyframes blinkHand{from{transform:scaleY(.02)}}
@keyframes handFall{from{transform:translateY(-55%) scale(1.5)}35%{transform:scale(.88)}55%{transform:scale(1.03)}}
@keyframes handOut{0%,55%{opacity:1}100%{opacity:0}}
`
document.head.append(style)
const meter=document.createElement('span')
meter.id='handMeter'
meter.title='마왕의 손 · 한 쌍 실패 +20% · 관문 +20% / 보스 +30% / 지역 보스 +50% · 완충 시 위기에 개입'
document.querySelector('#hearts').before(meter)
export function gauge(s){
 const amount=s.hand||0
 meter.style.setProperty('--fill',amount+'%')
 meter.classList.toggle('full',amount===100)
 meter.innerHTML=eye+amount+'%'
}
export function promptHand(c,commit){
 const d=document.createElement('dialog')
 d.id='handDialog'
 d.setAttribute('aria-label','마왕의 손')
 d.innerHTML='<div class="eye">'+eye+'</div><h2>마왕의 손 · '+c.reason+'</h2><p>아군 생존 '+c.alive+' / '+c.total+'　·　남은 적 체력 '+Math.ceil(c.hp).toLocaleString('ko-KR')+'</p><div class="powers">'+choices(c).map(([key,name,detail])=>'<button data-power="'+key+'"><strong>'+name+'</strong>'+detail+'</button>').join('')+'</div>'
 d.oncancel=e=>e.preventDefault()
 d.onkeydown=e=>e.stopPropagation()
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
export function handImpact(shatter,sound){
 const f=document.createElement('div')
 f.className='handImpact'
 f.innerHTML=palm+(shatter?Array.from({length:18},(_,i)=>'<i style="--r:'+i*20+'deg"></i>').join(''):'')
 document.body.append(f)
 setTimeout(()=>{if(f.isConnected)sound(shatter?'bossImpact-light':'bossImpact-quake')},190)
 setTimeout(()=>f.remove(),730)
}
