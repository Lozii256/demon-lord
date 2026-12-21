// v0.12.24–25 dice-campaign balance. Only approved units/rounds.
// The attack factor also scales attack-based healing; priestHeal is an additional
// multiplier on native priest skill, mastery, and lineage healing only.
export const tuning = Object.freeze({
  priestAttack: 0.88,
  priestHeal: 0.85,
  // P13. The fallback covers direct skills, marks and other non-external hits.
  offensivePriestDamage: 0.20,
  offensivePriestBasic: 0.86,
  offensivePriestProc: 0.48,
  plaguePoison: 0.34,
  offensiveDemonAttack: 0.90,
  skeletonTank: Object.freeze({1:1.12,3:1.22,4:1.12}),
  vampireTank: Object.freeze({4:1.22,6:1.15}),
  normal20: Object.freeze({hp:0.82,atk:0.86}),
  normal40: Object.freeze({hp:0.76,atk:0.86}),
})
// Jobs 1, 3 and 4 are the attack branch for priests and demons. Mythic
// forms reuse job numbers but have their own skills and roles.
export function attackBranch(u,origin){
  return u.king && u.origin===origin && u.g!==4 && [1,3,4].includes(u.job)
}
export function playerTuning(u,side,diceMode) {
  if(side||!diceMode||!u.king)return {hp:1,atk:1,heal:1}
  if(u.origin===2)return {hp:1,atk:tuning.priestAttack,heal:tuning.priestHeal,
    damage:attackBranch(u,2)?tuning.offensivePriestDamage:1}
  if(attackBranch(u,4))return {hp:1,atk:tuning.offensiveDemonAttack,heal:1}
  // Native tank/bruiser paths only; the one-star/assassin/mage/myth stay intact.
  const hp=u.g===4?1:u.origin===0?tuning.skeletonTank[u.job]??1:u.origin===3?tuning.vampireTank[u.job]??1:1
  return {hp,atk:1,heal:1}
}
const priestProcs = new Set(['중독','화상','출혈','연쇄 번개','잔상'])
// Poison ticks use the last credited actor, including when multiple sources stack.
export function priestDamageFactor(a,kind){
  if(kind==='평타')return tuning.offensivePriestBasic
  if(kind==='중독' && a.job===4)return tuning.plaguePoison
  return priestProcs.has(kind) ? tuning.offensivePriestProc : a.offensiveDamage
}
export const priestRecovery=(a,n)=>n*(a.priestHealing??1)
export function bossTuning(s,u){
  if(!s.portal||!s.diceMode||s.mode!=='normal'||!u.side||!u.champion)return null
  return s.r===20?tuning.normal20:s.r===40?tuning.normal40:null
}
export const priestHealPercent=(n,diceMode)=>Math.round(n*(diceMode?tuning.priestHeal:1)*100)/100
