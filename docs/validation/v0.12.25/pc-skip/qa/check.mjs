// Run from repository root. All saves are synthetic and live in isolated Chromium contexts.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import * as R from '../../../../../king/run.mjs'
import {choose,choices} from '../../../../../king/hand.mjs'
import {SAVE_KEY} from '../../../../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [file,out,version]=process.argv.slice(2)
assert.ok(['base','final'].includes(version))
const final=version==='final'
const hash=raw=>createHash('sha256').update(raw).digest('hex')
const clean=o=>JSON.parse(JSON.stringify(o))
const state=s=>clean({phase:s.phase,r:s.r,hand:s.hand,mp:s.mp,gold:s.gold,stones:s.stones,
  life:s.life,history:s.history,army:s.army,artifacts:s.artifacts})
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const report={version,build:hash(readFileSync(file)),browser:browser.version(),seed:1,tests:[],errors:[]}
if(!final)assert.equal(report.build,'7f3ccb001bd87e0ec3f069940054827e631759af6c9f59c7ffadd0d90d2b37e6')
const cases=[
  ['won / ordinary skip',5,'skipBattle',null,{replay:true}],
  ['won / live hold',5,null,'hold',{replay:true}],
  ['lost / ordinary skip',6,'skipBattle','hold',{restore:true}],
  ['lost / revive',6,'skipBattle','raise',{replay:true}],
  ['uncharged / 95',6,'skipBattle',null,{charge:95}],
  ['no crisis / ordinary skip',1,'skipBattle',null],
  ['Enter auto-repeat on open',5,null,null,{stray:'Enter'}],
  ['Space on open',5,null,null,{stray:'Space'}],
]
if(final)cases.push(
  ['won / stop and hold',5,'skipToHand','hold',{restore:true,replay:true}],
  ['won / break',5,'skipToHand','break',{replay:true}],
  ['lost / stop and hold',6,'skipToHand','hold',{restore:true,replay:true}],
  ['lost / revive after reload',6,'skipToHand','raise',{restore:true,replay:true}],
  ['lost / rage',6,'skipToHand','rage',{paused:true}],
  ['lost / guard',10,'skipToHand','guard',{replay:true}],
  ['lost / break then refresh',10,'skipToHand','break',{resume:true}],
  ['no crisis / stop',1,'skipToHand',null],
  ['easy / break with keyboard',20,'skipToHand','break',{mode:'easy',keyboard:true,restore:true}],
)
async function run(p,i){
  const [name,round,skip,power,options={}]=cases[i]
  const {mode='normal',charge=100,keyboard=false,stray,replay,restore,resume,paused}=options
  const speed=skip&&round%5===0?1:3
  const row={name,round,mode,charge,speed,skip,power,actions:[]}
  report.tests[i]=row
  const raw=Object.assign(R.fresh(report.seed,undefined,0,mode),{diceMode:true,mp:5,gold:5,r:round-1,phase:'result',hand:charge})
  assert.ok(R.next(raw))
  await p.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[SAVE_KEY,{s:raw,opt:{speed,fx:false,sound:false}}])
  await p.reload()
  const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).s,SAVE_KEY)
  const key=async k=>{await p.keyboard.press(k);row.actions.push('!'+k)}
  const act=k=>p.locator('[data-act="'+k+'"]')
  const click=async k=>{await act(k).click();row.actions.push(k)}
  const d=p.locator('#handDialog[open]')
  const restored=async()=>{await p.reload();row.actions.push('reload')}
  const expected=await read()
  assert.equal(expected.hand,charge)
  assert.equal(expected.phase,'prep')
  assert.equal(expected.history.length,0)
  R.frontline(expected)
  const original=R.start(expected)
  const c=original.crisis
  row.unassisted={win:original.win,at:c?.at??null,reason:c?.reason??null}
  const wantPrompt=c&&(!skip||skip==='skipToHand'||!original.win)
  await p.locator('#go').click()
  row.actions.push('#go')
  if(stray==='Enter'){await p.keyboard.down('Enter');row.actions.push('Enter down')}
  if(round%5===0)await click('skipTalk')
  const canStop=final&&charge===100
  // Only race the clock in the continuous expedition runs. Pause gates before testing an early skip.
  if(paused || (final && skip && round%5===0)){
    await key('Space')
    assert.equal(await p.locator('#go').getAttribute('aria-label'),'전투 재개')
    row.pausedBeforeSkip=true
  }
  assert.equal(await act('skipToHand').isVisible(),canStop)
  if(skip)await click(skip)
  if(wantPrompt){
    await d.waitFor()
    const waiting=await read()
    assert.equal(waiting.hand,100)
    assert.equal(waiting.history.length,0)
    assert.equal(waiting.phase,'battle')
    assert.equal(waiting.handDecision,undefined)
    assert.equal(waiting.handWindow.at,c.at)
    assert.equal(waiting.handWindow.skip,!!skip)
    row.waiting=waiting.handWindow
    const prompt=await d.innerText()
    assert.ok(prompt.includes(c.reason))
    const available=await d.locator('[data-power]').evaluateAll(nodes=>nodes.map(el=>el.dataset.power))
    assert.deepEqual(available.slice().sort(),choices(c).map(x=>x[0]).sort())
    row.powers=available
    if(restore){
      await restored()
      await d.waitFor()
      await d.locator('.handResume').waitFor()
      assert.deepEqual(await read(),waiting)
      row.restored=true
      if(final){
        assert.equal(await p.locator('#go').evaluate(el=>el.disabled),false)
        row.goEnabledOnRestore=true
      }
    }
    row.initialPowerFocus=await p.evaluate(()=>document.activeElement?.dataset?.power??null)
    if(stray){
      if(stray==='Enter'){
        await p.keyboard.down('Enter')
        await p.keyboard.up('Enter')
        row.actions.push('Enter repeat','Enter up')
      }else await key('Space')
      const s=await read()
      row.afterKey={dialog:await d.isVisible(),hand:s.hand,decision:s.handDecision?.key??null}
      if(final){
        assert.deepEqual(row.afterKey,{dialog:true,hand:100,decision:null})
        assert.deepEqual(s,waiting)
      }else assert.deepEqual(row.afterKey,{dialog:false,hand:0,decision:'break'})
      return
    }
    await key('Escape')
    await key('f')
    await key('n')
    assert.ok(await d.isVisible())
    assert.deepEqual(await read(),waiting)
    const target=d.locator('[data-power="'+power+'"]')
    if(keyboard){
      for(let j=0;j<6&&!await target.evaluate(el=>document.activeElement===el);j++)await key('Tab')
      assert.ok(await target.evaluate(el=>document.activeElement===el))
      await key('Control+Enter')
      await key('Alt+Space')
      assert.ok(await d.isVisible())
      assert.deepEqual(await read(),waiting)
      await key('Enter')
    }else{
      await target.click()
      row.actions.push('@'+power)
    }
    assert.equal(await d.count(),0)
    assert.ok(choose(expected,c,power))
    const decided=await read()
    if(decided.phase==='battle'){
      assert.deepEqual(decided.handDecision,expected.handDecision)
      assert.equal(decided.hand,expected.hand)
      assert.equal(decided.handWindow,undefined)
      row.decision=decided.handDecision
      if(final && restore){
        const go=p.locator('#go')
        await go.click()
        row.actions.push('#go')
        assert.equal(await go.getAttribute('aria-label'),'전투 재개')
        await go.click()
        row.actions.push('#go')
        assert.equal(await go.getAttribute('aria-label'),'일시 정지')
        assert.deepEqual(await read(),decided)
        row.goPauseResume=true
      }
      if(resume)await restored()
      else await click('skipBattle')
    }else assert.ok(skip&&power==='hold')
  }
  await p.locator('#results').waitFor()
  const actual=await read()
  const fight=expected.handDecision?R.resumeBattle(expected):original
  assert.ok(R.settle(expected,fight))
  assert.equal(actual.history.length,1)
  assert.equal(actual.handWindow,undefined)
  assert.equal(actual.handDecision,undefined)
  assert.equal(actual.history[0].hand,power??undefined)
  assert.deepEqual(state(actual),state(expected))
  row.result={win:actual.history[0].win,hand:actual.hand,used:actual.history[0].hand??null,life:actual.life,
    mp:actual.mp,gold:actual.gold,stones:actual.stones,time:actual.history[0].time,history:actual.history.length,
    sha256:hash(JSON.stringify(state(actual)))}
  if(replay){
    await click('replayBattle')
    assert.equal(await act('skipToHand').count(),0)
    assert.equal(await d.count(),0)
    await click('skipBattle')
    await p.locator('#results').waitFor()
    assert.equal(await d.count(),0)
    assert.deepEqual(await read(),actual)
    row.replayUnchanged=true
  }
  await restored()
  await p.locator('#results').waitFor()
  assert.deepEqual(await read(),actual)
  row.reloadUnchanged=true
}
async function worker(width){
  const p=await browser.newPage({viewport:{width,height:width*9/16},locale:'ko-KR'})
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',e=>{if(['error','warning'].includes(e.type()))report.errors.push(e.text().slice(0,150))})
  p.setDefaultTimeout(7500)
  await p.goto(pathToFileURL(file).href)
  for(let i=width===1280?0:1;i<cases.length;i+=2){
    try{
      await run(p,i)
      report.tests[i].ok=true
      console.log(i,cases[i][0],'OK')
    }catch(e){
      report.tests[i].error=e.message.slice(0,450)
      console.log(i,cases[i][0],e.stack.slice(0,720))
      await p.keyboard.up('Enter')
    }
    report.tests[i].width=width
  }
  await p.close()
}
try{
  await Promise.all([worker(1280),worker(1600)])
  report.passed=report.tests.filter(t=>t.ok).length
  writeFileSync(out,JSON.stringify(report,null,2)+'\n')
  assert.deepEqual(report.errors,[])
  assert.equal(report.passed,cases.length)
  console.log(version,report.passed,'/',cases.length,'errors',report.errors.length)
}finally{await browser.close()}
