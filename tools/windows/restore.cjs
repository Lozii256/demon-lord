const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),A=require('node:assert/strict'),{createHash}=require('node:crypto')
;(async()=>{
 const {SAVE_KEY:key}=await import(pathToFileURL(path.resolve('king/save-store.mjs')).href)
 const [src,dir]=process.argv.slice(2)
 fs.mkdirSync(dir,{recursive:true})
 const target=path.join(dir,'game.html'),profile=path.join(dir,'EdgeProfile')
 const errors=[],requests=[],results=[]
 let expected
 for(const phase of ['first','restart','replace']){
   if(phase==='first')fs.copyFileSync(src,target)
   if(phase==='replace'){
     fs.copyFileSync(src,target+'.tmp')
     fs.renameSync(target+'.tmp',target)
   }
   const browser=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage'],viewport:{width:1280,height:720},locale:'ko-KR',offline:true})
   try{
    const p=browser.pages()[0]||await browser.newPage()
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
    await p.addInitScript(()=>{const random=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=b=>b instanceof Uint32Array&&b.length===1?(b[0]=51776148,b):random(b)})
    await p.goto(pathToFileURL(target).href)
    const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).s,key)
    if(phase==='first'){
      for(const k of ['difficulty','chooseMode:1','fresh:0:1'])await p.locator('[data-act="'+k+'"]').first().click({timeout:7000})
      await p.waitForFunction(()=>!document.querySelector('#screen').inert); await p.waitForTimeout(550)
      await p.keyboard.press('m')
      await p.locator('[data-act^="takeDice:"]').first().waitFor({timeout:10000})
      expected=await read()
      A.ok(expected.dice)
    }else{
      await p.locator('[data-act^="takeDice:"]').first().waitFor({timeout:10000})
      const after=await read()
      for(const k of ['seed','mode','mp','gold','r','history','life','army','dice','nodes','stones'])A.deepEqual(after[k],expected[k],k)
    }
    const x=await read()
    results.push({phase,mode:x.mode,mp:x.mp,r:x.r,dice:x.dice.faces,seed:x.seed,offline:!(await p.evaluate(()=>navigator.onLine)),browser:browser.browser()?.version()})
    if(phase==='replace'){
      await p.locator('[data-act^="takeDice:"]').first().click({timeout:5000})
      A.ok(!(await read()).dice)
    }
   }finally{await browser.close()}
 }
 A.deepEqual(errors,[]);A.deepEqual(requests,[])
 console.log(JSON.stringify({sha256:createHash('sha256').update(fs.readFileSync(target)).digest('hex'),results,errors,requests,settled:true}))
})().catch(e=>{console.error(e);process.exitCode=1})
