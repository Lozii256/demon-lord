import test from 'node:test'
import assert from 'node:assert/strict'
import { stageBattle } from './motion.mjs'
import { summonBonus, summonChance, relics } from './dice.mjs'
import { relicUrl } from './relic-art.mjs'

test('bonus display is independent of the actual roll threshold',()=>{
  for(const missStreak of [0,1,2,3,4,5]){
    const bonus=10*Math.min(4,missStreak)
    assert.equal(summonBonus({missStreak}),bonus)
    assert.equal(summonChance({missStreak}),40+bonus)
  }
})
test('each relic has a distinct SVG',()=>{
  const urls=Object.keys(relics).map(relicUrl)
  assert.ok(urls.length>=31)
  assert.equal(new Set(urls).size,urls.length)
  assert.ok(urls.every(url=>url.startsWith('data:image/svg+xml,')))
})
for(const width of [920,1144])test('both melee lines overlap at center while archers hold at '+width,()=>{
  const initial=Array.from({length:16},(_,id)=>{
    const side=Number(id>=8),ranged=id%8===0
    return {id,side,k:ranged?1:0,range:ranged?4:1,x:(side?8:2)+.5,y:id%5+.5}
  })
  const frames=Array.from({length:50},(_,i)=>({units:initial.map(u=>({...u,x:u.x+i*.1}))}))
  stageBattle({initial,frames,events:[{a:2,b:9,t:26,kind:'공격'}],rigged:true},{width,height:714},x=>10*x)
  for(const [i,f] of frames.entries()) for (const u of f.units) {
    const first=frames[0].units[u.id]
    if(u.range>1)assert.deepEqual([u.px,u.py],[first.px,first.py])
    else if(i>=26){
      const d=(u.px-width/2)*(u.side?1:-1)
      assert.ok(d>=0 && d<=29)
    }
  }
})