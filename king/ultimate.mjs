// Cosmetic only. Paint on a small integer grid, isolated from combat time and RNG.
const themes={
 judgment:['#ff966c','#e33436','handShatter'],
 sanctuary:['#ffe584','#d48226','bossImpact-light'],
 dominate:['#d6acff','#904bde','bossImpact-void']
}
const sheet=document.createElement('style')
sheet.textContent=`
.ultimateCue{position:fixed;top:12%;left:50%;transform:translateX(-50%);pointer-events:none;z-index:1000001;text-align:center;color:var(--tint);font-weight:bold;line-height:1.4;word-break:keep-all;width:min(88vw,420px)}
.ultimateCue canvas{display:block;width:min(52vmin,360px,100%);height:auto;margin:auto;image-rendering:pixelated;filter:drop-shadow(0 0 7px var(--glow));background:radial-gradient(#151327ca,transparent 70%)}
.ultimateCue .ultimateLabel{display:inline-block;border:1px solid var(--tint);background:#100e20f7;box-shadow:0 3px 10px #070315ad,inset 0 -2px var(--glow);padding:5px 16px 7px;font-size:clamp(16px,2.8vmin,22px)}
.ultimateCue small{display:block;color:#fff0cd;font-size:15px}
.ultimateCue.isUnlock{top:22%}
.ultimateCue.isUnlock canvas{width:min(64vmin,100%)}
`
document.head.append(sheet)

function frame(ctx,key,t){
 const [light,mid]=themes[key],white='#fffbe0',ink='#150d2b'
 ctx.clearRect(0,0,160,84)
 function rect(x,y,w,h,c){
  ctx.fillStyle=c
  ctx.fillRect(Math.round(x),Math.round(y),w,h)
 }
 function spark(x,y,r){
  rect(x-r,y,r*2+1,1,light);rect(x,y-r,1,r*2+1,light);rect(x-1,y-1,3,3,white)
 }
 const charge=Math.min(1,t*3),burst=Math.max(0,(t-.33)*1.5)
 const radius=charge*31+burst*7
 for(let i=0;i<104;i++){
  const a=i*Math.PI/52
  rect(79+radius*Math.cos(a),41+radius*Math.sin(a),2,2,i%13?mid:light)
  if(i%13===0)spark(80+radius*Math.cos(a),42+radius*Math.sin(a),3)
 }
 for(const sign of [-1,1]){
  ctx.save()
  ctx.translate(80,42);ctx.scale(sign,1)
  if(key==='judgment'){
   // Twin-edged blade plunges through a cracked seal.
   for(let i=0;i<4;i++){
    rect(5+i*5,-13-i*2,6,6,ink);rect(5+i*5,-13-i*2,5,4,light)
    rect(6+i*5,-11-i*2,4,2,mid)
   }
   const y=Math.round(-42*(1-charge))
   rect(0,y-34,3,22,light);rect(0,y-32,2,19,mid)
   rect(0,y-11,6,29,ink);rect(0,y-10,5,28,light)
   rect(0,y-8,3,29,sign>0?mid:white)
   rect(0,y+21,2,4,white)
   if(burst>0)for(let i=0;i<11*burst;i++){
    rect(3+5*i,24-i%3*3,6,2,i%2?white:light)
   }
  }else if(key==='sanctuary'){
   // Feathered wings unfold behind the shield.
   for(let i=0;i<5;i++){
    const x=12+Math.round((34-4*i)*charge)
    for(let j=0;j<4;j++){
     rect(10,-10+5*i-j*3,x-9+j*2,3,j===3?white:j===2?light:mid)
    }
   }
   for(let i=0;i<8;i++){
    const w=18-Math.max(0,i-3)*3
    rect(0,-13+4*i,w,4,light);rect(0,-13+4*i,w-3,4,mid)
    if(i)rect(0,-13+4*i,w-5,4,'#283b62')
   }
   rect(0,-10,2,23,white);rect(0,-4,9,4,white)
   rect(0,-24,14,2,white);rect(13,-27,5,3,light);rect(0,-29,14,2,white)
  }else{
   // Chains close from both sides as the sovereign eye opens.
   for(let i=0;i<6;i++){
    const x=24+i*8+Math.round(46*(1-charge)),y=i%2?2:-2
    rect(x,y-4,14,9,mid);rect(x+2,y-2,10,5,ink)
    rect(x+1,y-4,12,2,light);rect(x+9,0,7,2,white)
   }
   for(let i=0;i<7;i++){
    const h=2+Math.round((6-i)*2*charge)
    rect(i*4,-h-2,4,h*2+4,mid);rect(i*4,-h,4,h*2,light)
   }
   rect(0,-11,3,22,ink);rect(0,-7,5,14,ink)
   rect(0,-21,14,3,light);rect(11,-26,4,5,mid);rect(0,-28,2,7,white)
  }
  ctx.restore()
 }
 if(key==='judgment')spark(80,29,6)
 if(key==='dominate')spark(80,40,2)
 if(burst>0)for(let i=0;i<18;i++){
  const a=i*Math.PI/9+.17,d=18+burst*(30+i%4*13)
  rect(79+d*Math.cos(a),41+d*Math.sin(a)*.6,3,2,i%2?light:white)
 }
}

export function ultimateCue(node,text,sound,fx,speed,skip,unlock=false){
 const theme=themes[node?.key]
 if(!theme)return false
 const host=unlock?document.querySelector('#nodePane[open]'):document.body
 if(!host)return false
 host.querySelector('.ultimateCue')?.remove()
 const cue=document.createElement('div')
 cue.className='ultimateCue'+(unlock?' isUnlock':'')
 cue.setAttribute('role','status')
 cue.dataset.study=node.key
 cue.style.setProperty('--tint',theme[0]);cue.style.setProperty('--glow',theme[1])
 const moving=fx&&!skip&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const duration=unlock?2400:skip?720:Math.max(740,1300/Math.max(1,speed))
 if(moving){
  const canvas=document.createElement('canvas')
  canvas.width=160;canvas.height=84;canvas.setAttribute('aria-hidden','true')
  cue.append(canvas)
  const ctx=canvas.getContext('2d'),start=performance.now()
  const draw=()=>{
   if(!cue.isConnected)return
   const t=Math.min(1,(performance.now()-start)/(duration*.78))
   frame(ctx,node.key,t)
   if(t<1)setTimeout(draw,55)
  }
  setTimeout(draw,0)
  cue.animate([{opacity:1,offset:.78},{opacity:0}],duration)
 }
 const label=document.createElement('div'),detail=document.createElement('small')
 label.className='ultimateLabel'
 label.textContent=(unlock?'궁극 연구 해금 · ':'궁극 발동 · ')+node.name
 detail.textContent=text
 label.append(detail);cue.append(label);host.append(cue)
 if(!skip)sound(theme[2])
 setTimeout(()=>cue.remove(),duration)
 return true
}

export function showStudyUnlock(study,sound,fx=true){
 return ultimateCue(study,'시연 · '+study.effect,sound,fx,1,false,true)
}
