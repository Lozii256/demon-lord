// The same driver imports either immutable v088 or the release candidate.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const [root = '.', worker = '0', workers = '1', count = '100'] = process.argv.slice(2)
const load = (name) => import(pathToFileURL(root + '/' + name + '.mjs'))
const R = await load('run'),
  M = await load('mastery'),
  I = await load('imprint'),
  P = await load('simulate'),
  G = await load('gate')
// Optional counterfactual: price an existing v088 exchange at the v089 rate,
// without applying the projection or changing a single v088 decision.
const transferAudit = process.env.QUOTE_SWAPS ? await import('./run.mjs') : null
if (transferAudit) assert(R.transferLV)
function trial(mode, seed, policy) {
  const [cap, rank, bank] = { easy: [4, 0, 0], normal: [6, 2, 17], hard: [8, 4, 0] }[mode]
  const nodes = [...R.nodes.slice(0, cap - 4), ...R.trainingNodes.slice(0, rank)].map((n) => n.id)
  const s = R.fresh(seed, { nodes, stones: bank }, 0, mode)
  const points = [],
    c = { feeds: 0, kin: 0, match: 0, swaps: 0 }
  let first = null
  function evolve() {
    while (s.pending) {
      const a = R.get(s, s.pending)
      assert(R.evolve(s, P.path(s, a, 'even')))
      if (a.lv === 3) first ??= s.r
    }
  }
  while (s.phase === 'prep') {
    while (R.slotLimit(s) < 8 && R.learn(s, R.slotLimit(s) - 4)) {}
    while (s.offer || (s.mp >= G.drawCost(s) && (R.free(s) || s.army.some(M.eligible)))) {
      if (!s.offer) assert(R.draw(s, s.gate === 3 ? 'safe' : undefined))
      if (!s.offer) continue
      const b = s.offer[0]
      const { swap } = P.plan(s, 'summon')
      const same = (a) => a.origin === b.origin,
        mark = (a) => I.slots(a).includes(b.mark)
      const priority = (a) =>
        policy === 'grade'
          ? a.g
          : policy === 'kin'
            ? Number(same(a)) * 2 + Number(same(a) && mark(a))
            : Number(mark(a)) + (a.lv < 3 ? 1 : 0)
      const score = (a) =>
        a.lv === 3
          ? 2 + (a.practice || 0) / M.milestones(s)[2]
          : (a.abs - 1 + (a.xp || 0) / 100) / G.limits[a.g][1]
      const a = s.army
        .filter((u) => M.canTrain(s, u))
        .sort((x, y) => priority(y) - priority(x) || score(x) - score(y) || x.id - y.id)[0]
      if (R.free(s)) assert(R.recruit(s, 0))
      else if (swap && (policy === 'grade' || b.g >= 3 || swap.lv === 1)) {
        if (transferAudit) {
          const original = (R.transferLV(swap, b) - b.abs) * 100
          const { budget, exp, lost } = transferAudit.transfer(s, swap, b)
          console.error(
            [mode, policy, seed, s.r, swap.lv, budget, original, budget - original, exp, lost].join(','),
          )
        }
        assert(R.replace(s, 0, swap.id, 0, true))
        c.swaps++
      } else if (a) {
        c.feeds++
        if (same(a)) {
          c.kin++
          if (mark(a)) c.match++
        }
        const plan = I.planMarks(a, b.mark)
        const inherit = policy !== 'balance' || mark(a) || (a.g > 0 && plan.removed == null)
        assert(R.feed(s, a.id, b.id, inherit))
      } else assert(R.dismissOffer(s))
      evolve()
    }
    const round = s.r
    const b = R.start(s, false)
    if ([5, 10, 20, 30, 40, 60, 90].includes(round)) {
      const units = s.found.reduce((a, b) => a + b, 0)
      points.push({
        round,
        ...c,
        draw: s.draw,
        units,
        success: units / s.draw,
        grades: [...s.found],
        two: s.army.filter((a) => a.lv === 2).length,
        three: s.army.filter((a) => a.lv === 3).length,
        first,
        mp: s.mp,
        boss: +b.win,
      })
    }
    assert(R.settle(s, b))
    P.settleDecisions(s, 'even')
    if (R.next(s)) {
      for (const a of s.army)
        while (R.progressReady(s, a)) {
          s.pending = a.id
          evolve()
        }
    } else assert.equal(s.phase, 'end')
  }
  return { mode, policy, seed, first, round: s.r, clear: +s.history.at(-1).win, points }
}
for (let i = +worker; i < 9 * +count; i += +workers) {
  const mode = ['easy', 'normal', 'hard'][i % 3],
    policy = ['grade', 'kin', 'balance'][Math.floor(i / 3) % 3]
  console.log(JSON.stringify(trial(mode, 7001 + Math.floor(i / 9), policy)))
}
