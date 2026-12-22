import test from 'node:test'
import assert from 'node:assert/strict'
import {base,eligible,grid,option,set} from './engine.mjs'

test('90 unique combinations including an unchanged control',()=>{
 assert.equal(grid.length,90)
 assert.equal(new Set(grid.map(c=>c.id)).size,90)
 assert.deepEqual(base,{id:'d0h0k0',d:0,h:0,k:0})
 assert.equal(grid.filter(c=>[c.d,c.h,c.k].filter(Boolean).length===1).length,11)
 assert.throws(()=>option('d150h10k99'))
 assert.throws(()=>set(base,'unknown'))
})
const units=Array.from({length:8},()=>({side:0,range:2}))
const state={mode:'normal',portal:true,diceMode:true,r:18}
test('normal round 18 only, excluding champions and incomplete teams',()=>{
 for(const mode of ['easy','normal'])for(let r=1;r<=60;r++)
  assert.equal(eligible({...state,mode,r},units,'ranged'),mode==='normal'&&r===18)
 for(const scope of ['broad','ranged']){
  assert.ok(eligible(state,units,scope))
  assert.ok(!eligible(state,[...units,{side:1,champion:true}],scope))
  assert.ok(!eligible(state,units.slice(1),scope))
  for(const flag of ['diceMode','portal'])assert.ok(!eligible({...state,[flag]:false},units,scope))
 }
})
test('the control experiment can measure spillover, the restricted rule excludes a single melee unit',()=>{
 const mixed=[...units.slice(1),{side:0,range:1}]
 assert.ok(eligible(state,mixed,'broad'))
 assert.ok(!eligible(state,mixed,'ranged'))
 assert.ok(eligible(state,[...units,{side:1,range:1}],'ranged'))
})
