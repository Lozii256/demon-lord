// Verify the preceding 3-star deferral through a full-gauge checkpoint and save restore.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as R from '../../king/run.mjs'
import {SAVE_KEY} from '../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [file,out]=process.argv.slice(2)
const s=Object.assign(R.fresh(1,undefined,0,'normal'),{diceMode:true,hand:100,mp:5,gold:5,r:4,phase:'result'})
R.next(s)
R.frontline(s)
const unit=s.army[0]
while(unit.lv<3){
  unit.abs=R.goal(unit)
  s.pending=unit.id
  assert.ok(R.evolve(s,0))
}
unit.practice=15
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
const report={build:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),seed:s.seed,mode:s.mode,r:s.r,errors:[],steps:[]}
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},locale:'ko-KR'})
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',e=>{if(['error','warning'].includes(e.type()))report.errors.push(e.text().slice(0,140))})
  const click=a=>page.locator('[data-act="'+a+'"]').click()
  const snapshot=async stage=>{
    const data=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_KEY)
    const {s,deferredStudies}=data
    assert.deepEqual(deferredStudies,[[unit.id,0]])
    assert.equal(s.hand,100)
    const u=s.army.find(u=>u.id===unit.id)
    assert.ok(u.practice>=15&&!u.paths?.length)
    report.steps.push({stage,r:s.r,hand:s.hand,at:s.handWindow?.at,history:s.history.length,practice:u.practice,deferredStudies})
    return s
  }
  await page.goto(pathToFileURL(file).href)
  await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{sound:false,speed:1,fx:false}}])
  await page.reload()
  await page.keyboard.press('f')
  await click('snoozeStudy')
  await click('skipTalk')
  await page.keyboard.press('Space')
  await click('skipToHand')
  await page.locator('#handDialog[open]').waitFor()
  const waiting=await snapshot('waiting')
  assert.ok(waiting.handWindow.skip)
  await page.reload()
  await page.locator('#handDialog[open] .handResume').waitFor()
  assert.deepEqual(await snapshot('restored'),waiting)
  await page.locator('[data-power=hold]').click()
  const result=await snapshot('settled')
  assert.equal(result.history.length,1)
  assert.equal(result.history[0].hand,'hold')
  await page.keyboard.press('f')
  await page.locator('#studyDoor').waitFor()
  assert.equal((await snapshot('next')).r,6)
  assert.equal(await page.locator('#go').getAttribute('aria-label'),'전투 시작')
  await page.locator('#studyDoor').click()
  await click('remindStudy')
  await page.keyboard.press('Escape')
  await page.keyboard.press('f')
  assert.equal(await page.locator('.studyList [data-soldier]').count(),1)
  report.reminderRestored=true
  assert.deepEqual(report.errors,[])
  writeFileSync(out,JSON.stringify(report,null,2)+'\n')
  console.log('5R -> 6R: deferred, saved, held, reactivated')
}finally{await browser.close()}
