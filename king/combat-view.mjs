// Process only events already reached by the playback clock. Never read final stats.
export function combatView(clip, arena, sound) {
  // No live contribution ledger. The result screen still reads engine stats.
  const team = new Set(clip.initial.filter(u=>!u.side).map(u=>u.id))
  const cards = new Map()
  let layout
  function numbers(e, target, speed, actors) {
    const damage = e.kind === '피해'
    const key = e.b + (damage ? '/d' : '/h')
    let card = cards.get(key)
    if (!card?.el.isConnected || e.t - card.start >= Math.max(3, Math.round(speed * 3.5))) {
      card?.el.remove()
      card = {
        el: document.createElement('b'),
        start: e.t,
        sum: 0,
        critical: false,
      }
      cards.set(key, card)
      const node = card.el
      node.className = 'float runningNumber ' + (damage ? (team.has(e.b) ? 'hurtAlly' : 'hurtFoe') : 'mend')
      // Use the actual nameplate geometry in arena coordinates, even when hidden.
      // Read nameplates together once per rendered frame, before inserting labels.
      if (!layout) {
        const bounds = arena.getBoundingClientRect()
        const scale = bounds.width / arena.clientWidth || 1
        layout = new Map([...actors.values()].filter(u=>!u.hidden).map(u=>{
          const label = u.querySelector('.actorLabel'), health = u.querySelector('.health')
          const plate = label?.getClientRects().length ? label : health?.getClientRects().length ? health : u
          const r = plate.getBoundingClientRect()
          return [u,{x:(r.left-bounds.left)/scale, right:(r.right-bounds.left)/scale,
            y:(r.top-bounds.top)/scale, bottom:(r.bottom-bounds.top)/scale}]
        }))
      }
      // Keep opposing numbers on the outside of the shared melee front.
      const side = target.classList.contains('foe') ? 1 : -1
      const width = arena.clientWidth, height = arena.clientHeight
      const anchor = parseFloat(target.style.left)*width/100 + side*(damage?22:54)
      const top = layout.get(target)?.y ?? (parseFloat(target.style.top)*height/100-122)
      // Reserve space for the upward animation and for totals that grow in place.
      // Test every candidate after clamping, including against earlier labels.
      const active = [...cards.values()].filter(c=>c!==card && c.el.isConnected)
      // Leave room for health bars moving across the label during its brief rise.
      const moving = new Set(clip.steps?.map(step=>step.el))
      const plates = [...layout].map(([actor,r])=>({ ...r, margin:moving.has(actor)?130:55 }))
      let best = Infinity
      for (const dx of [0, 76, -76, 152, -152]) {
        const x = Math.max(76,Math.min(width-76,anchor+side*dx))
        for (let row=0; row<5; row++) {
          const y = Math.max(78,Math.min(height-12,top-20-row*54))
          const bars = plates.filter(r=>x+r.margin>r.x && x-r.margin<r.right && y+18>r.y && y-68<r.bottom)
          const labels = active.filter(c=>Math.abs(c.x-x)<80 && Math.abs(c.y-y)<54)
          const cost = bars.length*1000 + labels.length*500 + Math.abs(x-anchor) + row*54
          if (cost<best) {best=cost;card.x=x;card.y=y}
          if (y===78 || (!bars.length && !labels.length)) break
        }
        if (best<76) break
      }
      node.style.left = card.x + 'px'
      node.style.top = card.y + 'px'
      node.dataset.target = e.b
      node.onanimationend = () => node.remove()
      arena.append(node)
    }
    card.sum += e.value
    if (e.critical && !card.critical) {
      card.critical = true
      card.el.classList.add('strongHit')
      if (damage) sound('hit')
    }
    card.el.textContent = (damage ? '−' : '+') + card.sum
  }
  return (prev, n, speed, actors) => {
    layout = null
    for (let t = prev + 1; t <= n; t++) {
      for (const e of clip.log[t]) {
        if (!['피해', '회복', '흡수'].includes(e.kind) || !e.value) continue
        const target = actors.get(e.b)
        // At high speeds omit minor floating text only.
        if (target && (speed===1 || e.critical || e.value>=speed*9)) numbers(e, target, speed, actors)
      }
    }
  }
}
