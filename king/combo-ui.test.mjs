import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as D from './dice.mjs'
const key='demon-lord-098-dice-v2',html=readFileSync(new URL('play.html',import.meta.url),'utf8')
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
p.setDefaultTimeout(60000)
await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
await p.goto('http://localhost:3150/')
const click=q=>p.locator(q).first().click(), act=a=>click('[data-act="'+a+'"]')
const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
async function shot(id){if(process.env.SHOTS){await p.waitForTimeout(600);await p.screenshot({path:process.env.SHOTS+'/'+id+'.png'})}}
async function load(r,custom){
 const s=Object.assign(R.fresh(1),{diceMode:true,hand:100,mp:5,gold:5,r:r-1,phase:'result'})
 R.next(s)
 await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{fx:true,sound:true,speed:1}})),[key,custom||s])
 await p.reload()
}
const s=Object.assign(R.fresh(72),{diceMode:true,hand:0,artifacts:['pin','palm','finger','wild','fate'],mp:4,gold:5,dice:{faces:[0,0,2,5,5,0]}})
await load(1,s)
await shot('pin-start')
await act('pinSelect:1')
await act('pinApply:1:0')
await p.keyboard.press('Space')
await p.waitForSelector('[data-act="wildSelect"]')
let x=await read()
assert.equal(x.mp,3);assert.deepEqual(x.dice.moving,[1,2])
assert.equal(x.dice.faces[0],0)
await p.reload()
await act('wildSelect');await act('wildApply:0')
await p.keyboard.press('Space')
await p.waitForFunction(()=>!document.querySelector('#screen').inert||document.querySelector('[data-act^="takeDice:"]'))
x=await read()
assert.equal(x.mp,3);assert.equal((x.dice?.faces||x.lastDice)[4],0)
assert.equal(x.wildWave,1)
console.log('pin+row+wild OK')
await load(10)
await click('#go');await act('skipTalk')
await p.waitForSelector('[data-power=break]')
await p.evaluate(()=>{
 document.querySelector('[data-power=break]').click()
 const f=document.querySelector('.handImpact')
 if(!f?.querySelector('.seal'))throw Error('no seal')
 for(const a of f.getAnimations({subtree:true})){a.pause();a.currentTime=252}
})
console.log('shatter mounted',errors)
assert.deepEqual(errors,[])
}finally{await b.close()}
