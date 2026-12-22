// Execute from repository root against a standalone HTML. The browser uses a fresh profile per case.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as R from '../../../../../king/run.mjs'
import {SAVE_KEY} from '../../../../../king/save-store.mjs'
import {pacts} from '../../../../../king/pacts.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [html,mode,out]=process.argv.slice(2)
assert.ok(['base','final'].includes(mode))
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']})
const digest=o=>createHash('sha256').update(o).digest('hex')
assert.equal(R.allNodes.length,48)
const report={mode,browser:browser.version(),build:digest(readFileSync(html)),seed:179,cases:[],errors:[]}
const expectedBase=mode==='base'
const state=v=>({nodes:v.nodes,stones:v.stones,pact:v.pact??null,rate:R.trainingRate(v),phase:v.phase,history:v.history.length})
const normal=text=>text.replace(/\s+/g,' ').trim()
async function exercise(width,height){
 const row={width,height,checks:[],focus:[],ledger:[],geometry:[],status:{}}
 report.cases.push(row)
 const p=await browser.newPage({viewport:{width,height},locale:'ko-KR'})
 p.setDefaultTimeout(5000)
 p.on('pageerror',err=>report.errors.push(err.message))
 p.on('console',m=>{if(['error','warning'].includes(m.type()))report.errors.push(m.text())})
 await p.goto(pathToFileURL(html).href,{waitUntil:'domcontentloaded'})
 const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
 const pane=p.locator('#nodePane')
 const act=a=>pane.locator('[data-act="'+a+'"]')
 const click=a=>act(a).click()
 const getText=async loc=>normal(await loc.innerText())
 const open=async()=>{await p.keyboard.press('n');await pane.waitFor()}
 const close=async()=>{await p.keyboard.press('Escape');await pane.waitFor({state:'hidden'})}
 async function load(stones){
  const s=Object.assign(R.fresh(report.seed,{stones,stoneScale:2,nodes:[]},0,'normal'),{diceMode:true,mp:5,gold:5,hand:0})
  R.frontline(s)
  await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{fx:false,sound:false,speed:1,auto:false,marchFast:false}})),[SAVE_KEY,s])
  await p.reload()
  assert.deepEqual(state(await save()),state(s))
  return s
 }
 async function expectFocus(stage){
  const current=await p.evaluate(()=>document.activeElement.dataset.act??document.activeElement.tagName)
  row.focus.push([stage,current])
  if(expectedBase)assert.equal(current,'closeNodes')
  else {
   assert.notEqual(current,'closeNodes',stage)
   const action=stage.split(':')[0]
   const id=Number(stage.split(':')[1])
   if(action==='learn'){
    const n=R.allNodes[id]
    const target=n.pact?'pickPact:'+pacts.findIndex(q=>q.id===n.pact):'inspectNode:'+R.coreNodes.indexOf(n)
    assert.equal(current,target)
   }else assert.equal(current,stage.replace('equipPact:','pickPact:'))
  }
 }
 async function geo(stage){
  const v=await pane.evaluate(n=>{
   const r=n.getBoundingClientRect()
   return {w:Math.round(r.width),h:Math.round(r.height),scrollX:n.scrollWidth-n.clientWidth,
    scrollY:n.scrollHeight-n.clientHeight,visible:r.top>=0&&r.left>=0&&r.bottom<=innerHeight+.5&&r.right<=innerWidth+.5}
  })
  assert.ok(v.visible);assert.equal(v.scrollX,0)
  row.geometry.push({stage,...v})
 }
 let s=await load(0)
 const initial=await save()
 await open()
 await geo('zero')
 if(row.geometry.at(-1).scrollY){
  await p.mouse.move(width/2,height/2)
  await p.mouse.wheel(0,400)
  await p.waitForFunction(()=>document.querySelector('#nodePane').scrollTop>0)
  row.scrolled=await pane.evaluate(n=>n.scrollTop)
  await p.mouse.wheel(0,-400)
  await p.waitForFunction(()=>document.querySelector('#nodePane').scrollTop===0)
 }
 const total=async n=>{
  const text=await getText(pane)
  const re=new RegExp('(?:^|[^0-9])'+n+'\\s*/\\s*48(?:[^0-9]|$)')
  assert.equal(re.test(text),!expectedBase,text)
  row.status['total'+n]=re.test(text)
 }
 await total(0)
 assert.equal(await pane.locator('.talent').count(),16)
 assert.equal(await pane.locator('.talent.open').count(),0)
 await click('inspectNode:0')
 row.status.short=await getText(pane.locator('.realmDetail'))
 assert.match(row.status.short,/부족/)
 assert.ok(await act('learn:0').isDisabled())
 await click('inspectNode:1')
 row.status.locked=await getText(pane.locator('.realmDetail'))
 assert.match(row.status.locked,/훈련 Ⅰ 필요/)
 assert.ok(await act('learn:1').isDisabled())
 await close()
 assert.deepEqual(await save(),initial)
 row.checks.push('no funds and unmet prerequisite, open/close preserves save')
 await open()
 row.tabs=[]
 for(let i=0;i<6;i++){
  await p.keyboard.press('Tab')
  const next=await p.evaluate(()=>document.activeElement.dataset.act??document.activeElement.tagName)
  row.tabs.push(next)
  if(next==='nodeTab:1')break
 }
 assert.equal(row.tabs.at(-1),'nodeTab:1')
 await p.keyboard.press('Enter')
 await pane.locator('.oaths').waitFor()
 await expectFocus('nodeTab:1')
 await close()
 assert.deepEqual(await save(),initial)
 row.checks.push('N, keyboard tab navigation, Enter, Escape')
 s=await load(30)
 const check=async stage=>{
  const v=state(await save())
  assert.deepEqual(v,state(s))
  row.ledger.push({stage,...v})
 }
 const learn=async i=>{
  assert.ok(await act('learn:'+i).isEnabled())
  assert.equal(R.learn(s,i),true)
  await click('learn:'+i)
  await check('learn:'+i)
  assert.ok(await act('learn:'+i).isDisabled())
  await expectFocus('learn:'+i)
 }
 row.modified=[]
 for(const key of ['Control+Space','Control+Enter']){
  await open()
  await click('inspectNode:0')
  for(let step=0;step<18;step++){
   await p.keyboard.press('Tab')
   if(await act('learn:0').evaluate(b=>b===document.activeElement))break
  }
  assert.ok(await act('learn:0').evaluate(b=>b===document.activeElement))
  await p.keyboard.press(key)
  const after=state(await save())
  row.modified.push({key,after})
  if(!expectedBase)assert.deepEqual(after,state(s))
  await close()
  s=await load(30)
 }
 await open()
 for(let i=0;i<4;i++){
  await click('inspectNode:'+i)
  await learn(i)
  assert.match(await getText(pane.locator('.realmHead')),new RegExp('강화 적립 \\+'+R.trainingRate(s)+'%'))
 }
 await click('inspectNode:10')
 assert.ok(await act('learn:42').isDisabled())
 await click('inspectNode:4')
 await learn(4)
 await click('inspectNode:10')
 await learn(42)
 await geo('training')
 row.checks.push('training I-IV and luck-advanced via visible controls, no repeat charge')
 await click('nodeTab:1')
 await expectFocus('nodeTab:1')
 assert.equal(await pane.locator('.oaths button').count(),8)
 row.previews=[]
 for(const [i,entry] of pacts.entries()){
  await click('pickPact:'+i)
  const text=await getText(pane.locator('.oathInfo div').first())
  const eligible=s.army.filter(u=>entry.accept(u,s.army,s)).length
  const button=await getText(act('pickPact:'+i))
  row.previews.push({id:entry.id,eligible,text,button})
  const overlap=await pane.evaluate(n=>{
   const labels=[...n.querySelectorAll('.oaths button,.oathInfo button,.oathInfo strong,.realmHead button,.realmHead span')]
   const rect=labels.map(e=>e.getBoundingClientRect())
   const faults=[]
   for(const [i,a] of rect.entries()){
    if(labels[i].scrollWidth>labels[i].clientWidth+1||labels[i].scrollHeight>labels[i].clientHeight+1)faults.push('overflow '+i)
    for(const [j,b] of rect.entries())if(i<j&&a.right>b.left+1&&b.right>a.left+1&&a.bottom>b.top+1&&b.bottom>a.top+1)faults.push('overlap '+i+'/'+j)
   }
   return faults
  })
  assert.deepEqual(overlap,[])
  assert.ok(text.includes(entry.name))
  if(!expectedBase)assert.ok(button.includes(eligible?'대상 '+eligible+'명':'조건 미충족'),button)
  assert.equal(await pane.locator('.oathInfo button').count(),5)
  assert.equal(await pane.locator('.oathInfo button:enabled').count(),1)
 }
 await check('previews')
 await click('pickPact:5')
 await expectFocus('pickPact:5')
 await p.keyboard.press('Enter')
 await pane.waitFor({state:expectedBase?'hidden':'visible'})
 row.afterPactEnter=await pane.isVisible()
 await check('afterPactEnter')
 if(expectedBase){await open();await click('nodeTab:1')}
 await click('pickPact:0')
 await learn(10)
 assert.equal(s.pact,'lone')
 await learn(11)
 assert.ok(await act('learn:13').isDisabled())
 await click('pickPact:1')
 await learn(14)
 assert.equal(s.pact,'lone')
 const equip=async i=>{
  assert.ok(R.setPact(s,i))
  await click('equipPact:'+i)
  await check('equipPact:'+i)
  await expectFocus('equipPact:'+i)
 }
 await equip(1)
 row.status.inactive=await getText(pane.locator('.oathInfo div').first())
 assert.match(row.status.inactive,/5~6명/)
 if(expectedBase)assert.match(row.status.inactive,/0명 적용 중/)
 else assert.doesNotMatch(row.status.inactive,/0명 적용 중/)
 await equip(1)
 assert.equal(s.pact,null)
 await click('pickPact:0')
 await equip(0)
 row.status.active=await getText(pane.locator('.oathInfo div').first())
 assert.match(row.status.active,/4명 적용/)
 await geo('oath')
 await close()
 const prior=await save()
 await p.reload()
 await p.locator('#go').waitFor()
 assert.deepEqual(await save(),prior)
 await check('reload')
 await open();await total(9);await click('nodeTab:1')
 assert.equal(await getText(pane.locator('.oathInfo strong')),pacts[0].name)
 await close()
 row.checks.push('auto-equip, switch, unequip, re-equip, unmet party, save and reopen')
 await p.locator('#go').click()
 await p.locator('#screen.playing').waitFor()
 await open()
 const during=await save()
 assert.equal(during.phase,'battle')
 assert.equal(await p.locator('#go').getAttribute('aria-label'),'전투 재개')
 await click('inspectNode:5')
 assert.ok(await act('learn:5').isDisabled())
 row.status.lock=await getText(pane.locator('.realmDetail'))
 row.status.trainingLegend=await getText(pane.locator('.legend17'))
 if(!expectedBase)assert.match(await getText(pane),/전투 종료 후/)
 await click('nodeTab:1')
 assert.equal(await pane.locator('.oathInfo button:enabled').count(),0)
 assert.match(await getText(pane.locator('.oathInfo')),/전투 종료 후/)
 await click('pickPact:1')
 assert.equal(await pane.locator('.oathInfo button:enabled').count(),0)
 assert.deepEqual(await save(),during)
 await close()
 await p.locator('#go[aria-label="일시 정지"]').waitFor()
 await p.keyboard.press('Space')
 await p.locator('#go[aria-label="전투 재개"]').waitFor()
 await open();await close()
 await p.waitForTimeout(100)
 assert.equal(await p.locator('#go').getAttribute('aria-label'),'전투 재개')
 assert.deepEqual(await save(),during)
 row.checks.push('battle locks, auto pause/resume and manual pause retained')
 await p.close()
 console.log(mode,width,'ok')
}
try{
 for(const [w,h] of [[1280,720],[1600,900],[1152,648]])await exercise(w,h)
 assert.deepEqual(report.errors,[])
}finally{
 writeFileSync(out,JSON.stringify(report,null,2)+'\n')
 await browser.close()
}
