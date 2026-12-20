import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import * as R from './run.mjs'
const html = readFileSync(process.argv[2] || 'play.html', 'utf8')
const key = 'demon-lord-094'
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', r => r.request().resourceType() === 'document'
    ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort())
  await page.goto('http://localhost:3150/')
  const seeds = {}
  for (let n = 1; n < 20000 && !(seeds[3] && seeds[4]); n++) {
    const s = R.fresh(n, {}, 0, 'normal')
    R.draw(s)
    if (s.offer?.[0].g >= 3) seeds[s.offer[0].g] = n
  }
  for (const [tier, fx, reduced, sound] of [[3, true, false, true], [4, true, false, true],
    [4, false, false, false], [4, true, true, false]]) {
    assert.ok(seeds[tier])
    const s = R.fresh(seeds[tier], {}, 0, 'normal')
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
    await page.evaluate(([k, s, opt]) => localStorage.setItem(k, JSON.stringify({ s, opt })),
      [key, s, { fx, auto: true, sound }])
    await page.reload()
    await page.click('.gate')
    if (fx && !reduced) {
      const scene = page.locator(tier === 4 ? '.summonEntrance.rift' : '.summonEntrance.coronation')
      await scene.waitFor()
      assert.equal(await scene.locator('.doorLeaf').count(), tier === 4 ? 2 : 0)
      assert.ok(await scene.locator('img.pixel').getAttribute('data-skin'))
      assert.ok(await page.locator('#screen').evaluate(el => el.inert))
      await page.keyboard.press('m')
      if (process.env.SHOTS) {
        await page.waitForFunction(() => {
          const a = document.querySelector('.summonTitle')?.getAnimations()[0]
          return a && a.effect.getComputedTiming().progress >= .65
        })
        await page.screenshot({path:process.env.SHOTS + '/tier-' + tier + '.png'})
      }
    }
    await page.waitForSelector('.arrival.tier' + tier)
    assert.equal(await page.locator('.summonEntrance').count(), 0)
    assert.equal(await page.locator('#screen').evaluate(el => el.inert), false)
    assert.equal(await page.locator('.arrival.appearing').count(), fx && !reduced ? 1 : 0)
    const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).s, key)
    assert.equal(saved.draw, s.draw + 1)
    assert.equal(saved.mp, s.mp - 3)
    assert.equal(saved.stopChain, true)
    await page.reload()
    await page.waitForSelector('.arrival.tier' + tier)
    assert.equal(await page.locator('.summonEntrance').count(), 0)
  }
  assert.deepEqual(errors, [])
  console.log('PASS legendary & mythic intros, input lock, FX off, reduced motion, offer restore')
} finally {
  await browser.close()
}
