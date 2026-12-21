import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {encounter} from '../campaign.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const page=await br.newPage({viewport:{width:1600,height:900}})
 const errors=[],html=readFileSync(process.argv[2]||'play-preview.html','utf8')
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(10000)
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await page.goto('http://localhost:3150/')
 const shot=async n=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/opening'+n+'.png'})}
 for(const r of [9,5,10,20]){
   const s=R.fresh(11,{},0,r===9?'easy':'normal')
   s.r=r;s.enemy=encounter(s);R.stage(s)
   const positions=[3,11,21,13,23,31,33,43]
   s.army=positions.map((pos,i)=>({...s.army[i%4],pos,id:i+1,mark:i===0?13:1}))
   s.artifacts=['shade']
   await page.evaluate(s=>localStorage.setItem('demon-lord-099-preview',JSON.stringify({s,opt:{fx:true,speed:1,sound:false}})),s)
   await page.reload()
   if(r===9) await shot('prep')
   const delta=await page.evaluate(()=>{
     const coords=()=>Object.fromEntries([...document.querySelectorAll('#field .actor[data-soldier]')].map(el=>{
       const rect=el.querySelector('img').getBoundingClientRect()
       return [el.dataset.id,[rect.x+rect.width/2,rect.bottom]]
     }))
     const before=coords()
     document.querySelector('#go').click()
     document.querySelector('[data-act=skipTalk]')?.click()
     const after=coords()
     return Object.keys(before).map(id=>Math.hypot(before[id][0]-after[id][0],before[id][1]-after[id][1]))
   })
   console.log(r,delta.map(n=>n.toFixed(2)))
   if(r===9)await shot('start')
   assert.equal(delta.length,8)
   assert.ok(Math.max(...delta)<1)
   if(r!==9){
     await page.waitForSelector('.frontLock')
     const warning=await page.innerText('.omen')
     await page.waitForSelector('.bossShock')
     console.log(r,warning,await page.locator('.stunLabel').count())
     assert.equal(await page.locator('.stunLabel').count(),5)
     await shot('slam'+r)
     assert.equal(await page.locator('.frontLock').count(),0)
   }
   await page.click('[data-act=skipBattle]')
   await page.waitForSelector('#results')
 }
 assert.deepEqual(errors,[])
}finally{await br.close()}
