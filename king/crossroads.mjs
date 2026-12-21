// One seeded encounter per region. Only the two decisions are persisted, never callbacks.
import { rng } from '../game.mjs'
import { stageNo, waveNo } from './march.mjs'
import { planMarks, marks, effectText } from './imprint.mjs'
export const tales = [
  [
    '도망쳐 온 농민',
    '용사들이 저희 마을의 겨울 식량까지 가져갔어요. 마계에서 지내도 될까요?',
    '정착을 돕는다',
    '다음 세 웨이브에 각각 2 행동력',
    '호위병을 붙인다',
    '다음 관문에서 모든 아군에게 보호막 40',
  ],
  [
    '상처 입은 병사',
    '마왕님, 아직 싸울 수 있습니다! 저도 동료들 곁에 있고 싶어요.',
    '회복을 돕는다',
    '가장 앞선 병사에게 숙련 6 적립',
    '특별 훈련을 연다',
    '새 각인 전수',
  ],
  [
    '수도에서 온 밀서',
    '왕국의 세금 장부입니다. 이대로 두면 마을이 또 불탈 겁니다.',
    '마을을 대피시킨다',
    '생명 1 회복 · 가득 찼으면 3 행동력',
    '마법으로 장부를 복제한다',
    '즉시 5 행동력',
  ],
]
export function story(s, b) {
  if (!b.win || s.phase === 'end') return
  const r = stageNo(s),
    local = waveNo(s)
  if (local !== 3 + rng(s.seed, r, 8119)(2)) return
  const type = (rng(s.seed, 0, 8118)(3) + r - 1) % 3
  const u = [...s.army].sort((a, b) => b.lv - a.lv || b.abs - a.abs)[0]
  const start = rng(s.seed, r, 8120)(marks.length)
  let m = start
  for (let i = 0; i < marks.length; i++) {
    m = (start + i) % marks.length
    if (planMarks(u, m).changed) break
  }
  b.story = { type, id: u.id, m }
}
export function describeStory(s) {
  const { type, id, m } = s.history.at(-1).story
  const data = [...tales[type]]
  if (type === 2 && s.life >= 3) {
    data[3] = '즉시 3 행동력'
    data[4] = '밀서로 적의 습격에 대비한다'
    data[5] = '다음 관문에서 모든 아군에게 보호막 40'
  }
  if (type === 1) {
    const u = s.army.find((x) => x.id === id)
    const p = planMarks(u, m)
    data[3] = u.title + ' · 숙련 +6 (3성부터 사용)'
    if (!p.changed) {
      data[4] = '행동력을 회수한다'
      data[5] = '각인 변경 없이 3 행동력 획득'
      return data
    }
    const before =
      p.count > 1
        ? marks[m][0] + ' Lv.' + (p.count - 1)
        : p.removed != null
          ? marks[p.removed][0] + ' Lv.' + p.removedLevel
          : '빈칸'
    data[5] =
      u.title +
      ' · ' +
      before +
      ' → ' +
      marks[m][0] +
      ' Lv.' +
      p.count +
      ' · ' +
      effectText(m, p.count, s.nodes?.includes('ink'))
  }
  return data
}
export function answer(s, index) {
  const b = s.history.at(-1),
    e = b?.story
  if (!e || s.phase !== 'result' || ![0, 1].includes(index)) return false
  const u = s.army.find((x) => x.id === e.id)
  if (e.type === 0) {
    if (index) s.escort = true
    else s.harvest = 3
  }
  if (e.type === 1) {
    if (index && !planMarks(u,e.m).changed) s.mp += 3
    else if (index) Object.assign(u, planMarks(u, e.m).fields)
    else u.practice = (u.practice || 0) + 6
  }
  if (e.type === 2) {
    if (index && s.life >= 3) s.escort = true
    else if (index) s.mp += 5
    else if (s.life < 3) s.life++
    else s.mp += 3
  }
  b.rescue = { ...e, index }
  delete b.story
  return true
}
