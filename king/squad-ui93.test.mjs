import { advice } from './counters.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as R from './run.mjs'
import { squads, squadKey } from './squads.mjs'
const br = await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium'})
try {
  const p=await br.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(8000)
  const errors=[]
  p.on('pageerror', e=>errors.push(e.message))
  const html=readFileSync(process.argv[2]||'play.html','utf8')
  await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await p.goto('http://localhost:3150/')
  const load=async s=>{
    await p.evaluate(s=>localStorage.setItem('demon-lord-098',JSON.stringify({s,opt:{fx:false,sound:false}})),s)
    await p.reload()
  }
  const shot=async name=>{if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+name+'.jpg'})}
  for(const [i,key] of Object.keys(squads).entries()){
    const r=[8,16,29,49,58][i]
    let seed=1
    while(squadKey(seed,r)!==key)seed++
    const s=R.fresh(seed)
    s.r=r-1
    s.phase='result'
    assert(R.next(s))
    await load(s)
    const badge=p.locator('#threat')
    assert.equal(await badge.innerText().then(v=>v.includes(squads[key].threat)),true)
    await shot(key)
    if(key==="volley"){
      const unit=p.locator(".actor[data-soldier]").filter({has:p.locator(".risk")}).first()
      assert.equal(await p.locator(".actor .risk").count(),2)
      const box=await unit.boundingBox()
      const x=box.x+box.width*0.5,y=box.y+box.height*0.6
      await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y-55,{steps:8});await p.mouse.up()
      await p.waitForFunction(()=>document.querySelector("#threat em")?.textContent==="표적 없음")
      assert.equal(await p.locator(".actor .risk").count(),0)
    }
    await badge.click()
    await p.waitForSelector('.squadInfo')
    assert((await p.innerText('.squadInfo')).includes(r>10?advice[key]:squads[key].advice))
    assert.equal(await p.locator('#right .unit').count(),s.enemy.length)
    await shot(key+'Panel')
    assert(await p.evaluate(()=>['.round','#threat'].every(sel=>document.querySelector(sel).getBoundingClientRect().right < document.querySelector('#right .panel').getBoundingClientRect().left)))
    assert(await p.evaluate(()=>[...document.querySelectorAll('#right .unit, #right .unit small, #threat')].every(x=>x.scrollWidth<=x.clientWidth+1)))
    await p.click('#right .panel .head')
    await p.reload()
    assert.equal(await badge.getAttribute('aria-expanded'),'false')
    await p.click('#go')
    await p.waitForSelector('[data-act="skipBattle"]')
    assert(!await badge.isVisible())
    await p.click('[data-act="skipBattle"]')
    await p.waitForSelector('#results')
    assert(!await badge.isVisible())
    console.log('PASS',key,r,seed)
  }
  for(const [seed,n] of [[5,3],[3,4]]){
    const s=R.fresh(seed)
    s.r=48;s.phase='result';assert(R.next(s))
    s.army.forEach((u,i)=>{u.pos=[11,12,13,22][i]})
    await load(s)
    const tag=p.locator('#threat em')
    assert.equal(await tag.innerText(),'2연타 · '+n+'명')
    await p.click('#threat')
    assert((await p.innerText('.squadInfo')).includes('2초 뒤'))
    await p.click('#right .panel .head')
    const box=await p.locator(n===3?'.actor[data-soldier="1"]':'.actor[data-soldier="4"]').boundingBox()
    const x=box.x+box.width*.5,y=box.y+box.height*.6
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y+(n===3?-55:55),{steps:8});await p.mouse.up()
    await p.waitForFunction(()=>!document.querySelector('#threat em').textContent.includes('2연타'))
    console.log('PASS double salvo',seed,await tag.innerText())
  }
  for(const r of [3,5,20]){
    const s=R.fresh(97)
    s.r=r-1
    s.phase='result'
    assert(R.next(s))
    await load(s)
    assert(!await p.isVisible('#threat'))
  }
  assert.deepEqual(errors,[])
}finally{await br.close()}
