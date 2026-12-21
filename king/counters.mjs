// Read deployment cells before movement. The opening salvo locks onto the
// selected squad, so the warning in preparation matches the actual victims.
const row = u => Math.floor(u.pos / 10)
const near = (a,b) => Math.abs(row(a)-row(b))<=1 && Math.abs(a.pos%10-b.pos%10)<=1

export function exposed(team, theme) {
  let best = []
  for (const u of team) {
    const group = team.filter(v => theme === 'volley' ? row(u)===row(v) : near(u,v))
    if (group.length>best.length) best = [u, ...group.filter(v=>v!==u)]
  }
  if (theme==='volley') best.sort((a,b)=>b.pos-a.pos)
  return best.length >= (theme==='volley'?2:3) ? best : []
}
export const escort = (team, target) => team.find(u =>
  u !== target && u.range < 2 && u.hp>0 && near(u,target))

export const advice = {
  siege: '폭탄병은 인접한 3명 이상을 먼저 폭격합니다. 표적이 많으면 피해가 커집니다.',
  volley: '궁수가 가장 많이 겹친 가로줄을 먼저 쏩니다. 맨 앞 병사 뒤에 서면 더 큰 피해를 받습니다.',
  ambush: '기습병이 고립된 원거리 병사에게 강하게 도약합니다. 처음에 옆이나 대각선에 둔 근접 병사가 살아 있으면 대신 맞습니다.',
  wall: '방패병과 중갑기사는 정면 피해를 45% 줄입니다. 측면 공격이나 방어 파괴로 뚫으세요.',
  order: '사제가 1.8초 간격으로 집중 치료합니다. 상흔 각인으로 치유를 줄이거나 사제를 먼저 노리세요.',
}

// Share the threshold between the deployed formation and its warning badge.
export const salvoDelay = 80
export function secondSalvo(s, theme) {
  if (s.mode !== 'normal' || s.r <= 40 || s.r >= 60 || s.r % 5 === 0) return
  if (theme === 'volley') return { min:3, hint:'같은 가로줄에 3명 이상이면 '+(salvoDelay/20)+'초 뒤 더 강한 사격이 이어집니다.' }
  if (theme === 'siege') return { min:4, hint:'아군 중심 3×3에 4명 이상이면 '+(salvoDelay/20)+'초 뒤 더 강한 폭격이 이어집니다.' }
}

// The other three squads already have a deployment puzzle of their own.
export function royalFront(s, team) {
  if (!s.portal || s.mode !== 'normal' || s.r <= 40 || s.r >= 60 || s.r % 5 === 0 ||
      !s.enemy.some(x=>x.command===3) || ['volley','siege','ambush'].includes(s.enemy[0]?.squad)) return []
  const col = Math.max(...team.filter(u=>u.pos>=0).map(u=>u.pos%10))
  return team.filter(u=>u.pos%10===col)
}

// Deployment coordinates never change during a fight. Warnings and resolution
// therefore share exactly the same priority even after the actors have moved.
export const lateField = s => s.portal && s.mode==='normal' && s.r>40 && s.r<60 && s.r%5!==0
export function raidTarget(s,team){
  if(!lateField(s)||s.enemy[0]?.squad!=='ambush'||!s.enemy.some(u=>u.k===2))return
  return team.filter(u=>!u.side&&u.range>=2&&u.hp>0)
    .sort((a,b)=>a.pos%10-b.pos%10 || Math.abs(row(a)-2)-Math.abs(row(b)-2) || a.pos-b.pos)[0]
}
export function lateHint(s){
  if(!lateField(s))return ''
  switch(s.enemy[0]?.squad){
    case 'ambush': return '2초부터 가장 왼쪽 원거리 병사에게 도약합니다. 같은 열에서는 중앙을 먼저 노립니다. 인접한 근접 병사가 살아 있으면 대신 막습니다. 고립되면 1.5초 뒤 가까운 기습병이 추격 참격을 시도합니다.'
    case 'wall': case 'order':return '10초 뒤 공세 전환 · 적 회복과 철벽 효과가 약해지고 적 공격이 강해집니다.'
    default:return ''
  }
}
