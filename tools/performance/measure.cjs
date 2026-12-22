const {chromium}=require('playwright-core'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto')
const hash=b=>createHash('sha256').update(b).digest('hex')
;(async()=>{
 const {SAVE_KEY}=await import('../../king/save-store.mjs'),{runBuild,builds}=await import('../composition-audit.mjs')
 const fixtures={}
 runBuild(93002,builds.find(x=>x.id==='four12'),['training1','training2','training3','training4','kin-1','kin-2','kin-3','kin-4'],s=>{if([3,10].includes(s.r))fixtures[s.r]=structuredClone(s)})
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
 for(const [r,speed] of process.env.BOSS_ONLY ? [[10,1]] : [[10,3],[3,3],[10,1]])for(const file of process.argv.slice(2)){
  const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await p.goto(pathToFileURL(file).href)
  await p.evaluate(([k,s,speed])=>localStorage.setItem(k,JSON.stringify({s,opt:{speed,sound:false,fx:true,marchFast:false}})),[SAVE_KEY,fixtures[r],speed])
  await p.reload()
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('Performance.enable')
  const read=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
  if(r===10)await p.keyboard.press('f')
  await p.evaluate(()=>{
   const counts=window.counts={bossTrees:0,bossNodes:0,status:0,hidden:0,disabled:0,frames:[]}
   const boss=document.querySelector('#boss')
   new MutationObserver(ms=>{for(const m of ms){
    if(m.type==='attributes')counts[m.attributeName]++
    else if(m.target===boss)counts.bossTrees++
    else if(boss.contains(m.target))counts.bossNodes++
    else if(m.target.matches('.actor small'))counts.status++
   }}).observe(document.querySelector('#screen'),{childList:true,subtree:true,attributeFilter:['hidden','disabled']})
   function sample(t){
    if(document.querySelector('#screen.playing'))counts.frames.push(t)
    if(!document.querySelector('#results'))requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  })
  const start=await read()
  if(r===10)await p.locator('[data-act=skipTalk]').click()
  else await p.keyboard.press('f')
  await p.locator('#results').waitFor({timeout:45000})
  const end=await read()
  const {counts,history}=await p.evaluate(k=>({counts,history:JSON.parse(localStorage.getItem(k)).s.history}),SAVE_KEY)
  const {frames,...changes}=counts
  const gaps=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b)
  const delta=k=>+(end[k]-start[k]).toFixed(5)
  const row={sha:hash(fs.readFileSync(file)),r,speed,changes,frames:frames.length,p95:gaps[Math.floor(gaps.length*.95)],long:gaps.filter(x=>x>50.1).length,layout:delta('LayoutCount'),style:delta('RecalcStyleCount'),script:delta('ScriptDuration'),task:delta('TaskDuration'),history:hash(JSON.stringify(history)),errors}
  console.log(JSON.stringify(row))
  await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
