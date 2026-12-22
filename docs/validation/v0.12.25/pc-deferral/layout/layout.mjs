// Run from the project root with CHROME pointing to a Chromium executable.
// Each page receives a disposable save. All actions after load use real mouse/touch input.
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from '../../../../../king/run.mjs'
import {SAVE_KEY} from '../../../../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [file,out,version]=process.argv.slice(2)
assert.ok(['base','final'].includes(version))
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const seed=20261222
const data={build:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),seed,mode:'normal',version,errors:[],cases:[]}
const desktop=[[1280,720],[1600,900]]
const phones=[[844,390],[390,844],[360,740]]
function save(n){
  const s=Object.assign(R.fresh(seed,undefined,0,'normal'),{diceMode:true,mp:5,gold:5,hand:0})
  R.frontline(s)
  if(n===8)for(const [i,pos] of [1,3,41,43].entries())s.army.push({...s.army[i],id:s.next++,pos})
  for(const u of s.army.slice(0,n)){
    for(let j=0;j<2;j++){
      u.abs=R.goal(u)
      u.lastElement=u.el
      s.pending=u.id
      assert.ok(R.evolve(s,u.id>4?1:0))
    }
    assert.equal(u.lv,3)
    u.practice=15
  }
  return JSON.stringify({s,opt:{speed:1,sound:false,tips:false,auto:false,fx:false}})
}
async function run([width,height],n){
  const touch=width<1000
  const result={width,height,n,touch}
  data.cases.push(result)
  const p=await browser.newPage({viewport:{width,height},locale:'ko-KR',isMobile:touch,hasTouch:touch})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>data.errors.push([width,n,e.message]))
  p.on('console',e=>{if(['warning','error'].includes(e.type()))data.errors.push([width,n,e.text().slice(0,160)])})
  const click=async selector=>{
    const l=p.locator(selector)
    await (touch?l.tap():l.click())
  }
  const go=touch?'[data-mobile="go"]':'#go'
  const action=k=>'[data-act="'+k+'"]'
  const close='#veil .close'
  const settle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'-'+width+'-'+n+'-'+name+'.png'})}
  const view=async selector=>p.locator(selector).evaluate(e=>{
    const r=e.getBoundingClientRect()
    const x=r.x+r.width/2,y=r.y+r.height/2
    const round=n=>Math.round(n*10)/10
    return {box:[r.x,r.y,r.width,r.height].map(round),
      hit:e.contains(document.elementFromPoint(x,y)),inView:r.top>=0&&r.left>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5,
      overflow:[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]}
  })
  // Swipe real scrollers before playback can scroll a control into view automatically.
  const cdp=touch?await p.context().newCDPSession(p):null
  const swipe=async(x,start,end)=>{
    for(let j=0;j<=8;j++){
      const y=start+(end-start)*j/8
      await cdp.send('Input.dispatchTouchEvent',{type:j?'touchMove':'touchStart',touchPoints:[{x,y}]})
      await p.waitForTimeout(20)
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await p.waitForTimeout(360)
  }
  const ensureActions=async()=>{
    const acts=['deferStudy',...(version==='final'?['snoozeStudy']:[]),'studyNow']
    for(let j=0;j<3;j++){
      const available=await Promise.all(acts.map(k=>view(action(k))))
      if(available.every(v=>v.hit&&v.inView))return j
      assert.ok(touch)
      await swipe(width*.53,height-33,45)
    }
    throw Error('actions remain outside screen after scrolling')
  }
  const state=()=>p.evaluate(key=>{
    const {s}=JSON.parse(localStorage.getItem(key))
    return [s.phase,s.r,s.army.filter(u=>u.lv===3).length,s.army.reduce((t,u)=>t+(u.paths||[]).length,0)]
  },SAVE_KEY)
  try{
    await p.addInitScript(([k,raw])=>localStorage.setItem(k,raw),[SAVE_KEY,save(n)])
    await p.goto(pathToFileURL(file).href)
    await settle()
    result.door=await view('#studyDoor')
    await shot('prep')
    assert.deepEqual(await state(),['prep',1,n,0])
    await click(go)
    await p.locator('.studyList').waitFor()
    await settle()
    result.modal=await view('#veil .window')
    result.list=await view('.studyList')
    result.count=await p.locator('.studyList .soldierSummary').count()
    result.actions={}
    for(const k of ['deferStudy',...(version==='final'?['snoozeStudy']:[]),'studyNow']){
      result.actions[k]=await view(action(k))
    }
    await shot('prompt')
    if(touch&&result.list.overflow[1]>0){
      const [x,y,w,h]=result.list.box
      await swipe(x+w*.4,y+h*.87,y+h*.06)
      result.lastInList=await view('.studyList .soldierSummary:last-child')
      assert.ok(result.lastInList.hit)
    }
    result.swipes=await ensureActions()
    await shot('scrolled')
    assert.equal(result.count,n)
    await click(action('studyNow'))
    await settle()
    await shot('school')
    result.school=await view('#veil .window')
    result.tabs=await p.locator('.schoolPanel nav button').count()
    await click('.schoolPanel nav button:last-of-type')
    await settle()
    assert.equal(await p.locator('.schoolPanel nav button:last-of-type.current').count(),1)
    await click(close)
    await settle()
    assert.deepEqual(await state(),['prep',1,n,0])
    await click(go)
    await settle()
    await ensureActions()
    await click(action(version==='final'?'snoozeStudy':'deferStudy'))
    assert.deepEqual(await state(),['battle',1,n,0])
    await click(touch?'[data-mobile="skipBattle"]':action('skipBattle'))
    await click(touch?'[data-mobile="next"]':action('next'))
    await settle()
    assert.deepEqual(await state(),['prep',2,n,0])
    result.doorR2=await view('#studyDoor')
    await click('#studyDoor')
    await settle()
    await shot('door')
    result.reopenedPanel=await view('#veil .window')
    assert.equal(result.reopenedPanel.overflow[0],0)
    result.reopen=await p.locator('.schoolPanel nav button').count()
    assert.equal(result.reopen,n)
    await click('.schoolPanel nav button:last-of-type')
    await settle()
    if(version==='final'){
      const remind=action('remindStudy')
      result.reminder=await view(remind)
      if(!result.reminder.hit){
        assert.ok(touch&&result.reminder.box[1]<0)
        await swipe(width*.6,42,height-35)
        result.reminderAfterScroll=await view(remind)
        assert.ok(result.reminderAfterScroll.hit)
      }
      await shot('remind')
      await click(remind)
      assert.equal(await p.locator(remind).count(),0)
      await click(close)
      await settle()
      await click(go)
      await settle()
      result.reactivated=await p.locator('.studyList .soldierSummary').count()
      assert.equal(result.reactivated,1)
      await shot('reactivated')
      await ensureActions()
      await click(action('studyNow'))
      await settle()
      assert.equal(await p.locator('.schoolPanel nav button:last-of-type.current').count(),1)
    }
    await click(action('evolve:0'))
    assert.deepEqual(await state(),['prep',2,n,1])
    assert.equal(result.tabs,n)
    assert.ok(result.door.hit&&result.doorR2.hit)
    assert.equal(result.modal.overflow[0],0)
    assert.equal(result.school.overflow[0],0)
    result.applied=true
  }catch(e){result.error=e.message.slice(0,380)}
  finally{await p.close()}
}
try{
 for(const n of [8,1])for(const pair of [desktop,phones])await Promise.all(pair.map(size=>run(size,n)))
}finally{await browser.close()}
writeFileSync(out,JSON.stringify(data,null,2)+'\n')
for(const x of data.cases)console.log(x.width,x.n,x.error||'OK',x.swipes,x.reminder?.box,x.reminder?.hit)
assert.equal(data.errors.length,0)
assert.ok(data.cases.every(x=>x.applied))
