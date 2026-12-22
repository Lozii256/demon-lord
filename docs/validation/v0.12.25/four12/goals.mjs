// REQ-123. Run from repository root: node docs/validation/v0.12.25/four12/goals.mjs > goals.jsonl
// Optional partitions: pass zero-based lane index and lane count. Merge in target list order, then ascending seed.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {runBuild}=await import(pathToFileURL(resolve('tools/composition-audit.mjs')))
const lane=Number(process.argv[2]??0),lanes=Number(process.argv[3]??1)
assert.ok(Number.isInteger(lane)&&Number.isInteger(lanes)&&lane>=0&&lane<lanes)
// Counts in king/roster.mjs order: skeleton, dark elf, priest, vampire, demon.
for(const id of ['24200','22400','04202','02402','04220','02420']){
 const goal=Array.from(id,Number)
 const build={id,goal}
 for(const first of [1,71001])for(let seed=first+lane;seed<first+100;seed+=lanes){
  const x=runBuild(seed,build)
  assert.equal(x.policy,'expert')
  assert.equal(x.mode,'normal')
  assert.equal(x.pact,null)
  assert.deepEqual(x.nodes,[])
  assert.equal(x.waves.length,x.r)
  assert.equal(x.goal,id)
  assert.equal(x.waves.at(-1).actual,x.composition.join(''))
  assert.equal(x.win,x.r===60&&x.waves.at(-1).win)
  const last=x.waves.at(-1)
  const waves=x.waves.slice(16,20).map(w=>{
   const {r,win,before,handAction,actual,exact,front,frontDown,down,firstDown,stars3,hp,damage,heal,taken,handDamage}=w
   assert.equal(exact,actual===id)
   return {r,win,before,handAction,actual,exact,front,frontDown,down,firstDown,stars3,hp,damage,heal,taken,handDamage}
  })
  const {r,win,life,spent,reversed,swaps,losses}=x
  console.log(JSON.stringify({id,seed,r,win,life,spent,reversed,swaps,losses,reached20:r>=20,
   firstExact:x.waves.find(w=>w.exact)?.r??null,actual:last.actual,exact:last.exact,front:last.front,waves}))
 }
}
