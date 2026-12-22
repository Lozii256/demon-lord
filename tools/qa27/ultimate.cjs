const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const source=require('node:path').resolve(__dirname,'../../king')
const shots=process.env.SHOTS
if(shots)require('node:fs').mkdirSync(shots,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('http://design.test/**',r=>{
 const path=new URL(r.request().url()).pathname
 return path==='/'?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><link rel="stylesheet" href="style.css"><span id="hearts"></span><dialog id="nodePane"></dialog>'}):r.fulfill({path:source+path,contentType:path.endsWith('css')?'text/css':'text/javascript'})
 })
 await p.goto('http://design.test/')
 await p.evaluate(async()=>{
 window.f=await import('./hand-view.mjs')
 window.st=(await import('./hand-studies.mjs')).handStudies
 window.c={preview:{breakHP:3300,breakShield:5,guardShield:440,raiseHP:99,rageAttackers:2},casting:true,regularCount:3,judgmentCount:1,alive:2,total:2,hp:5500,reason:'보스 궁극기 직전',dead:0,raiseIds:[]}
 window.cues=[];window.sound=k=>cues.push(k)
 f.promptHand(c,k=>()=>f.studyImpact(st[4],k,c,sound),false,false,{study:st[4]})
 })
 const dialog=p.locator('#handDialog')
 console.log(await dialog.innerText())
 assert.match(await dialog.innerText(),/3,300/)
 assert.equal(await dialog.evaluate(d=>d.scrollHeight-d.clientHeight),0)
 if(shots)await p.screenshot({path:shots+'/p327.png'})
 await p.click('[data-power=break]')
 await p.waitForTimeout(460)
 if(shots)await p.locator('.ultimateCue').screenshot({path:shots+'/judgment27.png'})
 assert.match(await p.locator('.ultimateCue').innerText(),/궁극 발동 · 마왕의 심판/)
 await p.evaluate(()=>nodePane.showModal())
 for(const i of [4,9,14]){
 assert(await p.evaluate(i=>f.showStudyUnlock(st[i],sound),i))
 await p.waitForTimeout(825)
 if(shots)await p.locator('.ultimateCue').screenshot({path:shots+'/unlock'+i+'.png'})
 assert.equal(await p.locator('#nodePane .ultimateCue canvas').count(),1)
 assert.match(await p.locator('#nodePane .ultimateCue').innerText(),/궁극 연구 해금/)
 console.log(await p.locator('#nodePane .ultimateCue').innerText())
 }
 await p.evaluate(()=>{nodePane.close();nodePane.innerHTML=''})
 await p.emulateMedia({reducedMotion:'reduce'})
 assert(await p.evaluate(()=>f.studyImpact(st[9],'raise',{...c,raiseIds:[1]},sound)))
 assert.equal(await p.locator('.ultimateCue canvas').count(),0)
 assert.equal(await p.evaluate(()=>f.studyImpact(st[4],'break',{...c,judgmentCount:0},sound)),false)
 await p.emulateMedia({reducedMotion:'no-preference'})
 assert(await p.evaluate(()=>f.studyImpact(st[14],'break',c,sound,true,4,true)))
 assert.equal(await p.locator('.ultimateCue canvas').count(),0)
 await p.waitForTimeout(800)
 assert.equal(await p.locator('.ultimateCue').count(),0)
 assert.deepEqual(await p.evaluate(()=>cues),['handShatter','handShatter','bossImpact-light','bossImpact-void','bossImpact-light'])
 await p.evaluate(()=>f.promptHand({...c,dead:1,raiseIds:[1],total:3},()=>()=>{},true,true,{study:st[9]}))
 assert.match(await dialog.innerText(),/예상 부활 체력 합계 99/)
 assert.match(await dialog.innerText(),/귀환 포함 아군 3명/)
 assert.match(await dialog.innerText(),/결과로 이동/)
 await p.click('[data-power=hold]')
 assert(await p.evaluate(()=>f.studyImpact(st[14],'break',c,sound,true,4,false)))
 await p.waitForTimeout(850)
 assert.equal(await p.locator('.ultimateCue').count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS Chromium 1280x720 · choice forecasts, restore, hold, unlock x3, activation x3, no target, reduced motion, skip, speed x4, audio callbacks, cleanup, no page errors')
 }finally{await b.close()}
})()
