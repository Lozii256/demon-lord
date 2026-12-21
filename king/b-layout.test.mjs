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
 await open()
 await p.evaluate(()=>document.fonts.ready)
 console.log(width,await p.locator('#tray').innerText(),errors)
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/b'+width+'.png'})
 assert.equal(await p.locator('#party button').count(),8)
 assert.equal(await p.locator('.opportunity').count(),2)
 const overlap=async(a,b)=>p.evaluate(([a,b])=>{
   const [x,y]=[a,b].map(k=>document.querySelector(k).getBoundingClientRect())
   return x.width>0 && y.width>0 && x.left<y.right && x.right>y.left && x.bottom>y.top && x.top<y.bottom
 },[a,b])
 assert.ok(!await overlap('#handMeter','#right .icon'))
 assert.ok(!await overlap('#handMeter','.round'))
 assert.ok(!await overlap('#summons .card','.chanceList'))
 await p.locator('.opportunity.mark').click()
 await p.locator('#go').waitFor({state:'visible'})
 assert.ok(!await overlap("#party","#hint"))
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/prep'+width+'.png'})
 await p.locator('#go').click()
 await p.waitForSelector('#screen.playing',{timeout:45000})
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await br.close()}
