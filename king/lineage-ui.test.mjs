import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as D from './dice.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
const html=readFileSync('play.html','utf8'),key='demon-lord-098-dice-v2'
try{
for(const width of [1280,1600]){
 const p=await br.newPage({viewport:{width,height:width*9/16}})
 p.setDefaultTimeout(60000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,160))})
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const click=a=>p.locator(a).first().click()
 const {markFixture}=await import('./mark-fixture.mjs')
 const {dress}=await import('./roster.mjs')
 const s=markFixture(17,1,[27,9,28])
 Object.assign(s,{diceMode:true,mp:2,gold:4,hand:0})
 s.army=s.army.map((u,i)=>i===1?u:dress({...u,origin:1},0))
 await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:true,speed:1,sound:false}})),{key,s})
 await p.reload()
 await p.locator('[data-bond=race]').first().hover()
 assert.match(await p.locator('#hudTip').innerText(),/추가 화살/)
 await p.evaluate(()=>{
  window.reactions=[]
  new MutationObserver(list=>{for(const r of list)for(const e of r.addedNodes)
   if(e.matches?.('.markCaption,.comboHalo,.perkName'))window.reactions.push(e.textContent||e.className)
  }).observe(document.body,{childList:true,subtree:true})
 })
 await click('#go')
 await p.waitForFunction(()=>window.reactions.includes('달빛 화살') && window.reactions.includes('연쇄 → 맹독'))
 const reactions=await p.evaluate(()=>window.reactions)
 console.log(width,reactions,errors)
 assert.deepEqual(errors,[])
 assert.ok(reactions.includes('달빛 화살'))
 assert.ok(reactions.includes('연쇄 → 맹독'))
 await p.close()
}
}finally{await br.close()}
