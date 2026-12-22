import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../../../king/run.mjs'
import {formation} from '../../../battle.mjs'
import {undead} from '../../../campaign.mjs'
import {dress} from '../../../king/roster.mjs'
import {formationTip} from '../../../king/frontline-note.mjs'
import {play} from './engine.mjs'
import {policy} from './strategy.mjs'
function state(r,priests=4,hand=60){
 const s=Object.assign(R.fresh(531,undefined,0,'normal'),{diceMode:true,hand,next:9})
 R.frontline(s)
 Object.assign(s,{r,hand,handWave:r})
 s.army=[13,33,2,42,21,0,40,10].map((pos,i)=>dress({...undead(i+1,i<priests?2:1,0,2,pos),mark:7},0))
 s.army[0].lv=s.army[6].lv=s.army[7].lv=3
 return s
}
test('count active units and project only remaining gates, including the cap',()=>{
 for(const n of [4,2])for(const r of [31,32,33,34,36,37,38,39])for(const gauge of [0,60,65,70,75,95,100]){
  const s=state(r,n,gauge),before=structuredClone(s)
  const expect=Math.min(100,gauge+(r<35?35:25))
  const msg=formationTip(s,1)
  assert.ok(msg.includes('3성 다크엘프 2/'+(8-n)+'명 · 3성 사제 1/'+n+'명'),msg)
  assert.ok(msg.includes('40R 진입 시 권능 '+expect+'%'),msg)
  assert.equal(formationTip(s,8).includes('권능 '+expect+'%'),true)
  assert.deepEqual(s,before)
 }
})
test('do not predict gates during decisions, for other parties or outside the tested scope',()=>{
 const s=state(39)
 for(const v of [30,35,40,41,60].map(r=>state(r)).concat([state(39,6),state(39,3),
    ...[{mode:'easy'},{mode:'hard'},{offer:[]},{pending:1},{dice:{}},{incoming:1},
    {phase:'battle'},{frontline:false},{portal:false},{diceMode:false},{army:s.army.slice(0,7)}].map(a=>({...s,...a}))]))
   assert.doesNotMatch(formationTip(v,1),/40R 진입 시/)
 assert.equal(formationTip(s,99),'')
})
test('recompute after spending a power or confirming a miss, without charging twice',()=>{
 const s=state(38,4,70)
 assert.match(formationTip(s,1),/권능 95%/)
 s.hand+=5
 assert.match(formationTip(s,1),/권능 100%/)
 s.hand=0
 assert.match(formationTip(s,1),/권능 25%/)
})
test('preserve the mandatory 35R and avoid 40R row marks in the formation experiment',()=>{
 for(const k of ['back','guard','40/flank/bulk','back40/flank/bulk','four']){
  for(const r of [31,35,39,40]){
   const s=state(r)
   const a=formation(s)
   const result=policy(k).cells(s,a)
   if(r===35||r===40&&['back','guard'].includes(k)||r<40&&k==='40/flank/bulk')assert.equal(result,undefined)
   else assert.equal(new Set(result.map(x=>x[1])).size,8)
  }
 }
 const s=state(39,2)
 assert.equal(policy('four').cells(s,formation(s)),undefined)
})
test('resume from 31R with identical results and compare boss fingerprints across choices',()=>{
 const {row,saved}=play(85011,'04400.2','base',null,true)
 assert.ok(row.end>=40)
 assert.deepEqual(play(85011,'04400.2','base',saved).row,row)
 for(const k of ['keep','focus','both','save','four']){
  const alt=play(85011,'04400.2',k,saved).row
  assert.equal(alt.checkpoint,row.checkpoint)
  for(const w of alt.w)if(w.boss&&w.r<=row.end)assert.equal(w.boss,row.w[w.r-31].boss)
 }
})
test('the optional four-and-four layout is identical to the frozen experiment after every move',()=>{
 for(const r of [31,32,33,34,36,37,38,39,40]){
  const s=state(r)
  if(r===40)s.enemy[0].champion=24
  const choices=policy('four').cells(s,formation(s))
  assert.equal(choices.length,8)
  for(const [id,pos] of [...choices].reverse()){
   const before=structuredClone(s)
   assert.deepEqual([...policy('played').cells(s,formation(s))],choices)
   assert.match(formationTip(s,id),r===40?/가로줄에 3명.*추천/:/40R 진입 시 권능 .*추천/)
   assert.deepEqual(s,before)
   if(R.get(s,id).pos!==pos)assert.ok(R.move(s,id,pos))
  }
  for(const [id] of choices)assert.match(formationTip(s,id),/지금 칸이 추천 위치/)
 }
})
test('no position advice when a gate, promotion, job, party or mode does not match',()=>{
 const s=state(39)
 for(const t of [state(30),state(35),state(40),state(41),state(39,2),state(39,6),
     ...[{mode:'hard'},{offer:[]},{pending:1},{dice:{}},{incoming:1},
     {phase:'battle'},{frontline:false},{portal:false},{diceMode:false}].map(a=>({...s,...a}))]){
  assert.equal(policy('played').cells(t,formation(t)),undefined)
  assert.doesNotMatch(formationTip(t,1),/추천/)
 }
})
