import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.stack))
  await p.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(process.argv[2]) }))
  await p.goto('http://localhost:3133/lab')
  p.setDefaultTimeout(12000)
  const count = await p.locator('#job option').count()
  assert.equal(count, 149)
  for (let i = 0; i < count; i++) {
    await p.selectOption('#job', String(i))
    await p.click('#testFight')
    assert(await p.locator('#playback').isVisible())
    assert.equal(
      await p.locator('.actor[data-id="1"] img').getAttribute('data-skin'),
      String(i < 105 ? i % 35 : i < 140 ? i - 70 : 70 + Math.floor((i - 140) / 3)),
    )
    if (errors.length) throw Error(errors.join())
  }
  for (const r of [5, 10, 15, 20]) {
    await p.selectOption('#trial', String(r))
    await p.click('#testFight')
    assert.equal(
      await p.locator('.actor.boss img').getAttribute('data-skin'),
      String([84, 86, 87, 85][r / 5 - 1]),
    )
    await p.waitForTimeout(3350)
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/lab' + r + '.png' })
  }
  assert.deepEqual(errors, [])
  assert.equal(await p.evaluate(() => localStorage.length), 0)
  console.log('PASS', count, 'lab selections and all four bosses')
} finally {
  await browser.close()
}
