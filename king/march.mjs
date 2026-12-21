// r is the expedition-wide wave. It never resets a random stream at a stage boundary.
export const modes = {
  easy: { name: '쉬움', size: 10 },
  normal: { name: '보통', size: 20 },
  hard: { name: '어려움', size: 30 },
}
export const modeOf = (s) => modes[s.mode] || modes.normal
export const limit = (s) => modeOf(s).size * 3
export const stageNo = (s) => Math.ceil(s.r / modeOf(s).size)
export const waveNo = (s) => 1 + ((s.r - 1) % modeOf(s).size)
export const stageEnd = (s) => waveNo(s) === modeOf(s).size

// Reuse the published opposition and bosses without compounding their stats.
// Easy reaches the veteran waves in the second region and revisits them in the third.
// Later stretches rotate veteran waves with a fresh composition each cycle.
export function profile(s) {
  if (s.mode === 'easy') return s.r <= 20 ? s.r : s.r - 10
  if (s.r <= 20) return s.r
  if (s.mode === 'normal' && waveNo(s) === 10) return 10
  return 11 + ((s.r - 1) % 10)
}

// Applied once to generated enemies, never to the player's units.
// Natural levels accelerate the initial promotions. Preserve the easy tutorial
// and ramp only the opposing formation, once per wave.
export function challenge(s) {
  const start = s.mode === 'easy' ? 10 : 8
  const cap = s.mode === 'hard' ? 0.115 : 0.125
  const late =
    s.mode === 'easy'
      ? 0.065 * Math.max(0, (s.r - 20) / 10)
      : s.mode === 'normal'
        ? 0.045 * Math.max(0, (s.r - 40) / 20)
        : 0
  // First-region checkpoint for the current dice/frontline rules only.
  // Ramp into 18–25, then taper back to the established subsequent regions.
  const checkpoint=s.diceMode&&s.frontline&&s.mode==='normal'?
    1+.29*Math.max(0,Math.min(1,(s.r-12)/6,(30-s.r)/5)):1
  return previousChallenge(s) * checkpoint * (1 + late + cap * Math.min(1, Math.max(0, (s.r - start) / 16)))
}
function previousChallenge(s) {
  const r = s.r
  if (s.mode === 'easy') {
    if (r <= 10) return r === 10 ? 0.38 : 0.5
    if (r <= 20) return r === 20 ? 0.74 : Math.min(0.77, 0.52 + 0.04 * (r - 11))
    return r === 30 ? 0.88 : 0.86
  }
  if (s.mode === 'normal') {
    if (r < 10) return 0.82
    if (r === 10) return 1.25
    if (r % 20 === 0) return [0.8, 1.0, 1.18][r / 20 - 1]
    if (r === 30 || r === 50) return r === 30 ? 1.32 : 1.4
    return r <= 20 ? 1 : r <= 40 ? 1.09 : 1.18
  }
  if (r <= 15) return r === 15 ? 0.9 : 0.96
  if (r % 10 === 0) return [0, 0, 0.78, 0.91, 1.06, 1.17, 1.28, 1.38, 1.49, 1.6][r / 10]
  return r <= 20 ? 0.96 : Math.min(1.57, 0.9 + (r - 20) * 0.009)
}

// A soft formation objective for the last easy encounter. Two active pairs or one quartet qualify.
export function united(counts) {
  return counts.filter((n) => n >= 2).length >= 2 || counts.some((n) => n >= 4)
}

// A compact army trades bodies/coverage for veteran practice, not free rarity.
// Normal only; no changes to enemy stats, spawn odds or the starting ten waves.
export function compactTraining(s, count = s.army.filter(u=>u.pos>=0).length) {
  if(s.mode!=='normal')return {xp:0,hp:0,atk:0}
  if(s.r<=10)return {xp:count<=4?30:count===5?15:0,hp:0,atk:0}
  return count<=4 ? {xp:60,hp:18,atk:8} :
    count===5 ? {xp:35,hp:12,atk:5} :
    count===6 ? {xp:15,hp:6,atk:3} : {xp:0,hp:0,atk:0}
}

// Independent tempo factors, applied once when the encounter is generated.
// Normal's 15–20 bottleneck is softened; late foes take longer to defeat
// without stronger damage spikes. The 40/60 scripted bosses stay unchanged.
export function enemyTempo(s, champion=false) {
  if(s.mode!=='normal')return [1,1]
  if(s.diceMode&&s.r===60&&champion)return [.86,.86]
  if(s.diceMode&&[13,18,23,28,33,38,43,48,53,58].includes(s.r))return s.r<20?[1.08,1.05]:s.r<41?[1.29,1.12]:[1.4,1.10]
  if(s.r===15)return [.92,.94]
  if(s.r>=16&&s.r<=19)return [.94,.94]
  if(s.r===20&&champion)return [.97,.96]
  if(s.r>=41&&s.r<=59){
    if(s.r===50&&champion)return [1.4,1]
    return [1+.22*Math.min(1,(s.r-40)/6),1]
  }
  return [1,1]
}
