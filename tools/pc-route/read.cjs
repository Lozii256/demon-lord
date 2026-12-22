const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const {SAVE_KEY}=await import(process.cwd()+'/king/save-store.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
 try{
  for(const failAt of [1,2]){
   const p=await browser.newPage()
   await p.goto(pathToFileURL(process.argv[2]).href)
   await p.evaluate(k=>{
    const data=JSON.parse(localStorage.getItem(k))
    data.s.stones=99
    localStorage.setItem(k,JSON.stringify(data))
   },SAVE_KEY)
   await p.addInitScript(([key,failAt])=>{
    const get=Storage.prototype.getItem
    window.reads=0
    Storage.prototype.getItem=function(k){
     if(k===key&&++window.reads===failAt)throw new DOMException('test','SecurityError')
     return get.call(this,k)
    }
   },[SAVE_KEY,failAt])
   await p.reload()
   const result=await p.evaluate(k=>[window.reads,JSON.parse(localStorage[k]).s.stones,document.querySelector('#settings').title],SAVE_KEY)
   console.log(failAt,result)
   assert.deepEqual(result,[1,99,failAt===1?'저장 불가':'설정'])
   await p.close()
  }
 }finally{await browser.close()}
})()
