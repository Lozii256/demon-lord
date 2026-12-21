import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const p=await br.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(8000)
 const html=readFileSync('play-preview.html','utf8')
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 const key='demon-lord-099-preview'
 const load=async s=>{
   await p.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify({s,opt:{sound:false,fx:true,speed:1}})),[key,s])
   await p.reload()
 }
 const act=a=>p.click('[data-act="'+a+'"]')
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'10.png'})}
 await load(R.fresh(1,{stones:4},0,'normal'))
 await p.click('#stoneBank')
 assert.equal(await p.locator('.talent').count(),10)
 await act('inspectNode:1')
 assert.ok(await p.isDisabled('[data-act="learn:1"]'))
 await act('inspectNode:0')
 await act('learn:0')
 await act('inspectNode:1')
 await shot('realm')
 assert.ok(await p.locator('#nodePane').evaluate(n=>n.scrollHeight<=n.clientHeight+1))
 await act('learn:1')
 await act('closeNodes')
 await p.reload()
 await p.click('#stoneBank')
 assert.equal(await p.locator('.talent.lit').count(),2)
 assert.match(await p.innerText('#nodePane h2'),/마석 1개/)
 await act('nodeTab:1')
 await act('learn:10')
 await shot('pacts')
 assert.match(await p.innerText('#nodePane'),/장착 · 1/)
 await act('equipPact:0')
 assert.match(await p.innerText('#nodePane'),/미장착/)
 await act('closeNodes')
 const s=R.fresh(1,{},0,'normal')
 R.draw(s)
 await load(s)
 await p.click('.portrait')
 await p.locator('.actor[data-id="1"]').hover()
 await p.waitForSelector('.carryMarks')
 assert.match(await p.innerText('.carryMarks'),/보유 각인[\s\S]*재료 각인/)
 await shot('hover')
 await load(R.fresh(2,{},0,'normal'))
 await p.click('#go')
 await p.waitForSelector('#playback')
 await p.waitForTimeout(1550)
 await shot('road')
 assert.deepEqual(errors,[])
 console.log('PASS node path, lock, currency, save, drag marks and combat')
}finally{await br.close()}
