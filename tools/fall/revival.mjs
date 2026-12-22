import {runBuild,builds} from '../composition-audit.mjs'
import * as R from '../../king/run.mjs'
import assert from 'node:assert/strict'
let checked=false
runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],state=>{
  if(state.r!==14)return
  const s=structuredClone(state)
  const unit=s.army.find(u=>u.id===2)
  // Controlled engine fixture only. Exercise the revival branch on the front line.
  Object.assign(unit,{origin:4,g:4,lv:1})
  const clip=R.start(s,true)
  const events=clip.events.filter(e=>e.b===unit.id && ['부활','사망'].includes(e.kind))
  console.log(JSON.stringify(events))
  assert.equal(events[0]?.kind,'부활')
  assert(!events.some(e=>e.kind==='사망' && e.t===events[0].t))
  checked=true
})
assert(checked)
