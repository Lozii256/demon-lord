import test from 'node:test'
import assert from 'node:assert/strict'
import * as D from './dice.mjs'
import * as R from './run.mjs'
const fresh=(seed=10)=>Object.assign(R.fresh(seed,null,0,'normal'),{diceMode:true,mp:5,gold:5})
test('all dice patterns resolve',()=>{
 const s=fresh(), totals={}
 for(let n=0;n<46656;n++){
 s.dice={faces:Array.from({length:6},(_,i)=>Math.floor(n/6**i)%6)}
 const {pattern,choices,grade,gold}=D.evaluate(s)
 if(choices.includes(5))assert.ok(+pattern[0]>=3)
 assert.ok(Number.isInteger(grade)&&!!choices.length===(grade>=0&&!gold))
 totals[pattern]=(totals[pattern]||0)+1
 }
 assert.equal(Object.keys(totals).length,11)
 assert.equal(totals[33],300);assert.equal(totals[222],1800);assert.equal(totals[6],6)
})
test('one gem in two pairs pays only one gold, even with contract or miss relics',()=>{
 const s=fresh()
 s.artifacts=['pair','mercy','rescue'];s.hand=35;s.waveMisses=0
 s.dice={faces:[0,0,1,1,2,5]}
 const misses=s.misses
 assert.equal(D.evaluate(s).gold,1)
 assert.ok(!D.settleDice(s,0));assert.ok(D.settleDice(s,-1))
 assert.ok(!D.settleDice(s,-1));assert.equal(s.gold,6)
 assert.equal(s.mp,5);assert.equal(s.hand,35);assert.equal(s.misses,misses)
 assert.equal(s.waveMisses,0);assert.ok(!s.offer)
 s.dice={faces:[0,0,1,1,2,3]}
 assert.ok(D.settleDice(s,-1));assert.equal(s.hand,40)
 s.dice={faces:[0,0,5,5,2,3]}
 assert.ok(D.settleDice(s,0));assert.equal(s.offer[0].bonusLV,1)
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
import {award,chooseRelic,dropRate} from './expedition.mjs'
test('31 relics, channel probabilities and five equipped',()=>{
 assert.deepEqual(D.grades.map((_,i)=>Object.values(D.relics).filter(a=>a[3]===i).length),[12,10,6,3])
 for(const [channel,weights] of Object.entries(D.weights)){
  const totals=[0,0,0,0]
  for(let i=0;i<100;i++)totals[D.relics[D.pickRelic(channel,n=>n===100?i:0)][3]]++
  assert.deepEqual(totals,weights)
 }
 const s=fresh()
 for(const id of ['pair','mercy','split','echo','forge'])D.receive(s,id)
 D.receive(s,'pair');assert.equal(s.gold,7)
 D.receive(s,'finger');assert.ok(!D.begin(s));assert.ok(!D.resolve(s,5))
 assert.ok(D.resolve(s,0));assert.equal(s.artifacts[0],'finger');assert.equal(s.gold,9)
 assert.ok(!D.resolve(s,0))
 D.receive(s,'palm');D.resolve(s,-1);assert.equal(s.gold,16)
})
test('intermediate regions only and no second claim',()=>{
 for(const [mode,size] of [['easy',10],['normal',20],['hard',30]]){
 const s=fresh();s.mode=mode;s.phase='result'
 for(s.r=1;s.r<=size*3;s.r++){
 const b={r:s.r,win:true};s.history.push(b);award(s)
 assert.equal(dropRate(s),[size,size*2].includes(s.r)?100:0)
 if(dropRate(s)){
 assert.equal(new Set(b.draft.map(id=>D.relics[id][3])).size,1);assert.equal(new Set(b.draft).size,3);assert.ok(b.draft.every(k=>D.relics[k][3]>0))
 assert.ok(chooseRelic(s,0));assert.ok(!chooseRelic(s,1))
 }else assert.ok(!b.draft&&!b.artifact)
 }
 }
})
test('fate cannot stack with rerolls and paired relic faces require the contract',()=>{
 const s=fresh();s.artifacts=['fate','finger'];D.begin(s)
 s.dice.faces=[5,5,0,0,1,3];assert.deepEqual(D.evaluate(s).choices,[])
 s.artifacts.push('pair');assert.deepEqual(D.evaluate(s).choices,[0]);s.artifacts.pop()
 assert.ok(D.setFace(s,5,0));assert.ok(!D.reroll(s,0));D.settleDice(s,0);R.recruit(s,0);D.begin(s)
 assert.ok(!D.fateReady(s));s.r=6;assert.ok(D.fateReady(s))
})
test('pin + palm + wild: locked face survives, charge once, no extra actions after restore',()=>{
 const s=fresh()
 s.artifacts=['pin','palm','wild','finger','fate']
 s.dice={faces:[0,1,2,5,5,2],used:false}
 assert.ok(D.pinRoll(s,1,true))
 assert.deepEqual(s.dice.moving,[0,2])
 assert.equal(s.dice.faces[1],1)
 assert.equal(s.mp,4)
 const restored=JSON.parse(JSON.stringify(s))
 assert.ok(!D.pinRoll(restored,2));assert.ok(!D.reroll(restored,7))
 assert.ok(!D.setFace(restored,0,0))
 assert.ok(D.convertGem(restored,2))
 assert.ok(!D.convertGem(restored,2));assert.equal(restored.mp,4)
 restored.dice={faces:[0,1,2,5,5,2]}
 assert.ok(!D.pinReady(restored));assert.deepEqual(D.wildOptions(restored),[])
 restored.r++;restored.mp=0
 assert.ok(!D.pinRoll(restored,5,true))
 assert.ok(D.pinRoll(restored,5))
 assert.equal(restored.dice.moving.length,5)
 assert.equal(restored.dice.faces[5],2)
})
