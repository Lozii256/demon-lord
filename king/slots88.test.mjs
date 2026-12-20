import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { capacityOf, marks, sockets, levelOf, slots, planMarks, applyMarks, normalizeMarks } from './imprint.mjs'
import { fight } from '../battle.mjs'
import { describeStory, answer } from './crossroads.mjs'

test('All 32 traits level independently in 1–5 sockets, including the born socket', () => {
  for (let g = 0; g <= 4; g++)
    for (let id = 0; id < marks.length; id++) {
      const a = { g, lv:3, mark: id, def: 10, max: 100, atk: 100, interval: 1 }
      const ids = Array.from({ length: g + 1 }, (_, i) => (id + i) % marks.length)
      for (const i of ids.slice(1)) Object.assign(a, planMarks(a, i).fields)
      for (const i of ids) {
        for (const level of [2, 3]) {
          const p = planMarks(a, i)
          assert.equal(p.count, level)
          assert.equal(p.removed, undefined)
          Object.assign(a, p.fields)
          normalizeMarks(a)
          assert.deepEqual(slots(a), ids)
          assert.equal(levelOf(a, i), level)
        }
        assert(planMarks(a, i).blocked)
      }
      applyMarks(a)
      assert.deepEqual(
        sockets(a),
        ids.map((id) => ({ id, level: 3 })),
      )
      for (const i of ids) assert.equal(a.traits[marks[i][0]], 3)
      if (!g && !id) {
        assert.equal(a.atk, 148)
        assert.equal(a.incoming, 1.42)
      }
      const next = (id + 6) % marks.length
      const p = planMarks(a, next)
      assert(p.full && !p.changed)
      Object.assign(a,p.fields)
      assert.equal(levelOf(a,next),0)
      assert.deepEqual(slots(a),ids)
      if (g) assert.equal(levelOf(a, id), 3)
    }
})
test('Loading older saves merges repeats once and retains inherited order across levels', () => {
  const a = { g: 4, mark: 2, transfers: [1, 2, 3, 1] }
  normalizeMarks(a)
  assert.deepEqual(sockets(a), [
    { id: 2, level: 2 },
    { id: 1, level: 2 },
    { id: 3, level: 1 },
  ])
  for (const m of [4, 5, 1]) Object.assign(a, planMarks(a, m).fields)
  const b = JSON.parse(JSON.stringify(a))
  normalizeMarks(b)
  assert.deepEqual(b, a)
  assert(planMarks(b, 7).full)
  assert.equal(levelOf(b, 1), 3)
})
test('Training encounter previews the same upgrade it applies', () => {
  const s = {
    phase: 'result',
    army: [{ id: 1, title: '병사', g: 0, mark: 0 }],
    history: [{ story: { type: 1, id: 1, m: 0 } }],
  }
  assert.match(describeStory(s)[5], /광기 Lv.1 → 광기 Lv.2 .*32%/)
  answer(s, 1)
  assert.equal(levelOf(s.army[0], 0), 2)
})
for (const melee of [false, true])
  test(
    'Hard wave 40, eight placements, replay and skip agree: ' + (melee ? 'all melee' : 'original roster'),
    () => {
      const s = JSON.parse(readFileSync(new URL('./corner88.json', import.meta.url)))
      if (melee) {
        const healer = s.army.find((a) => a.id === 10)
        Object.assign(healer, structuredClone(s.army[1]), { id: healer.id, pos: healer.pos })
      }
      const gr = s.army.find((a) => a.id === 9)
      for (const u of s.army) {
        ;[gr.pos, u.pos] = [u.pos, gr.pos]
        const b = fight(s, true)
        assert.deepEqual(b.stats, fight(s).stats)
        assert(b.frames.every((f) => f.units.every((a) => a.x >= 0 && a.x <= 10 && a.y >= 0 && a.y <= 5)))
        for (const a of s.army)
          assert(
            b.events.some((e) => e.kind === '공격' && e.a === a.id),
            a.title + ' ' + gr.pos,
          )
        ;[gr.pos, u.pos] = [u.pos, gr.pos]
      }
    },
  )

test('Star gates only constrain new inscriptions and preserve all historical slots',()=>{
  for(const [g,row] of [[1,1,1],[1,2,2],[1,2,3],[2,3,4],[5,5,5]].entries()){
    for(const [i,n] of row.entries()){
      const u={g,lv:i+1,mark:0}
      assert.equal(capacityOf(u),n)
      for(let j=1;j<n;j++)Object.assign(u,planMarks(u,j).fields)
      assert(planMarks(u,10).full)
      assert.equal(planMarks(u,0).count,2)
    }
  }
  const old={g:2,lv:1,mark:10,transfers:[1,3],markLevels:{1:2}}
  normalizeMarks(old)
  assert.deepEqual(slots(old),[10,1,3])
  assert.equal(capacityOf(old),3)
  assert.equal(planMarks(old,1).count,3)
})

test('Guard shares activate thorns and capped pain once per actual hit',async()=>{
  const {fresh}=await import('./run.mjs')
  const s=fresh(11,{},0,'normal')
  const u=s.army[3]
  Object.assign(u,{mark:15,g:2,transfers:[5,17],markLevels:{15:3}})
  const c=fight(s,true)
  const taken=c.events.filter(e=>e.b===u.id&&e.kind==='피해'&&e.value>0)
  const shared=taken.filter(e=>e.source==='수호')
  assert(shared.length>=5)
  const log=c.stats.find(x=>x.id===u.id)
  assert.equal(log.marks.가시,taken.length)
  assert.equal(log.marks['고통의 축복'],5)
  assert.deepEqual(c.stats,fight(s).stats)
})
