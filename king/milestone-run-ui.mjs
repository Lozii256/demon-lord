// A complete browser-only decision loop. Only the initial seeded save is installed;
// later reads observe localStorage; all actions go through the real UI.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {plan,path,pickReward} from './simulate.mjs'
import {drawCost} from './gate.mjs'
import {eligible} from './mastery.mjs'
const [mode='easy',seed='7001']=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
const key='demon-lord-099-preview'
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.setDefaultTimeout(20000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const html=readFileSync('play-preview.html','utf8')
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 const initial=R.fresh(+seed,undefined,0,mode)
 await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:false,speed:3,sound:false,auto:false,tips:true}})),{key,s:initial})
 await p.reload()
 const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).s,key)
 const present=sel=>p.locator(sel).first().isVisible()
 const click=async sel=>{
  const el=p.locator(sel).first()
  await el.waitFor({state:'visible'})
  assert(!await el.isDisabled(), 'disabled '+sel)
  await el.evaluate(b=>b.click())
 }
 const act=name=>click('[data-act="'+name+'"]')
 const wait=()=>p.waitForFunction(()=>!document.querySelector('#screen').inert)
 let loops=0, swaps=0, draws=0, feeds=0, battles=0,wins=0
 while(loops++<2500){
  await wait()
  const s=await read()
  if(await present('[data-act=claimArtifact]')){await act('claimArtifact');continue}
  if(s.pending){
   const a=R.get(s,s.pending)
   const sel='[data-act="evolve:'+path(s,a,'even')+'"]'
   if(await present(sel)){await click(sel);continue}
   // Specialization's visible options also use evolve.
   if(await present('.window [data-act^="evolve:"]')){await click('.window [data-act^="evolve:"]');continue}
   throw Error('pending '+s.r+' '+a.title+' '+await p.locator('.window').innerText().catch(()=>'-'))
  }
  if(s.phase==='battle'){
   await p.locator('[data-act=skipBattle]').waitFor()
   await act('skipBattle');await p.locator('#results').waitFor();continue
  }
  if(s.phase==='result'||s.phase==='end'){
   if(s.history.length>battles){
    battles=s.history.length;wins+=Number(s.history.at(-1).win)
    console.log(JSON.stringify({wave:s.r,won:s.history.at(-1).win,life:s.life,draw:s.draw,stars:s.army.map(a=>a.lv),grades:s.army.map(a=>a.g),time:s.history.at(-1).time}))
   }
   if(s.history.at(-1)?.draft){if(!await present('[data-act^="relicPick:"]'))await act('next');await act('relicPick:'+pickReward(s,'even'));continue}
   if(s.history.at(-1)?.story){if(!await present('[data-act^="response:"]'))await act('next');await act('response:0');continue}
   if(s.phase==='end'){await act('next');if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/full-'+mode+'-'+seed+'.png'});break}
   await act('next');continue
  }
  if(s.offer){
   const a=s.offer[0]
   if(R.free(s)){await act('join:0');continue}
   const target=plan(s,'even').target
   if(!target){await act('pass');continue}
   // Candidate clicks use the same immediate body-feed action as human UI;
   // grades 3/4 and protected choices require the in-game confirmation.
   await act('pickFeed:'+target.id+':'+a.id)
   if(await present('[data-act="train:'+target.id+':'+a.id+'"]'))await act('train:'+target.id+':'+a.id)
   feeds++
   continue
  }
  if(s.mp>=drawCost(s)&&(R.free(s)||s.army.some(eligible))){
   if(s.gate===3)await act('safe');else await click('.gate')
   await wait();draws++;continue
  }
  // Open the real board, optional boss tactical recommendation, then auto battle.
  if(await present('#bondGoal [data-act=tactic]')) {
   await act('tactic')
   if(await present('[data-act^="tacticMove:"]'))await click('[data-act^="tacticMove:"]')
   else await click('.window .close')
  }
  await click('#go')
  if(await present('[data-act=deferStudy]'))await act('deferStudy')
  if(await present('[data-act=skipTalk]'))await act('skipTalk')
 }
 const s=await read()
 assert.equal(s.phase,'end')
 console.log(JSON.stringify({mode,seed:+seed,battles,wins,draws:s.draw,feeds,clear:s.r===R.limit(s)&&s.history.at(-1).win,life:s.life,errors}))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
