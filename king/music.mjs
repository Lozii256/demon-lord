import { mixer } from './sound.mjs'

// Only constructed after a gesture. Decode each embedded recording once, and
// keep a separate playhead per score so short rounds never restart the riff.
export function soundtrack(ctx, options) {
  const volume = ctx.createGain(),
    effects = ctx.createGain(),
    duck = ctx.createGain()
  volume.connect(duck).connect(ctx.destination)
  effects.connect(ctx.destination)
  const chime = mixer(ctx, effects)
  const loads = new Map(),
    offsets = {}
  let wanted = 'haven',
    active,
    job = 0,
    subdued = false
  const set = (param, value, time = 0.04) => param.setTargetAtTime(value, ctx.currentTime, time)
  const refresh = () => {
    set(volume.gain, options.sound ? (options.music / 100) * (subdued ? 0.085 : 0.24) : 0)
    set(effects.gain, options.sound ? options.sfx / 100 : 0, 0.01)
  }
  refresh()
  async function decode(track) {
    const data = window.scores?.[track]
    const raw = data
      ? Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer
      : await (await fetch('./music/' + track + '.ogg')).arrayBuffer()
    return ctx.decodeAudioData(raw)
  }
  async function change(track) {
    wanted = track
    const token = ++job
    if (active?.track === track || !options.sound || !options.music) return
    if (!loads.has(track)) loads.set(track, decode(track))
    let buffer
    try {
      buffer = await loads.get(track)
    } catch (err) {
      loads.delete(track)
      console.warn('Music unavailable', track, err)
      return
    }
    if (job !== token || !options.sound || !options.music) return
    const now = ctx.currentTime
    if (active) {
      const { source, gain, started, track: previous } = active
      offsets[previous] = (now - started) % source.buffer.duration
      set(gain.gain, 0, 0.085)
      source.stop(now + 0.5)
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    source.connect(gain).connect(volume)
    gain.gain.value = 0
    set(gain.gain, 1, 0.075)
    const offset = offsets[track] || 0
    source.start(now, offset)
    active = { track, gain, source, started: now - offset }
  }
  const hush = () => {
    const t = ctx.currentTime
    duck.gain.cancelScheduledValues(t)
    set(duck.gain, 0.34, 0.035)
    duck.gain.setTargetAtTime(1, t + 0.48, 0.28)
  }
  return {
    scene: change,
    silence(){
      set(volume.gain,0,.012)
      set(effects.gain,0,.012)
    },
    pause(on) {
      subdued = on
      refresh()
    },
    sync() {
      refresh()
      if (wanted !== active?.track) change(wanted)
    },
    play(cue) {
      if (!options.sound || !options.sfx) return
      if (cue >= 2 || /^(boss|crown-|relic|evolve|win|loss|finish)/.test(cue)) hush()
      chime(cue)
    },
  }
}
