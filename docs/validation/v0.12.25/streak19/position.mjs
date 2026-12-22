// Root of the checkout, Node 24. Compare layouts on identical prepared states.
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const url=x=>pathToFileURL(x)
const E=await import(url('tools/balance-search/front-focus/engine.mjs'))
const {R,formation}=await import(url('tools/balance-search/ranged3/engine.mjs'))
const {counters}=await import(url('tools/balance-search/ranged18/engine.mjs'))
E.plan.fixedRounds=[17,18,19]
const layout={
 old:[13,33,2,42,21,0,40,10],
 back3:[21,1,41,10,30,0,40,20],
 back3in:[21,11,31,0,40,10,30,20],
 back4:[11,31,1,41,20,0,40,10],
 back5:[21,11,31,1,41,20,0,40],
 back5edge:[11,31,1,41,21,0,40,20],
 back5side:[1,41,11,31,21,10,30,20],
 middle5:[22,12,32,2,42,1,41,21],
 high5:[23,13,33,3,43,12,32,22],
 high3:[23,3,43,12,32,2,42,22],
 deep3:[23,3,43,11,31,0,40,20],
 flank2:[3,43,12,32,21,0,40,20],
 mid2:[12,32,1,41,21,0,40,10],
 upper:[11,1,21,10,0,20,30,31],
 lower:[31,41,21,30,40,20,10,11],
 compact:[12,22,32,11,31,21,10,30],
 upperblock:[12,2,11,1,10,0,13,3],
 lowerblock:[32,42,31,41,30,40,33,43],
 upperhook:[3,12,2,11,1,0,10,20],
 lowerhook:[43,32,42,31,41,40,30,20],
 center:[22,11,31,1,41,0,40,20],
 side4:[12,32,2,42,10,30,0,40],
 split:[2,42,1,41,11,31,10,30],
 oldback:[11,31,1,41,21,0,40,10]
}
function trial(pre,target){
 const s=structuredClone(pre)
 const ids=layout.old.map(p=>s.army.find(a=>a.pos===p).id)
 for(let j=0;j<8;j++)if(R.get(s,ids[j]).pos!==target[j])assert.ok(R.move(s,ids[j],target[j]))
 assert.deepEqual(ids.map(id=>R.get(s,id).pos),target)
 const v=E.replay(s,'L')
 return v.slice(0,12)
}
const [slot=0,n=1]=process.argv.slice(2).map(Number)
assert.ok(slot>=0&&slot<n)
for(let seed=81001;seed<=81024;seed++){
 if((seed-81001)%n!==slot)continue
 for(const id of ['04400.2','02600.3','06200.2']){
  const states=new Map()
  const {row}=E.route(seed,id.slice(0,5),'L',{states,quota:+id.at(-1)})
  const waves=[]
  for(const [r,pre] of states){
   const w=row.w[r-17]
   assert.equal(w[0],r)
   assert.ok(E.eligible(pre,formation(pre)))
   const results=Object.fromEntries(Object.entries(layout).map(([key,pos])=>[key,trial(pre,pos)]))
   assert.deepEqual(results.old,[2,3,5,6,7,8,9,10,12,13,14,15].map(i=>w[i]))
   waves.push({r,actual:w[1],hp:w[4],results})
  }
  assert.equal(counters.used,0)
  console.log(JSON.stringify({id,seed,last:row.r,waves}))
 }
}
