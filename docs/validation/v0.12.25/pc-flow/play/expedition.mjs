import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {SAVE_KEY as key} from '../../../../../king/save-store.mjs'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const [html,out,...seeds]=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const hash=v=>createHash('sha256').update(v).digest('hex')
const chrome=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const digest=hash(readFileSync(html)),progress=process.env.PC_PROGRESS==='1',observed=!progress&&process.env.PC_OBSERVE==='1'
async function run(seed){
 const viewport=seed===1?{width:1600,height:900}:{width:1280,height:720}
 const p=await chrome.newPage({locale:'ko-KR',viewport})
 p.setDefaultTimeout(6500)
 const report={seed,viewport,sha256:digest,chromium:chrome.version(),errors:[],actions:[],rounds:[],checks:[]}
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
  // Fix only the game's 32-bit seed. The separate PC_PROGRESS fixture below also credits test stones.
  await p.addInitScript(v=>{
   const random=crypto.getRandomValues.bind(crypto)
   crypto.getRandomValues=b=>b instanceof Uint32Array&&b.length===1?(b[0]=v,b):random(b)
  },seed)
  await p.goto(pathToFileURL(html).href,{waitUntil:'domcontentloaded',timeout:20000})
  await click('difficulty');await click('chooseMode:1');await click('fresh:0:1')
  await click('#settings');await click('effects');await click('speed');await click('speed');await click('sound');await press('Escape')
  const start=await save()
  assert.deepEqual([start.seed,start.r,start.mode,start.mp,start.life,start.nodes,start.pact??null],[seed,1,'normal',5,3,[],null])
  report.start={seed: start.seed,mode:start.mode,nodes:start.nodes,pact:start.pact??null}
  if(progress){
   assert.equal(seed,3)
   assert.equal(start.stones,0)
   // This isolated localStorage belongs to a brand new Playwright browser context.
   await p.evaluate(k=>{
    const copy=JSON.parse(localStorage.getItem(k))
    copy.s.stones=28
    localStorage.setItem(k,JSON.stringify(copy))
   },key)
   await p.reload({waitUntil:'domcontentloaded',timeout:20000})
   await p.locator('#go').waitFor({state:'visible'})
   assert.deepEqual(await save(),{...start,stones:28,handWave:1})
   await press('n')
   const balances=[28]
   for(let i=0;i<4;i++){
    await click('inspectNode:'+i);await click('learn:'+i);balances.push((await save()).stones)
   }
   await click('nodeTab:1');await click('pickPact:6')
   for(let i=34;i<38;i++){await click('learn:'+i);balances.push((await save()).stones)}
   assert.deepEqual(balances,[28,27,25,22,17,16,13,8,0])
   await press('Escape')
   await p.locator('dialog[open]').waitFor({state:'hidden'})
   await restore('progress')
   const trained=await save()
   assert.deepEqual(trained.nodes,['training1','training2','training3','training4','undying-1','undying-2','undying-3','undying-4'])
   assert.equal(trained.pact,'undying')
   report.progress={testStones:28,balances,nodes:trained.nodes,pact:trained.pact}
   console.log('test credit, purchases and recovery',report.progress)
  }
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
    report.rounds.push({r:s.history.length,win:h.win,life:s.life,t:h.time,mp:s.mp,gold:s.gold,hand:s.hand,stones:s.stones,army:s.army.map(a=>[a.id,a.origin,a.lv,a.job,a.abs,a.pos])})
   }
   // Replay the recorded expenditure policy even if the 3x playback reaches a
   // crisis before the user's skip. Premature prompts can otherwise spend the
   // power on a wave the unassisted party would already have won.
   const power=seed===1&&s.r===17?'@raise':seed===3&&[15,30].includes(s.r)?'@break':null
   if(find('@')){
    const immediate=seed===3?['@break','@raise']:['@raise','@break']
    await click(observed?(immediate.find(x=>c.includes(x))??'@hold'):(power??'@hold'))
    continue
   }
   if(c.includes('skipTalk')){await click('skipTalk');continue}
   if(c.includes('claimArtifact')){await click('claimArtifact');continue}
   if(c.includes('swapRelic:-1')){await click('swapRelic:-1');continue}
   if(find('train:')){await click(find('train:'));continue}
   if(find('evolve:')){
    const a=s.army.find(u=>u.id===s.pending)
    if(!evolved&&a&&a.lv===1){await restore('evolution');evolved=true}
    await click(a?.origin===2&&c.includes('evolve:1')?'evolve:1':find('evolve:'));continue
   }
   if(c.includes('deferStudy')){await click('deferStudy');continue}
   if(find('response:')){await click(find('response:'));continue}
   if(find('relicPick:')){await click(find('relicPick:'));continue}
   if(s.phase==='battle'){
    if(s.r===1){await p.waitForFunction(()=>document.querySelector('#results')||document.querySelector('#handDialog'),null,{timeout:32000});continue}
    if(!observed&&s.hand===100&&!s.handDecision&&s.r%5===0){
     await p.locator('#handDialog[open]').waitFor({timeout:20000});continue
    }
    // At 3x speed the crisis dialog can open between observing the scene and pressing skip.
    try{await ui('skipBattle').click({timeout:2000});report.actions.push('skipBattle');skips++}
    catch(e){if(!(await p.locator('#handDialog[open]').isVisible())&&(await save()).phase==='battle')throw e}
    continue
   }
   if(s.phase==='end'){
    await restore('end')
    await click('next')
    report.final={r:s.r,life:s.life,history:s.history.length,stones:s.stones,clear:s.r===60&&s.history.at(-1).win,skips}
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
try{await Promise.all((progress?[3]:seeds.length?seeds.map(Number):[1,3]).map(run))}finally{await chrome.close()}
