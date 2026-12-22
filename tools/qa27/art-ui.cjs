// Run against the standalone development build, in isolated Chromium storage.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {createHash}=require('node:crypto')
const [file,out]=process.argv.slice(2)
;(async()=>{
 const {SAVE_KEY}=await import('../../king/save-store.mjs')
 fs.mkdirSync(out,{recursive:true})
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 const report={browser:b.version(),seed:9,sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],checks:{}}
 const p=await b.newPage({viewport:{width:1600,height:900},locale:'ko-KR'})
 p.on('pageerror',e=>report.errors.push(e.message.slice(0,100)))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,100))})
 p.setDefaultTimeout(5000)
 const shot=name=>p.screenshot({path:out+'/'+name+'.png'})
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
 const click=a=>p.locator('[data-act="'+a+'"]:visible').first().click()
 const check=async(name,sel,count)=>{
  await p.waitForFunction(([s,n])=>{const a=Array.from(document.querySelectorAll(s));return a.length===n&&a.every(i=>i.naturalWidth&&i.offsetWidth)},[sel,count])
  const items=await p.locator(sel).evaluateAll(a=>a.map(i=>({w:i.naturalWidth,h:i.naturalHeight,id:i.dataset.skin,render:getComputedStyle(i).imageRendering})))
  report.checks[name]={count:items.length,dimensions:[...new Set(items.map(i=>i.w+'x'+i.h))],ids:items.map(i=>i.id),render:[...new Set(items.map(i=>i.render))]}
  assert(items.every(i=>i.w===48&&i.h===48),name+': '+JSON.stringify(report.checks[name]))
 }
 try{
  await p.addInitScript(seed=>{
   const rand=crypto.getRandomValues.bind(crypto)
   crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?(a[0]=seed,a):rand(a)
  },report.seed)
  await p.goto(pathToFileURL(file).href)
  await p.locator('#go').waitFor()
  const allies='#field .actor:not(.foe)>img.pixel'
  assert.equal((await state()).army.length,4)
  await check('initial',allies,4)
  await shot('initial')
  await p.locator('.library:visible').first().click()
  await p.locator('.bookGrid img.pixel').first().waitFor()
  await check('book','.bookGrid img.pixel',await p.locator('.bookGrid img.pixel').count())
  await p.keyboard.press('Escape')
  await p.keyboard.press('m')
  await p.locator('#summons .walk95 img.pixel').waitFor()
  await check('summon','#summons .walk95 img.pixel',1)
  await p.waitForTimeout(600)
  await shot('summon')
  await click('join:0')
  await check('recruited',allies,5)
  await p.locator('#go').click()
  await p.locator('#screen.playing').waitFor()
  await check('battle',allies,5)
  report.attackFrame=await (await p.waitForFunction(sel=>Array.from(document.querySelectorAll(sel)).map(x=>Number(x.dataset.pose)).find(v=>v>40&&v<=103),allies)).jsonValue()
  await check('attack',allies,5)
  await shot('attack')
  await p.locator('#results').waitFor({timeout:30000})
  report.round=(await state()).history.length
  assert.equal(report.round,1)
  // Unlock only the discovery flags in this disposable profile, after real gameplay.
  await p.evaluate(k=>{
   const d=JSON.parse(localStorage.getItem(k));d.s.seen=[]
   for(let g=0;g<5;g++)for(let o=0;o<5;o++)for(let j=0;j<7;j++)d.s.seen.push([o,g,j].join('-'))
   localStorage.setItem(k,JSON.stringify(d))
  },SAVE_KEY)
  await p.reload()
  if(await p.locator('#results').isVisible())await click('next')
  await p.locator('.library:visible').first().click()
  for(let g=0;g<5;g++){
   await click('library:0:'+g)
   await check('catalog'+g,'.bookGrid img.pixel',g===4?9:35)
   await shot('catalog'+g)
  }
  assert.deepEqual(report.errors,[])
  report.passed=true
 }catch(e){
  await shot('failure')
  console.error((await p.locator('body').innerText()).slice(-400))
  throw e
 }finally{
  fs.writeFileSync(out+'/art-ui.json',JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report));await b.close()
 }
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1})
