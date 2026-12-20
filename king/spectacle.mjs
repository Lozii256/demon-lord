import { school, learned } from './mastery.mjs'
import { sprite } from './pixels.mjs'

const crest = {
  guard: ['#65ddff', 'M1 8H5V12H9V8H13V22L10 29L7 32L4 29L1 22Z', 'M2 10L7 7L12 10V22L7 29L2 22Z'],
  arrow: ['#84ffb9', 'M1 32L3 18L5 20V11L7 4L9 11V20L12 18L13 32L7 24Z', 'M1 6L13 17L8 18L12 26L3 19L6 17Z'],
  spell: ['#d8a1ff', 'M7 3L13 14L7 28L1 14Z', 'M11 4L5 14L7 24L12 29L4 26L1 15L5 7Z'],
  blood: ['#ff7392', 'M1 5L13 13L9 26L6 21L3 24L4 16Z', 'M1 9L5 11L7 3L10 12L13 8L11 23L7 29L2 20Z'],
  blade: ['#ffab58', 'M2 3L10 14L10 20L14 19L10 26L2 18H6Z', 'M1 3L8 7L12 22L7 20L9 27L2 18L6 17Z'],
  support: ['#ffec88', 'M3 4H8V10H13V15H8V28L3 21V15H0V10H3Z', 'M0 5L13 11V25L4 22L1 17L9 18L2 14Z'],
}
function insignia(u) {
  if (u.paths?.length !== 3 || u.side || u.owner) return ''
  const [ink, ...shapes] = crest[school(u)]
  const pair = [0, 1]
    .map(
      (i) =>
        `<g transform="${i ? 'translate(48 0) scale(-1 1)' : ''}"><path d="${shapes[u.paths[2]]}" fill="${ink}" stroke="#192443" stroke-width="1.5"/><path fill="#fffbe8" d="M6 12H8V20H6Z"/></g>`,
    )
    .join('')
  return `<i class="regalia" style="--hue:${ink}"><svg viewBox="0 0 48 36" shape-rendering="crispEdges">${pair}</svg></i>`
}
function stance(a, el, dir, ms) {
  if (!el) return
  const animate = (x, y, turn, scale = 1) =>
    el.animate(
      [
        { translate: '0px', rotate: '0deg' },
        { translate: `${x * dir}px ${y}px`, rotate: turn * dir + 'deg', scale, offset: 0.28 },
        { translate: `${0.5 * x * dir}px ${y / 3}px`, rotate: turn * dir * 0.3 + 'deg', offset: 0.56 },
        { translate: '0px', rotate: '0deg' },
      ],
      { duration: ms, easing: 'ease-out' },
    )
  if (a.side) return animate(a.champion ? 24 : 15, -3, 9)
  const family = school(a)
  if (family === 'arrow') return animate(-12, 6, -9, '1.09 .9')
  if (family === 'blade') return animate(25, -4, 21, 1.12)
  if (family === 'guard') return animate(13, 4, 6, '1.1 .93')
  if (family === 'blood') return animate(31, -12, 12, 1.08)
  if (family === 'support') return animate(-4, -13, -7, 1.07)
  animate(-7, -17, -11, 1.12)
}
function salute(field, u, id, fx, sound) {
  const card = document.createElement('div')
  field.querySelector('.salute')?.remove()
  card.className = 'vfx salute'
  const skill = learned(u)[2][0],
    side = school(u)
  card.style.setProperty('--ink', crest[side][0])
  card.innerHTML = `${sprite(u)}<div><small>✦ 각성　${u.title}</small><strong>${skill}</strong></div>`
  field.append(card)
  card.onanimationend = (e) => {
    if (e.target === card) card.remove()
  }
  const unit = field.querySelector('.actor[data-id="' + id + '"]')
  if (unit) {
    unit.animate(
      [
        { filter: 'brightness(2.1) drop-shadow(0 0 9px white)', scale: 1.17 },
        { filter: 'brightness(1)', scale: 1 },
      ],
      560,
    )
    fx(
      'sunLift',
      unit.offsetLeft,
      unit.offsetTop - 55,
      [
        { opacity: 0, scale: '.25 1' },
        { opacity: 0.9, offset: 0.17 },
        { opacity: 0, scale: '1.3 1' },
      ],
      930,
    ).style.setProperty('--ink', crest[side][0])
  }
  sound('crown-' + side)
}

export { insignia, stance, salute }
