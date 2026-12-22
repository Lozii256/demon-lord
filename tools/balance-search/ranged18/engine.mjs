// Node 24. Load the current engine through an isolated, in-memory research hook.
// Only this process sees the diagnostic edits. No save file or module is written.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
export const plan=JSON.parse(readFileSync(new URL('plan.json',import.meta.url)))
export const grid=[]
for(const d of plan.defense)for(const h of plan.healing)for(const k of plan.offense)
  grid.push({id:'d'+d+'h'+h+'k'+k,d,h,k})
export const base=grid[0]
export function option(id){
 const found=grid.find(x=>x.id===id)
 assert.ok(found,'unknown option '+id)
 return found
}
const root=new URL('../../../',import.meta.url)
const battle=new URL('battle.mjs',root).href,skills=new URL('king/skills.mjs',root).href
export function eligible(s,initial,policy){
 if(s.mode!=='normal'||!s.portal||!s.diceMode||s.r!==18||initial.some(x=>x.side&&x.champion))return false
 const team=initial.filter(x=>!x.side)
 return team.length===8&&(policy==='broad'||team.every(x=>x.range>=2))
}
let settings=base,policy='ranged'
export function set(candidate,scope='ranged'){
 assert.ok(['broad','ranged'].includes(scope))
 settings=option(candidate.id)
 policy=scope
}
export const counters={battles:0,used:0}
const opened=new Set()
globalThis.__r18=(s,units)=>{
 const active=eligible(s,units,policy)&&settings!==base
 counters.battles++
 if(active)counters.used++
 const model=active?settings:base
 if(model.h)for(const a of units)if(!a.side&&a.king&&a.origin===2)a.r18Heal=model.h
 return model
}
const hook=registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url!==battle&&url!==skills)return m
 opened.add(url)
 let c=String(m.source)
 function patch(a,b){
  assert.equal(c.split(a).length,2,'engine changed: '+a)
  c=c.replace(a,b)
 }
 if(url===battle){
  const mark='const bossPlan = s.portal && openingPlan(s.enemy,initial.filter(u=>!u.side))'
  patch(mark,'const model18=globalThis.__r18(s,initial); let kill18=null; '+mark)
  // Before shields, rounding and sharing. Do not amplify borrowed or transferred damage.
  patch('const raw = n',`if(model18.k && !a.side && a.king && a.origin===1 && b.side && !externalHits.has(kind)) n*=1+model18.k/100
      const raw = n
      if(model18.d && a.side && !b.side && b.king && b.range>=2 && !externalHits.has(kind)) n*=1-model18.d/100`)
  patch('if (u.side) kills.push(u.id)','if (u.side) {kill18 ??= t/20; kills.push(u.id)}')
  // Non-enumerable diagnostics stay out of history, settlement and JSON.
  patch('return {\n    r: s.r,','const output18 = {\n    r: s.r,')
  const end='stats: initial.map((u) => u.log),\n  }'
  patch(end,end+`
  Object.defineProperty(output18,'obs18',{value:{kill:kill18,alive:initial.filter(u=>!u.side&&u.hp>0).length}})
  return output18`)
 }else{
  const gate='if (!repeat && casts[i] != null && h-casts[i] < recovery(a,i)) continue'
  const types="const healing = ['응급 치유', '집중 치유', '성역', '구원'].includes(name)"
  patch(gate+'\n    '+types,types+`
    if (!repeat && casts[i] != null && h-casts[i] < Math.max(1,recovery(a,i)-(healing ? (a.r18Heal||0) : 0))) continue`)
 }
 return {...m,source:c}
}})
export const R=await import(new URL('king/run.mjs',root))
export const {formation}=await import(battle)
export const {choose,choices}=await import(new URL('king/hand.mjs',root))
export const {runBuild,chooseHand}=await import(new URL('tools/composition-audit.mjs',root))
hook.deregister()
assert.deepEqual(opened,new Set([battle,skills]),'load engine.mjs before importing the game')
