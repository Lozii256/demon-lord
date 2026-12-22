const {chromium}=require('playwright-core');
(async()=>{
const R=await import('./king/run.mjs'),{SAVE_KEY}=await import('./king/save-store.mjs')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
await Promise.all([1280,390,844].map(async width=>{
 const s=Object.assign(R.fresh(1,undefined,0,'normal'),{diceMode:true,hand:100,mp:5,gold:5,r:30,phase:'result'});R.next(s);R.frontline(s)
 const page=await browser.newPage({viewport:{width,height:width===390?844:width===844?390:720},locale:'ko-KR',isMobile:width<1000})
 page.on('pageerror',e=>console.log(e.message))
 await page.goto('file:///tmp/relqa/dist/Demon-Lord-v0.12.25.html')
 await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed:1,marchFast:false,sound:false,fx:true}}])
 await page.reload();await page.keyboard.press('f')
 await page.evaluate(()=>{window.strings=new Set;window.tick=setInterval(()=>{for(const n of document.querySelectorAll('#field .float,#field .actorLabel'))if(n.getClientRects().length&&n.innerText)strings.add(n.innerText)},50)})
 await page.waitForTimeout(3200)
 console.log(width,await page.evaluate(()=>[...strings]),await page.locator('#field').innerText())
 await page.screenshot({path:'/tmp/relqa/'+width+'.png'})
 await page.waitForTimeout(3500);console.log(width,await page.evaluate(()=>[...strings]))
}))
}finally{await browser.close()}
})()
