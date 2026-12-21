import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {simulate} from './simulate.mjs'
import {start} from './run.mjs'
const cases=[]
simulate(7001,'summon',8,s=>{
 if([8,32,42].includes(s.r)) cases.push(structuredClone(s))
})
assert.equal(cases.length,3)
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const p=await br.newPage({viewport:{width:1600,height:900}})
 const html=readFileSync('play-preview.html','utf8'),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 p.setDefaultTimeout(12000)
 for(const [i,s] of cases.entries()){
  const b=start(structuredClone(s))
  await p.evaluate(([s,speed])=>localStorage.setItem('demon-lord-099-preview',JSON.stringify({s,opt:{fx:true,sound:false,speed}})),[s,i+1])
  await p.reload()
  assert(await p.isVisible('#battleRoad'))
  assert(!await p.isVisible('#road'))
  // Observe the actual emitted DOM labels, even if a short 3x flash has ended
  // by the time the test process next polls the browser.
  await p.evaluate(()=>{
    window.__volleyLabels=[]
    new MutationObserver(ms=>{
      for(const m of ms)for(const n of m.addedNodes)
        if(n.nodeType===1&&n.matches('.volleyCount'))
          window.__volleyLabels.push([+n.dataset.tick,n.textContent])
    }).observe(document.querySelector('#field'),{childList:true,subtree:true})
  })
  await p.click('#go')
  if(await p.isVisible('[data-act=deferStudy]'))await p.click('[data-act=deferStudy]')
  const flash=await p.waitForFunction(()=>window.__volleyLabels[0],{},{timeout:30000})
  const [tick,label]=await flash.jsonValue()
  const byCaster=new Map()
  for(const e of b.events){
   if(e.t!==tick||e.kind!=='피해'||!e.value||!s.army.some(u=>u.id===e.a))continue
   const key=e.a+'/'+e.source
   if(!byCaster.has(key))byCaster.set(key,new Set())
   byCaster.get(key).add(e.b)
  }
  assert([...byCaster].some(([k,v])=>k.split('/')[1]+' · '+v.size+'명 적중'===label))
  assert(await p.isVisible('#battleRoad'))
  assert(!await p.isVisible('#road'))
  if(process.env.SHOTS){
    await p.locator('#go').evaluate(n=>n.click())
    await p.screenshot({path:process.env.SHOTS+'/front'+s.r+'.png'})
    await p.locator('#go').evaluate(n=>n.click())
  }
  // At 3x a late volley can finish the encounter before the next click.
  await p.evaluate(()=>document.querySelector('[data-act=skipBattle]')?.click())
  await p.waitForSelector('#results')
  assert(await p.isVisible('#results.victory')===b.win)
  console.log('PASS',s.r,i+1,label)
 }
 assert.deepEqual(errors,[])
}finally{await br.close()}
