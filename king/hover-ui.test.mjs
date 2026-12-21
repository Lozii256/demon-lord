import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
const html=readFileSync(process.env.BUILD||'play.html','utf8'),key='demon-lord-098-dice-v2'
try{
for(const width of [1280,1600]){
 const p=await br.newPage({viewport:{width,height:width*9/16}})
 p.setDefaultTimeout(60000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,160))})
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const s=Object.assign(R.fresh(1,null,0,'easy'),{diceMode:true,mp:2,gold:7,hand:20})
 const open=async()=>{
   await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:false,speed:3,sound:false}})),{key,s})
   await p.reload()
   await p.locator('#summons .arrival').waitFor({timeout:30000})
 }
 s.r=2
 const pos=[23,11,1,3,31,43,41,21]
 s.army=[0,1,2,3,1,0,2,1].map((a,i)=>({...s.army[a],id:i+1,pos:pos[i],g:i===1||i===2?1:0,mark:i===1?0:2,xp:12+i*9}))
 s.offer=[{...s.army[1],g:0,id:-10,mark:0,xp:0,el:3}]
 s.army[0].abs=R.goal(s.army[0])-1
 s.army.forEach((u,i)=>u.el=i<4?0:i<7?1:3)
 s.artifacts=['pin']
 await open()
 const tip=p.locator('#hudTip')
 const check=async(selector,expected)=>{
  await p.locator(selector).first().hover({timeout:20000})
  await tip.waitFor({timeout:8000})
  const label=await tip.innerText()
  assert.ok(label.includes(expected),label)
  const r=await tip.boundingBox()
  assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=width&&r.y+r.height<=width*9/16)
  console.log(width,expected)
 }
 await check('[data-bond="element"][data-index="0"]','6명까지 2명 더')
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/hover'+width+'.png'})
 await check('[data-bond="element"][data-index="1"]','4명까지 1명 더')
 await check('[data-bond="race"][data-index="1"]','+5%')
 await check('#mp','행동력')
 await check('#handMeter','마왕의 손')
 await check('#hearts','생명')
 await check('#stoneBank','마석')
 await check('#buffList','전장 버프')
 await check('#shop','상점')
 await check('#summons .card','보유 기술')
 await check('.opportunity','강화')
 await check('.rosterActions button','교체')
 await p.mouse.move(1,1)
 assert.ok(await tip.isHidden())
 await p.locator('.opportunity.mark').click()
 await p.locator('#go').waitFor()
 await check('.bagGrid .owned','도박사의 핀')
 await p.keyboard.press('Escape')
 assert.ok(await tip.isHidden())
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await br.close()}
