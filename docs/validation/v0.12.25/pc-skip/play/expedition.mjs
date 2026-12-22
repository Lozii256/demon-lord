// Expeditions from ../../pc-deferral/play/expedition.mjs at d2fb69a.
// Wait for all full-gauge encounters in the baseline. In the new build, request the decision first.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {SAVE_KEY as key} from '../../../../../king/save-store.mjs'
import * as M from '../../../../../king/mastery.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [html,out,...seeds]=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const hash=v=>createHash('sha256').update(v).digest('hex')
const chrome=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const digest=hash(readFileSync(html)),mode=process.env.PC_MODE||'normal'
assert.ok(['normal','easy'].includes(mode))
const route=process.env.PC_ROUTE||'watch'
assert.ok(['watch','safe','direct','boundary'].includes(route))
async function run(seed){
 const viewport=seed===1?{width:1600,height:900}:{width:1280,height:720}
 const p=await chrome.newPage({locale:'ko-KR',viewport})
 p.setDefaultTimeout(18000)
 const report={seed,viewport,route,charged:[],windows:[],sha256:digest,chromium:chrome.version(),errors:[],attempts:[],prompts:[],actions:[],rounds:[],checks:[]}
 p.on('console',e=>{if(['error','warning'].includes(e.type()))report.errors.push(e.text().slice(0,350))})
 p.on('pageerror',e=>report.errors.push(e.message))
 const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const controls=()=>p.evaluate(()=>Array.from(document.querySelectorAll('button,[data-act],[data-power]')).filter(e=>e.checkVisibility()&&!e.closest('[inert]')&&!e.disabled&&e.offsetWidth&&e.offsetHeight)
   .map(e=>e.dataset.act||(e.dataset.power?'@'+e.dataset.power:'#'+e.id)))
 const ui=k=>p.locator(k.startsWith('@')?'[data-power="'+k.slice(1)+'"]':k.startsWith('#')||k.startsWith('.')?k:'[data-act="'+k+'"]').filter({visible:true}).first()
 const click=async k=>{await ui(k).click(); report.actions.push(k)}
 const press=async k=>{await p.keyboard.press(k);report.actions.push('!'+k)}
 const restore=async label=>{
  const before=await save()
  await p.reload({waitUntil:'domcontentloaded',timeout:20000})
  await p.locator('#go').waitFor({state:'attached'})
  const after=await save()
  const select=s=>[s.r,s.phase,s.mp,s.gold,s.life,s.hand,s.pending,s.offer,s.army,s.history,s.artifacts,s.stones,s.nodes]
  assert.deepEqual(select(after),select(before))
  report.checks.push([before.r,label,'restored',hash(JSON.stringify(select(before)))])
 }
 let step
 try{
  // Fix only the game's 32-bit seed.
  await p.addInitScript(v=>{
   const random=crypto.getRandomValues.bind(crypto)
   crypto.getRandomValues=b=>b instanceof Uint32Array&&b.length===1?(b[0]=v,b):random(b)
  },seed)
  await p.goto(pathToFileURL(html).href,{waitUntil:'domcontentloaded',timeout:20000})
  const modeId=mode==='normal'?1:0
  await click('difficulty');await click('chooseMode:'+modeId);await click('fresh:0:'+modeId)
  await click('#settings');await click('effects');await click('speed');await click('speed');await click('sound');await press('Escape')
  const start=await save()
  assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).opt.speed,key),3)
  assert.deepEqual([start.seed,start.r,start.mode,start.mp,start.nodes,start.pact??null],[seed,1,mode,5,[],null])
  report.start={seed: start.seed,mode:start.mode,nodes:start.nodes,pact:start.pact??null}
  let shop=0,evolved=false,check=false,reroll=0,last=0,repeated=0,prev='',skips=0
  for(step=0;step<2000;step++){
   await p.waitForFunction(()=>!document.querySelector('#screen').inert)
   const s=await save(),c=await controls(),find=a=>c.find(x=>x.startsWith(a))
   const k=[s.r,s.phase,s.mp,s.pending,c.join('.')].join('/')
   repeated=prev===k?repeated+1:0;prev=k
   if(repeated>=4)throw Error('No progress')
   if(last!==s.r){
    last=s.r;report.actions.push('R'+last)
    console.log(seed,last,s.phase,s.life,s.mp,s.gold,s.draw)
   }
   if(s.history.length>report.rounds.length){
    const h=s.history.at(-1)
    assert.equal(s.history.length,report.rounds.length+1)
    report.rounds.push({r:s.history.length,win:h.win,record:hash(JSON.stringify(h)),decision:h.hand??null,life:s.life,t:h.time,mp:s.mp,gold:s.gold,hand:s.hand,stones:s.stones,army:s.army.map(a=>[a.id,a.origin,a.lv,a.job,a.abs,a.pos])})
   }
   const power=seed===1&&s.r===17?'raise':seed===3&&[15,30].includes(s.r)?'break':'hold'
   if(find('@')){
    const current=await save()
    const hand=current.handWindow
    assert.equal(current.hand,100)
    assert.equal(current.phase,'battle')
    assert.ok(hand)
    const win={r:current.r,at:hand.at,skip:hand.skip,reason:await p.locator('#handDialog h2').innerText(),
      options:c.filter(k=>k.startsWith('@')),choice:power}
    assert.ok(win.options.includes('@'+power))
    report.windows.push(win)
    console.log('window',seed,win.r,win.at,win.skip,win.choice)
    await click('@'+power)
    continue
   }
   if(c.includes('skipTalk')){
    if((route==='boundary'||(route==='direct'&&process.env.PC_EARLY!=='0'))&&s.hand===100){
     // A deterministic boundary test: click both existing UI controls before the next animation frame.
     const key=route==='boundary'?'skipToHand':'skipBattle'
     await p.evaluate(key=>{
      document.querySelector('[data-act=skipTalk]').click()
      document.querySelector('[data-act="'+key+'"]').click()
     },key)
     report.actions.push('skipTalk',key)
     skips++
    }else{
     await click('skipTalk')
     if(route==='safe'&&s.hand===100){
      // The boss wind-up lasts only 22 ticks. Do not spend those ticks polling storage.
      const pos=await p.evaluate(()=>{
       if(document.querySelector('#handDialog[open]'))return
       const b=document.querySelector('[data-act=skipToHand]')
       if(!b)return
       const box=b.getBoundingClientRect()
       const x=box.x+box.width/2,y=box.y+box.height/2
       if(document.elementFromPoint(x,y)?.closest('button')===b)return {x,y}
      })
      if(pos){
       await p.mouse.click(pos.x,pos.y)
       const after=await save()
       if(after.handWindow?.skip===true||after.phase!=='battle'){
        report.actions.push('skipToHand')
        skips++
       }
      }
     }
    }
    continue
   }
   if(c.includes('claimArtifact')){await click('claimArtifact');continue}
   if(c.includes('swapRelic:-1')){await click('swapRelic:-1');continue}
   if(find('train:')){await click(find('train:'));continue}
   if(find('evolve:')){
    const a=s.army.find(u=>u.id===s.pending)
    if(!evolved&&a&&a.lv===1){await restore('evolution');evolved=true}
    await click(a?.origin===2&&c.includes('evolve:1')?'evolve:1':find('evolve:'));continue
   }
   if(c.includes('deferStudy')){
    const dialog=await p.locator('.window:has([data-act="deferStudy"])').evaluate(win=>({
     title:win.querySelector('h2').innerText,
     rows:Array.from(win.querySelectorAll('[data-soldier]'),e=>[+e.dataset.soldier,e.querySelector(':scope > b:last-child')?.innerText])
    }))
    report.prompts.push({r:s.r,...dialog})
    console.log('study',s.r,dialog)
    await click(c.includes('snoozeStudy')?'snoozeStudy':'deferStudy');continue
   }
   if(find('response:')){await click(find('response:'));continue}
   if(find('relicPick:')){await click(find('relicPick:'));continue}
   if(s.phase==='battle'){
    if(s.r===1){await p.waitForFunction(()=>document.querySelector('#results')||document.querySelector('#handDialog'),null,{timeout:32000});continue}
    const charged=s.hand===100&&!s.handDecision
    if(charged&&route==='watch'){
     await p.waitForFunction(([slot,r])=>{
      const current=JSON.parse(localStorage.getItem(slot)).s
      return document.querySelector('#handDialog[open]')||current.phase!=='battle'||current.r!==r
     },[key,s.r],{timeout:38000})
     continue
    }
    // The hand dialog may take focus during the auto-wait for the skip button.
    const control=charged&&['safe','boundary'].includes(route)?'skipToHand':'skipBattle'
    try{
     await ui(control).click({timeout:18000})
     report.actions.push(control)
     skips++
    }catch(e){if(!(await p.locator('#handDialog[open]').isVisible())&&(await save()).phase==='battle')throw e}
    continue
   }
   if(s.phase==='end'){
    await restore('end')
    await click('next')
    report.final={r:s.r,life:s.life,history:s.history.length,stones:s.stones,clear:s.r===(mode==='normal'?60:30)&&s.history.at(-1).win,skips}
    break
   }
   if(s.phase==='result'){
    if(s.r===1)await restore('result')
    await click('next')
    continue
   }
   if(find('takeDice:')){
    if(c.includes('takeDice:-1')&&find('shake:')&&s.r!==reroll){await click(find('shake:'));reroll=s.r}
    else await click(find('takeDice:'))
    continue
   }
   if(s.offer){
    if(c.includes('join:0')){await click('join:0');continue}
    if(find('pickFeed:')){await click(find('pickFeed:'));continue}
    const u=s.army.slice().sort((a,b)=>(a.lv===3)-(b.lv===3)||((b.origin===s.offer[0].origin)-(a.origin===s.offer[0].origin))||a.abs-b.abs)[0]
    const src=await p.locator('[data-pick="0"]').filter({visible:true}).first().boundingBox()
    const dst=await p.locator('#party>[data-soldier="'+u.id+'"]').boundingBox()
    await p.mouse.move(src.x+src.width/2,src.y+src.height/2);await p.mouse.down()
    await p.mouse.move(dst.x+dst.width/2,dst.y+dst.height/2,{steps:8});await p.mouse.up()
    report.actions.push('drag:'+u.id)
    continue
   }
   if(s.mp>0){await press('m');continue}
   if(shop!==s.r&&s.gold>=6){
    shop=s.r;await press('s')
    const list=await controls(),first=list.find(k=>k.startsWith('equip:'))
    if(first){await click(first);assert.ok((await save()).gold<s.gold)}
    await press('Escape');continue
   }
   if(!check&&s.r===2){await restore('prep');check=true}
   if(s.hand===100)report.charged.push(s.r)
   report.attempts.push({r:s.r,state:hash(JSON.stringify(s)),
    ready:s.army.filter(u=>M.ready(s,u)).map(u=>[u.id,M.stepName(u),u.title,u.practice]),
    door:await p.locator('#studyDoor').isVisible()})
   await press('f')
  }
  assert.ok(report.final)
  assert.deepEqual(report.errors,[])
  writeFileSync(out+'/'+seed+'.json',JSON.stringify(report)+'\n')
  console.log(seed,report.final,report.actions.length)
 }catch(e){
  console.log(seed,step,e.message.slice(0,600),report.actions.slice(-15),await controls(),(await p.locator('body').innerText()).slice(-430))
  await p.screenshot({path:out+'/trouble-'+seed+'.png'})
  process.exitCode=1
 }finally{await p.close()}
}
try{await Promise.all((seeds.length?seeds.map(Number):[1,3]).map(run))}finally{await chrome.close()}
