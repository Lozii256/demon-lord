// Build presentation cues from resolved attacks only. One cue per caster per tick.
export function signatures(log, party) {
  const schedule = new Map(), replaced = new Set(), impacts = new Map()
  for (const events of log) {
    const casters = new Set()
    for (const attack of events) {
      const {a, t} = attack
      if (attack.kind !== '공격' || casters.has(a)) continue
      casters.add(a)
      const u = party.get(a)
      if (!u || u.owner || u.g === 4) continue
      const own = events.filter(e => e.a === a)
      const hits = own.filter(e => e.kind === '피해' && e.value > 0)
      let type, targets, zone
      if (u.origin === 1 && u.job === 3 && u.g < 3) {
        type = 'scope'
        targets = hits.filter(e => ['저격','정밀 저격','관통','왕의 종말'].includes(e.source))
      } else if (u.origin === 0 && u.g === 3 && u.job === 1 && own.some(e => e.kind === '검기')) {
        type = 'blade'
        targets = hits.filter(e => e.source === '관통')
      } else if (u.origin === 0 && u.g === 3 && [2,5].includes(u.job)) {
        zone = own.find(e => e.kind === '범위' && ['화염 폭발','연쇄 폭발','폭격'].includes(e.source))
        if (!zone) continue
        type = 'sigil'
        targets = hits.filter(e => e.source === zone.source)
      } else if (u.origin === 3) {
        type = 'fang'
        targets = hits.filter(e => e.drain && e.source !== '출혈')
      } else continue
      if (!targets.length) continue
      const ids = [...new Set(targets.map(e=>e.b))]
      const heal = type === 'fang' && own.some(e=>e.kind==='흡수' && e.b===a && e.value>0)
      const lead = {scope:8,blade:6,sigil:8,fang:4}[type]
      const cue = {a,t,type,ids,zone,heal,lead}
      for (let i=Math.max(0,t-lead);i<=t+(heal?11:8);i++) {
        if (!schedule.has(i)) schedule.set(i,[])
        schedule.get(i).push(cue)
      }
      if (zone) replaced.add(zone)
      if (type==='scope'||zone) replaced.add(attack)
      for (const hit of targets) replaced.add(hit)
      for (const id of ids) impacts.set(targets.find(e=>e.b===id),type)
    }
  }
  return {schedule,replaced,impacts}
}

// Draw in battle time so pause, replay and speed changes use identical paths.
export function inkLayer(field, schedule, at, coords, actors) {
  const canvas=document.createElement('canvas')
  canvas.className='vfx signature98'
  canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText='inset:0;width:100%;height:100%;z-index:3'
  const w=canvas.width=field.clientWidth, h=canvas.height=field.clientHeight
  const c=canvas.getContext('2d')
  field.append(canvas)
  const tau=2*Math.PI
  const pos=(id,t)=>{
    const u=at(id,t)
    if(!u)return null
    const [x,y]=coords(u)
    return [x,y-32]
  }
  function line(points,color,size=2,fill=false){
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.strokeStyle=c.fillStyle=color
    c.lineWidth=size
    if(fill)c.fill()
    else c.stroke()
  }
  function arc(x,y,r,color,width=2,start=0,end=tau){
    c.beginPath()
    c.arc(x,y,r,start,end)
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke()
  }
  function beam(p,q,outer,inner,width){
    line([p,q],outer,width)
    line([p,q],inner,Math.max(1,width*.36))
  }
  function glint([x,y],size,ink){
    c.save();c.translate(x,y)
    line([[0,-size],[3,-3],[size*.7,0],[3,3],[0,size],[-3,3],[-size*.7,0],[-3,-3]],ink,1,true)
    c.fillStyle='#fff'; c.fillRect(-2,-2,4,4)
    c.restore()
  }
  const posed = new Set()
  const stance = {scope:[-7,4],blade:[-10,-3],sigil:[0,-14],fang:[-6,8]}
  function paint(cue,n){
    const {a,t,type,ids,zone,heal,lead}=cue
    const d=n-t, p=Math.min(1,1+d/lead), fade=Math.max(0,1-d/8)
    const from=pos(a,Math.min(t,n))||pos(a,t)
    const victims=ids.map(id=>pos(id,Math.min(t,n))||pos(id,t)).filter(Boolean)
    if(!from||!victims.length)return
    const [x,y]=from
    const dist=([u,v])=>Math.hypot(u-x,v-y)
    const [tx,ty]=victims.sort((a,b)=>dist(b)-dist(a))[0]
    const angle=Math.atan2(ty-y,tx-x)
    const img=actors.get(a)?.querySelector('img')
    if(img && d<0){
      const [dx,dy]=stance[type]
      img.style.left=dx*p+'px'
      img.style.top=dy*p+'px'
      posed.add(img)
    }
    c.save()
    c.globalAlpha=fade
    if(type==='scope'){
      if(d<0){
        c.setLineDash([8,5]);c.lineDashOffset=-p*30
        beam(from,[tx,ty],'#172847','#fff59b',3);c.setLineDash([])
        const r=39-24*p
        for(let i=0;i<4;i++){
          c.save();c.translate(tx,ty);c.rotate(i*tau/4)
          arc(0,0,r,'#30254b',5,.13,1.44);arc(0,0,r,'#ffeb78',2,.13,1.44)
          beam([r-6,0],[r+8,0],'#352545','#fff8cc',4)
          c.restore()
        }
        glint(from,p*17,'#fff28b')
      }else{
        beam(from,[tx,ty],'#934509', '#ffb92e',9*fade)
        line([from,[tx,ty]],'#fffddd',3*fade)
        for(const v of victims)glint(v,32*fade,'#fff389')
      }
    } else if(type==='blade'){
      c.translate(x,y); c.rotate(angle)
      const length=Math.hypot(tx-x,ty-y)
      const front=d<0?Math.max(0,p*2-1)*length:length+d*3
      if(d<0)arc(0,0,30,'#132b60',7,-2.7,-2.7+p*3)
      if(front){
        line([[0,0],[front-14,-16],[front,0],[front-14,16]],'#163074ab',1,true)
        for(const sign of [-1,1]){
          line([[0,0],[front*.48,sign*9],[front-8,sign*26]],'#086aa6',5)
          line([[0,0],[front*.48,sign*9],[front-8,sign*26]],'#91faff',2)
        }
      }
      c.translate(front,0)
      for(const [ink,size] of [['#112a5e',14],['#19caed',9],['#e8ffff',4]]){
        c.beginPath();c.moveTo(-24,-46);c.quadraticCurveTo(29,0,-24,46)
        c.strokeStyle=ink;c.lineWidth=size;c.stroke()
      }
    } else if(type==='sigil'){
      const [cx,cy]=coords(zone)
      const r=w*.087*zone.value
      c.save();c.translate(cx,cy);c.scale(.67+.33*p,.38+.16*p);c.rotate(p*.7+d*.045)
      c.fillStyle='#45177952';c.beginPath();c.arc(0,0,r,0,tau);c.fill()
      arc(0,0,r,'#411566',6);arc(0,0,r,'#f2baff',2);arc(0,0,r*.81,'#ffa4ee')
      for(let j=0;j<2;j++)line(Array.from({length:4},(_,i)=>{
        const z=(2*i+j)*tau/6;return [r*.8*Math.cos(z),r*.8*Math.sin(z)]
      }),'#ffd5ff',3)
      for(let i=0;i<12;i++){c.rotate(tau/12);c.fillStyle='#fff1ab';c.fillRect(r*.87,-3,r*.09,6)}
      c.restore()
      if(d<0){
        const soul=q=>[x+(cx-x)*q,y-28+(cy-y+28)*q-65*Math.sin(Math.PI*q)]
        const trail=Array.from({length:9},(_,i)=>soul(p*i/8))
        line(trail,'#4b167e',5)
        line(trail,'#ffcbff',2)
        glint(soul(p),14,'#ffb1ff')
        glint([x,y-26],p*21,'#be72ff')
      }
      else for(const [u,v] of victims){
        const rise=62+5*d
        line([[u-14,v+27],[u-10,v-20],[u,v-rise],[u+11,v-16],[u+15,v+27]],'#6824bccc',1,true)
        beam([u,v+24],[u,v-rise+15],'#df78fe','#fffadb',10)
        glint([u,v-rise+10],12,'#fff5bc')
      }
    } else {
      if(d<0)for(const sign of [-1,1]) arc(x,y,12+18*p,'#8f1338',5,angle+sign*1.1-.6,angle+sign*1.1+.6)
      for(const [u,v] of victims){
        if(d>=0&&d<5)for(const k of [-1,1])beam([u+k*12,v-19],[u+k*6,v+14],'#aa1535','#fff4e7',6)
        if(!heal||d<0)continue
        const [rx,ry]=pos(a,n)||from
        for(const k of [-1,1]){
          const q=Math.max(0,Math.min(1,(d-(k+1)*.6)/8))
          const point=f=>[u+(rx-u)*f,v+(ry-v)*f+k*31*Math.sin(Math.PI*f)-12*Math.sin(Math.PI*f)]
          c.globalAlpha=Math.min(1,(12-d)/3)
          const trail=Array.from({length:7},(_,i)=>point(q*i/6))
          line(trail,'#a50743',4)
          line(trail,'#ffbebb',1.5)
          beam(point(Math.max(0,q-.19)),point(q),'#930d34','#ff4f72',7)
          glint(point(q),6,'#ffafaa')
          if(q===1)arc(rx,ry,17+(d-8)*3,'#ff4c71',3)
        }
      }
    }
    c.restore()
  }
  let dirty=false
  return n=>{
    for(const img of posed){
      img.style.removeProperty('left')
      img.style.removeProperty('top')
    }
    posed.clear()
    if(dirty)c.clearRect(0,0,w,h)
    const active=schedule.get(n)||[]
    dirty=active.length>0
    for(const cue of active)paint(cue,n)
  }
}
