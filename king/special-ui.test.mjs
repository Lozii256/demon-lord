import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
const html=readFileSync('play.html','utf8'),key='demon-lord-098-dice-v2'
try{
for(const width of [1280,1600]){
 const p=await br.newPage({viewport:{width,height:width*9/16}})
 p.setDefaultTimeout(60000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,160))})
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const s=Object.assign(R.fresh(1,null,0,'normal'),{diceMode:true,mp:2,gold:7,hand:20})
 const open=async()=>{
   await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:false,speed:3,sound:false}})),{key,s})
   await p.reload()
   await p.locator('#summons .arrival').waitFor({timeout:30000})
 }
 s.army.forEach(u=>u.mark=0)
 s.offer=[{...s.army[1],id:-10,mark:1}]
 await open()
 assert.equal(await p.locator('.opportunity').count(),0)
 s.offer[0].mark=0
 s.army[0].abs=R.goal(s.army[0])-1
 s.army[1].markLevels={0:2}
 s.army[2].markLevels={0:3}
 s.army[3].mark=2
 s.army[3].abs=R.goal(s.army[3])-1
 await open()
 console.log(width,errors,await p.locator('#tray').innerText())
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+"/chance"+width+".png"})
 for(const c of ['both','mark','job'])assert.equal(await p.locator('.opportunity.'+c).count(),1)
 await p.locator('.opportunity.mark').click()
 assert.equal((await state()).army[1].markLevels[0],3)
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await br.close()}
