// Standalone development entry. No save reads or writes.
import { runTrial } from './ui.mjs'
import { fresh, stage } from './run.mjs'
import { dress, myth } from './roster.mjs'
import { undead, tiers, encounter } from '../campaign.mjs'
const all = []
for (let g = 0; g <= 4; g++)
  for (const o of g === 4 ? myth : [0, 1, 2, 3, 4])
    for (const j of g === 4 ? [0, 1, 3] : [0, 1, 2, 3, 4, 5, 6]) {
      const u = dress(undead(1, o, g, 0, 22), j)
      all.push(u)
    }
const toolbar = document.querySelector('.logo')
toolbar.innerHTML =
  '<select id="job">' +
  all
    .map(
      (u, i) =>
        '<option value="' + i + '">' + tiers[u.g] + ' · ' + u.title + ' ' + '★'.repeat(u.lv) + '</option>',
    )
    .join('') +
  '</select><select id="trial"><option value="0">훈련병 3명</option><option value="5">5R 볼프</option><option value="10">10R 로웬</option><option value="15">15R 셀린</option><option value="20">20R 레온</option></select><button id="testFight">전투 시험</button>'
for (const el of toolbar.children)
  el.style =
    'font:600 19px sans-serif;border:2px solid #77baf5;padding:8px;color:white;background:#17406a;border-radius:6px'
document.title = '직업별 전투 시험 · 개발용'
document.querySelector('#testFight').onclick = () => {
  const s = fresh(72)
  const r = Number(document.querySelector('#trial').value)
  if (r) {
    s.r = r
    s.enemy = encounter(s)
    stage(s)
  } else
    s.enemy = [16, 26, 36].map((pos, i) => ({
      id: 100 + i,
      k: i === 1 ? 1 : 0,
      g: 0,
      lv: 1,
      pos,
      title: '훈련병',
      pressure: [450, 105],
    }))
  s.army = [{ ...all[+document.querySelector('#job').value] }, dress(undead(2, 4, 1, 2, 23), 2)]
  s.next = 3
  runTrial(s)
}
