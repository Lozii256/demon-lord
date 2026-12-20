import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import { undead } from '../campaign.mjs'
import { dress } from './roster.mjs'
import { slots, levelOf, sockets } from './imprint.mjs'
const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
const html = readFileSync(new URL('./play.html', import.meta.url), 'utf8')
const key = 'demon-lord-092'
try {
  for (const width of [1280, 1920]) {
    const p = await br.newPage({ viewport: { width, height: (width * 9) / 16 } })
    p.setDefaultTimeout(22000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
    await p.goto('http://localhost:3150/')
    const state = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).s, key)
    const load = async (s) => {
      await p.evaluate(
        ([key, s]) => localStorage.setItem(key, JSON.stringify({ s, opt: { instant: false, fx: false, sound: false } })),
        [key, s],
      )
      await p.reload()
    }
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + '/' + width + '-' + name + '.png' })
      const bad = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            '#quick,.markLine,.window,.markOptions button,.compareRow,.march button',
          ),
        ]
          .filter((n) => {
            const b = n.getBoundingClientRect()
            return (
              n.scrollHeight > n.clientHeight + 2 ||
              n.scrollWidth > n.clientWidth + 2 ||
              b.top < 0 ||
              b.bottom > innerHeight ||
              b.left < 0 ||
              b.right > innerWidth
            )
          })
          .map((n) => [n.className, n.scrollHeight - n.clientHeight, n.innerText.slice(0, 28)]),
      )
      assert.deepEqual(bad, [], name + ' ' + JSON.stringify(bad))
    }
    const click = (act) => p.click('[data-act="' + act + '"]')
    const s = R.fresh(8, {}, 0, 'easy')
    const carrier = (g, mark, transfers = []) => ({ ...dress(undead(1, 0, g, 2, 23)), mark, transfers })
    const give = (mark) => {
      s.offer = [{ ...dress(undead(-10, 1, 0, 0)), mark }]
    }
    const open = () => p.click('.compareRow[data-soldier="1"]')
    const confirm = () => click('train:1:-10')
    const saveArmy = async () => {
      await p.reload()
      return (await state()).army[0]
    }
    // Two legacy copies occupied separate sockets. They now occupy one levelled socket.
    s.army[0] = carrier(2, 0, [1, 0])
    give(0)
    await load(s)
    assert.deepEqual(slots((await state()).army[0]), [0, 1])
    await open()
    assert(!(await p.isChecked('#inherit')))
    await confirm()
    let unit = await saveArmy()
    assert.equal(levelOf(unit, 0), 2)
    assert.equal(R.invested(unit), R.BASE_PERCENT * 2)
    await load(s)
    await shot('invite')
    await p.click('.route.stack')
    assert(await p.isChecked('#inherit'))
    assert.match(await p.innerText('.markPair'), /48%/)
    await shot('confirm')
    await p.keyboard.press('Escape')
    assert((await state()).offer)
    await p.click('.route.stack')
    await confirm()
    unit = await saveArmy()
    assert.deepEqual(slots(unit), [0, 1])
    assert.equal(levelOf(unit, 0), 3)
    assert.equal(levelOf(unit, 1), 1)
    assert.equal(R.invested(unit), R.BASE_PERCENT * 2)
    await p.click('#party [data-soldier="1"]')
    assert.equal(await p.locator('#quick .markLine').count(), 2)
    assert.match(await p.innerText('#quick'), /Lv\.3 MAX/)
    await shot('rare')
    s.army[0] = unit
    await load(s)
    await open()
    assert(await p.isDisabled('#inherit'))
    await confirm()
    unit = await saveArmy()
    assert.equal(R.invested(unit), R.BASE_PERCENT * 4)
    assert.equal(levelOf(unit, 0), 3)
    // Common can level the only slot, and can also replace it.
    s.army[0] = carrier(0, 0)
    await load(s)
    await p.click('.route.stack')
    assert(await p.isChecked('#inherit'))
    await confirm()
    assert.equal(levelOf(await saveArmy(), 0), 2)
    s.army[0] = carrier(4, 17, [19, 21, 25, 24])
    s.army[0].markLevels = { 17: 3, 19: 3, 21: 3, 25: 3, 24: 2 }
    give(24)
    await load(s)
    await p.click('.route.stack')
    await shot('fifth')
    await confirm()
    unit = await saveArmy()
    assert.deepEqual(
      sockets(unit).map((r) => r.level),
      [3, 3, 3, 3, 3],
    )
    await p.click('#party [data-soldier="1"]')
    assert.equal(await p.locator('#quick .markLine').count(), 5)
    const badges = p.locator('#party [data-soldier="1"] .notch')
    assert.deepEqual(await badges.allTextContents(), Array(5).fill('3'))
    assert(
      await badges.evaluateAll((nodes) => {
        const boxes = nodes.map((n) => n.getBoundingClientRect())
        const rail = nodes[0].parentElement.getBoundingClientRect()
        return boxes.every(
          (b, i) =>
            b.width > 0 &&
            b.top >= rail.top - 1 &&
            b.bottom <= rail.bottom + 1 &&
            b.left >= rail.left - 1 &&
            b.right <= rail.right + 1 &&
            (!i || b.left >= boxes[i - 1].right),
        )
      }),
    )
    await shot('marks')
    await click('clear')
    await p.click('#shop')
    assert.equal(await p.locator('[data-act=inscriptionShop]').count(), 0)
    await click('equip:0')
    assert.deepEqual(slots((await state()).army[0]), [17, 19, 21, 25, 24])
    await click('back')
    const next = await state()
    next.offer = [{ ...s.offer[0], mark: 8 }]
    await load(next)
    await p.locator('[data-pick="0"] .bio').dragTo(p.locator('.actor[data-id="1"]'))
    await p.check('#inherit')
    await confirm()
    const swapped = await saveArmy()
    assert.deepEqual(slots(swapped), [17, 21, 25, 24, 8])
    assert.deepEqual(
      sockets(swapped).map((r) => r.level),
      [3, 3, 3, 3, 1],
    )
    const before = await state()
    await click('difficulty')
    await shot('difficulty')
    await click('chooseMode:2')
    await p.keyboard.press('Escape')
    await p.keyboard.press('Escape')
    assert.deepEqual(await state(), before)
    assert.deepEqual(errors, [])
    console.log('PASS', width, 'common, mythic, duplicate, oldest, shop, reload, cancel')
    await p.close()
  }
} finally {
  await br.close()
}
