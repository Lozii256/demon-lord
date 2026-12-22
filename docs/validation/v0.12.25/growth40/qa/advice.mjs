// Compare the live tip with an independently computed ranking. The prior
// version is required only for unchanged 17–19R and 26–29R regression checks.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const load=p=>import(pathToFileURL(p))
const {growthCells,suggestedCells}=await load('king/ranged-advice.mjs')
const {formationTip}=await load('king/frontline-note.mjs')
const {formation}=await load('battle.mjs')
const {fresh,stage,move,get}=await load('king/run.mjs')
const {dress}=await load('king/roster.mjs')
const {sealRule,sealIds}=await load('king/raids.mjs')
const old=await load(resolve(process.argv[2],'king/ranged-advice.mjs'))
const note=await load(resolve(process.argv[2],'king/frontline-note.mjs'))
const positions=[23,3,43,12,32,0,40,20]
const summary={oldTips:0,hidden:0,maps:0,positions:0,moves:0,afterMove:0,sealSafe:0}
function fixture(r,n=4,k=0){
 const s=Object.assign(fresh(94097),{portal:true,diceMode:true,frontline:true,phase:'prep',r,mode:'normal',hand:k*5})
 s.army=positions.map((_,i)=>dress({...s.army[0],pos:positions[(i+k)%8],id:i+1,
    g:(i+k*3)%4,origin:i<n?1:2,abs:32},[1,2,3,4,5,6][(i+k)%6]))
 if(r%5===0)stage(s)
 return s
}
function excluded(s){
 const before=structuredClone(s)
 assert.equal(growthCells(s,formation(s)),undefined)
 for(const a of s.army)assert.doesNotMatch(formationTip(s,a.id),/칸을 추천|칸이 추천|카인의 낙인/)
 assert.deepEqual(s,before)
 summary.hidden++
}
for(const n of [2,3,4,5,6])for(const r of [17,18,19,26,27,28,29]){
 const s=fixture(r,n)
 const team=formation(s)
 assert.deepEqual(suggestedCells(s,team),old.suggestedCells(s,team))
 assert.equal(growthCells(s,team),undefined)
 for(const a of s.army){
  assert.equal(formationTip(s,a.id),note.formationTip(s,a.id))
  summary.oldTips++
 }
}
for(const r of [30,35,41,45,60])excluded(fixture(r))
for(const r of [31,39,40]){
 for(const n of [1,2,3,5,6,7,8])excluded(fixture(r,n))
 for(const delta of [{mode:'easy'},{mode:'hard'},{portal:false},{diceMode:false},{phase:'battle'},
    {frontline:false},{offer:[]},{pending:1},{incoming:{}},{dice:{}}])excluded(Object.assign(fixture(r),delta))
 const short=fixture(r)
 short.army[0].pos=-1
 excluded(short)
 const melee=fixture(r),fake=formation(melee)
 fake.find(u=>!u.side).range=1
 assert.equal(growthCells(melee,fake),undefined)
}
excluded(Object.assign(fixture(40),{enemy:[]}))
for(const r of [31,32,33,34,36,37,38,39,40])for(let k=0;k<8;k++){
 const s=fixture(r,4,k)
 const before=structuredClone(s)
 const actors=formation(s),saved=structuredClone(actors)
 const bulk=u=>(u.line===0?10000:0)+u.max*(1+u.def/100)
 const rank=u=>r===40?bulk(u):Number(u.origin===1)*1e6+100*u.atk+bulk(u)/10000
 const sorted=actors.filter(u=>!u.side).sort((a,b)=>rank(b)-rank(a)||a.id-b.id)
 const cells=r===40?[3,43,13,33,1,41,10,30]:[11,31,1,41,21,0,40,20]
 const expected=new Map(sorted.map((u,i)=>[u.id,cells[i]]))
 assert.deepEqual(growthCells(s,actors),expected)
 assert.deepEqual(actors,saved)
 summary.maps++
 for(const {id,pos} of s.army){
  const cell=expected.get(id)
  const text=formationTip(s,id)
  const where=pos===cell?'지금 칸이 추천 위치예요.':
   '왼쪽에서 '+(cell%10+1)+'열, 위에서 '+(Math.floor(cell/10)+1)+'번째 칸을 추천해요.'
  assert.ok(text.endsWith(where),text)
  if(r===40)assert.match(text,/카인의 낙인.*가로줄.*3명/)
  else assert.match(text,/3성 다크엘프.*3성 사제.*40R 진입 시 권능/)
  summary.positions++
 }
 assert.deepEqual(s,before)
 for(const [id,cell] of expected){
   if(get(s,id).pos!==cell){
    assert.ok(move(s,id,cell))
    summary.moves++
   }
   assert.deepEqual(growthCells(s,formation(s)),expected)
   assert.match(formationTip(s,id),/지금 칸이 추천 위치/)
   summary.afterMove++
 }
 if(r===40){
  assert.equal(sealRule(s).min,3)
  assert.deepEqual(sealIds(formation(s).filter(u=>!u.side),sealRule(s)),[])
  summary.sealSafe++
 }
}
console.log(JSON.stringify(summary,null,2))
