import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {simulate} from './simulate.mjs'
import {start,move} from './run.mjs'
const cases = []
simulate(7001,'summon',4,s=>{
  if([20,41,42].includes(s.r)) cases.push(structuredClone(s))
},'normal',true)
assert.equal(cases.length,3)
const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium'})
try {
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(15000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const html=readFileSync('play-preview.html','utf8')
  assert(!html.includes('demon-lord-098'))
  await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await p.goto('http://localhost:3150/')
  const act=a=>p.click('[data-act="'+a+'"]')
  for(const s of cases){
    await p.evaluate(s=>localStorage.setItem('demon-lord-099-preview',JSON.stringify({s,opt:{fx:true,sound:false,speed:1.5}})),s)
    await p.reload()
    await p.waitForSelector('.actor[data-soldier]')
    if(s.r>40){
      const marks=()=>p.locator('.actor .risk').count()
      assert.equal(await marks(),4)
      if(s.r===42){
        const unit=s.army.find(u=>u.pos===23)
        const box=await p.locator('.actor[data-soldier="'+unit.id+'"]').boundingBox()
        const field=await p.locator('#field').boundingBox()
        const x=box.x+box.width*.5,y=box.y+box.height*.6
        await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-field.width*.082,y,{steps:8});await p.mouse.up()
        await p.waitForFunction(()=>document.querySelectorAll('.actor .risk').length===3)
        assert(move(s,unit.id,22))
      }
      assert((await p.innerText('#bondGoal')).includes((await marks())+'명 표적'))
    }
    const b=start(s,true)
    await p.click('#go')
    if(await p.isVisible('[data-act=deferStudy]')) await act('deferStudy')
    if(s.r===20) await act('skipTalk')
    await p.waitForSelector('[data-act=skipBattle]')
    await p.waitForSelector('#results',{timeout:65000})
    assert(await p.isVisible(b.win?'#results.victory':'#results.defeat'))
    console.log('PASS',s.r,b.win, b.events.filter(e=>e.kind==='왕실 포격').length)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
