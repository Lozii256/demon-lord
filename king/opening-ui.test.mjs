import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {formation,fight} from '../battle.mjs'
import {openingPlan,openingTick} from './raids.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const page=await br.newPage({viewport:{width:1600,height:900}})
 const errors=[],html=readFileSync(process.argv[2]||'play-preview.html','utf8')
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(10000)
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await page.goto('http://localhost:3150/')
 const shot=async n=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/opening'+n+'.png'})}
 for(const r of [9,5,10,15,20,25,30,35,40,45,50,55,60]){
   const s=R.fresh(11,{},0,r===9?'easy':'normal')
   s.r=r;R.stage(s)
   const positions=[3,11,21,13,23,31,33,43]
   s.army=positions.map((pos,i)=>({...s.army[i%4],pos,id:i+1,mark:i===0?13:1}))
   s.artifacts=['shade']
   await page.evaluate(s=>localStorage.setItem('demon-lord-099-preview',JSON.stringify({s,opt:{fx:true,speed:1,sound:false}})),s)
   await page.reload()
   const plan=openingPlan(s.enemy,formation(s).filter(u=>!u.side))
   if(plan){
     assert.equal(await page.locator('.openingRisk').count(),plan.ids.length)
     assert.deepEqual(await page.locator('.actor:has(.openingRisk)').evaluateAll(ns=>ns.map(n=>+n.dataset.id).sort((a,b)=>a-b)),[...plan.ids].sort((a,b)=>a-b))
   }
   // Record both transient states in the same DOM turn. Slow browser clients
   // can otherwise observe warning text and count markers after the impact.
   await page.evaluate(()=>{
     const result=window.__openingAudit={}
     const observer=new MutationObserver(()=>{
       const warning=document.querySelector('.omen[data-skill]')
       const impact=document.querySelector('.bossShock[data-fx]')
       if(warning&&!result.warning&&document.querySelectorAll('.frontLock').length)
         result.warning={text:warning.textContent,count:document.querySelectorAll('.frontLock').length}
       if(impact&&!result.impact)
         result.impact={fx:impact.dataset.fx,count:document.querySelectorAll('.frontLock').length}
     })
     observer.observe(document.querySelector('#field'),{childList:true,subtree:true})
   })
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
   if(plan){
     await page.waitForFunction(()=>window.__openingAudit.warning&&window.__openingAudit.impact)
     const audit=await page.evaluate(()=>window.__openingAudit)
     assert.ok(audit.warning.text.includes(plan.name))
     assert.equal(audit.warning.count,plan.ids.length)
     assert.equal(audit.impact.fx,plan.fx)
     const impact=fight(s,true).events.find(e=>e.kind==='보스 강타')
     assert.equal(impact.t,openingTick)
     console.log(r,audit.warning.text,plan.fx)
     await shot('slam'+r)
     assert.equal(audit.impact.count,0)
   }
   await page.evaluate(()=>document.querySelector('[data-act=skipBattle]')?.click())
   await page.waitForSelector('#results')
 }
 assert.deepEqual(errors,[])
}finally{await br.close()}
