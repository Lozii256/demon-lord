import { readFileSync } from 'node:fs'
import { boardSize } from './field.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { trackFeet, sample } from './choreo.mjs'
import cards from './art/portraits.mjs'

test('all four recruitment grades of each family have native-size plates',()=>{
  assert.equal(new Set(cards).size,20)
  for(const url of cards) {
    const png=url.startsWith('file:')?readFileSync(new URL(url)):Buffer.from(url.split(',')[1],'base64')
    assert.ok(png.readUInt32BE(16)>=180)
    assert.equal(png.readUInt32BE(16),png.readUInt32BE(20))
  }
})
test('a stationary or teleported unit does not step, a moving one does',()=>{
  const frames=[0,1,2,3].map(i=>({units:[10,20+6*i,60+180*i].map((px,id)=>({px,py:100,id,x:i,y:0}))}))
  trackFeet(frames)
  for(const f of frames){
    const [still,walking,jump]=f.units
    assert.equal(still.stride,0)
    assert.equal(still.move,0)
    assert.equal(jump.stride,0)
    assert.equal(walking.lift,0)
  }
  assert.ok(frames[3].units[1].stride>0)
})
test('one release clock covers wind-up, impact, recovery, pause and seeking',()=>{
  const cues=[{start:3,release:7,hit:12,end:11,ranged:true,skill:true}]
  assert.equal(sample(cues,5.65).wind,1)
  assert.equal(sample(cues,7).drive,1)
  const shot=sample(cues,7.25)
  assert.equal(sample(cues,8.35).follow,1)
  assert.equal(sample(cues,12).active,false)
  assert.equal(sample(cues,5,true).wind,0)
  assert.deepEqual(sample(cues,7.25),shot)
})

test('mobile recruitment, results and replay use the same board',()=>{
  for(const [clientWidth,clientHeight] of [[0,0],[390,0],[375,620],[1144,714]]) {
    const field={clientWidth,clientHeight,ownerDocument:{documentElement:{classList:{contains:k=>k==='phone'}}}}
    assert.deepEqual(boardSize(field),{width:1144,height:714})
  }
  assert.deepEqual(boardSize({clientWidth:920,clientHeight:560}),{width:920,height:560})
})
