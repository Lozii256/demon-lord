// Node 24, run from source root. The oracle measures roles after real growth and replacement.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
const load=path=>import(pathToFileURL(path))
const [R,{undead},{formation},{dress,branches,myth},{limits},{frontline},{swapRisk,frontlineNote}]=
 await Promise.all(['king/run.mjs','campaign.mjs','battle.mjs','king/roster.mjs','king/gate.mjs','king/tactics.mjs','king/frontline-note.mjs'].map(load))
function seed(mode='normal'){
 const s=Object.assign(R.fresh(212,undefined,0,mode),{diceMode:true,mp:5,gold:5,hand:0,swaps:0})
 R.frontline(s)
 return s
}
function soldier(origin,g=0,job=0,id=1,pos=23){
 const u=dress({...undead(id,origin,g,2,pos),mark:7},job)
 if(u.lv>1)u.abs=limits[g][u.lv-2]
 return u
}
const jobs=[],offers=[]
for(let i=0;i<5;i++)for(let g=0;g<4+Number(myth.includes(i));g++){
 const one=soldier(i,g),two=branches(one)
 offers.push(soldier(i,g,0,-10,-1))
 for(const u of [one,...two,...two.flatMap(branches)])jobs.push(soldier(i,g,u.job))
}
assert.equal(jobs.length,149)
assert.equal(offers.length,23)
const counts=s=>{
 const a=formation(s).filter(u=>!u.side)
 return {melee:a.filter(u=>u.range<2).length,guard:a.filter(frontline).length}
}
const risk=(before,after)=>before.melee>0&&after.melee===0?'melee':
 before.guard>0&&after.guard===0?'guard':undefined
const totals={jobs:jobs.length,offers:offers.length,rolePairs:0,roleCounts:{},replacements:0,actualCounts:{},pending:0,redirected:0,restored:0,edgeCases:0}
const sum=(obj,k)=>obj[k??'safe']=(obj[k??'safe']??0)+1
const variants=[soldier(1,0,0,2,11),soldier(3,3,3,2,11),soldier(4,2,5,2,11)]
function assemble(s,old,other,offer){
 s.army=[old,other,soldier(2,1,2,3,31),soldier(1,3,1,4,13)]
 s.offer=[offer]
 return s
}
// Every reachable outgoing grade/job, every ordinary recruit, three remaining role profiles.
for(const other of variants){
 const s=seed()
 const dest=offers.map(card=>counts(assemble(s,{...card,id:1,pos:23},other,card)))
 for(const old of jobs){
  const before=counts(assemble(s,old,other,offers[0]))
  for(const [i,offer] of offers.entries()){
   s.offer=[offer]
   const exp=risk(before,dest[i])
   const found=swapRisk(s,1,offer)
   assert.equal(found,exp)
   sum(totals.roleCounts,found)
   totals.rolePairs++
  }
 }
}
// Run the actual game path through swapPreview -> replace, both transfer targets and modes.
for(const mode of ['normal','easy']){
 const fresh=seed(mode)
 for(const old of jobs)for(const target of [0,3])for(const [choice,offer] of [soldier(1,3,0,-10,-1),soldier(3,1,0,-10,-1),soldier(4,4,0,-10,-1)].entries()){
  const s=assemble(structuredClone(fresh),structuredClone(old),structuredClone(variants[0]),structuredClone(offer))
  s.held=soldier(0,3,0,-11,-1)
  s.twin=soldier(4,2,0,-11,-1)
  if(mode==='easy')s.nodes=['ink']
  if(target)s.army.push(soldier(0,4,3,5,-1)),s.next=6
  const snapshot=structuredClone(s)
  const before=counts(s), projected=R.swapPreview(s,0,1,target)
  assert.ok(projected)
  const found=swapRisk(s,1,s.offer[0]), html=frontlineNote(s,1,s.offer[0])
  assert.deepEqual(s,snapshot)
  assert.ok(!html.includes('<button')&&!html.includes('disabled'))
  if(found)assert.ok(html.includes('data-risk="'+found+'"')&&html.includes('role="status"'))
  else assert.equal(html,'')
  const reloaded=JSON.parse(JSON.stringify(s))
  R.upgrade(reloaded)
  assert.equal(frontlineNote(reloaded,1,reloaded.offer[0]),html)
  const actual=R.replace(s,0,1,target)
  assert.ok(actual)
  assert.equal(actual.origin,projected.origin)
  assert.equal(actual.job,projected.job)
  assert.equal(actual.abs,projected.abs)
  assert.equal(actual.xp,projected.xp)
  assert.equal(s.offer[0].id,-11)
  assert.deepEqual(s.held,snapshot.held)
  assert.equal(s.army.find(u=>u.id===s.next-1).pos,23)
  const after=counts(s)
  assert.equal(found,risk(before,after))
  sum(totals.actualCounts,found)
  totals.replacements++
  totals.redirected+=Number(!!target)
  totals.pending+=Number(!!s.pending)
  totals.restored++
 }
}
const s=assemble(seed(),soldier(0,0,1),variants[0],offers.find(u=>u.origin===1))
const card=s.offer[0]
for(const [state,id,c] of [[s,99,card],[s,1,null],[{...s,frontline:false},1,card],[{...s,diceMode:false},1,card],[{...s,army:s.army.map(u=>({...u,pos:-1}))},1,card]]){
 assert.equal(frontlineNote(state,id,c),'')
 totals.edgeCases++
}
for(const pair of [{locked:true},{essence:1}]){
 const state=structuredClone(s)
 Object.assign(state.army[0],pair)
 assert.equal(R.fodder(state.army[0]),false)
 assert.equal(R.replace(state,0,1,0),false)
 totals.edgeCases++
}
const ui=readFileSync('king/ui.mjs','utf8')
assert.match(ui,/directSwap\(id\)[^}]*transfer\(0, id\)[^}]*reviewSwap\(id\)/)
assert.match(ui,/oldId \? frontlineNote\(s, oldId, s.offer\[i\]\) : ''/)
assert.match(ui,/frontlineNote\(s, b.id, card\)/)
assert.equal((ui.match(/R\.replace\(s,/g)||[]).length,1)
console.log(JSON.stringify(totals,null,2))
