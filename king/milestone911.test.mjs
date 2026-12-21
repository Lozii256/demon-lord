import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {formation} from '../battle.mjs'
import {compactTraining} from './march.mjs'
import {deployment} from './deployment.mjs'
import {batchDecision,batchLimit} from './quick-training.mjs'
import {dress} from './roster.mjs'
import {undead} from '../campaign.mjs'
const fixture=(wave=40)=>{
 const s=R.fresh(911,undefined,0,'normal');s.r=wave;R.stage(s)
 s.army=[23,13,22,12,21,11,20,10].map((pos,i)=>dress({...s.army[i%4],id:i+1,pos,abs:12},2))
 return s
}
test('Compact veteran training preserves initial ten waves and full formation',()=>{
 const s=fixture(10)
 assert.deepEqual(compactTraining(s,4),{xp:30,hp:0,atk:0})
 assert.deepEqual(compactTraining(s,8),{xp:0,hp:0,atk:0})
 s.r=11
 assert.deepEqual(compactTraining(s,4),{xp:60,hp:18,atk:8})
 assert.deepEqual(compactTraining(s,6),{xp:15,hp:6,atk:3})
 assert.deepEqual(compactTraining(s,8),{xp:0,hp:0,atk:0})
 for(const mode of ['easy','hard']){s.mode=mode;assert.deepEqual(compactTraining(s,4),{xp:0,hp:0,atk:0})}
 s.mode='normal';s.army=s.army.slice(0,4)
 assert.equal(R.drillBonus(s),60)
 const before=formation(s).find(u=>!u.side)
 const full=structuredClone(s)
 // Add four other-origin, different-element soldiers without changing the test unit's bonds.
 const a=s.army[0]
 for(let i=0;i<4;i++)full.army.push(dress(undead(5+i,(a.origin+2)%5,0,(a.el+1)%5,[0,10,20,30][i])))
 const usual=formation(full).find(u=>u.id===a.id)
 assert.ok(before.max>=usual.max*1.17&&before.atk>=usual.atk*1.07)
 assert.equal(s.army[0].hp,undefined)
 s.army[0]=dress({...a},0);full.army[0]=structuredClone(s.army[0])
 const base=formation(s).find(u=>u.id===a.id), baseFull=formation(full).find(u=>u.id===a.id)
 assert.equal(base.max,baseFull.max);assert.equal(base.atk,baseFull.atk)
})
test('A tactical suggestion is a legal optional move; it improves actual locked danger',()=>{
 for(const wave of [40,60]){
  const s=fixture(wave),before=structuredClone(s),d=deployment(s)
  assert.deepEqual(s,before)
  assert.ok(d.current.plan.ids.length)
  assert.ok(d.suggestion,'packed position should have an improvement')
  const {id,from,to,after}=d.suggestion
  assert.equal(from%10,to%10)
  assert.ok(!s.army.some(u=>u.pos===to))
  assert.ok(after.risk<d.current.risk)
  assert.ok(after.sealed.length<=d.current.sealed.length)
  assert.ok(R.move(s,id,to))
  assert.deepEqual(deployment(s).current,after)
  assert.equal(s.army.filter(u=>u.pos!==before.army.find(v=>v.id===u.id).pos).length,1)
 }
})
test('Batch protects rare cards, evolution, imprint opportunities and hidden twin surprise',()=>{
 assert.equal(batchLimit,3)
 const s=R.fresh(911,undefined,0,'normal');s.r=11;R.stage(s)
 const a=s.army[0];a.mark=0;s.army.forEach(u=>u.mark=0)
 const card=dress(undead(-10,a.origin,0,4));card.mark=3;s.offer=[card]
 assert.equal(batchDecision(s,a.id),null)
 const twin={...card,id:-11,g:4}
 const hidden=structuredClone(s);hidden.twin=twin
 assert.equal(batchDecision(hidden,a.id),batchDecision(s,a.id))
 assert.ok(R.feed(hidden,a.id,-10,false))
 assert.equal(hidden.offer[0].id,-11)
 assert.match(batchDecision(hidden,a.id),/두 번째/)
 s.offer[0].g=1;assert.match(batchDecision(s,a.id),/고급/)
 s.offer[0].g=0;s.watch=[3];assert.match(batchDecision(s,a.id),/관심/)
 s.watch=[];s.offer[0].mark=0;assert.match(batchDecision(s,a.id),/동일/)
 s.offer[0].mark=3;s.offer[0].origin=s.army[1].origin;assert.match(batchDecision(s,a.id),/다른 병사/)
 s.offer[0].origin=a.origin;a.abs=R.goal(a)-1;assert.match(batchDecision(s,a.id),/진화/)
})
