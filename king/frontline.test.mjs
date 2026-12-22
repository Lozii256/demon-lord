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

for (const [mode, r] of [['easy',20], ['easy',30], ['normal',20], ['normal',40], ['normal',60]]) {
  test(mode+' '+r+'R: a short weapon closes the gap to an engaged boss without extra reach', () => {
    const s = Object.assign(R.fresh(29,undefined,0,mode), {diceMode:true,r:r-1,phase:'result'})
    assert.ok(R.next(s))
    R.frontline(s)
    s.hand = 0
    s.army = [{...s.army[0],pos:23,abs:10}, {...s.army[1],pos:11,abs:10}]
    const [sword,archer,boss] = formation(s)
    assert.ok(boss.champion && boss.range > sword.range)
    const b = R.start(s,true)
    const skipped = R.resumeBattle(s,false)
    assert.deepEqual([skipped.stats,skipped.win,skipped.time], [b.stats,b.win,b.time])
    const hit = b.events.find(e=>e.kind==='공격' && e.a===sword.id && e.b===boss.id)
    assert.ok(hit, 'the frontliner must attack before dying')
    let previous = sword
    for (const frame of b.frames.slice(0,hit.t+1)) {
      const at = id => frame.units.find(u=>u.id===id)
      const u = at(sword.id), enemy = at(boss.id), rear = at(archer.id)
      assert.ok(u.x < enemy.x)
      assert.ok(Math.hypot(u.x-previous.x,u.y-previous.y) <= sword.speed/20+1e-8)
      assert.deepEqual([rear.x,rear.y], [archer.x,archer.y])
      if (frame.t === hit.t) assert.ok(Math.hypot(u.x-enemy.x,u.y-enemy.y) <= sword.range+.001)
      previous = u
    }
  })
}

test('a normal crowded approach keeps its original wait and central position', () => {
  const s = Object.assign(R.fresh(1,undefined,0,'easy'), {diceMode:true,hand:0})
  R.frontline(s)
  s.army = [{...s.army[0],pos:23,abs:10}]
  s.enemy = [{...s.enemy[0],id:100,k:12,pos:26,pressure:[600,50]}]
  const b = R.start(s,true)
  const hit = b.events.find(e=>e.kind==='공격' && e.a===s.army[0].id)
  assert.equal(hit.t,24)
  const [u,enemy] = b.frames[hit.t].units
  assert.equal(u.x,4.66)
  const distance = Math.hypot(u.x-enemy.x,u.y-enemy.y)
  assert.ok(distance>u.range && distance<=u.range+.12)
})
