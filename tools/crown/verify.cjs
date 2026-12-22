const {chromium}=require('playwright-core'),root=process.cwd(),{pathToFileURL}=require('node:url'),fs=require('node:fs'),{createHash}=require('node:crypto')
const file=process.argv[2],sha=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
;(async()=>{
 const R=await import(root+'/king/run.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),{runBuild,builds}=await import(root+'/tools/composition-audit.mjs')
 const fixtures={}
 runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],s=>{if([3,7,10,14].includes(s.r))fixtures[s.r]=structuredClone(s)})
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 async function run([id,r,speed,skip,fx=true,reduced=false]){
  const s=structuredClone(fixtures[r]),width=speed===1?1280:1600
  if(id==='loss'){s.army=s.army.slice(0,1);s.hand=0}
  const expected=R.start(structuredClone(s),true)
  const p=await browser.newPage({viewport:{width,height:width*9/16},reducedMotion:reduced?'reduce':'no-preference'})
  p.setDefaultTimeout(9000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  const click=act=>p.locator('[data-act="'+act+'"]:visible').first().click()
  const status=()=>p.evaluate(()=>({
   intro:!!document.querySelector('#boss.crownArrival'),
   won:!!document.querySelector('#results.crownVictory'),
   boss:document.querySelector('#boss:not([hidden]) b')?.textContent,
   title:document.querySelector('#results h2')?.textContent,
   anim:document.getAnimations().map(a=>a.animationName).filter(Boolean),
   hits:[...document.querySelectorAll('#line button,#results button')].filter(n=>n.offsetWidth).map(n=>{const b=n.getBoundingClientRect();return [n.dataset.act,n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))]})
  }))
  const row={id,sha,r,width,speed,skip,fx,reduced,errors,expected:[expected.win,expected.time]}
  try{
   await p.goto(pathToFileURL(file).href)
   await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed,fx,sound:false,marchFast:false}}]);await p.reload()
   await p.keyboard.press('f')
   row.arrival=await status()
   if(id==='skip' && process.argv[3]){
     await p.waitForTimeout(390)
     await p.screenshot({path:process.argv[3]+'/DemonLord-R7-Arrival.png'})
   }
   if(r===10){
     if(id==='play')for(let i=0;i<3;i++)await click('talkNext')
     else await click('skipTalk')
   }
   row.start=await status()
   if(skip)await click('skipBattle')
   await p.locator('#results').waitFor({timeout:40000})
   row.result=await status()
   if(process.env.CAPTURE && (id==="play" || id==="skip")){await p.waitForTimeout(385);await p.screenshot({path:process.env.CAPTURE+"/"+id+".png"})}
   const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
   const end=await state(),h=end.history.at(-1)
   row.stats=[h.win,h.time,end.life,end.gold,end.mp,end.history.length]
   row.historyHash=createHash('sha256').update(JSON.stringify(end.history)).digest('hex')
   await click('results:1')
   row.tab=await status()
   if(id==='skip'){
    await click('replayBattle')
    await click('skipBattle')
    row.replay=await status()
    row.unchanged=JSON.stringify(end)===JSON.stringify(await state())
    await p.reload()
    row.reload=await status()
   }
  }catch(e){errors.push(String(e).slice(0,230));row.last=await status()}finally{console.log(JSON.stringify(row));await p.close()}
 }
 try{for(const group of process.argv[3]?[[['skip',10,3,true]]]:[[['play',10,1,false],['fast',10,3,false],['skip',10,3,true]],[['normal',3,1,true],['off',10,3,true,false],['reduced',10,3,true,true,true],['loss',10,3,true]]])await Promise.all(group.map(run))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
