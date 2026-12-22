import { contactSound } from './contact-sound.mjs'
import {impactCues, foeExit} from './impact.mjs'
import { trackFeet } from './choreo.mjs'
import {markEffects} from './mark-effects.mjs'
import { signatures, inkLayer } from './signatures.mjs'
import { salute, stance, castGlyph } from './spectacle.mjs'
import { awakeningFx, awakeningHit } from './awakening-fx.mjs'
import { slots } from './imprint.mjs'
import { burst, wave, impact } from './effects.mjs'
import { boardSize, combatLane as lane, project } from './field.mjs'
import { pose, cue } from './pixels.mjs'
// Coordinates, victims and timing come from the recorded fight, including delayed and missed hits.
const center = 'translate(-50%,-50%) '
const ranged = (u) => !u.owner && (u.range >= 2 || [1, 5, 7, 9, 10, 13, 14].includes(u.k))
const magic = (u) => [7, 9, 10, 14].includes(u.k)
const travelTicks = 5
const extraBolts = new Set([
  '다중 사격', '관통', '관통 사격', '왕의 종말', '전장 저격', '쾌속 연사',
  '마력 창', '일식', '연쇄 화염', '화살비', '달빛 화살', '집중 사격',
  '정밀 저격', '약점 사격', '마력탄', '빙하 파동', '황혼 구체', '이중 사격',
])
const supports = /회복|치료|치유|기도|구원|성역|축복|보호|방패 대형|결계|성벽|방벽|불사|수호|부활/
const foeSkills = new Set(['치료', '화염', '브레스', '폭탄', '도약', '관통', '맹독', '기절', '강타'])
const tint = (a) => ['#ff914a', '#89e6ff', '#baff58', '#ff496e', '#be87ff'][a.el] || '#ffb750'
const regionalSkills = new Set([
  '낙인 폭발',
  '성채 기도',
  '방패 대형',
  '기사 돌격',
  '궁정 마법',
  '쌍둥이의 운명',
  '마왕의 깃발',
  '침묵의 부적',
  '수호의 촛불',
  '불멸의 왕관',
  '반격 방벽',
  '왕실 축복',
  '처형의 도끼',
  '은빛 검무',
  '심판의 불꽃',
  '왕실 징수',
  '황금 검격',
  '타락 · 2페이즈',
  '타락 참격',
  '왕관 절단',
  '성벽 엄호',
  '왕실 지휘',
])
const castName = {
  '왕실 포획망': '왕실 포획망',
  '군기 집결': '군기 집결',
  '화염 낙인': '화염 낙인',
  '관통 저격': '관통 저격',
  '왕관 절단': '왕관 절단',
  광폭화: '광폭화',
  거미줄: '왕실 포획망',
  '지면 강타': '대지 파쇄',
  '새끼 거미': '추격대 호출',
}
// Preserve ranged anchors; keep a compact staggered front only while both
// lines survive. Pursuit uses the recorded movement and actual melee reach.
export function stageBattle(clip, board, column) {
  const {width:w, height:h} = board
  const opening = clip.initial.map(u => ({...u}))
  project([{units:opening}], new Set(opening.filter(u=>u.champion).map(u=>u.id)), column, w, h)
  const positions = new Map(opening.map(u=>[u.id,u]))
  const shooter = u => (u.range ?? positions.get(u.id)?.range ?? (ranged(u)?4:1))>=2
  const mid=w/2, road=h*.685
  const goals=new Map(), paths=new Map(), anchors=new Map()
  const bound=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
  for(const side of [0,1]){
    const fighters=opening.filter(u=>+u.side===side&&!shooter(u)).sort((a,b)=>a.py-b.py||a.px-b.px)
    const gap=Math.min(38,h*.215/Math.max(1,fighters.length-1))
    fighters.forEach((a,i)=>{
      const offset=fighters.length===1?22:i%2?29:15
      // Opposing shoulders are staggered 16px; alternating adjacent ranks
      // get a further small offset without expanding the central corridor.
      goals.set(a.id,[mid+(side?1:-1)*offset,road+(i-(fighters.length-1)/2)*gap+(side?8:-8)+(i%2?3:-3)])
    })
  }
  const contact=new Map()
  for(const e of clip.events)if(e.kind==='공격'&&goals.has(e.a)){
    for(const id of [e.a,e.b])if(!contact.has(id))contact.set(id,e.t)
  }
  function anchor(u){
    if(!anchors.has(u.id)){
      const base=positions.get(u.id)
      anchors.set(u.id,[base?.px??bound(column(u.x-.5)*w/100,49,w-49),
        base?.py??bound(lane(u.y-.5)*h/100,.56*h,.81*h)])
    }
    return anchors.get(u.id)
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  for(const [t,{units}] of clip.frames.entries()){
    const living=units.filter(u=>u.hp==null||u.hp>0)
    const front=[0,1].map(side=>living.some(u=>+u.side===side&&!shooter(u)))
    for(const u of units){
      if(shooter(u)){
        ;[u.px,u.py]=anchor(u)
        continue
      }
      let path=paths.get(u.id)
      if(!path){
        const [sx,sy]=anchor(u)
        path={px:sx,py:sy,target:null,mode:null,elapsed:0}
        paths.set(u.id,path)
      }
      const enemies=living.filter(v=>+v.side!==+u.side)
      const target=!front[1-u.side]&&(enemies.find(v=>v.id===u.target)||enemies.sort((a,b)=>distance(u,a)-distance(u,b))[0])
      if(target){
        const d=distance(u,target), reach=u.range??positions.get(u.id)?.range??1
        if(path.mode!=='pursuit'||path.target!==target.id){
          path={...path,mode:'pursuit',target:target.id,sx:path.px,sy:path.py,d0:d}
          paths.set(u.id,path)
        }
        const [tx,ty]=anchor(target)
        const offset=54+(u.id%3)*7
        const gx=bound(tx+(u.side?offset:-offset),49,w-49)
        const gy=bound(ty+(u.id%3-1)*15,.54*h,.83*h)
        const p=d<=reach+.001?1:bound((path.d0-d)/Math.max(.001,path.d0-reach),0,1)
        path.px=path.sx+(gx-path.sx)*p
        path.py=path.sy+(gy-path.sy)*p
      }else if(enemies.length){
        const [gx,gy]=goals.get(u.id)||[mid+(u.side?22:-22),bound(path.py,road-68,road+68)]
        if(path.mode!=='front'){
          const ticks=Math.max(1,Math.min(23,Math.ceil(Math.hypot(gx-path.px,gy-path.py)/16),(contact.get(u.id)??Infinity)-t-3))
          path={...path,mode:'front',sx:path.px,sy:path.py,elapsed:0,ticks}
          paths.set(u.id,path)
        }else if(!u.stun&&!u.frozen&&!u.root)path.elapsed++
        const p=bound(path.elapsed/path.ticks,0,1), amount=p*p*(3-2*p)
        path.px=path.sx+(gx-path.sx)*amount
        path.py=path.sy+(gy-path.sy)*amount
      }
      u.px=path.px;u.py=path.py
    }
  }
  if(clip.rigged){
    trackFeet(clip.frames,false)
    for(const {units} of clip.frames)for(const u of units)if(shooter(u))
      [u.px,u.py]=anchor(u)
  }
}
export function timeline(clip, field, actors, column, sound, start = 0, showSkills = true) {
  const board = clip.board = boardSize(field)
  const seenBonds=new Set()
  const cues = impactCues(showSkills)
  const traces = new Set()
  clip.clearImpacts = () => {
    for (const node of traces) node.remove()
    traces.clear()
    for (const [id, el] of actors) {
      cues.paint(id, el, 0, false)
      foeExit(el, 0, false)
    }
  }
  const markFx=showSkills ? markEffects() : null
  const byTick = (clip.log = Array.from(clip.frames, () => []))
  stageBattle(clip, board, column)
  const rawCoords = (u) =>
    u.px != null
      ? [u.px, u.py]
      : [
          (Math.min(96, Math.max(4, column(u.x - 0.5))) * board.width) / 100,
          (lane(u.y - 0.5) * board.height) / 100,
        ]
  const party = new Map(clip.initial.filter((u) => !u.side).map((u) => [u.id, u]))
  const units = new Map(),
    dead = new Map(),
    strike = new Map(),
    hurt = new Map(),
    flights = [],
    charges = []
  for (const f of clip.frames) for (const u of f.units) if (!units.has(u.id)) units.set(u.id, u)
  const at = (id, n) =>
    clip.frames[n]?.units.find((u) => u.id === id) || clip.frames[n - 1]?.units.find((u) => u.id === id)
  // Area effects follow the displayed impact point, including signature spells.
  const coords = (u) => rawCoords(u.kind === '범위' ? at(u.b,u.t) || u : u)
  const warnings = new Set(),
    bosses = new Set(clip.initial.filter((u) => u.champion).map((u) => u.id)),
    awoken = new Set()
  let warned = clip.events.some(e=>e.kind==='보스 경고') ? 23 : -100
  for (const e of clip.events) {
    if (bosses.has(e.a) && (regionalSkills.has(e.kind) || castName[e.kind]) && e.t - warned > 24) {
      warnings.add(Math.max(1, e.t - 20))
      warned = e.t
    }
    byTick[e.t]?.push(e)
    if (e.kind === '사망') dead.set(e.b, e.t)
  }
  const ink = showSkills ? signatures(byTick, party) : null
  const paintSkills = ink?.schedule.size ? inkLayer(field, ink.schedule, at, coords, actors) : null
  const flashes = new Set()
  const volleys = new Map()
  let nextVolley = -1
  for (const tick of byTick) {
    const groups = new Map()
    for (const event of tick) {
      if (event.kind !== '범위' && event.kind !== '피해') continue
      const key = event.a + ':' + event.source
      if (!groups.has(key)) groups.set(key, { hits: new Map(), zone: false })
      const group = groups.get(key)
      if (event.kind === '범위') group.zone = true
      else group.hits.set(event.b, event)
    }
    for (const {zone,hits} of groups.values()) {
      if(zone || hits.size>1) for(const hit of hits.values())flashes.add(hit)
      const landed=[...hits.values()].filter(e=>e.value>0 && party.has(e.a) && !party.has(e.b))
      if(landed.length>=3) volleys.set(landed[0],landed)
    }
  }
  function particle(kind, x, y, text = '') {
    const node = document.createElement('i')
    node.className = 'vfx ' + kind
    node.style.left = x + 'px'
    node.style.top = y + 'px'
    node.textContent = text
    field.append(node)
    return node
  }
  // A single strike may generate several log entries (attack, skill, area and
  // individual damage rolls). Resolve them once, before the first replay frame.
  const actions = clip.actionCues = new Map()
  const prepare = new Map(), release = new Map()
  function schedule(map, key, item) {
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(item)
  }
  for (const tick of byTick) {
    const casts = new Map()
    for (const event of tick) {
      const a = units.get(event.a)
      if (!a) continue
      const k = event.kind
      const attack = k === '공격'
      const bolt = k === '피해' && ranged(a) && extraBolts.has(event.source)
      const skill = event.mastery || party.get(event.a)?.kit?.includes(k) ||
        regionalSkills.has(k) || castName[k] || (a.side && foeSkills.has(k)) ||
        k === '보스 강타' || k === '연속 베기' || k === '휠윈드'
      if (!attack && !bolt && !skill) continue
      const group = casts.get(a.id) || { a, shots: new Map() }
      if (attack) group.attack = event
      if (skill && (!group.spell || event.mastery)) group.spell = event
      if (ranged(a) && (attack || bolt) && !ink?.replaced.has(event)) {
        // Pierce/multi-hit on the same body still reads as a single arrival.
        if (bolt || !group.shots.has(event.b)) group.shots.set(event.b, event)
      }
      casts.set(a.id, group)
    }
    for (const { a, shots, attack, spell } of casts.values()) {
      const entry = spell || attack || shots.values().next().value
      if (!entry) continue
      const hit = entry.t
      const kind = spell?.kind || attack?.kind || entry.source
      const support = supports.test(kind)
      const remote = ranged(a)
      const shot = Math.max(0, hit - (remote ? travelTicks : 0))
      const first = Math.max(0, shot - 4)
      const action = {
        start: first, release: shot, end: shot + 4, hit,
        target: attack?.b ?? entry.b, kind, ranged: remote, skill: !!spell,
      }
      schedule(actions, a.id, action)
      if (remote && spell && !attack && !shots.size && !support && spell.a !== spell.b &&
          !ink?.replaced.has(spell) && !regionalSkills.has(kind) && !castName[kind]) {
        shots.set(spell.b, spell)
      }
      const cueData = { a, shots, action, support }
      schedule(release, shot, cueData)
      if (showSkills && spell && !a.owner && !bosses.has(a.id) && first < shot)
        schedule(prepare, first, cueData)
    }
  }
  function charge({ a, action, support }) {
    const color = support ? '#ffe985' : a.origin === 3 ? '#ff5678' : magic(a) ? tint(a)
      : ranged(a) ? '#8dffd8' : '#ffb368'
    const node = particle('castRing', 0, 0)
    const glyph = castGlyph(party.get(a.id), action.kind)
    if (glyph) {
      Object.assign(node.dataset, {school:glyph.family, glyph:glyph.shape, caster:a.id, skill:action.kind, tick:action.hit})
      node.style.cssText += ';width:62px;height:62px;pointer-events:none'
      node.innerHTML = glyph.svg
      charges.push({ node, id:a.id, action, glyph })
      return
    }
    node.style.cssText += ';width:62px;height:62px;box-sizing:border-box;border:3px double ' +
      color + ';border-radius:50%;box-shadow:inset 0 0 8px ' + color +
      ';background:repeating-conic-gradient(' + color + ' 0 5deg,transparent 6deg 45deg);' +
      'mask-image:radial-gradient(transparent 45%,black 47%);pointer-events:none'
    charges.push({ node, id:a.id, action })
  }
  function projectile(a, b, e, releaseAt) {
    const start = at(a.id, releaseAt) || a
    const [x, y] = coords(start), [tx, ty] = coords(b)
    const rain = e.source === '화살비'
    const piercing = ['관통', '관통 사격', '왕의 종말'].includes(e.source)
    const node = particle(rain ? 'arrow' : magic(a) ? 'orb' : piercing ? 'arrow through' : 'arrow', 0, 0)
    const archer = party.get(a.id)
    if (archer?.origin === 1 && !magic(a) && slots(archer).includes(0)) node.classList.add('fury')
    if (magic(a)) {
      node.style.setProperty('--tint', tint(a))
      node.style.background = 'radial-gradient(circle at 65% 47%,white 10%,var(--tint) 90%)'
    }
    // Match the leading hand rather than letting arrows emerge from the face.
    const dir = tx === x ? (a.side ? -1 : 1) : Math.sign(tx - x)
    const offset = Math.min(Math.abs(tx-x)*.24, magic(a) ? 19 : 26)
    flights.push({
      node,
      x: rain ? tx - dir*58 : x + dir*offset,
      y: rain ? ty - 215 : y - 34 - (start.lift || 0),
      tx, ty: ty - 32 - (b.lift || 0),
      arc: !showSkills || rain || piercing ? 0 : Math.min(magic(a) ? 32 : 16, Math.abs(tx-x)*.06),
      releaseAt, end:e.t, piercing,
    })
  }
  function windup(t, replay = false) {
    for (const cast of prepare.get(t) || []) charge(cast)
    for (const { a, action, shots } of release.get(t) || []) {
      if (!replay && action.ranged) sound(magic(a) ? 'cast' : 'bow')
      for (const e of shots.values()) {
        const target = at(e.b, e.t)
        if (target) projectile(a, target, e, t)
      }
    }
    if (!clip.rigged)
      for (const e of byTick[t + travelTicks] || []) {
        if (e.kind === '공격' || e.kind === '연속 베기' || e.kind === '휠윈드')
          strike.set(e.a, e.t)
      }
  }
  // Rebuild only in-flight cues on a seek. No historical sound or damage.
  for (let t = Math.max(0,start - travelTicks - 1); t <= start; t++) windup(t, true)
  // Projectiles and cast glyphs share the battle clock, including pauses and speed changes.
  function moveFlights(n) {
    for (let i = charges.length - 1; i >= 0; i--) {
      const { node, id, action, glyph } = charges[i]
      const frame = Math.floor(n)
      const a = at(id, frame)
      if (!a || n >= action.release + 2 || dead.get(id) <= n) {
        node.remove()
        charges.splice(i,1)
        continue
      }
      const next = at(id, frame+1) || a
      const x = a.px + (next.px-a.px)*(n-frame)
      const y = a.py + (next.py-a.py)*(n-frame)
      const p = Math.min(1,(n-action.start)/(action.release-action.start))
      node.style.opacity = String((.22+.62*p)*Math.min(1,(action.release+2-n)/2))
      node.style.transform = 'translate('+x+'px,'+(y-3)+'px) '+center+
        'scaleY('+(glyph ? .52 : .34)+') rotate('+(p*(glyph?.turn ?? 95))+'deg) scale('+(.5+p*.55)+')'
    }
    for (let i = flights.length - 1; i >= 0; i--) {
      const { node, x, y, tx, ty, arc, releaseAt, end, piercing } = flights[i]
      if (n >= end + (piercing ? 1.4 : .65)) {
        node.remove()
        flights.splice(i, 1)
        continue
      }
      const p = Math.min(piercing ? 1.12 : 1, (n-releaseAt)/Math.max(1,end-releaseAt))
      const dx=tx-x, dy=ty-y
      const angle=Math.atan2(dy-4*arc*(1-2*p),dx)
      node.style.opacity = String(Math.min(1,(end+(piercing?1.4:.65)-n)*1.5))
      node.style.transform = 'translate('+(x+dx*p)+'px,'+(y+dy*p-4*arc*p*(1-p))+'px) '+
        center+'rotate('+angle+'rad)'
    }
  }
  moveFlights(start)
  clip.glide = fraction => {
    for (const {el,dx,dy,lift,nextLift} of clip.steps)
      el.style.translate = (dx*fraction)+'px '+(dy*fraction-lift-(nextLift-lift)*fraction)+'px'
    if (fraction && (flights.length || charges.length)) moveFlights(clip.stepTick + fraction)
  }
  return function draw(prev, n, speed) {
    paintSkills?.(n)
    const duration = (ms) => ms / Math.sqrt(speed)
    function fx(kind, x, y, frames, ms = 340, text = '') {
      const node = particle(kind, x, y, text)
      node.animate(frames, { duration: duration(ms), easing: 'ease-out', fill: 'both' }).onfinish = () =>
        node.remove()
      return node
    }
    const pulse = [
      { transform: center + 'scale(.65)' },
      { transform: center + 'scale(1.05)', opacity: 1, offset: 0.42 },
      { transform: center + 'scale(1)', opacity: 0 },
    ]
    for (let t = prev + 1; t <= n; t++) {
      windup(t)
      if (warnings.has(t)) {
        field.querySelector('.omen')?.remove()
        sound('omen')
        if (speed >= 1.5) clip.slow = Math.max(clip.slow || 0, 300)
        fx(
          'omen',
          board.width * 0.5,
          board.height * 0.29,
          [
            { opacity: 0, transform: center + 'scale(.8)' },
            { opacity: 1, offset: 0.12, transform: center },
            { opacity: 1, offset: 0.82, transform: center },
            { opacity: 0, transform: center },
          ],
          speed === 1 ? 1050 : 1400,
          '⚠',
        )
      }
      for (const e of byTick[t] || []) {
        const a = units.get(e.a),
          b = units.get(e.b),
          source = actors.get(e.a),
          dest = actors.get(e.b)
        if (!source || !a) continue
        if (dest) cues.record(e, speed)
        if (e.kind === '보호막 흡수') continue
        const [ax, ay] = coords(at(e.a, t) || a),
          [tx, by] = b ? coords(at(e.b, t) || b) : [ax, ay]
        const x = ax,
          y = ay - 34,
          ty = by - 34
        const k = e.kind
        if (['보스 경고','보스 강타','보스 취소'].includes(k)) {
          const warning=k==='보스 경고'
          if(warning) {
            sound('bossWindup')
            if(showSkills)source.classList.add('royalCharge')
            field.querySelector('.omen')?.remove()
            const banner=fx('omen',board.width*.5,0,pulse,1350,'⚠')
            banner.dataset.skill=e.source
            for(const id of e.ids)actors.get(id)?.classList.add('frontLock')
            continue
          }
          source.classList.remove('royalCharge')
          for(const id of e.locked)actors.get(id)?.classList.remove('frontLock')
          if(k==='보스 취소')continue
          const type=e.fx
          sound('bossImpact-'+type)
          if(showSkills){
            if (!clip.rigged) stance(party.get(e.a)||a,source.querySelector('img'),-1,duration(320))
            fx('bossShock',x,y,pulse,460).dataset.fx=type
          }
          for(const id of e.ids){
            const victim=at(id,t)||units.get(id)
            if(!victim)continue
            const [vx,vy]=coords(victim)
            if(showSkills && ['wave','arrow'].includes(type)){
              const angle=Math.atan2(vy-y-24,vx-x)
              const beam=fx(type==='arrow'?'royalVolley':'royalWave',x,y,[
                {transform:'rotate('+angle+'rad) scaleX(.05)'},
                {transform:'rotate('+angle+'rad) scaleX(1)',opacity:1,offset:.26},
                {transform:'rotate('+angle+'rad) scaleX(1)',opacity:0}
              ],430)
              beam.style.width=Math.hypot(vx-x,vy-y-24)+'px'
              beam.dataset.victim=id
            } else if(showSkills){
              const cls=({quake:'royalCrack',fire:'royalFlame',light:'royalStrike',axe:'royalAxe',void:'royalVoid'})[type]
              if(cls){
                const beam=fx(cls,vx,vy-12,[
                  {transform:center+'scale(.25)',opacity:0},
                  {transform:center+'scale(1)',opacity:1,offset:.22},
                  {transform:center+'scale(1.18)',opacity:0}
                ],570)
                beam.dataset.victim=id
              }
            }
            if(showSkills){
              fx('bossShock',vx,vy-10,pulse,520).dataset.fx=type
              const image=actors.get(id)?.querySelector('img')
              image?.animate([{filter:'brightness(1.7) contrast(1.12)'},{filter:'none'}],{duration:duration(165)})
            }
          }
          continue
        }
        if(k==='급습 예고'){
          if(showSkills)fx('bullseye',tx,ty,pulse,640)
          continue
        }
        if(k==='호위 성공' || k==='호위 돌파'){
          const blocked=k==='호위 성공'
          if(showSkills)fx(blocked?'guardBell':'thornRing',blocked?x:tx,blocked?y:ty,pulse,520)
          sound(blocked?'guard':'slash')
          continue
        }
        if(k==='재공격 예고' || k==='재포격 준비') continue
        if(k==='공세 전환'){
          sound('omen')
          continue
        }
        if (showSkills && k==='왕관 흡수') {
          fx('guardBell',tx,ty,pulse,620)
        }
        if (showSkills && k==='박쥐 추격') fx('thornRing',tx,ty,pulse,380)
        if(k==='종족 연계'){
          if(showSkills && !seenBonds.has(e.source)){
            seenBonds.add(e.source)
            fx('guardBell',tx,ty,pulse,500)
          }
          continue
        }
        if (k==='각인 발동' || (k==='피해' && e.source==='가시 반사')) {
          markFx?.(e,x,y,tx,ty,fx,speed,sound)
          if(k==='각인 발동')continue
        }
        if (!a.side && party.get(e.a)?.talents?.has(e.source) && e.study) awakeningHit(fx, e, tx, ty)
        if (
          [
            '새벽종',
            '해방의 부적',
            '불굴',
            '귀환 깃털',
            '군단 귀환',
            '불멸의 군단',
            '부활',
            '파수 등불',
            '죽음의 메아리',
          ].includes(k)
        ) {
          fx('guardBell', tx, ty, pulse, 690)
          sound('cast')
        }
        if (k === '왕실 포격') {
          fx('burst', tx, ty, pulse, 480).style.setProperty('--tint','#ff983b')
          if (clip.cannonTick !== t) {
            sound('cast')
            clip.cannonTick = t
          }
        }
        if (k === '피해') {
          if (e.source==='낙인 폭발') fx('thornRing',tx,ty,pulse,480)
          if (['혈기 폭발', '혈액 폭발'].includes(e.source)) fx('bloodWave', tx, ty, pulse, 570)
          if (['눈보라', '연쇄 번개'].includes(e.source))
            fx(
              'storm',
              tx,
              ty,
              [{ transform: center + 'translateY(-60px)' }, { transform: center, opacity: 0 }],
              500,
            )
          if (['자폭', '그림자 추격', '반격 바늘', '메아리 돌', '수호'].includes(e.source)) {
            fx(e.source === '자폭' ? 'eruption' : 'glint', tx, ty, pulse, 480)
          }
        }
        if (k === '흡수' && e.value >= 35) fx('bloodWave', tx, ty, pulse, 380)
        if (k === '공격') {
          const dir = tx===x ? (a.side?-1:1) : Math.sign(tx-x),
            img = source.querySelector('img')
          if (!clip.rigged) stance(party.get(e.a) || a, img, dir, duration(330))
          // A surviving backliner stays at its post. Bridge a distant strike
          // with a tapered slash on the impact tick, without moving either unit.
          const length = Math.hypot(tx-x,ty-y)
          if (showSkills && !ranged(a) && length > 105) {
            const rotation = 'rotate('+Math.atan2(ty-y,tx-x)+'rad) '
            const trail = fx('ray', x, y, [
              { transform:rotation+'scaleY(1)', opacity:.85 },
              { transform:rotation+'scaleY(.1)', opacity:0 },
            ], 185)
            trail.style.width = length+'px'
            trail.style.clipPath = 'polygon(0% 50%,85% 0,100% 50%,85% 100%)'
            trail.style.background = 'linear-gradient(to right,transparent,'+tint(a)+',white)'
          }
        }
        if(showSkills && volleys.has(e) && t>=nextVolley){
          const hits=volleys.get(e)
          const targets=hits.map(h=>at(h.b,t)).filter(Boolean)
          if(targets.length>=3){
            nextVolley=t+Math.ceil(16*speed)
            sound('volley')
          }
        }
        if (flashes.has(e) && dest) impact(fx, e, ...coords(at(e.b, t) || b))
        if (k === '범위' && ink?.replaced.has(e)) continue
        if (k === '범위') {
          const [cx, cy] = coords(e)
          const [rawX, rawY] = rawCoords(e)
          if (showSkills && e.source==='잔류 화살비') {
            for (let i=-2;i<=2;i++) fx('rainBolt',cx+i*23,cy-12+(i%2)*10,
              [{transform:'translate(22px,-85px)'},{transform:'translate(0,0)',opacity:1,offset:0.72},{opacity:0}],320+i*24)
          }
          if (showSkills && e.source==='방패 파동') fx('guardBell',cx,cy-25,pulse,500)
          wave(fx, e.source, cx, cy, e.value * board.width * 0.087)
          const zone = fx('zone', 0, 0, [{ opacity: 0.95 }, { opacity: 0.2 }, { opacity: 0 }], 510)
          zone.dataset.source = e.source
          zone.style.clipPath =
            'polygon(' +
            Array.from({ length: 48 }, (_, i) => {
              const theta = (i * Math.PI) / 24
              return coords({ x: e.x + Math.cos(theta) * e.value, y: e.y + Math.sin(theta) * e.value })
                .map((v,i) => (v + (i ? cy-rawY : cx-rawX)) + 'px')
                .join(' ')
            }).join(',') +
            ')'
          if (burst(fx, e.source, cx, cy, e.value * board.width * 0.087, sound)) continue
          if (/휠윈드|회전|폭풍의 검|은빛 검무|타락 참격/.test(e.source))
            fx(
              'whirl',
              cx,
              cy - 21,
              [{ transform: center + 'rotate(0)' }, { transform: center + 'rotate(540deg)', opacity: 0 }],
              460,
            )
          else if (/지면|충격파/.test(e.source)) {
            fx('fracture', cx, cy, pulse, 500)
            if (a.k === 12)
              for (const d of [-1, 1])
                fx(
                  'quake',
                  cx,
                  cy,
                  [
                    { transform: center },
                    { transform: center + 'translateX(' + d * 150 + 'px)', opacity: 0 },
                  ],
                  580,
                )
          } else if (e.source !== '화살비') {
            const explosion = fx('eruption', cx, cy - 33, pulse, 480)
            if (e.source === '빙결진') explosion.style.filter = 'hue-rotate(180deg)'
          }
          continue
        }
        if ((k === '빙결' || k === '냉기 기절') && dest) {
          fx(
            'iceCage',
            tx,
            ty + 10,
            [
              { transform: center + 'scaleY(.15)' },
              { transform: center + 'scaleY(1.1)', offset: 0.32 },
              { transform: center + 'scaleY(1)', opacity: 0 },
            ],
            620,
          )
          continue
        }
        if (k === '피해' && dest) {
          if (party.get(e.b)?.talents?.has('불사 방벽') && t >= (dest.nextGuard || 0)) {
            dest.nextGuard = t + 30
            fx('wallEcho', tx + 23, ty, pulse, 480)
          }
          if (e.critical || (e.study && party.get(e.a)?.talents?.size === 3))
            fx(showSkills && e.critical && e.value > 0 ? 'hitStar deepHit criticalSpark' : 'hitStar deepHit', tx, ty, pulse, 290)
          if (e.source === '가시 반사') {
            fx('thornRing', x, y + 10, pulse, 370)
            fx(
              'thornShard',
              x,
              y,
              [
                { transform: center + 'rotate(' + Math.atan2(ty - y, tx - x) + 'rad)' },
                {
                  transform:
                    center +
                    'translate(' +
                    (tx - x) +
                    'px,' +
                    (ty - y) +
                    'px) rotate(' +
                    Math.atan2(ty - y, tx - x) +
                    'rad)',
                  opacity: 0.15,
                },
              ],
              300,
            )
          }
          if (!ink?.replaced.has(e) && !a.side && ['저격', '정밀 저격', '집중 사격'].includes(e.source)) {
            fx('bullseye', tx, ty, pulse, 450)
          }
          hurt.set(e.b, t)
          // Flash the victim in place. A hit must not interrupt its own attack pose.
          if (!ink?.replaced.has(e) && !dest.classList.contains('wounded')) {
            if(showSkills && !a.side && !flashes.has(e) && e.source==='평타'){
              const actor=party.get(e.a)
              const type=actor?.origin===3?'fang':magic(a)?'magic':ranged(a)?'arrow':a.k===8?'smash':'cut'
              const dir=tx<x?-1:1
              const base=center+'scaleX('+dir+') '
              const angle=type==='arrow'?Math.atan2(ty-y,Math.abs(tx-x))*180/Math.PI:type==='cut'?-42:0
              const tilt=base+'rotate('+angle+'deg) '
              fx('contactFX '+type+'FX',tx,ty,[
                {transform:tilt+'scale(.35)',opacity:1},
                {transform:tilt+'scale(1)',opacity:1,offset:.28},
                {transform:tilt+'translateX(6px) scale(1.22)',opacity:0}],type==='smash'?270:195)
            } else if(!flashes.has(e)) fx('hitStar', tx, ty, pulse, 155)
          }
          if (e.drain && !ink?.replaced.has(e))
            fx(
              'blood',
              tx,
              ty,
              [
                { transform: center },
                { transform: center + 'translate(' + (x - tx) / 2 + 'px,' + ((y - ty) / 2 - 28) + 'px)' },
                { transform: center + 'translate(' + (x - tx) + 'px,' + (y - ty) + 'px)', opacity: 0 },
              ],
              435,
            )
          if (e.source === '심장 적출') {
            const after = fx(
              'shade',
              tx - 42,
              ty,
              [
                { opacity: 0.8, transform: center + 'translateX(18px)' },
                { opacity: 0, transform: center + 'translateX(-18px)' },
              ],
              530,
            )
            after.append(source.querySelector('img').cloneNode())
          }
          if (!ranged(a) && /평타|검격|연속 베기|심장 적출|처형/.test(e.source)) {
            const dir = e.source === '연속 베기' ? -1 : 1
            fx(
              'cut',
              tx,
              ty,
              [
                { transform: center + 'rotate(' + dir * -70 + 'deg) scale(.6)' },
                { transform: center + 'rotate(' + dir * 135 + 'deg)', opacity: 0 },
              ],
              330,
            )
          }
          if (!ink?.replaced.has(e) && ['관통', '관통 사격', '왕의 종말'].includes(e.source)) {
            const ray = fx('ray', x, y, [{ opacity: 0.95 }, { opacity: 0 }], 300)
            ray.style.width = Math.hypot(tx - x, ty - y) + 'px'
            ray.style.transform = 'rotate(' + Math.atan2(ty - y, tx - x) + 'rad)'
            ray.style.setProperty('--tint', '#ffe686')
          }
          continue
        }
        if (k === '회복' || k === '흡수') {
          if (e.critical) {
            fx('rescue', tx, ty, pulse, 840)
          } else {
            if (k === '흡수' && !a.side) fx('drainPulse', tx, ty, pulse, 300)
            if (k === '회복') fx('healCross', tx, ty, pulse, 370, '✚')
          }
          continue
        }
        if (k === '조준') {
          if (!ink || party.get(e.a)?.title !== '스나이퍼') fx('target', tx, ty, pulse, 490)
          continue
        }
        if (k === '거미줄' || k === '왕실 포획망')
          for (const v of clip.frames[t].units.filter((v) => v.root && !v.side)) {
            const [vx, vy] = coords(v)
            fx('net', vx, vy - 28, pulse, 850)
          }
        if (k === '부활' || k === '도발')
          fx('burst', x, y + 20, pulse, 480).style.setProperty('--tint', '#ffd535')
        const book = party.get(e.a)?.talents
        const talent = e.mastery
        const ultimate = talent && book?.size === 3 && [...book].at(-1) === k
        if (ultimate) {
          const allies = clip.frames[t - 1].units.filter((u) => party.has(u.id)).map(coords)
          awakeningFx(fx, k, x, y, tx, ty, allies)
          if (!awoken.has(e.a)) {
            awoken.add(e.a)
            const sourceUnit = party.get(e.a)
            if ((clip.accentUntil ?? -1) < t) {
              salute(field, sourceUnit, e.a, fx, sound)
              clip.accentUntil = t + 18
              clip.stop = Math.max(clip.stop, 65)
              clip.slow = Math.max(clip.slow || 0, 390)
            }
            fx('warCry', x, y, pulse, 650)
          }
        }
        if (
          talent ||
          regionalSkills.has(k) ||
          party.get(e.a)?.kit?.includes(k) ||
          castName[k] ||
          k === '부활'
        ) {
          if (
            !ultimate &&
            [
              '성벽 엄호',
              '반격 방벽',
              '호위',
              '군단 성벽',
              '생명의 맹세',
              '성역',
              '불사 방벽',
              '수호 결계',
              '정화 결계',
              '방벽',
              '철벽',
              '수호 깃발',
              '황금 방벽',
              '방패 대형',
            ].includes(k)
          ) {
            fx('guardBell', tx, ty, pulse, 560)
            sound('guard')
          }
          if (['치료', '응급 치유', '집중 치유', '치유의 물결', '성채 기도', '구원'].includes(k))
            sound('remedy')
          if (['검격', '검기', '연속 베기', '왕관 절단', '타락 참격', '은빛 검무', '휠윈드'].includes(k))
            sound('slash')
          if (['지면 강타', '화염 폭발', '폭탄', '왕의 심판', '연쇄 폭발', '궁정 마법'].includes(k))
            sound('blast')
          if (!ultimate && ['구원', '왕실 축복', '정화', '치유의 물결'].includes(k))
            fx('rescue', x, y, pulse, 610)
          if (k === '타락 · 2페이즈') {
            fx('warCry', x, y, pulse, 800)
            sound('boss')
          }
          if (k === '대재앙' || k === '혈액 폭발' || k === '폭풍의 검') {
            fx('eruption', tx, ty, pulse, 490)
            sound('heavy')
          }
          if (a.g === 4 && !a.side && ['황제의 검격', '종말의 불꽃', '마력 강탈'].includes(k)) {
            const time = duration(480)
            fx(
              'ultimate ' + ['blade', '', 'comet', '', 'jaws'][a.origin],
              tx,
              ty,
              [
                { transform: center + 'translateY(-90px) scale(.4)' },
                { transform: center + 'scale(1.2)', opacity: 1, offset: 0.45 },
                { transform: center + 'scale(1.35)', opacity: 0 },
              ],
              680,
            )
            field.animate(
              [{ translate: '0' }, { translate: '4px -3px' }, { translate: '-4px 2px' }, { translate: '0' }],
              time * 0.5,
            )
            sound('heavy')
          }
          if (k === '군기 집결' || k === '광폭화') fx('warCry', x, y, pulse, 690)
          if (!clip.rigged && !a.side && showSkills && !ranged(a)) cue(source.querySelector('img'), k, speed)
        }
      }
    }
    const contact = contactSound(byTick, units, prev, n, speed)
    if (contact) sound(contact)
    moveFlights(n)
    for (const [id, el] of actors) {
      const u = at(id, n),
        last = at(id, prev),
        death = dead.get(id),
        diff = n - strike.get(id),
        img = el.querySelector('img')
      cues.paint(id, el, n, !!u && !(death <= n))
      if (death <= n) {
        const t = n - death
        const enemyFx = showSkills && units.get(id)?.side
        if (t < 8 || el.classList.contains('foeFall')) foeExit(el, t, enemyFx)
        // A slow 3x frame can cross the entire fade. Never resurrect the sprite.
        if (enemyFx && prev < death && t >= 8) {
          const victim = at(id, death)
          if (victim) {
            const [x,y] = coords(victim)
            const trace = particle('fallTrace', x, y - 24)
            trace.dataset.victim = id
            traces.add(trace)
            const anim = trace.animate([
              {opacity:1,transform:'scale(.8)'},
              {opacity:0,transform:'translateY(-18px) rotate(30deg) scale(1.4)'},
            ], {duration:240,fill:'both'})
            anim.onfinish = anim.oncancel = () => {
              trace.remove()
              traces.delete(trace)
            }
          }
        }
        if (el.hidden !== (t > 7)) el.hidden = t > 7
        el.style.setProperty('--hp', '0%')
        el.style.setProperty('--shield', '0%')
        el.style.opacity = String(Math.max(0, 1 - t / 8))
        pose(img, t < 3 ? 7 : 8)
        continue
      }
      if (!u) continue
      el.classList.toggle('warded', !!u.shield || u.ward)
      el.classList.toggle('cursed', !!u.curse)
      if (last?.frozen && !u.frozen)
        fx(
          'shatter',
          u.px,
          u.py - 28,
          [{ transform: center + 'scale(.4)' }, { transform: center + 'scale(1.3)', opacity: 0 }],
          390,
        )
      const moving = u.walk
      const recent = n - hurt.get(id) < 2
      el.classList.toggle('wounded', recent)
      if (!clip.rigged) pose(
        img,
        diff >= 0 && diff < 3
          ? 5
          : diff < 0 && diff >= -5
            ? 4
            : recent
              ? 6
              : moving
                ? 2 + u.step
                : (n >> 3) % 2,
      )
    }
  }
}
