import rest4 from './art/rest4.mjs'
import act0 from './art/act0.mjs'
import act1 from './art/act1.mjs'
import act2 from './art/act2.mjs'
import act3 from './art/act3.mjs'
import act4 from './art/act4.mjs'
import rest0 from './art/rest0.mjs'
import rest1 from './art/rest1.mjs'
import rest3 from './art/rest3.mjs'

// The plates are in visual order. Combat job numbers must remain compatible with existing saves.
const sheets = [act0, act1, act2, act3, act4]
const idleSheets = [rest0, rest1, null, rest3, rest4]
const artRows = [
  [0,1,2,3,4,5,6],
  [0,1,2,3,4,5,6],
  [0,2,1,6,5,3,4],
  [0,1,2,4,3,5,6],
  [0,1,2,3,4,6,5],
]
const allyId = 1000
// The legacy plates remain available for non-DOM asset inventory checks.
function artwork(id, frame) {
  const index = (id - allyId) % 140
  const family = Math.floor(index / 28)
  const tile = index % 28
  const sheet = frame === 5 ? sheets[family] : idleSheets[family] || sheets[family]
  return sheet[tile]
}
// 48 × 48 costume atlas. Columns: helm, weapon, back/off-hand, enamel, stance.
// Body plans are shared, with separate equipment for every promotion.
const costumes = [
  'bare sword ribs cobalt ready;band saber scarf red run;cap crystal robe violet float;plume lance kite blue brace;wolf twin pelt amber run;witch sun tome red float;tiara moon aegis cyan high',
  'hair bow quiver green ready;visor longbow veil cyan kneel;hood crystal robe violet float;hawk siege pelt green kneel;tiara wingbow feathers cyan high;blind eclipse bats violet high;tiara moon tome cyan float',
  'hood bell robe blue ready;blind curse veil violet float;cap cross tome green high;wolf axe chains red run;beak plague smoke green low;mitre sun robe amber high;halo moon feathers cyan float',
  'slick dagger collar red ready;wolf claw pelt violet low;hair orb collar red float;hood twin scarf violet kneel;horn hook smoke cyan run;tiara scythe mantle red high;top cane bats violet float',
  'horn club tail red brace;ram axe scarf amber run;bull hammer kite blue brace;wolf twinaxe chains red low;horn cleaver pelt red run;bull mace tower cobalt brace;ram banner aegis amber high',
  'crown cleaver chains violet high;dragon runeblade mantle cyan run;mitre soul smoke green float;halo hammer royal amber brace;bull twinaxe wings red run;lich eclipse tome violet float;wing cross royal cyan high',
  'hood thorn bats violet low;hawk siege veil red brace;tiara orb tome violet high;dragon ballista pelt amber kneel;tail tempest wings cyan run;lich soul wings violet float;crown crystal feathers cyan high',
  'mitre curse chains red high;beak hook smoke violet ready;halo crystal wings cyan float;blind scythe mantle amber run;lich plague bats green float;wing bell tome amber high;crown eclipse feathers red high',
  'horn saber bats violet high;hawk twin smoke blue low;top soul mantle red float;beak scythe wings violet kneel;ram claw collar red run;dragon trident chains red brace;crown cane wings amber float',
  'bull cleaver wings red low;dragon twinaxe tail amber run;ram mace royal violet brace;flame axe smoke red high;bull hook chains green run;dragon hammer tower cyan brace;flame banner wings amber high',
  'emperor runeblade royal amber high;oracle eclipse stars violet float;abyss maw inferno red brace',
  'plume sword kite blue ready;cap bow quiver blue ready;hood lance scarf green run;band twin veil red low;wing banner mantle blue high;hawk thorn quiver green low;visor lance kite red ready;cap orb pelt amber ready;bull mace tower blue brace;mitre cross robe amber high;witch sun tome red high;wing hammer royal blue brace;lion warhammer royal red high;stag ballista feathers green kneel;halo eclipse mantle violet float',
  'wing lance tower amber brace;mitre sun royal white high;hood cleaver chains red low;lion runeblade mantle cyan high;emperor cane royal amber high;abyss runeblade inferno violet brace',
].flatMap((line) => line.split(';').map((x) => x.split(' ')))
const baseSkin = (u) =>
  u.origin == null || u.side
    ? (u.costume ?? 73 + (u.owner ? 2 : u.k))
    : u.g === 4
      ? 70 + u.origin / 2
      : allyId + u.origin * 28 + artRows[u.origin][u.job || 0] * 4 + (u.g ?? 0)
export function skin(u) {
  const base = baseSkin(u)
  if (base>=70 && base<=72 && !u.side && u.g===4) return base+100*(u.job>=3?2:u.job>=1?1:0)
  if (u.paths?.length !== 3) return base
  return base + (base >= allyId ? 140 : 100) * (u.paths[2] ? 2 : 1)
}
const palette = {
  cobalt: '283153 475881 819ac3 d8f5ff',
  blue: '1c3262 265ab0 429cff 9ee9ff',
  cyan: '114559 13859d 49e9ec d5fffc',
  violet: '392056 7143b6 bd7cff f5deff',
  red: '571b43 a81e47 fa4947 ffad74',
  amber: '7a351c c86723 ffb529 fff599',
  green: '154454 117664 46d998 caff92',
  bone: '76637a bba4a2 f5deb0 fffad6',
  night: '1b1737 372956 604182 9983b4',
  skin: '773750 ba696d f4a685 ffd7ad',
  ash: '523053 845474 b784a3 edb4ce',
  white: '414267 8586a9 c7d0e4 ffffff',
}
for (const k in palette) palette[k] = palette[k].split(' ').map((x) => '#' + x)
const elfSkin=['#4b295f','#8d549e','#c08bd5','#ffd4fc']
const ivory=['#52445e','#c5bacc','#fff2da','#ffffff']
const silver=['#454568','#9298c2','#d3def7','#ffffff']
const cache = new Map()
// Mythics are drawn procedurally, so there is no separate recruitment plate.
// Double the contour resolution before scaling the portrait, preserving flat fills.
function enlarge(ink,ctx) {
  const {width:w,height:h}=ink
  const out=ctx.createImageData(w*2,h*2)
  const a=new Uint32Array(ink.data.buffer), b=new Uint32Array(out.data.buffer)
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const i=y*w+x, k=y*w*4+x*2, e=a[i]
    const up=y?a[i-w]:e, l=x?a[i-1]:e, r=x+1<w?a[i+1]:e, down=y+1<h?a[i+w]:e
    const edge=up!==down && l!==r
    b[k]=edge&&l===up?l:e
    b[k+1]=edge&&r===up?r:e
    b[k+w*2]=edge&&l===down?l:e
    b[k+w*2+1]=edge&&r===down?r:e
  }
  return out
}
export function pixel(id, pose = 0, portrait = false) {
  if (id >= allyId && typeof document==='undefined') return artwork(id, pose)
  const key = portrait ? -1-id : id * 128 + pose
  if (cache.has(key)) return cache.get(key)
  // Keep saved art keys and the explicit per-family plate order. The procedural
  // wardrobe uses logical job order instead of the old plate order.
  const slot=id>=allyId?(id-allyId)%140:-1
  const grade=slot<0 ? -1 : slot%4
  const tier=slot<0 ? Math.floor(id/100) : Math.floor((id-allyId)/140)
  const awakened=tier>=1, crest=tier>=2
  if(slot>=0){
    const origin=Math.floor(slot/28)
    id=origin*7+artRows[origin].indexOf(Math.floor(slot/4)%7)+(grade===3?35:0)
  }else id%=100
  const [hat, weapon, back, color, stance] = costumes[id]
  const family = id >= 73 ? 5 : id >= 70 ? [0, 2, 4][id - 70] : Math.floor((id % 35) / 7),
    legend = id >= 35 && id < 73
  const { night: N, white: W, amber: G, bone: B } = palette,
    C = family===2 && id===14 ? ivory : palette[color],
    M = legend || family===2 ? G : W,
    S = [B, elfSkin, palette.skin, W, palette.red, palette.skin][family],
    D = '#110f23',
    L = '#ffffef',
    A = family===2 && !legend ? W : legend ? N : grade===1 ? palette.green : grade===2 ? palette.violet : palette.cobalt
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 48
  const ctx = canvas.getContext('2d'),
    ink = ctx.createImageData(48, 48),
    bits = new Uint32Array(ink.data.buffer)
  const code = (c) => 0xff000000 | parseInt(c.slice(5, 7) + c.slice(3, 5) + c.slice(1, 3), 16)
  let X = 0,
    Y = 0
  function box(x, y, w, h, c) {
    const v = code(c)
    for (let i = Math.max(0, x + X); i < Math.min(48, x + X + w); i++)
      for (let j = Math.max(0, y + Y); j < Math.min(48, y + Y + h); j++) bits[j * 48 + i] = v
  }
  function line(c, ...p) {
    for (let i = 2; i < p.length; i += 2) {
      const x = p[i - 2],
        y = p[i - 1],
        dx = p[i] - x,
        dy = p[i + 1] - y,
        n = Math.max(Math.abs(dx), Math.abs(dy), 1)
      for (let t = 0; t <= n; t++) box(x + Math.round((dx * t) / n), y + Math.round((dy * t) / n), 1, 1, c)
    }
  }
  function poly(c, ...p) {
    for (let y = -Y; y < 48 - Y; y++) {
      const xs = []
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length,
          a = p[i + 1],
          b = p[j + 1]
        if (a <= y !== b <= y) xs.push(p[i] + ((p[j] - p[i]) * (y - a)) / (b - a))
      }
      xs.sort((x, y) => x - y)
      for (let i = 0; i < xs.length; i += 2)
        box(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]), 1, c)
    }
    line(c, ...p, p[0], p[1])
  }
  function plate(x, y, w, h, p) {
    box(x + 1, y, w - 2, h, D)
    box(x, y + 1, w, h - 2, D)
    box(x + 1, y + 1, w - 2, h - 2, p[0])
    box(x + 2, y + 1, w - 4, h - 3, p[1])
    box(x + 2, y + 1, w - 4, 2, p[2])
    box(x + 2, y + 1, 2, 1, p[3])
  }
  function gem(x, y, p, n = 3) {
    poly(p[0], x, y - n, x + n, y, x, y + n, x - n, y)
    line(p[2], x - n + 1, y, x, y - n + 1, x + n - 1, y)
    line(p[3], x, y - n + 1, x, y + 1)
  }
  const is = (key, ...opts) => opts.includes(key),
    arch = (family === 1 && ![2, 5, 6].includes(id % 7)) || [74, 78, 86].includes(id)
  const air = stance === 'float',
    kneel = stance === 'kneel',
    low = stance === 'low',
    run = stance === 'run',
    wide = family === 4 || id >= 85
  const wind = pose === 4,
    attack = pose === 5,
    hit = pose === 6,
    fallen = pose === 7 || pose === 8
  // 0..8 are also used by cards and the death sequence. Combat adds two
  // stride lengths and separate physical and magic action sequences.
  const walking = pose >= 9 && pose <= 40,
    cycle = walking ? (pose - 9) * Math.PI / 8 : 0,
    amplitude = walking ? (pose < 25 ? .5 : 1) : 0,
    swing = Math.sin(cycle) * amplitude,
    step = pose > 40 ? pose - (pose > 72 ? 72 : 40) : 0,
    casting = pose > 72
  const segment = step < 8 ? 0 : step < 12 ? 1 : step < 16 ? 2 : step < 23 ? 3 : 4
  const positions = [0, 8, 12, 16, 23, 32]
  const blend = (step - positions[segment]) / (positions[segment + 1] - positions[segment])
  function joint(rest, ready, arc, strike, follow) {
    if (!step) return rest
    const keys = [rest, ready, arc, strike, follow, rest]
    return Math.round(keys[segment] + (keys[segment + 1] - keys[segment]) * blend)
  }
  const stride = pose === 2 ? 3 : pose === 3 ? -2 : (run || low ? 2 : 0) + Math.round(5 * swing)
  const dy =
    (kneel ? 3 : low ? 2 : air ? -2 : 0) +
    (pose === 1 || pose === 3 ? 1 : wind ? (arch ? 3 : -2) : attack ? 1 : fallen ? (pose === 7 ? 7 : 15) : 0)
  const dx = air && pose === 2 ? 2 : air && pose === 3 ? -1 : hit ? -3 : attack ? 3 : wind ? -2 : run ? 1 : 0
  const flick = pose === 1 ? 2 : wind ? 3 : joint(0, 2, 3, 0, -2) + Math.round(swing * 2)
  if (!air)
    for (const side of [-1, 1]) {
      const x = 21 + side * (5 + stride + (wide ? 2 : 0)),
        lift = Math.round(4 * Math.max(0, side * Math.cos(cycle)) * amplitude),
        y = (pose === 2 && side === 1) || (pose === 3 && side === -1) ? 39 : 41 - lift
      line(D, 20, 31, x, y)
      if (walking) {
        const hip = 21 + side * (wide ? 6 : 4)
        const knee = Math.round((hip + x + lift) / 2)
        plate(knee - 3, 32 - (lift >> 1), 7, 7, A)
      }
      plate(x - 3, 33 - lift, 7, 9, A)
      plate(x - 3, y - 2, 10, 6, N)
      box(x - 2, y, 6, 1, M[1])
      box(x - 2, 36 - lift, 5, 2, C[2])
    }
  X = dx
  Y = dy
  // Capes, wings and off-hand silhouettes
  if(family===3){
    poly(palette.red[0],17,24,4,16,9,28,2,39,15,35,23,38,30,23,35,16)
    line(palette.red[2],15,24,5,17,10,29,3,38,14,34)
  }
  const hem = air ? 41 + Math.round(2 * amplitude * Math.cos(cycle)) : 38
  if (!is(back, 'tail', 'ribs', 'quiver', 'chains')) {
    poly(family===3?palette.red[0]:C[0], 19, 20, 12, 24, 5, hem - 4, 2, hem, 15, hem - 1, 19, hem - 5, 29, hem, 27, 24)
    poly(family===3?palette.red[1]:C[1], 15, 24, 11, hem - 5, 4, hem - 1, 12, hem - 2, 19, 29)
    line(M[2], 5, hem, 14, hem - 2, 17, hem - 5)
  }
  if (is(back, 'wings', 'bats', 'inferno', 'stars', 'feathers') || id === 70) {
    const p = back === 'feathers' ? W : back === 'stars' ? palette.cyan : C
    for (const side of [-1, 1]) {
      const x = side < 0 ? 1 : 42,
        y = 7 + flick
      for (let t = 2; t >= 0; t--) {
        const a = y + t * 6
        poly(p[0], 21, 25, x + 2, a + 8, x, a, x + side * -7, a + 5, 22, 20)
        line(p[2], x, a, x - side * 4, a + 6, 20, 23)
        line(p[1], x + 1, a + 4, x - side * 6, a + 10, 19, 24)
      }
    }
  }
  if (back === 'quiver') {
    for (let i = 0; i < 3; i++) {
      line(M[2], 4 + i * 3, 13 - i, 16, 33)
      box(3 + i * 3, 11 - i, 2, 5, C[2])
    }
    plate(8, 22, 7, 13, N)
  }
  if (back === 'tail' || back === 'chains') {
    for (let i = 0; i < 8; i++) {
      const y = 26 + Math.round(Math.sin(i * 0.52) * 9)
      plate(i * 2 + 2, y, 5, 5, back === 'tail' ? S : M)
    }
  }
  if (back === 'scarf' || back === 'veil') {
    poly(C[2], 20, 24, 9, 20, 1, 20 - flick, 6, 24, 2, 26, 14, 24, 21, 29)
  }
  if (back === 'pelt')
    for (let i = 0; i < 4; i++) poly(B[2], 11 + i * 2, 22, 5 + i * 2, 26 + i, 12 + i * 2, 27 + i)
  if (air || is(back, 'robe', 'tome', 'mantle', 'royal')) {
    poly(family===2?W[2]:N[1], 15, 26, 9, hem, 20, hem - 2, 28, hem, 26, 25)
    line(M[2], 18, 28, 14, hem - 2, 22, hem - 3, 27, hem - 1)
    line(C[2], 23, 28, 24, hem - 4)
  }
  plate(14, 22, 15, 13, A)
  plate(15, 23, 12, 8, C)
  if (back === 'ribs') for (let i = 0; i < 3; i++) line(B[2], 16, 25 + i * 2, 21, 26 + i * 2, 26, 25 + i * 2)
  else {
    line(M[2], 15, 25, 21, 29, 27, 25)
    gem(22, 26, C)
  }
  box(14, 32, 15, 2, N[0])
  plate(20, 31, 6, 5, M)
  for (const i of [-1, 1]) {
    const x = 19 + i * (wide ? 9 : 7)
    plate(x - 2, 22, wide ? 11 : 8, wide ? 9 : 7, legend ? C : A)
    line(M[2], x - 1, 26, x + 4, 26, x + 5, 25)
    if (wide || legend) poly(M[2], x, 24, x - 2, 19, x + 3, 23)
  }
  // Tier silhouettes: paired studs, swept pauldrons, then the legendary kit.
  if(grade===1 || grade===2){
    for(const dir of [-1,1]){
      const x=22+dir*(wide?11:9)
      if(grade===1){
        plate(x-3,22,7,6,palette.green)
        gem(x,24,palette.cyan,2)
      }else{
        poly(N[0],x-dir*5,25,x+dir*6,17,x+dir*4,28,x,30)
        line(palette.violet[2],x-dir*4,25,x+dir*5,19,x+dir*3,27)
        gem(x,25,palette.violet,3)
      }
    }
  }
  // Faces and headgear
  const hair = family === 1 ? silver : family === 3 ? N : C
  if (is(hat, 'hair', 'tail', 'slick', 'band', 'blind', 'hawk', 'wolf', 'visor', 'oracle')) {
    poly(hair[1], 23, 9, 15, 9, 10, 17, 8, 28, 14, 23, 16, 25, 20, 19)
    line(hair[3], 11, 20, 14, 13, 19, 11)
    if (hat === 'tail') poly(hair[2], 17, 12, 10, 6, 5, 8, 1, 16 + flick, 7, 12, 11, 11, 14, 15)
  }
  if (hat === 'halo' || id === 71 || hat === 'emperor') {
    line(G[2], 8, 12, 9, 7, 16, 3, 26, 3, 33, 8, 33, 14)
    for (const x of [9, 32]) gem(x, 9, C, 2)
  }
  if (hat === 'plume' || hat === 'lion') {
    poly(C[2], 23, 13, 20, 5, 12, 4, 5, 8, 3, 16, 10, 10, 17, 11)
    line(C[3], 7, 8, 13, 5, 18, 6)
  }
  plate(14, 10, 16, 14, S)
  box(18, 19, 10, 4, S[2])
  if (family === 0) {
    box(18, 21, 10, 3, B[2])
    for (const x of [19, 22, 25]) box(x, 22, 1, 2, D)
    box(23, 19, 2, 2, D)
  }
  if (family === 1) {
    poly(S[2], 17, 16, 8, 13, 15, 20, 18, 19)
    line(S[0], 12, 16, 16, 18)
    box(14, 19, 2, 3, G[2])
  }
  if (family === 3) {
    line(D, 21, 21, 27, 21)
    box(22, 21, 1, 2, L)
    box(26, 21, 1, 2, L)
  }
  if (hat !== 'bare') {
    const p = is(hat, 'slick', 'hair', 'tail', 'hawk', 'band', 'blind')
      ? hair
      : is(hat, 'plume', 'lion', 'wing', 'dragon', 'visor')
        ? A
        : C
    poly(p[0], 12, 21, 12, 13, 16, 9, 24, 8, 29, 11, 30, 15, 20, 14, 16, 19)
    poly(p[1], 13, 17, 14, 12, 20, 9, 25, 10, 29, 13, 20, 12)
    line(p[3], 15, 12, 20, 10, 24, 10)
    if (is(hat, 'hair', 'slick', 'tail', 'band')) poly(p[2], 15, 12, 19, 18, 25, 11, 21, 14, 19, 12)
    if (is(hat, 'hood', 'beak', 'cap', 'witch', 'lich', 'oracle')) {
      poly(p[1], 12, 14, 7, 13, 16, 4, 23, 7, 29, 13, 18, 10)
      line(M[2], 12, 16, 18, 11, 25, 11, 29, 14)
    }
    if (hat === 'witch' || hat === 'oracle') {
      poly(p[1], 8, 14, 12, 3, 8, 1, 20, 3, 27, 12)
      plate(5, 12, 30, 4, p)
      gem(25, 13, G)
    }
    if (is(hat, 'mitre', 'top', 'lich')) {
      plate(13, 3, 15, 11, hat === 'top' ? N : C)
      box(14, 10, 14, 2, M[2])
      if (hat !== 'top') line(G[3], 21, 3, 21, 12)
    }
    if (is(hat, 'crown', 'emperor', 'lich', 'tiara')) {
      for (let i = 0; i < 3; i++)
        poly(G[2], 14 + i * 6, 12, 12 + i * 7, hat === 'tiara' ? 9 : i === 1 ? 2 : 5, 18 + i * 6, 13)
      line(G[3], 14, 12, 28, 12)
      gem(22, 12, C)
    }
    if (is(hat, 'wing', 'hawk', 'wolf', 'dragon', 'lion', 'stag'))
      for (let i = 0; i < 3; i++)
        poly(hat === 'wolf' ? A[2] : M[2], 16, 13 + i * 3, 5 + i, 5 + i * 5, 10 + i, 12 + i * 4)
  }
  if (family === 4 || is(hat, 'dragon', 'ram', 'horn', 'abyss', 'stag', 'emperor')) {
    for (const sign of [-1, 1]) {
      const x = 21 + sign * 7,
        y = family===4 ? (is(hat,'bull','ram')?5:2) : is(hat, 'bull', 'ram') ? 7 : 3,
        p = hat === 'flame' ? palette.red : M
      poly(p[0], x, 16, x + sign * 7, 11, x + sign * 8, y, x + sign * 4, 9, x, 10)
      line(p[2], x, 12, x + sign * 5, 10, x + sign * 8, y)
      if (hat === 'ram') line(p[2], x + sign * 8, y, x + sign * 9, 15, x + sign * 5, 17)
      if (hat === 'stag') line(G[2], x + sign * 6, 10, x + sign * 3, 4, x + sign * 3, 1)
    }
  }
  if (hat === 'flame' || id === 72)
    for (let i = 0; i < 4; i++)
      poly(i % 2 ? G[2] : C[2], 13 + i * 4, 12, 16 + i * 4, 2 + (i % 2) * 4, 19 + i * 4, 11)
  if (is(hat, 'visor', 'dragon', 'plume', 'lion', 'blind', 'wing') || family === 4) plate(15, 14, 16, 8, A)
  for (const x of [18, 26]) {
    box(x, 15, 4, 4, D)
    box(x + 1, 16, family === 0 ? 2 : 3, 2, family === 0 || family === 4 ? C[2] : L)
    box(x + 2, 16, 1, 2, family === 0 || family === 4 ? L : C[0])
  }
  if (hat === 'beak') poly(B[2], 19, 19, 28, 18, 34, 24, 24, 22)
  if (legend) gem(22, 12, C, 2)
  // The kingdom fields a uniform steel corps with an open visor, red horsehair and white tabard.
  if (family === 5) {
    const trim = id >= 85 ? G : W
    if (![82, 83, 87].includes(id)) {
      poly(palette.red[1], 24, 10, 22, 4, 13, 3, 5, 7, 6, 14, 11, 9, 18, 8, 20, 11)
      line(palette.red[3], 7, 8, 13, 4, 21, 5, 23, 8)
      plate(12, 9, 19, 10, trim)
      box(14, 14, 17, 2, trim[1])
      box(17, 16, 13, 3, D)
      box(19, 17, 3, 1, L)
      box(26, 17, 2, 1, L)
      box(23, 15, 2, 6, trim[2])
      line(trim[3], 15, 13, 20, 10, 25, 10)
      if (id >= 85) gem(23, 12, palette.red, 3)
    }
    plate(14, 23, 14, 12, trim)
    box(17, 25, 9, 10, W[3])
    box(20, 24, 3, 11, palette.red[1])
    box(17, 27, 9, 2, palette.red[1])
    if (id >= 84) {
      for (let i = 0; i < 3; i++) poly(G[2], 12, 14 + i * 2, 2, 9 + i * 4, 9, 16 + i * 2)
    }
  }
  // Weapon sockets are animated independently of the chest and feet.
  function blade(x, y, tx, ty, p) {
    const l = Math.hypot(tx - x, ty - y),
      u = Math.round(((ty - y) / l) * 3),
      v = Math.round(((x - tx) / l) * 3)
    poly(p[1], x - u, y - v, tx, ty, x + u, y + v)
    line(p[3], x + u, y + v, tx, ty)
    line(p[2], x, y, tx, ty)
    line(D, x - 2 * u, y - 2 * v, x + 2 * u, y + 2 * v)
    line(G[2], x - 2 * u, y - 2 * v - 1, x + 2 * u, y + 2 * v - 1)
  }
  const pump = Math.round(2 * swing)
  const wx = wind ? 27 : attack ? 32 : joint(33, 29, 31, 35, 33) - pump,
    wy = wind ? 18 : attack ? 26 : (casting ? joint(29, 23, 22, 25, 27) : joint(29, 21, 20, 26, 31)) + pump
  if (step && !arch) {
    for (let i = -2; i <= 2; i++) line(Math.abs(i) === 2 ? D : A[2], 28, 27 + i, wx, wy + i)
  }
  if (arch) {
    const cross = is(weapon, 'ballista', 'siege'),
      tall = is(weapon, 'longbow', 'thorn', 'wingbow', 'tempest') ? 16 : 12
    const bend = wind ? 7 : attack ? 1 : joint(4, 7, 7, 1, 3),
      bx = attack ? 33 : joint(31, 32, 33, 33, 30) - pump,
      by = wind ? 21 : attack ? 23 : joint(26, 22, 22, 22, 23) + pump
    if (cross) {
      plate(bx - 14, by - 2, 24, 6, N)
      plate(bx - 7, by - 5, 9, 4, M)
      gem(bx + 1, by - 3, C)
    }
    for (const side of [-1, 1]) {
      const ty = by + side * (cross ? 9 : tall)
      line(W[1], bx - bend * 2, by, bx - 2, ty)
      for (let t = 0; t < 3; t++)
        line([D, M[2], C[2]][t], bx + t - 3, ty, bx + t + 4, by + side * 6, bx + t + 4, by)
      if (weapon !== 'bow') gem(bx + 1, ty - side * 3, C)
      if (is(weapon, 'thorn', 'recurved', 'wingbow', 'ballista')) blade(bx + 4, by + side * 6, bx + 11, ty, M)
      if (is(weapon, 'double', 'tempest')) line(C[2], bx - 6, ty, bx + 1, by + side * 4, bx, by)
      if (is(weapon, 'wingbow', 'tempest'))
        line(W[3], bx + 5, by + side * 5, bx + 10, ty - side * 4, bx + 9, ty)
    }
    if (step < 16 || step >= 29) {
      const tip = joint(43, 39, 39, 45, 40)
      line(G[2], bx - bend * 2, by, tip - 1, by)
      poly(L, tip, by, tip - 4, by - 2, tip - 4, by + 2)
    }
    const grip = step ? joint(23, 18, 18, 17, 16) : bx - bend * 2
    plate(grip - 3, by, 6, 5, A)
  } else if (is(weapon, 'sword', 'saber', 'dagger', 'twin', 'runeblade', 'cleaver', 'claw', 'lance')) {
    if (weapon === 'twin') blade(11 + pump, 27 - pump, joint(0, 7, 5, 2, 0), joint(14, 8, 11, 16, 17), W)
    const lance = weapon === 'lance'
    const tx = wind ? 15 : attack ? 44 : joint(lance ? 38 : 43, lance ? 29 : 17, 36, 46, 44) - pump,
      ty = wind ? 2 : attack ? 28 : joint(weapon === 'dagger' ? 20 : lance ? 1 : 10, 4, 2, 24, 37) + (lance ? 0 : pump)
    if (lance) line(G[1], joint(wx - 3, 29, 27, 10, 13), joint(41, 40, 37, 30, 22), tx, ty)
    if (weapon === 'claw') {
      for (let t = 0; t < 3; t++) line(W[3], wx + t * 2, wy, tx, t * 4 + 15)
    } else {
      if (weapon === 'cleaver') blade(wx - 3, wy, tx - 6, ty, A)
      blade(wx, wy, tx, ty, weapon === 'runeblade' ? C : W)
      if (weapon === 'saber') line(W[3], wx + 2, wy, tx, ty + 5, tx - 3, ty - 4)
      if (weapon === 'runeblade') gem(wx, wy - 4, C)
    }
  } else {
    const top = stance === 'high' ? 8 : 13
    const tx = wind ? 21 : attack ? 40 : (casting ? joint(36, 31, 35, 39, 38) : joint(36, 19, 34, 39, 38)) - pump,
      ty = wind ? 4 : attack ? 21 : (casting ? joint(top, 8, 9, 16, 13) : joint(top, 8, 8, 23, 34)) + pump
    const buttX = !step ? wx - 2 : joint(31, 34, 29, 23, 22),
      buttY = casting ? joint(39, 35, 36, 37, 39) : joint(39, 35, 34, 34, 27)
    line(D, buttX, buttY, wx, wy, tx, ty)
    line(G[2], buttX + 1, buttY, wx + 1, wy, tx + 1, ty)
    if (is(weapon, 'hammer', 'mace', 'club', 'warhammer', 'maw')) {
      const w = weapon === 'warhammer' ? 18 : weapon === 'club' ? 7 : 13
      plate(tx - (w >> 1), ty - 4, w, 11, weapon === 'club' ? G : A)
      if (weapon !== 'club') {
        gem(tx, ty + 1, C, 4)
        for (const t of [-4, 0, 4]) line(M[2], tx + t, ty - 3, tx + t, ty - 7)
      }
      if (weapon === 'maw') for (let t = -5; t <= 5; t += 3) line(B[3], tx + t, ty + 5, tx + t, ty + 9)
    } else if (is(weapon, 'axe', 'twinaxe', 'hook', 'scythe')) {
      const ax = (x, y) => {
        poly(M[1], x - 6, y - 5, x + 4, y - 1, x + 7, y - 4, x + 7, y + 7, x - 3, y + 4, x - 6, y + 7)
        line(W[3], x + 7, y - 4, x + 7, y + 7, x + 3, y + 6)
        gem(x, y, C)
      }
      if (weapon === 'twinaxe') {
        line(G[2], 13, 31, 6, 17)
        ax(6, 17)
      }
      if (is(weapon, 'hook', 'scythe')) {
        poly(W[1], tx + 3, ty + 3, tx, ty - 4, tx - 11, ty - 5, tx - 17, ty + 4, tx - 9, ty - 1)
        line(C[3], tx + 2, ty, tx - 9, ty - 5, tx - 17, ty + 4)
      } else ax(tx, ty)
    } else if (weapon === 'banner') {
      poly(C[2], tx, ty, tx - 19, ty - 6, tx - 15, ty, tx - 20, ty + 4, tx, ty + 8)
      gem(tx - 6, ty + 2, M)
    } else if (weapon === 'trident') {
      for (const t of [-4, 0, 4]) line(M[3], tx + t, ty - 6, tx + t, ty + 4, tx, ty + 8)
    } else {
      if (is(weapon, 'sun', 'curse', 'eclipse', 'moon', 'plague', 'soul'))
        for (let i = 0; i < 8; i++)
          gem(
            tx + Math.round(6 * Math.cos(i * 0.785)),
            ty + Math.round(6 * Math.sin(i * 0.785)),
            is(weapon, 'eclipse', 'curse') ? N : M,
            2,
          )
      if (is(weapon, 'bell', 'cross')) {
        plate(tx - 2, ty - 6, 5, 14, G)
        plate(tx - 6, ty - 2, 13, 5, M)
      }
      if (weapon === 'bell') plate(tx - 4, ty + 1, 9, 6, G)
      if (is(weapon, 'cane', 'orb', 'moon')) plate(tx - 4, ty - 4, 10, 10, A)
      if (weapon === 'plague') plate(tx - 4, ty - 4, 10, 10, B)
      gem(tx, ty, weapon === 'sun' ? G : C, is(weapon, 'eclipse', 'crystal') ? 6 : 4)
      if (weapon === 'soul' || weapon === 'curse') for (const t of [-3, 3]) box(tx + t - 1, ty, 2, 2, D)
    }
  }
  if (!arch) plate(wx - 3, wy - 1, 7, 6, A)
  // The off-hand counters the sword arm. Move the shield and grip together.
  X += joint(0, 3, 2, -1, -2) + pump
  Y += joint(0, -3, -3, -1, 1) - pump
  plate(10, 27, 7, 7, A)
  if (is(back, 'royal', 'kite', 'tower', 'aegis', 'tome')) {
    const x = wind ? 16 : 12,
      y = wind ? 21 : 28
    if (back === 'tome') {
      plate(5, y - 4, 14, 10, G)
      box(6, y - 3, 12, 6, B[3])
      line(D, 12, y - 3, 12, y + 3)
      gem(9, y, C, 2)
    } else {
      const w = back === 'tower' ? 10 : 8,
        h = back === 'tower' ? 13 : 9
      poly(M[2], x - w, y - 6, x, y - h, x + w, y - 6, x + w - 1, y + 6, x, y + h + 2, x - w + 1, y + 6)
      poly(
        A[0],
        x - w + 2,
        y - 5,
        x,
        y - h + 2,
        x + w - 2,
        y - 5,
        x + w - 3,
        y + 5,
        x,
        y + h,
        x - w + 3,
        y + 5,
      )
      line(M[3], x, y - h + 1, x, y + h)
      gem(x, y, back === 'aegis' ? palette.cyan : C, 5)
      if (back === 'royal') for (const t of [-5, 5]) gem(x + t, y - 4, G, 2)
    }
  }
  if (family === 5 && is(back, 'kite', 'tower', 'royal')) {
    plate(4, 21, 16, 16, id >= 84 ? G : W)
    box(6, 24, 12, 10, palette.red[1])
    line(L, 8, 27, 15, 27)
    box(11, 24, 2, 9, L)
  }
  // Head ornaments remain legible when a shield covers the shoulder.
  if(grade===1){
    poly(palette.green[0],16,13,5,10,3,4,11,6,17,10)
    line(palette.green[2],4,5,10,7,16,12)
    gem(15,12,palette.green)
  }else if(grade===2){
    for(const d of [-1,1]){
      poly(N[0],21,13,21+d*11,6,21+d*8,13)
      line(palette.violet[2],21,12,21+d*10,7)
    }
    gem(21,10,palette.violet,4)
  }
  if(family===2 && id===14){
    box(18,10,8,2,G[2]);box(21,8,2,6,G[2])
    line(G[2],14,29,11,37,19,36,27,37)
  }
  if (crest) {
    X = Y = 0
    for (const dir of [-1, 1]) {
      for (let j = 0; j < 9; j++) {
        const x = 23 + dir * (13 + (j >> 1))
        box(x, 25 - j * 2, 3, 3, C[1])
        box(x + 1, 25 - j * 2, 1, 2, C[3])
        if (j % 3 === 0) gem(x, 25 - j * 2, G, 2)
      }
    }
    box(15, 4, 17, 2, G[2])
    for (const x of [15, 23, 31]) gem(x, 3, C, 3)
  } else if (awakened) {
    X = Y = 0
    for (const dir of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const x = 23 + dir * (13 + j)
        box(x, 20 - j + (pose < 9 ? pose % 2 : 0), 2, 7, G[1])
        box(x, 20 - j + (pose < 9 ? pose % 2 : 0), 2, 3, G[3])
        box(x, 27 - j, 2, 3, C[2])
      }
    }
    for (let i = 0; i < 5; i++) box(16 + i * 3, 3 - Math.abs(i - 2), 2, 2, G[3])
    gem(23, 4, G, 3)
  }
  const flat = bits.slice()
  for (let i = 48; i < bits.length - 48; i++)
    if (!flat[i] && (flat[i + 1] || flat[i - 1] || flat[i + 48] || flat[i - 48])) bits[i] = code(D)
  if (portrait) {
    const large=enlarge(enlarge(enlarge(ink,ctx),ctx),ctx)
    canvas.width=canvas.height=large.width
    ctx.putImageData(large,0,0)
  } else ctx.putImageData(ink, 0, 0)
  const uri = canvas.toDataURL()
  cache.set(key, uri)
  return uri
}
export function sprite(u,extra=''){
  const id=skin(u)
  return '<img class="pixel '+extra+'" alt="" draggable="false" data-skin="'+id+'" src="'+pixel(id)+'">'
}
export function pose(img, n) {
  if (img.dataset.pose === String(n)) return
  const id = +img.dataset.skin
  const src = pixel(id, n)
  if (img.getAttribute('src') !== src) img.src = src
  img.dataset.pose = n
}
export function animateIdle() {
  let t = 0
  setInterval(() => {
    t++
    for (const img of document.querySelectorAll('img[data-skin]')) {
      if (img.closest('.playing .actor,.changing,[hidden]')) continue
      const preview = img.closest('.evolve,.preview')
      const phase = t % 14
      if (preview && phase === 10) cue(img, img.parentElement.dataset.skill || '')
      pose(img, preview && phase >= 9 && phase <= 11 ? (phase === 9 ? 4 : 5) : Math.floor(t / 2) % 2)
    }
  }, 155)
}
// The close-up and the combat sprite share the same weapon windup, release and local skill cue.
// Targeted effects (projectiles, heals, impacts) are driven separately by the battle log.
export function cue(img, skill, speed = 1) {
  const effect = document.createElement('i')
  const kind = /휠윈드|회전/.test(skill)
    ? 'spin'
    : /저격|사격|연발|관통|화살비/.test(skill)
      ? 'draw'
      : /기원|성역|치유|구원/.test(skill)
        ? 'bless'
        : /결계|방벽|철벽|수호|도발/.test(skill)
          ? 'guard'
          : /포식|흡혈|혈|적출|송곳니|박쥐/.test(skill)
            ? 'fang'
            : /저주|심판|역병|종말|화염|폭발|황혼|암흑|빙하|마력탄/.test(skill)
              ? 'hex'
              : /분쇄|처형|충격|강탈/.test(skill)
                ? 'smash'
                : 'swing'
  effect.className = 'cue ' + kind
  const size = img.offsetWidth
  effect.style.cssText =
    'width:' +
    size +
    'px;height:' +
    size +
    'px;left:' +
    (img.offsetLeft + size / 2) +
    'px;top:' +
    (img.offsetTop + img.offsetHeight / 2) +
    'px'
  img.parentElement.append(effect)
  const turns = kind === 'spin' ? 350 : kind === 'swing' ? 105 : 0
  const zoom = kind === 'draw' ? 'translateX(24%)' : 'scale(1.1)'
  effect.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.72) rotate(' + -turns + 'deg)', opacity: 0.3 },
      { opacity: 0.95, offset: 0.35 },
      { transform: 'translate(-50%,-50%) ' + zoom, opacity: 0 },
    ],
    { duration: 435 / Math.sqrt(speed) },
  ).onfinish = () => effect.remove()
}
