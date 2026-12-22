// UI projection verified against the 35R +10, 40R +25 stage rules.
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const local=p=>import(pathToFileURL('king/'+p+'.mjs'))
const {fresh}=await local('run')
const {dress}=await local('roster')
const {formationTip}=await local('frontline-note')
const {gateCharge}=await local('hand')
const result={readings:0,hidden:0,examples:[]}
function team(n){
 const s=Object.assign(fresh(94001),{portal:true,diceMode:true,frontline:true,phase:'prep',r:34,mode:'normal',hand:55})
 s.army=[23,3,43,12,32,0,40,20].map((pos,i)=>dress({...s.army[0],pos,id:i+1,origin:i<n?1:2},i%2?1:3))
 return s
}
for(const n of [4,6]){
 const s=team(n)
 for(const r of [31,32,33,34,36,37,38,39]){
  for(let v=0;v<=100;v++){
   s.hand=v;s.handWave=s.r=r
   const expected=Math.min(100,v+(r<35?35:25))
   const later=structuredClone(s)
   for(let j=r;j<=40;j++){later.r=j;gateCharge(later);gateCharge(later)}
   assert.equal(later.hand,expected)
   const old=structuredClone(s)
   for(const u of s.army){
    const text=formationTip(s,u.id)
    assert.ok(text.includes('40R')&&text.includes('권능 '+expected+'%'),text)
    assert.ok(text.includes('다크엘프 '+n/2+'/'+n)&&text.includes('사제 '+(8-n)/2+'/'+(8-n)),text)
    result.readings++
    if(u.id===1&&v===55&&(r===34||r===36))result.examples.push({n,r,v,text})
   }
   assert.deepEqual(s,old)
  }
 }
}
for(const delta of [{mode:'easy'},{mode:'hard'},{r:30},{r:35},{r:40},{r:41},{phase:'battle'},
 {diceMode:false},{portal:false},{frontline:false},{offer:[]},{incoming:{}},{dice:{}},{pending:{}}]){
 const s=Object.assign(team(6),delta)
 const old=structuredClone(s)
 assert.doesNotMatch(formationTip(s,1),/관문 충전/)
 assert.deepEqual(s,old)
 result.hidden++
}
for(const n of [0,1,2,3,5,7,8]){
 const s=team(n)
 assert.doesNotMatch(formationTip(s,1),/관문 충전/)
 result.hidden++
}
console.log(JSON.stringify(result,null,2))
