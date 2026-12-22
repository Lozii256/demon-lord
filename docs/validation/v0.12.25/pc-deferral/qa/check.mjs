// Run from the repository root. Supply two standalone HTMLs and a JSON output path.
// The baseline-only invocation expects a single path and is for test setup.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as R from '../../../../../king/run.mjs'
import * as M from '../../../../../king/mastery.mjs'
import {SAVE_KEY,SAVE_CHAIN} from '../../../../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [base,file,out]=process.argv.slice(2)
const seed=20261222
const sha=d=>createHash('sha256').update(d).digest('hex')
const build=f=>{
  const html=readFileSync(f,'utf8')
  const [map,content]=html.match(/<script type="importmap">(.*?)<\/script>/)
  return {sha256:sha(html),outer:sha(html.replace(map,'')),modules:JSON.parse(content).imports}
}
const before=build(base)
assert.equal(before.sha256,'5f19d9b637e63e0c88c44dc8850e2065a86bfb4b6047f2ea4b9d8481c5dda92a')
const report={seed,baseline:before.sha256,outer:before.outer,modules:Object.keys(before.modules).length,
  tests:[],errors:[]}
if(file){
  const after=build(file)
  report.final=after.sha256
  assert.equal(before.outer,after.outer)
  assert.deepEqual(Object.keys(before.modules),Object.keys(after.modules))
  report.changed=Object.keys(after.modules).filter(k=>before.modules[k]!==after.modules[k])
  assert.deepEqual(report.changed,['dl/king/ui.mjs'])
}
function snapshot(mode,points=[M.milestones({mode})[0]]){
  const s=Object.assign(R.fresh(seed,undefined,0,mode),{diceMode:true,mp:5,gold:5,hand:0})
  R.frontline(s)
  points.forEach((value,i)=>{
    const u=s.army[i]
    while(u.lv<3){
      u.abs=R.goal(u)
      s.pending=u.id
      assert.ok(R.evolve(s,0))
    }
    u.practice=value
  })
  return {s,opt:{speed:1,sound:false,tips:true,auto:false,fx:false}}
}
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
report.browser=browser.version()
const sorted=items=>items.slice().sort(([a],[b])=>a-b)
const saved=async(p,k=SAVE_KEY)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k)
async function run(version,name,data,test,width=1280,key=SAVE_KEY){
  const p=await browser.newPage({locale:'ko-KR',viewport:{width,height:width*9/16}})
  p.setDefaultTimeout(4500)
  const r={version,name,width,mode:data.s.mode,log:[]}
  report.tests.push(r)
  p.on('pageerror',e=>report.errors.push([name,e.message]))
  p.on('console',e=>{if(['warning','error'].includes(e.type()))report.errors.push([name,e.text().slice(0,130)])})
  const read=()=>saved(p)
  const ui=k=>p.locator(k.startsWith('#')?k:'[data-act="'+k+'"]')
  const click=async k=>{await ui(k).click();r.log.push(k)}
  const press=async k=>{await p.keyboard.press(k);r.log.push('!'+k)}
  const reload=async()=>{await p.reload();r.log.push('reload')}
  const list=async ids=>{
    assert.match(await p.locator('#veil h2').innerText(),/전투 전 특화/)
    const rows=await p.locator('.studyList [data-soldier]').evaluateAll(els=>els.map(e=>[+e.dataset.soldier,e.querySelector(':scope > b').innerText]))
    assert.deepEqual(rows.map(v=>v[0]).sort(),ids)
    assert.equal(await ui('deferStudy').isVisible(),true)
    assert.equal(await ui('studyNow').isVisible(),true)
    assert.equal(await ui('snoozeStudy').isVisible(),version==='final')
    r.log.push({rows})
    return rows
  }
  const check=async(phase,deferred=[],round=1)=>{
    const {s,deferredStudies}=await read()
    const actual={r:s.r,phase:s.phase,deferred:sorted(deferredStudies||[])}
    r.log.push(actual)
    assert.deepEqual(actual,{r:round,phase,deferred})
    return s
  }
  const advance=async (deferred,round=1,interrupted=false)=>{
    const pre=await check('battle',deferred,round)
    if(interrupted)await reload()
    else await click('skipBattle')
    await ui('next').waitFor()
    const result=await check('result',deferred,round)
    assert.equal(result.history.length,round)
    await press('f')
    const prep=await check('prep',deferred,round+1)
    assert.deepEqual(prep.army,result.army)
    assert.equal(prep.history.length,round)
    assert.equal(await ui('#studyDoor').isVisible(),true)
    const unit=prep.army[0]
    assert.ok(unit.practice>=pre.army[0].practice)
    assert.deepEqual(unit.paths,pre.army[0].paths)
    r.log.push({practice:[pre.army[0].practice,unit.practice],win:prep.history.at(-1).win})
    return prep
  }
  try{
    // Only inject once. F5 must read the game's own subsequent saves.
    await p.goto(pathToFileURL(version==='final'?file:base).href)
    await p.evaluate(([current,slot,initial])=>{
      if(slot!==current)localStorage.removeItem(current) // fresh isolated test browser only
      localStorage.setItem(slot,initial)
    },[SAVE_KEY,key,JSON.stringify(data)])
    await p.reload()
    await ui('#go').waitFor({state:'attached'})
    await test({p,read,ui,click,press,reload,list,check,advance,r})
    r.ok=true
  }catch(e){
    r.ok=false
    r.failure=e.message.slice(0,450)
    r.ui=(await p.locator('#veil').innerText()).slice(0,240)
    console.error(name,e.stack.slice(0,620),r.ui)
  }finally{await p.close()}
}
const cases=[]
const add=(...args)=>cases.push(args)
for(const version of file?['base','final']:['base']){
  add(version,'legacy & one round',snapshot('normal'),async({p,read,ui,press,click,reload,list,check,advance,r})=>{
    const old=await saved(p,SAVE_CHAIN[1])
    const initial=await read()
    assert.equal(initial.s.seed,seed)
    for(const exit of ['Escape','back','backdrop','studyNow']){
      await press('f')
      await list([1])
      if(exit==='backdrop')await p.mouse.click(15,15)
      else if(exit==='Escape')await press('Escape')
      else if(exit==='back')await click('back')
      else {
        await click('studyNow')
        assert.equal(await p.locator('.schoolPanel').isVisible(),true)
        await press('Escape')
      }
      assert.equal(await p.locator('#veil h2').isVisible(),false)
      assert.deepEqual(await read(),initial)
    }
    await click('#go')
    await list([1])
    await click('deferStudy')
    const prep=await advance([])
    r.afterRound=sha(JSON.stringify(prep))
    await reload()
    await check('prep',[],2)
    await press('f')
    await list([1])
    assert.deepEqual(await saved(p,SAVE_CHAIN[1]),old)
  },1280,SAVE_CHAIN[1])
  const mandatory=snapshot('easy')
  mandatory.s.army[1].abs=R.goal(mandatory.s.army[1])
  mandatory.s.pending=2
  add(version,'mandatory promotion',mandatory,async({p,press,click,ui,check,list})=>{
    for(const k of ['Escape','f']){
      await press(k)
      assert.match(await p.locator('#veil h2').innerText(),/^진화/)
      assert.equal(await ui('back').count(),0)
      assert.equal((await check('prep')).pending,2)
    }
    await click('evolve:0')
    const s=await check('prep')
    assert.equal(s.army[1].lv,2)
    assert.equal(s.pending,undefined)
    await press('f')
    await list([1])
  },1600)
}
if(file){
  const first=[[1,0]]
  const manual=snapshot('normal',[15,14])
  manual.deferredStudies=first
  manual.s.stones=3
  add('final','new soldier from manual while in school',manual,async({p,ui,click,press,list,check,reload})=>{
    await click('#studyDoor')
    assert.equal(await p.locator('.schoolPanel nav button').count(),1)
    await press('n')
    await click('inspectNode:9')
    await click('learn:9')
    await click('closeNodes')
    await p.locator('#nodePane').waitFor({state:'hidden'})
    assert.equal(await p.locator('.schoolPanel nav button').count(),2)
    assert.match(await ui('studyMenu:1').innerText(),/미룸/)
    assert.doesNotMatch(await ui('studyMenu:2').innerText(),/미룸/)
    await press('Escape')
    const s=await check('prep',first)
    assert.deepEqual(s.nodes,['manual'])
    assert.equal(s.stones,0)
    assert.equal(await p.locator('#party .canStudy').count(),2)
    assert.match(await ui('#go').innerText(),/1명/)
    assert.match(await ui('#studyDoor').innerText(),/2명/)
    await press('f')
    await list([2])
    await reload()
    await press('f')
    await list([2])
  })
  add('final','restore reminders individually',snapshot('normal',[15,15]),async({p,ui,click,press,check,advance,reload,list,r})=>{
    const two=[[1,0],[2,0]]
    await press('f')
    await list([1,2])
    await click('snoozeStudy')
    const prep=await advance(two)
    assert.equal(await ui('#go').getAttribute('aria-label'),'전투 시작')
    assert.match(await ui('#studyDoor').innerText(),/2명/)
    await click('#studyDoor')
    await click('studyMenu:2')
    assert.match(await ui('studyMenu:2').innerText(),/미룸/)
    await click('remindStudy')
    assert.equal(await ui('remindStudy').isVisible(),false)
    assert.doesNotMatch(await ui('studyMenu:2').innerText(),/미룸/)
    assert.match(await ui('studyMenu:1').innerText(),/미룸/)
    assert.equal(await p.locator('.schoolPanel nav button.current').getAttribute('data-act'),'studyMenu:2')
    await press('Escape')
    const after=await check('prep',first,2)
    assert.deepEqual(after,prep)
    assert.equal(await ui('#go').getAttribute('aria-label'),'전투 전 특화 확인')
    assert.match(await ui('#go').innerText(),/1명/)
    assert.match(await ui('#studyDoor').innerText(),/2명/)
    await reload()
    await check('prep',first,2)
    await press('f')
    await list([2])
    r.sameRunState=sha(JSON.stringify(after))
  },1600)
  add('final','keyboard, suppression, reload, restart',snapshot('normal'),async({p,ui,press,click,list,check,reload,advance,r})=>{
    await press('f')
    await list([1])
    for(let i=0;i<8;i++){
      await press('Tab')
      if(await ui('snoozeStudy').evaluate(e=>e.matches(':focus')))break
    }
    assert.ok(await ui('snoozeStudy').evaluate(e=>e.matches(':focus')))
    await press('Control+Enter')
    await check('prep')
    await press('Enter')
    const prep=await advance(first)
    r.sameResultAsOnce=sha(JSON.stringify(prep))
    assert.equal(r.sameResultAsOnce,report.tests.find(t=>t.version==='base'&&t.afterRound).afterRound)
    await reload()
    const restored=await check('prep',first,2)
    assert.deepEqual(restored.army,prep.army)
    await click('#studyDoor')
    await click('back')
    await check('prep',first,2)
    await click('#go')
    await advance(first,2,true)
    await click('#settings')
    await click('restart')
    await click('fresh:0')
    const fresh=await check('prep')
    assert.equal(fresh.history.length,0)
    assert.equal(fresh.army[0].id,1)
    assert.equal(fresh.army[0].lv,1)
    assert.equal(await ui('#studyDoor').isVisible(),false)
    await reload()
    await check('prep')
  },1600)
  add('final','new soldier, manual tabs, both defer options',snapshot('easy',[14,14,13]),async({p,ui,press,click,list,check,reload,advance})=>{
    const two=[[1,0],[2,0]]
    await click('#go')
    await list([1,2])
    await click('snoozeStudy')
    const s=await advance(two)
    assert.equal(s.army[2].practice,14.25)
    await press('f')
    await list([3])
    await click('studyNow')
    const tabs=p.locator('.schoolPanel nav button')
    assert.equal(await tabs.count(),3)
    assert.equal(await p.locator('.schoolPanel nav button.current').getAttribute('data-act'),'studyMenu:3')
    await click('studyMenu:1')
    assert.equal(await p.locator('.schoolPanel nav button.current').getAttribute('data-act'),'studyMenu:1')
    await press('Escape')
    await press('f')
    await list([3])
    await click('deferStudy')
    await advance(two,2)
    await reload()
    await click('#go')
    await list([3])
    await click('snoozeStudy')
    await check('battle',[[1,0],[2,0],[3,0]],3)
  })
  add('final','same soldier, second tier and awakening',snapshot('easy',[40]),async({p,ui,press,click,list,check,advance,reload})=>{
    await press('f')
    await list([1])
    await click('snoozeStudy')
    await advance(first)
    for(let step=1;step<=3;step++){
      await click('#studyDoor')
      assert.equal(await p.locator('.schoolPanel .talentCard').count(),2)
      await click('evolve:1')
      const s=await check('prep',[],2)
      assert.deepEqual(s.army[0].paths,Array(step).fill(1))
      assert.equal(s.army[0].practice,40)
      await reload()
      assert.equal(await ui('#studyDoor').isVisible(),step<3)
      await press('f')
      if(step===3){
        await check('battle',[],2)
        break
      }
      const [[,label]]=await list([1])
      assert.equal(label,['','2차 특화','최종 각성'][step])
      await press('Escape')
    }
  },1600)
  const mandatory=snapshot('normal')
  mandatory.deferredStudies=first
  mandatory.s.army[1].abs=R.goal(mandatory.s.army[1])
  mandatory.s.pending=1
  mandatory.s.queuedEvolution=2
  add('final','queued promotion after manual close',mandatory,async({p,ui,press,click,check})=>{
    assert.ok(await p.locator('.schoolPanel').isVisible())
    await press('Escape')
    await press('f')
    assert.match(await p.locator('#veil h2').innerText(),/^진화/)
    assert.equal(await ui('back').count(),0)
    assert.equal((await check('prep',first)).pending,2)
    await click('evolve:0')
    await check('prep',first)
    await press('f')
    await check('battle',first)
  })
  const stale=snapshot('easy',[14,14])
  stale.deferredStudies=[[1,1],[99,0],[3,0]]
  add('final','stale rank, absent and ineligible soldiers',stale,async({press,list,check})=>{
    await check('prep')
    await press('f')
    await list([1,2])
  })
  const corrupt=snapshot('normal')
  corrupt.deferredStudies=[null,{},['1',0],[1,'0'],[1],[]]
  add('final','malformed records',corrupt,async({press,list,check})=>{
    await check('prep')
    await press('f')
    await list([1])
  })
  const boss=snapshot('normal')
  boss.s.r=5
  R.stage(boss.s)
  assert.ok(boss.s.enemy.some(e=>e.champion))
  add('final','gate introduction',boss,async({ui,press,click,list,check})=>{
    await press('f')
    await list([1])
    await click('snoozeStudy')
    assert.ok(await ui('#line').isVisible())
    await check('prep',first,5)
    await click('skipTalk')
    await check('battle',first,5)
  })
}
try{
  for(const args of cases)await run(...args)
}finally{await browser.close()}
report.passed=report.tests.filter(t=>t.ok).length
console.log(report.passed,'/',report.tests.length,'errors',report.errors.length)
if(out)writeFileSync(out,JSON.stringify(report,null,2)+'\n')
assert.deepEqual(report.errors,[])
assert.equal(report.passed,report.tests.length)
if(file){
  const hashes=report.tests.filter(t=>t.afterRound).map(t=>t.afterRound)
  assert.equal(hashes.length,2)
  assert.equal(hashes[0],hashes[1])
}
