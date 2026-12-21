import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,formation} from '../battle.mjs'
import {dress,myth} from './roster.mjs'
import {fresh,next} from './run.mjs'
import {tuning,playerTuning,bossTuning,priestRecovery,priestHealPercent} from './balance-v01224.mjs'
import {technique} from './skills.mjs'
import {cast,choices} from './mastery.mjs'
import {bondText,bannerHint} from './lineage.mjs'
const unit=(origin,g,job)=>dress({...fresh(1).army[0],origin,g,abs:12,id:1,pos:23},job)
test('only 20 approved tank forms gain HP, 31 priest and 12 offensive demon forms lose attack; others unchanged',()=>{
 let hp=0,atk=0,forms=0,demons=0,priests=0
 for(let o=0;o<5;o++)for(let g=0;g<=4;g++){
   if(g===4&&!myth.includes(o))continue
   for(const j of g===4?[0,1,3]:[0,1,2,3,4,5,6]){
     const u=unit(o,g,j),before=spawn(u,0,20,false,false),a=spawn(u,0,20,false,true),t=playerTuning(u,0,true)
     forms++
     const expectHP=g!==4&&(o===0&&[1,3,4].includes(j)||o===3&&[4,6].includes(j))
     assert.equal(a.max>before.max,expectHP,[o,g,j].join())
     const offense=g!==4&&[1,3,4].includes(j)
     const demon=o===4&&offense
     if(o===2&&offense)priests++
     assert.equal(a.offensiveDamage,o===2&&offense?tuning.offensivePriestDamage:undefined)
     assert.equal(a.atk<before.atk,o===2||demon,[o,g,j].join())
     for(const k of ['def','speed','interval','range','block','dodge'])assert.equal(a[k],before[k],[o,g,j,k].join())
     if(expectHP){hp++;assert.ok(Math.abs(a.max-before.max*t.hp)<=1.5)}
     else assert.equal(a.max,before.max)
     if(o===2){atk++;assert.ok(Math.abs(a.atk-before.atk*t.atk)<=1.5);assert.equal(a.priestHealing,tuning.priestHeal)}
     else if(demon){demons++;assert.equal(t.atk,0.90);assert.ok(Math.abs(a.atk-before.atk*0.90)<=1)}
     else assert.equal(a.atk,before.atk)
   }
 }
 assert.deepEqual([forms,hp,atk,demons,priests],[149,20,31,12,12])
})
test('normal boss modifications apply only to champion in 20/40 of dice campaign',()=>{
 for(const mode of ['easy','normal','hard'])for(const r of [10,15,20,30,40,50,55,60]){
   const s={portal:true,diceMode:true,mode,r}
   const a={side:1,champion:r===40?24:r}
   assert.equal(bossTuning(s,a),mode==='normal'&&r===20?tuning.normal20:mode==='normal'&&r===40?tuning.normal40:null)
   assert.equal(bossTuning(s,{side:1}),null)
   assert.equal(bossTuning({...s,diceMode:false},a),null)
   assert.equal(bossTuning({...s,portal:false},a),null)
 }
 const s=Object.assign(fresh(1),{diceMode:true,hand:100,r:39,phase:'result'})
 assert.ok(next(s));const boss=formation(s).find(x=>x.champion)
 assert.equal(boss.champion,24);assert.ok(boss.max>0&&boss.atk>0)
})
test('actual native priest technique and specialization heal inputs are scaled, non-priest unchanged',()=>{
 const context=(arr)=>({
  proc(){},hit(){},area(){},zone(){return []},nearby(xs){return xs},pierce(){},poison(){},t:40,pending:[],
  heal(a,b,n){arr.push(n)},line(){return true},grant(){},affect(){}
 })
 const a=spawn(unit(2,3,5),0,20,false,true)
 for(const n of [100,567.5])assert.equal(priestRecovery(a,n),n*tuning.priestHeal)
 for(const job of [0,2,5,6]){
   const u=spawn(unit(2,3,job),0,20,false,true)
   const weak={id:2,hp:100,max:1000,x:1,y:2},b={id:120,side:1,hp:100,max:1000,x:7,y:2}
   const run=(scaled)=>{const arr=[],copy={...u,hits:0,atk:100,lastCast:[],priestHealing:scaled?tuning.priestHeal:undefined};technique(copy,b,3,{...context(arr),kin:[copy,weak],foes:[b],prepared:0});return arr}
   const base=run(false),scaled=run(true)
   assert.ok(base.length>0,job)
   assert.deepEqual(scaled,base.map(x=>x*tuning.priestHeal),job)
 }
 const weak={id:2,hp:100,max:1000,x:1,y:2},foe={id:120,hp:100,max:1000,x:7,y:2}
 for(const [name,h] of [['치유의 물결',1],['응급 처치',1],['구원',3]]){
  const calc=scale=>{const arr=[],u={...a,atk:100,talents:new Set([name]),priestHealing:scale};cast(u,foe,h,40,[u,weak],[foe],context(arr));return arr}
  const base=calc(undefined),changed=calc(tuning.priestHeal)
  assert.ok(base.length>0,name);assert.deepEqual(changed,base.map(x=>x*tuning.priestHeal),name)
 }
 assert.equal(priestRecovery({origin:4},100),100)
})
test('lineage and mastery numeric descriptions follow native priest recovery',()=>{
 const s={army:[1,2,3,4].map(id=>({id,origin:2})),diceMode:true}
 const percent=priestHealPercent(4,true)
 assert.ok(bondText(2,6,true).includes(percent+'% 회복'))
 assert.ok(bondText(2,6,false).includes('4% 회복'))
 assert.ok(bannerHint(s,2).includes(percent+'% 회복'))
 const u={...unit(2,1,6),paths:[0,0]}
 assert.ok(choices(u)[1][1].includes(priestHealPercent(12,true)+'% 회복'))
})
