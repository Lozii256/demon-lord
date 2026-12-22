import { pose } from './pixels.mjs'

// The small sprites keep their feet on the same baseline. Only the limb
// drawings use discrete frames. Weight, recoil and impacts use the RAF clock.
export function performPixel(img, state) {
  const { time, phase, walk, lean, wind, drive, follow, hurt, side, frozen,
          bow, cast, ranged, skill, offset = 0, aim = 0 } = state
  const dir = side ? -1 : 1
  const casting = !bow && (cast || ranged)
  let frame = 0
  if (wind || drive || follow) {
    // 8 frames to raise, 8 to swing, 16 for overshoot and settling.
    // At release the bowstring, forearm and projectile move together.
    const progress = wind
      ? (drive ? 8 + 8 * drive / (wind + drive) : 8 * wind)
      : 16 + 16 * (1 - drive * (1 - .24 * follow))
    const step = Math.round(progress)
    if (step > 0 && step < 32) frame = (casting ? 72 : 40) + step
  } else if (walk > .12) {
    const step = Math.round(phase * 8 / Math.PI)
    frame = (walk < .62 ? 9 : 25) + ((step % 16 + 16) % 16)
  }
  pose(img, frame)

  const float = Number(img.dataset.skin)<1000 && [71, 87].includes(Number(img.dataset.skin) % 100)
  const breath = frozen ? 0 : Math.sin(time * .15 + offset) * (float ? 2 : .52)
  const lift = (float ? Math.sin(phase) : Math.sin(phase) ** 2) * walk
  const effort = skill ? 1.14 : 1
  const reach = ranged || bow || casting
    ? .85 * drive - 2.1 * follow
    : effort * (3.6 * drive + 1.3 * follow)
  const sight = (ranged ? 9 : 3) * aim * (wind + drive)
  const pitch = (bow ? -1.5 : -3.2) * wind + reach * 1.3 + lean * 3.2 - hurt * 4.5 + sight
  const x = reach - 1.25 * wind - hurt * 3
  const y = breath * (1 - walk) - 1.55 * lift + (casting ? -2 : .9) * wind +
    (casting ? -.7 : 1.25) * drive + .75 * hurt
  img.style.transformOrigin = '50% 92%'
  const dx = (dir * x).toFixed(2) + '%'
  img.style.translate = (img.parentElement?.classList.contains('damageImpact') ? 'calc(' + dx + ' + var(--kick, 0px))' : dx) + ' ' + y.toFixed(2) + '%'
  img.style.rotate = (dir * pitch).toFixed(2) + 'deg'
}
