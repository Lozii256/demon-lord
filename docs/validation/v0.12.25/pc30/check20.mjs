// 20R 전열 네 자리와 첫 권능만 변경한다. 실플레이의 1개 편성을 포함한 24 × 4 조건이다.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import * as R from '../../../../king/run.mjs'
import {choose} from '../../../../king/hand.mjs'
const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url)))
const ref = load('contact20.json')
const input = readFileSync(join(process.argv[2], 'prep20.json'))
assert.equal(createHash('sha256').update(input).digest('hex'), ref.hashes.prep20)
const slots = ref.permutationSummary.formationSlots
const held = load('contact20-hold.json')
const rows = []
for (const {order,original,win} of ref.arrangements) {
  for (const key of ['break','guard','rage','hold']) {
    const {s} = JSON.parse(input)
    order.forEach((id,i) => {
      if (R.get(s,id).pos !== slots[i]) assert.ok(R.move(s,id,slots[i]))
    })
    assert.deepEqual(order.map(id => R.get(s,id).pos), slots)
    const {crisis} = R.start(s,true)
    assert.equal(crisis.at,ref.used.window.at)
    assert.ok(choose(s,crisis,key))
    const b = R.resumeBattle(s,true), skip = R.resumeBattle(s,false)
    assert.deepEqual([b.win,b.time,b.stats],[skip.win,skip.time,skip.stats])
    if (key==='break') assert.equal(b.win,win)
    if (key==='hold') assert.equal(b.win,held.rows.find(row=>row.order.join()===order.join()).holdWin)
    const live = b.frames.at(-1).units.filter(u=>u.hp>0)
    const basic = [1,4,5].map(id => b.events.filter(e=>e.kind==='공격' && e.a===id).length)
    rows.push({key,order,original,win:b.win,seconds:b.time,alive:live.filter(u=>!u.side).length,
      bossHP:live.find(u=>u.side)?.hp??0,basic})
  }
}
const summary = {}
for (const key of new Set(rows.map(v=>v.key))) {
  const group = rows.filter(v=>v.key===key)
  assert.equal(new Set(group.map(v=>v.order.join())).size,24)
  assert.equal(group.filter(v=>v.original).length,1)
  summary[key]={original:group.find(v=>v.original),wins:group.filter(v=>v.win).length,
    noBasic:group.filter(v=>v.basic.every(n=>n===0)).length,
    oneOrMoreIdle:group.filter(v=>v.basic.includes(0)).length}
}
console.log(JSON.stringify({slots,summary,rows},null,2))
