import {test} from 'node:test'
import assert from 'node:assert/strict'
import {impactCues, foeExit} from './impact.mjs'

function target(){
  const classes=new Set(),props=new Map()
  return {classes,props,classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)},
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
test('rescue healing, absorbed and zero damage never trigger critical damage feedback',()=>{
  for(const kind of ['회복','흡수','보호막 흡수','피해']){
    const view=impactCues(true),el=target()
    view.record({...event(kind,8,kind==='피해'?0:7),critical:true},1)
    view.paint(7,el,8,true)
    assert(!el.classes.has('criticalImpact'))
  }
})
test('critical accent expires independently of ordinary hits and respects FX settings',()=>{
  for(const enabled of [true,false])for(const speed of [1,3]){
    const view=impactCues(enabled),el=target()
    view.record({...event('피해'),critical:true},speed)
    view.record(event('피해'),speed)
    view.paint(7,el,8,true)
    assert.equal(el.classes.has('criticalImpact'),enabled)
    assert.equal(el.classes.has('damageImpact'),enabled)
    const end=8+Math.ceil(6*Math.sqrt(speed))
    view.record(event('피해',end),speed)
    view.paint(7,el,end,true)
    assert(!el.classes.has('criticalImpact'))
    assert.equal(el.classes.has('damageImpact'),enabled)
    view.paint(7,el,end,false)
    assert.equal(el.classes.size+el.props.size,0)
  }
})
test('enemy defeat follows playback ticks and clears after skip or disposal',()=>{
  const el=target()
  for(const age of [-1,0,3,3,7,8,0,14]){
    foeExit(el,age,true)
    assert.equal(el.classes.has('foeFall'),age>=0 && age<8)
    assert.equal(el.props.get('--fall'),age>=0 && age<8 ? String(age/8) : undefined)
  }
  foeExit(el,1,true)
  foeExit(el,2,false)
  assert.equal(el.classes.size+el.props.size,0)
})
test('disabled feedback never produces defeat particles',()=>{
  const el=target()
  for(let age=0;age<9;age++)foeExit(el,age,false)
  assert.equal(el.classes.size+el.props.size,0)
})
