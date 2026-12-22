import { school } from './mastery.mjs'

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
  if (a.side) return animate(a.champion ? 17 : 10, -3, 9)
  const family = school(a)
  if (family === 'arrow') return animate(-5, 3, -9, '1.09 .9')
  if (family === 'blade') return animate(15, -4, 21, 1.12)
  if (family === 'guard') return animate(13, 4, 6, '1.1 .93')
  if (family === 'blood') return animate(21, -9, 12, 1.08)
  if (family === 'support') return animate(-4, -13, -7, 1.07)
  animate(-7, -17, -11, 1.12)
}
function salute(field, u, id, fx, sound) {
  const side = school(u)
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

// Keep the center open for the caster. Use the same palette as mastery insignia.
const rings = {
  guard: ['M9 12 32 4 55 12V31Q55 46 32 60Q9 46 9 31Z M15 18V31L20 40 M49 18V31L44 40',0],
  arrow: ['M5 22 17 32 5 42 M16 22 28 32 16 42 M37 22 49 32 37 42 M48 22 60 32 48 42 M18 11H46 M18 53H46',0],
  spell: ['M32 2 62 32 32 62 2 32Z M12 12H52V52H12Z',45],
  blood: ['M5 12Q-1 44 25 58L16 28Z M59 12Q65 44 39 58L48 28Z M23 9Q32 4 41 9',0],
  blade: ['M2 41Q13 10 52 5L32 14 M62 23Q51 54 12 59L32 50',95],
  support: ['M24 5H40V21H56V37H40V55H24V37H8V21H24Z',0],
}
// Job progression can teach healing to spell schools and magic to archers.
const castFamily = new Map([
  ...['응급 치유','집중 치유','치료','치유의 물결','구원','성역','성채 기도'].map(k=>[k,'support']),
  ...['방벽','철벽','수호 깃발','수호 결계','정화 결계','황금 방벽','군단 성벽','호위','도발'].map(k=>[k,'guard']),
  ...['화염 폭발','연쇄 폭발','황혼 구체','마력탄','암흑 폭풍','빙하 파동','연쇄 화염','저주','쇠약','심판','역병','종말의 불꽃'].map(k=>[k,'spell']),
])
export function castGlyph(u,kind) {
  if (!u || u.side || u.owner || u.champion || u.origin == null || u.job == null) return
  const family = school(u)
  const shape = castFamily.get(kind) ?? family
  const [path,turn] = rings[shape]
  const color = crest[shape][0]
  return {family,shape,turn,svg:`<svg width="62" height="62" viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="32" cy="32" r="27" stroke="${color}" stroke-opacity=".48" stroke-width="2"/><path d="${path}" stroke="#182038" stroke-width="6" stroke-linejoin="round"/><path d="${path}" stroke="${color}" stroke-width="3.5" stroke-linejoin="round"/></svg>`}
}
