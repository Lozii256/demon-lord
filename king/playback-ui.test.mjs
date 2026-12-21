import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try {
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const html=readFileSync(process.argv[2]||'play-preview.html','utf8')
  await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await p.goto('http://localhost:3150/')
  const s=R.fresh(11)
  s.r=10;s.phase="result";R.next(s)
  await p.evaluate(s=>localStorage.setItem('demon-lord-099-preview', JSON.stringify({s,opt:{speed:1,sound:false,fx:true}})),s)
  await p.clock.install()
  await p.reload()
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+300)))
  await p.evaluate(()=>{
    const animate=Element.prototype.animate
    window.contact={recoils:0,flashes:0}
    Element.prototype.animate=function(frames,options){
      if(this.matches('.actor img') && Array.isArray(frames) && frames.length===3 &&
        frames[0].translate==='0px' && frames[2].translate==='0px' && frames[1].translate)
        contact.recoils++
      return animate.call(this,frames,options)
    }
    new MutationObserver(records=>{
      for(const r of records) if(r.target.matches('.actor.wounded') && !r.oldValue?.includes('wounded')) contact.flashes++
    }).observe(document.querySelector('#field'),{subtree:true,attributes:true,attributeFilter:['class'],attributeOldValue:true})
  })
  await p.locator('#go').evaluate(b=>b.click())
  await p.clock.runFor(700)
  await p.evaluate(()=>{
    window.samples=[]
    function measure(){
      samples.push([...document.querySelectorAll('.playing .actor:not([hidden])')].map(el=>{
        const r=el.getBoundingClientRect()
        return [el.dataset.id,r.x,r.y]
      }))
      requestAnimationFrame(measure)
    }
    measure()
  })
  await p.clock.runFor(3504)
  const samples=await p.evaluate(()=>window.samples)
  let moving=0,holds=0
  for(let i=1;i<samples.length;i++){
    if(!samples[i].length) continue
    const shift=samples[i].some(([id,x,y])=>samples[i-1].some(([k,X,Y])=>id===k&&Math.hypot(x-X,y-Y)>.05))
    if(shift)moving++;else holds++
  }
  const contact=await p.evaluate(()=>window.contact)
  console.log({moving,holds,frames:samples.length,errors,contact})
  assert.ok(contact.flashes>0)
  assert.equal(contact.recoils,0)
  assert.equal(errors.length,0)
  assert(moving>100)
  await p.locator('#go').evaluate(b=>b.click())
  const positions=()=>p.locator('.actor').evaluateAll(ns=>ns.map(n=>[n.style.left,n.style.top,n.style.translate]))
  const stopped=await positions()
  await p.clock.runFor(300)
  assert.deepEqual(await positions(),stopped)
  await p.locator('#go').evaluate(b=>b.click())
  await p.clock.runFor(250)
  await p.locator('[data-act=skipBattle]').evaluate(b=>b.click())
  assert(await p.isVisible('#results'))
  assert.deepEqual(errors,[])
} finally {await browser.close()}
