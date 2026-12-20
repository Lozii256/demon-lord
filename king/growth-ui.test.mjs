import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import { formation } from '../battle.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try {
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(8000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const html=readFileSync('play-preview.html','utf8')
  const key='demon-lord-099-preview'
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('http://localhost:3150/')
  for(const promote of [false,true]){
    const s=R.fresh(1,undefined,0,'normal')
    s.army[0].abs=promote?7:1
    R.draw(s)
    assert(!s.twin)
    const stats=state=>{
      const a=formation(state).find(u=>u.id===1)
      return [a.atk,a.def,a.max]
    }
    const before=stats(s)
    await p.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify({s,opt:{instant:false,fx:true,sound:false}})),[key,s])
    await p.reload()
    await p.click('.portrait')
    const target=p.locator('.actor[data-id="1"]')
    await target.hover()
    assert.match(await p.innerText('#carry .dragStats'),/공격 .*방어 .*체력/)
    await target.click()
    await p.evaluate(()=>{
      window.values=[]
      function read(){
        const cells=[...document.querySelectorAll('.statRoll strong')]
        if(cells.length) values.push(cells.map(el=>Number(el.textContent)))
        if(values.length<120) requestAnimationFrame(read)
      }
      requestAnimationFrame(read)
    })
    await p.click('[data-act^="train:"]')
    if(promote)await p.click('[data-act="evolve:0"]')
    await p.waitForSelector('.statRoll')
    await p.waitForTimeout(promote?850:620)
    const state=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
    const after=stats(state)
    const samples=await p.evaluate(()=>values)
    console.log({promote,before,after,first:samples[0],last:samples.at(-1),steps:new Set(samples.map(String)).size})
    assert.deepEqual(samples.at(-1),after)
    assert(new Set(samples.map(String)).size>1)
    if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/roll'+Number(promote)+'.png'})
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
