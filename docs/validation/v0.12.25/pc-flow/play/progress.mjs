import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const local=p=>fileURLToPath(new URL(p,import.meta.url))
const [a,b]=[process.argv[2]||local('after/3.json'),process.argv[3]||local('progress.json')].map(f=>JSON.parse(readFileSync(f)))
assert.equal(a.sha256,b.sha256)
assert.deepEqual(a.start,b.start)
assert.deepEqual(b.errors,[])
assert.equal(b.seed,3)
assert.equal(b.progress.testStones,28)
assert.deepEqual(b.progress.balances,[28,27,25,22,17,16,13,8,0])
assert.deepEqual(b.progress.nodes,['training1','training2','training3','training4','undying-1','undying-2','undying-3','undying-4'])
assert.equal(b.progress.pact,'undying')
assert.deepEqual(b.checks.map(x=>x[1]),['progress','result','prep','evolution','end'])
assert.equal(b.final.history,b.rounds.length)
assert.ok(b.final.clear||b.final.life===0)
const summarize=r=>({
 nodes:r.progress?.nodes.length??0,
 end:r.final.r,
 clear:r.final.clear,
 stones:r.final.stones,
 lost:r.rounds.filter(w=>!w.win).map(w=>w.r),
 first2:r.rounds.find(w=>w.army.some(a=>a[2]>=2))?.r,
 first3:r.rounds.find(w=>w.army.some(a=>a[2]===3))?.r,
 power:r.actions.filter(a=>a.startsWith('@')),
 levels20:r.rounds[19].army.map(a=>a[4]),
 checks:r.checks.length,
 actions:r.actions.length,
 results:r.rounds.filter(w=>[20,25,28,30,40,48,49,55,60].includes(w.r)).map(w=>[w.r,w.win,w.life,w.t])
})
console.log(JSON.stringify([a,b].map(summarize),null,2))
