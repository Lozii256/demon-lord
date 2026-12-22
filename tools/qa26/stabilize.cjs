// Browser fixtures use the actual standalone game. Save/quota injection is scoped to a temporary profile.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
;(async()=>{
 const R=await import('../../king/run.mjs'),{SAVE_KEY}=await import('../../king/save-store.mjs')
 const {dress}=await import('../../king/roster.mjs'),{undead}=await import('../../campaign.mjs')
 const file=process.argv[2],only=process.env.ONLY
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},locale:'ko-KR'}),errors=[]
 p.setDefaultTimeout(20000)
 p.on('pageerror',e=>errors.push(e.message.slice(0,150)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
 const out=record=>console.log(JSON.stringify(record))
 const shot=async label=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+label+'.png'})}
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
 const click=a=>p.locator('[data-act="'+a+'"]:visible').first().evaluate(el=>el.click())
 const txt=sel=>p.locator(sel).first().innerText()
 const load=async(s,fast=false)=>{
  await p.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[SAVE_KEY,{s,opt:{speed:1,fx:false,sound:false,marchFast:fast}}])
  await p.reload()
  await p.locator('#go').waitFor()
 }
 const fresh=(mode,seed=1,extra={})=>{
  const s=Object.assign(R.fresh(seed,null,0,mode),{diceMode:true,mp:5,gold:5,hand:100},extra)
  R.frontline(s)
  return s
 }
 const atRound=(mode,r,extra={},seed=1)=>{
  const s=fresh(mode,seed,{r:r-1,phase:'result',...extra})
  assert(R.next(s));assert.equal(s.r,r)
  return s
 }
 const open=async()=>{
  await p.locator('#stoneBank').click()
  await click('nodeTab:2')
 }
 const start=async boss=>{
  await p.keyboard.press('f')
  if(boss)await click('skipTalk')
 }
 const guard=async()=>{
  await start(true)
  await p.evaluate(()=>document.querySelector('[data-act=skipToHand]')?.click())
  await p.locator('#handDialog[open]').waitFor()
  await p.locator('[data-power=guard]').click()
  await click('skipBattle')
  await p.locator('#results').waitFor()
  assert.equal((await state()).history.at(-1).hand,'guard')
 }
 out({sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:b.version()})
 await p.goto(pathToFileURL(file).href)
 try{
 if(!only||only==='hover'){
  // Recreate the recorded seed-110 formation; set common grades, avoid pending promotions and empty gauge to isolate the next-round UI.
  const units=JSON.parse(readFileSync(__dirname+'/../../docs/validation/v0.12.26/pc600/110.json')).rounds[37].army
  const army=units.map(([id,o,lv,job,abs,pos])=>dress({...undead(id,o,0,0,pos),abs:lv===2?Math.min(abs,23):abs},job))
  await load(atRound('normal',39,{army,next:9,hand:0},110),true)
  await start(false)
  await click('skipBattle')
  const geometry=await p.evaluate(()=>{
   const toast=document.querySelector('#toast')
   const rows=[]
   for(const target of document.querySelectorAll('#field .actor[data-soldier]:not([hidden])')){
    target.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}))
    const box=document.querySelector('#hoverStats')
    if(!box)continue
    const a=toast.getBoundingClientRect(),b=box.getBoundingClientRect()
    const area=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))
    rows.push({id:box.dataset.unit,area,width:a.width,tipWidth:b.width})
   }
   return {toast:toast.innerText,rows}
  })
  out({check:'hover',...geometry})
  await shot('hover')
  assert.match(geometry.toast,/39R 승리/)
  assert.equal(geometry.rows.length,8)
  assert(geometry.rows.every(x=>!x.area&&x.tipWidth>0))
 }
 for(const mode of ['easy','normal']){
  if(!only||only==='quota'){
   await load(fresh(mode,111,{handUnlocked:true,stones:15,hand:0}))
   await open()
   await p.evaluate(()=>{window.restoreStorage=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Quota exceeded','QuotaExceededError')}})
   await click('learn:49')
   const warning=await p.locator('#nodePane [role=alert]').allInnerTexts()
   const bank=await txt('#stoneBank')
   out({check:'quota',mode,bank,warning})
   await shot(mode+'-quota')
   assert.match(bank,/15/)
   assert.match(warning.join(' '),/저장 실패/)
   assert.equal((await state()).stones,15)
   assert(!(await state()).nodes.includes('study-fury'))
   await p.evaluate(()=>{Storage.prototype.setItem=window.restoreStorage})
   await click('learn:49')
   assert.equal((await state()).stones,5)
   await click('equipStudy:1')
   await p.reload()
   assert.equal((await state()).handResearch,'fury')
   await open()
   assert.match(await txt('.activeStudy'),/분노의 불꽃/)
   out({check:'retry',mode,remaining:(await state()).stones,study:(await state()).handResearch})
  }
  if(!only||only==='unlock'){
   await load(atRound(mode,5))
   await guard()
   assert((await state()).handUnlocked)
   const announcement=await txt('#results .studyOpen')
   assert.match(announcement,/권능 연구/)
   await shot(mode+'-unlock')
   await load(atRound(mode,mode==='easy'?11:21,{stones:15,handUnlocked:true}))
   const bank=await txt('#stoneBank')
   out({check:'unlock',mode,announcement,bank})
   assert.match(bank,/연구 (장착|변경)/)
   await shot(mode+'-region')
  }
  if(!only||only==='final'){
   await load(atRound(mode,mode==='easy'?30:60))
   const note=await p.locator('.round>div small').first().evaluate(el=>({text:el.innerText,width:el.clientWidth, content:el.scrollWidth, height:el.clientHeight,total:el.scrollHeight}))
   out({check:'final',mode,...note})
   await shot(mode+'-final')
   assert.match(note.text,/최종전/)
   assert(note.width>0&&note.content<=note.width+1&&note.total<=note.height+1)
  }
  if(!only||only==='burst'){
   await load(atRound(mode,5,{nodes:['study-residue','study-burst'],handUnlocked:true,handResearch:'burst'}))
   await guard()
   const label=await txt('#results .handDamage')
   const contribution=await txt('#results .studyContribution')
   out({check:'burst',mode,label,contribution})
   const amount=mode==='easy'?34:159
   assert.match(label,/수호|방벽/)
   assert.doesNotMatch(label,/파멸/)
   assert.match(contribution,/폭발하는 방벽/)
   assert.match(contribution,new RegExp('\\b'+amount+'\\b'))
   await shot(mode+'-burst')
   await p.reload()
   assert.equal(await txt('#results .studyContribution'),contribution)
   await click('recap')
   const detail=await txt('body')
   assert.doesNotMatch(detail,/파멸 피해 (34|159)\b/)
   assert.match(detail,/폭발하는 방벽/)
   await shot(mode+'-recap')
  }
 }
 assert.deepEqual(errors,[])
 out({errors})
 }catch(e){
  await shot('failure')
  console.error(errors,(await txt('body')).slice(-650))
  throw e
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1})
