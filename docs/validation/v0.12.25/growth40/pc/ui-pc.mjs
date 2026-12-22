// From repository root, use CHROME=/path/to/chromium node .../ui-pc.mjs OUT
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {policy} from '../../../../../tools/balance-search/growth40/strategy.mjs'
import {capture} from './states.mjs'
import * as R from '../../../../../king/run.mjs'
import {SAVE_KEY as key} from '../../../../../king/save-store.mjs'
import {choose} from '../../../../../king/hand.mjs'
import {formation} from '../../../../../battle.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const out=process.argv[2],html='dist/Demon-Lord-v0.12.25.html'
mkdirSync(out,{recursive:true})
const clean=x=>JSON.parse(JSON.stringify(x))
const sha=b=>createHash('sha256').update(b).digest('hex')
const samples={full:[86074,'06200.2'],low:[86016,'06200.2'],four:[86016,'04400.2'],off:[85052,'02600.3']}
const saved={}
for(const [name,args] of Object.entries(samples))saved[name]=capture(...args)
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const report={html,sha256:sha(readFileSync(html)),chromium:browser.version(),speed:3,errors:[],cases:[]}
const legacy='배치 도움말 근접 병사가 없어 적이 후열까지 바로 접근해요. 영입할 때 방어 전열을 맡을 병사를 살펴보세요.'
const forecast=s=>Math.min(s.hand+(s.r<35?10:0)+25,100)
function message(s){
 const a=formation(s).filter(a=>!a.side)
 assert.equal(a.length,8)
 assert.ok(a.every(x=>x.range>=2))
 const stars=k=>a.filter(x=>x.origin===k&&x.lv===3).length+'/'+a.filter(x=>x.origin===k).length
 return '배치 도움말 근접 병사가 없어요. 3성 다크엘프 '+stars(1)+'명 · 3성 사제 '+stars(2)+'명. 관문 충전만 반영하면 40R 진입 시 권능 '+forecast(s)+'%.'
}
function destinations(s){
 const actors=formation(s)
 const bulk=a=>10000*Number(a.line===0)+a.max*(1+a.def/100)
 const team=actors.filter(u=>!u.side)
 const compare=(a,b)=>bulk(b)-bulk(a)||a.id-b.id
 const boss=s.r===40
 team.sort((a,b)=>boss?compare(a,b):Number(a.origin!==1)-Number(b.origin!==1)||b.atk-a.atk||compare(a,b))
 const coords=boss?[3,43,13,33,1,41,10,30]:[11,31,1,41,21,0,40,20]
 const pairs=team.map((a,i)=>[a.id,coords[i]])
 assert.deepEqual(pairs,policy('four').cells(s,actors))
 return new Map(pairs)
}
const location=(s,id,to)=>R.get(s,id).pos===to?'지금 칸이 추천 위치예요.':
 '왼쪽에서 '+(to%10+1)+'열, 위에서 '+(Math.floor(to/10)+1)+'번째 칸을 추천해요.'
async function test(name,r,kind='growth',width=1600,run=false,all=false){
 const s=structuredClone(saved[name][r]),tips=kind!=='hidden',viewport={width,height:width*9/16}
 const p=await browser.newPage({viewport,locale:'ko-KR'})
 p.setDefaultTimeout(10500)
 const marchFast=name==='full'
 const row={name,marchFast,seed:s.seed,goal:samples[name][1],r,hand:s.hand,kind,viewport,tips,read:[],checks:[]}
 report.cases.push(row)
 const get=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const act=k=>p.locator('[data-act="'+k+'"]').filter({visible:true}).first()
 p.on('pageerror',e=>report.errors.push([name,r,e.message]))
 p.on('console',m=>{if(['error','warning'].includes(m.type()))report.errors.push([name,r,m.text()])})
 const reload=async()=>{
  await p.reload({waitUntil:'domcontentloaded'})
  await p.locator('#go').waitFor({state:'attached'})
 }
 const meter=async()=>{
  const value=await p.locator('#handMeter b').innerText()
  assert.equal(value,s.hand+'%')
  return value
 }
 async function inspect(id,expected,shot=false){
  await p.locator('#party [data-soldier="'+id+'"]').click()
  await p.locator('#skillGuide').waitFor()
  const el=p.locator('#skillGuide .formationTip')
  const text=await el.count()?await el.textContent():''
  const item={r:s.r,id,text}
  row.read.push(item)
  if(expected===null)assert.match(text,/추천 위치|번째 칸을 추천/)
  else assert.equal(text,expected)
  if(text){
   assert.ok(await el.isVisible())
   item.fit=await el.evaluate(e=>{
    const r=e.getBoundingClientRect(),v=e.closest('section').getBoundingClientRect()
    return {width:Math.round(r.width),height:Math.round(r.height),inView:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,
     inside:r.top>=v.top-1&&r.bottom<=v.bottom+1&&r.left>=v.left-1&&r.right<=v.right+1,
     overflowX:e.scrollWidth-e.clientWidth,overflowY:e.scrollHeight-e.clientHeight}
   })
   assert.ok(item.fit.inView&&item.fit.inside&&item.fit.overflowX<=1&&item.fit.overflowY<=1,JSON.stringify(item))
  }
  if(shot){
   const b=await p.locator('#skillGuide').screenshot({path:out+'/guide.png'})
   row.shot={file:'guide.png',sha256:sha(b)}
  }
  await p.locator('#skillGuide [data-act="clear"]').click()
 }
 async function move(id,to){
  const from=R.get(s,id).pos
  if(from===to)return
  const box=await p.locator('#field .actor[data-id="'+id+'"]').boundingBox()
  const x=box.x+box.width/2,y=box.y+box.height/2
  await p.mouse.move(x,y)
  await p.mouse.down()
  await p.mouse.move(x+18,y,{steps:4})
  const spot=pos=>p.locator('.spot[data-cell="'+pos+'"]').boundingBox()
  const [a,b]=await Promise.all([spot(from),spot(to)])
  await p.mouse.move(x+b.x-a.x,y+b.y-a.y,{steps:12})
  assert.equal(await p.locator('.spot.focus').getAttribute('data-cell'),String(to))
  await p.mouse.up()
  assert.ok(R.move(s,id,to))
  assert.deepEqual(await get(),s)
  row.moves.push({id,from,to})
 }
 async function fight(){
  const entry=s.hand
  const advanced=marchFast&&s.r===39
  let f=R.start(s,true)
  await p.locator('#go').click()
  if(await act('deferStudy').isVisible())await act('deferStudy').click()
  if(s.r===40)await act('skipTalk').click()
  await p.locator('#screen.playing').waitFor()
  let action=null
  if(!f.win && f.crisis){
   assert.equal(s.r,40)
   assert.equal(entry,100)
   assert.equal(f.crisis.casting,true)
   const el=p.locator('#handDialog[open]')
   await el.waitFor({timeout:30000})
   row.power=await el.innerText()
   assert.match(row.power,/시전 차단/)
   action='break'
   assert.ok(choose(s,f.crisis,action))
   f=R.resumeBattle(s,true)
   await p.locator('[data-power=break]').click()
  }
  await p.waitForFunction(([k,advanced])=>{
   const a=JSON.parse(localStorage.getItem(k)).s
   return advanced?a.phase==='prep'&&a.r===40:['result','end'].includes(a.phase)
  },[key,advanced],{timeout:90000})
  const actual=await get(),last=actual.history.at(-1)
  assert.ok(R.settle(s,f))
  const stats=v=>clean([v.win,v.time,v.stats.map(a=>[a.id,a.damage,a.heal,a.taken,a.down??null])])
  assert.deepEqual(stats(last),stats(f))
  assert.deepEqual([actual.r,actual.life,actual.hand,last.hand??null],[advanced?40:s.r,s.life,advanced?forecast(s):s.hand,action])
  if(s.r===40){
    assert.equal(last.openingReport.damage,f.openingReport.damage)
    assert.deepEqual(last.sealReport,clean(f.sealReport))
    assert.equal(last.sealReport.marked,0)
    assert.equal(!!action,entry===100)
  }
  row.combat.push({r:s.r,entry,action,win:last.win,seconds:last.time,life:actual.life,hand:actual.hand,
   opening:last.openingReport?.damage,seal:last.sealReport,stats:stats(last)[2]})
  await reload()
  assert.deepEqual(await get(),actual)
  row.checks.push(s.r+(advanced?'R settlement and automatic advance reload':'R settlement and result reload'))
  console.log('battle',name,s.r,entry,last.win,last.time)
 }
 try{
  await p.addInitScript(([k,v])=>{
   if(!sessionStorage.getItem('loaded')){
    localStorage.setItem(k,JSON.stringify(v))
    sessionStorage.setItem('loaded','1')
   }
  },[key,{s,opt:{tips,marchFast,fx:true,sound:false,speed:3,auto:false}}])
  await p.goto(pathToFileURL(html).href,{waitUntil:'domcontentloaded'})
  await p.locator('#go').waitFor()
  assert.deepEqual(await get(),s)
  row.meter=await meter()
  const units=s.army.filter(u=>u.pos>=0)
  const target=kind==='growth'?message(s):kind==='prior'?null:kind==='hidden'?'':kind==='cain'?
   '배치 도움말 카인의 낙인은 같은 가로줄에 3명부터 생겨요.':legacy
  const spots=name==='four'&&['growth','cain'].includes(kind)?destinations(s):null
  const textFor=id=>spots?target+' '+location(s,id,spots.get(id)):target
  for(const u of units.slice(0,all?8:1))await inspect(u.id,textFor(u.id),name==='four'&&r===31&&tips&&u===units[0])
  assert.deepEqual(await get(),s)
  row.checks.push('initial restore, meter and unchanged save')
  if(spots&&all){
   row.moves=[]
   for(const [id,to] of spots)await move(id,to)
   assert.deepEqual(destinations(s),spots)
   await reload()
   assert.deepEqual(await get(),s)
   for(const [id,to] of spots){
    assert.equal(R.get(s,id).pos,to)
    await inspect(id,textFor(id))
   }
   assert.deepEqual(await get(),s)
   row.checks.push('mouse drag, swaps, restore and all eight confirmations')
   if(r===40){row.combat=[];await fight()}
  }
  if(run){
   row.combat=[]
   row.forecast=forecast(s)
   await fight()
   assert.ok(R.next(s))
   R.frontline(s)
   if(!marchFast)await act('next').click()
   await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).s.r===40,key)
   const next=await get()
   assert.deepEqual([next.r,next.phase,next.life,next.hand,next.army,next.enemy],[40,'prep',s.life,row.forecast,clean(s.army),clean(s.enemy)])
   assert.equal(s.hand,row.forecast)
   await reload()
   assert.deepEqual(await get(),next)
   row.entered=await meter()
   await inspect(units[0].id,legacy)
   row.checks.push('40R prep, party, enemy, power forecast and reload')
   await fight()
  }
  row.ok=true
  console.log('OK',name,r,kind,width)
 }catch(err){
  row.failure=String(err).slice(0,500)
  await p.screenshot({path:out+'/'+name+'-'+r+'-failure.png'})
  throw err
 }finally{await p.close()}
}
try{
 const jobs=[
  ['four',40,'cain',1600,false,true],['four',31,'growth',1600,false,true],
  ['full',39,'growth',1600,true,true],['low',39,'growth',1280,true],
  ...[32,33,34,36,37,38,39].map(r=>['four',r,'growth',r===34?1280:1600]),
  ['four',30,'legacy'],['four',35,'legacy'],['four',29,'prior'],
  ['four',31,'hidden'],['four',40,'hidden'],['off',31,'legacy']
 ]
 for(let i=0;i<jobs.length;i+=2){
  const results=await Promise.allSettled(jobs.slice(i,i+2).map(args=>test(...args)))
  for(const r of results)if(r.status==='rejected')throw r.reason
 }
 assert.equal(report.sha256,sha(readFileSync(html)))
 assert.deepEqual(report.errors,[])
}finally{
 await browser.close()
 writeFileSync(out+'/ui-pc.json',JSON.stringify(report,null,2)+'\n')
}
