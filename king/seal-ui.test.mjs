import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {simulate} from './simulate.mjs'
import {move,start} from './run.mjs'
import {sealSummary,openingPlan} from './raids.mjs'
import {formation} from '../battle.mjs'

const states = {}
simulate(7001,'summon',4,s=>{
  if ([40,60].includes(s.r)) states[s.r]=structuredClone(s)
},'normal',true)
const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium'})
try {
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const html=readFileSync('play.html','utf8')
  await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await p.goto('http://localhost:3150/')
  const act=a=>p.click('[data-act="'+a+'"]')
  for(const [wave,layout] of [[40,'drag'],[40,'packed'],[60,'packed'],[60,'spread']]){
    const s=structuredClone(states[wave])
    const pos=layout==='spread'?[23,3,43,12,32,0,40,20]:layout==='drag'?[23,13,22,12,21,11,40,0]:[23,13,22,12,21,11,20,10]
    ;[...s.army].sort((a,b)=>b.pos%10-a.pos%10||a.id-b.id).forEach((a,i)=>a.pos=pos[i])
    await p.evaluate(s=>localStorage.setItem('demon-lord-098',JSON.stringify({s,opt:{fx:true,sound:false,speed:2}})),s)
    await p.reload()
    await p.waitForSelector('.actor[data-soldier]')
    if(layout==='drag'){
      assert.equal(await p.locator('.actor .risk:not(.openingRisk)').count(),3)
      for(const [cell,dy] of [[11,-55],[21,55]]){
        const id=s.army.find(u=>u.pos===cell).id
        const box=await p.locator('.actor[data-soldier="'+id+'"]').boundingBox()
        const x=box.x+box.width*.5,y=box.y+box.height*.6
        await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y+dy,{steps:8});await p.mouse.up()
        move(s,id,cell+Math.sign(dy)*10)
      }
      await p.waitForFunction(()=>document.querySelector('#bondGoal').textContent.includes('낙인 회피'))
    }
    const plan=openingPlan(s.enemy,formation(s).filter(u=>!u.side))
    assert.deepEqual(await p.locator('.actor:has(.openingRisk)').evaluateAll(ns=>ns.map(n=>+n.dataset.id).sort((a,b)=>a-b)),[...plan.ids].sort((a,b)=>a-b))
    const b=start(s,true)
    assert.equal(await p.locator('.actor .risk:not(.openingRisk)').count(),b.sealReport.marked)
    await p.click('#go')
    if(await p.isVisible('[data-act=deferStudy]')) await act('deferStudy')
    await act('skipTalk')
    await p.waitForSelector('[data-act=skipBattle]')
    if(layout!=='packed') await act('skipBattle')
    else {
      await p.waitForSelector('.actor .sealLive')
      assert.equal(await p.locator('.actor .sealLive').count(),b.sealReport.marked)
      await p.waitForSelector('.actor .sealLive',{state:'hidden',timeout:20000})
    }
    await p.waitForSelector('#results .sealSummary',{timeout:65000})
    const summary=await p.innerText('#results .sealSummary')
    console.log(wave,layout,summary)
    assert.equal(summary,sealSummary(b))
    assert(await p.isVisible(b.win?'#results.victory':'#results.defeat'))
    assert(await p.locator('#results .sealSummary').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    await act('results:1')
    assert.equal(await p.innerText('#results .sealSummary'),summary)
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
