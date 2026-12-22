import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {SAVE_KEY as key} from '../../king/save-store.mjs'
import * as R from '../../king/run.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [html,out,...seeds]=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const hash=v=>createHash('sha256').update(v).digest('hex')
const chrome=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const digest=hash(readFileSync(html))
async function run(seed){
 const viewport=seed===11?{width:1600,height:900}:{width:1280,height:720}
 const p=await chrome.newPage({locale:'ko-KR',viewport})
 p.setDefaultTimeout(6500)
 const report={seed,viewport,sha256:digest,chromium:chrome.version(),errors:[],actions:[],rounds:[],checks:[]}
 p.on('console',e=>{if(['error','warning'].includes(e.type()))report.errors.push(e.text().slice(0,350))})
 p.on('pageerror',e=>report.errors.push(e.message))
 const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const controls=()=>p.evaluate(()=>Array.from(document.querySelectorAll('button,[data-act],[data-power]')).filter(e=>e.checkVisibility()&&!e.closest('[inert]')&&!e.disabled&&e.offsetWidth&&e.offsetHeight)
   .map(e=>e.dataset.act||(e.dataset.power?'@'+e.dataset.power:'#'+e.id)))
 const ui=k=>p.locator(k.startsWith('@')?'[data-power="'+k.slice(1)+'"]':k.startsWith('#')||k.startsWith('.')?k:'[data-act="'+k+'"]').filter({visible:true}).first()
 const click=async k=>{await ui(k).evaluate(n=>n.click()); report.actions.push(k)}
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

  await click('#settings');await click('effects');await click('speed');await click('speed');await click('sound');await press('Escape')
  const start=await save()
  assert.deepEqual([start.seed,start.r,start.mode,start.mp,start.life,start.nodes,start.pact??null],[seed,1,'easy',5,3,[],null])
  report.start={seed: start.seed,mode:start.mode,nodes:start.nodes,pact:start.pact??null}
  let shop=0,evolved=false,check=false,last=0,repeated=0,prev='',skips=0
  for(step=0;step<2000;step++){
   await p.waitForFunction(()=>!document.querySelector('#screen').inert)
   const s=await save(),c=await controls(),find=a=>c.find(x=>x.startsWith(a))
   const k=[s.r,s.phase,s.mp,s.pending,c.join('.')].join('/')
   repeated=prev===k?repeated+1:0;prev=k
   if(repeated>=4)throw Error('No progress')
   if(last!==s.r){
    if([21].includes(s.r)&&s.phase==="prep")await restore("region")
    last=s.r;report.actions.push('R'+last)
    console.log(seed,last,s.phase,s.life,s.mp,s.gold,s.hand,s.handUnlocked,s.stones)
    writeFileSync(out+'/save.json',JSON.stringify(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)))
    writeFileSync(out+'/checkpoint.json',JSON.stringify(report))
   }
   if(s.history.length>report.rounds.length){
    const h=s.history.at(-1)
    assert.equal(s.history.length,report.rounds.length+1)
    report.rounds.push({r:s.history.length,win:h.win,life:s.life,t:h.time,mp:s.mp,gold:s.gold,hand:s.hand,used:h.hand,study:s.handResearch,stones:s.stones,army:s.army.map(a=>[a.id,a.origin,a.lv,a.job,a.abs,a.pos])})
   }
   // Replay the recorded expenditure policy even if the 3x playback reaches a
   // crisis before the user's skip. Premature prompts can otherwise spend the
   // power on a wave the unassisted party would already have won.
   const power=({10:'@break',20:'@break',30:'@rage'})[s.r]
   if(find('@')){
    await p.screenshot({path:out+'/hand'+s.r+'.png'})
    await click(power??(c.includes('@raise')?'@raise':'@hold'))
    continue
   }
   if(c.includes('skipTalk')){await click('skipTalk');continue}
   if(c.includes('claimArtifact')){await click('claimArtifact');continue}
   if(c.includes('swapRelic:-1')){await click('swapRelic:-1');continue}
   if(find('train:')){await click(find('train:'));continue}
   if(find('evolve:')){
    const a=s.army.find(u=>u.id===s.pending)

    await click(a?.origin===2&&c.includes('evolve:1')?'evolve:1':find('evolve:'));continue
   }
   if(c.includes('deferStudy')){await click('deferStudy');continue}
    if(s.r===21&&s.phase==='prep'&&!s.pending&&!s.offer&&s.handUnlocked&&s.stones>=10){
      await click('#stoneBank');await click('nodeTab:2');await click('learn:49');await click('equipStudy:1')
      await p.screenshot({path:out+'/equip.png'})
      await click('closeNodes')
      const n=await save()
      assert.equal(n.handResearch,'fury')
      report.equip=[n.r,n.stones,n.handResearch]
      await restore('study')
      continue
    }
   if(find('response:')){await click(find('response:'));continue}
   if(find('relicPick:')){await click(find('relicPick:'));continue}
   if(s.phase==='battle'){
    if(s.r===1){await p.waitForFunction(()=>document.querySelector('#results')||document.querySelector('#handDialog'),null,{timeout:32000});continue}
    if(power&&s.hand===100&&!s.handDecision){
     if(c.includes('skipToHand'))await click('skipToHand')
     await p.waitForFunction(()=>document.querySelector('#handDialog[open]')||document.querySelector('#results'),null,{timeout:20000});continue
    }
    // At 3x speed the crisis dialog can open between observing the scene and pressing skip.
    try{await ui('skipBattle').evaluate(n=>n.click(),null,{timeout:2000});report.actions.push('skipBattle');skips++}
    catch(e){if(!(await p.locator('#handDialog[open]').isVisible())&&(await save()).phase==='battle')throw e}
    continue
   }
   if(s.phase==='end'){
    await p.screenshot({path:out+'/end.png'});await restore('end')
    await click('next')
    report.final={r:s.r,life:s.life,history:s.history.length,stones:s.stones,clear:s.r===30&&s.history.at(-1).win,skips}
    break
   }
   if(s.phase==='result'){

    await click('next')
    continue
   }
   if(find('takeDice:')){
    await click(find('takeDice:'))
    continue
   }
   if(s.offer){
    if(c.includes('join:0')){await click('join:0');continue}
    const u=s.army.filter(a=>R.estimate(s,a.id,s.offer[0].id,false)).sort((a,b)=>(a.lv===3)-(b.lv===3)||((b.origin===s.offer[0].origin)-(a.origin===s.offer[0].origin))||b.lv-a.lv||b.abs-a.abs)[0]
    const row=find('pickFeed:'+u.id+':')
    if(row){await click(row);continue}
    const src=await p.locator('[data-pick="0"]').filter({visible:true}).first().boundingBox()
    const dst=await p.locator('#party>[data-soldier="'+u.id+'"]').boundingBox()
    await p.mouse.move(src.x+src.width/2,src.y+src.height/2);await p.mouse.down()
    await p.mouse.move(dst.x+dst.width/2,dst.y+dst.height/2,{steps:3});await p.mouse.up()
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

   await press('f')
  }
  assert.ok(report.final)
  assert.deepEqual(report.errors,[])
  writeFileSync(out+'/'+seed+'.json',JSON.stringify(report)+'\n')
  console.log(seed,report.final,report.actions.length)
 }catch(e){
  writeFileSync(out+'/partial.json',JSON.stringify(report))
  console.log(seed,step,e.message.slice(0,600),report.actions.slice(-15),await controls(),(await p.locator('body').innerText()).slice(-430))
  await p.screenshot({path:out+'/trouble-'+seed+'.png'})
  process.exitCode=1
 }finally{await p.close()}
}
try{await Promise.all((seeds.length?seeds.map(Number):[110]).map(run))}finally{await chrome.close()}
