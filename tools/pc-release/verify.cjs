const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),root=process.cwd(),fs=require('node:fs')
;(async()=>{
const R=await import(root+'/king/run.mjs'),D=await import(root+'/king/dice.mjs'),{SAVE_KEY}=await import(root+'/king/save-store.mjs'),{relicUrl}=await import(root+'/king/relic-art.mjs')
const file=process.argv[2],browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
try{
let s,id
for(let i=1;!id;i++){
s=Object.assign(R.fresh(i,undefined,0,'normal'),{diceMode:true,hand:100,mp:5,gold:100,r:4,phase:'result'});R.next(s);R.frontline(s);id=D.shopRelic(s)}
const [name,price,desc,tier]=D.relics[id]
console.log(browser.version(),s.seed,id,name,price,desc,tier,require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'))
await Promise.all([1280,390,844].map(async width=>{
const touch=width<1000,err=[],p=await browser.newPage({viewport:{width,height:touch?width===390?844:390:720},isMobile:touch,hasTouch:touch,locale:'ko-KR'})
p.setDefaultTimeout(4000)
p.on('pageerror',e=>err.push(e.message))
const L=q=>p.locator(q),act=q=>touch?L(q).tap():L(q).click()
try{
await p.goto(require('node:url').pathToFileURL(file).href)
await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,{s,opt:{speed:1,marchFast:false,sound:false,fx:true}}])
await p.reload()
async function open(k){if(await L('[data-mobile="menu"]').isVisible()){await act('[data-mobile="menu"]');await act('[data-mobile="'+k+'"]')}else await act(k==='shop'?'#shop':'.bagGrid .owned')}
await open('shop')
const src=await L('.expShop .notice .relicArt').getAttribute('src')
assert.equal(src,relicUrl(id))
await act('[data-act="buyDice"]')
await p.reload()
const save=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
assert.equal(save.gold,s.gold-price);assert.deepEqual(save.artifacts,[id])
const slot=L('.bagGrid .owned')
assert.equal(await slot.locator('img').getAttribute('src'),src)
if(!touch){
await slot.hover();const tip=await L('#hudTip').innerText()
console.log(width,tip);assert(tip.includes(name)&&tip.includes(desc)&&tip.includes(D.grades[tier]))
}
await open('ledger')
const text=await L('.expLedger').innerText()
assert(text.includes(name)&&text.includes(desc))
const art=L('.expLedger .relicArt')
assert.equal(await art.getAttribute('src'),src)
assert(await art.evaluate(e=>e.complete&&e.naturalWidth>0&&e.getBoundingClientRect().width>0))
assert.deepEqual(err,[])
console.log(width,'PASS',text)
}catch(e){console.log(width,'FAIL',e.message.slice(0,300),err,(await p.locator('body').innerText()).slice(-200));process.exitCode=1}
}))
}finally{await browser.close()}
})()
