import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import { dress } from './roster.mjs'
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
    assert.match(await p.innerText('#carry .carryMarks'),/보유 각인[\s\S]*재료 각인/)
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
  for(const star of [2,3]){
    const s=R.fresh(1,undefined,0,'normal')
    R.draw(s)
    const card=s.offer[0]
    s.army=s.army.map(u=>dress({...u,origin:0,abs:star===2?8:26,practice:star===3?14.9:0},star===2?1:3))
    card.origin=1
    const a=s.army[0], q=R.trainingGain(s,card,a)
    await p.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:false,sound:false}})),[key,s])
    await p.reload()
    await p.waitForSelector('.compareRow')
    if(star===2){
      assert.match(await p.innerText('.manaGain'),/숙련 분배/)
      const row=p.locator('.compareRow').first()
      assert.ok((await row.innerText()).includes('숙련 +'+q.bank/100))
      await row.click()
      await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).s.army[0].preStudy>0,key)
      await p.reload()
      await p.click('.actor[data-id="1"]')
      assert.match(await p.innerText('#skillGuide'),/미리 쌓은 숙련/)
    }else{
      assert.match(await p.innerText('.manaGain'),/기본 숙련/)
      assert.match(await p.innerText('.route.raise'),/반사 갑주.*철벽/)
    }
    console.log('PASS growth preview',star)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
