import assert from 'node:assert/strict'
import test from 'node:test'
import * as R from '../king/run.mjs'
import {formation} from '../battle.mjs'
import {firstHand,chooseHand,flexibleGoal} from './bot-audit-zero.mjs'
const fixture=()=>Object.assign(R.fresh(1,undefined,0,'normal'),{diceMode:true,hand:100,mp:5,gold:5})
test('simple follows the first actual displayed hand choice, regular reacts to crisis',()=>{
 const s=fixture()
 for(const [c,k] of [[{casting:true,dead:2,alive:2},'break'],[{casting:false,dead:2,alive:2},'raise'],[{casting:false,dead:0,alive:4},'guard']])assert.equal(firstHand(c),k)
 assert.equal(chooseHand(s,{casting:false,dead:0,alive:4},'regular'),'rage')
})
test('expert holds only in a recoverably bad non-final crisis, uses power at last heart/final',()=>{
 const s=fixture()
 const hp=formation(s).filter(u=>u.side).reduce((n,u)=>n+u.max,0)
 const c={casting:false,dead:3,alive:1,hp,total:4}
 assert.equal(chooseHand(s,c,'expert'),'hold')
 s.life=1
 assert.equal(chooseHand(s,c,'expert'),'raise')
 s.life=3;s.r=60
 assert.equal(chooseHand(s,c,'expert'),'raise')
 assert.equal(chooseHand(s,{...c,casting:true},'expert'),'break')
})
test('expert flexible target is a legal 8-slot even synergy allocation of visible roster',()=>{
 const s=fixture()
 const g=flexibleGoal(s)
 assert.equal(g.reduce((a,b)=>a+b,0),8)
 assert.ok(g.every(v=>[0,2,4,6].includes(v)))
 assert.deepEqual(s.nodes,[])
 assert.equal(s.pact,null)
})
