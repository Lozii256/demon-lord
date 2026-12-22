const {chromium}=require('playwright-core')
;(async()=>{
const R=await import('../../king/run.mjs')
const {SAVE_KEY}=await import('../../king/save-store.mjs')
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:1366,height:768}})
p.setDefaultTimeout(18000)
const s=Object.assign(R.fresh(111,null,0,'normal'),{handUnlocked:true,stones:15,mp:5,gold:5,hand:0,diceMode:true})
R.frontline(s)
await p.goto(require('node:url').pathToFileURL(process.cwd()+'/dist/Demon-Lord-v0.12.26.html').href)
await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify({s:v,opt:{sound:false,fx:false}})),[SAVE_KEY,s])
await p.reload()
const go=async()=>{await p.locator('#stoneBank').click();await p.locator('[data-act="nodeTab:2"]').click()}
await go()
await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}})
await p.locator('[data-act="learn:49"]').click()
const state=async()=>console.log(JSON.stringify(await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k)).s;return {actualStones:s.stones,nodes:s.nodes,displayed:document.querySelector('#stoneBank').innerText,description:document.querySelector('.studyRows').innerText.split('분노의 불꽃')[1].slice(0,56),warning:/저장 실패/.test(document.body.innerText)}},SAVE_KEY)))
await state()
await p.reload()
await go()
await state()
}finally{await b.close()}
})().catch(e=>console.error(e.message.slice(0,200)))
