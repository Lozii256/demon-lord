import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import { dress } from './roster.mjs'
import { undead } from '../campaign.mjs'
const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const p = await br.newPage()
  p.setDefaultTimeout(15000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const html = readFileSync(process.argv[2] || 'play.html', 'utf8')
  await p.route('**/*', (r) =>
    r.request().resourceType() === 'document'
      ? r.fulfill({ contentType: 'text/html', body: html })
      : r.abort(),
  )
  await p.goto('http://localhost:3150/')
  const key = 'demon-lord-098'
  const value = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).s, key)
  const load = async (s, fx = false) => {
    await p.evaluate(
      ([s, fx, key]) =>
        localStorage.setItem(key, JSON.stringify({ s, opt: { instant: false, fx, sound: false, auto: false } })),
      [s, fx, key],
    )
    await p.reload()
  }
  const hit = (q) => p.locator(q).first().click()
  const act = (a) => hit('[data-act="' + a + '"]')
  const shot = async (label) => {
    await p.mouse.move(0, 0)
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + label + '.png' })
    const issues = await p.evaluate(() => {
      const bad = []
      const rect = (n) => n.getBoundingClientRect()
      const overlaps = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom
      for (const el of document.querySelectorAll(
        '#routes,#routes button,.heldCard,.rosterActions button,.side,.arrival,#tray,#tray .choice,.reviewBody,.runeGift,.window',
      )) {
        const r = rect(el)
        if (!r.width) continue
        if (
          r.top < 0 ||
          r.bottom > innerHeight + 1 ||
          el.scrollWidth - el.clientWidth > 2 ||
          el.scrollHeight - el.clientHeight > 2
        )
          bad.push([el.id, el.className, el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight])
        if (
          el.matches('button') &&
          !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
        )
          bad.push([el.className, 'blocked'])
      }
      for (const label of document.querySelectorAll('.swapChoices .details small')) {
        if (overlaps(rect(label), rect(label.closest('button').querySelector('.accent'))))
          bad.push(['overlap', label.innerText])
      }
      const buttons = document.querySelector('.rosterActions')
      const tray = document.querySelector('.compareHead')
      if (buttons && tray && overlaps(rect(buttons), rect(tray))) bad.push(['overlap', 'offer actions'])
      const routes = document.querySelector('#routes:not([hidden])')
      if (routes)
        for (const n of document.querySelectorAll(
          '#party,.actor,.round,#bondGoal:not(:empty),#right button',
        )) {
          if (rect(n).width && overlaps(rect(routes), rect(n))) bad.push(['overlap', n.id, n.className])
        }
      return bad
    })
    assert.deepEqual(issues, [], label + ' ' + JSON.stringify(issues))
  }
  for (const width of [1280, 1600, 1920]) {
    await p.setViewportSize({ width, height: (width * 9) / 16 })
    const s = R.fresh(3, undefined, 0, 'easy')
    s.watch=Array.from({length:40},(_,i)=>i)
    await load(s, true)
    await hit('.gate')
    await p.waitForSelector('.reserveAction')
    await act('reserve')
    const a = await value()
    assert(a.held && !a.offer)
    assert.equal(a.mp, 12)
    await p.reload()
    await shot(width + '-saved')
    assert.match(await p.innerText('#reserveShelf'), /빈자리 있음/)
    await hit('.gate')
    await p.waitForSelector('.reserveAction')
    await p.waitForTimeout(490)
    const b = await value()
    await shot(width + '-switch')
    await hit('#routes .heldCard')
    const c = await value()
    assert.equal(c.mp, b.mp)
    assert.deepEqual(c.held, b.offer[0])
    assert.deepEqual(c.offer[0], a.held)
    await hit('.route.raise')
    await p.keyboard.press('Escape')
    assert.deepEqual((await value()).held, c.held)
    const swapWithRoom=async()=>{await act('replace:0');await act('transfer:0:1');await act('swapTarget:1')}
    await swapWithRoom()
    const q = p.locator('[data-act^="swap:"]')
    assert.equal(await q.count(), 1)
    await p.mouse.click(655, 395, { button: 'right' })
    assert.deepEqual((await value()).army, s.army)
    await swapWithRoom()
    await q.click()
    const swapped = await value()
    assert.deepEqual(swapped.held, c.held)
    assert.equal(swapped.army.length, 4)
    if (b.twin) {
      assert.deepEqual(swapped.offer, [b.twin])
      await act("pass")
      await act("discard")
      assert.deepEqual((await value()).held,c.held)
    } else assert(!swapped.offer)
    await hit('#reserveShelf .heldCard')
    await hit('.route.raise')
    await hit('[data-act^="train:"]')
    assert.equal((await value()).mp, 9)
    assert(!(await value()).held)
    const free = structuredClone(a)
    free.mp = 0
    free.stones = 1
    await load(free)
    await hit('#stoneBank')
    await act('learn:0')
    await act('closeNodes')
    await hit('#reserveShelf .heldCard')
    await hit('.route.deploy')
    assert.equal((await value()).army.length, 5)
    assert.equal((await value()).mp, 0)
    const t = R.fresh(3, {})
    t.r = 15
    R.stage(t)
    t.army = [11, 21, 31, 41, 23, 13, 33, 3].map((pos, i) =>
      dress({
        ...undead(
          i + 1,
          [0, 1, 3, 4, 2, 0, 1, 3][i],
          [0, 1, 2, 3, 4, 0, 2, 1][i],
          [0, 1, 2, 3, 4, 1, 1, 1][i],
          pos,
        ),
        mark: i === 2 ? 25 : i,
      }),
    )
    t.next = 9
    t.army[0] = dress({ ...t.army[0], abs: 25 }, 1)
    t.held = dress({ ...undead(-10, 2, 3, 0), mark: 25 })
    t.offer = [dress({ ...undead(-10, 4, 3, 3), mark: 25 })]
    t.gate = 3
    await load(t)
    await shot(width + '-routes')
    await hit('.route.stack')
    assert.match(await p.innerText('.markPlan'),/Lv|각인|성장/)
    await p.keyboard.press('Escape')
    await act('replace:0')
    await shot(width + '-swap')
    await p.keyboard.press('Escape')
    await hit('.route.raise')
    assert.match(await p.innerText('.runeGift'), /혈기/)
    await shot(width + '-rune')
    await hit('[data-act^="train:"]')
    await p.waitForSelector('.evolve')
    assert.match(await p.innerText('.runeGift'), /혈기/)
    await shot(width + '-evolve')
    await act('evolve:0')
    await p.waitForFunction(() => !document.querySelector('#screen').inert)
    assert.equal((await value()).army[0].rune, 3)
    assert.deepEqual((await value()).held, t.held)
    await shot(width + '-peak')
    const max = structuredClone(t)
    max.quick = 2
    max.offer = [dress({ ...undead(-10, 2, 4, 2), mark: 25 })]
    await load(max)
    await shot(width + '-myth')
    assert(await p.isVisible('.fastHint'))
    console.log('PASS', width)
  }
  assert.deepEqual(errors, [])
} finally {
  await br.close()
}
