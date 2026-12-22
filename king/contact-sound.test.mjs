import {test} from 'node:test'
import assert from 'node:assert/strict'
import {contactSound} from './contact-sound.mjs'
import {mixer} from './sound.mjs'

const units=new Map([[1,{k:0}],[2,{k:8}],[3,{k:1}]])
const hit={kind:'피해',source:'평타',a:1,value:10}
const shield={kind:'보호막 흡수',value:7}
const heavy={...hit,a:2}, crit={...hit,critical:true}
const resolve=(...events)=>contactSound([[],events],units,0,1,1)

test('no contact from attack starts, periodic damage, rescue, misses or zero values',()=>{
  for(const e of [{kind:'공격'}, {...crit,kind:'회복'}, {...hit,value:0}, {...shield,value:0},
    ...['화상','출혈','중독'].map(source=>({...hit,source}))])assert.equal(resolve(e),undefined)
})
test('one resolved contact per frame, including minor ranged hits and shield-only blocks',()=>{
  assert.equal(resolve({...hit,a:3,value:1}),'contactHit')
  assert.equal(resolve(shield),'contactBlock')
  assert.equal(resolve(shield,hit),'contactHit')
  assert.equal(resolve(heavy,hit,shield),'contactHeavy')
  for(const frame of [[shield,heavy,crit],[crit,heavy,shield]])assert.equal(resolve(...frame),'contactCrit')
})
test('pause, seek, end padding and expired events never replay contacts',()=>{
  const log=[[],[hit],[],[],[],[],[],[]]
  for(const [prev,now] of [[1,1],[1,5],[7,12],[0,5]])assert.equal(contactSound(log,units,prev,now,1),undefined)
  assert.equal(contactSound(log,units,0,5,3),'contactHit')
  assert.equal(contactSound(log,units,0,8,3),undefined)
})
test('a launch does not mute contact and a critical can cut through a normal hit',()=>{
  const starts=[]
  const param=()=>({setValueAtTime(v){this.value=v},exponentialRampToValueAtTime(){}})
  const node=()=>({connect(dest){return dest},frequency:param(),gain:param(),threshold:{},ratio:{},attack:{},
    start(t){if(this.type==='triangle')starts.push([t,this.frequency.value])},stop(){}})
  const ctx={currentTime:0,createGain:node,createOscillator:node,createDynamicsCompressor:node,createBiquadFilter:node,
    createBufferSource:node,createBuffer:()=>({getChannelData:()=>[]})}
  const play=mixer(ctx)
  play('bow')
  play('contactHit')
  play('contactHeavy')
  play('contactCrit')
  play('contactCrit')
  ctx.currentTime=.08
  play('contactBlock')
  assert.deepEqual(starts,[[0,290],[0,465],[.08,925]])
})
