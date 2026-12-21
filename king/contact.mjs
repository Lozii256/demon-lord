// Give a group a stable set of approach angles. The actual attack check still
// uses the actor's weapon range. No steering displacement for immobilised units.
export function surround(friends, enemies, t) {
  const packs = new Map()
  for (const a of friends) {
    const target = a.target
    if (!a.king || a.range >= 2 || !target || target.hp <= 0 || !target.side) continue
    if (!packs.has(target)) packs.set(target, [])
    packs.get(target).push(a)
  }
  for (const enemy of enemies) {
    const group = packs.get(enemy)
    if (
      !group ||
      (group.length < 3 && !group.some((a) => a.stuck >= 8) && !enemy.ring) ||
      group.length < 2 ||
      !group.some((a) => Math.hypot(a.x - enemy.x, a.y - enemy.y) < 2.35)
    ) {
      delete enemy.ring
      continue
    }
    // Assign the nearest unclaimed bearing; keep it until the pack changes.
    const distance = (a) => Math.hypot(a.x - enemy.x, a.y - enemy.y)
    const size = group.length
    if (!enemy.ring || enemy.ring.size !== size || group.some((a) => !enemy.ring.has(a))) {
      const free = Array.from({ length: size }, (_, i) => Math.PI + (2 * Math.PI * i) / size)
      const ring = new Map()
      for (const a of group.sort((a,b)=>Number(distance(b)<=b.range+.001)-Number(distance(a)<=a.range+.001)||distance(a)-distance(b)||a.id-b.id)) {
        const angle=Math.atan2(a.y-enemy.y,a.x-enemy.x)
        let best=0
        for(let j=1;j<free.length;j++)
          if(Math.cos(free[j]-angle)>Math.cos(free[best]-angle)) best=j
        const [rad]=free.splice(best,1)
        const planted=distance(a)<=a.range+.001
        ring.set(a,[Math.cos(planted?angle:rad),Math.sin(planted?angle:rad)])
      }
      enemy.ring = ring
    }
    // Only open the arc when an incoming fighter has been blocked for 0.4 s.
    if (group.some(a => a.stuck >= 8)) enemy.ring.clearUntil = t + 18
    enemy.ring.jammed = enemy.ring.clearUntil > t
    if (enemy.root <= t && enemy.stun <= t && !group.some(a=>distance(a)<=a.range+0.001)) {
      // Keep a path around a cornered target, easing it back from the edge.
      const margin = 1.25
      const steer = (n, limit) =>
        Math.min(0.06, Math.max(-0.06, Math.max(margin, Math.min(limit - margin, n)) - n))
      enemy.x += steer(enemy.x, 10)
      enemy.y += steer(enemy.y, 5)
    }
    for (const [a, [dx, dy]] of enemy.ring) {
      if (a.root > t || a.stun > t || a.retreat > t) continue
      const x = a.x - enemy.x,
        y = a.y - enemy.y
      const dist = Math.hypot(x, y)
      if (dist > 2.35 || dist <= a.range + 0.001) continue
      // Follow a short arc around the target instead of trying to cross it.
      const theta = Math.atan2(y, x)
      const delta = Math.atan2(x * dy - y * dx, x * dx + y * dy)
      const bearing = theta + Math.max(-0.55, Math.min(0.55, delta))
      const radius = Math.max(0.865, Math.min(a.range - 0.015, 0.92))
      const mx = radius * Math.cos(bearing) - x,
        my = radius * Math.sin(bearing) - y
      const step = Math.min(1, a.speed / 20 / Math.max(0.001, Math.hypot(mx, my)))
      if (Math.abs(mx * step) + Math.abs(my * step) > 0.002) a.moved = t
      a.x += mx * step
      a.y += my * step
    }
  }
}

// Ranged units follow a live friendly line, but never walk backwards to reform it.
// Close enough for enemy backliners to contest them; the weapon range stays unchanged.
export function supportAdvance(a, friends, foes) {
  const sign = a.side ? -1 : 1
  const front = friends.filter(v => v.range < 2 && sign * (v.x - a.x) > 0 &&
    foes.some(b => Math.hypot(v.x-b.x,v.y-b.y) <= v.range + .2))
    .sort((v,w) => Math.abs(v.y-a.y)-Math.abs(w.y-a.y) || sign*(w.x-v.x))[0]
  const shooters = foes.filter(v=>v.range>=2)
  const opposed = shooters.some(v=>Math.hypot(a.x-v.x,a.y-v.y)<=Math.min(a.range,v.range)+.001)
  if (front) {
    const depth = sign * (front.x-a.x)
    const spacing = shooters.length ? (opposed ? 1.5 : .9) : 2
    // An ally who has flanked the target must not pull the backline through it.
    const screen = foes.filter(b=>Math.abs(b.y-a.y)<1.3 && sign*(b.x-a.x)>0)
      .reduce((d,b)=>Math.min(d,sign*(b.x-a.x)-1.25),Infinity)
    const advance=Math.min(depth-spacing,screen)
    if (advance>.16) return {x:a.x+sign*advance,y:a.y}
  } else if (!friends.some(v=>v.range<2) && shooters.length && !opposed) {
    // When the front line is gone, both sets of ranged soldiers close the gap.
    const b=shooters.reduce((v,w)=>Math.hypot(v.x-a.x,v.y-a.y)<Math.hypot(w.x-a.x,w.y-a.y)?v:w)
    const d=Math.hypot(b.x-a.x,b.y-a.y)
    const distance=d-Math.min(a.range,b.range)+.04
    if (sign*(b.x-a.x)>0 && distance>.16)
      return {x:a.x+(b.x-a.x)*distance/d,y:a.y+(b.y-a.y)*distance/d}
  }
}
