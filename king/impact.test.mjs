import {test} from 'node:test'
import assert from 'node:assert/strict'
import {impactCues} from './impact.mjs'

function target(){
  const classes=new Set(),props=new Map()
  return {classes,props,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},
    style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)}}
}
function event(kind,t=8,value=5){return {kind,t,value,b:7}}

test('shield-only contact does not signal health loss; same tick healing coexists',()=>{
  const view=impactCues(true),el=target()
  for(const k of ['보호막 흡수','회복','흡수'])view.record(event(k),1)
  view.paint(8,el,8,true)
  assert.equal(el.classes.size,0)
  view.paint(7,el,8,true)
  assert.deepEqual([...el.classes],['shieldImpact','mendImpact'])
  view.paint(7,el,14,true)
  assert.equal(el.props.size+el.classes.size,0)
})
test('pause, repeated damage and disposal follow the clock',()=>{
  const view=impactCues(true),el=target()
  view.record(event('피해'),1)
  for(const t of [9,9]){
    view.paint(7,el,t,true)
    assert.equal(el.props.get('--damageImpact'),'0.75')
  }
  view.record(event('피해',10),1)
  view.paint(7,el,10,true)
  assert.equal(el.props.get('--damageImpact'),'1')
  view.paint(7,el,10,false)
  assert.equal(el.props.size+el.classes.size,0)
})
test('disabled effects and zero values do not flash',()=>{
  for(const enabled of [true,false]){
    const view=impactCues(enabled),el=target()
    for(const k of ['피해','보호막 흡수','회복','흡수'])view.record(event(k,8,enabled?0:5),3)
    view.paint(7,el,8,true)
    assert.equal(el.classes.size+el.props.size,0)
  }
})
test('3x playback keeps brief contact visible and expires after skipped frames',()=>{
  const view=impactCues(true),el=target()
  view.record(event('피해'),3)
  view.paint(7,el,13,true)
  assert(el.classes.has('damageImpact'))
  view.paint(7,el,40,true)
  assert.equal(el.classes.size,0)
})
