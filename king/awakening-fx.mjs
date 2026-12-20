// A recorded mastery proc is distinct from a regular attack of the same name.
const center = 'translate(-50%,-50%) '
const drop = [
  { transform: center + 'translateY(-95px) scale(.6)', opacity: 0.35 },
  { transform: center, opacity: 1, offset: 0.33 },
  { transform: center + 'scale(1.13)', opacity: 0 },
]
const spread = [
  { transform: center + 'scale(.36)' },
  { transform: center + 'scale(1)', opacity: 1, offset: 0.4 },
  { transform: center + 'scale(1.25)', opacity: 0 },
]
const close = [
  { transform: center + 'scale(1.5) rotate(0deg)' },
  { transform: center + 'scale(.93) rotate(75deg)', opacity: 1, offset: 0.6 },
  { transform: center + 'scale(.45) rotate(90deg)', opacity: 0 },
]

export function awakeningFx(fx, k, x, y, tx, ty, allies) {
  if (k === '군단 성벽' || k === '성역') {
    for (const [ax, ay] of allies) fx(k === '성역' ? 'sanctuary' : 'rampart', ax, ay - 38, spread, 640)
  } else if (k === '불사 방벽') fx('rampart lasting', x, y, spread, 900)
  else if (k === '불사의 밤') fx('nightRing', x, y, close, 950)
  else if (k === '혈액 폭발') fx('nightRing nova', tx, ty, spread, 700)
  else if (k === '폭풍의 검')
    fx(
      'stormBlades',
      x,
      y,
      [
        { transform: center + 'scaleY(.55) rotate(0)' },
        { transform: center + 'scaleY(.55) rotate(450deg)', offset: 0.6, opacity: 1 },
        { transform: center + 'scaleY(.55) rotate(720deg)', opacity: 0 },
      ],
      730,
    )
}

// Hit cues follow the engine's impact events, never inferred attack ranges.
export function awakeningHit(fx, e, x, y) {
  if (e.kind === '회복' && e.source === '구원') fx('salvation', x, y, spread, 630, '✚')
  if (e.kind !== '피해') return
  if (e.source === '대재앙') fx('starfall', x, y - 33, drop, 530)
  if (e.source === '일식') fx('eclipseDisc', x, y, close, 735)
  if (e.source === '왕의 종말' || e.source === '전장 저격')
    fx('precision' + (e.source === '왕의 종말' ? ' royalShot' : ''), x, y, close, 490)
  if (e.source === '심판') fx('ultimate blade', x, y - 20, drop, 540)
}
