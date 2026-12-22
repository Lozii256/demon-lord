// The phone scales a 1144 x 714 battlefield. When an overlay temporarily
// hides it or turns it into a results sheet, its DOM size is not the map.
export function boardSize(field) {
  return field.ownerDocument?.documentElement.classList.contains('phone') && !field.closest?.('#screen.playing')
    ? { width:1144, height:714 }
    : { width:field.clientWidth || 1144, height:field.clientHeight || 714 }
}

import { rng } from '../game.mjs'
import { sprite } from './pixels.mjs'
import { tiers } from '../campaign.mjs'
import { contributions } from './highlights.mjs'
export const colors = ['#cdd7e4', '#51edab', '#cf94ff', '#ffca54', '#ff797e']
// Deployment and combat share the same road, actor anchors and projection.
export const combatLane = y => Math.min(80, Math.max(58, 59 + y * 5))
export const lane = combatLane
export function road(canvas, region = 1) {
  const w = (canvas.width = 576),
    h = (canvas.height = 360),
    ctx = canvas.getContext('2d'),
    random = rng(157, 0, 28)
  const top = (x) => Math.round(121 + 5 * Math.cos(x / 48) + 2 * Math.sin(x / 18))
  const bottom = (x) => Math.round(296 + 6 * Math.cos(x / 60) + 4 * Math.sin(x / 19))
  function block(x, y, l, h, c) {
    ctx.fillStyle = c
    ctx.fillRect(x, y, l, h)
  }
  for (let x = 0; x < w; x += 3) {
    const a = top(x) + random(6),
      b = bottom(x) - random(6)
    block(x, a - 4, 3, b - a + 12, '#99aa3d')
    block(x, a, 3, b - a + 4, '#bd923e')
    block(x, a + 2, 3, b - a, '#d9a656')
    block(x, a + 11, 3, b - a - 28, '#e3b664')
    block(x, a + 19, 3, b - a - 47, '#eaca7c')
  }
  for (let i = 0; i < 3800; i++) {
    const x = random(w),
      y = top(x) + random(171)
    block(
      x,
      y,
      random(11) + 1,
      random(2) + 1,
      ['#af75411a', '#ffeca638', '#e0843330', '#ffecb742'][random(4)],
    )
  }
  for (let i = 0; i < 140; i++) {
    const x = random(w),
      y = top(x) + random(162),
      n = random(7) + 2
    block(x, y, n, 2, '#bf824950')
    block(x + 1, y - 1, n - 1, 1, '#ffdd94aa')
  }
  for (let i = 0; i < 630; i++) {
    const x = random(w),
      y = (random(2) ? top(x) : bottom(x)) + random(17) - 8
    block(x, y, random(8) + 2, 2, '#99ae33')
    block(x + 1, y - 1, 2, 3, '#71932a')
    block(x + 4, y - 3, 2, 4, '#b6cd35')
    if (!random(12)) block(x + 3, y - 4, 2, 2, '#fffbbb')
  }
  // The offscreen canvas supplies the terrain for every phase.
  // The far horizon and foreground keep their detail as the road recedes.
  function combatRoad(){
    const battle=document.getElementById('battleRoad')
    if (!battle) return
    battle.width=w
    battle.height=h
    const c=battle.getContext('2d')
    c.imageSmoothingEnabled=false
    c.drawImage(canvas,0,0,w,122,0,0,w,171)
    c.drawImage(canvas,0,122,w,180,0,171,w,129)
    c.drawImage(canvas,0,302,w,58,0,300,w,60)
  }
  if (region < 2) return combatRoad()
  const royal = region === 3
  const sky = royal
    ? ['#574581', '#815993', '#ba77a0', '#ef9c95', '#ffcc96']
    : ['#6bbee3', '#86d4ef', '#9be2ee', '#ffedd1', '#ffe1aa']
  const stone = royal
    ? ['#443453', '#674675', '#936284', '#ce908c']
    : ['#374763', '#586981', '#8e939d', '#b1bac2']
  const roof = royal ? ['#9d4d37', '#ef963f', '#ffe288'] : ['#5d273e', '#bc3947', '#fc8058']
  sky.forEach((c, i) => block(0, i * 22, w, 22, c))
  for (let i = 0; i < 120; i++) block(random(w), random(84), random(39) + 4, 1 + random(3), '#fff2cf40')
  for (let x = 0; x < w; x += 11) {
    const y = 50 + random(32)
    block(x, y, 12, 54, royal ? '#925574' : '#81a3b1')
    if (!random(4)) block(x + 2, y - 6, 6, 9, stone[2])
  }
  function tower(x, y, d) {
    block(x - d, y, 2 * d, 128 - y, stone[1])
    block(x - d, y, d, 128 - y, stone[2])
    block(x - d, y, 3, 128 - y, stone[3])
    for (let i = -1; i <= 1; i++) {
      block(x + i * 9 - 2, y + 9, 5, 12, stone[0])
      block(x + i * 9 - 1, y + 11, 2, 9, '#ffdc86')
    }
    block(x - 1, y - d * 2 - 15, 2, 22, '#563e44')
    for (let i = 0; i < 15; i++)
      block(x + 1 + i, y - d * 2 - 15 + Math.round(Math.sin(i / 3) * 2), 1, 9 - (i % 3), roof[1])
    if (royal) {
      for (let j = 0; j <= d + 3; j++) {
        block(x - j, y - 2 * d + j * 2, 2 * j + 1, 2, roof[0])
        block(x - j, y - 2 * d + j * 2, j + 2, 2, roof[1])
        block(x - j, y - 2 * d + j * 2, 3, 2, roof[2])
      }
    } else {
      block(x - d - 3, y - 6, 2 * d + 6, 11, stone[0])
      for (let j = -d - 3; j < d; j += 9) block(x + j, y - 11, 6, 13, stone[2])
    }
    block(x - d - 3, y + 4, 2 * d + 6, 3, stone[3])
  }
  for (const x of [39, 118, 191, 385, 458, 537])
    tower(x, royal ? 48 + random(22) : 42 + random(30), 15 + random(5))
  block(0, 86, w, 39, stone[0])
  for (let y = 0; y < 4; y++)
    for (let x = -20; x < w; x += 21) block(x + 10 * (y % 2), 87 + y * 9, 20, 8, stone[1 + random(2)])
  for (let x = 0; x < w; x += 13) block(x, 79, 9, 8, stone[2])
  block(0, 87, w, 3, stone[3])
  for (const x of [28, 92, 161, 228, 348, 415, 484, 548]) {
    block(x - 8, 87, 17, 26, roof[0])
    block(x - 7, 87, 14, 25, roof[1])
    for (let j = -5; j <= 5; j++) block(x + j, 98 + Math.abs(j), 1, 12 - 2 * Math.abs(j), roof[2])
    block(x - 10, 86, 21, 2, roof[2])
  }
  for (let y = 0; y < 30; y++) {
    const r = Math.floor(Math.sqrt(900 - y * y))
    block(288 - r - 7, 112 - y, 2 * r + 14, 1, stone[3])
    block(288 - r, 112 - y, 2 * r, 1, stone[0])
  }
  block(258, 112, 60, 15, stone[0])
  for (let x = 265; x < 318; x += 8) block(x, 96, 2, 28, stone[1])
  block(0, 124, w, 236, royal ? '#c49b99' : '#b3afb0')
  for (let i = 0; i < 4800; i++)
    block(random(w), 125 + random(235), 3 + random(15), 1 + random(3), random(2) ? '#fff3d52b' : '#47305019')
  for (const y of [124, 301]) {
    block(0, y, w, 4, stone[0])
    block(0, y + 4, w, 2, royal ? roof[2] : stone[3])
  }
  block(0, 307, w, 53, stone[1])
  for (let x = 0; x < w; x += 25) {
    block(x, 315, 24, 45, stone[0])
    block(x, 315, 24, 4, stone[3])
    block(x + 3, 320, 18, 40, stone[1])
  }
  for (const x of [12, 564]) {
    block(x - 6, 297, 12, 31, stone[0])
    for (let j = 0; j < 46; j++) block(x + random(16) - 8, 278 + random(20), 4, 7, roof[1 + random(2)])
  }
  combatRoad()
}
export function map(enemy) {
  return (
    '<div class="map">' +
    enemy
      .map(
        (u) =>
          '<button data-act="enemy:' +
          u.id +
          '" title="' +
          u.title +
          ' · ' +
          tiers[u.g] +
          '" style="left:' +
          (((u.pos % 10) - 6) * 24 + 13) +
          '%;top:' +
          (Math.floor(u.pos / 10) * 19 + 12) +
          '%;--tier:' +
          colors[u.g] +
          '">' +
          sprite(u) +
          '</button>',
      )
      .join('') +
    '</div>'
  )
}
import {studyText} from './study-metrics.mjs'
export function handLine(amount, unsplit, battle) {
  if (unsplit) return '<div class="handUnsplit">파멸 피해 별도 기록 없음 · 원본 피해 표시</div>'
  const info=battle?.studyReport
  const text=studyText(info)
  const source=battle?.hand==='guard'?'수호 · 폭발하는 방벽':info?.studyDamage?'파멸·연구 합계':info?'파멸':'권능'
  const total=amount?`<div class="handDamage">마왕의 손 · ${source} 피해 ${amount.toLocaleString('ko-KR')}</div>`:''
  const base=info?.studyDamage&&info.baseDamage?'파멸 '+info.baseDamage.toLocaleString('ko-KR')+' · ':''
  return total+(text?`<div class="studyContribution">${base}${text}</div>`:'')
}
export function report(b) {
  if (!b) return '<p>첫 전투가 끝나면 기록됩니다.</p>'
  const { allies, handDamage, unsplit } = contributions(b)
  const list = allies.sort((a, b) => b.damage - a.damage)
  return (
    '<p>' +
    b.r +
    'R · ' +
    (b.win ? '승리' : '패배') +
    '</p>' + handLine(handDamage, unsplit, b) +
    list
      .map(
        (x) =>
          '<div class="meter"><i style="width:' +
          (100 * x.damage) / Math.max(1, list[0].damage) +
          '%"></i><span>' +
          x.label +
          '</span><b>' +
          x.damage.toLocaleString() +
          '</b></div>',
      )
      .join('')
  )
}

// Keep each sprite and HP bar readable even where the perspective road compresses rows.
// Store offsets only on playback snapshots. Never move a combatant or change hit testing.
export function project(frames, bosses, column, w, h) {
  const bound = (n, min, max) => Math.max(min, Math.min(max, n))
  let previous = new Map()
  for (const { units } of frames) {
    for (const u of units) {
      const last = previous.get(u.id)
      u.baseX = (column(u.x - 0.5) * w) / 100
      u.baseY = (combatLane(u.y - 0.5) * h) / 100
      // Stagger crowded columns once. Keep the offset while standing, even if a neighbour dies.
      const stagger = !previous.size && units.some(v=>v!==u && v.x===u.x && Math.abs(v.y-u.y)===1)
      const distance = last ? Math.hypot(u.baseX-last.baseX,u.baseY-last.baseY) : 0
      const carry = distance < .1 ? 1 : distance >= 120 ? 0 : .75
      u.px = u.baseX + (last ? (last.px-last.baseX)*carry : stagger ? (Math.floor(u.y)%2?25:-25) : 0)
      u.py = u.baseY + (last ? (last.py-last.baseY)*carry : 0)
    }
    for (let pass = 0; pass < 14; pass++) {
      let move = false
      for (let i = 0; i < units.length; i++) {
        const a = units[i]
        for (let j = 0; j < i; j++) {
          const b = units[j]
          const extra = bosses.has(a.id) || bosses.has(b.id) ? 27 : a.giant || b.giant ? 13 : 0
          const dx = a.px - b.px,
            dy = a.py - b.py
          const width = 68 + extra, height = 70 + extra
          if (Math.abs(dx) >= width || Math.abs(dy) >= height) continue
          const d = Math.hypot(dx / width, dy / height)
          if (d >= 0.999) continue
          const factor = d ? ((1 - d) * 0.5) / d : 0
          const x = d ? dx * factor : 43,
            y = d ? dy * factor : i % 2 ? 14 : -14
          a.px += x
          b.px -= x
          a.py += y
          b.py -= y
          move = true
        }
      }
      for (const u of units) {
        const margin = bosses.has(u.id) ? 74 : 49
        u.px = bound(u.px, margin, w - margin)
        u.py = bound(u.py, 0.56 * h, 0.81 * h)
      }
      if (!move) break
    }
    // Limit only the change in visual separation. A charge still moves at full speed.
    for(const u of units){
      const old=previous.get(u.id)
      if(!old || Math.hypot(u.baseX-old.baseX,u.baseY-old.baseY)>=120) continue
      const dx=(u.px-u.baseX)-(old.px-old.baseX),dy=(u.py-u.baseY)-(old.py-old.baseY)
      const length=Math.hypot(dx,dy)
      if(length>11){
        u.px=bound(u.px-dx*(1-11/length),49,w-49)
        u.py=bound(u.py-dy*(1-11/length),.56*h,.81*h)
      }
    }
    previous = new Map(units.map((u) => [u.id, u]))
  }
  smoothTracks(frames)
  // Smoothing two crossing paths can put their silhouettes back together.
  for(const {units} of frames) for(let i=1;i<units.length;i++){
    const a=units[i]
    for(let j=0;j<i;j++){
      const b=units[j],dx=a.px-b.px,dy=a.py-b.py
      if(Math.abs(dx)>=48||Math.abs(dy)>=48) continue
      const d=Math.hypot(dx,dy)
      if(d>=48)continue
      const x=d?dx*(48-d)/(2*d):24,y=d?dy*(48-d)/(2*d):0
      a.px=bound(a.px+x,49,w-49)
      b.px=bound(b.px-x,49,w-49)
      a.py=bound(a.py+y,.56*h,.81*h)
      b.py=bound(b.py-y,.56*h,.81*h)
    }
  }
}

// Smooth the projected crowd offsets, never the simulation. Keep spell targets
// and sprites on the same track. Split at teleports, spawns and disappearances.
export function smoothTracks(frames) {
  let previous = new Map()
  const paths = []
  for (const { units } of frames) {
    const current = new Map()
    for (const u of units) {
      let path = previous.get(u.id)
      const last = path?.at(-1)
      if (!last || Math.hypot(u.px-last.px,u.py-last.py) >= 120) {
        path = []
        paths.push(path)
      }
      current.set(u.id,path)
      path.push(u)
    }
    previous = current
  }
  for (const path of paths) {
    const raw = path.map(u => [u.px,u.py])
    let stride = 0
    for (const [i,u] of path.entries()) {
      const before = path[i-1]
      if (before && i+1 < path.length) {
        // Symmetric weights keep constant velocity and preserve event timing.
        const a=raw[Math.max(0,i-2)], b=raw[i-1], c=raw[i], d=raw[i+1], e=raw[Math.min(i+2,path.length-1)]
        const blend = k => (a[k]+4*b[k]+6*c[k]+4*d[k]+e[k])/16
        u.px=blend(0)
        u.py=blend(1)
      }
      const travel = before ? Math.hypot(u.px-before.px,u.py-before.py) : 0
      const stepping = !before || u.x == null || Math.hypot(u.x-before.x,u.y-before.y) > .002
      u.walk = stepping && travel > 1 && !u.frozen && !u.stun && !u.root
      if (u.walk) stride += Math.min(11,travel)
      u.step = Math.floor(stride/26)%2
      // Footfall follows distance, not wall time. No idle bobbing or sliding on pause.
      u.lift = u.walk ? 2.5*Math.sin(Math.PI*stride/26)**2*Math.min(1,travel/4) : 0
    }
  }
}
