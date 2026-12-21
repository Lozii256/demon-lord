import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {dress} from './roster.mjs'
import {formation,damageFactor} from '../battle.mjs'
import {SAVE_KEY} from './save-store.mjs'
import {stageBattle} from './motion.mjs'
const html=readFileSync(new URL('../dist/Demon-Lord-v'+JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version+'.html',import.meta.url),'utf8')
const out=process.env.SHOTS||'docs/validation/v'+JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const errors=[], metrics={}
const page=await browser.newPage({viewport:{width:1600,height:900}})
page.on('pageerror',e=>errors.push('page: '+e.message))
page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())})
page.setDefaultTimeout(60000)
await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
await page.goto('http://localhost:3150/',{waitUntil:'domcontentloaded',timeout:180000})
console.log('initial loaded')
const fresh=(seed=1,mode='easy')=>{
 const s=Object.assign(R.fresh(seed,undefined,0,mode),{diceMode:true,hand:0,mp:5,gold:5})
 R.frontline(s)
 return s
}
async function load(s,key=SAVE_KEY){
 await page.evaluate(([key,s])=>{
   localStorage.clear()
   localStorage.setItem(key,JSON.stringify({s,opt:{fx:true,sound:false,speed:1,auto:false,tips:true}}))
 },[key,s])
 await page.reload({waitUntil:'domcontentloaded',timeout:180000})
 await page.locator('#field .actor').first().waitFor({state:'visible',timeout:180000})
 console.log('fixture loaded',s.r)
 await page.locator('#go').waitFor({state:'visible'})
}
async function play(s){
 await load(s)
 await page.evaluate(()=>{
   const arena=document.querySelector('#field')
   window.floatAudit=[]
   const measure=node=>{
     const r=node.getBoundingClientRect(), field=arena.getBoundingClientRect()
     return {text:node.textContent,visible:r.width>0&&r.height>0&&r.top>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.top>=field.top-.5&&r.left>=field.left-.5&&r.right<=field.right+.5&&r.bottom<=field.bottom+.5,
       top:r.top,rect:[r.x,r.y,r.width,r.height]}
   }
   new MutationObserver(records=>{
    for(const rec of records)for(const node of rec.addedNodes)if(node.nodeType===1&&node.matches('.float.runningNumber')){
      window.floatAudit.push(measure(node))
    }
   }).observe(arena,{childList:true})
 })
 await page.locator('#go').click()
 if(s.r%5===0)await page.locator('[data-act=skipTalk]').click()
}
async function shot(name){await page.screenshot({path:out+'/'+name+'.png'})}
async function end(){
 await page.waitForFunction(()=>!document.querySelector('#screen').classList.contains('playing'),{},{timeout:120000})
 return page.evaluate(()=>window.floatAudit)
}
try {
 assert.ok((await page.title()).includes('v'+JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version))
 // Actual battle replay, using an explicit two-enemy fixture (not a claim of natural wave composition).
 const pursuit=fresh()
 pursuit.enemy=[{...pursuit.enemy[0],id:100,k:6,pos:26,pressure:[7,22],title:'왕국 창병'},
  {...pursuit.enemy[0],id:101,k:1,pos:28,pressure:[100,75],title:'궁수'}]
 const recorded=R.start(structuredClone(pursuit),true)
 assert.ok(recorded.events.some(e=>e.kind==='사망'&&e.b===100))
 const firstAttack=recorded.events.find(e=>e.kind==='공격'&&[1,4].includes(e.a)&&e.b===101)
 assert.ok(firstAttack)
 await play(pursuit)
 await page.waitForFunction(()=>{
  const actor=document.querySelector('#field .actor[data-id="1"]'), enemy=document.querySelector('#field .actor[data-id="101"]'), dead=document.querySelector('#field .actor[data-id="100"]')
  return actor&&enemy&&(dead?.hidden||!dead)&&parseFloat(actor.style.left)>60&&Math.abs(parseFloat(enemy.style.left)-parseFloat(actor.style.left))<12
 })
 await shot('02-melee-pursuit')
 metrics.pursuit={firstAttackTick:firstAttack.t,meleeDeathTick:recorded.events.find(e=>e.kind==='사망'&&e.b===100).t,actors:await page.locator('#field .actor').evaluateAll(nodes=>nodes.map(a=>({id:a.dataset.id,left:a.style.left,top:a.style.top,hidden:a.hidden})))}
 metrics.pursuitFloats=await end()

 // Deterministic normal-wave fixture with both damage and healing. Find a real
 // overlapping healing/damage tick before playing it through without skipping.
 let healthFixture, healingTick
 for(let r=1;r<=19&&!healthFixture;r++){
  const s=fresh(1,'normal')
  if(r>1){s.r=r-1;s.phase='result';R.next(s)}
  R.frontline(s);s.hand=0
  const c=R.start(structuredClone(s),true)
  const h=c.events.find(e=>['회복','흡수'].includes(e.kind)&&e.value>0&&c.events.some(d=>d.kind==='피해'&&d.value>0&&Math.abs(e.t-d.t)<5))
  if(h){healthFixture=s;healingTick=h.t}
 }
 assert.ok(healthFixture,'healing fixture')
 await play(healthFixture)
 await page.waitForFunction(()=>document.querySelector('#field .float.runningNumber.mend')&&document.querySelector('#field .float.runningNumber:not(.mend)'))
 await shot('01-damage-heal')
 metrics.healthFixture={r:healthFixture.r,seed:healthFixture.seed,healingTick}
 const floats=await end()
 metrics.floats={generated:floats.length,visible:floats.filter(f=>f.visible).length,numberOnly:floats.filter(f=>/^[+−-]\d+$/.test(f.text)).length,invisible:floats.filter(f=>!f.visible)}
 assert.ok(floats.length>0)
 assert.equal(metrics.floats.visible,floats.length)
 assert.equal(metrics.floats.numberOnly,floats.length)

 // Real boss crisis, enter live at 1× and choose the interrupt.
 const boss=fresh(1,'normal')
 boss.r=9;boss.phase='result';R.next(boss);R.frontline(boss);boss.hand=100
 const crisis=R.start(structuredClone(boss),true).crisis
 assert.ok(crisis?.casting)
 await play(boss)
 await page.locator('#handDialog[open]').waitFor()
 assert.match(await page.locator('#handDialog').innerText(),/시전 차단/)
 await page.locator('[data-power=break]').click()
 await page.locator('.handImpact[data-cue=break] .handSigil').waitFor()
 await page.waitForTimeout(190)
 metrics.hand=await page.locator('.handSigil').evaluate(node=>({fill:node.getAttribute('fill'),background:getComputedStyle(node).backgroundColor,opacity:getComputedStyle(node).opacity,box:node.getBoundingClientRect().toJSON()}))
 await shot('03-hand-shatter')
 assert.equal(metrics.hand.fill,'none')
 await page.locator('.handImpact').waitFor({state:'detached'})
 await page.locator('[data-act=skipBattle]').click()
 // The preparation hover and battle engine use the same attack and damage values.
 const roles=fresh(29,'normal')
 for(const i of [2,3])roles.army[i]=dress({...roles.army[i],abs:12},1)
 await load(roles)
 metrics.attackRoles=[]
 for(const id of [3,4]){
   const unit=formation(roles).find(u=>!u.side&&u.id===id)
   await page.locator('#party button[data-soldier="'+id+'"]').first().hover()
   const hover=page.locator('#hoverStats')
   await page.waitForFunction(id=>document.querySelector('#hoverStats')?.dataset.unit===String(id),id)
   const info=await hover.innerText()
   assert.ok(info.replace(/\s/g,'').includes('공격'+unit.atk),info)
   assert.equal(info.includes('공격 피해'),id===3)
   if(id===3){
     for(const [label,kind] of [['평타','평타'],['기술·기타','저주'],['발동·지속','중독']]){
       assert.ok(info.replace(/\s/g,'').includes(label+'×'+damageFactor(unit,kind)),info)
     }
     assert.doesNotMatch(info,/×0\.34/)
   }
   metrics.attackRoles.push({id,info})
 }
 // Actual storage reload, old slot still present, new key copied by normal UI save.
 const legacy=fresh(27)
 await load(legacy,'demon-lord-demo-dice-v2')
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.s?.seed===27,SAVE_KEY)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('demon-lord-demo-dice-v2')).s.seed),27)
 await page.reload({waitUntil:'domcontentloaded',timeout:180000})
 await page.locator('#field .actor').first().waitFor({state:'visible',timeout:180000})
 assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).s.seed,SAVE_KEY),27)
 metrics.migration=true
 metrics.errors=errors
 assert.deepEqual(errors,[])
} finally {
 metrics.errors=errors
 writeFileSync(out+'/playwright.json',JSON.stringify(metrics,null,2))
 console.log(JSON.stringify(metrics,null,2))
 await browser.close()
}

// 전직 선택과 저장 복귀는 독립 브라우저에서 검증한다.
await import('../tools/priest-promotion-playwright.mjs')
