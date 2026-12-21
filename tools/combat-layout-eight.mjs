import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import * as R from '../king/run.mjs'
import * as D from '../king/dice.mjs'
import {SAVE_KEY} from '../king/save-store.mjs'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
const html=readFileSync(new URL('../dist/Demon-Lord-v'+JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version+'.html',import.meta.url),'utf8')
const out=process.env.SHOTS||'/tmp/combat-layout-qa'
mkdirSync(out,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
const s=Object.assign(R.fresh(1,undefined,0,'easy'),{diceMode:true,hand:0,mp:50,gold:5})
R.frontline(s)
while(R.free(s)&&s.mp){
 assert.ok(D.begin(s));assert.ok(D.settleDice(s,D.evaluate(s).choices[0]??-1))
 if(s.incoming)assert.ok(D.resolve(s,0))
 if(s.offer)assert.ok(R.recruit(s,0))
 while(s.pending)assert.ok(R.evolve(s,0))
}
assert.equal(s.army.length,8)
await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
await p.addInitScript(([key,s])=>localStorage.setItem(key,JSON.stringify({s,opt:{sound:false,fx:true,speed:1,auto:false}})),[SAVE_KEY,s])
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
await p.goto('http://localhost:3152/',{waitUntil:'domcontentloaded'})
await p.locator('[data-mobile=go]').click()
await p.locator('#screen.playing').waitFor()
await p.locator('[data-mobile=go]').click()
const r=await p.evaluate(()=>{
 const f=document.querySelector('#field').getBoundingClientRect(), rail=document.querySelector('#party').getBoundingClientRect()
 return {field:[f.width,f.height],rail:[rail.width,rail.height],count:document.querySelectorAll('#party button').length,within:rail.left>=f.left&&rail.right<=f.right&&rail.bottom<=f.bottom}
})
assert.equal(r.count,8);assert.ok(r.within);assert.deepEqual(errors,[])
console.log(JSON.stringify({...r,errors}))
writeFileSync(out+'/portrait-eight.json',JSON.stringify({...r,errors},null,2))
await p.screenshot({path:out+'/portrait-eight.png'})
await b.close()
