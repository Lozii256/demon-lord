import { smoothTracks } from './field.mjs'
import { pixel, sizeFor } from './pixels.mjs'
import { performPixel } from './procedural-motion.mjs'
import { makePuppet } from './puppet.mjs'

const clamp = x => Math.min(1, Math.max(0, x))
const ease = x => { x = clamp(x); return x*x*(3-2*x) }
const mix = (a,b,t) => a+(b-a)*t

// Travel is measured after the front ranks and ranged anchors have settled.
// The parent and the shadow stay on the floor. Only the body rises on toe-off.
export function trackFeet(frames, smooth=true) {
  if(smooth)smoothTracks(frames)
  let last = new Map()
  for (const frame of frames) {
    const current = new Map()
    for (const u of frame.units) {
      const prev = last.get(u.id)
      const distance = prev ? Math.hypot(u.px-prev.px, u.py-prev.py) : 0
      const step = distance < 120 && !u.frozen && !u.root && !u.stun ? distance : 0
      const walk = ease((step-.35)/3.5)
      u.stride = (prev?.stride || 0) + Math.min(step, 9.5) * Math.PI / 24
      u.move = walk
      u.tilt = step ? (u.px-prev.px)/step * (u.side ? -1 : 1) * walk : 0
      u.lift = 0
      u.walk = walk > 0
      if (prev) {
        prev.to = u.stride
        prev.move = (prev.move+walk)/2
        prev.tilt = (prev.tilt+u.tilt)/2
      }
      u.to = u.stride
      current.set(u.id,u)
    }
    last = current
  }
}

// A deterministic envelope for each recorded action. No wall-time timers:
// pause, slow motion, hit stop, fast forward and seeking sample the same pose.
export function sample(cues, time, frozen=false) {
  let best, distance = Infinity
  if (!frozen) for (const cue of cues || []) {
    if (cue.start>time) break
    const gap = Math.abs(time-cue.release)
    if (cue.end>=time && gap<distance) { best = cue; distance = gap }
  }
  if (!best) return { wind:0, drive:0, follow:0, skill:false, active:false }
  const t = time-best.release
  const strike = ease((t+1.35)/1.35)
  return {
    wind:ease((time-best.start)/Math.max(1,best.release-best.start-1.35))*(1-strike),
    drive:strike*(1-ease(t/3.5)),
    follow:ease(t/1.35)*(1-ease((t-1.35)/2.65)),
    elapsed:t, skill:best.skill, active:true, target:best.target, kind:best.kind,
  }
}

function image(src) {
  const img = new Image()
  img.src = src
  return img
}

export function choreograph(clip, actors, fx, reduced=false) {
  const rigs = new Map(), sheets = new Map()
  const info = new Map(clip.initial.map(u=>[u.id,u]))
  const fallen = new Map(), hurt = new Map()
  for (const e of clip.events) {
    if (e.kind==='사망') fallen.set(e.b,e.t)
    if (e.kind==='피해' && e.value>0) {
      if (!hurt.has(e.b)) hurt.set(e.b,[])
      hurt.get(e.b).push(e.t)
    }
  }
  function mount(u,el) {
    const img = el.querySelector(':scope > img.pixel')
    if (!img) return
    const id = +img.dataset.skin
    const data = info.get(u.id) || u
    const ranged = data.range>=2 || [1,5,7,9,10,13,14].includes(data.k)
    const bow = ranged && [1,5,13].includes(data.k)
    const rig = { img, el, ranged, bow, cast:ranged&&!bow, side:!!u.side }
    if (id>=1000) {
      const key=(id-1000)%140
      let sheet=sheets.get(key)
      if(!sheet) {
        sheet = { idle:image(pixel(id)), attack:image(pixel(id,5)),
          idleScale:+sizeFor(id), attackScale:+sizeFor(id,5),
          family:Math.floor(key/28), row:Math.floor(key/4)%7, grade:key%4 }
        sheets.set(key,sheet)
      }
      rig.puppet = makePuppet(el,img,sheet,fx)
    }
    rigs.set(u.id,rig)
    return rig
  }
  function clear(rig) {
    rig.el.classList.remove('hitWhite')
    rig.puppet?.dispose()
    if (!rig.puppet) {
      rig.img.style.translate=''
      rig.img.style.rotate=''
      rig.img.style.transformOrigin=''
      delete rig.img.dataset.motion
    }
  }
  clip.dispose = () => {
    clip.clearImpacts?.()
    for(const rig of rigs.values()) clear(rig)
    rigs.clear()
    sheets.clear()
  }
  clip.perform = (n,fraction=0,arrival=0) => {
    const time = n + fraction
    const frame = clip.frames[n]
    const next = clip.frames[n+1]
    for (const [id,rig] of rigs) {
      if (fallen.get(id)<=n || !frame.units.some(x=>x.id===id) || actors.get(id)!==rig.el) {
        clear(rig)
        rigs.delete(id)
      }
    }
    for (const u of frame.units) {
      const el = actors.get(u.id)
      if (!el || fallen.get(u.id)<=n) continue
      const rig = rigs.get(u.id) || mount(u,el)
      if (!rig) continue
      const dest = next?.units.find(x=>x.id===u.id) || u
      const frozen = !!(u.frozen || u.stun)
      const action = sample(clip.actionCues.get(u.id),time,frozen)
      const hits = hurt.get(u.id)
      const hit = hits?.findLast(t=>t<=time)
      rig.el.classList.toggle('hitWhite', fx && !reduced && hit!=null && time-hit<1.4)
      const hurtAmount = hit==null || frozen ? 0 : 1-ease((time-hit)/2.8)
      const target = frame.units.find(x=>x.id===action.target)
      const aim = target ? Math.atan2(target.py-u.py,Math.max(60,Math.abs(target.px-u.px))) : 0
      const entering = arrival>0 && u.side
      const walk = frozen || u.root ? 0 : entering ? ease(arrival/165) :
        mix(u.move,dest.move,fraction)*(1-.97*action.drive-.68*action.wind)
      const state = {
        ...action,time,walk,fx,aim:Math.max(-.55,Math.min(.55,aim)),
        phase:entering ? -arrival*.034 : mix(u.stride,u.to,fraction),
        lean:entering ? walk : mix(u.tilt,dest.tilt,fraction),
        hurt:hurtAmount, frozen, side:rig.side, ranged:rig.ranged, bow:rig.bow, cast:rig.cast,
        offset:(u.id*2.39996)%(2*Math.PI),
      }
      if (reduced) {
        state.lean=state.hurt=state.walk=0
        state.frozen=true
        state.wind*=.3
        state.drive*=.4
        state.follow*=.3
      }
      if (rig.puppet) rig.puppet.draw(state)
      else performPixel(rig.img,state)
    }
  }
}
