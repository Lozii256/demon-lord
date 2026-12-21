import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as D from './dice.mjs'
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
 const click=a=>p.locator(a).first().click()
 let s
 for(let seed=1;seed<1000;seed++){
   s=Object.assign(R.fresh(seed),{diceMode:true,mp:5,gold:5,hand:0})
   const probe=structuredClone(s)
   D.begin(probe)
   const e=D.evaluate(probe)
   if(e.pattern==='2211'&&e.counts[5]===2)break
 }
 await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:true,speed:1,sound:false}})),{key,s})
 await p.reload()
 await click('.gate')
 await p.waitForFunction(()=>document.querySelector('#toast').innerText.includes('꽝'))
 const end=await state()
 console.log(width,s.seed,end.lastDice,end.hand,end.mp,end.offer,errors)
 assert.equal(end.mp,4)
 assert.equal(end.hand,20)
 assert.ok(!end.offer)
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/miss'+width+'.png'})
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await br.close()}
