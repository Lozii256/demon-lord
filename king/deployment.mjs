import { formation } from '../battle.mjs'
import { openingPlan, sealRule, sealIds, sealPower, sealShield } from './raids.mjs'

export function deployment(s) {
  const actors=formation(s), team=actors.filter(u=>!u.side), boss=actors.find(u=>u.side&&u.champion)
  if(!boss||!team.length)return null
  const rule=sealRule(s)
  // Rank relative exposure by each target's maximum HP, not fabricated win odds.
  // This is a deployment-only estimate: ignores damage reduction, recovery and moving targets.
  const view=units=>{
    const plan=openingPlan(s.enemy,units)
    if(!plan)return null
    const sealed=sealIds(units,rule)
    const hp=id=>units.find(u=>u.id===id).max
    const risk=plan.ids.reduce((n,id)=>n+boss.atk*plan.power/hp(id),0)+
      sealed.reduce((n,id,i)=>n+boss.atk*sealPower(s.r,i)/hp(id),0)+
      (s.r===60?sealShield(sealed.length)/100:0)
    return {plan,sealed,risk}
  }
  const current=view(team)
  if(!current)return null
  let suggestion=null
  for(const u of team){
    // Move only up/down within the current column. Never disrupt front/rear roles,
    // move another unit, or create a new seal as a side effect.
    for(let row=0;row<5;row++){
      const to=row*10+u.pos%10
      if(team.some(v=>v.pos===to))continue
      const after=view(team.map(v=>v===u?{...v,pos:to}:v))
      if(after.sealed.length>current.sealed.length||after.risk>=current.risk-.035)continue
      // Don't replace one risk with another larger opening group.
      if(after.plan.ids.length>current.plan.ids.length)continue
      if(!suggestion||after.risk<suggestion.after.risk-.001||
        (Math.abs(after.risk-suggestion.after.risk)<.001&&Math.abs(to-u.pos)<Math.abs(suggestion.to-suggestion.from)))
        suggestion={id:u.id,title:u.title,from:u.pos,to,after}
    }
  }
  return {current,suggestion,rule}
}
