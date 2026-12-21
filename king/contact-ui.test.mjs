import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh} from './run.mjs'
import {dress} from './roster.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const page=await br.newPage({viewport:{width:1600,height:900}})
 const errors=[],html=readFileSync(process.argv[2]||'play-preview.html','utf8')
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await page.goto('http://localhost:3150/')
 const s=fresh(11)
 s.army=[dress({...s.army[0],id:1,origin:0,pos:23,mark:0},0),dress({...s.army[1],id:2,origin:1,pos:20,mark:0},0)]
 s.enemy=[{id:100,k:0,g:0,lv:1,pos:26,title:'훈련병',pressure:[500,20]},
    {id:101,k:1,g:0,lv:1,pos:29,title:'궁수',pressure:[500,20]}]
 await page.evaluate(s=>localStorage.setItem('demon-lord-099-preview',JSON.stringify({s,opt:{fx:true,speed:1,sound:false}})),s)
 await page.clock.install()
 await page.reload()
 await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+300)))
 await page.locator('#go').evaluate(b=>b.click())
 await page.clock.runFor(5200)
 const positions=()=>page.locator('#field .actor:not([hidden])').evaluateAll(ns=>Object.fromEntries(ns.map(n=>[n.dataset.id,[parseFloat(n.style.left),parseFloat(n.style.top)]])))
 const a=await positions()
 await page.clock.runFor(2200)
 const b=await positions()
 console.log({a,b})
 for(const id of [1,2,100,101])assert.ok(Math.hypot(a[id][0]-b[id][0],a[id][1]-b[id][1])<.5)
 assert.ok(Math.abs(b[2][0]-b[101][0])<50)
 assert.ok(Math.abs(b[2][0]-b[1][0])<19)
 if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/contact17.png'})
 await page.locator('[data-act=skipBattle]').evaluate(b=>b.click())
 assert.ok(await page.isVisible('#results'))
 assert.deepEqual(errors,[])
}finally{await br.close()}
