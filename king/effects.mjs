const palettes = {
  crimson: ['#ff2958', '#ffb192'],
  ice: ['#3d9ffe', '#daffff'],
  void: ['#6720ce', '#e4a5ff'],
  ember: ['#ff5429', '#ffec77'],
}
export function burst(fx, source, x, y, r, sound) {
  const style = /핏빛|혈폭풍|박쥐/.test(source)
    ? 'crimson'
    : /암흑|황혼/.test(source)
      ? 'void'
      : /빙하|빙결/.test(source)
        ? 'ice'
        : /화염 폭발|연쇄 폭발|폭격|종말의 불꽃/.test(source)
          ? 'ember'
          : ''
  if (!style) return false
  sound(style)
  const [ink, light] = palettes[style]
  const inward = style === 'void',
    bat = style === 'crimson',
    ice = style === 'ice'
  const ring = fx(
    'haloSpell ' + style,
    x,
    y,
    [
      { scale: inward ? 1.2 : 0.25, opacity: 0.9, transform: 'scaleY(.58) rotate(0deg)' },
      { scale: 1, opacity: 0.75, offset: 0.44, transform: 'scaleY(.58) rotate(80deg)' },
      { scale: inward ? 0.05 : 1.15, transform: 'scaleY(.58) rotate(140deg)', opacity: 0 },
    ],
    600,
  )
  ring.style.width = ring.style.height = r * 2 + 'px'
  ring.style.setProperty('--ink', ink)
  ring.style.color = light
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + 0.2
    const dx = r * 0.72 * Math.cos(angle),
      dy = r * 0.44 * Math.sin(angle)
    const offset = (x, y) => 'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) '
    const from = bat
      ? offset(-dy, dx * 0.6)
      : inward
        ? offset(dx, dy)
        : ice
          ? offset(dx, dy + 14)
          : offset(dx + 48, dy - 145)
    const to = inward ? offset(0, -25) : offset(dx, dy - (bat ? 44 : ice ? 26 : 4))
    const spin = 'rotate(' + (bat ? dx / 3 : inward ? angle * 57 + 90 : ice ? dx / 4 : 18) + 'deg)'
    const shard = fx(
      'spellShard ' + style,
      x,
      y,
      [
        { transform: from + spin + ' scale(.35)', opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: to + spin + ' scale(1)', opacity: 1, offset: 0.76 },
        { transform: to + spin + ' scale(.6)', opacity: 0 },
      ],
      440 + i * 32,
    )
    shard.style.setProperty('--ink', ink)
    shard.style.color = light
  }
  return true
}

// The ground wave identifies the cast. Separate impact flares only mark
// enemies which took damage, including multi-shot skills without a radius.
export function wave(fx, source, cx, cy, r) {
  const node = fx(
    'sweepWave',
    cx,
    cy,
    [
      { transform: 'scale(.18)', opacity: 1 },
      { transform: 'scale(.88)', opacity: 0.88, offset: 0.56 },
      { transform: 'scale(1)', opacity: 0 },
    ],
    590,
  )
  node.style.width = 2 * r + 'px'
  node.style.height = r * 1.04 + 'px'
  node.style.color = hue(source)
  node.dataset.source = source
}
const hue = (skill) =>
  /핏빛|혈|박쥐/.test(skill)
    ? '#ff3160'
    : /빙|서리/.test(skill)
      ? '#56eaff'
      : /암흑|황혼|저주/.test(skill)
        ? '#c481ff'
        : /역병|독/.test(skill)
          ? '#85ff60'
          : '#ffab30'
export function impact(fx, e, px, py) {
  const node = fx(
    'aoeHit',
    px,
    py - 27,
    [
      { transform: 'scale(.24,1.6)', opacity: 0.55 },
      { transform: 'scale(1.08)', opacity: 1, offset: 0.22 },
      { transform: 'translateY(-20%) scale(.68,.92)', opacity: 0 },
    ],
    470,
  )
  node.style.color = hue(e.source)
  node.dataset.target = e.b
  node.dataset.source = e.source
}
