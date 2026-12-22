// node 경로/contact20-hold.mjs 사본폴더 > contact20-hold.json
// contact20.json과 같은 24개 전열 배치. 첫 선택에서 파멸 대신 아끼기를 사용한다.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const R=await import(pathToFileURL('king/run.mjs'))
const {choose}=await import(pathToFileURL('king/hand.mjs'))
const base=JSON.parse(readFileSync(new URL('./contact20.json',import.meta.url)))
const file=readFileSync(join(process.argv[2]??'../pc30/run','prep20.json'))
assert.equal(createHash('sha256').update(file).digest('hex'),base.hashes.prep20)
const {s:source}=JSON.parse(file)
const slots=base.permutationSummary.formationSlots
const rows=base.arrangements.map(({order,original,zeroShort,nonHandByID1457,win})=>{
  const s=structuredClone(source)
  order.forEach((id,i)=>{if(R.get(s,id).pos!==slots[i])assert.ok(R.move(s,id,slots[i]))})
  assert.deepEqual(order.map(id=>R.get(s,id).pos),slots)
  const first=R.start(s,true)
  assert.equal(first.crisis.at,base.used.window.at)
  assert.ok(choose(s,first.crisis,'hold'))
  const b=R.resumeBattle(s,false)
  assert.deepEqual([first.win,first.time,first.stats],[b.win,b.time,b.stats])
  const damage=[1,4,5,7].map(id=>b.stats.find(x=>x.id===id).damage)
  const bossHP=first.frames.at(-1).units.find(u=>u.id===120)?.hp??0
  const n=damage.slice(0,3).filter(x=>x===0).length
  if(original)assert.deepEqual([b.win,b.time,bossHP],[base.held.win,base.held.seconds,base.held.remainingBossHP])
  return {order,original,breakWin:win,breakNonHandByID1457:nonHandByID1457,breakZero:zeroShort,
    holdWin:b.win,holdSeconds:b.time,holdBossHP:bossHP,holdDamageByID1457:damage,holdZero:n}
})
assert.equal(new Set(rows.map(r=>r.order.join(','))).size,24)
const summary={slots,holdWins:rows.filter(x=>x.holdWin).length,holdAllThreeZero:rows.filter(x=>x.holdZero===3).length,
  holdWinsByGuardianPosition:slots.map((pos,i)=>({pos,wins:rows.filter(x=>x.order[i]===4&&x.holdWin).length,n:6}))}
console.log(JSON.stringify({seed:source.seed,r:source.r,summary,rows},null,2))
