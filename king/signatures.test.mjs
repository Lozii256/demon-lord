import { test } from 'node:test'
import assert from 'node:assert/strict'
import { signatures } from './signatures.mjs'
const sequence = (unit, extras, mark='저격') => {
  const events = [
    {kind:'공격',b:100},
    {kind:'피해',source:mark,b:100,value:10},
    ...extras,
  ].map(e=>({a:1,t:9,...e}))
  const initial = structuredClone(events)
  const plan = signatures([events],new Map([[1,unit]]))
  assert.deepEqual(events,initial)
  return plan.schedule.get(9)?.[0]
}
test('Sniper combines double damage on one real target without inventing piercing damage',()=>{
  const u={origin:1,job:3,g:1}
  const cue=sequence(u,[{kind:'피해',source:'정밀 저격',b:100,value:30}])
  assert.equal(cue.type,'scope')
  assert.deepEqual(cue.ids,[100])
  assert.equal(sequence({...u,job:4},[]),undefined)
})
test('Death knight sweeps only through resolved pierce targets',()=>{
  const cue=sequence({origin:0,job:1,g:3},[
    {kind:'검기'}, {kind:'피해',source:'관통',b:103,value:32},
    {kind:'피해',source:'관통',b:104,value:24}
  ],'평타')
  assert.equal(cue.type,'blade')
  assert.deepEqual(cue.ids,[103,104])
})
test('Lich anchors the glyph to the zone and sparks only on real damage',()=>{
  const cue=sequence({origin:0,job:2,g:3},[
    {kind:'범위',source:'화염 폭발',x:4,y:3,value:1.65,targets:[101,102]},
    {kind:'피해',source:'화염 폭발',b:101,value:17}
  ],'평타')
  assert.equal(cue.type,'sigil')
  assert.equal(cue.zone.x,4)
  assert.deepEqual(cue.ids,[101])
})
test('Fangs only return blood on successful self-drain',()=>{
  const u={origin:3,g:1,job:1}
  const hit={kind:'피해',source:'송곳니',b:101,value:30,drain:true}
  const drain={kind:'흡수',b:1,value:4}
  assert.equal(sequence(u,[hit]).heal,false)
  assert.equal(sequence(u,[hit,{...drain,b:2}]).heal,false)
  assert.equal(sequence(u,[hit,drain]).heal,true)
})
