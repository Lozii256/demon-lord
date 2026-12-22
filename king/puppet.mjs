// Artist-authored resting and contact poses share a foot anchor. Between the
// keys, move individual rigid parts about hips, ankles, shoulders and hands.
// Positions below are in the original 80 x 80 plate's coordinate system.
const clamp = x => Math.max(0,Math.min(1,x))
const sin = Math.sin, cos = Math.cos
const hips = [
  [35,39,43,40,38,42,40],
  [41,41,42,42,42,44,43],
  [43,39,39,39,38,41,39],
  [43,43,42,42,43,43,41],
  [45,43,44,43,42,42,41],
]

function pivot(c,x,y,r) {
  c.translate(x,y); c.rotate(r); c.translate(-x,-y)
}

function makeLayer(src,mask) {
  const layer = document.createElement('canvas')
  layer.width=layer.height=80
  const c=layer.getContext('2d')
  c.drawImage(src,0,0)
  if (mask) {
    c.globalCompositeOperation='destination-in'
    c.beginPath()
    mask.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y))
    c.closePath()
    c.fill()
  }
  return layer
}

function split(sheet) {
  const {family:f,row:r,grade:g,idle}=sheet
  const hip=hips[f][r]+(f===0 && g>0 ? 5 : 0)
  // Isolate weapons that cross in front of a boot; keep skirts whole.
  let mask, joint
  if (f===0 && r<2) {
    joint=[hip+8,43]
    mask=[[hip+7,41],[hip+12,44],[80,42],[80,80],[hip+19,80],[hip+9,58]]
  } else if (f===4 && (r===0 || r===1)) {
    joint=[hip-12,52]
    mask=[[hip-19,49],[hip-10,49],[hip-7,55],[hip+10,75],[hip+10,77],[hip+1,77],[hip-18,58]]
  } else if (f===1 && (r<2||r===3||r===4)) {
    joint=[hip+6,46]
    mask=[[hip+7,46],[80,46],[80,78],[hip+13,78],[hip+9,60]]
  } else if (f===2 && r===0) {
    joint=[hip+1,46]
    mask=[[hip-4,39],[hip+5,37],[hip+10,47],[hip+3,53],[hip-7,47]]
  }
  const body=makeLayer(idle)
  let arm
  if (mask) {
    arm=makeLayer(idle,mask)
    const c=body.getContext('2d')
    c.globalCompositeOperation='destination-out'
    c.drawImage(arm,0,0)
    // Small overlap inside the grip keeps the wrist joined as it pivots.
    c.globalCompositeOperation='destination-over'
    c.fillStyle=f===2?'#d5b488':'#251729'
    c.fillRect(joint[0]-2,joint[1]-2,5,6)
    // The demon's resting blade obscures a boot. Lay in the hidden armour
    // before rotating the blade, using the same palette as the cuirass.
    if(f===4) {
      const shade=['#544551','#493d49','#483049','#38233d'][g]
      const plate=['#b6acba','#998c90','#b390c3','#d29c4b'][g]
      const layer=document.createElement('canvas')
      layer.width=layer.height=80
      const b=layer.getContext('2d')
      const boot=(x,y,w,h,color)=>{b.fillStyle=color;b.fillRect(hip+x,y,w,h)}
      for(const x of [-10,2]){
        boot(x,54,8,20,'#180f21')
        boot(x,72,11,4,'#180f21')
        boot(x+1,56,6,8,'#332939')
        boot(x+1,64,6,3,shade)
        boot(x+2,64,4,1,plate)
        boot(x+2,68,5,4,shade)
        boot(x+1,72,8,2,shade)
        boot(x+3,72,4,1,plate)
      }
      c.drawImage(layer,0,0)
    }
  }
  return { body,arm,joint,hip }
}

function legs(c,body,hip,phase,walk,brace,drop,family) {
  const edge=family===4?60:57
  const width=family===4?17:family===0?11:12
  // Cloaks trail the hips, while the planted foot travels back relative to the body.
  for(const side of [-1,1]) {
    const out=hip+side*width
    const foot=hip+side*width*.48
    const swing=sin(phase)*side*walk
    const up=Math.max(0,cos(phase)*side)*walk
    const dx=8*swing+side*brace*2.2
    const lift=5*up*up
    const left=side<0?0:out
    const w=side<0?out:80-out
    c.save()
    pivot(c,hip,edge,walk*(.1+.06*sin(phase))-.04*brace)
    c.drawImage(body,left,edge-1,w,81-edge,left,edge+drop-1,w,81-edge)
    c.restore()
    const x=side<0?out:hip
    const knee=edge+7
    c.save()
    c.translate(0,drop)
    pivot(c,foot,edge,-dx*.053-up*.26)
    c.drawImage(body,x,edge-2,width,12,x,edge-2,width,12)
    c.restore()
    c.save()
    c.translate(dx*.54,-lift+drop*.4)
    pivot(c,foot,knee,-dx*.046+up*.35)
    c.drawImage(body,x,knee-3,width,80-knee+3,x,knee-3,width,80-knee+3)
    c.restore()
  }
}

function stroke(c,points,color,w) {
  c.beginPath()
  c.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  c.strokeStyle=color; c.lineWidth=w; c.lineJoin='round'; c.stroke()
}

// Manual bow grip, nock and limbs: draw to the cheek, snap to the brace,
// let the bow tip settle. The flying arrow is owned by the event timeline.
export function bowPose(s,draw) {
  // Keep the string drawn through the last wind-up frame. The projectile
  // leaves at elapsed = 0, not when the attack starts to gain speed.
  const tension = s.elapsed < 0 ? clamp(s.wind+s.drive) : 0
  const settle = s.elapsed >= 0 ? s.follow : 0
  const hand = 5+16*draw-1.5*settle
  return {hand,grip:hand-4-15*tension,bend:4+5*tension,
    angle:s.aim*draw+(1-draw)*.9-.12*settle,tension}
}
function drawBow(c,x,s,draw) {
  c.save()
  c.translate(x,42)
  const {hand,grip,bend,angle,tension}=bowPose(s,draw)
  c.rotate(angle)
  const bow=[hand-bend-3,-21,hand-bend,-17,hand-1,-10,hand,0,hand-1,10,hand-bend,17,hand-bend-3,21]
  stroke(c,bow,'#281429',3.6)
  stroke(c,bow,s.skill?'#8dffff':'#ffca74',1.75)
  stroke(c,[hand-bend-3,-21,grip,0,hand-bend-3,21],'#fff4ca',.9)
  const arm=[0,1,hand*.45,4*(1-draw),hand,0]
  stroke(c,arm,'#261525',5.6);stroke(c,arm,'#946646',3)
  if (s.elapsed<0) {
    stroke(c,[grip,0,grip+32,0],'#fff7cb',1.3)
    stroke(c,[grip+27,-2,grip+33,0,grip+27,2],'#b8fff1',1.8)
  }
  const pull=[-5,3,-10*tension,2,grip,0]
  stroke(c,pull,'#221629',5);stroke(c,pull,'#755035',2.7)
  c.fillStyle='#ffcabb';c.fillRect(grip-1,-1,3,3)
  c.restore()
}

function focus(c,s,f,power) {
  if(!s.fx || power<.05) return
  c.save()
  c.translate((f===2 ? 49 : 63)+s.drive*(f===2?12:4), (f===2 ? 37 : 39) - 9*s.wind)
  const color=['#a1e6ff','#cb9fff','#ffdc78','#ff4767','#ff9852'][f]
  c.globalAlpha=power
  if (s.skill) {
    c.save()
    c.rotate(s.elapsed*.18)
    for(let i=0;i<4;i++) {
      c.rotate(Math.PI/2)
      const d=6+10*s.wind+5*s.follow
      c.fillStyle=color;c.fillRect(d-1,-1,2.5,2.5)
    }
    c.restore()
  }
  c.rotate(s.elapsed*.47)
  const r=(s.skill?9:5)*power
  for(const dir of [-1,1]) {
    stroke(c,[dir*r,0,0,0,0,dir*r],color,3.3)
    stroke(c,[dir*r,0,0,0,0,dir*r],'#fff',1.5)
  }
  c.restore()
}

function swing(c,s,f,hip,scale) {
  // The edge travels down through contact. The sweep belongs to the weapon,
  // not to the victim, so clustered targets never trigger multiple swings.
  if(!s.fx || s.elapsed < -1.2 || s.elapsed>1.8) return
  c.save()
  c.translate(hip+3,76-27/scale)
  // Artwork is normalized independently per pose. Keep the sweep in screen units.
  c.scale(1/scale,1/scale)
  c.rotate(s.aim)
  const end=-1.28+clamp((s.elapsed+1.15)/2.25)*2.42
  const r=(f===4 ? 41 : 37)+(s.skill?5:0)
  c.globalAlpha=Math.min(1, (s.elapsed+1.2)*1.65, (1.8-s.elapsed)*.85)
  c.beginPath()
  c.arc(0,0,r,end-1.23,end)
  c.arc(0,0,r-5,end,end-.02,true)
  c.quadraticCurveTo(r*.78*cos(end-.64),r*.78*sin(end-.64),r*cos(end-1.23),r*sin(end-1.23))
  c.fillStyle=f===3?'#ff5173':f===4?'#ffad42':'#b4eeff'
  c.fill()
  c.beginPath();c.arc(0,0,r,end-.93,end)
  c.lineWidth=1.7;c.strokeStyle='#fff7df';c.stroke()
  c.restore()
}

export function makePuppet(el,img,sheet,fx) {
  const {family:f,row:r}=sheet
  const canvas=document.createElement('canvas')
  canvas.className='fighterMotion'
  // Pad the weapon side of wide attack plates, keeping the feet at (144,190).
  const extra = Math.max(0, Math.ceil(80*sheet.attackScale+34-144))
  canvas.width=288+extra;canvas.height=208
  if (extra) {
    canvas.style.width=(canvas.width*.4)+'px'
    canvas.style.left='calc(50% + '+(extra*.2)+'px)'
    canvas.style.transformOrigin='57.6px 91.35%'
  }
  canvas.setAttribute('aria-hidden','true')
  const c=canvas.getContext('2d')
  el.insertBefore(canvas,img.nextSibling)
  const draw = s => {
    if(!sheet.idle.naturalWidth) return
    if (!sheet.parts) sheet.parts=split(sheet)
    if (!img.style.visibility) img.style.visibility='hidden'
    const {body,joint,arm,hip}=sheet.parts
    const {wind,drive,follow,walk,phase,hurt}=s
    const bow=s.bow && f===1 && !!arm
    const cast=s.cast || (f===2 && r!==6) || (s.skill && f===3 && [2,5,6].includes(r))
    const heavy=f===4
    const draw=clamp(wind+drive+follow*.67)
    const breath=s.frozen?0:sin(s.time*.206+s.offset)*(1-draw)*(1-walk)
    // Arms and stance settle together. Keep the foot anchor and hit tick fixed.
    const recovery=s.frozen ? 0 : follow*(1-drive)
    const brace=wind+drive*.4+(heavy?.45:.18)*recovery
    const rise=walk*2.6*sin(phase)**2
    const shift=(s.ranged ? -2*wind+(cast?3:-2)*drive-(bow?2:0)*recovery : -(heavy?5:4)*wind+
      (heavy?11:14)*drive+2*follow)-hurt*(s.active?1.5:3)
    const lean=walk*s.lean*.14+(cast?-.06:-.13)*wind+(s.ranged?.035:.14)*drive-.08*hurt
    const drop=(cast?-1.8:heavy?3.2:2.1)*wind+follow*.9+(heavy?1.6:0)*recovery-rise+breath*.65
    const keyPose=!bow && f!==2 && s.active && s.elapsed>=-.65 && s.elapsed<1.95 && sheet.attack.naturalWidth
    const scale=keyPose?sheet.attackScale:sheet.idleScale
    c.resetTransform()
    c.clearRect(0,0,canvas.width,canvas.height)
    c.translate(144+shift*2,190)
    c.scale(2*scale,2*scale)
    c.translate(-40,-76)
    if (keyPose) {
      // Preserve the actual drawn lunge and its silhouette through contact.
      c.save()
      pivot(c,40,76,(drive-.72)*.12+follow*.04+s.aim*.16)
      c.drawImage(sheet.attack,0,0)
      c.restore()
    } else {
      const robe=f===2 || (f===0 && r>=5)
      if (robe) c.drawImage(body,0,53,80,27,0,53,80,27)
      else legs(c,body,hip,phase,walk,brace,drop,f)
      c.save()
      c.translate(0,robe ? Math.max(-1.1,drop) : drop)
      pivot(c,hip,55,lean+breath*.009+(f===2 ? -.08*wind+.095*drive : 0))
      const seam=robe?56:heavy?61:58
      c.drawImage(body,0,0,80,seam,0,0,80,seam)
      if (bow && draw>.08) drawBow(c,hip+3,s,draw)
      else if(arm) {
        const angle=f===2 ? -.42*wind+.15*drive+.12*follow+s.aim*drive*.45 :
          -.16*walk*sin(phase)-wind*(heavy?1.46:1.05)-follow*.53
        c.translate(heavy?wind*3:f===2?4*drive:0,f===2?-6*wind+2*follow:-wind*2)
        pivot(c,...joint,angle)
        c.drawImage(arm,0,0)
      }
      c.restore()
    }
    if (cast) focus(c,s,f,clamp(wind+drive*.7))
    else if (!s.ranged && s.active) swing(c,s,f,hip,scale)
  }
  return {draw,dispose(){canvas.remove();img.style.visibility=''}}
}
