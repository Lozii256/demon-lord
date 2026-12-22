// Node 24 from checkout root, with playwright-core and CHROME set to Chromium.
// Pass the standalone HTML path, then the evidence directory.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {samples,chooseHand,positions} from './states.mjs'
const [file,out,saveDir]=process.argv.slice(2)
const load=p=>import(pathToFileURL(p))
const R=await load('king/run.mjs')
const {SAVE_KEY:key}=await load('king/save-store.mjs')
const {choose}=await load('king/hand.mjs')
const clean=x=>JSON.parse(JSON.stringify(x))
const sha=b=>createHash('sha256').update(b).digest('hex')
const four=samples(84083,'04400.2',30)
const priest=samples(86051,'02600.3',28,saveDir)
const states={
 full:four[29], charged:samples(86019,'04400.2',26,saveDir)[26],
 archers:samples(84056,'06200.2',27,saveDir)[27], fourth:four[28],
 off:four[26], excluded:priest[28], mixed:priest[26], old:four[17],
 priorBoss:four[25], boss:four[30], laterPromotion:four.pending,
}
const widths=[1600,900]
const [width,height]=widths
const report={sha256:sha(readFileSync(file)),width,height,speed:3,errors:[],cases:[]}
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
report.chromium=browser.version()
const flag=/추천 위치|번째 칸을 추천|귀환/
async function test(label,s,tips=true){
 const p=await browser.newPage({viewport:{width,height},locale:'ko-KR'})
 const row={label,seed:s.seed,r:s.r,hand:s.hand,tips,composition:[0,1,2,3,4].map(i=>s.army.filter(a=>a.pos>=0&&a.origin===i).length).join(''),checks:[]}
 report.cases.push(row)
 const expected=structuredClone(s)
 const get=async()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const match=async mark=>{assert.deepEqual(await get(),clean(expected));row.checks.push(mark)}
 const act=k=>p.locator('[data-act="'+k+'"]').filter({visible:true}).first()
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>report.errors.push([label,e.message]))
 p.on('console',m=>{if(['error','warning'].includes(m.type()))report.errors.push([label,m.text()])})
 const reload=async()=>{await p.reload({waitUntil:'domcontentloaded'});await p.locator('#go').waitFor({state:'attached'})}
 const capture=async(el,name)=>{
  const b=await el.screenshot({path:out+'/'+name+'.png'})
  row.shot={name:name+'.png',sha256:sha(b)}
 }
 async function visible(el){
  assert.ok(await el.isVisible())
  const v=await el.evaluate(e=>{
    const r=e.getBoundingClientRect()
    return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1
  })
  assert.ok(v)
 }
 async function inspect(id){
  await p.locator('#party [data-soldier="'+id+'"]').click()
  await p.locator('#skillGuide').waitFor()
  const el=p.locator('#skillGuide .formationTip')
  const text=await el.count()?await el.innerText():''
  if(text)await visible(el)
  if(label==='full'&&!row.shot)await capture(p.locator('#skillGuide'),'ui-guide')
  await p.locator('#skillGuide [data-act="clear"]').click()
  return text
 }
 async function move(id,to){
  const src=R.get(expected,id).pos
  if(src===to)return
  const a=p.locator('#field .actor[data-id="'+id+'"]'),b=await a.boundingBox()
  const x=b.x+b.width/2,y=b.y+b.height/2
  await p.mouse.move(x,y)
  await p.mouse.down()
  await p.mouse.move(x+18,y,{steps:4})
  const spot=pos=>p.locator('.spot[data-cell="'+pos+'"]').boundingBox()
  const [old,target]=await Promise.all([spot(src),spot(to)])
  await p.mouse.move(x+target.x-old.x,y+target.y-old.y,{steps:14})
  assert.equal(await p.locator('.spot.focus').getAttribute('data-cell'),String(to))
  await p.mouse.up()
  assert.ok(R.move(expected,id,to))
  await match('move '+src+'→'+to)
 }
 async function fight(){
  let f=R.start(expected,false)
  await p.locator('#go').click()
  await p.locator('#screen.playing').waitFor()
  if(!f.win&&f.crisis){
    const action=chooseHand(expected,f.crisis,'expert')
    row.action=action
    assert.ok(choose(expected,f.crisis,action))
    if(action!=='hold')f=R.resumeBattle(expected,false)
    await p.locator('[data-power="'+action+'"]').click({timeout:65000})
  }
  await p.waitForFunction(k=>['result','end'].includes(JSON.parse(localStorage.getItem(k)).s.phase),key,{timeout:80000})
  const actual=await get(),last=actual.history.at(-1)
  const stats=t=>clean([t.win,t.time,t.stats.map(u=>[u.id,u.damage,u.heal,u.taken,u.down??null])])
  assert.deepEqual(stats(last),stats(f))
  assert.ok(R.settle(expected,f))
  assert.equal(actual.life,expected.life)
  Object.assign(row,{win:last.win,time:last.time,life:actual.life,actors:last.stats.length})
  row.checks.push('combat and settlement')
  await reload()
  const restored=await get()
  assert.deepEqual(stats(restored.history.at(-1)),stats(f))
  assert.equal(restored.life,expected.life)
  row.checks.push('result reload')
  assert.ok(last.win && actual.r===29)
  assert.ok(R.next(expected))
  R.frontline(expected)
  await act('next').click()
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).s.r===30,key)
  const next=await get()
  assert.equal(next.phase,'prep')
  assert.equal(next.life,expected.life)
  assert.deepEqual(next.army,clean(expected.army))
  assert.deepEqual(next.enemy,clean(expected).enemy)
  row.next={round:next.r,phase:next.phase,life:next.life}
  row.checks.push('advance to boss 30')
  await reload()
  assert.deepEqual(await get(),next)
  row.after=await inspect(next.army[0].id)
  assert.doesNotMatch(row.after,flag)
  row.checks.push('boss reload without suggestions')
 }
 try{
  await p.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded'})
  await p.locator('#go').waitFor()
  await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,{s,opt:{tips,fx:true,sound:false,speed:3,auto:false}}])
  await reload()
  await match('initial save')
  if(s.pending){
    const id=s.pending
    assert.equal(row.composition,'04400')
    const heal=p.locator('.evolve .priestRole.heal'),attack=p.locator('.evolve .priestRole.curse')
    await heal.waitFor()
    await visible(heal)
    await visible(attack)
    row.labels=[await attack.innerText(),await heal.innerText()]
    assert.match(row.labels[0],/공격 · 약화/)
    assert.doesNotMatch(row.labels[0],/생존 추천/)
    assert.match(row.labels[1],/치유 · 보호/)
    assert.doesNotMatch(row.labels[1],/생존 추천/)
    await match('no late promotion recommendation')
  }else if(['full','archers','old','charged','fourth'].includes(label)){
    assert.equal(row.composition,label==='archers'?'06200':'04400')
    const pairs=positions(s)
    row.messages=[]
    for(const [id,to] of pairs){
      const v=await inspect(id),src=R.get(s,id).pos
      row.messages.push([id,src,to,v])
      assert.match(v,/근접 병사/)
      if(src===to)assert.match(v,/추천 위치/)
      else assert.ok(v.includes('왼쪽에서 '+(to%10+1)+'열, 위에서 '+(Math.floor(to/10)+1)+'번째 칸'),v)
      assert.equal(v.includes('귀환'),s.r<=19&&s.hand===100)
    }
    await match('eight tips without changes')
    if(label==='full'||label==='archers'){
      for(const [id,to] of pairs)await move(id,to)
      for(const [id,to] of pairs)assert.equal(R.get(expected,id).pos,to)
      await reload()
      await match('layout reload')
      row.positioned=await inspect(pairs[0][0])
      assert.match(row.positioned,/추천 위치/)
      await match('tip after drag')
      if(label==='full')await fight()
    }
  }else{
    const u=s.army.find(a=>a.pos>=0)
    row.shown=await inspect(u.id)
    assert.doesNotMatch(row.shown,flag)
    if(!tips||label==='mixed')assert.equal(row.shown,'')
    else assert.match(row.shown,/근접 병사/)
    await match('unchanged')
  }
  row.pass=true
 }catch(e){
   row.failure=e.message.slice(0,450)
   await p.screenshot({path:out+'/'+label+'-failure.png'})
   throw e
 }finally{await p.close()}
}
try{
 for(const [name,s] of Object.entries(states))await test(name,s,name!=='off')

 assert.deepEqual(report.errors,[])
}finally{
 await browser.close()
 writeFileSync(out+'/ui-pc.json',JSON.stringify(report,null,2)+'\n')
}
