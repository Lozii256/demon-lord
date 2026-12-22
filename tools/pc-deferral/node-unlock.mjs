// A node purchased with N can reveal another specialization while the question is open.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as R from '../../king/run.mjs'
import {SAVE_KEY} from '../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [file,out,observe]=process.argv.slice(2)
const seed=20261222
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
const report={build:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),seed,tests:[],errors:[]}
async function check(mode,open){
  const s=Object.assign(R.fresh(seed,undefined,0,mode),{diceMode:true,mp:5,gold:5,hand:0,stones:3})
  R.frontline(s)
  const units=s.army.slice(0,2)
  for(const [i,u] of units.entries()){
    while(u.lv<3){
      u.abs=R.goal(u)
      s.pending=u.id
      assert.ok(R.evolve(s,0))
    }
    u.practice=(mode==='normal'?15:14)-i
  }
  const p=await browser.newPage({viewport:{width:1280,height:720},locale:'ko-KR'})
  p.setDefaultTimeout(4000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',e=>{if(['error','warning'].includes(e.type()))report.errors.push(e.text().slice(0,140))})
  await p.goto(pathToFileURL(file).href)
  await p.evaluate(([slot,data])=>localStorage.setItem(slot,JSON.stringify(data)),[SAVE_KEY,{s,opt:{sound:false,auto:false,fx:false}}])
  await p.reload()
  const click=k=>p.locator('[data-act="'+k+'"]').click()
  const rows=()=>p.locator('.studyList [data-soldier]').evaluateAll(list=>list.map(e=>Number(e.dataset.soldier)).sort())
  const count=()=>p.locator('#go b').innerText()
  const before=await count()
  if(open){
    await p.keyboard.press('f')
    assert.deepEqual(await rows(),[units[0].id])
  }
  await p.keyboard.press('n')
  await click('inspectNode:9')
  await click('learn:9')
  await click('closeNodes')
  await p.waitForFunction(()=>!document.querySelector('dialog[open]'))
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const after=await count()
  if(!open)await p.keyboard.press('f')
  const shown=await rows()
  const action=await p.locator('[data-act=snoozeStudy]').count()?'snoozeStudy':'deferStudy'
  await click(action)
  const data=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_KEY)
  const deferred=(data.deferredStudies||[]).map(([id])=>id).sort()
  const result={mode,open,before,after,shown,action,deferred,nodes:data.s.nodes,stones:data.s.stones,phase:data.s.phase}
  report.tests.push(result)
  console.log(JSON.stringify(result))
  if(!observe){
    assert.equal(before,'특화 1명 확인')
    assert.equal(after,'특화 2명 확인')
    assert.deepEqual(shown,units.map(u=>u.id).sort())
    assert.deepEqual(deferred,shown)
    assert.deepEqual(data.s.nodes,['manual'])
    assert.equal(data.s.stones,0)
    assert.equal(data.s.phase,'battle')
  }
  await p.close()
}
try{
  for(const mode of ['normal','easy']) for(const open of [true,false])await check(mode,open)
  assert.deepEqual(report.errors,[])
  writeFileSync(out,JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
