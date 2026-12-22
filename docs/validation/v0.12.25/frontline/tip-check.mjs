// Node 24, run from the application source root. Uses only fresh synthetic profiles.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
const load=f=>import(pathToFileURL(f))
const [R,{undead},{formation},{dress,branches,myth},{limits},{formationTip}]=
 await Promise.all(['king/run.mjs','campaign.mjs','battle.mjs','king/roster.mjs','king/gate.mjs','king/frontline-note.mjs'].map(load))
const results={jobVariants:0,allRanged:0,roundModeChecks:0,moveSequences:0,actualMoves:0,testedSelections:0,blocked:0,extra:0}
function soldier(origin,g=0,job=0,id=1,pos=13){
 const u=dress({...undead(id,origin,g,2,pos),mark:7},job)
 if(u.lv>1)u.abs=limits[g][u.lv-2]
 return u
}
const layout=[13,33,2,42,21,0,40,10]
function seed(mode='normal',r=18,pair=3){
 const s=Object.assign(R.fresh(510,undefined,0,mode),{diceMode:true,mp:5,gold:5,hand:0,swaps:0,next:9})
 R.frontline(s)
 s.r=r
 s.army=[pair,pair,1,1,1,1,2,2].map((o,i)=>soldier(o,0,0,i+1,layout[i]))
 return s
}
function read(s,id){
 const before=structuredClone(s)
 const a=formationTip(s,id)
 assert.equal(typeof a,'string')
 assert.equal(a,formationTip(s,id))
 assert.equal(a,formationTip(JSON.parse(JSON.stringify(s)),id))
 assert.deepEqual(s,before)
 assert.equal(JSON.stringify(s),JSON.stringify(before))
 results.testedSelections++
 return a
}
const both=/뱀파이어 둘.*두 칸 뒤/,one=/남은 뱀파이어.*두 칸 뒤/,none=/근접 병사가 없/
for(const mode of ['normal','easy'])for(let r=1;r<=(mode==='normal'?60:30);r++){
 const s=seed(mode,r)
 const allowed=mode==='normal'&&r>=17&&r<=19
 for(const u of s.army){
  if(allowed&&u.origin===3)assert.match(read(s,u.id),both)
  else assert.equal(read(s,u.id),'')
  results.roundModeChecks++
 }
}
for(const r of [17,18,19])for(const first of [1,2]){
 const s=seed('normal',r)
 s.nodes=['ink']
 const last=3-first
 assert.ok(R.idle(s))
 for(const id of [first,last])assert.match(read(s,id),both)
 assert.ok(R.move(s,first,R.get(s,first).pos-2))
 assert.equal(read(s,first),'')
 assert.match(read(s,last),one)
 assert.ok(R.move(s,last,R.get(s,last).pos-2))
 for(const u of s.army)assert.equal(read(s,u.id),'')
 assert.ok(R.move(s,first,R.get(s,first).pos+2))
 assert.match(read(s,first),one)
 assert.equal(read(s,last),'')
 results.actualMoves+=3
 results.moveSequences++
}
for(const mode of ['normal','easy']){
 const s=seed(mode,18,2)
 for(const u of s.army)assert.match(read(s,u.id),none)
 const v=structuredClone(s)
 v.army.push(soldier(0,0,1,9,-1))
 assert.match(read(v,1),none)
 assert.equal(read(v,9),'')
 const w=structuredClone(s)
 w.army[1].pos=-1
 assert.equal(read(w,1),'')
}
for(let o=0;o<5;o++)for(let g=0;g<4+Number(myth.includes(o));g++){
 const unit=soldier(o,g)
 for(const u of [unit,...branches(unit),...branches(unit).flatMap(branches)]){
  const s=seed('normal',16,2)
  s.army[0]=soldier(o,g,u.job)
  const ranged=formation(s).filter(v=>!v.side).every(v=>v.range>=2)
  if(ranged)assert.match(read(s,1),none)
  else assert.equal(read(s,1),'')
  results.jobVariants++
  results.allRanged+=Number(ranged)
 }
}
for(const pair of [2,3]){
 const s=seed('normal',18,pair)
 for(const f of [{phase:'battle'},{phase:'end'},{phase:'result'},{diceMode:false},{frontline:false},{dice:{}},{pending:3},{offer:[soldier(0)]}]){
   assert.equal(read({...s,...f},1),'')
   results.extra++
 }
 assert.equal(read(s,999),'')
 assert.equal(read({...s,army:s.army.slice(0,-1)},1),'')
}
for(const pos of [11,31])for(const id of [1,2]){
 const s=seed()
 assert.ok(R.move(s,4,pos))
 assert.equal(read(s,id),'')
 results.blocked++
}
for(const id of [1,2]){
 const s=seed()
 assert.ok(R.move(s,id,id===1?12:32))
 assert.equal(read(s,id),'')
 assert.equal(read(s,3-id),'')
 s.army[2]=soldier(2,2,2,3,2)
 assert.equal(read(s,3-id),'')
 const t=seed()
 t.army[2]=soldier(2,2,2,3,2)
 assert.equal(read(t,id),'')
}
const ui=readFileSync('king/ui.mjs','utf8')
assert.match(ui,/opt\.tips\s*&&\s*!played\s*&&\s*!sideBack\s*\?\s*formationTip\(s, id\)/)
assert.match(ui,/tips\(\)\s*\{opt\.tips=!opt\.tips;save\(\);paint\(\);settings\(\)\}/)
const pending={...seed(),incoming:'crest3'}
assert.equal(R.idle(pending),false)
assert.equal(R.move(pending,1,11),false)
results.incomingSuppressed=read(pending,1)===''
assert.equal(results.incomingSuppressed,true)
console.log(JSON.stringify(results,null,2))
