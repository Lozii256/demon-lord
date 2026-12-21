import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {formation} from '../battle.mjs'
for(const mode of ['easy','normal'])test(mode+' first wave meets in the middle with stationary shooters',()=>{
 const s=Object.assign(R.fresh(1,undefined,0,mode),{diceMode:true})
 const base=structuredClone(s.enemy)
 R.frontline(s)
 const army=structuredClone(s.enemy)
 R.frontline(s)
 assert.deepEqual(s.enemy,army)
 if(mode==='easy')assert.deepEqual(army,base)
 else assert.equal(army.length,5)
 const initial=formation(s)
 const b=R.start(s,true)
 const units=b.frames.flatMap(x=>x.units)
 for(const u of initial.filter(a=>a.range>=2))assert(units.filter(a=>a.id===u.id).every(a=>a.x===u.x&&a.y===u.y))
 for(const side of [0,1])assert(units.some(a=>a.side===side&&Math.abs(a.x-5)<.6))
})
