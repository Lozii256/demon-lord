// Run from the source root with Playwright Core installed. Limit the test to disposable file: profiles.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [file,offers,out]=process.argv.slice(2)
const R=await import(pathToFileURL('king/run.mjs'))
const {SAVE_KEY:key}=await import(pathToFileURL('king/save-store.mjs'))
const {s,id,risk}=JSON.parse(readFileSync(offers+'/8-7-6-melee.json'))
const url=pathToFileURL(file).href
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const clean=x=>JSON.parse(JSON.stringify(x))
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const report={sha256:hash(readFileSync(file)),chromium:browser.version(),seed:s.seed,r:s.r,old:s.army.find(u=>u.id===id).title,offer:s.offer[0].title,cases:[],errors:[]}
mkdirSync(out,{recursive:true})
async function check(replace){
 const p=await browser.newPage({viewport:{width:1600,height:900},locale:'ko-KR'})
 const errors=report.errors
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text())})
 const act=k=>p.locator('[data-act="'+k+'"]').filter({visible:true})
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const expected=structuredClone(s)
 const result={replace,stages:[]}
 report.cases.push(result)
 try{
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await p.locator('#go').waitFor()
   assert.equal((await read()).r,1)
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,{s,opt:{fx:true,sound:false,speed:3,auto:false}}])
   await p.reload({waitUntil:'domcontentloaded'})
   await act('replace:0').click()
   await act('transfer:0:'+id).click()
   const note=p.locator('#tray .frontlineNote')
   await note.waitFor()
   assert.equal(await note.getAttribute('data-risk'),risk)
   result.warning=await note.innerText()
   assert.deepEqual(await read(),s)
   result.stages.push('preview')
   await act('swapTarget:'+id).click()
   assert.equal(await note.getAttribute('data-risk'),risk)
   assert.equal(await note.innerText(),result.warning)
   result.stages.push('review')
   if(replace){
     await act('swap:0:'+id+':0').click()
     assert.ok(R.replace(expected,0,id,0))
   }else{
     await act('cancelSheet').click()
     await act('pass').click()
     await act('discard').click()
     assert.ok(R.dismissOffer(expected))
   }
   await p.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).s.offer,key)
   assert.deepEqual(await read(),clean(expected))
   assert.equal(await note.count(),0)
   result.stages.push(replace?'replace':'cancel-and-return')
   await p.reload({waitUntil:'domcontentloaded'})
   await p.locator('#go').waitFor()
   assert.deepEqual(await read(),clean(expected))
   result.stages.push('reload')
   const battle=R.start(expected,false)
   assert.ok(battle&&!battle.crisis)
   await p.locator('#go').click()
   await p.locator('#screen.playing').waitFor()
   await p.waitForFunction(k=>['result','end'].includes(JSON.parse(localStorage.getItem(k)).s.phase),key,{timeout:80000})
   const actual=await read(),row=actual.history.at(-1)
   const measures=x=>[x.win,x.time,x.stats.map(u=>[u.id,u.damage,u.taken,u.heal,u.down??null])]
   assert.deepEqual(measures(row),measures(battle))
   assert.ok(R.settle(expected,battle))
   assert.equal(expected.life,actual.life)
   Object.assign(result,{win:row.win,time:row.time,life:actual.life,allies:row.stats.filter(u=>!u.side).length})
   result.stages.push('battle')
   await p.reload({waitUntil:'domcontentloaded'})
   await p.locator('[data-act="recap"]').first().waitFor()
   assert.deepEqual(await read(),actual)
   result.stages.push('results-restored')
   result.pass=true
 }catch(e){
   await p.screenshot({path:out+'/failure.png'})
   throw e
 }finally{await p.close()}
}
try{
 await check(true)
 await check(false)
 assert.deepEqual(report.errors,[])
}finally{
 await browser.close()
 writeFileSync(out+'/pc.json',JSON.stringify(report,null,2)+'\n')
}
