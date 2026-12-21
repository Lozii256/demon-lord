import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from './run.mjs'
import {formation} from '../battle.mjs'
import {choices} from './hand.mjs'
test('third demon cuts offense but preserves tank durability',()=>{
 const stats=(n,diceMode=true)=>{
  const s=Object.assign(fresh(1),{diceMode})
  s.army=[23,11,31].slice(0,n).map((pos,i)=>({...s.army[3],pos,id:i+1}))
  return formation(s).filter(u=>!u.side)
 }
 const pair=stats(2)[0]
 for(const u of stats(3)){
  assert.ok(u.atk<pair.atk)
  assert.equal(u.max,pair.max)
 }
 assert.equal(stats(2,false)[0].atk,stats(3,false)[0].atk)
})
test('hand hints distinguish easy, normal and legacy modes',()=>{
 for(const [c,hit,hp] of [[{easyDice:true},15,75],[{normalDice:true},45,100],[{},10,50]]){
  const a=choices({...c,casting:true,dead:3})
  assert.ok(a[0][2].includes(hit+'%'))
  assert.ok(a[1][2].includes(hp+'%'))
 }
})
