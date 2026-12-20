import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import * as R from './run.mjs'
import { levelOf } from './imprint.mjs'
const browser = await chromium.launch({executablePath: process.env.CHROME || '/usr/bin/chromium'})
try {
  const p = await browser.newPage({viewport:{width:1280,height:720}})
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.setDefaultTimeout(8000)
  const html = readFileSync(process.argv[2] || 'play.html','utf8')
  await p.route('**/*', r => r.request().resourceType() === 'document'
    ? r.fulfill({contentType:'text/html', body:html}) : r.abort())
  await p.goto('http://localhost:3150/')
  const key = 'demon-lord-098'
  const reset = async s => {
    await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{fx:false,sound:false}})),[key,s])
    await p.reload()
  }
  const saved = () => p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
  const click = a => p.click('[data-act="'+a+'"]')
  const draw = async s => {
    await reset(s)
    await p.click('.gate')
    await p.waitForSelector('.tag95')
    return saved()
  }
  let single, pair
  for(let i=1; i<2000 && !(single && pair); i++){
    const t=R.fresh(i)
    R.draw(t)
    if(!t.offer || t.offer[0].g>1)continue
    if(!t.twin)single??=i
    else if(t.twin.g>=3)pair??=i
  }
  assert(pair && single)
  const state = await draw(R.fresh(pair))
  assert(state.twin.g>=3)
  // Compare identical idle frames, retaining the full sprite bytes and all UI details.
  const capture = async () => {
    const frame = await p.waitForFunction(()=>{
      if(document.querySelector('.walk95 img')?.dataset.pose !== '1') return false
      return ['#summons','#tray','#routes','#hint'].map(q=>document.querySelector(q).innerHTML)
    })
    return frame.jsonValue()
  }
  const first = await capture()
  delete state.twin
  await reset(state)
  const singleView = await capture()
  // Compare restored states with and without a pending twin.
  const restored = await draw(R.fresh(pair))
  await p.reload()
  assert.deepEqual(await capture(),singleView)
  assert(!first.join('').includes('쌍둥이'))
  await click('pass')
  await click('discard')
  assert.equal((await saved()).offer[0].g,restored.twin.g)
  assert.equal((await saved()).mp,12)
  console.log('PASS no preview on restore, discard and free reveal')
  const t=R.fresh(single)
  R.draw(t)
  const mark=t.offer[0].mark
  for(const kind of ['early','watch','promote','late']){
    const s=R.fresh(single)
    s.r=kind==='early'?20:21
    for(const a of s.army)a.mark=(mark+1)%20
    s.army[0].mark=mark
    if(kind==='watch')s.watch=[mark]
    if(kind==='promote')s.army[0].abs=7
    const before=await draw(s)
    if(kind==='late'){
      await click('quickStack:1:-10')
      const after=await saved()
      assert.equal(levelOf(after.army[0],mark),2)
      assert.equal(after.mp,before.mp)
      assert.equal(after.draw,before.draw)
      assert(!after.offer)
    }else assert.equal(await p.locator('[data-act^="quickStack:"]').count(),0)
    console.log('PASS mark',kind)
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
