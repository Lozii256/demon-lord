// From the project root. Only the initial, isolated 31R test save is injected.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as R from '../../king/run.mjs'
import {SAVE_KEY} from '../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [base,final,output]=process.argv.slice(2)
const hash=d=>createHash('sha256').update(d).digest('hex')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
const report={base:hash(readFileSync(base)),final:hash(readFileSync(final)),browser:browser.version(),seed:1,mode:'normal',r:31,errors:[],tests:[]}
const initial=Object.assign(R.fresh(1,undefined,0,'normal'),{diceMode:true,hand:100,mp:5,gold:5,r:30,phase:'result'})
R.next(initial)
R.frontline(initial)
const sim=structuredClone(initial)
assert.ok(R.beginBattle(sim))
const {crisis}=R.resumeBattle(sim)
async function run(version,method,speed,reload,marchFast=true){
  const p=await browser.newPage({viewport:{width:1280,height:720},locale:'ko-KR'})
  p.setDefaultTimeout(25000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',e=>{if(['error','warning'].includes(e.type()))report.errors.push(e.text().slice(0,140))})
  const conf={version,method,speed,reload,marchFast,speeds:[]}
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_KEY)
  const act=k=>p.locator('[data-act="'+k+'"]').click()
  const pace=async()=>{
    const n=Number((await p.locator('#playback [data-act=speed]').innerText()).replace('×',''))
    conf.speeds.push(n)
    return n
  }
  try{
    await p.goto(pathToFileURL(version==='base'?base:final).href)
    await p.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[SAVE_KEY,{s:initial,opt:{speed:1,marchFast,fx:false,sound:false}}])
    await p.reload()
    await p.keyboard.press('f')
    await p.keyboard.press('Space')
    assert.equal(await pace(),marchFast?2:1)
    assert.equal(await p.locator('#go').getAttribute('aria-label'),'전투 재개')
    if(method==='click'){
      for(const expected of [3,1]){
        await act('speed')
        assert.equal(await pace(),expected)
      }
    }else{
      for(const n of [3,1,2,speed]){
        await p.keyboard.press(String(n))
        assert.equal(await pace(),n)
      }
      for(const k of ['Control+3','Alt+2','Shift+1'])await p.keyboard.press(k)
      assert.equal(await pace(),speed)
    }
    assert.equal((await read()).opt.speed,speed)
    await act(version==='base'?'skipBattle':'skipToHand')
    const wait=p.locator('#handDialog[open]')
    await wait.waitFor()
    const before=await read()
    conf.window=before.s.handWindow
    assert.equal(conf.window.at,crisis.at)
    assert.equal(conf.window.skip,true)
    if(reload){await p.reload();await wait.waitFor();assert.deepEqual((await read()).s.handWindow,conf.window)}
    await p.keyboard.press('3')
    assert.equal((await read()).opt.speed,speed)
    await p.locator('[data-power=raise]').click()
    conf.after=await pace()
    conf.pauseEnabled=await p.locator('#go').isEnabled()
    if(conf.pauseEnabled){
      await p.locator('#go').click()
      assert.equal(await p.locator('#go').getAttribute('aria-label'),'전투 재개')
    }
    await act('skipBattle')
    const result=await read()
    const {s}=result
    assert.equal(s.history.length,1)
    assert.equal(s.hand,0)
    assert.equal(s.history[0].hand,'raise')
    assert.equal(result.opt.speed,speed)
    conf.state=hash(JSON.stringify(s))
    conf.win=s.history[0].win
    assert.equal(conf.after,version==='base'?2:speed)
    console.log(version,method,speed,reload,conf.after,conf.pauseEnabled,conf.state.slice(0,8))
    report.tests.push(conf)
  }finally{await p.close()}
}
try{
  for(const v of ['base','final'])for(const reload of [false,true])await run(v,'click',1,reload)
  for(const n of [1,2,3])await run('final','key',n,true)
  await run('final','key',1,false,false)
  assert.equal(new Set(report.tests.map(t=>t.state)).size,1)
  assert.deepEqual(report.errors,[])
  writeFileSync(output,JSON.stringify(report,null,2)+'\n')
  assert.ok(report.tests.every(t=>t.version==='base'||t.pauseEnabled))
}finally{await browser.close()}
