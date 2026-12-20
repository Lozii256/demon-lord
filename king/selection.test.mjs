import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as C from '../campaign.mjs'
import { dress } from './roster.mjs'

const html = readFileSync(process.argv[2] || new URL('./play.html', import.meta.url), 'utf8')
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const key = 'demon-lord-092'
  const errors = []
  const p = await browser.newPage()
  p.setDefaultTimeout(4000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (r) =>
    r.request().resourceType() === 'document'
      ? r.fulfill({ contentType: 'text/html', body: html })
      : r.abort(),
  )
  await p.goto('http://localhost:3150/')
  const load = async (s) => {
    await p.evaluate(
      ([key, s]) =>
        localStorage.setItem(key, JSON.stringify({ s, opt: { instant: false, sound: false, fx: false, speed: 1 } })),
      [key, s],
    )
    await p.reload()
  }
  const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).s, key)
  const hit = async (q) => p.locator(q).click()
  const act = (a) => hit('[data-act="' + a + '"]')
  const group = (id, cls) => p.locator('[data-soldier="' + id + '"].' + cls)
  const selected = async (id) => {
    for (const area of ['#tray', '#party', '#field .actor']) {
      const selector = area + (area === '#field .actor' ? '' : ' ') + '.chosen'
      assert.deepEqual(
        await p.locator(selector).evaluateAll((els) => els.map((x) => +x.dataset.soldier)),
        [id],
        selector,
      )
    }
  }
  const s = R.fresh(10)
  s.r = 15
  s.enemy = C.encounter(s)
  s.nodes = R.nodes.map((n) => n.id)
  R.stage(s)
  s.army = [11, 21, 31, 41, 23, 13, 33, 3].map((pos, i) =>
    dress({
      ...C.undead(i + 1, [0, 1, 3, 4, 2, 0, 1, 3][i], [0, 1, 2, 3, 4, 0, 2, 1][i], i % 5, pos),
      mark: i,
      inherited: (i + 1) % 6,
      locked: i === 0,
    }),
  )
  s.next = 9
  const offer = [dress({ ...C.undead(-10, 1, 2, 0), mark: 2 })]
  for (const width of [1280, 1600, 1920]) {
    await p.setViewportSize({ width, height: (width * 9) / 16 })
    const shot = async (name) => {
      await p.mouse.move(0, 0)
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + '/' + width + '-' + name + '.png' })
      const bad = await p.evaluate(() =>
        [...document.querySelectorAll('#tray,#tray button,#tray .details,#quick,#tray .soldierSummary')]
          .filter((n) => n.scrollWidth > n.clientWidth + 2 || n.scrollHeight > n.clientHeight + 2)
          .map((n) => [n.className, n.scrollHeight, n.clientHeight, n.scrollWidth, n.clientWidth]),
      )
      assert.deepEqual(bad, [], name + ' overflow')
      const missed = await p.evaluate(() =>
        [...document.querySelectorAll('#tray button,#party button')]
          .filter((b) => {
            const r = b.getBoundingClientRect()
            return r.width && !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          })
          .map((n) => n.dataset.act),
      )
      assert.deepEqual(missed, [], name + ' covered buttons')
    }
    const preview = structuredClone(s)
    preview.army[0].abs = R.goal(preview.army[0]) - 1
    await load(preview)
    const first = p.locator('#party [data-soldier="1"]')
    assert.equal(await first.locator('.near .railLevel').innerText(), 'LV 7/8')
    assert.deepEqual(
      await p.locator('#party .railMarks').evaluateAll((ns) => ns.map((n) => n.textContent.length).sort()),
      [1, 1, 2, 2, 3, 3, 4, 5],
    )
    await shot('roster')
    assert(
      await p.evaluate(() => {
        const top = document.querySelector('#party').getBoundingClientRect().top
        return [...document.querySelectorAll('#field .actor img')].every(
          (n) => n.getBoundingClientRect().bottom <= top,
        )
      }),
      'bottom row overlaps roster',
    )
    await load({ ...preview, offer })
    assert.match(await first.locator('.ready .railLevel').innerText(), /↑/)
    await load({ ...s, offer })
    assert.equal(await p.locator('#party button').count(), 8)
    await act('replace:0')
    await shot('swap')
    assert(await p.isDisabled('[data-act="transfer:0:1"]'))
    for (const selector of ['#party button', '#tray .choice']) {
      const colors = await p
        .locator(selector)
        .evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).borderLeftColor))
      assert.equal(new Set(colors).size, 5)
    }
    assert.equal(
      new Set(
        await p
          .locator('#tray .unitName')
          .evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).color)),
      ).size,
      5,
    )
    for (const q of ['#tray .choice', '.actor', '#party button']) {
      await p.hover(q + '[data-soldier="6"]')
      assert.equal(await group(6, 'linked').count(), 3)
      assert.equal(await group(1, 'linked').count(), 0)
    }
    await act('transfer:0:6')
    await selected(6)
    await shot('transfer')
    await hit('.actor[data-id="3"]')
    await selected(3)
    assert(
      await p.evaluate(() =>
        ['#party .chosen', '#tray .chosen'].every((q) => {
          const node = document.querySelector(q)
          const style = getComputedStyle(node)
          return (
            style.outlineColor === 'rgb(255, 255, 255)' &&
            style.outlineStyle === 'solid' &&
            style.borderLeftColor !== style.outlineColor &&
            getComputedStyle(node, '::after').content.includes('✓') &&
            node.getAttribute('aria-pressed') === 'true'
          )
        }),
      ),
    )
    assert.equal(await group(6, 'returning').count(), 3)
    assert.equal(await group(3, 'receiving').count(), 3)
    await shot('received')

    assert(!(await p.isChecked('#inherit')))
    await p.mouse.click(720, 400, { button: 'right' })
    assert.equal(await p.locator('.swapPreview,#carry,.returning,.receiving,.chosen').count(), 0)
    assert.deepEqual(
      (await saved()).army.map((u) => u.id),
      s.army.map((u) => u.id),
    )
    await act('replace:0')
    await hit('#party [data-soldier="6"]')
    await selected(6)
    await hit('#party [data-soldier="6"]')
    await act('swap:0:6:0')
    assert.deepEqual((await saved()).army.map((u) => u.id).sort(), [1, 2, 3, 4, 5, 7, 8, 9])
    await load(s)
    await hit('.icon[data-act="panel:0"]')
    await hit('#right [data-soldier="3"]')
    assert.equal(await group(3, 'chosen').count(), 3)
    await shot('party')
    await hit('.icon[data-act="panel:0"]')
    await hit('.actor[data-id="2"]')
    await act('grow:2')
    await selected(2)
    await shot('growth')
    await hit('#party [data-soldier="6"]')
    await selected(2)
    assert(await p.isVisible('#inherit'))
    await shot('donor')
    await p.keyboard.press('Escape')
    await selected(2)
    await p.keyboard.press('Escape')
    assert.equal(await p.locator('.chosen,.receiving,.returning').count(), 0)
    assert.deepEqual(
      (await saved()).army.map((u) => u.pos),
      s.army.map((u) => u.pos),
    )
    await hit('#go')
    if (await p.locator('[data-act=skipTalk]').count()) await act('skipTalk')
    await hit('[data-cast="2"]')
    await selected(2)
    await hit('#party [data-soldier="4"]')
    await selected(4)
    await shot('combat')
    await act('skipBattle')
    assert.equal(await p.locator('.chosen').count(), 0)
    const veterans = { ...s, army: s.army.map((a, i) => dress({ ...a, abs: 30 }, i === 1 ? 4 : 3)) }
    await load({ ...veterans, offer })
    await act('replace:0')
    await shot('veterans')
    await act('transfer:0:2')
    await shot('veteranSwap')
    const retiring = structuredClone(s)
    retiring.army[2] = dress(
      { ...retiring.army[2], abs: 31, practice: 56.25, paths: [1, 0], mark: 25, transfers: [18, 26] },
      3,
    )
    await load({ ...retiring, offer: [{ ...offer[0], g: 0 }] })
    await act('replace:0')
    await act('transfer:0:3')
    await shot('specialistSwap')
    await load(veterans)
    await hit('#party [data-soldier="2"]')
    await act('grow:2')
    await shot('veteranGrowth')
    assert.deepEqual(errors, [])
    console.log('PASS', width)
  }
} finally {
  await browser.close()
}
