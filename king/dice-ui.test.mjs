import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as D from './dice.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
const html=readFileSync('play.html','utf8'),key='demon-lord-098-dice-v1'
try{
for(const width of [1280,1600]){
 const p=await br.newPage({viewport:{width,height:width*9/16}})
 p.setDefaultTimeout(25000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,160))})
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const click=a=>p.locator(a).first().click()
 let s
 for(let i=1;;i++){
 s=Object.assign(R.fresh(i,null,0,'normal'),{diceMode:true,mp:5,gold:25,artifacts:['finger','palm']})
 if(!D.shopRelic(s)||s.artifacts.includes(D.shopRelic(s)))continue
 const t=structuredClone(s);D.begin(t);D.reroll(t,width===1280?6:0)
 if(D.evaluate(t).choices[0]<5)break
 }
 await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:innerWidth===1600,speed:3,sound:false}})),{key,s})
 await p.reload()
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+width+name+'.png'})}
 await shot('dice')
 await click('#shop');await click('[data-act="buyDice"]')
 assert.ok((await state()).gold<25)
 await p.keyboard.press('Escape')
 await click('.gate');await p.waitForSelector('[data-act="shake:0"]')
 await p.reload();await shot('choice')
 await click('[data-act="shake:'+(width===1280?6:0)+'"]')
 await p.waitForTimeout(1100)
 if(await p.locator('[data-act^="takeDice:"]').count())await click('[data-act^="takeDice:"]')
 await shot('offer')
 await click('[data-act="join:0"]')
 assert.equal((await state()).mp,width===1280?3:4)
 await click('#go');await click('[data-act="skipBattle"]')
 await p.waitForTimeout(850)
 console.log(width,(await state()).phase,errors)
 assert.equal((await state()).phase,'result')
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await br.close()}
