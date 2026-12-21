import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {dress} from './roster.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
const html=readFileSync(process.argv[2]||'play-preview.html','utf8')
const shotDir=process.env.SHOTS
if(shotDir)mkdirSync(shotDir,{recursive:true})
const key='demon-lord-099-preview'
const errors=[]
async function makePage(width,height){
 const page=await br.newPage({viewport:{width,height}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await page.goto('http://localhost:3150/')
 return page
}
const load=async(page,s)=>{
 await page.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:false,speed:1,sound:false}})),{key,s})
 await page.reload()
 await page.locator('#screen').waitFor()
}
const state=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).s,key)
const shot=async(page,name)=>{if(shotDir)await page.screenshot({path:shotDir+'/'+name+'.png'})}
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y))
try{
 for(const [width,height] of [[1600,900],[1280,720]]){
  const page=await makePage(width,height)
  try{
   const s=R.fresh(910);s.mp=0
   await load(page,s)
   await page.locator('.gate').click()
   const toast=page.locator('#toast')
   await toast.waitFor({state:'visible'})
   const a=await toast.boundingBox()
   const boxes={}
   for(const sel of ['header','#hearts','#mp','#stoneBank','.round']){
    const b=await page.locator(sel).boundingBox()
    boxes[sel]={bbox:b,overlap:overlap(a,b)}
    assert.equal(boxes[sel].overlap,0)
   }
   console.log(JSON.stringify({resolution:[width,height],toast:a,boxes}))
   await shot(page,'Demon-Lord-v0.9.10-'+width)
   await page.locator('#settings').click()
   assert.match(await page.locator('.window').innerText(),/다음\/전투 시작 F/)
   const evo=R.fresh(910);evo.gate=3;evo.mp=15
   evo.army[0].abs=11;evo.pending=evo.army[0].id
   await load(page,evo)
   assert.match(await page.locator('.window h2').innerText(),/LV 11 · 진화 조건 8 달성/)
   for(const act of ['safe','deep']){
    const b=page.locator('[data-act='+act+']')
    assert.ok(await b.isDisabled())
    assert.equal(await b.getAttribute('title'),'진화/후보 선택을 먼저 완료하세요')
   }
   await shot(page,'Demon-Lord-v0.9.10-evolution-'+width)
   const study=R.fresh(911)
   study.army[0]=dress({...study.army[0],abs:30,practice:16},3)
   study.pending=study.army[0].id
   await load(page,study)
   await page.locator('.window h2').waitFor()
   assert.match(await page.locator('.window h2').innerText(),/군단 특화/)
   await page.locator('.window .close').click()
   assert.ok(!await page.locator('#veil').isVisible())
   const parked=await state(page)
   assert.equal(parked.pending,undefined)
   assert.equal(parked.army[0].practice,16)
   await page.locator('#go').click()
   assert.match(await page.locator('.window h2').innerText(),/전투 전 특화/)
   await page.locator('.window .close').click()
   assert.equal((await state(page)).phase,'prep')
   assert.ok(!await page.locator('#veil').isVisible())
   // Story card uses content height, not the inherited 350px minimum.
   const story=R.fresh(912)
   R.settle(story,R.start(story))
   const hist=story.history.at(-1)
   delete hist.draft
   hist.story={type:0,id:story.army[0].id,m:0}
   await load(page,story)
   await page.keyboard.press('f')
   await page.locator('.storyChoice').waitFor()
   const h=(await page.locator('.storyChoice .boon').first().boundingBox()).height
   console.log('story',width,h)
   assert.ok(h<250*width/1600)
   await shot(page,'Demon-Lord-v0.9.10-story-'+width)
  }finally{await page.close()}
 }
 const page=await makePage(1600,900)
 try{
  // Verify real reload, including a loss and a boss defeat.
  for(const [wave,weak] of [[1,false],[21,true],[40,true]]){
   const s=R.fresh(2951,undefined,0,'normal');s.r=wave;R.stage(s);s.stones=9
   if(weak)s.army=s.army.slice(0,1)
   const expected=structuredClone(s);const b=R.start(expected)
   R.settle(expected,b)
   await load(page,s)
   await page.keyboard.press('f')
   if(wave%5===0) await page.locator('[data-act=skipTalk]').click()
   const locked=await state(page)
   assert.equal(locked.phase,'battle')
   assert.equal(locked.seed,s.seed)
   assert.deepEqual(locked.army,s.army)
   assert.deepEqual(locked.enemy,s.enemy)
   await page.reload()
   await page.locator('#results').waitFor()
   const recovered=await state(page)
   assert.deepEqual(recovered,JSON.parse(JSON.stringify(expected)))
   await page.reload()
   assert.deepEqual(await state(page),recovered)
   console.log('reload',wave,'win',b.win,'life',recovered.life,'history',recovered.history.length)
   if(wave===40){
    assert.match(await page.locator('#results').innerText(),/첫 기술/)
    await shot(page,'Demon-Lord-v0.9.10-recovery')
   }
  }
  // Real playback clock; measure name plate of the victim against its moving damage text.
  const s=R.fresh(11)
  s.army=[dress({...s.army[0],id:1,origin:0,pos:23,mark:0},0),dress({...s.army[1],id:2,origin:1,pos:20,mark:0},0)]
  s.enemy=[{id:100,k:0,g:0,lv:1,pos:26,title:'훈련병',pressure:[500,20]},
           {id:101,k:1,g:0,lv:1,pos:29,title:'궁수',pressure:[500,20]}]
  await load(page,s)
  await page.clock.install()
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+300)))
  await page.locator('#go').evaluate(b=>b.click())
  let samples=0,maxArea=0,savedShot=false
  for(let i=0;i<130;i++){
   await page.clock.runFor(60)
   const at=await page.evaluate(()=>{
    const a=document.querySelector('#field .actor[data-id="1"]:not([hidden])')
    if(!a||!document.querySelector('#field .runningNumber[data-target="1"]'))return null
    const r=a.getBoundingClientRect()
    return [r.x+r.width/2,r.y+r.height/2]
   })
   if(!at)continue
   await page.mouse.move(...at)
   const both=await page.evaluate(()=>{
    const a=document.querySelector('#field .actor[data-id="1"] .actorLabel')
    const b=document.querySelector('#field .runningNumber[data-target="1"]')
    if(!a||!b||getComputedStyle(a).visibility!=='visible')return null
    const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();return {x,y,width,height}}
    return [box(a),box(b),Number(getComputedStyle(b).opacity)]
   })
   if(!both)continue
   const [a,b,opacity]=both
   const area=overlap(a,b);maxArea=Math.max(area,maxArea)
   samples++
   if(!savedShot&&opacity>.8){await shot(page,'Demon-Lord-v0.9.10-damage');savedShot=true}
  }
  console.log('damage nameplate',samples,'samples; max overlap',maxArea)
  assert.ok(samples>=3)
  assert.ok(savedShot)
  assert.equal(maxArea,0)
 }finally{await page.close()}
 assert.deepEqual(errors,[])
 console.log('Console and page errors:',errors.length)
}finally{await br.close()}
