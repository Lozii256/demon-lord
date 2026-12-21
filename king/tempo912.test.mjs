import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {enemyTempo} from './march.mjs'
import {priceFor,lateDiscount,fieldBuffs} from './expedition.mjs'
test('The opening and guaranteed full-run budget stay the same; selected wins defer paid draws',()=>{
 for(const [mode,total] of [['easy',315],['normal',432],['hard',549]]){
  const s=R.fresh(12,null,0,mode)
  let sum=0
  for(s.r=1;s.r<=R.limit(s);s.r++){
   const r=s.r,tier=r%10===0?2:r%5===0?1:0
   const old=r===R.limit(s)?0:(r<20?(mode==='normal'?[9,15,21]:[12,18,24]):[3,6,9])[tier]+(R.stageEnd(s)?12:0)+(mode==='normal'&&r>=20&&r<=56&&r%2===0?3:0)
   const shift=mode==='easy'?(r>=12&&r<=19?-3:r>=21&&r<=28?3:0):mode==='normal'?([24,28,32,36].includes(r)?-3:[43,47,51,55].includes(r)?3:0):0
   const value=R.rewardMP(s,true)
   assert.equal(value,old+shift,mode+' '+r)
   assert.equal(R.rewardMP(s,false),r%5===0?0:3)
   sum+=value
  }
  assert.equal(sum,total,mode)
 }
})
test('Enemy tempo softens 15–20, then extends normal fights without more attack; 40/60 untouched',()=>{
 for(const mode of ['normal','easy','hard']){
  for(let r=1;r<=R.limit({mode});r++)for(const champion of [false,true]){
   const [hp,atk]=enemyTempo({mode,r},champion)
   if(mode!=='normal'||r<15||r===40||r===60)assert.deepEqual([hp,atk],[1,1])
   if(mode==='normal'&&r>=15&&r<=19){assert(hp<1);assert(atk<1)}
   if(mode==='normal'&&r===20&&champion)assert.deepEqual([hp,atk],[.97,.96])
   if(mode==='normal'&&r>=41&&r<=59){assert(hp>1&&hp<=1.4);assert.equal(atk,1)}
  }
 }
 assert.deepEqual(enemyTempo({mode:'normal',r:50},true),[1.4,1])
})
test('Late shop discounts obey actual price, one purchase, and 3 MP floor',()=>{
 for(const [mode,start,discount] of [['easy',21,2],['normal',41,3],['hard',91,0]]){
  const s=R.fresh(12,null,0,mode)
  s.r=start-1
  assert.equal(lateDiscount(s),0)
  s.r=start
  assert.equal(lateDiscount(s),discount)
  for(const id of Object.keys(fieldBuffs)){
   s.nodes=['trade'];s.sale=id
   assert.equal(priceFor(s,id),Math.max(3,fieldBuffs[id][1]-3-discount))
  }
  s.phase='prep';s.nodes=[];s.sale='silence';s.shop=['silence'];s.mp=priceFor(s,'silence')
  const cost=s.mp
  assert(R.equip(s,0));assert.equal(s.mp,0);assert(s.fieldBuffs.includes('silence'))
  s.shop=['silence'];s.mp=cost
  assert(!R.equip(s,0));assert.equal(s.mp,cost)
 }
})
