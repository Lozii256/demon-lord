// Synthetic input matrix. This does not represent campaign outcomes or human tests.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const file=p=>pathToFileURL(resolve(p))
const {formationTip}=await import(file('king/frontline-note.mjs'))
const old=await import(file(resolve(process.argv[2],'king/frontline-note.mjs')))
const R=await import(file('king/run.mjs'))
const {formation}=await import(file('battle.mjs'))
const {dress}=await import(file('king/roster.mjs'))
const {suggestedCells,healingOption}=await import(file('king/ranged-advice.mjs'))
const summary={status:'PASS',tipUnits:0,oldMatches:0,healers:0,excluded:0,manualMoves:0,revive:0,maps:0,sha256:{}}
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
for(const n of ['ranged-advice','frontline-note','ui'])summary.sha256[n]=hash('king/'+n+'.mjs')
const oldPos=[13,33,2,42,21,0,40,10]
const newPos=n=>n===4?[11,31,1,41,21,0,40,20]:[21,11,31,1,41,20,0,40]
function make(r,n,mode='normal',hand=100){
 const s=Object.assign(R.fresh(31,undefined,0,mode),{r,diceMode:true,mp:0,gold:5,hand,swaps:0})
 R.frontline(s)
 s.army=oldPos.map((pos,i)=>dress({...s.army[i%4],origin:i<n?2:1,id:i+1,g:i%3,pos,abs:7+i},0))
 s.next=9
 return s
}
function check(s,active,n){
 const snapshot=structuredClone(s)
 const actors=formation(s)
 const oldActors=structuredClone(actors)
 const map=suggestedCells(s,actors)
 assert.deepEqual(actors,oldActors)
 assert.equal(!!map,active)
 if(active){
  const team=actors.filter(u=>!u.side)
  const rating=u=>u.max*(1+u.def/100)
  const ids=team.sort((a,b)=>rating(b)-rating(a)||a.id-b.id).map(u=>u.id)
  const cells=newPos(n)
  assert.deepEqual([...map],ids.map((id,j)=>[id,cells[j]]))
  summary.maps++
 }
 for(const u of s.army){
  const message=formationTip(s,u.id)
  if(active){
   const cell=map.get(u.id)
   if(cell===u.pos)assert.match(message,/지금 칸이 추천 위치/)
   else assert.ok(message.includes((1+cell%10)+'열, 위에서 '+(1+Math.floor(cell/10))+'번째 칸'))
   assert.equal(message.includes('귀환'),s.hand===100)
   if(s.hand===100)summary.revive++
   summary.tipUnits++
  }else{
   assert.equal(message,old.formationTip(s,u.id))
   summary.oldMatches++
  }
 }
 assert.deepEqual(snapshot,s)
 return map
}
for(const n of [1,2,3,4,5,6,7]){
 for(const mode of ['easy','normal','hard'])for(const r of [16,17,18,19,20]){
  for(const charge of [95,100]){
   const s=make(r,n,mode,charge)
   const active=mode==='normal'&&[2,4].includes(n)&&r>=17&&r<=19
   const map=check(s,active,n)
   if(active)for(const [id,cell] of map){
    if(R.get(s,id).pos===cell)continue
    assert.ok(R.move(s,id,cell));summary.manualMoves++
    assert.deepEqual(check(s,true,n),map)
   }
   for(const u of s.army){
    const before=structuredClone(s)
    s.pending=u.id
    const ok=mode==='normal'&&n===4&&r<=19&&u.origin===2
    assert.equal(healingOption(s,u),ok)
    if(ok)summary.healers++
    else summary.excluded++
    delete s.pending
    assert.deepEqual(s,before)
   }
  }
 }
}
for(const block of [{offer:[]},{pending:1},{incoming:'crest1'},{dice:{}},{frontline:false},{portal:false},{diceMode:false},{phase:'battle'}]){
 const s=Object.assign(make(17,4),block)
 check(s,false,4)
}
for(const n of [2,4,6]){
 const s=make(17,n)
 s.army[0]=dress({...s.army[0],origin:3},0)
 check(s,false,n)
 s.army.pop()
 check(s,false,n)
}
const u=make(17,4)
u.pending=1
for(const invalid of [{g:4},{lv:2},{id:3},{origin:1},{pos:-1}]){
 assert.equal(healingOption(u,{...u.army[0],...invalid}),false)
 summary.excluded++
}
console.log(JSON.stringify(summary,null,2))
