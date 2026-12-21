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
 const s=Object.assign(R.fresh(27,null,0,'normal'),{diceMode:true,mp:5,gold:25,artifacts:['finger']})
 await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:true,sound:true}})),{key,s})
 await p.reload()
 const t=structuredClone(s);D.begin(t)
 await p.locator('.gate').click()
 await p.mouse.click(155,216)
 await p.waitForSelector('[data-act="shake:0"]',{timeout:5000})
 let r=await state()
 console.log(width,r.dice.faces,t.dice.faces,r.mp,errors)
 assert.deepEqual(r.dice.faces,t.dice.faces);assert.equal(r.mp,4);assert.deepEqual(errors,[])
 await p.close()
}
}finally{await br.close()}
