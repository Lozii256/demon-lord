import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {SAVE_KEY,SAVE_CHAIN} from '../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
 for(const file of process.argv.slice(2)){
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(file).href)
 const bad='{"s":{"portal":true,"seed":'
 const backup=SAVE_KEY+'-unreadable'
 const legacy=SAVE_CHAIN[1]
 await p.evaluate(([k,l,b,v])=>{
   localStorage.setItem(l,localStorage.getItem(k))
   localStorage.setItem(k,v)
   localStorage.setItem(b,'earlier')
 },[SAVE_KEY,legacy,backup,bad])
 await p.reload()
 const check=()=>p.evaluate(([k,l,b,v])=>({
   preserved:Object.values(localStorage).includes(v),
   original:localStorage.getItem(k)===v,
   prior:localStorage.getItem(b)==='earlier',
   fallback:JSON.parse(localStorage.getItem(l)).s.seed===JSON.parse(localStorage.getItem(k)).s.seed
 }),[SAVE_KEY,legacy,backup,bad])
 const state=await check()
 console.log('recovery',state)
 assert.deepEqual(state,{preserved:!process.env.BASELINE,original:false,prior:true,fallback:true})
 if(!process.env.BASELINE){
  await p.evaluate(k=>localStorage.setItem(k,'invalid-second'),SAVE_KEY)
  await p.addInitScript(b=>{
   const set=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){if(k.startsWith(b))throw new DOMException('full','QuotaExceededError');return set.call(this,k,v)}
  },backup)
  await p.reload()
  await p.locator('#settings').click()
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE_KEY),'invalid-second')
  await p.getByText(/자동 저장 실패/).first().waitFor({timeout:4000})
  console.log('backup denied: original protected, warning displayed')
 }
 assert.deepEqual(errors,[])
 await p.close()
 }
}finally{await browser.close()}
