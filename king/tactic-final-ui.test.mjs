// Same earned 60W army through both real browser paths; no state writes after loading.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {simulate} from './simulate.mjs'
import {deployment} from './deployment.mjs'
let s
if(process.env.TACTIC_STATE)s=JSON.parse(readFileSync(process.env.TACTIC_STATE,'utf8'))
else simulate(7004,'even',8,run=>{if(run.r===60)s=structuredClone(run)},'normal',false,0,0)
assert.equal(s.r,60)
const d=deployment(s)
assert(d.suggestion)
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
const key='demon-lord-099-preview'
try{
 const p=await br.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const html=readFileSync('play-preview.html','utf8')
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.addInitScript(()=>{
  const proto=AudioContext.prototype, orig=proto.createOscillator
  window.audioStarts=0
  proto.createOscillator=function(){
   const osc=orig.call(this),start=osc.start.bind(osc)
   osc.start=(...args)=>{window.audioStarts++;return start(...args)}
   return osc
  }
 })
 await p.goto('http://localhost:3150/')
 for(const use of [false,true]){
  await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:true,speed:2,sound:true,music:0,sfx:78}})),{key,s})
  await p.reload()
  if(use){
   await p.click('[data-act=tactic]')
   await p.click('[data-act="tacticMove:'+d.suggestion.id+':'+d.suggestion.to+'"]')
  }
  await p.evaluate(()=>{
   const before=window.audioStarts
   const obs=new MutationObserver(()=>{
    if(document.querySelector('.bossShock[data-fx]')&&window.impactAudio==null)window.impactAudio=window.audioStarts-before
   })
   obs.observe(document.querySelector('#field'),{subtree:true,childList:true})
  })
  await p.click('#go')
  if(await p.isVisible('[data-act=deferStudy]'))await p.click('[data-act=deferStudy]')
  await p.click('[data-act=skipTalk]')
  await p.waitForFunction(()=>window.impactAudio!=null)
  assert.ok(await p.evaluate(()=>window.impactAudio)>0)
  await p.click('[data-act=skipBattle]')
  await p.waitForSelector('#results')
  const h=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).s.history.at(-1),key)
  assert.equal(h.win,use)
  console.log(JSON.stringify({move:use,win:h.win,opening:h.openingReport,seal:h.sealReport,dead:h.stats.filter(x=>!x.side&&x.down).length,audioStarts:await p.evaluate(()=>window.impactAudio)}))
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/60-'+(use?'recommended':'original')+'.png'})
 }
 assert.deepEqual(errors,[])
}finally{await br.close()}
