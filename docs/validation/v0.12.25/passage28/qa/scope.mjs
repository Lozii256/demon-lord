// Exercise real state transitions on synthetic teams. Never count these as campaign wins.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=(dir,path)=>import(pathToFileURL(resolve(dir,path)))
const old=process.argv[2]
const R=await load('.','king/run.mjs')
const {dress}=await load('.','king/roster.mjs')
const {formation}=await load('.','battle.mjs')
const {formationTip}=await load('.','king/frontline-note.mjs')
const previous=await load(old,'king/frontline-note.mjs')
const {suggestedCells,healingOption}=await load('.','king/ranged-advice.mjs')
const original=await load(old,'king/ranged-advice.mjs')
const metric={unchangedTips:0,unchangedPromotions:0,recommendations:0,alreadyPlaced:0,moves:0,boards:0,mutations:0}
const source=[13,33,2,42,21,0,40,10]
const target=[11,31,1,41,21,0,40,20]
function make(r,n,mode,hand){
 const s=Object.assign(R.fresh(31,undefined,0,mode),{r,diceMode:true,mp:0,gold:5,hand,swaps:0})
 R.frontline(s)
 s.army=source.map((pos,i)=>dress({...s.army[i%4],origin:i<n?2:1,id:i+1,g:i%3,pos,abs:7+i},0))
 s.next=9
 return s
}
function verify(s,eligible){
 const s0=structuredClone(s)
 const actors=formation(s)
 const a0=structuredClone(actors)
 const map=suggestedCells(s,actors)
 assert.deepEqual(actors,a0)
 if(eligible){
  const bulk=a=>a.max*(1+a.def/100)
  const team=actors.filter(u=>!u.side).sort((a,b)=>a.origin-b.origin||b.atk-a.atk||bulk(b)-bulk(a)||a.id-b.id)
  assert.deepEqual([...map],team.map((a,i)=>[a.id,target[i]]))
  metric.boards++
 }else assert.deepEqual(map,original.suggestedCells(s,actors))
 for(const u of s.army){
  const text=formationTip(s,u.id)
  if(eligible){
   const pos=map.get(u.id)
   assert.ok(!text.includes('귀환'))
   if(u.pos===pos){assert.ok(text.includes('지금 칸이 추천 위치'));metric.alreadyPlaced++}
   else assert.ok(text.includes((pos%10+1)+'열, 위에서 '+(Math.floor(pos/10)+1)+'번째 칸'))
   metric.recommendations++
  }else{
   assert.equal(text,previous.formationTip(s,u.id))
   metric.unchangedTips++
  }
  const pending={...s,pending:u.id}
  assert.equal(healingOption(pending,u),original.healingOption(pending,u))
  metric.unchangedPromotions++
 }
 assert.deepEqual(s,s0)
 return map
}
for(const r of [16,17,18,19,20,25,26,27,28,29,30,31,40,60])
for(const mode of ['normal','easy','hard'])
for(const n of [0,1,2,3,4,5,6,7,8])
for(const hand of [90,100]){
 const s=make(r,n,mode,hand)
 const active=mode==='normal'&&r>=26&&r<=29&&[2,4].includes(n)
 const target=verify(s,active)
 if(active)for(const [id,cell] of target){
  if(R.get(s,id).pos===cell)continue
  assert.ok(R.move(s,id,cell))
  metric.moves++
  assert.deepEqual(verify(s,true),target)
 }
}
for(const r of [26,29])for(const n of [2,4]){
 for(const patch of [{offer:[]},{pending:1},{incoming:'crest1'},{dice:{}},{frontline:false},{portal:false},{diceMode:false},{phase:'battle'}]){
   verify(Object.assign(make(r,n,'normal',100),patch),false)
 }
 const s=make(r,n,'normal',100)
 s.army[7]=dress({...s.army[7],origin:3},0)
 verify(s,false)
 s.army.pop()
 verify(s,false)
}
console.log(JSON.stringify(metric,null,2))
