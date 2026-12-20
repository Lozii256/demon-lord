// Watch the real renderer using three 3-star formations. No roll-rate data.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {markFixture} from './mark-fixture.mjs'
import {dress} from './roster.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try {
  const p=await br.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const html=readFileSync('play-preview.html','utf8')
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('http://localhost:3150/')
  for(const [origin,job,expected] of [[1,4,'rainBolt'],[3,6,'thornRing'],[4,5,'방패 파동']]){
    const i=origin===4?0:origin
    const s=markFixture(17,i,[4])
    s.army[i]=dress({...s.army[i],origin},job)
    await p.evaluate(s=>localStorage.setItem('demon-lord-099-preview',JSON.stringify({s,opt:{sound:false,fx:true,speed:2}})),s)
    await p.reload()
    await p.evaluate(()=>{
      window.seen=new Set()
      new MutationObserver(list=>{
        for (const m of list) for(const n of m.addedNodes) if(n.classList?.contains('vfx')){
          n.classList.forEach(x=>window.seen.add(x))
          if(n.dataset.source) window.seen.add(n.dataset.source)
        }
      }).observe(document.querySelector('#field'),{childList:true,subtree:true})
    })
    await p.click('#go')
    await p.waitForFunction(name=>window.seen.has(name),expected,{timeout:24000})
    console.log('PASS',expected)
    if(await p.isVisible('[data-act=skipBattle]'))await p.click('[data-act=skipBattle]')
    await p.waitForSelector('#results')
  }
  assert.deepEqual(errors,[])
} finally {await br.close()}
