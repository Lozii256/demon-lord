import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as C from '../campaign.mjs'
import { profile } from './march.mjs'
import { squads, themeRate, squadKey } from './squads.mjs'

test('Themed waves preserve enemy budget, opening, regional roles and bosses across all modes', () => {
  const variants = new Map(Object.keys(squads).map(k=>[k,new Set()]))
  for (const mode of ['easy','normal','hard']) for (let seed=1; seed<=36; seed++) {
    const s = R.fresh(seed,null,0,mode)
    let last
    for (let wave=2;wave<=R.limit(s);wave++) {
      const r = profile({...s,r:wave})
      const original = C.encounter({...s,r,seed:seed+(wave-r)*719})
      s.phase='result'
      assert(R.next(s))
      const expected = squadKey(seed,wave)
      if (!expected) {
        assert.deepEqual(s.enemy,R.stage({...s,enemy:original}).enemy)
        continue
      }
      assert(wave>5 && wave%5 !== 0)
      assert.notEqual(expected,last)
      last=expected
      assert.equal(s.enemy.length,original.length)
      assert.deepEqual(s.enemy.map(u=>u.g),original.map(u=>u.g))
      assert.deepEqual(s.enemy.slice(1,3).map(u=>u.k),squads[expected].core)
      assert(s.enemy.every(u=>u.squad===expected && u.pos>=6 && u.pos<=49 && u.pos%10>=6))
      assert.equal(new Set(s.enemy.map(u=>u.pos)).size,s.enemy.length)
      assert.equal(s.enemy.filter(u=>u.k===9).length<=1,true)
      if (R.stageNo(s)>1) assert(s.enemy[0].command && s.enemy.at(-1).order)
      variants.get(expected).add(s.enemy.map(u=>u.k).join(','))
    }
  }
  for(const list of variants.values()) assert(list.size>10)
})
test('Expedition-wide theme probability excludes bosses and preserves the introduction',()=>{
  const totals = new Map()
  for(let r=1;r<=90;r++){
    const rate= r<=5 || r%5===0 ? 0 : r<=10?20:r<=20?40:r<=40?60:75
    assert.equal(themeRate(r),rate)
    const record=totals.get(rate) || [0,0]
    for(let seed=0;seed<500;seed++) {
      record[0]+=Number(!!squadKey(seed,r))
      record[1]++
    }
    totals.set(rate,record)
  }
  for(const [rate,[n,t]] of totals) {
    console.log(rate,n,t,(100*n/t).toFixed(2))
    assert(Math.abs(100*n/t-rate)<2.5)
  }
})
