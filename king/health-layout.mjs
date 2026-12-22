// Resolve only the visible screen geometry. No world coordinates or game state change.
export function separate(box, fixed, ceiling, floor, gap) {
  const near = fixed.filter(r=>box.left < r.right+gap && box.right+gap > r.left)
  const height = box.bottom-box.top
  const fits = y=>near.every(r=>y+height+gap<=r.top || y>=r.bottom+gap)
  if (fits(box.top)) return 0
  let best, cost = Infinity
  for (const r of near) {
    for (const y of [r.top-gap-height, r.bottom+gap]) {
      if (y<ceiling || y+height>floor || !fits(y)) continue
      const distance = Math.abs(y-box.top)
      if (distance<cost) {cost=distance;best=y}
    }
  }
  return best==null ? 0 : best-box.top
}

export function healthLayout(arena, actors) {
  // Read all bounds together after interpolation, including CSS entrance motion.
  const bounds = arena.getBoundingClientRect()
  const scale = bounds.height/arena.clientHeight
  if (!Number.isFinite(scale) || !scale) return
  const fixed = [], writes = []
  function place(el, number) {
    if (!el) return
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) return
    const old = parseFloat(el.style.getPropertyValue('--avoid-y')) || 0
    // Bars return to the unit once clear. Numbers keep their correction as they rise.
    const base = number ? 0 : old*scale
    const box = {left:r.left,right:r.right,top:r.top-base,bottom:r.bottom-base}
    const dy = separate(box,fixed,bounds.top,bounds.bottom,(number?6:3)*scale)
    fixed.push({...box,top:box.top+dy,bottom:box.bottom+dy})
    const next = (number?old:0)+dy/scale
    if (Math.abs(next-old)>.1) writes.push([el,next])
  }
  for (const actor of actors.values()) if (!actor.hidden) place(actor.querySelector('.health'),false)
  for (const el of arena.querySelectorAll('.runningNumber')) place(el,true)
  for (const [el,y] of writes) el.style.setProperty('--avoid-y',y+'px')
}
