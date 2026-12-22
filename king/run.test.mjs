import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as C from '../campaign.mjs'
import { formation, fight } from '../battle.mjs'
import { branches, dress, role, myth } from './roster.mjs'
import { simulate } from './simulate.mjs'
import { deployment } from './deployment.mjs'
const make = (id, o, g, el = 2) => dress(C.undead(id, o, g, el, id === 1 ? 23 : 13))
import { rates, result, kinship, MISS, ITEM } from './gate.mjs'
test('Single summon is paid once, persists and can only be spent once', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = R.fresh(seed)
    assert.equal(s.army.length, 4)
    assert(R.draw(s))
    assert.equal(s.mp, 12)
    if (!s.offer) {
      assert.equal(s.misses + s.itemDraws, 1)
      assert.equal(s.gate, 0)
      continue
    }
    const copy = structuredClone(s)
    assert.equal(s.offer.length, 1)
    assert(!R.draw(s))
    assert.deepEqual(copy, s)
    assert(R.recruit(structuredClone(s), 0))
    assert(R.setLock(s, 1))
    assert(!R.replace(s, 0, 1, 0))
    assert(R.replace(s, 0, 2, 0))
    if (copy.twin) {
      assert.deepEqual(s.offer,[copy.twin])
      assert.equal(s.mp,12)
      assert(!R.draw(s))
      assert(R.dismissOffer(s))
    }
    assert(!s.offer)
    assert.equal(s.army.length, 4)
    assert(R.feed(copy, 2, -10))
    assert(!R.feed(copy, 2, -10))
  }
})
test('Each gate matches its absolute odds, peak always expires, overload cannot loop', () => {
  for (const row of rates) {
    const hist = row.map(() => 0)
    for (let i = 0; i < 10000; i++) hist[result(row, i) - MISS]++
    assert.deepEqual(hist, row)
    assert.equal(hist[ITEM - MISS], 200)
  }
  for (const mode of ['safe', 'deep']) {
    let fail = 0
    for (let seed = 1; seed < 300; seed++) {
      const s = R.fresh(seed)
      s.gate = 3
      assert(!R.draw(s))
      assert.equal(s.mp, 15)
      assert(R.draw(s, mode))
      assert.equal(s.gate, 4)
      if (!s.offer) fail++
      else {
        assert.equal(s.offer[0].g >= 2, mode === 'deep')
        R.dismissOffer(s)
        if (s.offer) {assert.equal(s.offer[0].id,-11);assert(R.dismissOffer(s))}
      }
      assert(!R.draw(s, 'deep'))
      s.gate = 5
      assert(R.draw(s))
      assert.equal(s.gate, 5)
    }
    assert(fail > 0 && fail < 299)
  }
})
test('All 149 forms and 144 names, two-stage overflow, no changes to origin, grade or element', () => {
  const forms = new Set(),
    names = new Set(),
    identities = new Set()
  for (let g = 0; g < 5; g++)
    for (const o of g === 4 ? myth : [0, 1, 2, 3, 4]) {
      for (const a of g === 4 ? [0] : [0, 1])
        for (const b of g === 4 ? [0] : [0, 1]) {
          const s = R.fresh(236)
          s.army = [make(1, o, g), { ...make(2, 0, 4), abs: 65 }]
          const remember = () => {
            const u = s.army[0]
            assert.equal(u.el, 2)
            assert.equal(u.g, g)
            assert.equal(u.origin, o)
            assert(role(u))
            names.add(u.title)
            forms.add(u.title + '-' + u.lv)
            identities.add([u.origin, u.g, u.job].join(':'))
            const x = fight(s, true)
            assert.equal(x.win, fight(s).win)
            assert(x.stats.every((v) => Number.isFinite(v.damage)))
          }
          remember()
          assert(R.feed(s, 1, 2))
          const lv = s.army[0].abs
          assert.equal(s.pending, 1)
          assert(!R.start(s))
          assert(!R.draw(s))
          assert.equal(branches(s.army[0]).length, g === 4 ? 1 : 2)
          assert(R.evolve(s, a))
          assert.equal(s.army[0].job, g === 4 ? 1 : a + 1)
          remember()
          assert.equal(s.pending, 1)
          assert(R.evolve(s, b))
          assert.equal(s.army[0].job, g === 4 ? 3 : (a + 1) * 2 + 1 + b)
          remember()
          assert.equal(s.army[0].lv, 3)
          assert.equal(s.army[0].abs, lv)
          assert(!s.pending)
          assert(!R.evolve(s, 0))
        }
    }
  // ROSTER_01219: 5 families × 4 grades × 7 jobs = 140 non-mythic
  // forms with distinct names; 3 mythic units have 3 forms each and 4
  // distinct names in total (Morkan's awakened form has a new title).
  assert.equal(identities.size, 149)
  assert.equal(forms.size, 149)
  assert.equal(names.size, 144)
})
test('Locked soldiers, deployment and immediate battlefield buffs without any consumables', () => {
  const s = R.fresh(101)
  s.army = [dress({ ...make(1, 0, 3), abs: 36 }, 3), make(2, 4, 1)]
  s.mp = 100
  assert.equal(R.use, undefined)
  assert.equal(R.buy, undefined)
  R.setLock(s, 1)
  assert(!R.feed(s, 2, 1))
  R.setLock(s, 1)
  const before = formation(s)[0]
  assert(R.equip(s, 0))
  assert(!R.equip(s, 0))
  assert(R.equip(s, 1))
  const after = formation(s)[0]
  assert.equal(after.atk, before.atk)
  assert.equal(after.def, before.def)
  assert(!R.move(s, 1, -1))
  assert(R.move(s, 1, 13))
  assert.equal(s.army[1].pos, 23)
  const b = R.start(s, false)
  assert(!R.equip(s, 2))
  assert(R.settle(s, b))
  assert(!R.settle(s, b))
  assert.deepEqual(s.fieldBuffs, s.shop.slice(0, 2))
  assert(R.next(s))
})
test('60 waves, independent saves and deterministic full run', () => {
  const s = simulate(1020, 'focus')
  assert.deepEqual(s, simulate(1020, 'focus'))
  assert.equal(s.phase, 'end')
  assert.equal(s.r, s.history.length)
  assert(s.r <= R.limit(s))
  assert(!R.next(s))
  assert(!R.draw(s))
  if (s.r < R.limit(s)) assert.equal(s.history.at(-1).win, false)
  // v0.9.12 changes the arrival timing of MP; the same old seed still
  // reaches and beats 60 without rare top grades when using visible advice.
  const cleared = simulate(7001, "summon", 8, run=>{
    if(run.r%5!==0)return
    const rec=deployment(run)?.suggestion
    if(rec)assert(R.move(run,rec.id,rec.to))
  }, "normal", true, 0)
  assert.equal(cleared.r, 60)
  assert(cleared.history[59].win)
  assert.equal(cleared.found[3]+cleared.found[4],0)
  assert(!R.next(cleared))
  assert.equal(s.level, 8)
  assert.equal(s.army.length, 4)
  const newRun = R.fresh(88, s)
  assert.equal(newRun.r, 1)
  assert.deepEqual(newRun.seen, s.seen)
})

import { kit, skillText } from './tactics.mjs'
test('No wave or boss increases deployment capacity, including after losses', () => {
  const s = R.fresh(22)
  for (let n = 1; n <= 20; n++) {
    assert.equal(s.level, 8)
    while (R.free(s)) {
      if(s.offer){assert(R.recruit(s,0));continue}
      s.mp += 3
      assert(R.draw(s,s.gate===3?'safe':undefined))
      if (!s.offer) continue
      assert(R.recruit(s, 0))
    }
    assert.equal(new Set(s.army.map((a) => a.pos)).size, s.level)
    s.phase = 'battle'
    assert(R.settle(s, { r: n, win: n !== 4, kills: [], stats: [] }))
    assert.equal(s.choices, undefined)
    resolveRewards(s)
    R.next(s)
  }
  assert.equal(s.life, 2)
})
test('Stone purchases persist, cannot spend twice or pay in MP, with no base HP or MP bonus', () => {
  let s = R.fresh(32)
  for (const i of [0, 1, 2, 3]) {
    s.stones = R.trainingNodes[i].cost - 1
    assert(!R.learn(s, i))
    const mp = s.mp
    s.phase = 'battle'
    s.r = 5
    const report = { r: 5, win: true, kills: [], stats: [] }
    assert(R.settle(s, report))
    assert(!R.settle(s, report))
    assert.equal(s.stones, R.trainingNodes[i].cost)
    assert(R.learn(s, i))
    assert.equal(s.level, 8)
    s.r = 5
    s.phase = 'battle'
    assert(R.settle(s, { r: 5, win: false, kills: [], stats: [] }))
    assert.equal(s.stones, 0)
    assert(!R.learn(s, i))
    assert.equal(s.mp, mp + 15)
    assert.equal(s.stones, 0)
    s = R.fresh(13, JSON.parse(JSON.stringify(s)))
  }
  assert.equal(s.mp, 15)
  assert(!('gold' in s))
  s.army = [make(1, 0, 0)]
  assert.equal(formation(s)[0].max, formation({ ...s, nodes: [] })[0].max)
  assert.equal(s.level, 8)
  assert.equal(s.stones, 0)
})
test('Pact unlocks leave every seeded draw, item and imprint unchanged', () => {
  const base = R.fresh(54)
  const full = R.fresh(54, { nodes: R.allNodes.slice(10).map((n) => n.id) })
  base.mp = full.mp = 6000
  assert.equal(base.level, 8)
  assert.equal(full.level, 8)
  for (let i = 0; i < 2000; i++) {
    base.gate = full.gate = i % 6
    const mode = i % 6 !== 3 ? undefined : i % 12 === 3 ? 'safe' : 'deep'
    assert(R.draw(base, mode) && R.draw(full, mode))
    assert.deepEqual(base.offer, full.offer)
    assert.equal(base.lastItem, full.lastItem)
    while (base.offer) {
      R.dismissOffer(base)
      R.dismissOffer(full)
    }
  }
  assert.deepEqual(base.found, full.found)
  assert.deepEqual(base.artifacts, full.artifacts)
  assert.equal(base.mp, full.mp)
})
test('Legacy slot purchases convert once without deleting soldiers or saved offers',()=>{
  const s=R.fresh(56)
  while(R.free(s)){
    s.offer=[make(-10,1,0)]
    assert(R.recruit(s,0))
  }
  s.offer=[make(-10,0,0)]
  assert(!R.recruit(s,0))
  const copy=structuredClone([s.army,s.offer])
  delete s.stoneScale
  s.stones=26
  s.nodes=['slot1','slot2','slot3','slot4','ink','training1']
  R.upgrade(s)
  assert.equal(s.level,8)
  assert.equal(s.stones,23)
  assert.deepEqual(s.nodes,['training1','ink'])
  R.upgrade(s)
  assert.equal(s.stones,23)
  assert.deepEqual([s.army,s.offer],copy)
  assert.equal(R.fresh(11,s).level,8)
  R.dismissOffer(s)
  assert(R.feed(s,1,6))
  assert(R.free(s))
  assert.equal(s.level,8)
})
test('All cards and combat actors use the same active and passive skills', () => {
  for (let g = 0; g <= 4; g++)
    for (let o of g === 4 ? myth : [0, 1, 2, 3, 4])
      for (let job of g === 4 ? [0, 1, 3] : [0, 1, 2, 3, 4, 5, 6]) {
        const u = dress(make(1, o, g), job),
          s = R.fresh(431)
        s.army = [u]
        const names = skillText(u)
        assert.equal(names.filter((n) => n.startsWith('패시브')).length, +(g >= 3))
        assert.equal(names.filter((n) => !n.startsWith('패시브')).length, [[1,2,2],[1,2,2],[1,2,3],[1,2,3],[2,3,4]][g][u.lv-1])
        assert.deepEqual(formation(s)[0].kit, kit(u))
        assert.equal(new Set(kit(u)).size, kit(u).length)
      }
})
test('Tank intercepts, vampire stays near the line, sniper fires from range, brawler spins into a crowd', () => {
  const s = R.fresh(431)
  s.army = [
    dress(make(1, 4, 2), 5),
    dress(make(2, 3, 3), 3),
    dress({ ...make(3, 1, 2), pos: 21 }, 3),
    dress({ ...make(4, 4, 2), pos: 33 }, 3),
  ]
  s.enemy = [16, 26, 36].map((pos, i) => ({ id: 100 + i, k: 0, g: 0, lv: 1, pos, pressure: [450, 225] }))
  const b = fight(s, true)
  const by = (id, kind) => b.events.find((e) => e.a === id && e.kind === kind)
  assert(!by(2, '그림자 도약'))
  assert(by(3, '조준').t < by(3, '정밀 저격').t)
  assert(by(4, '휠윈드'))
  assert(b.events.some((e) => e.kind === '피해' && e.b === 1))
  for (const f of b.frames.slice(1, 25)) {
    const [tank, vamp, archer] = f.units
    assert(vamp.x <= tank.x + 0.5)
    assert(archer.x < tank.x)
  }
  assert.deepEqual(b.stats, fight(s, false).stats)
})

test('No gold, 210 MP through R19, no kill income, exactly 70 draws, 3 MP consolation and gate loss', () => {
  const s = R.fresh(1)
  assert.equal(s.mp, 15)
  assert(!('gold' in s))
  assert.equal(s.bag, undefined)
  const t = R.fresh(2)
  for (let r = 1; r <= 19; r++) {
    t.phase = 'battle'
    const lose = structuredClone(t)
    const result = { r, win: true, kills: t.enemy.map((u) => u.id), stats: [] }
    assert(R.settle(t, result))
    assert.equal(t.history.at(-1).mp, r === 10 ? 21 : r % 5 === 0 ? 15 : 9)
    assert(R.settle(lose, { ...result, win: false }))
    assert.equal(lose.history.at(-1).mp, r % 5 ? 3 : 0)
    assert.equal(lose.phase, r % 5 ? 'result' : 'end')
    resolveRewards(t)
    assert(R.next(t))
  }
  assert.equal(t.mp, 210)
  while (t.mp) {
    assert(R.draw(t, t.gate === 3 ? 'safe' : undefined))
    while (t.offer) R.dismissOffer(t)
  }
  assert.equal(t.draw, 70)
  assert.equal(t.found.reduce((a, b) => a + b) + t.misses + t.itemDraws, 70 + (t.bonusUnits || 0))
})
test('Four commanders, round-specific escort and formation affinity', () => {
  for (const r of [5, 10, 15, 20]) {
    const s = R.fresh(1)
    s.r = r
    s.enemy = C.encounter(s)
    R.stage(s)
    assert.equal(s.enemy.length, r === 5 ? 3 : r === 15 ? 5 : 1)
    assert.equal(s.enemy.at(-1).champion, r)
    const b = R.start(s, true)
    assert.equal(b.stats.filter((x) => x.side).length, s.enemy.length)
  }
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(kinship), [0, 5, 5, 9, 9, 13])
  const t = R.fresh(1)
  t.army = [make(1, 0, 0, 1), make(2, 0, 0, 2)]
  assert(formation(t)[0].max > formation({ ...t, portal: false })[0].max)
})
test('Recorded hits, recovery, real AoE victims and cast timing across all 149 grade and job states', () => {
  const used = new Set()
  for (let g = 0; g <= 4; g++)
    for (const o of g === 4 ? myth : [0, 1, 2, 3, 4])
      for (const j of g === 4 ? [0, 1, 3] : [0, 1, 2, 3, 4, 5, 6]) {
        const s = R.fresh(28),
          u = dress(make(1, o, g), j)
        s.army = [u, dress({ ...make(2, 4, 2), pos: 33 }, 2)]
        s.enemy = [16, 26, 36, 28].map((pos, i) => ({
          id: 100 + i,
          k: i === 3 ? 1 : 0,
          g: 0,
          lv: 1,
          pos,
          pressure: [400, 130],
        }))
        const b = fight(s, true)
        assert.deepEqual(b.stats, fight(s, false).stats)
        const log = b.stats.find((x) => x.id === 1)
        const sum = (k) =>
          b.events.filter((e) => e.a === 1 && k.includes(e.kind)).reduce((n, e) => n + e.value, 0)
        assert.equal(sum(['피해']), log.damage)
        assert.equal(sum(['회복', '흡수']), log.heal)
        for (const e of b.events.filter((e) => e.a === 1)) {
          used.add(e.kind)
          assert.equal(b.frames[e.t].t, e.t)
          if (e.kind === '범위') {
            for (const h of b.events.filter(
              (h) => h.kind === '피해' && h.a === 1 && h.t === e.t && h.source === e.source,
            ))
              assert(e.targets.includes(h.b))
          }
          if (e.kind === '피해' && e.source === '심장 적출')
            assert.equal(e.b, b.frames[e.t - 1].units.filter((x) => x.side).sort((a, b) => b.x - a.x)[0].id)
        }
      }
  for (const k of [
    '휠윈드',
    '정밀 저격',
    '황혼 구체',
    '암흑 폭풍',
    '빙하 파동',
    '혈폭풍',
    '핏빛 파동',
    '박쥐 떼',
    '연쇄 폭발',
    '화살비',
    '심장 적출',
    '정화 결계',
    '피해',
    '회복',
    '흡수',
    '역병',
    '마력 강탈',
    '황제의 검격',
    '종말의 불꽃',
  ])
    assert(used.has(k), k)
})

test('Eresia gains burst radius and damage with promotions', () => {
  const casts = [1, 2, 3].map((lv) => {
    const u = make(1, 2, 4)
    const s = R.fresh(73)
    s.army = [dress({ ...u, abs: [1, 22, 50][lv - 1] }, [0, 1, 3][lv - 1])]
    s.enemy = [16, 26, 36].map((pos, i) => ({ id: 100 + i, k: 0, g: 0, lv: 1, pos, pressure: [650, 60] }))
    const b = fight(s, true)
    const area = b.events.find((e) => e.a === 1 && e.kind === '범위' && e.source === '종말의 불꽃')
    const hit = b.events.find((e) => e.a === 1 && e.kind === '피해' && e.source === '종말의 불꽃')
    return [area.value, hit.value]
  })
  for (const [i, row] of casts.entries())
    if (i > 0) {
      assert(row[0] > casts[i - 1][0])
      assert(row[1] > casts[i - 1][1])
    }
})

import { marks, rollMark, applyMarks, slots, planMarks, sockets, levelOf } from './imprint.mjs'
import { project } from './field.mjs'
test('Marks use their own seed stream and keep the born slot through promotion and transfers', () => {
  const seen = new Set()
  for (let seed = 1; seed <= 300; seed++) {
    const s = R.fresh(seed)
    R.draw(s)
    if (!s.offer) continue
    const card = s.offer[0]
    assert.equal(card.mark, rollMark(seed, s.draw))
    seen.add(card.mark)
    R.upgrade(s)
    assert.equal(s.offer[0].mark, card.mark)
  }
  assert.equal(seen.size, marks.length)
  const s = R.fresh(1)
  s.army[0].mark = 5
  s.army[1].mark = 0
  s.army[2].mark = 2
  const preview = R.estimate(s, 1, 2)
  assert.equal(preview.mark, 5)
  assert.deepEqual(R.feed(s, 1, 2), preview)
  s.army[0].keepMark = true
  R.upgrade(s)
  assert(!('keepMark' in s.army[0]))
  assert.equal(R.feed(s, 1, 3).mark, 5)
  assert.equal(R.invested(s.army[0]), 4 * R.BASE_PERCENT)
  s.army[0].abs = 26
  s.pending = 1
  s.army[0].lastElement = 3
  R.evolve(s, 0)
  R.evolve(s, 0)
  assert.equal(s.army[0].lv, 3)
  assert.deepEqual(slots(s.army[0]), [5])
  const a = R.get(s, 1)
  s.army.push({ ...make(7, 4, 2), mark: 2 })
  assert(R.estimate(s, 1, 7, false).practice > 0)
  s.army.at(-1).mark = 3
  assert(R.feed(s, 1, 7))
  assert.deepEqual([a.mark, a.rune, a.abs], [5, 3, 26])
})
test('Same marks stack additively, reflected damage is recorded, replacement transfers exactly one born mark', () => {
  const a = { g: 1, max: 100, atk: 100, interval: 1, mark: 0, inherited: 0 }
  applyMarks(a)
  assert.deepEqual([a.atk, a.incoming], [132, 1.28])
  const s = R.fresh(1)
  s.army[0].mark = 5
  s.army[1].mark = 0
  s.army[1].g = 1
  s.army[1].transfers = [4]
  R.draw(s)
  const card = s.offer[0]
  const u = R.replace(s, 0, 2, 0)
  assert.deepEqual(slots(u), card.g ? [card.mark, 0] : [card.mark])
  s.enemy = [{ pos: 26, k: 4, id: 100, g: 0, lv: 1, pressure: [180, 85] }]
  const b = fight(s, true)
  assert(b.events.some((e) => e.source === '가시 반사' && e.value > 0))
  assert(b.events.some((e) => e.kind === '사망' && e.b === 100))
  assert(!b.events.some((e) => e.kind === '분열'))
  assert(!b.frames.some((f) => f.units.some((u) => u.side && u.id !== 100)))
})
test('Upgrade preserves current campaign and branch indices, no repeated pressure scaling', () => {
  const s = R.fresh(1)
  R.draw(s)
  s.r = 15
  delete s.inscribed
  for (const u of [...s.offer, ...s.army]) delete u.mark
  Object.assign(s.army[1], { job: 2, k: 1, lv: 2, abs: 12 })
  R.upgrade(s)
  assert.equal(s.enemy.length, 5)
  assert.equal(s.mp, 12)
  assert.equal(s.gate, 1)
  assert.equal(s.offer[0].mark, rollMark(1, 1))
  // ROSTER_01219 renamed the normal dark elf's job 2, not its branch.
  assert.equal(s.army[1].title, '다크엘프 메이지')
  assert.equal(s.army[1].job, 2)
  assert.equal(s.army[1].lv, 2)
  assert.equal(s.army[1].k, 10)
  assert.equal(s.army[1].abs, 12)
  const upgraded = structuredClone(s)
  R.upgrade(s)
  assert.deepEqual(s, upgraded)
})
test('Dark elf bow and staff forks each give two distinct skills and correct weapon types', () => {
  for (let g = 0; g <= 3; g++) {
    const [archer, mage] = branches(make(1, 1, g))
    assert.deepEqual([archer.k, mage.k], [1, 10])
    assert.deepEqual(
      [archer, mage, ...branches(archer), ...branches(mage)].map((u) => kit(u)[0]),
      ['집중 사격', '황혼 구체', '정밀 저격', '화살비', '암흑 폭풍', '빙하 파동'],
    )
    assert.deepEqual(
      [...branches(archer), ...branches(mage)].map((u) => u.k),
      [1, 1, 10, 10],
    )
  }
})
test('Vampires reach the solo boss in a crowd and every live HP delta matches the combat log', () => {
  let tested = false
  for (const seed of [1020, 1047, 1054])
    simulate(seed, 'focus', false, (s) => {
      // Preserve the pre-twin melee crowd fixture independently of summon outcomes.
      if (seed === 1054 && s.r === 10) {
        s = structuredClone(s)
        s.army = [[1,0,3,0,23,2,4],[2,1,3,0,11,1,20],[5,3,0,3,31,3,1],[6,3,0,3,13,1,13]]
          .map(([id,o,job,g,pos,el,mark])=>dress({...make(id,o,g,el),pos,mark},job))
        assert.equal(s.enemy.length,1)
      }
      const b = fight(s, true)
      if (seed === 1054 && s.r === 10) {
        tested = true
        assert.equal(R.get(s, 6).origin, 3)
        assert(b.events.some((e) => e.kind === '공격' && e.a === 6 && e.t < 85))
      }
      const delta = new Map()
      for (const e of b.events)
        if (['피해', '회복', '흡수', '불멸의 군단', '귀환 깃털'].includes(e.kind)) {
          const key = e.t + '/' + e.b
          delta.set(key, (delta.get(key) || 0) + (e.kind === '피해' ? -1 : 1) * e.value)
        }
      const last = new Map()
      for (const f of b.frames)
        for (const u of f.units) {
          assert(u.hp > 0 && u.hp <= u.max)
          if (last.has(u.id) && !b.events.some((e) => e.kind === '부활' && e.t === f.t && e.b === u.id))
            assert.equal(
              u.hp,
              last.get(u.id) +
                (delta.get(f.t + '/' + u.id) || 0) +
                (b.events.some((e) => e.t === f.t && e.b === u.id && e.kind === '불사의 밤')
                  ? Math.round(u.max * 0.4)
                  : 0),
            )
          last.set(u.id, u.hp)
        }
    })
  assert(tested)
})
test('Projected sprites separate even on top of a boss without modifying world coordinates', () => {
  const units = [1, 2, 3, 4, 5, 6].map((id) => ({ id, x: 5, y: 2 }))
  project([{ units }], new Set([1]), (x) => x * 10, 1144, 720)
  for (const a of units) {
    assert.equal(a.x, 5)
    assert.equal(a.y, 2)
    for (const b of units) if (a !== b) assert(Math.hypot(a.px - b.px, a.py - b.py) > 38)
  }
})

test('Deep attempts ignore previous misses, even across saves with the old power and counter', () => {
  const s = R.fresh(5)
  s.artifacts = ['abyss']
  for (let attempt = 1; attempt <= 5; attempt++) {
    s.gate = 3
    assert(R.draw(s, 'deep'))
    assert(!s.offer)
    assert.equal(s.mp, 15 - 3 * attempt)
    assert.equal(s.gate, 4)
    assert(!('deepMisses' in s))
  }
  assert.equal(s.misses, 5)
  assert.deepEqual(rates[6], [6800, 200, 0, 0, 3000, 0, 0])
  for (let seed = 1; seed <= 1000; seed++) {
    const current = R.fresh(seed)
    current.gate = 3
    const legacy = structuredClone(current)
    legacy.deepMisses = 3
    R.upgrade(legacy)
    assert(!('deepMisses' in legacy))
    assert(R.draw(current, 'deep'))
    assert(R.draw(legacy, 'deep'))
    assert.deepEqual(legacy, current)
  }
})

test('Field items are auto-registered with no slot limit, extra steps or changes to cards', () => {
  const s = R.fresh(42)
  const army = structuredClone(s.army)
  s.mp = 200
  for (const id of Object.keys(fieldBuffs)) {
    s.shop = [id]
    const mp = s.mp
    assert(R.equip(s, 0))
    assert(!R.equip(s, 0))
    assert.equal(s.mp, mp - fieldBuffs[id][1])
  }
  assert.equal(s.fieldBuffs.length, Object.keys(fieldBuffs).length)
  assert.deepEqual(s.army, army)
  assert.deepEqual(s.artifacts, [])
  assert.equal(R.inscribe, undefined)
  R.upgrade(s)
  assert.equal(s.fieldBuffs.length, Object.keys(fieldBuffs).length)
})

test('Battle highlights use resolved hits and survive save and replay skip', () => {
  const s = R.fresh(1)
  s.army[0].mark = s.army[0].inherited = 5
  const b = R.start(s)
  const reflect = b.events
    .filter((e) => e.a === 1 && e.source === '가시 반사')
    .reduce((t, e) => t + e.value, 0)
  assert(reflect > 0)
  assert(R.settle(s, b))
  const h = JSON.parse(JSON.stringify(s)).history.at(-1).highlights
  assert.equal(h.rows.length, 4)
  assert(h.rows.find((x) => x.id === 1).feats.includes('가시 반사 ' + reflect + ' 피해'))
  assert.equal(h.remaining, null)
  assert(!('frames' in h))
})
import { fieldBuffs, artifacts } from './expedition.mjs'
import { limits } from './gate.mjs'
test('Replacement carries earned progress, requires actual thresholds and cannot farm bonus LV', () => {
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const s = R.fresh(31)
      const old = dress({ ...make(1, 0, i), abs: limits[i][1], mark: 6 }, 3)
      s.army[0] = old
      s.offer = [{ ...make(-10, 0, j), mark: 7 }]
      const u = R.replace(s, 0, 1, 0)
      assert.equal(R.invested(u), Math.min((limits[j][1] - 1) * 100, (limits[i][1] - 1) * [70, 75, 80, 90, 100][j]))
      assert.deepEqual(slots(u), j >= 3 ? [7, 6] : [7])
      assert.equal(!!s.pending, u.abs >= limits[j][0])
      while (s.pending) assert(R.evolve(s, 0))
      assert.equal(u.lv, u.abs >= limits[j][1] ? 3 : u.abs >= limits[j][0] ? 2 : 1)
      assert(R.gain(u) <= R.gain(old) + j + 2)
    }
  const u = dress({ ...make(1, 0, 0), abs: 17 }, 1)
  assert.deepEqual(R.transfer({}, u, make(2, 0, 4)), { budget: 1600, exp: 1600, lost: 0 })
})
test('All multiple-of-ten bosses including the last offer one relic and grant stones automatically', () => {
  for (const mode of Object.keys(R.modes)) {
    const s = R.fresh(122, null, 0, mode)
    for (let r = 10; r <= R.limit(s); r += 10) {
      s.r = r
      s.phase = 'battle'
      const before = s.stones
      const b = { r, win: true, kills: [], stats: [] }
      assert(R.settle(s, b))
      assert(!R.settle(s, b))
      assert.equal(s.stones, before + R.stoneReward(s, true))
      assert(!s.choices)
      resolveRewards(s)
      assert.equal(s.artifacts.at(-1), s.history.at(-1).artifact)
      assert.equal(new Set(s.artifacts).size, r / 10)
      const save = structuredClone(s)
      R.upgrade(save)
      assert.deepEqual(save.artifacts, s.artifacts)
      if (r < R.limit(s)) assert(R.next(s))
    }
    assert.deepEqual(R.fresh(33, s).artifacts, [])
  }
})
test('Equipment charges refresh every combat, never increase base atk or armor, and clear on restart', () => {
  const s = R.fresh(11)
  s.mp = 200
  assert.equal(new Set(s.shop).size, 3)
  s.shop = ['bell', 'salve', 'feather']
  for (let i = 0; i < 3; i++) {
    assert(R.equip(s, i))
    assert(!R.equip(s, i))
  }
  const mp = s.mp
  assert(!R.equip(s, -1))
  assert.equal(s.mp, mp)
  for (const r of [1, 2]) {
    const b = R.start(s, true)
    assert.equal(b.events.filter((e) => e.kind === '새벽종').length, 1)
    assert(R.settle(s, b))
    assert(R.next(s))
    assert(s.shop.every((id) => !s.fieldBuffs.includes(id)))
  }
  assert.deepEqual(R.fresh(12, s).fieldBuffs, [])
  const old = R.fresh(12)
  delete old.fieldBuffs
  delete old.artifacts
  old.buffs = [4]
  old.bag = [1, 0, 0, 2, 1]
  R.upgrade(old)
  R.upgrade(old)
  assert.equal(old.mp, 54)
  assert.equal(old.bag, undefined)
})
test('All new marks and element teams preserve HP and deterministic recorded/skip stats', () => {
  for (let m = 6; m < marks.length; m++) {
    const s = R.fresh(300 + m)
    s.r = 17
    s.enemy = C.encounter(s)
    R.stage(s)
    s.army = Array.from({ length: 6 }, (_, i) =>
      dress(
        { ...make(i + 1, i % 5, 1, m % 5), pos: [3, 11, 23, 32, 41, 42][i], abs: 19, mark: m, inherited: m },
        1,
      ),
    )
    s.fieldBuffs = Object.keys(fieldBuffs)
    s.artifacts = ['echo', 'pure', 'return']
    const full = fight(s, true)
    assert.deepEqual(full.stats, fight(s, false).stats)
    assert(full.frames.every((f) => f.units.every((x) => x.hp > 0 && x.hp <= x.max)))
    assert.equal(full.events.filter((x) => x.kind === '새벽종').length, 1)
    if (m === 13) {
      assert.equal(full.frames[0].units.filter(x => x.owner).length,0)
      assert.ok(full.stats.filter(x=>!x.side).every(x=>x.marks.선봉===1))
    }
  }
})

test('MP rebates are earned only on valid attempts and reset by round', () => {
  const s = R.fresh(5)
  s.artifacts = ['gamble', 'abyss']
  s.gate = 3
  assert(!R.draw(s))
  assert.equal(s.mp, 15)
  assert(R.draw(s, 'deep'))
  assert.equal(s.mp, 13)
  assert(!('deepMisses' in s))
  assert.equal(s.refunds, 1)
  R.stage(s)
  assert.equal(s.refunds, 0)
  s.gate = 3
  assert(R.draw(s, 'deep'))
  assert(!s.offer)
  assert.equal(s.mp, 11)
  const win = R.fresh(1)
  win.artifacts = ['abyss']
  win.gate = 3
  assert(R.draw(win, 'deep'))
  assert.equal(win.offer[0].g, 2)
  assert.equal(win.mp, 15)
  win.deepMisses = 3
  const offer = structuredClone(win.offer)
  R.upgrade(win)
  assert.deepEqual(win.offer, offer)
  assert(!('deepMisses' in win))
})

test('Capacity by grade, immutable born, fixed slots even after reload, only one mark transferred', () => {
  for (let g = 0; g < 5; g++) {
    const s = R.fresh(9)
    const a = (s.army[0] = dress({ ...make(1, 0, g), mark: 0, abs: limits[g][1] }, 3))
    for (let m = 1; m <= 6; m++) {
      s.offer = [{ ...make(-10, 1, 3), mark: m, transfers: [12, 13, 14] }]
      const v = R.estimate(s, 1, -10)
      assert.deepEqual(R.feed(s, 1, -10), v)
      R.upgrade(s)
      const expected = Array.from({length:Math.min(g,m)+1},(_,i)=>i)
      assert.deepEqual(slots(a), expected)
      assert.deepEqual(slots(JSON.parse(JSON.stringify(a))), expected)
      while (s.pending) assert(R.evolve(s, 0))
    }
  }
})
test('Fourth copy blocked without evicting, full slots retain marks; max star no-op rejected', () => {
  const s = R.fresh(1)
  const a = (s.army[0] = { ...make(1, 0, 4), mark: 0, transfers: [4, 0, 0, 7] })
  s.offer = [{ ...make(-10, 0, 0), mark: 0 }]
  assert(planMarks(a, 0).blocked)
  assert.equal(R.invested(R.feed(s, 1, -10)), 4 * R.BASE_PERCENT)
  assert.deepEqual(slots(a), [0, 4, 7])
  assert.equal(levelOf(a, 0), 3)
  s.offer = [{ ...make(-10, 0, 0), mark: 6 }]
  assert(R.feed(s, 1, -10))
  assert.deepEqual(slots(a), [0, 4, 7, 6])
  const actor = formation(s)[0]
  assert.equal(actor.traits.광기, 3)
  assert.equal(actor.traits.광전사, 1)
  assert.equal(actor.traits.불굴, 1)
  s.mp = 10
  s.army[1].mark = 0
  s.offer = [{ ...make(-10, 0, 0), mark: 1 }]
  assert(R.feed(s, 2, -10))
  assert.deepEqual(slots(s.army[1]), [0])
  a.lv = 3
  a.paths = [0, 1, 0]
  a.transfers = [6]
  a.markLevels = { 0: 3, 6: 3 }
  s.offer = [{ ...make(-10, 0, 0), mark: 6 }]
  assert(!R.feed(s, 1, -10))
  assert(s.offer)
  s.offer[0].mark = 1
  assert(R.feed(s, 1, -10))
  assert.deepEqual(slots(a), [0, 6, 1])
})
test('All modes end at wave 30/60/90, stage changes carry the run, new modes retain only meta progression', () => {
  for (const [mode, n] of [
    ['easy', 30],
    ['normal', 60],
    ['hard', 90],
  ]) {
    const s = R.fresh(10, { nodes: ['training1'], stones: 0 }, 0, mode)
    s.army[0].mark = 16
    s.fieldBuffs = ['bell']
    s.life = 2
    for (let i = 1; i <= n; i++) {
      assert.equal(s.level, 8)
      assert.equal(s.r, i)
      assert.equal(R.stageNo(s), Math.ceil(i / (n / 3)))
      assert.equal(R.waveNo(s), 1 + ((i - 1) % (n / 3)))
      assert.equal(R.stageEnd(s), i % (n / 3) === 0)
      assert(s.enemy.length)
      for (const a of formation(s)) assert(a.max > 0 && a.atk > 0)
      s.phase = 'battle'
      assert(R.settle(s, { r: i, win: true, kills: s.enemy.map((e) => e.id), stats: [] }))
      assert.equal(s.phase, i === n ? 'end' : 'result')
      assert.equal(s.choices, undefined)
      const payouts = i < 20 ? [12, 18, 24] : [3, 6, 9]
      const shift = mode==='easy' ? (i>=12&&i<=19?-3:i>=21&&i<=28?3:0) : mode==='normal' ? (i<20?-3:((i%2===0&&i<=56&&![24,28,32,36].includes(i))||[43,47,51,55].includes(i)?3:0)) : 0
      const waveMP = shift + payouts[i % 10 === 0 ? 2 : i % 5 === 0 ? 1 : 0]
      const winMP = i === n ? 0 : waveMP + (i % (n / 3) === 0 ? 12 : 0)
      assert.equal(s.history.at(-1).mp, winMP)
      assert.equal(R.rewardMP(s, false), i % 5 ? 3 : 0)
      assert.equal(s.history.at(-1).stones, i === n ? 8 : i % (n / 3) === 0 ? 5 : i % 10 === 0 ? 2 : i % 5 === 0 ? 1 : 0)
      resolveRewards(s)
      const keep = structuredClone([s.army, s.mp, s.life, s.artifacts, s.fieldBuffs])
      assert.equal(R.next(s), i < n)
      assert.deepEqual([s.army, s.mp, s.life, s.artifacts, s.fieldBuffs], keep)
    }
    assert.equal(s.stones, { easy: 21, normal: 30, hard: 39 }[mode])
    assert.equal(s.mp, { easy: 330, normal: 447, hard: 564 }[mode])
    const t = R.fresh(11, s, 0, mode === 'hard' ? 'easy' : 'hard')
    assert.equal(t.stones, s.stones)
    assert.deepEqual(t.nodes, ['training1'])
    assert.deepEqual(t.book, s.book)
    assert.deepEqual([t.r, t.life, t.mp, t.draw, t.misses], [1, 3, 15, 0, 0])
    assert(!('deepMisses' in t))
    assert.deepEqual(
      [t.history, t.artifacts, t.fieldBuffs, t.souls, t.bag],
      [[], [], [], undefined, undefined],
    )
  }
})
test('Legacy save becomes normal once, keeps latest common mark, advanced born and inherited', () => {
  const s = R.fresh(1)
  delete s.mode
  Object.assign(s.army[0], { mark: 3, inherited: 0 })
  Object.assign(s.army[1], { g: 2, mark: 1, inherited: 6 })
  Object.assign(s, { r: 20, phase: 'end', history: [{ r: 20, win: true }] })
  R.upgrade(s)
  assert.equal(s.mode, 'normal')
  assert.deepEqual(slots(s.army[0]), [0])
  assert.deepEqual(slots(s.army[1]), [1, 6])
  const before = structuredClone(s)
  R.upgrade(s)
  assert.deepEqual(s, before)
  assert(R.next(s))
  assert.equal(s.r, 21)
})

test('Retired nodes are refunded once in both legacy currencies', () => {
  const old = R.fresh(56)
  delete old.stones
  delete old.itemDraws
  old.nodes = [2]
  old.medals = 3
  old.phase = 'end'
  R.upgrade(old)
  assert.equal(old.stones, 75)
  assert.equal(old.itemDraws, 0)
  assert(!('medals' in old))
  assert.deepEqual(old.nodes, [])
  assert(R.learn(old, 0))
  assert(!R.learn(old, 0))
  R.upgrade(old)
  assert.equal(old.stones, 74)
  assert.deepEqual(old.nodes, ['training1'])
  const t = R.fresh(31, old, 0, 'hard')
  assert.equal(t.stones, 74)
  assert.equal(t.mp, 15)
  t.stones = 13
  t.nodes = [0, 2]
  R.upgrade(t)
  R.upgrade(t)
  assert.equal(t.stones, 63)
  assert.deepEqual(t.nodes, [])
})

test('Artifacts occupy 2 points of the old miss band, leave every monster roll intact and never refund MP', () => {
  for (const [i, row] of rates.entries()) {
    const previousMiss = [2000, 3000, 4000, 1000, 7000, 9000, 7000][i]
    assert.equal(result(row, previousMiss - 201), MISS)
    assert.equal(result(row, previousMiss - 200), ITEM)
    assert.equal(result(row, previousMiss - 1), ITEM)
    assert(result(row, previousMiss) >= 0)
    const index = i === 6 ? 3 : i,
      mode = i === 6 ? 'deep' : i === 3 ? 'safe' : undefined
    const seen = new Set()
    for (let seed = 1; seed <= 1000; seed++) {
      const s = R.fresh(seed)
      s.artifacts = ['gamble', 'abyss']
      s.gate = index
      assert(R.draw(s, mode))
      if (s.lastItem == null) continue
      seen.add(s.lastItem)
      assert(artifacts[s.lastItem])
      assert.equal(s.artifacts.at(-1), s.lastItem)
      assert.equal(new Set(s.artifacts).size, 3)
      assert.equal(s.bag, undefined)
      assert(!s.offer)
      assert.equal(s.gate, index === 3 ? 4 : index)
      assert.deepEqual([s.mp, s.refund, s.refunds, s.itemDraws, s.misses], [12, 0, 0, 1, 0])
      const copy = structuredClone(s)
      R.upgrade(s)
      assert.deepEqual(s, copy)
      if (seen.size === 3) break
    }
    assert.equal(seen.size, 3)
  }
  const s = R.fresh(371)
  assert(R.draw(s))
  assert(artifacts[s.lastItem])
  assert.equal(s.mp, 12)
  assert(R.draw(s))
  assert.equal(s.lastItem, undefined)
  const full = R.fresh(371)
  full.artifacts = Object.keys(artifacts)
  assert(R.draw(full))
  assert.equal(full.stones, 0)
  assert.equal(full.mp, 14) // coupon saves 1 MP, complete collection refunds 1 more
  assert.equal(full.lastItem, 'complete')
})
test('Previews match actual awards including losses, last wave, uniqueness and exhaustion', () => {
  for (const r of [1, 5, 10, 15, 20, 40, 60])
    for (const win of [true, false]) {
      const s = R.fresh(333)
      s.r = r
      const { mp, stones, kind } = R.rewards(s, win)
      const before = s.mp
      s.phase = 'battle'
      const result = { r, win, kills: s.enemy.map((u) => u.id), stats: [] }
      assert(R.settle(s, result))
      assert(!R.settle(s, result))
      assert.deepEqual([s.mp - before, s.stones], [mp, stones])
      assert.equal(s.souls, undefined)
      resolveRewards(s)
      if (kind === 'guaranteed') assert.equal(s.artifacts.length, 1)
      assert.equal(s.choices, undefined)
      assert.equal(s.history[0].artifact, s.artifacts[0])
      if (!win) assert.equal(s.artifacts.length + s.stones, 0)
    }
  const s = R.fresh(1)
  s.artifacts = Object.keys(artifacts).filter((id) => id !== 'crown')
  s.r = 20
  s.phase = 'battle'
  assert(R.settle(s, { r: 20, win: true, kills: [], stats: [] }))
  assert.equal(s.artifacts.at(-1), 'crown')
  s.r = 25
  s.phase = 'battle'
  assert.equal(R.rewards(s).stones, 1)
  assert(R.settle(s, { r: 25, win: true, kills: [], stats: [] }))
  assert.equal(s.stones, 6)
})
test('Previously bound and stored boss drops migrate once, retaining equipped powers and outstanding choices', () => {
  const s = R.fresh(22)
  delete s.artifacts
  s.powers = ['blood']
  s.souls = [13, 14, 14]
  s.choices = ['return', 'common', 'abyss']
  s.phase = 'result'
  s.history = [{ r: 20, win: true }]
  Object.assign(s.army[0], { essence: 12, gift: 12 })
  R.upgrade(s)
  assert.deepEqual(s.artifacts, ['blood', 'net', 'flame', 'wave', 'return'])
  assert.equal(s.stones, 1)
  assert(R.fodder(s.army[0]))
  assert.equal(s.choices, undefined)
  const copy = structuredClone(s)
  R.upgrade(s)
  assert.deepEqual(s, copy)
})
test('Summon effects trigger only on recruits, preserve existing branch choice and queued evolution', () => {
  const s = R.fresh(901)
  s.artifacts = ['contract', 'script', 'purse', 'spark', 'crown']
  let rolls = 0,
    contract = 0,
    crown = 0,
    script = 0,
    purse = 0
  for (let n = 0; n < 4000; n++) {
    s.mp = 3
    s.gate = 0
    const original = { ...s, artifacts: [], found: s.found.slice() }
    R.draw(original)
    R.draw(s)
    assert.equal(!!original.offer, !!s.offer)
    if (!s.offer) {
      assert(!s.lastProc)
      continue
    }
    rolls++
    const u = s.offer[0]
    const has = (id) => !!s.lastProc?.includes(id)
    assert.equal(u.g, Math.min(2,original.offer[0].g + Number(has('contract'))))
    const training = has('contract') && original.offer[0].g === 2
    assert.equal(u.bonusLV || 0, Number(training) + Number(has('spark')))
    if (training) assert.equal(s.twin?.g, original.twin?.g)
    assert.equal(R.ready(u), has('crown'))
    assert.equal(
      sockets(u).reduce((n, x) => n + x.level, 0),
      1 + Number(has('script')),
    )
    assert.equal(s.mp, Number(has('purse')))
    assert.equal(has('spark'), rolls % 4 === 0)
    contract += has('contract')
    crown += has('crown')
    script += has('script')
    purse += has('purse')
    if (has('crown') && crown === 1) {
      const t = structuredClone(s)
      t.army[0].abs = 3
      t.army[1].abs = R.goal(t.army[1]) - 1
      assert(R.replace(t, 0, 1, 2))
      assert.equal(t.pending, 2)
      R.upgrade(t)
      assert(R.evolve(t, 0))
      assert.equal(t.pending, 5)
      assert(R.evolve(t, 0))
      assert.equal(t.pending, undefined)
      assert.equal(R.get(t, 5).lv, 2)
    }
    R.dismissOffer(s)
    if (s.offer) {assert.equal(s.offer[0].id,-11);assert(R.dismissOffer(s))}
    s.artifacts = s.artifacts.slice(0, 5)
  }
  assert(Math.abs(contract / rolls - 0.1) < 0.025)
  assert(Math.abs(crown / rolls - 0.05) < 0.02)
  assert(Math.abs(purse / rolls - 0.15) < 0.025)
  assert(script > 0)
})
test('Boss fieldBuffs select one bearer, shield one soldier, boost one opening attacker and apply in combat', () => {
  const s = R.fresh(99)
  s.r = 20
  R.stage(s)
  s.artifacts = ['wave', 'flame', 'net', 'banner', 'shade', 'moss']
  const units = formation(s).filter((x) => !x.side)
  assert.equal(units.filter((x) => x.artifactBearer).length, 1)
  assert.equal(units.find((x) => x.artifactBearer).atk, Math.max(...units.map((x) => x.atk)))
  assert.equal(units.filter((x) => x.shield === 70).length, 1)
  // A long-lived training target lets us observe the later hit and time triggers.
  s.enemy.at(-1).power = [120, 0.25]
  const b = fight(s, true)
  assert.equal(b.frames[0].units.length, units.length+s.enemy.length)
  assert.equal(units.find(x=>x.artifactBearer).openingPower,0.30)
  for (const id of ['wave', 'net', 'flame']) {
    assert(
      b.events.some((e) => e.a === units.find((x) => x.artifactBearer).id && e.kind === artifacts[id][0]),
    )
  }
  assert(b.events.some((e) => e.source === artifacts.moss[0] && e.t === 160 && e.value > 0))
})

test('Mid boss relic distribution and first expedition cap', () => {
  let drops = 0
  for (let seed = 1; seed <= 1000; seed++) {
    const s = R.fresh(seed)
    s.r = 5
    s.phase = 'battle'
    assert.equal(R.dropRate(s), 20)
    assert(R.settle(s, { r: 5, win: true, kills: [], stats: [] }))
    drops += s.artifacts.length
    assert.equal(s.stones, 1)
  }
  assert(drops >= 160 && drops <= 240)
  for (const mode of Object.keys(R.modes)) {
    const s = R.fresh(13, null, 0, mode)
    for (let r = 1; r <= R.limit(s); r++) {
      s.r = r
      s.stones += R.stoneReward(s, true)
      while (R.learn(s, s.nodes.length)) {}
      if (mode === 'easy' && r === 10) assert.equal(s.level, 8)
      assert.equal(s.level,8)
    }
    assert.equal(s.level,8)
  }
})
test('Node purchase cannot change an interrupted battle; otherwise capacity is unchanged', () => {
  for (const phase of ['prep', 'battle', 'result', 'end']) {
    const s = R.fresh(6)
    s.stones = 1
    s.phase = phase
    const army = structuredClone(s.army)
    if (phase === 'battle') {
      assert(!R.canLearn(s, 0))
      assert(!R.learn(s, 0))
      assert.equal(s.stones, 1)
      assert.deepEqual(s.army, army)
      continue
    }
    assert(R.learn(s, 0))
    assert(!R.learn(s, 0))
    assert.equal(s.level, 8)
    assert.equal(s.stones, 0)
    assert.deepEqual(s.army, army)
  }
})
test('Easy final boss synergy responds to current deployment and remains beatable without it', () => {
  const s = R.fresh(4, null, 0, 'easy')
  s.r = 30
  R.stage(s)
  const attack = (els) => {
    s.army.forEach((a, i) => (a.el = els[i]))
    return formation(s).find((a) => a.champion).atk
  }
  const base = attack([0, 1, 2, 3])
  assert.equal(attack([0, 0, 0, 3]), base)
  assert.equal(attack([0, 0, 1, 1]), Math.round(0.85 * base))
  assert.equal(attack([0, 0, 0, 0]), Math.round(0.85 * base))
})
test('Training and free deployment and survive a new expedition', () => {
  const s = R.fresh(17)
  s.stones = 0
  assert(!R.learn(s, 0))
  s.stones = 11
  assert(!R.learn(s, 3))
  assert(!R.learn(s, 1))
  for (const i of [0,1,2,3]) {
    assert(R.learn(s, i))
    assert(!R.learn(s, i))
    assert.equal(R.trainingRate(s), 5 * R.trainingRank(s))
    const reload = structuredClone(s)
    R.upgrade(reload)
    assert.deepEqual(reload.nodes, s.nodes)
    assert.equal(reload.level, s.level)
  }
  assert.equal(s.stones, 0)
  assert.equal(s.level, 8)
  for (let i = 5; i <= 8; i++) {
    s.offer = [make(-10, 0, 0)]
    assert(R.recruit(s, 0))
    assert.equal(R.trainingRate(s), 20)
  }
  s.trainingCredit = 75
  const t = R.fresh(80, s, 0, 'hard')
  assert.deepEqual(t.nodes, s.nodes)
  assert.equal(t.trainingCredit, 0)
  assert.equal(R.trainingRate(t), 20)
  assert.equal(t.level, 8)
  assert.equal(t.army.length, 4)
})
test('Training credit is shared across recruits, saved between waves and never spent by a preview', () => {
  const s = R.fresh(10, { nodes: R.allNodes.map((n) => n.id) })
  s.trainingCredit = 40
  for (let i = 0; i < 4; i++) {
    s.offer = [make(-10, 0, 0)]
    assert(R.recruit(s, 0))
  }
  s.offer = [make(-10, 1, 0)]
  const before = structuredClone(s)
  assert.equal(R.invested(R.estimate(s, 1, -10)), 2 * R.BASE_PERCENT)
  assert.deepEqual(s, before)
  assert(R.feed(s, 1, -10))
  assert(!R.feed(s, 1, -10))
  assert.equal(s.trainingCredit, 80)
  s.phase = 'battle'
  assert(R.settle(s, { r: 1, win: true, kills: [], stats: [] }))
  R.next(s)
  const saved = JSON.parse(JSON.stringify(s))
  R.upgrade(saved)
  assert.equal(saved.trainingCredit, 80)
  saved.army[1].abs = 6
  saved.offer = [make(-10, 2, 0)]
  const estimate = R.estimate(saved, 2, -10)
  assert.equal(R.invested(estimate), 500 + 3 * R.BASE_PERCENT + 30)
  assert.equal(saved.trainingCredit, 80)
  assert.equal(R.feed(saved, 2, -10).abs, estimate.abs)
  assert.equal(saved.pending, 2)
  assert.equal(saved.trainingCredit, 20)
  assert(R.evolve(saved, 0))
  assert.equal(saved.army[1].lv, 2)
})
test('Only direct summon training counts, excluding swaps, donor recycling, relic LV and max-star transfers', () => {
  const s = R.fresh(17, { nodes: R.trainingNodes.map((n) => n.id) })
  s.trainingCredit = 90
  s.offer = [make(-10, 1, 0)]
  assert(R.replace(s, 0, 1, 0))
  assert.equal(s.trainingCredit, 90)
  assert(R.feed(s, 2, 3))
  assert.equal(s.trainingCredit, 90)
  s.offer = [make(-10, 1, 0)]
  assert(R.recruit(s, 0))
  assert.equal(s.trainingCredit, 90)
  const target = s.army[0]
  target.lv = 3
  target.paths = [1, 0, 1]
  s.offer = [make(-10, 1, 0)]
  s.offer[0].mark = 3
  target.mark=3
  assert(R.feed(s, target.id, -10))
  assert.equal(s.trainingCredit, 90)
  s.offer = [make(-10, 1, 0)]
  s.offer[0].bonusLV = 1
  s.offer[0].abs = 8
  const base = R.gain(s.offer[0])
  assert.deepEqual(R.trainingGain(s, s.offer[0]), {
    total: ((base + 1) * R.BASE_PERCENT) / 100,
    exp: (base + 1) * R.BASE_PERCENT,
    same: false,
    match: false,
    extra: 1,
    credit: 30,
  })
  assert(R.dismissOffer(s))
  assert.equal(s.trainingCredit, 90)
})

import * as mastery from './mastery.mjs'
import { odds, drawCost } from './gate.mjs'
import { priceFor, fieldBuffs as catalogue } from './expedition.mjs'
test('Each final job has three exclusive mastery choices, including mythics, with no growth recycling', () => {
  const schools = new Set()
  for (const o of [0, 1, 2, 3, 4])
    for (const g of [0, 3, 4]) {
      if (g === 4 && !myth.includes(o)) continue
      for (const j of g === 4 ? [3] : [3, 4, 5, 6])
        for (const n of [0, 1]) {
          const s = R.fresh(4)
          const a = (s.army[0] = dress({ ...make(1, o, g), abs: 50 }, j))
          const before = R.gain(a)
          schools.add(mastery.school(a))
          for (const [i, lv] of [15, 35, 60].entries()) {
            a.practice = lv - ((o === 0 ? 3 : 2) * R.BASE_PERCENT) / 100
            s.offer = [make(-10, 0, 0)]
            assert.equal(R.estimate(s, a.id, -10).practice, lv)
            assert(R.feed(s, a.id, -10))
            assert.equal(s.pending, a.id)
            assert(!R.start(s))
            assert(!R.evolve(s, 2))
            const options = mastery.choices(a)
            assert.equal(options.length, 2)
            assert(R.evolve(s, n))
            assert.equal(mastery.rank(a), i + 1)
            assert.deepEqual(mastery.learned(a)[i], options[n])
            assert(!s.pending)
          }
          assert.equal(R.gain(a), before)
          assert(!mastery.eligible(a))
          const unit = formation(s).find((u) => u.id === 1)
          assert.equal(unit.talents.size, 3)
          s.r = 20
          R.stage(s)
          const result = fight(s, false)
          for (const x of result.stats)
            for (const k of ['damage', 'heal', 'shared', 'stopped', 'absorbed']) assert(Number.isFinite(x[k]))
        }
    }
  assert.equal(schools.size, 6)
})
test('A duplicate offer waits through mastery and costs nothing a second time', () => {
  let s
  for (let seed = 1; seed < 500; seed++) {
    s = R.fresh(seed)
    s.artifacts = ['mirror', 'coupon']
    assert.equal(drawCost(s), 2)
    R.draw(s)
    if (s.twin) break
  }
  assert(s.twin)
  const a = (s.army[0] = dress({ ...s.army[0], abs: 28, practice: 14 }, 3))
  assert(R.feed(s, 1, -10))
  assert.equal(s.pending, a.id)
  assert(!R.dismissOffer(s))
  assert.equal(s.offer[0].id, -11)
  assert(!R.feed(s, 2, -11))
  assert(R.evolve(s, 1))
  assert(R.feed(s, 2, -11))
  assert(!s.offer && !s.twin)
  assert.equal(s.mp, 13)
  assert.equal(drawCost(s), 3)
})
test('Utility nodes preserve odds totals and first offers, refund once after the run', () => {
  const s = R.fresh(99)
  const shop = s.shop.slice()
  s.handUnlocked = true // Include the gated studies in the full refund check.
  s.stones = 500
  for (let i = 4; i < R.allNodes.length; i++) {
    assert(R.learn(s, i))
    assert(!R.learn(s, i))
  }
  assert.deepEqual(s.shop.slice(0, 3), shop)
  assert.equal(new Set(s.shop).size, 4)
  assert.equal(priceFor(s, shop[0]), catalogue[shop[0]][1] - 1)
  assert.deepEqual(mastery.milestones(s), [14, 32, 54])
  for (const i of rates.keys()) {
    const row = odds(s, i)
    assert.equal(
      row.reduce((a, b) => a + b),
      10000,
    )
    assert.equal(row[1], 300)
    assert.deepEqual(row.slice(4), rates[i].slice(4))
  }
  assert(!R.resetNodes(s))
  s.phase = 'end'
  assert(R.resetNodes(s))
  assert(!R.resetNodes(s))
  assert.equal(s.stones, 500)
})
test('Stage two and three feature six different bosses, with a lone final champion', () => {
  const found = new Set()
  for (const mode of ['easy', 'normal', 'hard']) {
    for (let r = 5; r <= R.modes[mode].size * 3; r += 5) {
      const s = R.fresh(22, null, 0, mode)
      s.r = r
      R.stage(s)
      const b = s.enemy.find((u) => u.champion)
      if (R.stageNo(s) > 1) {
        assert(b.costume >= 88 && b.costume <= 93)
        found.add(b.champion)
      }
      if (r === R.limit(s)) assert.equal(b.champion, 26)
      assert.equal(s.enemy.length === 1, r % 10 === 0)
    }
  }
  assert.equal(found.size, 6)
})

function resolveRewards(s) {
  const b = s.history.at(-1)
  if (b.draft) {
    assert(!R.next(s))
    assert(R.chooseRelic(s, 0))
    assert(!R.chooseRelic(s, 0))
  }
  if (b.story) assert(R.answer(s, b.story.type === 0 ? 1 : 0))
}
import { royal, specials, stock, gatePool } from './expedition.mjs'
test('Regional reward stays put across reload, never leaks into the gate and cannot be doubled', () => {
  for (const mode of Object.keys(R.modes)) {
    const s = R.fresh(81, null, 0, mode)
    s.r = R.modes[mode].size
    s.phase = 'battle'
    assert(R.settle(s, { r: s.r, win: true, kills: [], stats: [] }))
    const options = s.history[0].draft.slice()
    assert.equal(new Set(options).size, 3)
    assert(options.every((k) => royal.includes(k) && !gatePool(s).includes(k)))
    const saved = JSON.parse(JSON.stringify(s))
    R.upgrade(saved)
    assert.deepEqual(saved.history[0].draft, options)
    assert(!R.next(saved))
    assert(!R.chooseRelic(saved, 3))
    assert.equal(R.chooseRelic(saved, 1), options[1])
    assert(!R.chooseRelic(saved, 0))
    assert(R.next(saved))
    assert.deepEqual(saved.artifacts, [options[1]])
  }
})
test('Story choices resolve once and three harvest payments expire', () => {
  const s = R.fresh(81)
  s.phase = 'result'
  s.history.push({ story: { type: 0, id: 1, m: 21 }, win: true, r: 1 })
  assert(!R.next(s))
  assert(!R.answer(s, -1))
  assert(R.answer(s, 0))
  assert(!R.answer(s, 0))
  const start = s.mp
  for (let n = 1; n <= 4; n++) {
    R.stage(s)
    assert.equal(s.mp, start + Math.min(n, 3) * 2)
  }
  assert.equal(s.harvest, 0)
})
test('Gate shop stocks one limited utility, with persisted discount and no double purchase', () => {
  let sales = 0
  for (let r = 1; r <= 90; r++) {
    const s = R.fresh(81)
    s.r = r
    stock(s)
    assert.equal(s.shop.filter((id) => specials.includes(id)).length, Number(r % 5 === 0))
    if (s.sale) {
      sales++
      const id = s.sale
      const price = Math.max(3,fieldBuffs[id][1] - 2 - (r>=41?3:0))
      assert.equal(priceFor(s, id), price)
      assert(R.equip(s, s.shop.indexOf(id)))
      assert(!R.equip(s, s.shop.indexOf(id)))
      assert.equal(s.mp, 15 - price)
    }
  }
  assert(sales > 0)
})
test('Practice, royal effects and formation orders are applied in real combat', () => {
  const s = R.fresh(31)
  s.army[0] = dress({ ...s.army[0], abs: 26, practice: 14.7, mark: 24 }, 3)
  s.army[1].mark = 22
  const before = formation(s)
  s.artifacts = ['standard', 'resolve', 'chaos']
  s.life = 1
  const buffed = formation(s)
  assert(
    buffed[0].max > before[0].max &&
      buffed[0].shield > before[0].shield &&
      buffed[1].interval < before[1].interval,
  )
  const b = R.start(s)
  assert(b.win)
  assert(R.settle(s, b))
  assert.equal(s.army[0].practice, 15.415)
  assert(mastery.ready(s, s.army[0]))
  const kinds = new Set()
  for (let i = 0; i < 12; i++) {
    const enemy = R.fresh(i + 1)
    enemy.r = i < 6 ? 21 : 41
    R.stage(enemy)
    const unit = enemy.enemy.find((a) => a.order)
    if (!unit) continue
    const battle = R.start(enemy)
    if (battle.events.some((e) => e.a === unit.id && e.kind === unit.pattern.split(' · ')[0]))
      kinds.add(unit.order)
  }
  assert.deepEqual(kinds, new Set(['priest', 'knight', 'court', 'wall']))
})

test('Combat experience applies once per battle, retains overflow and triggers simultaneous promotions', () => {
  const s = R.fresh(14)
  const [a, b] = s.army
  for (const u of [a, b]) Object.assign(u, { abs: R.goal(u) - 1, xp: 90 })
  s.phase = 'battle'
  const result = { r: 1, win: true, kills: [], stats: [] }
  assert(R.settle(s, result))
  assert(!R.settle(s, result))
  assert.equal(s.history.at(-1).xp, 39)
  assert.equal(s.army[2].xp, 39)
  assert(R.next(s))
  for (const u of [a, b]) {
    assert(R.progressReady(s, u))
    s.pending = u.id
    assert(R.evolve(s, 0))
    assert.equal(u.xp, 29)
    assert.equal(u.lv, 2)
  }
  a.abs = R.goal(a) - 1
  s.r = 10
  s.phase = 'battle'
  assert(R.settle(s, { ...result, r: 10 }))
  s.phase = 'prep'
  s.pending = a.id
  assert(R.evolve(s, 1))
  assert.equal(a.lv, 3)
  assert.equal(a.practice, 0.29)
  assert.equal(a.rune, a.el)
  assert.deepEqual([R.battleXP(5, true), R.battleXP(1, false), R.battleXP(20, true)], [50, 15, 100])
})
test('Full common slots keep marks through growth, swap preview, actual swap and mastery', () => {
  const s = R.fresh(1)
  const a = s.army[0]
  a.mark = 8
  s.offer = [{ ...make(-10, 1, 0), mark: 4 }]
  assert.equal(R.invested(R.feed(s, a.id, -10, false)), 2 * R.BASE_PERCENT)
  assert.deepEqual(slots(a), [8])
  s.offer = [{ ...make(-10, 1, 0), mark: 4 }]
  const copy = structuredClone(s)
  const preview = R.swapPreview(s, 0, 2, 1, false)
  assert.deepEqual(s, copy)
  assert.equal(R.replace(s, 0, 2, 1, false).abs, preview.abs)
  assert.deepEqual(slots(a), [8])
  Object.assign(a, dress({ ...a, abs: 26 }, 3))
  assert(R.feed(s, a.id, 3, false))
  assert(a.practice > 0)
  assert.deepEqual(slots(a), [8])
})
test('One percent base health and attack per earned level, with integer rounding', async () => {
  const { spawn } = await import('../battle.mjs')
  const a = make(1, 0, 0)
  const start = spawn(a, 0, 1)
  for (let i = 1; i < 7; i++) {
    const unit = spawn({ ...a, abs: i + 1 }, 0, 1)
    assert.equal(unit.max, Math.round(start.max * (1 + 0.01 * i)))
    assert.equal(unit.atk, Math.round(start.atk * (1 + 0.01 * i)))
  }
})

test('Only second units can be elite, free and stable after save and reserve',()=>{
  const seen = new Set(), legends=new Set(), named=new Set()
  let pairs=0
  for(const seed of [...Array.from({length:4000},(_,i)=>i+1),4370,4835,12246,14561]){
    const s=R.fresh(seed)
    assert(R.draw(s))
    if(!s.offer)continue
    const u=s.offer[0]
    assert(u.g<=2)
    if(!s.twin)continue
    if(seed<=4000) pairs++
    const b=s.twin
    seen.add(b.g)
    if(b.g===4){assert(myth.includes(b.origin));named.add(b.origin)}
    else assert.equal(b.origin,u.origin)
    if(b.g===3)legends.add(b.origin)
    const t=JSON.parse(JSON.stringify(s))
    assert(R.reserve(t))
    assert.deepEqual(t.held,u)
    assert.deepEqual(t.offer[0],b)
    assert(!R.draw(t))
    assert(R.dismissOffer(t))
    assert(!t.offer && !t.twin)
    assert.equal(t.mp,12)
    assert.equal(t.draw,1)
    assert.equal(t.gate,1)
  }
  assert.equal(seen.size,5)
  assert.equal(legends.size,5)
  assert.equal(named.size,3)
  assert(pairs>400 && pairs<560)
})

test('Normal boss seals target only the largest starting formation above threshold', async () => {
  const { sealRule, sealIds } = await import('./raids.mjs')
  const rule = (r, champion, mode='normal') => sealRule({ r, mode, enemy:[{ champion }] })
  const team = (...cells) => cells.map((pos,id)=>({pos,id}))
  assert.deepEqual(sealIds(team(20,21,22,13), rule(40,24)), [2,1,0])
  assert.deepEqual(sealIds(team(20,21,12), rule(40,24)), [])
  assert.deepEqual(sealIds(team(10,11,20,21,43), rule(60,26)), [0,1,2,3])
  assert.deepEqual(sealIds(team(10,11,20,43), rule(60,26)), [])
  for (const mode of ['easy','hard']) assert.equal(rule(40,24,mode), undefined)
  assert.equal(rule(30,24), undefined)
  assert.equal(rule(60,25), undefined)
})

test('Seals fire once on skill two and the final boss gains a single shield', async () => {
  const { pattern } = await import('./raids.mjs')
  const boss = { champion:26, cycle:0, hp:50, max:100, shield:0, seal:[1,3] }
  const hits = []
  const foes = [1,2].map(id=>({id,hp:100,max:100,x:id,y:0}))
  const api = { area(){}, proc(){}, hit(a,u,p,d,name){if(name==='낙인 폭발') hits.push(u.id)} }
  pattern(boss,foes,[],0,api)
  assert.deepEqual(hits,[])
  assert.equal(boss.shield,18)
  for(const t of [100,200,300]) pattern(boss,foes,[],t,api)
  assert.deepEqual(hits,[1])
  assert.equal(boss.shield,18)
})

test('Seal feedback distinguishes deployment, skipped cast, shield and damage', async () => {
  const {sealSummary} = await import('./raids.mjs')
  assert.equal(sealSummary({}), '')
  const b = {r:60,win:false,sealReport:{marked:0,targets:0,damage:0}}
  assert.match(sealSummary(b), /표적 없음/)
  b.sealReport.marked=4
  assert.match(sealSummary(b), /타격 없음/)
  b.sealReport.targets=2
  assert.match(sealSummary(b), /체력 피해 0$/)
  b.sealReport.damage=234
  assert.match(sealSummary(b), /2명 · 체력 피해 234 · 아군 중심 3×3/)
  b.r=40
  assert.match(sealSummary(b), /가로줄마다 2명 이하/)
  b.win=true
  assert.doesNotMatch(sealSummary(b), /이하/)
})

import {pacts, pactRank, activePact} from './pacts.mjs'
test('Legacy expansion refunds once, ordinary victories award zero, progression survives restart',()=>{
 const s=R.fresh(77,null,0,'normal')
 delete s.stoneScale
 Object.assign(s,{stones:21,nodes:['slot1','slot2','training1','luck'],level:6})
 R.upgrade(s)
 assert.equal(s.stones,9)
 assert.equal(s.level,8)
 assert.deepEqual(s.nodes,['training1','luck'])
 R.upgrade(s)
 assert.equal(s.stones,9)
 assert.equal(R.fresh(78,s).stones,9)
 for(const [mode,total] of [['normal',30],['hard',39],['easy',21]]){
  const t=R.fresh(77,null,0,mode)
  let sum=0
  for(t.r=1;t.r<=R.limit(t);t.r++){
   if(t.r%5)assert.equal(R.stoneReward(t,true),0)
   assert.equal(R.stoneReward(t,false),0)
   sum+=R.stoneReward(t,true)
  }
  assert.equal(sum,total)
 }
})
test('Eight exclusive paths have four sequential steps, activation conditions and free changes',()=>{
 const s=R.fresh(22,{stones:136},0,'normal')
 const base=formation(s)[0]
 for(const [i,p] of pacts.entries()){
  const start=10+4*i
  assert(!R.learn(s,start+1))
  for(let j=0;j<4;j++)assert(R.learn(s,start+j))
  assert.equal(pactRank(s,p.id),4)
 }
 assert.equal(s.stones,0)
 assert.equal(activePact(s).id,'lone')
 assert.equal(formation(s)[0].max,Math.round(base.max*1.1))
 const original=structuredClone(s.army)
 for(const [i,p] of pacts.entries()){
  s.army=structuredClone(original)
  s.waveMisses=0
  if(i)assert(R.setPact(s,i))
  if([1,2,5].includes(i)){
   assert.deepEqual(formation(s)[0],base)
   for(let j=4;j<(i===2?8:5);j++)s.army.push({...make(j+1,j%5,0),pos:10*j-39})
   if(i===5)s.army.forEach((u,k)=>u.origin=k)
  }
  if(i===4)s.army.slice(1,3).forEach(u=>u.origin=s.army[0].origin)
  if(i===7){
   assert.deepEqual(formation(s)[0],base)
   s.waveMisses=4
  }
  const u=formation(s)[0]
  assert.equal(activePact(s),p)
  assert([u.max,u.atk,u.interval,u.speed,u.thorns,u.incoming,u.shield].every(Number.isFinite))
  assert([u.traits.불굴,u.traits.정밀,u.traits.희생,u.incoming<base.incoming,u.traits.흡혈,u.traits.복수,u.pactRevive,u.traits.처형][i])
  if(i===7)assert.equal(u.atk,Math.round(base.atk*1.09))
 }
 s.phase='battle'
 assert(!R.setPact(s,2))
 s.phase='end'
 assert(R.resetNodes(s))
 assert.equal(s.stones,136)
 assert(!activePact(s))
})
test('The full-life rescue decision offers mana or protection and cannot farm stones',()=>{
 for(const i of [0,1]){
  const s=R.fresh(7001)
  s.phase='result'
  s.history.push({story:{type:2,id:1}})
  assert(R.answer(s,i))
  assert.equal(s.stones,0)
  assert.equal(s.mp,i?15:18)
  assert.equal(!!s.escort,!!i)
  assert(!R.answer(s,i))
 }
})

test('Rare skeleton casts each new technique only after the corresponding promotion',()=>{
  for(const [job,abs,names] of [
    [0,1,['연속 베기']],
    [1,11,['검격','방패 강타']],
    [3,31,['수호 결계','방패 강타','혼절']],
  ]){
    const s=R.fresh(11)
    s.army=[dress({...s.army[0],origin:0,g:2,abs,pos:23},job)]
    s.enemy=[{id:100,k:6,g:0,lv:1,pos:26,title:'훈련병',pressure:[100000,1]}]
    const events=fight(s,true).events.filter(e=>e.a===s.army[0].id)
    for(const name of ['연속 베기','검격','수호 결계','방패 강타','혼절'])
      assert.equal(events.some(e=>e.kind===name||e.source===name),names.includes(name),job+' '+name)
  }
})
