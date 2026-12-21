import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {dress} from './roster.mjs'
import {deployment} from './deployment.mjs'
import {batchDecision} from './quick-training.mjs'
import {drawCost} from './gate.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
const html=readFileSync(process.argv[2]||'play-preview.html','utf8')
const key='demon-lord-099-preview'
const errors=[]
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
const fixture=wave=>{
 const s=R.fresh(911,undefined,0,'normal');s.r=wave;R.stage(s)
 s.army=[23,13,22,12,21,11,20,10].map((pos,i)=>dress({...s.army[i%4],id:i+1,pos,abs:12},2))
 return s
}
async function pageFor(width,height){
 const p=await br.newPage({viewport:{width,height}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 return p
}
const load=async(p,s)=>{await p.evaluate(({s,key})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:false,speed:3,sound:false}})),{s,key});await p.reload()}
const state=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).s,key)
const shot=async(p,n)=>{if(shots)await p.screenshot({path:shots+'/'+n+'.png'})}
const action=(p,name)=>p.locator('[data-act="'+name+'"]').click()
function batchFixture(kind){
 for(let seed=1;seed<3000;seed++){
  const s=R.fresh(seed,undefined,0,'normal');s.r=11;R.stage(s);s.mp=40;s.quick=s.army[0].id;s.army.forEach(a=>a.mark=0)
  const expected=structuredClone(s);let feeds=0,draws=0
  for(;draws<3&&R.idle(expected)&&expected.gate!==3&&expected.gate!==5&&expected.mp>=drawCost(expected);){
   R.draw(expected);draws++
   if(expected.lastItem!=null)break
   if(!expected.offer)continue
   if(batchDecision(expected,s.quick))break
   R.feed(expected,s.quick,expected.offer[0].id,false);feeds++
   if(expected.offer)break
  }
  if(kind==='three'&&draws===3&&feeds>=1&&!expected.offer&&!expected.lastItem||
     kind==='twin'&&draws===1&&feeds===1&&expected.offer?.[0].id===-11||
     kind==='stop'&&draws===1&&feeds===0&&expected.offer?.[0].g>=1)
   return {s,expected,draws,feeds}
 }
 throw Error('no fixture '+kind)
}
try{
 for(const [w,h] of [[1600,900],[1280,720]]){
  const p=await pageFor(w,h)
  try{
   await load(p,R.fresh(911))
   assert.match(await p.locator('#hint').innerText(),/마계의 문/)
   await p.locator('#settings').click()
   assert.match(await p.locator('.window').innerText(),/초반 조작 안내 켜짐/)
   await action(p,'tips')
   await p.locator('.window .close').click()
   assert.equal(await p.locator('#hint').innerText(),'')
   for(const wave of [40,60]){
    const s=fixture(wave),d=deployment(s),rec=d.suggestion
    await load(p,s)
    assert.match(await p.locator('#bondGoal').innerText(),/전술/)
    const before=await state(p)
    await action(p,'tactic')
    assert.deepEqual((await state(p)).army,before.army)
    const modal=p.locator('.window')
    assert.match(await modal.innerText(),/추천 배치/)
    await shot(p,'tactic-'+w+'-'+wave)
    await action(p,'tacticMove:'+rec.id+':'+rec.to)
    const after=await state(p)
    assert.equal(after.army.find(u=>u.id===rec.id).pos,rec.to)
    assert.equal(await p.locator('.openingRisk').count(),rec.after.plan.ids.length)
    assert.equal(await p.locator('.risk:not(.openingRisk)').count(),rec.after.sealed.length)
    await p.locator('#go').click()
    if(await p.locator('[data-act=deferStudy]').isVisible())await action(p,'deferStudy')
    await action(p,'skipTalk')
    await p.locator('[data-act=skipBattle]').waitFor()
    await action(p,'skipBattle')
    await p.locator('#results').waitFor()
    console.log('tactic',w,wave,'first',d.current.plan.ids.length,'→',rec.after.plan.ids.length,'seal',d.current.sealed.length,'→',rec.after.sealed.length,'result',(await state(p)).history.at(-1).win)
   }
   for(const kind of ['three','twin','stop']){
    const {s,expected,draws,feeds}=batchFixture(kind)
    await load(p,s)
    await action(p,'automation')
    await action(p,'batchStart')
    await p.waitForFunction(()=>!document.querySelector('#automation').textContent.includes('중지'),{},{timeout:12000})
    const got=await state(p)
    assert.equal(got.draw-s.draw,draws)
    assert.equal(got.mp,expected.mp)
    assert.deepEqual(got.army,expected.army)
    assert.deepEqual(got.offer,expected.offer)
    if(kind==='twin')assert.equal(got.offer[0].id,-11)
    console.log('batch',w,kind,'seed',s.seed,'paid',draws,'fed',feeds,'MP',s.mp-got.mp)
    await shot(p,'batch-'+w+'-'+kind)
   }
   // Escape while waiting for first paid draw: no cost or hidden consumption.
   const {s}=batchFixture('three')
   await load(p,s)
   await action(p,'automation')
   await p.evaluate(()=>{document.querySelector('[data-act=batchStart]').click();document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))})
   await p.waitForTimeout(400)
   assert.equal((await state(p)).draw,s.draw)
  }finally{await p.close()}
 }
 assert.deepEqual(errors,[])
 console.log('console errors',errors.length)
}finally{await br.close()}
