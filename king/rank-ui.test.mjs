import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as R from './run.mjs'
import {tiers} from '../campaign.mjs'
const examples=[]
for(let seed=1;seed<=10000&&examples.filter(Boolean).length<5;seed++){
  const s=R.fresh(seed)
  R.draw(s)
  if(!s.offer)continue
  if(s.twin?.g>=3) R.reserve(s)
  const u=s.offer[0]
  if(u && (!examples[u.g] || u.origin===0)) examples[u.g]=s
}
assert.equal(examples.filter(Boolean).length,5)
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try {
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(8000)
  const html=readFileSync('play-preview.html','utf8')
  await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await p.goto('http://localhost:3150/')
  const palette=new Set()
  for(const [g,s] of examples.entries()){
    if(!s.held) s.held=structuredClone(examples[0].offer[0])
    await p.evaluate(s=>localStorage.setItem('demon-lord-099-preview',JSON.stringify({s,opt:{fx:false,sound:false}})),s)
    await p.reload()
    await p.waitForSelector('.rank95 .rankPlate')
    await p.evaluate(()=>document.fonts.ready)
    await p.waitForFunction(()=>getComputedStyle(document.querySelector("#field"),"::after").opacity==="1")
    assert.equal(await p.innerText('.rank95 .rankPlate'),tiers[g])
    assert.equal(await p.locator('#party .rankPlate').count(),s.army.length)
    assert.equal(await p.locator('.route .rankPlate').count(),await p.locator('.route').count())
    const badge=p.locator('.rank95 .rankPlate')
    const color=await badge.evaluate(el=>getComputedStyle(el).backgroundColor)
    palette.add(color)
    assert.equal(color,await p.locator('.arrival').evaluate(el=>getComputedStyle(el).getPropertyValue('--frame').trim()).then(hex=>'rgb('+hex.slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')+')'))
    assert.equal(await p.locator('.heldCard .rankPlate').first().innerText(),tiers[s.held.g])
    assert(await p.locator('.rankPlate,.route,.heldCard').evaluateAll(nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)))
    if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/tier'+g+'.png'})
    console.log(g,await p.innerText('.rank95'),await p.locator('.rankPlate').count())
  }
  assert.equal(palette.size,5)
  await p.click('[data-act="pass"]')
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#field'),'::after').opacity==='0')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
