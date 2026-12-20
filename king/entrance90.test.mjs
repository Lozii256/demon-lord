import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import * as R from './run.mjs'
const html = readFileSync(process.argv[2] || 'play.html', 'utf8')
const key = 'demon-lord-098'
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
    if (s.twin?.g >= 3) seeds[s.twin.g] = n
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
    await page.waitForSelector('.tag95')
    assert.equal(await page.innerText('.tag95'),'끌어서 배치 · 강화')
    assert.equal(await page.locator('.pair95,.unknown96').count(),0)
    assert.equal(await page.locator('.walk95 img').count(),1)
    assert.equal(await page.locator('.summonEntrance').count(),0)
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/mystery.png'})
    await page.evaluate(()=>{
      window.intros=[]
      new MutationObserver(()=>{
        const scene=document.querySelector('.summonEntrance')
        if(scene && !window.intros.length)window.intros.push([document.querySelector('#screen').inert,scene.querySelectorAll('.doorLeaf').length,scene.querySelector('img.pixel')?.dataset.skin])
      }).observe(document.body,{subtree:true,childList:true})
    })
    await page.click('[data-act="reserve"]')
    if (fx && !reduced) {
      const scene = page.locator(tier === 4 ? '.summonEntrance.rift' : '.summonEntrance.coronation')
      await scene.waitFor()
      const [locked,leaves,skin]=await page.evaluate(()=>window.intros[0])
      assert(locked && skin)
      assert.equal(leaves,tier===4?2:0)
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
    assert.equal(saved.offer[0].id,-11)
    assert(saved.held.g<=2)
    await page.reload()
    await page.waitForSelector('.arrival.tier' + tier)
    assert.equal(await page.locator('.summonEntrance').count(), 0)
  }
  // The second entrance waits for a promotion triggered by consuming the first unit.
  const scenario=R.fresh(seeds[3])
  scenario.army[0].abs=7
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{fx:true,sound:false}})),[key,scenario])
  await page.reload()
  await page.click('.gate')
  await page.click('.compareRow[data-soldier="1"]')
  await page.click('[data-act="train:1:-10"]')
  await page.waitForSelector('[data-act="evolve:0"]')
  assert.equal(await page.locator('.arrival.tier3').count(),0)
  await page.click('[data-act="evolve:0"]')
  await page.waitForSelector('.arrival.tier3',{timeout:16000})
  const final=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
  assert.equal(final.army[0].lv,2)
  assert.equal(final.draw,1)
  assert.equal(final.mp,12)
  assert.deepEqual(errors, [])
  console.log('PASS legendary & mythic intros, input lock, FX off, reduced motion, offer restore')
} finally {
  await browser.close()
}
