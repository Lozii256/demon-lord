import {test} from 'node:test'
import assert from 'node:assert/strict'
import {separate} from './health-layout.mjs'

const box=(left,top,width=54,height=8)=>({left,top,right:left+width,bottom:top+height})
test('do not displace isolated bars or change their coordinates',()=>{
 const a=Object.freeze(box(10,20))
 assert.equal(separate(a,[box(68,20)],0,720,3),0)
 assert.equal(separate(a,[box(10,9)],0,720,3),0)
})
test('overlapping allies and enemies fit on screen even at either boundary',()=>{
 for(const top of [0,200,712]){
  const fixed=[]
  for(let i=0;i<12;i++){
   const a=box(425+i%3,top)
   const y=top+separate(a,fixed,0,720,3)
   assert.ok(y>=0 && y+8<=720)
   assert.ok(fixed.every(r=>y>=r.bottom+3 || y+11<=r.top))
   fixed.push(box(a.left,y))
  }
 }
})
test('damage total clears both moving bars and an earlier number',()=>{
 const a=box(26,55,72,30)
 const fixed=[box(12,52),box(70,60),box(15,8,70,36)]
 assert.equal(separate(a,fixed,0,720,6),19)
})
