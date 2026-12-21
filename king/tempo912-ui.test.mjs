import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {priceFor} from './expedition.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
const html=readFileSync('play-preview.html','utf8'),key='demon-lord-099-preview'
const errors=[], shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
 for(const [width,height] of [[1600,900],[1280,720]]){
  const p=await br.newPage({viewport:{width,height}})
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('http://localhost:3150/')
  for(const [mode,wave,discount] of [['normal',40,0],['normal',41,3],['easy',20,0],['easy',21,2]]){
   const s=R.fresh(912,null,0,mode);s.r=wave;R.stage(s)
   s.shop=['bell','silence','charm'];s.sale='silence';s.mp=20;s.nodes=[]
   await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:false,speed:3,sound:false}})),{key,s})
   await p.reload()
   await p.locator('#shop').click()
   const window=p.locator('.window')
   const title=await window.innerText()
   if(discount)assert(title.includes('후반 지원 -'+discount+' MP'))
   else assert(!title.includes('후반 지원'))
   const button=p.locator('[data-act="equip:1"]')
   const price=priceFor(s,'silence')
   assert((await button.innerText()).includes(price+' MP'))
   if(shots&&mode==='normal'&&wave===41)await p.screenshot({path:shots+'/shop-'+width+'.png'})
   await button.click()
   const after=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).s,key)
   assert.equal(after.mp,20-price)
   assert(after.fieldBuffs.includes('silence'))
   console.log(JSON.stringify({width,height,mode,wave,discount,price,afterMP:after.mp}))
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await br.close()}
