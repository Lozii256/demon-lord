import { growthCells, suggestedCells } from './ranged-advice.mjs'
import { formation, spawn } from '../battle.mjs'
import { field } from '../game.mjs'
import { gateCharge } from './hand.mjs'
import { frontline } from './tactics.mjs'

// Match the current jobs on the field. Receiving EXP can prompt a later
// promotion, but the player has not chosen that branch at swap time.
export function swapRisk(s, oldId, recruit) {
  if (!s.diceMode || !s.frontline || !recruit) return
  const team = field(s)
  const old = team.find(u => u.id === oldId)
  if (!old) return
  const actor = u => spawn(u, 0, s.r, s.nodes?.includes('ink'), s.diceMode)
  const leaving = actor(old)
  if (leaving.range >= 2 && !frontline(leaving)) return
  const remaining = team.map(u => actor(u === old ? { ...recruit, pos: old.pos } : u))
  if (leaving.range < 2 && !remaining.some(u => u.range < 2)) return 'melee'
  if (frontline(leaving) && !remaining.some(frontline)) return 'guard'
}

export function frontlineNote(s, oldId, recruit) {
  const risk = swapRisk(s, oldId, recruit)
  if (!risk) return ''
  const [role, hint] = risk === 'melee'
    ? ['근접 병사', '적 근접 병사가 후열로 바로 접근해요.']
    : ['방어 전열', '남은 근접 병사에게 공격이 몰릴 수 있어요.']
  return `<div class="frontlineNote" data-risk="${risk}" role="status"><b>${role} 1명 → 0명</b><span>${hint}</span></div>`
}

// Project only guaranteed gate charges from the current prep, on a private copy.
// A later miss or power use changes the starting point for the next preview.
function growthTip(s, team) {
  if (s.mode !== 'normal' || !s.portal || s.r < 31 || s.r > 39 || s.r === 35) return ''
  const archers = team.filter(u => u.origin === 1)
  const priests = team.filter(u => u.origin === 2)
  if (archers.length + priests.length !== 8 || ![2, 4].includes(priests.length)) return ''
  const stars = group => group.filter(u => u.lv === 3).length + '/' + group.length
  const preview = { mode: s.mode, diceMode: s.diceMode, hand: s.hand }
  for (let r = s.r + 1; r <= 40; r++) {
    preview.r = r
    gateCharge(preview)
  }
  return '근접 병사가 없어요. 3성 다크엘프 ' + stars(archers) + '명 · 3성 사제 ' + stars(priests) +
    '명. 관문 충전만 반영하면 40R 진입 시 권능 ' + preview.hand + '%.'
}

// This suggestion was tested for a specific formation. Leave the board and
// the player's combat orders untouched, including after a partial move.
export function formationTip(s, id) {
  if (!s.diceMode || !s.frontline || s.phase !== 'prep' || s.offer || s.dice || s.pending || s.incoming) return ''
  const team = field(s)
  const unit = team.find(u => u.id === id)
  if (!unit || team.length !== 8) return ''
  if (s.mode === 'normal' && ((s.r >= 17 && s.r <= 19) || (s.r >= 26 && s.r <= 29) ||
      (s.r >= 31 && s.r <= 40 && s.r !== 35))) {
    const layout = s.r >= 31 ? growthCells : suggestedCells
    const cell = layout(s, formation(s))?.get(id)
    if (cell != null) {
      const where = unit.pos === cell
        ? '지금 칸이 추천 위치예요.'
        : '왼쪽에서 ' + (cell % 10 + 1) + '열, 위에서 ' + (Math.floor(cell / 10) + 1) + '번째 칸을 추천해요.'
      if (s.r === 40) return '카인의 낙인은 같은 가로줄에 3명부터 생겨요. ' + where
      if (s.r >= 31) return growthTip(s, team) + ' ' + where
      const hand = s.r <= 19 && s.hand === 100 ? ' 위기 때 귀환으로 최대 3명을 살릴 수 있어요.' : ''
      return '근접 병사가 없어요. ' + where + hand
    }
  }
  if (team.every(u => spawn(u, 0, s.r, s.nodes?.includes('ink'), true).range >= 2))
    return growthTip(s, team) || '근접 병사가 없어 적이 후열까지 바로 접근해요. 영입할 때 방어 전열을 맡을 병사를 살펴보세요.'
  if (s.mode !== 'normal' || s.r < 17 || s.r > 19 || unit.origin !== 3) return ''
  const count = o => team.filter(u => u.origin === o).length
  if (count(1) !== 4 || count(2) !== 2 || count(3) !== 2) return ''
  // Each row must contain either its original vampire or the one already moved.
  const at = pos => team.find(u => u.pos === pos)
  const front = [13, 33]
  if (!front.every(p => (at(p)?.origin === 3 && !at(p - 2)) || (!at(p) && at(p - 2)?.origin === 3))) return ''
  const left = front.filter(p => at(p))
  if (!left.includes(unit.pos)) return ''
  return (left.length === 2 ? '앞줄의 뱀파이어 둘을' : '앞줄에 남은 뱀파이어를') +
    ' 두 칸 뒤로 옮겨 보세요. 초반에 공격이 몰리는 걸 줄일 수 있어요.'
}
