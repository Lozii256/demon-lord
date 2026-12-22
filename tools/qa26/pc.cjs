const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
;(async()=>{
 const R=await import('../../king/run.mjs'),{SAVE_KEY}=await import('../../king/save-store.mjs')
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[]
 p.setDefaultTimeout(60000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,100))})
 const load=async s=>{await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed:1,fx:true,sound:false,marchFast:false}}]);await p.reload()}
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
 const click=x=>p.locator('[data-act="'+x+'"]:visible').first().click()
 await p.goto(pathToFileURL(process.argv[2]).href)
 try{
 for(const mode of ['easy','normal']){
 const s=Object.assign(R.fresh(1,null,0,mode),{diceMode:true,hand:100,handUnlocked:true,stones:255,gold:5,mp:5})
 R.frontline(s)
 await load(s)
 await p.locator('#stoneBank').click()
 await click('nodeTab:2')
 for(let i=0;i<15;i++){
  if(i%5===0)await click('studyGroup:'+Math.floor(i/5))
  await click('learn:'+(48+i))
  await click('equipStudy:'+i)
  assert.equal((await state()).handResearch,R.allNodes[48+i].key)
 }
 await click('studyGroup:0')
 await click('equipStudy:3')
 const saved=await state()
 assert.equal(saved.handResearch,'burst')
 assert.equal(saved.stones,0)
 await p.screenshot({path:mode+'-nodes.png'})
 const r=5
 const x=Object.assign(R.fresh(1,saved,0,mode),{diceMode:true,hand:100,mp:5,gold:5,r:4,phase:'result'})
 R.frontline(x)
 assert(R.next(x))
 await load(x)
 await p.keyboard.press('f')
 if(r===5)await click('skipTalk')
 await p.evaluate(()=>document.querySelector('[data-act=skipToHand]')?.click())
 const dialog=p.locator('#handDialog[open]')
 await dialog.waitFor()
 const text=await dialog.innerText()
 assert.match(text,/폭발하는 방벽/)
 await p.reload()
 await dialog.waitFor()
 assert.equal((await dialog.innerText()).replace((await p.locator('.handResume').innerText())+'\n',''),text)
 await p.screenshot({path:mode+'-study-hand'+r+'.png'})
 await p.locator('[data-power=guard]').click()
 await click('skipBattle')
 await p.locator('#results').waitFor({timeout:60000})
 const done=await state()
 assert.equal(done.hand,0)
 assert.equal(done.history.at(-1).hand,'guard')
 await p.screenshot({path:mode+'-report.png'})
 const damage=await p.locator('#results .handDamage').allInnerTexts()
 console.log(JSON.stringify({mode,damage,r,text,win:done.history.at(-1).win,errors}))
 }
 assert.deepEqual(errors,[])
 }catch(e){console.error(errors,(await p.locator('body').innerText()).slice(-450));throw e}
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,550));process.exitCode=1})
