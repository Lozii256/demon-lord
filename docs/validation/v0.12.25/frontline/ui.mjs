// node ui.mjs <저장소 경로> <결과 폴더> [단일 HTML 경로] [--baseline]
// 보통 테스트 편성. 실제 캠페인 기록이 아니며 개인 브라우저/저장 데이터에 접근하지 않는다.
import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [repo,out,file]=process.argv.slice(2),baseline=process.argv.includes('--baseline')
const src=module=>import(pathToFileURL(resolve(repo,module)))
const [R,{dress},{undead},{formation},{SAVE_KEY}]=await Promise.all([
  'king/run.mjs','king/roster.mjs','campaign.mjs','battle.mjs','king/save-store.mjs'].map(src))
const html=readFileSync(file||join(repo,'dist/Demon-Lord-v0.12.25.html'))
const hash=b=>createHash('sha256').update(b).digest('hex')
const origin='http://localhost:3155',opt={fx:true,sound:false,speed:1,auto:false}
const clean=a=>JSON.parse(JSON.stringify(a))
const setup=kind=>{
 const s=Object.assign(R.fresh(1,undefined,0,'normal'),{diceMode:true,mp:4,gold:5,hand:0,handWave:1,next:9,attempted:true})
 R.frontline(s)
 const unit=(id,o,g,job,pos,abs,mark)=>dress({...undead(id,o,g,id===-10?2:id%5,pos),abs,mark},job)
 s.army=[
  unit(1,4,0,2,23,8,13),
  unit(2,1,0,0,11,2,3),
  unit(3,2,0,0,31,1,29),
  kind==='guard'?unit(4,3,0,0,13,3,11):kind==='safe'?unit(4,0,0,3,13,26,11):unit(4,2,0,0,13,3,11),
  unit(5,1,0,0,1,2,6),unit(6,2,0,0,41,2,8),unit(7,1,0,0,21,3,4),unit(8,2,0,0,32,1,19)]
 s.offer=[unit(-10,1,1,0,undefined,1,2)]
 R.upgrade(s)
 return clean(s)
}
const army=s=>formation(s).filter(u=>!u.side).map(({id,title,range,line})=>({id,title,range,line}))
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const report={base:'d03b7c8c82f3ac3a703725080ea779bc6c4f0843',sha256:hash(html),baseline,chromium:browser.version(),
 test:'보통 8인 가상 편성의 교체 UI. 전투 및 사람의 플레이 제외.',opt,errors:[],warnings:[],cases:[]}
const save=()=>writeFileSync(join(out,'ui.json'),JSON.stringify(report,null,2)+'\n')
async function run(width,height,kind,target){
 const s=setup(kind),expected=clean(s),before=army(s),id=1,tag=width+'-'+kind
 const a=R.replace(expected,0,id,target)
 assert.ok(a)
 const after=army(expected)
 const row={tag,width,height,kind,target,before,after,donor:s.army[0],recruit:s.offer[0],recipient:a,steps:[],shots:{},views:[]}
 report.cases.push(row)
 const p=await browser.newPage({viewport:{width,height},locale:'ko-KR',storageState:{cookies:[],origins:[
   {origin,localStorage:[{name:SAVE_KEY,value:JSON.stringify({s,opt})}]}]}})
 p.setDefaultTimeout(4800)
 p.on('pageerror',e=>report.errors.push([tag,e.message]))
 p.on('console',m=>{if(['error','warning'].includes(m.type()))report[m.type()==='error'?'errors':'warnings'].push([tag,m.text()])})
 const act=name=>p.locator('[data-act="'+name+'"]')
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,SAVE_KEY)
 const shot=async name=>{
   const file=tag+'-'+name+'.png'
   row.shots[file]=hash(await p.screenshot({path:join(out,file)}))
 }
 const check=async(mark,want=s)=>{
   const actual=await state()
   assert.deepEqual(actual,clean(want))
   row.steps.push(mark)
 }
 const recovered=async name=>{
   await act('replace:0').waitFor()
   assert.equal(await p.locator('.frontlineNote,.swapPreview,#carry').count(),0)
   await check(name)
 }
 const note=p.locator('#tray .frontlineNote'),tray=p.locator('#tray')
 const view=async(name,action,capture)=>{
   await act(action).waitFor()
   const text=await tray.innerText()
   const geometry=()=>tray.evaluate((box,action)=>{
     const geom=e=>{
       if(!e)return
       const b=e.getBoundingClientRect(),c=box.getBoundingClientRect()
       return {rect:[b.x,b.y,b.width,b.height].map(Math.round),overflow:e.scrollWidth-e.clientWidth,
        full:b.top>=Math.max(c.top,0)-1&&b.bottom<=Math.min(c.bottom,innerHeight)+1&&b.left>=Math.max(c.left,0)-1&&b.right<=Math.min(innerWidth,c.right)+1,
        hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}
     }
     return {width:box.clientWidth,height:box.clientHeight,extraX:box.scrollWidth-box.clientWidth,
       extraY:box.scrollHeight-box.clientHeight,scrollTop:box.scrollTop,
       risk:box.querySelector('.frontlineNote')?.dataset.risk||null,
       note:geom(box.querySelector('.frontlineNote')),cancel:geom(box.querySelector('[data-act="cancelSheet"]')),
       button:geom(box.querySelector('[data-act="'+action+'"]'))}
   },action)
   const info=await geometry()
   const snapshot={name,text,...info}
   row.views.push(snapshot)
   console.log(tag,name,info.risk,info.extraX,info.extraY,info.note?.full,info.button.full,info.button.hit)
   if(capture)await shot(name)
   const risk=baseline||kind==='safe'?null:kind
   assert.equal(info.risk,risk)
   assert.equal(await note.count(),Number(!!risk))
   if(risk){
     assert.match(await note.innerText(),risk==='melee'?/근접/:/방어/)
     assert.equal(info.note.overflow,0)
     assert.match(await note.innerText(),/1명 → 0명/)
   }
   let visible=info
   if(height<500&&(!info.button.full||!info.note?.full)){
     const rect=info.note?.rect||info.cancel.rect
     await p.mouse.move(rect[0]+12,Math.min(height-5,rect[1]+15))
     await p.mouse.wheel(0,350)
     await p.waitForTimeout(250)
     visible=await geometry()
     snapshot.scrolled=visible
     if(capture)await shot(name+'-scrolled')
     console.log('scrolled',tag,name,visible.note?.full,visible.button.full,visible.button.hit)
   }
   assert.ok(visible.button.full&&visible.button.hit)
   if(name==='review')assert.ok(visible.cancel.full&&visible.cancel.hit)
   if(risk){
     assert.ok(visible.note.full&&visible.note.hit)
   }
   assert.ok(info.extraX<=1)
   assert.match(text,/75% 이전 525 EXP · 손실 175 EXP/)
   assert.match(text,/LV/)
   assert.match(text,/다크엘프 3→4명/)
   if(name==='preview'){assert.match(text,/영입 예정/);assert.match(text,/경험치 전달/);assert.match(text,/Esc/)}
   else {assert.match(text,/재료 · 귀환/);assert.match(text,/강화 대상|신규 영입/);assert.ok(await tray.locator('.markPlan').innerText())}
   assert.ok(await act(action).isEnabled())
   await check(name+' unchanged')
 }
 const preview=async()=>{
   await act('replace:0').click()
   await act('transfer:0:1').click()
   await act('swapTarget:1').waitFor()
 }
 const choose=async target=>{
   if(target)await p.locator('#field .actor[data-id="'+target+'"]').click()
   else await act('swapTarget:1').click()
   await act('swap:0:1:'+target).waitFor()
 }
 try{
   await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
   await p.goto(origin,{waitUntil:'domcontentloaded'})
   await recovered('offer')
   await preview()
   await view('preview','swapTarget:1',true)
   await p.keyboard.press('Escape')
   await recovered('Esc')
   await preview()
   await act('cancelSheet').click()
   await recovered('preview back')
   await preview()
   await choose(0)
   await act('cancelSheet').click()
   await recovered('cancel')
   await preview()
   await choose(target)
   const swap='swap:0:1:'+target
   await view('review',swap,true)
   await act(swap).click()
   await p.locator('#tray .reviewBody').waitFor({state:'detached'})
   await check('confirmed',expected)
   await p.reload({waitUntil:'domcontentloaded'})
   await p.locator('#field .actor[data-id="9"]').waitFor()
   assert.equal(await p.locator('.frontlineNote,.swapPreview,#carry,#field .actor[data-id="1"]').count(),0)
   await check('reloaded',expected)
   if(kind==='guard'&&width===1280)await shot('reload')
   row.pass=true
 }catch(e){
   row.error=e.message.slice(0,1400)
   console.log(tag,row.error)
   await shot('error').catch(()=>{})
 }finally{await p.close();save()}
}
try{
 await Promise.all([[1280,720],[1600,900],[844,390],[390,844]].map(async ([w,h])=>{
   for(const kind of ['guard','melee','safe']){
     if(w<1000&&kind==='safe')continue
     if(process.env.WIDTH&&w!==Number(process.env.WIDTH))continue
     await run(w,h,kind,kind==='guard'&&w!==390?3:0)
   }
 }))
 assert.deepEqual(report.errors,[])
 assert.ok(report.cases.every(c=>c.pass))
}finally{await browser.close();save()}
