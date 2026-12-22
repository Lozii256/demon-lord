// Verify the two evidence files and compare the actual shipped JavaScript, artwork and music.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const [base,final]=process.argv.slice(2)
const hash=x=>createHash('sha256').update(x).digest('hex')
function read(file,version,count){
  const r=JSON.parse(readFileSync(new URL('./'+version+'.json',import.meta.url)))
  const html=readFileSync(file,'utf8')
  assert.equal(r.version,version)
  assert.equal(r.build,hash(html))
  assert.deepEqual(r.errors,[])
  assert.equal(r.tests.length,count)
  assert.equal(r.passed,count)
  for(const t of r.tests){
    assert.ok(t.ok,t.name)
    if(t.afterKey)continue
    assert.equal(t.result.history,1)
    assert.ok(t.reloadUnchanged)
    if(t.waiting)assert.equal(t.waiting.at,t.unassisted.at)
  }
  const [all,map]=html.match(/<script type="importmap">(.*?)<\/script>/)
  const body=html.replace(all,'')
  const css=body.match(/<style>([\s\S]+?)<\/style>/)[1]
  return {r,modules:JSON.parse(map).imports,css:hash(css),outer:hash(body.replace(css,''))}
}
const a=read(base,'base',8),b=read(final,'final',17)
assert.equal(a.outer,b.outer)
assert.deepEqual(Object.keys(a.modules),Object.keys(b.modules))
const changes=Object.keys(b.modules).filter(k=>a.modules[k]!==b.modules[k])
assert.deepEqual(changes,['dl/king/hand-view.mjs','dl/king/ui.mjs'])
const [before,after]=[a.r.tests,b.r.tests]
for(let i=0;i<8;i++){
  assert.deepEqual(before[i].unassisted,after[i].unassisted)
  if(i>=6){
    assert.deepEqual(before[i].afterKey,{dialog:false,hand:0,decision:'break'})
    assert.deepEqual(after[i].afterKey,{dialog:true,hand:100,decision:null})
  }else assert.deepEqual(before[i].result,after[i].result)
}
for(const [source,target] of [[1,8],[2,10],[3,11],[5,15]]){
  assert.deepEqual(before[source].result,after[target].result)
}
assert.equal(after[0].waiting,undefined)
assert.equal(after[8].waiting.at,22)
assert.equal(after[10].waiting.at,467)
assert.equal(after[11].result.win,true)
assert.equal(after[10].result.win,false)
assert.equal(after[4].result.hand,95)
assert.equal(after[15].waiting,undefined)
assert.ok(after[16].actions.includes('!Enter'))
const count=k=>after.filter(row=>row[k]).length
assert.equal(count('goEnabledOnRestore'),5)
assert.equal(count('goPauseResume'),2)
assert.equal(count('pausedBeforeSkip'),7)
console.log(JSON.stringify({base:a.r.build,final:b.r.build,modules:Object.keys(b.modules).length,changes,
  cssChanged:a.css!==b.css,outerAndMusicUnchanged:true,baseChecks:before.length,finalChecks:after.length,
  protectedInputs:2,unchangedLegacyResults:6,matchingAlternativePaths:4,
  goRestored:count('goEnabledOnRestore'),pauseResume:count('goPauseResume'),pausedSkips:count('pausedBeforeSkip'),
  pendingRestores:count('restored'),replays:count('replayUnchanged'),settledReloads:count('reloadUnchanged')},null,2))
