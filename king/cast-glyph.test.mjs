import {test} from 'node:test'
import assert from 'node:assert/strict'
import {castGlyph} from './spectacle.mjs'
import {school} from './mastery.mjs'

test('six caster schools have different silhouettes even without color',()=>{
  const paths=new Set()
  for(const [origin,job,family] of [[0,3,'guard'],[1,1,'arrow'],[2,2,'spell'],[3,0,'blood'],[0,1,'blade'],[2,5,'support']]){
    const u=Object.freeze({origin,job})
    const glyph=castGlyph(u)
    assert.equal(glyph.family,family)
    assert.equal(glyph.family,school(u))
    paths.add(glyph.svg.match(/<path d="([^"]+)"/)[1])
    assert(!glyph.svg.includes('undefined'))
    assert(Number.isFinite(glyph.turn))
  }
  assert.equal(paths.size,6)
})
test('foes, bosses, summons and incomplete units keep their previous cue',()=>{
  for(const extra of [{side:1},{champion:true},{owner:1},{job:null},{origin:null}]){
    assert.equal(castGlyph({origin:2,job:5,...extra}),undefined)
  }
  assert.equal(castGlyph(),undefined)
})
test('hybrid jobs signal the skill being cast, independent of training school',()=>{
  const priest={origin:2,job:2}
  assert.equal(castGlyph(priest,'집중 치유').shape,'support')
  assert.equal(castGlyph(priest,'쇠약').shape,'spell')
  assert.equal(castGlyph({origin:1,job:2},'황혼 구체').shape,'spell')
  assert.equal(castGlyph({origin:4,job:2},'방벽').shape,'guard')
})
