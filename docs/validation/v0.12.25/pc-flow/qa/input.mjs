// Independent checks on a standalone build. From the checkout root, pass HTML, output JSON and (optionally) "observe".
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as R from '../../../../../king/run.mjs'
import {SAVE_KEY as slot} from '../../../../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [file,out,observation]=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const sha=d=>createHash('sha256').update(d).digest('hex')
const seed=20261222
const options={speed:1,sound:false,tips:true,auto:false,fx:true}
const s=Object.assign(R.fresh(seed,undefined,0,'normal'),{diceMode:true,mp:5,gold:5,hand:0})
R.frontline(s)
const raw=JSON.stringify({s,opt:options})
const result={build:sha(readFileSync(file)),browser:browser.version(),seed,mode:s.mode,initialMP:s.mp,errors:[],tests:[]}
const cases=[]
const add=(name,expected,act,width=1280)=>cases.push({name,expected,act,width})
const dispatch=(p,code,key,extra={})=>p.evaluate(({code,key,extra})=>{
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{code,key,cancelable:true,bubbles:true,...extra}))
},{code,key,extra})
for(const key of ['Control+f','Control+m','Control+n','Control+s','Meta+b','Alt+f','Control+Space']){
  add(key,'prep',p=>p.keyboard.press(key))
}
add('IME composition','prep',p=>dispatch(p,'KeyM','Process',{isComposing:true}))
add('IME keyCode 229','prep',p=>dispatch(p,'KeyM','Process',{keyCode:229}))
add('Korean physical M','roll',p=>dispatch(p,'KeyM','ㅡ'))
add('Korean physical F','battle',p=>dispatch(p,'KeyF','ㄹ'))
for(const [key,expected] of [['n','nodes'],['b','book'],['s','shop'],['Tab','prep'],['Escape','prep'],['mouse','settings']]){
  add('hold Space / '+key+' / release',expected,async p=>{
    await p.keyboard.down('Space')
    if(key==='mouse')await p.click('#settings')
    else await p.keyboard.press(key)
    await p.keyboard.up('Space')
  })
}
add('hold Space / focus moves / release','prep',async p=>{
  await p.keyboard.down('Space')
  await p.focus('#shop')
  await p.keyboard.up('Space')
})
add('hold Space / blur / release','prep',async p=>{
  await p.keyboard.down('Space')
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await p.keyboard.up('Space')
})
add('Tab to button / Space','difficulty',async p=>{
  await p.keyboard.press('Tab')
  assert.equal(await p.evaluate(()=>document.activeElement.id),'difficulty')
  await p.keyboard.press('Space')
})
add('Tab to shop / Space','shop',async p=>{
  for(let i=0;i<55;i++){
    await p.keyboard.press('Tab')
    if(await p.evaluate(()=>document.activeElement.id==='shop'))break
  }
  assert.equal(await p.evaluate(()=>document.activeElement.id),'shop')
  await p.keyboard.press('Space')
},1600)
add('settings slider / N','settings',async p=>{
  await p.click('#settings')
  await p.click('[data-act=sound]')
  await p.locator('input[type=range]').first().focus()
  await p.keyboard.press('n')
},1600)
for(const [key,expected] of [['s','shop'],['b','book'],['n','nodes'],['m','roll'],['Space','roll'],['f','battle']]){
  add('plain '+key,expected,p=>p.keyboard.press(key),1600)
}
add('battle / Ctrl+Space','battle',async p=>{
  await p.keyboard.press('f')
  await p.keyboard.press('Control+Space')
},1600)
add('battle / Space','paused',async p=>{
  await p.keyboard.press('f')
  await p.keyboard.press('Space')
},1600)
add('battle / Escape / Space','battle',async (p,record)=>{
  await p.keyboard.press('f')
  await p.keyboard.press('Escape')
  record.paused=await p.locator('#go').innerText()
  assert.match(record.paused,/재개/)
  await p.keyboard.press('Space')
},1600)
add('nodes / tabs and pacts / Escape','prep',async (p,record)=>{
  await p.keyboard.press('n')
  record.focus=[]
  for(const k of ['nodeTab:1','pickPact:2','pickPact:4','nodeTab:0','nodeTab:1']){
    await p.click('[data-act="'+k+'"]')
    record.focus.push(await p.evaluate(()=>document.activeElement?.dataset.act||document.activeElement?.tagName))
  }
  await p.keyboard.press('Escape')
  await p.locator('#nodePane').waitFor({state:'hidden'})
},1600)
add('shop / Escape','prep',async p=>{
  await p.keyboard.press('s')
  await p.keyboard.press('Escape')
})
async function run(t,i){
  const {name,width,act,expected}=t
  const record={name,width,expected}
  result.tests[i]=record
  const p=await browser.newPage({viewport:{width,height:width*9/16},locale:'ko-KR'})
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>result.errors.push([name,e.message]))
  p.on('console',e=>{if(['warning','error'].includes(e.type()))result.errors.push([name,e.text().slice(0,180)])})
  const read=async()=>p.evaluate(slot=>{
    const {s}=JSON.parse(localStorage.getItem(slot))
    const title=document.querySelector('#veil h2')?.innerText.trim()||''
    const n=document.querySelector('#nodePane')?.open
    const pause=/재개/.test(document.querySelector('#go').innerText)
    return {mode:s.mode,phase:s.phase,mp:s.mp,dice:!!s.dice,nodes:n,title,paused:pause,save:JSON.stringify(s)}
  },slot)
  try{
    await p.addInitScript(([key,raw])=>localStorage.setItem(key,raw),[slot,raw])
    await p.goto(pathToFileURL(file).href)
    const before=await read()
    assert.equal(before.mode,'normal')
    assert.equal(before.phase,'prep')
    assert.equal(before.mp,5)
    await act(p,record)
    const {save,...r}=await read()
    record.actual=r
    record.runUnchanged=before.save===save
    const state=r.dice?'roll':r.phase==='battle'?r.paused?'paused':'battle':r.nodes?'nodes':
      /상점/.test(r.title)?'shop':/도감/.test(r.title)?'book':/설정/.test(r.title)?'settings':
      /난이도/.test(r.title)?'difficulty':r.title||r.phase
    record.ok=state===expected&&r.mp===(expected==='roll'?4:5)&&
       (['battle','paused','roll'].includes(expected)||record.runUnchanged)
    if(!record.ok)console.log(name,expected,state,record.actual,record.runUnchanged)
  }catch(e){record.ok=false; record.failure=e.message.slice(0,190);console.log(name,record.failure)}
  finally{await p.close()}
}
try{
 let next=0
 await Promise.all(Array.from({length:3},async()=>{while(next<cases.length){const i=next++;await run(cases[i],i)}}))
}finally{await browser.close()}
result.meetsTarget=result.tests.filter(x=>x.ok).length
writeFileSync(out,JSON.stringify(result,null,2)+'\n')
console.log(result.build,result.meetsTarget,'/',result.tests.length,result.errors.length,'errors or warnings')
assert.equal(result.errors.length,0)
assert.equal(result.tests.filter(x=>x.failure).length,0)
if(observation!=='observe')assert.equal(result.meetsTarget,cases.length)
