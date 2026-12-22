// Read only the visible party. Never choose a promotion, move a soldier or spend a power.
function party(s) {
  if (!s.diceMode || !s.frontline || !s.portal || s.mode !== 'normal' || s.phase !== 'prep' || s.r > 29)
    return 0
  const team = s.army.filter(a => a.pos >= 0)
  if (team.length !== 8 || team.some(a => a.origin !== 1 && a.origin !== 2)) return 0
  return team.filter(a => a.origin === 2).length
}

export function healingOption(s, u) {
  return s.r <= 19 && !!u && u.id === s.pending && u.origin === 2 && u.g !== 4 && u.lv === 1 &&
    u.pos >= 0 && party(s) === 4
}

// Rank the same way as the comparison runs. Sorting a copy keeps these suggestions
// stable as the player moves individual soldiers or swaps two occupied cells.
export function suggestedCells(s, actors) {
  if (s.r < 17 || (s.r > 19 && s.r < 26) || s.offer || s.dice || s.pending || s.incoming) return
  const count = party(s)
  if (count !== 4 && count !== 2) return
  const team = actors.filter(a => !a.side)
  if (team.length !== 8 || team.some(a => a.range < 2)) return
  const bulk = a => 10000 * Number(a.line === 0) + a.max * (1 + a.def / 100)
  // In the last four ordinary waves before 30R, put the strongest archers
  // together in the second column. Keep the early survival order separate.
  const late = s.r >= 26
  const score = late
    ? a => Number(a.origin === 1) * 1e6 + a.atk * 100 + bulk(a) / 10000
    : bulk
  team.sort((a, b) => score(b) - score(a) || a.id - b.id)
  const cells = late || count === 4 ? [11, 31, 1, 41, 21, 0, 40, 20] : [21, 11, 31, 1, 41, 20, 0, 40]
  return new Map(team.map((a, i) => [a.id, cells[i]]))
}
