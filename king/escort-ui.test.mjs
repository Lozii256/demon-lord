import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {simulate} from './simulate.mjs'
import * as R from './run.mjs'
let fixture
simulate(7001,'summon',8,s=>{if(s.r===49)fixture=structuredClone(s)})
assert.equal(fixture.enemy[0].squad,'ambush')
fixture.army.forEach((u,i)=>u.pos=[0,20,23,40,12,32,13,33][i])
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const p=await br.newPage({viewport:{width:1280,height:720}})
 const html=readFileSync('play-preview.html','utf8'),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 p.setDefaultTimeout(12000)
 for(const protect of [true,false]){
  const s=structuredClone(fixture)
  await p.evaluate(s=>localStorage.setItem('demon-lord-099-preview',JSON.stringify({s,opt:{fx:true,sound:false,speed:1}})),s)
  await p.reload()
  await p.waitForSelector('.actor .risk')
  assert.match(await p.innerText('#bondGoal'),/근접 병사/)
  if(protect){
   const id=s.army[2].id
   const box=await p.locator('.actor[data-soldier="'+id+'"]').boundingBox()
   const field=await p.locator('#field').boundingBox()
   const x=box.x+box.width*.5,y=box.y+box.height*.6
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-field.width*.164,y,{steps:12});await p.mouse.up()
   await p.waitForFunction(()=>document.querySelectorAll('.risk.covered').length===2)
   assert(R.move(s,id,21))
   assert.match(await p.innerText('#bondGoal'),/호위/)
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/escort12.png'})
  }
  const b=R.start(s,true)
  assert.equal(b.raidReport.blocked>0,protect)
  assert.equal(b.raidReport.landed>0,!protect)
  await p.click('#go')
  if(await p.isVisible('[data-act=deferStudy]'))await p.click('[data-act=deferStudy]')
  await p.waitForSelector('[data-act=skipBattle]')
  await p.waitForTimeout(3200)
  await p.click('[data-act=skipBattle]')
  await p.waitForSelector('#results .sealSummary')
  const result=await p.innerText('#results .sealSummary')
  assert.match(result,protect?/호위 2회 성공/:/급습 노출/)
  console.log('PASS',result)
 }
 assert.deepEqual(errors,[])
}finally{await br.close()}
