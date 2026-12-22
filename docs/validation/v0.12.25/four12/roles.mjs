// Run from repository root with Node 24. This is a roster and wave inspection, not an expedition.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const get=path=>import(pathToFileURL(resolve(path)))
const {dress,branches,families,myth}=await get('king/roster.mjs')
const {spawn,endurance}=await get('battle.mjs')
const {frontline}=await get('king/tactics.mjs')
const {challenge,enemyTempo}=await get('king/march.mjs')
const {cap,table}=await get('game.mjs')
const roles=families.map((family,origin)=>{
  const rows=[]
  for (let g=0;g<(myth.includes(origin)?5:4);g++) {
    const unit=dress({origin,g,abs:1})
    for (const u of [unit,...branches(unit),...branches(unit).flatMap(branches)]) {
      const actor=spawn(u,0,17,false,true)
      rows.push({g,job:u.job,range:actor.range,anchor:frontline(actor),endurance:endurance(actor)})
    }
  }
  const count=rows.length,melee=rows.filter(u=>u.range<2).length,anchors=rows.filter(u=>u.anchor).length
  if([1,2].includes(origin))assert.equal(melee+anchors,0)
  return {family,count,melee,anchors,ranges:[...new Set(rows.map(u=>u.range))].sort((a,b)=>a-b),endurance:[...new Set(rows.map(u=>u.endurance))].sort((a,b)=>a-b)}
})
const roundFactors=[16,17,18,19].map(r=>{
 const s={r,mode:'normal',diceMode:true,frontline:true}
 const [lo,hi]=table[r]??[cap(r)+1,cap(r)+2]
 return {r,beforeElite:[lo,hi],challenge:challenge(s),enemyTempo:enemyTempo(s)}
})
console.log(JSON.stringify({roles,roundFactors},null,2))
