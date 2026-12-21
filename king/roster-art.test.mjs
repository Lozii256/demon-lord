import { existsSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { dress, branches } from './roster.mjs'
import { skin, pixel } from './pixels.mjs'
import { upgrade, fresh } from './run.mjs'

test('all five families have four distinct grades and seven reachable jobs per grade',()=>{
  const seen = [new Set(), new Set(), new Set(), new Set()]
  for(let origin=0; origin<5; origin++) for(let g=0; g<4; g++){
    const start=dress({origin,g}), middle=branches(start), finals=middle.flatMap(branches)
    assert.equal(middle.length,2)
    assert.equal(finals.length,4)
    for(const u of [start,...middle,...finals]){
      const id=skin(u)
      ;[u.title,id,pixel(id),pixel(id,5)].forEach((v,i)=>seen[i].add(v))
      for(let n=0;n<9;n++) assert.ok(pixel(id,n).startsWith('data:image/png;base64,') || (pixel(id,n).startsWith('file:') && existsSync(new URL(pixel(id,n)))))
    }
  }
  for(const set of seen) assert.equal(set.size,140)
})
test('restore names on old saves without resetting combat or pending rolls',()=>{
  const s=fresh(19)
  const pending=dress({origin:3,g:3,id:-10},5)
  s.offer=[{...pending,title:'legacy'}]
  s.army[0].title='legacy'
  upgrade(s)
  assert.equal(s.army[0].title,dress(s.army[0],s.army[0].job).title)
  assert.equal(s.offer[0].title,'블러드 로드')
  assert.equal(s.offer[0].id,-10)
  assert.equal(s.offer[0].job,5)
})
