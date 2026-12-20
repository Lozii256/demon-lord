import {undead} from '../campaign.mjs'
import { dress } from './roster.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { effectText, slots } from './imprint.mjs'
import { formation } from '../battle.mjs'
import * as R from './run.mjs'
const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
const key = 'demon-lord-098'
const html = readFileSync(process.argv[2] || 'play.html', 'utf8')
const errors = []
try {
  const p = await br.newPage({ viewport: { width: 1366, height: 768 } })
  p.setDefaultTimeout(22500)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (r) =>
    r.request().resourceType() === 'document'
      ? r.fulfill({ body: html, contentType: 'text/html' })
      : r.abort(),
  )
  await p.goto('http://localhost:3150/')
  const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).s, key)
  const reset = async (s, fx = false) => {
    await p.evaluate(
      ([key, s, fx]) =>
        localStorage.setItem(key, JSON.stringify({ s, opt: { instant: false, fx, sound: false, auto: false } })),
      [key, s, fx],
    )
    await p.reload()
  }
  const shot = async (n) => {
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' })
    const clipped = await p.evaluate(() =>
      [...document.querySelectorAll('#tray,#results,.reviewBody,.reviewBody button,.rewardStrip')]
        .filter(
          (el) =>
            el.clientWidth && (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2),
        )
        .map((el) => [el.id, el.className, el.scrollHeight - el.clientHeight]),
    )
    assert.deepEqual(clipped, [], n + ' overflow ' + JSON.stringify(clipped))
  }
  const actor = (n) => '.actor[data-id="' + n + '"]',
    train = '[data-act^="train:"]'
  let clicks = 0
  const click = async (q) => {
    await p.click(q)
    clicks++
  }
  const start = () => R.fresh(11, undefined, 0, 'easy')
  const runs = []
  for (const repeat of [false, true]) {
    await reset(start(), true)
    clicks = 0
    for (let i = 0; i < 3; i++) {
      if (!repeat || i === 0) {
        await click('.gate')
        await p.waitForSelector('.portrait')
        await p.waitForTimeout(480)
        await click(actor(1))
      }
      await p.waitForSelector('#inherit')
      assert(!(await p.isChecked('#inherit')))
      assert.equal(R.invested((await saved()).army[0]), [0, 2, 5][i] * R.BASE_PERCENT)
      if (i === 0) await shot('review')
      if (i === 2) assert.equal(await p.locator('.nextDraw').count(), 0)
      await click(repeat && i !== 2 ? '.nextDraw' : train)
    }
    const s = await saved()
    assert.equal(s.draw, 3)
    assert.equal(s.mp, 6)
    assert.equal(R.invested(s.army[0]), 7 * R.BASE_PERCENT)
    assert.equal(clicks, repeat ? 5 : 9)
    console.log('confirm and draw', repeat, clicks, s.mp, s.army[0].abs)
    runs.push(s)
  }
  assert.deepEqual(runs[0], runs[1])
  await reset(start())
  await click('.gate')
  await click(actor(1))
  await click('#inherit')
  assert(await p.isChecked('#inherit'))
  await click('#party [data-soldier="2"]')
  assert(!(await p.isChecked('#inherit')))
  assert(await p.isVisible('[data-act^="train:2:"]'))
  await p.mouse.click(710, 350, { button: 'right' })
  assert.deepEqual((await saved()).army, start().army)
  assert.equal((await saved()).mp, 12)
  await click(actor(1))
  await click('.nextDraw')
  await p.waitForSelector('#inherit')
  await p.reload()
  assert(await p.isVisible('.portrait'))
  assert.equal(R.invested((await saved()).army[0]), 2 * R.BASE_PERCENT)
  assert.equal((await saved()).mp, 9)
  for (const seed of [6001, 9]) {
    await reset(R.fresh(seed, undefined, 0, 'easy'))
    await click('.gate')
    await click(actor(1))
    await click('.nextDraw')
    await click('.nextDraw')
    await p.waitForFunction(() => !document.querySelector('#screen').inert)
    const s = await saved()
    assert.equal(s.mp, 6)
    assert.equal(R.invested(s.army[0]), 5 * R.BASE_PERCENT)
    if (seed === 6001) assert(s.offer[0].g === 2 && (await p.isVisible('.portrait')))
    else assert(!s.offer)
    assert.equal(await p.locator('#inherit').count(), 0)
  }
  for (const [g, born, transfers, incoming, removed] of [
    [0, 3, [], 0, 3],
    [2, 3, [1], 0, null],
    [4, 25, [24, 22, 26, 10], 23, 24],
    [4, 0, [20, 0, 0, 5], 0, 'blocked'],
  ]) {
    const s = start()
    R.draw(s)
    Object.assign(s.army[0], { g, mark: born, transfers })
    s.offer[0].mark = incoming
    await reset(s)
    await click(actor(1))
    const pair = p.locator('.markPair .markLine')
    assert.equal(await pair.count(), 2)
    if (removed === 'blocked') {
      assert(await p.isDisabled('#inherit'))
      continue
    }
    if (removed == null) {
      assert.match(await pair.last().innerText(), /빈 슬롯에 추가/)
      assert((await pair.first().innerText()).includes(effectText(born).split(' · ')[0]))
    }
    else assert((await pair.first().innerText()).includes(effectText(removed).split(' · ')[0]))
    assert((await pair.last().innerText()).includes(effectText(incoming).split(' · ')[0]))
    await shot('compare' + g)
    await click('#inherit')
    await shot('transfer' + g)
    await click(train)
    assert.deepEqual(
      slots((await saved()).army[0]),
      g ? [born, ...transfers.slice(-(g - 1)), incoming] : [incoming],
    )
  }
  const demo = start()
  demo.army[0]={...dress(undead(1,4,0,0,23)),mark:11}
  demo.offer=[{...dress(undead(-10,4,1,0)),mark:19}]
  await reset(demo)
  await click(actor(1))
  assert(await p.isChecked('#keepMark'))
  assert.match(await p.innerText('.markPlan'),/폭주 Lv.1 유지/)
  await shot('keep-rage')
  await click('.markPair .markLine:last-child')
  assert.match(await p.innerText('.markPlan'),/폭주 Lv.1 → 마력 역류 Lv.1 교체/)
  await shot('take-reflux')
  await click(train)
  assert.deepEqual(slots((await saved()).army[0]),[19])
  const example = start()
  example.army[0].mark=21
  example.offer=[{...dress(undead(-10,1,2,0)),mark:15}]
  await reset(example)
  await click('[data-act="replace:0"]')
  await click('[data-act="transfer:0:1"]')
  await click('[data-act="swapTarget:1"]')
  assert.match(await p.innerText('.markPair .markLine:first-child'),/수호/)
  assert.match(await p.innerText('.markPair .markLine:last-child'),/과잉 치유/)
  await click('.markPair .markLine:last-child')
  assert.match(await p.innerText('.markPlan'),/수호 Lv.1 · 과잉 치유 Lv.1/)
  await shot('incoming-guard')
  await click('.ownedMarks')
  assert.match(await p.innerText('.ownedList'),/14%/)
  await p.keyboard.press('Escape')
  assert(await p.isChecked('#inherit'))
  await click('[data-act="swap:0:1:0"]')
  assert.deepEqual(slots((await saved()).army.find(u=>u.g===2)),[15,21])
  console.log('PASS guard retained and overheal added')
  const swap = R.fresh(6001, undefined, 0, 'easy')
  R.draw(swap)
  await reset(swap)
  await click('[data-act="replace:0"]')
  await click(actor(2))
  await click(actor(3))
  await click(actor(1))
  const beforeHP = formation(swap).find((u) => u.id === 1).max
  const change = await p.innerText('.upgradeNote')
  await click('[data-act="swap:0:2:1"]')
  const afterHP = formation(await saved()).find((u) => u.id === 1).max
  assert(change.includes('체력 ' + beforeHP + ' → ' + afterHP), change)
  console.log('swap with new kinship', beforeHP, afterHP)
  const f = start()
  f.army[0] = dress({ ...f.army[0], abs: 26 }, 3)
  Object.assign(f.army[1], { xp: 80, abs: R.goal(f.army[1]) - 1 })
  await reset(f)
  await click('#go')
  await click('[data-act="skipBattle"]')
  await p.waitForSelector('#results')
  await shot('rewards')
  assert.match(await p.innerText('.resultHeading'), /1지역 1 \/ 10 웨이브/)
  assert.equal(await p.locator('.levelGains span').count(), 1)
  assert.match(await p.innerText('.levelGains'), /진화/)
  const log = (await saved()).history.at(-1)
  assert.deepEqual(
    await p.locator('.rewardStrip>span').evaluateAll((ns) => ns.map((n) => n.innerText.trim())),
    ['+' + log.mp + ' MP', '마석 +' + log.stones, '1~2성 +30 EXP', '3성 숙련 +1.25'],
  )
  assert(!(await p.innerText('.heroLine')).includes('숙련'))
  assert.deepEqual(errors, [])
  console.log('PASS controls')
} finally {
  await br.close()
}
