// Compare the same formation snapshots in one or more browser builds.
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { simulate } from './simulate.mjs'
const cases=[]
simulate(1016,'focus',6,s=>{
  if ([3,11,24,46].includes(s.r)) cases.push(structuredClone(s))
},'normal',true,47)
assert.equal(cases.length,4)
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try {
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  let html
  await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort())
  for(const file of process.argv.length>2 ? process.argv.slice(2) : ['play.html']){
    html=readFileSync(file,'utf8')
    const key=html.includes('demon-lord-099-preview')?'demon-lord-099-preview':'demon-lord-098'
    await page.goto('http://localhost:3150/')
    for (const s of cases){
      await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify({s,opt:{speed:1.5,fx:true,sound:false}})),[key,s])
      await page.reload()
      await page.click('#go')
      if(await page.isVisible('[data-act=deferStudy]'))await page.click('[data-act=deferStudy]')
      await page.waitForSelector('#playback',{timeout:6000})
      const start=Date.now()
      await page.waitForSelector('#results',{timeout:65000})
      console.log(file,s.r,(Date.now()-start)/1000,await page.isVisible('#results.victory'))
    }
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
