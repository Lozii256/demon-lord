import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import * as R from '../king/run.mjs'
import {SAVE_KEY} from '../king/save-store.mjs'
const candidate=readFileSync(new URL('../dist/Demon-Lord-v'+JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version+'.html',import.meta.url),'utf8')
const base=process.env.BASELINE && readFileSync(process.env.BASELINE,'utf8')
const out=process.env.SHOTS||'/tmp/combat-layout-qa'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const cases=[['pc',1600,900],['portrait',390,844],['landscape',844,390]]
const all=[]
const s=Object.assign(R.fresh(1,undefined,0,'easy'),{diceMode:true,hand:0,mp:5,gold:5})
R.frontline(s)
const expected=R.start(structuredClone(s),false)
async function measure(page){
 return page.evaluate(()=>{
  const field=document.querySelector('#field'), r=field.getBoundingClientRect(), side=document.querySelector('.side'), bar=document.querySelector('#mobileBar')
  return {field:[r.x,r.y,r.width,r.height],logical:[field.clientWidth,field.clientHeight],side:getComputedStyle(side).display,
   ledger:document.querySelectorAll('[data-cast],.combatHead').length, bar:bar?.getBoundingClientRect().toJSON(),
   viewport:[document.documentElement.clientWidth,document.documentElement.clientHeight],
   within:r.left>=-.5&&r.right<=document.documentElement.clientWidth+.5&&r.top>=0&&r.bottom<=document.documentElement.clientHeight+.5}
 })
}
async function run(name,width,height,html,baseline=false){
 const errors=[]
 const page=await browser.newPage({viewport:{width,height},isMobile:!baseline&&name!=='pc',hasTouch:name!=='pc'})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.setDefaultTimeout(25000)
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await page.addInitScript(([key,s])=>{localStorage.setItem(key,JSON.stringify({s,opt:{sound:false,music:0,sfx:0,speed:1,fx:true,auto:false,tips:true}}))},[SAVE_KEY,s])
 await page.goto('http://localhost:3151/',{waitUntil:'domcontentloaded'})
 await page.locator('#field .actor').first().waitFor({state:'visible'})
 const prep=await measure(page)
 const go=name==='pc'?'#go':'[data-mobile=go]'
 await page.locator(go).click()
 await page.locator('#screen.playing').waitFor()
 const first=await page.locator('.float.runningNumber').first().textContent()
 await page.locator(go).click()
 const playing=await measure(page)
 console.log('measured',name,baseline,JSON.stringify(playing))
 await page.screenshot({path:out+'/'+name+(baseline?'-before':'-after')+'.png'})
 if(!baseline){
  assert.equal(playing.side,'none')
  assert.equal(playing.ledger,0)
  assert.ok(playing.within,JSON.stringify(playing))
  assert.ok(playing.field[2]>=width*.85,JSON.stringify(playing))
  if(name==='portrait')assert.ok(playing.field[3]>440)
  if(name==='landscape')assert.ok(playing.field[3]>300)
  assert.match(first,/^[+−-]\d+$/)
  // Resize the paused clip and return to original size:
  // logical board dimensions remain frozen, zoom alone changes.
  if(name==='landscape'){
    await page.setViewportSize({width:390,height:844})
    await page.waitForTimeout(300)
    const rotated=await measure(page)
    assert.deepEqual(rotated.logical,playing.logical)
    assert.ok(rotated.within)
    await page.setViewportSize({width,height})
    await page.waitForTimeout(300)
  }
  await page.locator(name==='pc'?'[data-act=skipBattle]':'[data-mobile=skipBattle]').click()
  await page.locator('#results').waitFor({state:'visible'})
  console.log('settled',name)
  const settled=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).s.history.at(-1),SAVE_KEY)
  assert.equal(settled.win,expected.win)
  assert.deepEqual(settled.stats,JSON.parse(JSON.stringify(expected.stats)))
  if(name==='pc'){
   await page.locator('[data-act=recap]').click()
   await page.locator('.recap table').waitFor({state:'visible'})
   console.log('recap opened')
   await page.locator('#veil [data-act=back]').click()
   await page.locator('[data-act=replayBattle]').click()
   console.log('clicked replay')
   await page.locator('#screen.playing').waitFor()
   assert.equal((await measure(page)).ledger,0)
   await page.locator('[data-act=skipBattle]').click()
   await page.locator('#results').waitFor({state:'visible'})
   console.log('replay settled')
   const replayed=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).s.history.length,SAVE_KEY)
   assert.equal(replayed,1)
  }
  assert.deepEqual(errors,[])
 }
 all.push({name,baseline,prep,playing,errors})
 console.log(JSON.stringify(all.at(-1)))
 await page.close()
}
try {
 for(const [name,w,h] of cases){
  if(base)await run(name,w,h,base,true)
  await run(name,w,h,candidate)
 }
}finally{
 writeFileSync(out+'/layout.json',JSON.stringify(all,null,2))
 await browser.close()
}
