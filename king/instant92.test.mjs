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
  p.setDefaultTimeout(8000)
  const html = readFileSync(process.argv[2] || 'play.html','utf8')
  await p.route('**/*', r => r.request().resourceType() === 'document'
    ? r.fulfill({contentType:'text/html', body:html}) : r.abort())
  await p.goto('http://localhost:3150/')
  const key = 'demon-lord-093'
  const reset = async s => {
    await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{fx:false,sound:false}})),[key,s])
    await p.reload()
  }
  const saved = () => p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
  const snap = async n => {
    if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+n+'.jpg'})
  }
  const draw = async () => { await p.click('.gate'); await p.waitForSelector('.compareRow') }
  const target = '.compareRow[data-soldier="1"]'
  const act = a => p.click('[data-act="'+a+'"]')
  const cases = {}
  for(let seed=1;seed<5000 && !(cases.normal&&cases.rare&&cases.stack&&cases.advanced);seed++){
    const s=R.fresh(seed)
    R.draw(s)
    const c=s.offer?.[0]
    if(!c) continue
    const kind=c.g>=2?'rare':s.army.some(u=>levelOf(u,c.mark))?'stack':c.g?'advanced':'normal'
    cases[kind] ??= seed
  }
  for(const kind of ['normal','advanced']){
    const start=R.fresh(cases[kind])
    await reset(start)
    await draw()
    const before=await saved()
    const expected=R.estimate(before,1,before.offer[0].id,false)
    await snap(kind)
    await p.click(target)
    const result=await saved()
    assert(!result.offer)
    assert.equal(result.mp,12)
    assert.equal(result.draw,1)
    assert.equal(R.invested(result.army[0]),R.invested(expected))
    assert.equal(result.army[0].mark,start.army[0].mark)
    console.log('PASS',kind,'gate + target, 2 clicks')
  }
  await reset(R.fresh(cases.normal))
  await draw()
  await act('feedMode:0')
  await p.click(target)
  await p.click('.markPair .markLine:last-child')
  assert(await p.isChecked('#inherit'))
  await p.click('.markPair .markLine:first-child')
  assert(!(await p.isChecked('#inherit')))
  await p.check('#inherit')
  const card=(await saved()).offer[0]
  await act('train:1:'+card.id)
  assert.equal((await saved()).army[0].mark,card.mark)
  for(const kind of ['rare','stack','reserve','promote','reload','watch']){
    const s=R.fresh(cases[kind] || cases.normal)
    if(kind==='promote') s.army[0].abs=R.goal(s.army[0])-1
    if(kind==='watch'){
      const copy=structuredClone(s)
      R.draw(copy)
      s.watch=[copy.offer[0].mark]
    }
    await reset(s)
    await draw()
    if(kind==='reserve'){await act('reserve');await act('openHeld')}
    if(kind==='reload')await p.reload()
    const original=await saved()
    await p.click(target)
    await p.waitForSelector('#inherit')
    if(kind==='rare'){
      assert.match(await p.innerText('.spendNote'), /되돌릴 수 없음/)
      await snap('rare')
    }
    await p.keyboard.press('Escape')
    assert.deepEqual((await saved()).army,original.army)
    assert.deepEqual((await saved()).offer,original.offer)
    console.log('PASS protected',kind)
  }
  const s=R.fresh(125)
  s.army[0]=dress({...s.army[0],abs:26,practice:16,paths:[]},3)
  await reset(s)
  await p.keyboard.press('f')
  await p.waitForSelector('.studyList')
  await snap('study')
  await act('studyNow')
  await p.waitForSelector('.schoolPanel')
  await p.keyboard.press('Escape')
  await p.click('#go')
  await act('deferStudy')
  await p.waitForSelector('[data-act="skipBattle"]')
  assert.equal((await saved()).army[0].practice,16)
  assert.deepEqual(errors,[])
  console.log('PASS specialization reminder, selection, defer and start')
} finally {
  await browser.close()
}
