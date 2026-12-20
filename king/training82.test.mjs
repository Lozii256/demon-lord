import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { dress } from './roster.mjs'
import * as R from './run.mjs'
const html = readFileSync(process.argv[2] || 'play.html', 'utf8')
const key = 'demon-lord-097'
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(18000)
  page.on('pageerror', (err) => errors.push(err.message))
  await page.route('**/*', (r) =>
    r.request().resourceType() === 'document'
      ? r.fulfill({ contentType: 'text/html', body: html })
      : r.abort(),
  )
  await page.goto('http://localhost:3150/')
  const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).s, key)
  const load = async (s, fx = false) => {
    await page.evaluate(
      ([k, s, fx]) => localStorage.setItem(k, JSON.stringify({ s, opt: { instant: false, fx, sound: true, speed: 1 } })),
      [key, s, fx],
    )
    await page.reload()
  }
  const click = (action) => page.click('[data-act="' + action + '"]')
  const shot = async (n) => {
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/field-' + n + '.png' })
    const bad = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '#nodePane[open],#nodePane[open] button,#buffList,.bag,.bagGrid,.window,.pop,#bondGoal,footer,header,#stoneBank',
        ),
      ]
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return (
            r.width &&
            (r.right > innerWidth + 0.01 ||
              r.bottom > innerHeight + 0.01 ||
              r.top < -0.01 ||
              r.left < -0.01 ||
              el.scrollWidth > el.clientWidth + 2 ||
              el.scrollHeight > el.clientHeight + 2)
          )
        })
        .map((el) => el.id || el.outerHTML.slice(0, 40)),
    )
    assert.deepEqual(bad, [], n + ' ' + bad)
  }
  assert.equal((await saved()).mode, 'easy')
  const s = R.fresh(1, undefined, 0, 'easy')
  Object.assign(s.army[0], { abs: 3, xp: 45 })
  await load(s, true)
  assert.match(await page.innerText('#stoneBank'), /군단 노드/)
  await page.click('#stoneBank')
  await shot('nodes82')
  await click('closeNodes')
  await page.click('.gate')
  await page.waitForSelector('.cardBack.unsealing')
  await page.waitForSelector('.portrait')
  assert(await page.isVisible('.side .arrival'))
  assert(!(await page.isVisible('#field .arrival')))
  const offer = await saved()
  const target = page.locator('.actor[data-id="1"]')
  await page.click('.portrait')
  await target.hover()
  await page.waitForSelector('#carry .forecast')
  const gauge = await page.evaluate(() =>
    Array.from(document.querySelectorAll('#carry .xpGauge i'), (e) => e.clientWidth),
  )
  assert(gauge.every((n) => n > 0))
  await shot('preview82')
  await target.click()
  await page.waitForSelector('#inherit')
  assert(!(await page.isChecked('#inherit')))
  await shot('keep82')
  await page.click('#inherit')
  assert(await page.isChecked('#inherit'))
  await shot('take82')
  await page.mouse.click(800, 370, { button: 'right' })
  assert.deepEqual((await saved()).army, offer.army)
  await page.locator('.portrait').dragTo(target)
  await page.click('[data-act^="train:"]')
  let savedUnit = (await saved()).army[0]
  assert.equal(savedUnit.mark, offer.army[0].mark)
  assert.equal(R.invested(savedUnit), 245 + R.trainingGain(offer, offer.offer[0], offer.army[0]).exp)
  await load(offer)
  await target.click()
  await page.click('#inherit')
  await page.click('[data-act^="train:"]')
  assert.equal((await saved()).army[0].mark, offer.offer[0].mark)
  await load(offer)
  await click('replace:0')
  const second = '.actor[data-id="2"]'
  await page.click(second)
  assert(await page.isVisible('#carry img'))
  await page.mouse.click(790, 400, { button: 'right' })
  assert.equal(await page.locator('#carry,.swapPreview').count(), 0)
  assert.deepEqual((await saved()).army, offer.army)
  await click('replace:0')
  await page.click(second)
  await target.click()
  await page.reload()
  assert.deepEqual((await saved()).army, offer.army)
  await click('replace:0')
  await page.click(second)
  await target.click()
  await page.click('[data-act^="swap:"]')
  const swapped = await saved()
  assert(!swapped.army.find((u) => u.id === 2))
  assert.equal(R.invested(swapped.army[0]), R.invested(offer.army[0]))
  assert.equal(swapped.army[0].mark, offer.army[0].mark)
  s.r = 5
  R.stage(s)
  await load(s)
  await page.click('#go')
  const line = page.locator('.speech')
  const text = await line.innerText()
  await page.waitForTimeout(3500)
  assert.equal(await line.innerText(), text)
  await shot('dialogue82')
  await click('talkNext')
  assert.notEqual(await line.innerText(), text)
  await click('talkNext')
  await click('talkNext')
  await click('skipBattle')
  assert((await saved()).history.at(-1).xp)
  const fight = R.fresh(28)
  fight.army[1] = dress({ ...fight.army[1], abs: 23 }, 5)
  fight.army[3] = dress({ ...fight.army[3], abs: 23 }, 6)
  fight.enemy = [16, 26, 36, 28].map((pos, i) => ({
    id: 100 + i,
    k: i === 3 ? 1 : 0,
    g: 0,
    lv: 1,
    pos,
    pressure: [400, 130],
    title: '검사',
  }))
  await load(fight, true)
  await page.evaluate(() => {
    window.hits = []
    new MutationObserver((events) => {
      for (const record of events)
        for (const n of record.addedNodes)
          if (n.matches?.('.aoeHit')) window.hits.push([n.dataset.source, +n.dataset.target])
    }).observe(document.querySelector('#field'), { childList: true })
  })
  await page.click('#go')
  await page.waitForSelector('.sweepWave')
  await page.keyboard.press('Space')
  await shot('spell82')
  await page.keyboard.press('Space')
  await page.waitForSelector('#results', { timeout: 60000 })
  const hits = await page.evaluate(() => window.hits)
  const events = R.start(fight).events
  assert(hits.length > 0)
  for (const [source, id] of hits)
    assert(
      events.some((e) => e.kind === '피해' && e.source === source && e.b === id),
      source + ' ' + id,
    )
  assert.deepEqual(errors, [])
  console.log('PASS EXP, recruit, confirmation, cancel, keep, transfer, dialogue and area hits', hits.length)
} finally {
  await browser.close()
}
