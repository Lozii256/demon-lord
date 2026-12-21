// Process only events already reached by the playback clock. Never read final stats.
export function combatView(clip, arena, rows, sound) {
  const owners = new Map(clip.frames[0].units.filter((u) => u.owner).map((u) => [u.id, u.owner]))
  const team = new Map()
  for (const u of clip.initial)
    if (!u.side) {
      const row = rows.querySelector('[data-cast="' + u.id + '"]')
      team.set(u.id, {
        row,
        damage: 0,
        heal: 0,
        shield: 0,
        labels: ['damage', 'heal', 'shield'].map((k) => row.querySelector('.' + k)),
      })
    }
  const cards = new Map()
  const touched = new Set()
  function count(id, key, value) {
    const member = team.get(owners.get(id) ?? id)
    if (!member) return
    member[key] += value
    touched.add(member)
  }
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
        hits: 0,
        critical: false,
        reflected: true,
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
          const r = u.querySelector('.actorLabel').getBoundingClientRect()
          return [u,{x:(r.left-bounds.left)/scale, right:(r.right-bounds.left)/scale,
            y:(r.top-bounds.top)/scale, bottom:(r.bottom-bounds.top)/scale}]
        }))
      }
      const jitter = ((e.t*13 + Number(e.b)*7)%25)-12
      const x = Math.max(54, Math.min(arena.clientWidth-54,
        parseFloat(target.style.left)*arena.clientWidth/100 + (damage?-16:26) + jitter))
      // A lethal blow may arrive after the victim has been hidden for this frame.
      let y = (layout.get(target)?.y ?? (parseFloat(target.style.top)*arena.clientHeight/100-122)) - 20
      const plates = [...layout].filter(([u])=>u!==target).map(([,r])=>r)
      // Move above a nearby nameplate rather than through it, including overlapping rows.
      for(let pass=0;pass<plates.length;pass++){
        const hit = plates.find(r=>x+55>r.x && x-55<r.right && y+12>r.y && y-42<r.bottom)
        if(!hit)break
        y=hit.y-20
      }
      for(const other of cards.values()){
        if(other===card || !other.el.isConnected)continue
        if(Math.abs(parseFloat(other.el.style.left)-x)<56 && Math.abs(parseFloat(other.el.style.top)-y)<26)
          y-=28
      }
      node.style.left = x + 'px'
      node.style.top = y + 'px'
      node.dataset.target = e.b
      node.onanimationend = () => node.remove()
      arena.append(node)
    }
    card.sum += e.value
    card.hits++
    card.reflected &&= e.source === '가시 반사'
    if (e.critical && !card.critical) {
      card.critical = true
      card.el.classList.add('strongHit')
      if (damage) sound('hit')
    }
    card.el.textContent = (damage ? (card.reflected ? '반사 ' : card.critical ? '✦ ' : '−') : '+') + card.sum
    if (card.hits > 1) {
      const caption = document.createElement('small')
      caption.textContent = card.hits + '회'
      card.el.append(caption)
    }
  }
  return (prev, n, speed, actors) => {
    layout = null
    for (let t = prev + 1; t <= n; t++) {
      for (const u of clip.frames[t].units) if (u.owner) owners.set(u.id, u.owner)
      for (const e of clip.log[t]) {
        if (e.kind === '보호막 흡수') {
          count(e.b, 'shield', e.value)
          continue
        }
        if (!['피해', '회복', '흡수'].includes(e.kind) || !e.value) continue
        count(e.a, e.kind === '피해' ? 'damage' : 'heal', e.value)
        const target = actors.get(e.b)
        // At high speeds omit minor floating text only. The ledger above includes every hit.
        if (target && (speed===1 || e.critical || e.value>=speed*9)) numbers(e, target, speed, actors)
      }
    }
    for (const v of touched) {
      const values = [v.damage, v.heal, v.shield]
      for (let i = 0; i < values.length; i++) v.labels[i].textContent = values[i].toLocaleString()
    }
    touched.clear()
  }
}
