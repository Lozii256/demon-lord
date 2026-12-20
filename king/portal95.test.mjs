import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import * as R from './run.mjs'
import { dress } from './roster.mjs'
import { levelOf } from './imprint.mjs'
const browser = await chromium.launch({executablePath: process.env.CHROME || '/usr/bin/chromium'})
try {
  const p = await browser.newPage({viewport:{width:1280,height:720}})
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.setDefaultTimeout(20000)
  const html = readFileSync(process.argv[2] || 'play.html','utf8')
  await p.route('**/*', r => r.request().resourceType() === 'document'
    ? r.fulfill({contentType:'text/html', body:html}) : r.abort())
  await p.goto('http://localhost:3150/')
  const key = 'demon-lord-097'
  const reset = async s => {
    await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{fx:true,sound:false}})),[key,s])
    await p.reload()
  }
  const saved = () => p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
  const snap = async n => {
    if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+n+'.jpg'})
  }
  const draw = async () => { await p.click('.gate'); await p.waitForSelector('.compareRow') }
  const cases={}
  for(let seed=1;seed<=2000 && !(cases.twins&&cases.reopen);seed++){
    const s=R.fresh(seed)
    R.draw(s)
    if(s.twin && s.twin.g<2) cases.twins??=seed
    if(s.twin?.g===2) cases.reopen??=seed
  }
  assert(cases.twins && cases.reopen)
  for(const kind of ['twins','reopen']){
    const s=R.fresh(cases[kind])
    s.stones=18
    assert(R.learn(s,0))
    await reset(s)
    await snap('closed95')
    await p.click('.gate')
    await p.waitForSelector('.tag95')
    assert.equal(await p.innerText('.tag95'),'끌어서 배치 · 강화')
    assert.equal(await p.locator('.pair95,.unknown96').count(),0)
    await p.waitForSelector('.walk95 img.pixel')
    await p.waitForFunction(()=>[...document.querySelectorAll('.walk95 img')].every(e=>e.naturalWidth))
    assert.equal(await p.locator('.walk95 img').count(),1)
    await p.waitForFunction(()=>document.querySelector('.walk95 img').getAnimations().every(a=>a.playState==='finished'))
    const icon=await p.locator(".element95 img").boundingBox()
    assert(Math.abs(icon.width-icon.height)<1)
    assert(await p.locator(".element95").evaluate(e=>e.getBoundingClientRect().right<=e.parentElement.getBoundingClientRect().right))
    await snap(kind)
    const unit = p.locator('.walk95 img').first()
    const skin=await unit.getAttribute('data-skin')
    await p.locator('.unit95').dragTo(p.locator('#field'),{targetPosition:{x:70,y:240}})
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).s.army.length===5,key)
    const after=await saved()
    assert.equal(after.mp,12)
    assert.equal(after.draw,1)
    assert.equal(await p.locator('.actor[data-id="5"] img.pixel').first().getAttribute('data-skin'),skin)
    await p.waitForSelector('.tag95:has-text("두 번째")')
    if(kind==='twins'){
      assert.equal(after.offer[0].id,-11)
      await p.reload()
      await p.waitForSelector('.walk95 img')
      assert.equal(await p.locator('.walk95 img').count(),1)
      assert.equal((await saved()).mp,12)
    }
    console.log('PASS',kind,cases[kind])
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
