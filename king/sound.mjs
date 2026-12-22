// Synthesized effects. The compressor limits overlapping casts, the bus leaves headroom.
export function mixer(ctx, destination = ctx.destination) {
  const bus = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor()
  bus.gain.value = 0.62
  limiter.threshold.value = -11
  limiter.ratio.value = 8
  limiter.attack.value = 0.003
  bus.connect(limiter).connect(destination)
  const sample = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = sample.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  function play(source, output, delay, duration, gain, attack = 0.005) {
    const t = ctx.currentTime + delay,
      v = ctx.createGain()
    v.gain.setValueAtTime(0.0001, t)
    v.gain.exponentialRampToValueAtTime(gain, t + attack)
    v.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    output.connect(v).connect(bus)
    source.start(t)
    source.stop(t + duration + 0.01)
  }
  function note(hz, end, at, len, vol, wave = 'sine', fade) {
    const o = ctx.createOscillator()
    o.type = wave
    o.frequency.setValueAtTime(hz, ctx.currentTime + at)
    o.frequency.exponentialRampToValueAtTime(end, ctx.currentTime + at + len * 0.7)
    play(o, o, at, len, vol, fade)
  }
  function dust(freq, at, len, vol) {
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter()
    s.buffer = sample
    f.type = 'bandpass'
    f.frequency.value = freq
    s.connect(f)
    play(s, f, at, len, vol)
  }
  function boom(at = 0, f = 145) {
    note(f, 39, at, 0.54, 0.49, 'triangle')
    dust(650, at, 0.44, 0.32)
    dust(4800, at, 0.08, 0.13)
  }
  let next = 0,
    nextSpell = 0
  let nextVolley=0
  let nextContact=0, nextCritical=0
  return function sound(kind) {
    if (ctx.state === 'suspended') ctx.resume()
    if(kind==='handShatter'||kind==='handStrike'){
      boom(0,112)
      note(72,32,.03,.6,.46)
      dust(280,.05,.36,.24)
      if(kind==='handShatter'){
        dust(5600,0,.17,.23)
        ;[1480,2220,3320,1880,2810].forEach((hz,i)=>note(hz,hz*.7,.02+i*.042,.23,.07))
      }else note(330,495,.12,.38,.11)
      return
    }
    // Separate bus timing for boss openings: common attacks cannot mask the cue.
    if(kind==='bossWindup'){
      note(82,58,0,.42,.18,'triangle')
      note(196,146,.12,.32,.14,'triangle')
      note(293,196,.28,.37,.10)
      dust(900,0,.42,.13)
      return
    }
    if(typeof kind==='string'&&kind.startsWith('bossImpact-')){
      const type=kind.slice(11)
      const pitch={arrow:280,wave:111,quake:72,light:440,fire:148,axe:190,void:94}[type]||120
      note(pitch,Math.max(38,pitch*.34),0,.42,.24,'triangle')
      dust(type==='light'?3800:type==='arrow'?2800:720,0,.32,.22)
      note(type==='light'?880:68,type==='light'?660:42,.05,.30,.10)
      return
    }
    if(kind==='volley'){
      if(nextVolley>ctx.currentTime)return
      nextVolley=ctx.currentTime+.65
      dust(1350,0,.125,.12)
      note(122,48,0,.22,.18,'triangle')
      note(690,355,.045,.115,.055)
      return
    }
    if (['crimson', 'void', 'ice', 'ember'].includes(kind)) {
      if (nextSpell > ctx.currentTime) return
      nextSpell = ctx.currentTime + 0.15
      if (kind === 'ice') for (const hz of [1046, 1568, 2093]) note(hz, hz * 0.97, hz / 14000, 0.38, 0.08)
      else if (kind === 'crimson') {
        note(320, 58, 0, 0.23, 0.22, 'triangle')
        note(200, 84, 0.16, 0.2, 0.18)
      } else if (kind === 'void') {
        note(66, 286, 0, 0.3, 0.22, 'triangle')
        note(180, 38, 0.21, 0.26, 0.24)
      } else {
        dust(410, 0, 0.45, 0.22)
        note(138, 42, 0, 0.4, 0.22)
      }
      dust(kind === 'ice' ? 5400 : 1450, 0, 0.32, 0.15)
      return
    }
    // A projectile launch must not consume the impact slot. Never queue late hits.
    if (typeof kind === 'string' && kind.startsWith('contact')) {
      const critical = kind === 'contactCrit'
      const now = ctx.currentTime
      if (now < (critical ? nextCritical : nextContact)) return
      nextContact = now + .075
      if (critical) nextCritical = now + .075
      if (kind === 'contactBlock') {
        dust(2050, 0, .055, .075)
        note(925, 731, 0, .12, .085, 'triangle')
      } else if (critical) {
        dust(3100, 0, .088, .14)
        note(465, 78, 0, .145, .16, 'triangle')
        note(1395, 930, 0, .085, .05)
      } else {
        const heavy = kind === 'contactHeavy'
        dust(heavy ? 840 : 2400, 0, .09, .12)
        note(heavy ? 183 : 290, 57, 0, .12, .115, 'triangle')
      }
      return
    }
    if (['bow', 'hit', 'cast', 'heavy'].includes(kind)) {
      if (next > ctx.currentTime) return
      next = ctx.currentTime + 0.075
      if (kind === 'bow') {
        dust(3600, 0, 0.13, 0.105)
        note(810, 235, 0, 0.105, 0.075)
      } else if (kind === 'cast') note(710, 1200, 0, 0.24, 0.135)
      else {
        dust(kind === 'hit' ? 2400 : 840, 0, 0.1, 0.17)
        note(kind === 'hit' ? 290 : 175, 57, 0, 0.13, 0.145, 'triangle')
      }
      return
    }
    if (typeof kind === 'string' && kind.startsWith('crown-')) {
      const base = { guard: 147, blood: 165, blade: 196, arrow: 330, support: 392, spell: 247 }[kind.slice(6)]
      boom(0, base * 0.8)
      for (const [i, r] of [1, 1.5, 2, 3].entries())
        note(base * r, base * r * 1.025, i * 0.063, 0.44, 0.108, 'triangle')
      return
    }
    if (kind === 'omen' || kind === 'fall') {
      const pitch = kind === 'omen' ? 246 : 330
      note(pitch, pitch * 0.95, 0, 0.17, 0.13, 'triangle')
      note(pitch * 0.75, pitch * 0.46, 0.14, 0.26, 0.14, 'triangle')
      return
    }
    if (kind === 'awaken') {
      dust(480, 0.01, 0.3, 0.14)
      for (const [i, hz] of [294, 440, 587, 880].entries())
        note(hz, hz * 1.02, i * 0.046, 0.42, 0.09, 'triangle')
      return
    }
    if (kind === 'prize') {
      for (const [i, f] of [880, 1318, 1175, 1760].entries()) {
        note(f, f, 0.63 + 0.075 * i, 0.75, 0.117)
        note(f * 1.49, f * 1.5, 0.76 + 0.075 * i, 0.41, 0.057)
      }
      return
    }
    if (['evolve2', 'evolve3', 'study', 'relic', 'royal', 'finish', 'rise', 'approach'].includes(kind)) {
      // The rising fourth is shared by the three scores, with a different cadence for each event.
      const tones = {
        evolve2: [50, 57, 62, 65, 69],
        evolve3: [38, 50, 57, 62, 65, 69, 74, 81],
        study: [62, 65, 69, 76],
        relic: [81, 88, 86, 93],
        royal: [57, 64, 69, 76, 81, 85, 88],
        finish: [50, 45, 38],
        rise: [45, 57, 62, 69],
        approach: [50, 57],
      }[kind]
      const metal = kind === 'royal' || kind === 'relic'
      if (kind === 'finish' || kind === 'evolve3' || kind === 'royal')
        boom(0.018, kind === 'finish' ? 83 : 132)
      if (kind === 'evolve2') boom(0,110)
      if (kind === 'evolve3' || kind === 'evolve2') {
        dust(2800,0.04,0.22,0.15)
        note(1760,1760,0.26,0.66,0.09)
        if(kind==='evolve3') note(96,48,0.24,0.68,0.28,'triangle')
      }
      if (kind === 'finish') dust(380, 0, 0.74, 0.39)
      if (kind === 'rise') note(90, 1120, 0, 0.32, 0.12, 'sine', 0.24)
      if (kind === 'approach') dust(2200, 0, 0.29, 0.1)
      tones.forEach((m, i) => {
        const f = 440 * 2 ** ((m - 69) / 12),
          at = i * (metal ? 0.072 : 0.066)
        note(f * 0.99, f, at, metal ? 0.83 : 0.56, 0.124, metal ? 'sine' : 'triangle')
        note(f * 2.012, f * 2.002, at + 0.018, 0.39, 0.043)
        if (metal) note(f * 1.498, f * 1.499, at + 0.2, 0.46, 0.042)
      })
      return
    }
    if (kind === 'guard' || kind === 'remedy' || kind === 'slash' || kind === 'blast') {
      if (nextSpell > ctx.currentTime) return
      nextSpell = ctx.currentTime + 0.19
      if (kind === 'guard') {
        dust(2050, 0, 0.09, 0.11)
        for (const f of [370, 734, 1098]) note(f, f * 0.95, 0.014, 0.34, 0.08)
      } else if (kind === 'remedy') {
        for (const [i, f] of [587, 880, 1175].entries()) note(f * 0.97, f, i * 0.04, 0.29, 0.071)
      } else if (kind === 'slash') {
        dust(2700, 0, 0.17, 0.105)
        note(770, 93, 0, 0.16, 0.12, 'triangle')
      } else {
        dust(260, 0, 0.39, 0.13)
        note(116, 42, 0, 0.34, 0.18)
      }
      return
    }
    if (kind === 'legendDraw' || kind === 'mythicDraw') {
      const mythic = kind === 'mythicDraw'
      const hit = mythic ? 0.62 : 0.35
      // The crack lands as the doors part. The existing tier chime answers at the flip.
      note(mythic ? 56 : 110, mythic ? 164 : 440, 0, hit + 0.12, 0.16, 'triangle', hit)
      if (mythic) {
        dust(360, 0, 0.59, 0.25)
        note(115, 45, 0.18, 0.47, 0.19)
        dust(3200, hit, 0.38, 0.14)
      }
      boom(hit, mythic ? 95 : 175)
      const bells = mythic ? [147, 220, 349, 440, 587] : [440, 660, 880]
      bells.forEach((hz, i) => note(hz, hz * 1.004, hit + i * 0.072, 0.6, 0.09))
      return
    }
    if(typeof kind==='string'&&kind.startsWith('pity')){
      const tones=kind==='pityWin'?[440,554,660]:[[0],[294],[330],[392,494],[440,660]][Number(kind.slice(-1))]
      tones.forEach((hz,i)=>note(hz,hz*1.01,i*.066,.15,.07,'triangle'))
      return
    }
    if (kind === 'charge' || kind === 'charged') {
      const length = kind === 'charge' ? 0.54 : 0.78
      for (let i = 0; i < 6; i++) {
        const at = length * (i / 6) ** 0.76
        dust(1350 + i * 510, at, 0.073, 0.105)
        note(148 * 2 ** (i / 4), 115, at, 0.061, 0.09, 'triangle')
      }
      note(185, 1480, 0.03, length - 0.06, 0.079, 'sine', length - 0.14)
      note(70, 126, 0, 0.32, 0.23, 'triangle')
      dust(600, 0, 0.18, 0.15)
      note(112, 47, 0.17, 0.38, 0.24)
      note(255, 1160, 0.18, 0.39, 0.082, 'sine', 0.22)
      return
    }
    if (kind === 'unseal') {
      boom(0, 160)
      dust(2600, 0, 0.16, 0.145)
      note(118, 56, 0.095, 0.27, 0.18)
      return
    }
    if (kind === 'roll') {
      for (let i = 0; i < 6; i++) note(430 + i * 68, 200, i * 0.042, 0.047, 0.065, 'triangle')
      return
    }
    if (kind === 'voucher') {
      for (const [i, hz] of [659, 988, 1318].entries()) note(hz, hz, i * 0.065, 0.32, 0.115)
      return
    }
    if (kind === 'miss') {
      dust(1000, 0, 0.16, 0.075)
      note(187, 91, 0, 0.15, 0.115)
      return
    }
    if (kind === 'boss') {
      for (const at of [0.02, 0.215, 0.44]) {
        dust(410, at, 0.36, 0.165)
        note(95, 43, at, 0.41, 0.23)
      }
      note(145, 146.8, 0.28, 1.28, 0.1, 'sawtooth', 0.17)
      boom()
      for (const f of [73, 110, 147]) note(f * 0.88, f, 0, 1.1, 0.12, 'triangle', 0.1)
      return
    }
    const win = kind === 'win'
    if (kind === 'loss') {
      note(220, 164, 0, 0.42, 0.12)
      note(147, 110, 0.19, 0.6, 0.18)
      return
    }
    const g = win ? 2 : kind
    const chimes = [
      [660, 880],
      [587, 880, 1175],
      [392, 587, 784, 1175],
      [330, 494, 659, 831, 988],
      [220, 330, 440, 554, 659, 988, 1319],
    ]
    if (g >= 2 && !win) boom(0, g === 4 ? 100 : 163)
    if (g === 4) {
      note(62, 98, 0, 1.35, 0.24, 'triangle', 0.1)
      boom(0.23, 220)
      dust(6200, 0.26, 0.63, 0.14)
    }
    if (!win && g >= 3) {
      for (const [i, hz] of (g === 4 ? [146, 220, 294, 440, 587] : [165, 247, 330]).entries())
        note(hz * 0.96, hz, 0.08 * i, 0.85, 0.087, 'triangle', 0.048)
    }
    const tones = win ? [523, 659, 784, 1047] : chimes[g]
    tones.forEach((f, i) => {
      const delay = i * (win ? 0.09 : g === 4 ? 0.068 : 0.047)
      note(f, f, delay, 0.27 + g * 0.15, 0.13, 'sine')
      note(f * 2.01, f * 2, delay, 0.2 + g * 0.06, 0.04)
      if (g >= 3) note(f * 0.5, f * 0.5, delay + 0.09, 0.82, 0.09, 'triangle')
    })
  }
}
