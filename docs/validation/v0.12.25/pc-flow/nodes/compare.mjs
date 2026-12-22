import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [base,final]=process.argv.slice(2).map(f=>JSON.parse(readFileSync(f,'utf8')))
assert.equal(base.mode,'base')
assert.equal(final.mode,'final')
assert.equal(base.seed,final.seed)
assert.equal(base.browser,final.browser)
assert.notEqual(base.build,final.build)
for(const report of [base,final]){
 assert.equal(report.cases.length,3)
 assert.deepEqual(report.errors,[])
}
const summary={focusBefore:0,focusAfter:0,closedBefore:0,closedAfter:0,previews:0,matchingLedgers:0,swallowed:0,baseSpent:0,scroll:[]}
for(const [i,b] of base.cases.entries()){
 const f=final.cases[i]
 assert.deepEqual([b.width,b.height],[f.width,f.height])
 assert.deepEqual(b.ledger,f.ledger)
 assert.equal(f.ledger.at(-1).nodes.length,9)
 assert.equal(f.ledger.at(-1).stones,10)
 assert.equal(f.ledger.at(-1).rate,20)
 summary.matchingLedgers+=f.ledger.length
 assert.deepEqual(f.modified.map(r=>r.key),['Control+Space','Control+Enter'])
 for(const [idx,t] of f.modified.entries()){
  const prior=b.modified[idx]
  assert.equal(prior.key,t.key)
  assert.equal(prior.after.stones,t.key==='Control+Space'?29:30)
  assert.deepEqual(prior.after.nodes,t.key==='Control+Space'?['training1']:[])
  assert.equal(t.after.stones,30)
  assert.deepEqual(t.after.nodes,[])
  summary.swallowed++
  summary.baseSpent+=30-prior.after.stones
 }
 assert.deepEqual(b.checks,f.checks)
 assert.equal(f.checks.length,5)
 assert.equal(b.focus.length,15)
 assert.equal(f.focus.length,15)
 assert.equal(f.previews.length,8)
 assert.equal(f.status.total0,true)
 assert.equal(f.status.total9,true)
 assert.match(f.status.inactive,/조건 미충족/)
 assert.match(f.status.trainingLegend,/전투 종료 후/)
 summary.previews+=f.previews.length
 summary.focusBefore+=b.focus.filter(([,v])=>v==='closeNodes').length
 summary.focusAfter+=f.focus.filter(([,v])=>v==='closeNodes').length
 summary.closedBefore+=Number(!b.afterPactEnter)
 summary.closedAfter+=Number(!f.afterPactEnter)
 if(f.scrolled)summary.scroll.push([f.width,f.height,f.scrolled])
}
assert.equal(summary.focusBefore,45)
assert.equal(summary.focusAfter,0)
assert.equal(summary.closedBefore,3)
assert.equal(summary.closedAfter,0)
console.log(JSON.stringify(summary,null,2))
