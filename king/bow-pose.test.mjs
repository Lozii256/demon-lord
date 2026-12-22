import test from 'node:test'
import assert from 'node:assert/strict'
import {sample} from './choreo.mjs'
import {bowPose} from './puppet.mjs'

const cues=[{start:1,release:5,end:9,target:2}]
function pose(t) {
  const s=sample(cues,t)
  return bowPose({...s,aim:.24},Math.min(1,s.wind+s.drive+s.follow*.67))
}
test('full draw is maintained until the recorded release tick',()=>{
  for(const t of [3.65,4,4.5,4.99]){
    const p=pose(t)
    assert.equal(p.hand-p.grip,19)
    assert.equal(p.bend,9)
    assert.equal(p.angle,.24)
  }
  const shot=pose(5)
  assert.equal(shot.hand-shot.grip,4)
  assert.equal(shot.angle,.24)
  assert.equal(shot.bend,4)
  assert(pose(6.35).angle<shot.angle)
})
test('seeking and skipping to recovery never re-nock the arrow',()=>{
  const before=pose(4.9)
  for(const t of [5,5.2,6,7,8.9])assert.equal(pose(t).tension,0)
  assert.deepEqual(pose(4.9),before)
})
