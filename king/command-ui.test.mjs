import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import { dress } from './roster.mjs'
import { sockets } from './imprint.mjs'
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try{
 const page=await b.newPage({viewport:{width:1440,height:810}})
 page.setDefaultTimeout(7000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const html=readFileSync(process.argv[2]||'play-preview.html','utf8')
 const key=html.includes('demon-lord-099-preview')?'demon-lord-099-preview':'demon-lord-098'
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await page.goto('http://localhost:3150/')
 const act=a=>page.click('[data-act="'+a+'"]')
 const load=async s=>{
   await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:true,sound:false}})),[key,s])
   await page.reload()
 }
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
 const shot=async n=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+n+'.png'})}
 const target=page.locator('.actor[data-id="1"]')
 for (const [job,count] of [[0,1],[1,2],[3,3]]) {
   const stage=R.fresh(1017,{},0,'normal')
   stage.army[0]=dress({...stage.army[0],origin:0,g:2,abs:[1,11,31][count-1]},job)
   await load(stage)
   await target.click()
   assert.equal(await page.locator('#skillGuide ul').first().locator('li').count(),count)
   const info=await page.innerText('#skillGuide')
   assert.equal(info.includes('방패 강타'),count>=2)
   assert.equal(info.includes('혼절'),count===3)
   assert.equal(info.includes('승급 시'),count<3)
   await act('clear')
 }
 const s=R.fresh(1017,{},0,'normal')
 s.army[0]=dress({...s.army[0],origin:2,g:4,mark:11,abs:50},3)
 await load(s)
 await target.click()
 assert.match(await page.innerText('#skillGuide'),/종말의 불꽃/)
 assert.match(await page.innerText('#skillGuide'),/230%/)
 assert.equal(await page.locator('#skillGuide li').count(),5)
 assert(await page.isVisible('#quick'))
 await shot('myth5')
 await act('clear')
 const base=R.fresh(11,{},0,'normal')
 base.army[0].g=2
 base.army[0].mark=11
 const dragMark=async()=>{
   const src=await page.locator('.portrait').boundingBox()
   await page.mouse.move(src.x+src.width/2,src.y+src.height/2)
   await page.mouse.down()
   const dot=target.locator('.markDrop')
   await dot.waitFor({state:'visible'})
   const box=await dot.boundingBox()
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:12})
   await shot('mark6')
   await page.mouse.up()
 }
 for(const [star,mark,transfer,count] of [[1,10,false,1],[2,10,false,1],[2,10,true,2],[2,0,false,2],[3,0,true,3],[3,15,false,3],[3,10,false,3]]){
   base.army[0]=dress({...base.army[0],abs:[0,1,11,31][star]},[0,0,1,3][star])
   base.offer=[dress({...base.army[1],id:-10,mark,g:0})]
   await load(base)
   if(transfer) await dragMark()
   else await page.locator('.portrait').dragTo(target)
   await page.waitForFunction(key=>!JSON.parse(localStorage.getItem(key)).s.offer,key)
   assert.equal(await page.locator('.reviewBody').count(),0)
   base.army=(await saved()).s.army
   assert.equal(sockets(base.army[0]).length,count)
 }
 assert.deepEqual(sockets(base.army[0]),[{id:11,level:1},{id:10,level:2},{id:0,level:1}])
 console.log('PASS star gate, body vs mark target, no replacement, matching mark on full unit')
 // A protected card must survive cancel, then retain the chosen transfer intent on confirmation.
 base.army[0].transfers=[10]
 base.offer=[dress({...base.army[1],id:-10,mark:0,g:3})]
 await load(base)
 await act('offerSkills')
 assert.match(await page.innerText('.window'),/재사용까지 기본 공격/)
 await page.keyboard.press('Escape')
 await page.locator('.portrait').dragTo(target)
 assert(await page.isVisible('.reviewBody'))
 await page.keyboard.press('Escape')
 assert.equal((await saved()).s.offer[0].g,3)
 await dragMark()
 assert.match(await page.innerText('.markPlan'),/새 각인 추가/)
 await act('train:1:-10')
 assert.equal(sockets((await saved()).s.army[0]).length,3)
 const state=R.fresh(12,{},0,'normal')
 await load(state)
 await page.evaluate(key=>{const d=JSON.parse(localStorage.getItem(key));d.opt.speed=1.5;localStorage.setItem(key,JSON.stringify(d))},key)
 await page.reload()
 await page.click('#go')
 const speed=page.locator('[data-act=speed]')
 assert.equal(await speed.innerText(),'×1')
 await target.click()
 assert(await page.isVisible('#skillGuide'))
 await shot('battle5')
 await page.click('#go')
 for(const n of [2,3,1,2]){
   await speed.click()
   assert.equal(await speed.innerText(),'×'+n)
 }
 await act('skipBattle')
 assert(await page.isVisible('#results'))
 await page.reload()
 assert.equal((await saved()).opt.speed,2)
 assert.deepEqual(errors,[])
 console.log('PASS myth skills, elite protection, battle inspection, ×1 ×2 ×3, skip and restore')
}finally{await b.close()}
