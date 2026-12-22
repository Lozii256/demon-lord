// Resolve one contact per rendered frame. Don't replay expired cues on a slow frame.
const periodic = new Set(['출혈','화상','중독'])
export function contactSound(log, units, prev, now, speed) {
  const first = Math.max(prev + 1, now - Math.ceil(4 * Math.sqrt(speed)) + 1)
  let cue
  for (let t = now; t >= first; t--) {
    for (const e of log[t] || []) {
      if (!(e.value > 0)) continue
      if (e.kind === '보호막 흡수') cue ??= 'contactBlock'
      if (e.kind !== '피해' || periodic.has(e.source)) continue
      if (e.critical) return 'contactCrit'
      if (units.get(e.a)?.k === 8) cue = 'contactHeavy'
      else if (cue !== 'contactHeavy') cue = 'contactHit'
    }
  }
  return cue
}
