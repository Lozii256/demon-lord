import test from 'node:test'
import assert from 'node:assert/strict'
import {damageFactor,formation,fight,spawn} from '../battle.mjs'
import {fresh,frontline} from './run.mjs'
import {guide} from './skill-guide.mjs'
import {dress} from './roster.mjs'
import {playerTuning,priestRecovery} from './balance-v01224.mjs'

test('attack modifiers are limited to player dice units and keep native healing intact',()=>{
 const s=fresh(29)
 for(const origin of [2,4])for(const job of [1,3,4]){
   const u=dress({...s.army[origin===2?2:3],abs:12},job)
   const base={hp:1,atk:1,heal:1}
   assert.deepEqual(playerTuning(u,1,true),base)
   assert.deepEqual(playerTuning(u,0,false),base)
   assert.deepEqual(playerTuning({...u,king:false},0,true),base)
   const a=spawn(u,0,20,false,true)
   assert.equal(damageFactor(a,'평타'),origin===2?0.34:1)
   if(origin===2){
     assert.equal(playerTuning(u,0,true).atk,0.88)
     assert.equal(priestRecovery(a,100),85)
     if(job===3)assert.match(guide(a).find(x=>x.name==='심판').effect,/250% ×0\.34/)
     for(const kind of ['직격','저주','심판','역병','중독','화상'])assert.equal(damageFactor(a,kind),0.34)
     for(const kind of ['마왕의 파멸','메아리 돌','반격 바늘','가시 반사','상흔','수호','분산','눈보라','계승','레온의 검집','셀린의 화로'])assert.equal(damageFactor(a,kind),1)
   }else assert.equal(playerTuning(u,0,true).atk,0.9)
 }
})

test('attacking priest scales real direct and poison hits once, with identical recorded and skipped damage',()=>{
 const s=Object.assign(fresh(29),{diceMode:true,hand:0,mp:5,gold:5})
 frontline(s)
 s.army=[dress({...s.army[2],abs:12},4)]
 s.enemy=[{...s.enemy[0],id:100,k:6,pos:26,pressure:[2000,1]}]
 const [a,b]=formation(s)
 const replay=fight(structuredClone(s),true),fast=fight(structuredClone(s),false)
 assert.deepEqual(replay.stats,fast.stats)
 assert.equal(replay.win,fast.win)
 const first=source=>replay.events.find(e=>e.a===a.id&&e.kind==='피해'&&e.source===source).value
 // First volley has curse (+20%) and rank-three armor break (45% remaining defense).
 const n=a.atk*0.34*1.2
 assert.equal(first('직격'),Math.round(n*0.85*100/(100+b.def*0.45)))
 assert.equal(first('중독'),Math.round(n*0.20))
})
