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
      for (const a of group.sort((a, b) => distance(a) - distance(b) || a.id - b.id)) {
        const angle = Math.atan2(a.y - enemy.y, a.x - enemy.x)
        let best = 0
        for (let j = 1; j < free.length; j++)
          if (Math.cos(free[j] - angle) > Math.cos(free[best] - angle)) best = j
        const [rad] = free.splice(best, 1)
        ring.set(a, [Math.cos(rad), Math.sin(rad)])
      }
      enemy.ring = ring
    }
    // Only open the arc when an incoming fighter has been blocked for 0.4 s.
    if (group.some(a => a.stuck >= 8)) enemy.ring.clearUntil = t + 18
    enemy.ring.jammed = enemy.ring.clearUntil > t
    if (enemy.root <= t && enemy.stun <= t && (enemy.ring.jammed || !group.some(a=>distance(a)<=a.range+0.001))) {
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
      if (dist > 2.35 || (!enemy.ring.jammed && dist <= a.range + 0.001)) continue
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
