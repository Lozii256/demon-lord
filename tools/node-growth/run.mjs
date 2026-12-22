import {runBuild,builds} from '../composition-audit.mjs'
import assert from 'node:assert/strict'
const nodes=['training1','training2','training3','training4','undying-1','undying-2','undying-3','undying-4']
for(const seed of process.argv.slice(2).map(Number)){
 for(const id of ['four12','four02','mix4'])for(const n of [0,2,4,8]){
  const {waves,...r}=runBuild(seed,builds.find(x=>x.id===id),nodes.slice(0,n))
  assert.equal(r.nodes.length,n)
  console.log(JSON.stringify({...r,first3:waves.find(x=>x.stars3)?.r??null,firstSpec:waves.find(x=>x.rank)?.r??null,firstGoal:waves.find(x=>x.exact)?.r??null,at18:waves[17]?.jobs,atEnd:waves.at(-1).jobs,stars:waves.map(x=>x.stars3),ranks:waves.map(x=>x.rank)}))
 }
}
