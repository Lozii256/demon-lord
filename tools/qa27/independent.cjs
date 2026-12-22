// Independent integration checks against the built, offline HTML. Synthetic save profiles.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),assert=require('node:assert/strict')
const [file,out]=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const R=await import('../../king/run.mjs'),{SAVE_KEY}=await import('../../king/save-store.mjs')
 const {handStudies}=await import('../../king/hand-studies.mjs')
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 const p=await b.newPage({viewport:{width:1280,height:720},locale:'ko-KR'}),errors=[]
 p.setDefaultTimeout(20000)
 p.on('pageerror',e=>errors.push(e.message.slice(0,150)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
 const log=x=>console.log(JSON.stringify(x))
 const shot=async label=>p.screenshot({path:out+'/'+label+'.png'})
 const click=a=>p.locator('[data-act="'+a+'"]:visible').first().click()
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
 const load=async(extra={},boss=false)=>{
  const s=Object.assign(R.fresh(extra.seed??11,null,0,'easy'),{diceMode:true,mp:5,gold:5,hand:100,stones:120,handUnlocked:true},extra)
  R.frontline(s)
  if(boss){s.r=4;s.phase='result';assert(R.next(s))}
  await p.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[SAVE_KEY,{s,opt:{speed:1,fx:true,sound:false,marchFast:false}}])
  await p.reload()
  await p.locator('#go').waitFor()
 }
 try{
 log({sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),browser:b.version()})
 await p.goto(pathToFileURL(file).href)
 if(process.argv.includes('--storage')){
  const setup=await p.evaluate(async key=>{
   const {backupHard,preserveUnreadable}=await import('dl/king/save-store.mjs')
   const store=localStorage
   store.setItem(key+'-hard-backup-39','old')
   store.setItem(key+'-unreadable','old2')
   for(let seed=0;seed<20;seed++){
    backupHard(store,{s:{seed}})
    preserveUnreadable(store,'bad'+seed)
   }
   const before=JSON.stringify(store)
   backupHard(store,{s:{seed:16}})
   preserveUnreadable(store,'bad16')
   const dedup=before===JSON.stringify(store)
   store.setItem('space-fixture','Q'.repeat(2097152))
   return {dedup,count:Object.keys(store).filter(k=>k.startsWith(key+'-')).length}
  },SAVE_KEY)
  log(setup)
  assert.deepEqual(setup,{dedup:true,count:4})
  await load({mode:'hard',seed:100})
  assert.equal((await state()).mode,'normal')
  const warn=await p.locator('#settings').getAttribute('title')
  await p.locator('#settings').click()
  const settings=await p.locator('body').innerText()
  log({warn,earlyWarning:settings.includes('저장 공간 부족')})
  await shot('warning')
  assert.match(settings,/저장 공간 부족/)
  assert.match(warn,/저장 공간/)
  await p.evaluate(k=>localStorage.setItem(k,'bad20'),SAVE_KEY)
  await p.reload()
  await p.locator('#go').waitFor()
  const result=await p.evaluate(k=>({
    hard:JSON.parse(localStorage.getItem(k+'-hard-backup-recent-v27')).map(v=>JSON.parse(v).s.seed),
    unreadable:JSON.parse(localStorage.getItem(k+'-unreadable-recent-v27')),
    old:[localStorage.getItem(k+'-hard-backup-39'),localStorage.getItem(k+'-unreadable')]
  }),SAVE_KEY)
  log({result,errors})
  assert.deepEqual(result,{hard:[16,17,18,19,100],unreadable:['bad16','bad17','bad18','bad19','bad20'],old:['old','old2']})
  assert.deepEqual(errors,[])
  return
 }
 // Seed 550 rolls four confirmed misses followed by a gold reward without a redraw.
 await load({seed:550,hand:0})
 await p.evaluate(()=>{
  window.flights=[]
  new MutationObserver(rows=>{
   for(const row of rows)for(const el of row.addedNodes)if(el.classList?.contains('pityFlight'))window.flights.push(el.textContent)
  }).observe(document.body,{childList:true})
 })
 for(let n=0;n<=4;n++){
  if(n){
   await p.keyboard.press('m')
   await p.locator('#pityMeter[data-step="'+n+'"]').waitFor()
  }
  assert.equal((await state()).hand,n*5)
  const metrics=await p.locator('#pityMeter').evaluate(el=>{
   const box=el.getBoundingClientRect(),head=el.parentElement,dice=document.querySelector('#diceBoard').getBoundingClientRect(),gate=el.closest('.gate').getBoundingClientRect()
   return {n:el.dataset.step,text:el.innerText,color:getComputedStyle(el).color,lit:el.querySelectorAll('.lit').length,dim:[box.x,box.y,box.width,box.height],headOverflow:head.scrollWidth-head.clientWidth,diceGap:dice.top-box.bottom,gateGap:gate.right-box.right}
  })
  log(metrics)
  assert(metrics.diceGap>0&&metrics.gateGap>0&&metrics.headOverflow===0)
  if(n===0||n===4)await shot('meter'+n)
  assert.equal(metrics.lit,n);assert.equal(+metrics.n,n)
  assert(metrics.text.includes(n===4?'보상 확정':40+n*10+'%'))
 }
 await p.keyboard.press('m')
 await p.locator('#pityMeter[data-step="0"]').waitFor()
 const {hand,gold,missStreak,mp}=await state()
 const flights=await p.evaluate(()=>window.flights)
 log({seed:550,hand,gold,missStreak,mp,flights})
 assert.deepEqual([hand,gold,missStreak,mp],[20,6,0,0])
 assert.equal(flights.length,4)
 await p.locator('#settings').click()
 const [download]=await Promise.all([p.waitForEvent('download'),click('exportSave')])
 const copy=JSON.parse(fs.readFileSync(await download.path()))
 assert.deepEqual(JSON.parse(copy[SAVE_KEY]).s,await state())
 log({export:true,count:Object.keys(copy).length})
 let total=0
 for(let g=0;g<3;g++){
  const nodes=handStudies.slice(g*5,g*5+3).map(n=>n.id),ultimate=handStudies[g*5+4]
  await load({nodes})
  await p.locator('#stoneBank').click()
  await click('nodeTab:2')
  await click('studyGroup:'+g)
  const badges=await p.locator('.onlyMob:visible').evaluateAll(list=>list.map(el=>({text:el.textContent,name:el.closest('div').querySelector('b').textContent,overflow:el.scrollWidth-el.clientWidth})))
  total+=badges.length
  log({g,badges})
  assert(badges.every(x=>x.overflow===0&&x.text.includes('보스 미적용')))
  await shot('badges'+g)
  await click('learn:'+R.allNodes.findIndex(n=>n.id===ultimate.id))
  const cue=p.locator('.ultimateCue.isUnlock')
  log({unlock:await cue.innerText(),canvas:await cue.locator('canvas').count()})
  await shot('unlock'+g)
  assert.equal(await cue.getAttribute('data-study'),ultimate.key)
  assert((await state()).nodes.includes(ultimate.id))
  assert.equal((await state()).stones,89)
 }
 assert.equal(total,6)
 await load({nodes:handStudies.slice(5,10).map(n=>n.id),handResearch:'sanctuary'},true)
 await p.keyboard.press('f')
 await click('skipTalk')
 await click('skipToHand')
 await p.locator('#handDialog[open]').waitFor()
 const choices=await p.locator('#handDialog').innerText()
 log({choices})
 await shot('hand')
 assert.match(choices,/예상 보호막 합계/)
 await p.locator('[data-power=guard]').click()
 const active=await p.locator('.ultimateCue').evaluate(el=>[el.dataset.study,el.innerText])
 log({activation:active})
 await shot('activation')
 assert.equal(active[0],'sanctuary')
 log({errors})
 assert.deepEqual(errors,[])
 }catch(e){await shot('failure');console.error(errors,(await p.locator('body').innerText()).slice(-700));throw e}
 finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1})
