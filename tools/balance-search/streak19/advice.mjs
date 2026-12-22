// Advice for an existing party. Do not modify the roster, positions or pending choices.
export function priestCountForPlan(s){
  if(!s.diceMode||!s.frontline||!s.portal||s.mode!=='normal'||s.phase!=='prep'||s.r>19)return 0
  const team=s.army.filter(a=>a.pos>=0)
  if(team.length!==8||team.some(a=>a.origin!==1&&a.origin!==2))return 0
  const priests=team.filter(a=>a.origin===2).length
  return [2,4,6].includes(priests)?priests:0
}
export function healingOption(s,u){
  if(!u||u.id!==s.pending||u.origin!==2||u.g===4||u.lv!==1||u.pos<0)return false
  return priestCountForPlan(s)>=4
}
export function suggestedCells(s,actors){
  const n=priestCountForPlan(s)
  if(!n||s.r<17||s.offer||s.dice||s.pending||s.incoming)return
  const team=actors.filter(a=>!a.side)
  if(team.length!==8||team.some(a=>a.range<2))return
  const score=a=>10000*Number(a.line===0)+a.max*(1+a.def/100)
  team.sort((a,b)=>score(b)-score(a)||a.id-b.id)
  const cells=n===4?[11,31,1,41,21,0,40,20]:[21,11,31,1,41,20,0,40]
  return new Map(team.map((a,i)=>[a.id,cells[i]]))
}
