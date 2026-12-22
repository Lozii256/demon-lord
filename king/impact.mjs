// Use the playback clock. Pausing freezes the cues, and a new clip starts clean.
export function impactCues(enabled) {
  const cues = new Map()
  const types = new Map([['보호막 흡수','shieldImpact'],['회복','mendImpact'],['흡수','mendImpact'],['피해','damageImpact']])
  function record(e, speed) {
    const type = types.get(e.kind)
    if (!enabled || !type || !(e.value > 0)) return
    if (!cues.has(e.b)) cues.set(e.b, new Map())
    const duration = Math.ceil((type === 'damageImpact' ? 4 : 6)*Math.sqrt(speed))
    cues.get(e.b).set(type, {start:e.t,duration})
    // Rescue healing also sets critical. Only actual health damage earns the gold cue.
    if (type === "damageImpact" && e.critical)
      cues.get(e.b).set("criticalImpact", {start:e.t,duration:Math.ceil(6*Math.sqrt(speed))})
  }
  function paint(id, el, tick, alive) {
    const active = cues.get(id)
    if (!active) return
    for (const [type,{start,duration}] of active) {
      const age = tick-start
      if (!alive || age >= duration || age < 0) {
        el.classList.remove(type)
        el.style.removeProperty('--'+type)
        active.delete(type)
      } else {
        el.classList.add(type)
        el.style.setProperty('--'+type,String(1-age/duration))
      }
    }
    if (!active.size) cues.delete(id)
  }
  return {record,paint}
}

// Use the existing eight-tick exit window, including the last frame after victory.
export function foeExit(el, age, enabled) {
  if (enabled && age >= 0 && age < 8) {
    el.classList.add('foeFall')
    el.style.setProperty('--fall', String(age / 8))
  } else if (el.classList.contains('foeFall')) {
    el.classList.remove('foeFall')
    el.style.removeProperty('--fall')
  }
}
