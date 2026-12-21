import test from 'node:test'
import assert from 'node:assert/strict'
import * as D from './dice.mjs'
import * as R from './run.mjs'
const fresh=(seed=10)=>Object.assign(R.fresh(seed,null,0,'normal'),{diceMode:true,mp:5,gold:5})
test('all dice patterns resolve',()=>{
 const s=fresh(), totals={}
 for(let n=0;n<46656;n++){
 s.dice={faces:Array.from({length:6},(_,i)=>Math.floor(n/6**i)%6)}
 const {pattern,choices,grade}=D.evaluate(s)
 assert.ok(Number.isInteger(grade)&&!!choices.length===(grade>=0))
 totals[pattern]=(totals[pattern]||0)+1
 }
 assert.equal(Object.keys(totals).length,11)
 assert.equal(totals[33],300);assert.equal(totals[222],1800);assert.equal(totals[6],6)
})
test('one reroll, reload and recruit',()=>{
 const s=fresh();s.artifacts=['finger','palm']
 assert.ok(D.begin(s));assert.ok(!R.idle(s));assert.ok(!D.begin(s))
 const copy=structuredClone(s);R.upgrade(copy)
 assert.ok(D.reroll(copy,6));assert.equal(copy.mp,3);assert.ok(!D.reroll(copy,0))
 assert.ok(D.reroll(s,0));assert.equal(s.mp,4)
 s.dice.faces=[0,0,0,1,1,1]
 assert.ok(!D.settleDice(s,2));assert.ok(D.settleDice(s,1));assert.equal(s.offer[0].g,2)
 assert.ok(R.recruit(s,0));assert.ok(D.begin(s));assert.ok(!D.reroll(s,0))
})
test('shop pays gold once',()=>{
 const s=fresh();while(!D.shopRelic(s))s.seed++
 assert.ok(!D.buy(s));s.gold=32;assert.ok(D.buy(s));assert.ok(!D.buy(s));assert.equal(s.mp,5)
})
