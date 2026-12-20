import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import {markFixture} from './mark-fixture.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try {
  const p=await br.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const html=readFileSync(process.argv[2]||'play-preview.html','utf8')
  const key=html.includes('demon-lord-099-preview')?'demon-lord-099-preview':'demon-lord-098'
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('http://localhost:3150/')
  for(const [r,i,ids,mode] of [[2,1,[27,9,28],'venom'],[17,0,[12,25,18],'echo'],[2,1,[27,9,28],'reduced'],[2,1,[27,9,28],'off']]){
    await p.emulateMedia({reducedMotion:mode==='reduced'?'reduce':'no-preference'})
    const s=markFixture(r,i,ids)
    await p.evaluate(([key,s,mode])=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:mode!=='off',sound:false,speed:mode==='venom'?1:3}})),[key,s,mode])
    await p.reload()
    await p.evaluate(()=>{
      window.seenMarks=[]
      new MutationObserver(list=>{
        for(const m of list)for(const n of m.addedNodes)if(n.dataset?.mark)window.seenMarks.push(n.dataset.mark)
      }).observe(document.querySelector('#field'),{childList:true,subtree:true})
    })
    await p.click('#go')
    if(mode==='venom'||mode==='echo'){
      const name=mode==='venom'?'전염':'과충전'
      await p.waitForFunction(name=>window.seenMarks.includes(name),name,{timeout:16000})
      if(mode==='venom'){
        assert.match(await p.innerText('.markCaption'),/전염/)
        const sizes=await p.locator('.skillPing img').evaluateAll(xs=>xs.map(x=>x.offsetWidth))
        assert(sizes.every(x=>x<=22))
      }
      if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+mode+'7.png'})
    }
    if(mode==='echo'&&await p.isVisible('[data-act=skipBattle]'))await p.click('[data-act=skipBattle]')
    await p.waitForSelector('#results',{timeout:18000})
    const seen=await p.evaluate(()=>window.seenMarks)
    if(mode==='off'||mode==='reduced')assert.deepEqual(seen,[])
    console.log(mode,[...new Set(seen)])
  }
  assert.deepEqual(errors,[])
} finally {await br.close()}
