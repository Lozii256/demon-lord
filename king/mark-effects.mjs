// A reaction is emitted when combat resolves it. Never schedule from future frames.
const palette = {
  '맹독':['venom','#97ff73'], '전염':['venom','#bbff63'], '가시 반사':['spike','#ffcd79'],
  '약점 포착':['focus','#ff8964'], '잔상':['echo','#91edff'], '희생':['guard','#70ffe2'],
  '최후의 발악':['spike','#ff795e'], '마력 역류':['burst','#c695ff'],
  '과잉 치유':['guard','#7ee3ff'], '과충전':['echo','#ffda70'],
  '불안정한 마력':['burst','#c2acff'], '고통의 축복':['spike','#ff79a2'], '상흔':['focus','#ff8397']
}
const center='translate(-50%,-50%) '
export function markEffects() {
  const cooldown=new Map()
  let lastLabel=-30, lastSound=-30, caption, labelPriority=0
  return (e,x,y,tx,ty,fx,speed,sound)=>{
    const name=e.source
    const style=palette[name]
    if (!style) return
    const [shape,color]=style
    const key=name+e.b
    if(!e.chain && e.t<(cooldown.get(key)??0))return
    cooldown.set(key,e.t+7*speed)
    const node=fx('markFlash '+shape,tx,ty,[
      {transform:center+'scale(.48)',opacity:.6},
      {transform:center+'scale(1)',opacity:1,offset:.4},
      {transform:center+'scale(1.3)',opacity:0}
    ],440)
    node.dataset.mark=name
    node.style.setProperty('--tone',color)
    if(shape==='venom'||shape==='spike'){
      const count=speed===3?3:6
      for(let i=0;i<count;i++){
        const angle=i*Math.PI*2/count
        const dx=Math.cos(angle)*42,dy=shape==='venom'?-35-i*5:Math.sin(angle)*42
        const bit=fx('markBit',tx,ty+10,[
          {transform:center+'rotate('+angle+'rad)'},
          {transform:center+'translate('+dx+'px,'+dy+'px) rotate('+angle+'rad)',opacity:0}
        ],480)
        bit.style.background=color
        if(shape==='spike')bit.style.width='14px'
      }
    }
    if((name==='잔상'||name==='가시 반사')&&speed<3){
      const dash=fx('markTrail',x,y,[
        {transform:center+'rotate('+Math.atan2(ty-y,tx-x)+'rad)'},
        {transform:center+'translate('+(tx-x)+'px,'+(ty-y)+'px) rotate('+Math.atan2(ty-y,tx-x)+'rad)', opacity:0}
      ],240)
      dash.style.background=color
    }
    const chain = e.chain || (name==='전염' ? '중독 → 전염' : name==='약점 포착' ? '치명타 → 약점 포착' : '')
    const priority = chain ? 2 : ['과충전','최후의 발악','마력 역류'].includes(name) ? 1 : 0
    if(e.chain && speed<3 && e.t-lastSound>14*speed){
      const halo=fx('comboHalo',tx,ty,[
        {transform:center+'scale(.4)',opacity:1},
        {transform:center+'scale(1.45)',opacity:0}
      ],470)
      halo.style.color=color
      sound('cast')
      lastSound=e.t
    }
    if(speed<3 && (e.t-lastLabel>=14*speed || priority>labelPriority)){
      caption?.remove()
      caption=fx(chain?'markCaption chain':'markCaption',tx,Math.max(32,ty-74),[
        {transform:center},{transform:center+'translateY(-6px)',offset:.7},{transform:center+'translateY(-16px)',opacity:0}
      ],chain?940:690,chain||name)
      caption.style.color=color
      lastLabel=e.t
      labelPriority=priority
    }
    if(e.t-lastSound>14*speed&&['과충전','전염','최후의 발악'].includes(name)){
      sound(name==='최후의 발악'?'heavy':'cast')
      lastSound=e.t
    }
  }
}
