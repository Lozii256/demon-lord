import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.setDefaultTimeout(12000)
  await p.goto(pathToFileURL(process.argv[2] || 'play.html').href)
  const click = a => p.locator('[data-act="' + a + '"]:visible').first().click()
  await click('difficulty')
  await click('chooseMode:1')
  await click('fresh:0:1')
  await p.locator('#go').click()
  await click('skipBattle')
  await p.locator('[data-act="next"]').waitFor()
  const body = () => p.locator('body').innerText()
  assert.match(await body(), /승리[\s\S]*\+9 MP/)
  await click('next')
  await p.getByText(/WAVE\s*2\s*\/\s*20/).first().waitFor()
  assert.match(await body(), /24 MP/)
  await p.reload()
  assert.match(await body(), /24 MP/)
  assert.deepEqual(errors, [])
  console.log('PASS Normal wave 1 +9 MP, wave 2 24 MP, reload')
} finally {
  await browser.close()
}
