// 별도 새 프로필에서 저장된 UI 문구만 재현한다. 원본 세션에는 연결하지 않는다.
import {browser} from './boot.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const buf=readFileSync(process.argv[2]), origin='http://localhost:3154',key='demon-lord-dice-v2'
const reports={}
try {
 for (const f of ['evolve3','evolve3star','hand10','pause18','result20','result30']) {
   const value=readFileSync(join(process.argv[3],f+'.json'),'utf8')
   const p=await browser.newPage({viewport:{width:1600,height:900},locale:'ko-KR',storageState:{cookies:[],origins:[{origin,localStorage:[{name:key,value}]}]}})
   const errors=[]
   p.on('pageerror',x=>errors.push(x.message))
   p.on('console',x=>{if(['error','warning'].includes(x.type()))errors.push(x.text())})
   await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:buf}))
   await p.goto(origin,{waitUntil:'domcontentloaded'})
   if(f==='result30')await p.locator('[data-act="recap"]').filter({visible:true}).click()
   const d=await p.evaluate(k=>{
     const s=JSON.parse(localStorage.getItem(k)).s
     return {r:s.r,phase:s.phase,history:s.history.length,hand:s.hand,toast:document.querySelector('#toast').innerText,
       text:document.body.innerText.split('\n').filter(a=>a.trim())}
   },key)
   assert.equal(errors.length,0)
   if(f==='hand10') {
     assert.equal(d.phase,'battle')
     assert.ok(d.text.includes('파멸') && d.toast.includes('확정'))
   }
   reports[f]={...d,errors}
   await p.close()
 }
 writeFileSync(process.argv[4],JSON.stringify(reports,null,2)+'\n')
} finally {await browser.close()}
