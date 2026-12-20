import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import { dress } from './roster.mjs'
import { undead } from '../campaign.mjs'
import { sockets } from './imprint.mjs'
const html = readFileSync(process.argv[2] || 'play.html', 'utf8')
const key = 'demon-lord-097',
  legacy = 'demon-lord-092'
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true })
  p.setDefaultTimeout(45000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (r) =>
    r.request().resourceType() === 'document'
      ? r.fulfill({ contentType: 'text/html', body: html })
      : r.abort(),
  )
  const url = 'http://localhost:3150/soulbound/v0.9.7/'
  const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).s, key)
  const load = async (s) => {
    await p.evaluate(
      ([k, s]) =>
        localStorage.setItem(k, JSON.stringify({ s, opt: { instant: false, sound: false, fx: false, auto: false } })),
      [key, s],
    )
    await p.reload()
  }
  const hit = (a) =>
    p
      .locator('[data-act="' + a + '"]')
      .first()
      .click()
  const row = (id) => p.locator('.compareRow[data-soldier="' + id + '"]')
  const shot = async (n) => {
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' })
    const clipped = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          '#tray,.miniParty button,.miniParty small,.reviewBody,.reviewActions button,.swapLinks,.window,.route',
        ),
      ]
        .filter((e) => {
          const r = e.getBoundingClientRect()
          return (
            r.width &&
            (r.bottom > innerHeight + 1 ||
              r.top < 0 ||
              e.scrollWidth > e.clientWidth + 2 ||
              e.scrollHeight > e.clientHeight + 2)
          )
        })
        .map((e) => [
          e.className,
          e.innerText.slice(0, 30),
          e.scrollWidth - e.clientWidth,
          e.scrollHeight - e.clientHeight,
        ]),
    )
    assert.deepEqual(clipped, [], n + ' ' + JSON.stringify(clipped))
  }
  const old = R.fresh(200, {}, 0, 'hard')
  old.mp = 77
  const original = JSON.stringify({ s: old, opt: { instant: false, sound: false } })
  await p.addInitScript(
    ([key, text]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, text)
    },
    [legacy, original],
  )
  await p.goto(url)
  assert.equal((await saved()).mp, 15)
  assert.equal((await saved()).mode, 'easy')
  const s = R.fresh(21, {}, 0, 'normal')
  s.army[0].mark = 3
  s.army[1].mark = 3
  s.army[2] = dress({ ...s.army[2], origin: 0, g: 2, abs: 11, xp: 65, mark: 5, transfers: [3] }, 2)
  s.army[0].mark = 1
  s.offer = [{ ...dress(undead(-10, 0, 0, 2)), mark: 3 }]
  await load(s)
  await shot('three-gains')
  for (const [id, mult] of [
    [1, 3],
    [2, 2],
    [3, 4],
  ]) {
    const amount = (mult * R.BASE_PERCENT) / 100
    assert((await row(id).innerText()).includes('+' + amount + ' LV'))
    const reason = ['', '동족 보너스', '', '동일 각인 보너스'][id]
    assert((await row(id).innerText()).includes(reason))
    await row(id).click()
    assert((await p.innerText('.xpCaption')).includes('+' + amount + ' LV'))
    if (id === 3) await p.check('#inherit')
    await hit('train:' + id + ':-10')
    await p.reload()
    const after = await saved()
    assert(!after.offer)
    const v = R.estimate(s, id, -10, id === 3)
    assert.equal(R.invested(R.get(after, id)), R.invested(v))
    assert.deepEqual(sockets(R.get(after, id)), sockets(v))
    await load(s)
  }
  console.log('PASS three benefits, preview, actual, reload')
  const u = s.army[0]
  Object.assign(u, dress({ ...u, abs: 16, xp: 50, mark: 0 }, 1))
  s.offer[0].origin = 4
  s.offer[0] = dress(s.offer[0])
  await load(s)
  const originalPaid = await saved()
  const swap = async (target) => {
    await hit('replace:0')
    await hit('transfer:0:1')
    if (target === 1) await hit('swapTarget:1')
    else await p.click('.actor[data-act="unit:' + target + '"]')
  }
  await swap(1)
  assert.match(await p.innerText('.upgradeNote'), /1085 EXP · 손실 465 EXP/)
  assert.match(await p.innerText('.upgradeNote'), /진화 가능/)
  await shot('swap-review')
  await p.mouse.click(750, 305, { button: 'right' })
  assert.deepEqual(await saved(), originalPaid)
  await swap(2)
  await p.reload()
  assert.deepEqual(await saved(), originalPaid)
  await swap(2)
  await p.check('#inherit')
  await hit('swap:0:1:2')
  await p.reload()
  const ready = await saved()
  assert.equal(ready.pending, 2)
  assert(!ready.offer && !R.get(ready, 1))
  assert.equal(R.invested(R.get(ready, 2)), 1085)
  assert.equal(R.invested(R.get(ready, 5)), 0)
  assert.equal(R.get(ready, 2).mark, 0)
  await hit('evolve:1')
  await p.waitForFunction(() => !document.querySelector('#screen').inert)
  assert.equal(R.get(await saved(), 2).job, 2)
  console.log('PASS cancel, reload, transfer to other soldier, choose evolution')
  function seedCase(check, mirror = false) {
    for (let seed = 1; seed <= 1000; seed++) {
      const start = R.fresh(seed, {}, 0, 'easy')
      if (mirror) start.artifacts = ['mirror']
      const t = structuredClone(start)
      R.draw(t)
      if (!t.offer || !check(t)) continue
      const c = t.offer[0]
      for (const a of start.army) a.mark = (c.mark + 1) % 27
      start.quick = 1
      start.autoGrades = [0, 1]
      return [start, c]
    }
    throw Error('fixture')
  }
  const common = (t) => t.offer[0].origin === 0 && t.offer[0].g === 0
  for (const kind of ['normal', 'match', 'max', 'incoming', 'removed', 'evolve', 'rare', 'twin']) {
    const [start, card] = seedCase(
      kind === 'rare'
        ? (t) => t.offer[0].g >= 2
        : kind === 'twin'
          ? (t) => !!t.twin && t.offer[0].g < 2
          : common,
      kind === 'twin',
    )
    if (kind === 'match' || kind === 'max') start.army[0].mark = card.mark
    if (kind === 'max') start.army[0].markLevels = { [card.mark]: 3 }
    if (kind === 'incoming') start.watch = [card.mark]
    if (kind === 'removed') start.watch = [start.army[0].mark]
    if (kind === 'evolve') start.army[0].abs = 7
    await load(start)
    await p.click('.gate')
    const ordinary = kind === 'normal' || kind === 'twin'
    await p.waitForSelector(ordinary ? '#inherit' : '.compareRow')
    const now = await saved()
    assert.equal(now.mp, 12)
    assert.equal(now.draw, 1)
    assert.deepEqual(now.army, start.army)
    assert.equal(await p.locator('#inherit').count(), ordinary ? 1 : 0)
    if (!ordinary) assert(now.stopChain, kind)
    if (kind === 'twin') {
      await p.click('.nextDraw')
      await p.waitForSelector('.tag95:has-text("두 번째")')
      const extra = await saved()
      assert.equal(extra.draw,1)
      assert.equal(extra.mp,12)
      assert.equal(extra.offer[0].id,-11)
    }
    if (kind === 'normal') {
      assert(!(await p.isChecked('#inherit')))
      await p.click('.nextDraw')
      await p.waitForFunction(() => !document.querySelector('#screen').inert)
      const repeat = await saved()
      assert.equal(repeat.draw, 2)
      assert.equal(repeat.mp, 9)
      assert.equal(R.invested(repeat.army[0]), 3 * R.BASE_PERCENT)
    }
    console.log('PASS quick', kind)
  }
  assert.equal(await p.evaluate((k) => localStorage.getItem(k), legacy), original)
  assert.deepEqual(errors, [])
  console.log('PASS isolated v092 save')
} finally {
  await browser.close()
}
