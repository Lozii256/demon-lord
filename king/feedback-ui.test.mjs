import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import { dress } from './roster.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
  const p=await br.newPage({viewport:{width:1440,height:810}})
  const html=readFileSync(process.argv[2]||'play-preview.html','utf8')
  const errors=[], key='demon-lord-099-preview'
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('http://localhost:3150/')
  const load=async(s,fx)=>{
    await p.evaluate(([key,s,fx])=>localStorage.setItem(key,JSON.stringify({s,opt:{fx,sound:false}})),[key,s,fx])
    await p.reload()
  }
  for(const mode of ['normal','easy','hard']){
    await load(R.fresh(11,{},0,mode),false)
    await p.click('#settings')
    const text=await p.locator('.combatGuide').textContent()
    console.log(mode,text.match(/1~19웨이브.{0,25}/)?.[0])
    assert.ok(text.includes(mode==='normal'?'9 / 15 / 21 MP':'12 / 18 / 24 MP'))
  }
  for(const reduced of [false,true]){
    await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
    const s=R.fresh(11)
    const u=s.army[0]=dress({...s.army[0],origin:0,g:0,abs:26,practice:6,preStudy:126,xp:10},1)
    s.pending=u.id
    await load(s,reduced)
    const preview=await p.evaluate(()=>document.body.innerText.match(/3성 시작 숙련 [\d.]+/)?.[0])
    const immediate=await p.locator('[data-act="evolve:0"]').evaluate((el,key)=>{
      el.click()
      const screen=document.querySelector('#screen')
      return [screen.inert,!!document.querySelector('.changing'),JSON.parse(localStorage.getItem(key)).s.army[0].practice]
    },key)
    console.log({reduced,preview,immediate})
    assert.equal(preview,'3성 시작 숙련 7.36')
    assert.deepEqual(immediate,[false,false,7.36])
    await p.click('#settings',{timeout:1500})
    assert.ok(await p.locator('.combatGuide').count())
  }
  assert.deepEqual(errors,[])
}finally{await br.close()}
