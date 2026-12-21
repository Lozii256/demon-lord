import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as D from './dice.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
const html=readFileSync('play.html','utf8'),key='demon-lord-098-dice-v2'
try{
for(const width of [1280,1600]){
 const p=await br.newPage({viewport:{width,height:width*9/16}})
 p.setDefaultTimeout(60000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,160))})
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://localhost:3150/')
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
 const click=a=>p.locator(a).first().click()
 let s
 for(let i=1;;i++){
 s=Object.assign(R.fresh(i,null,0,'normal'),{diceMode:true,mp:5,gold:25,artifacts:['finger','palm']})
 if(!D.shopRelic(s)||s.artifacts.includes(D.shopRelic(s)))continue
 const t=structuredClone(s);D.begin(t);D.reroll(t,width===1280?6:0)
 if(D.evaluate(t).choices[0]<5)break
 }
 await p.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({s,opt:{fx:innerWidth===1600,speed:3,sound:false}})),{key,s})
 await p.reload()
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+width+name+'.png'})}
 await shot('dice')
 await click('#shop');await click('[data-act="buyDice"]')
 assert.ok((await state()).gold<25)
 await p.keyboard.press('Escape')
 if(width===1600){await p.keyboard.down('Space');await p.waitForTimeout(820);await p.keyboard.up('Space');await p.keyboard.press('Space')}else await click('.gate');await p.waitForSelector('[data-act="shake:0"]')
 await p.reload();await shot('choice')
 await click('[data-act="shake:'+(width===1280?6:0)+'"]')
 await p.waitForFunction(()=>!document.querySelector("#screen").inert)
 if(await p.locator('[data-act^="takeDice:"]').count())await click('[data-act^="takeDice:"]')
 await shot('offer')
 await click('[data-act="join:0"]')
 assert.equal((await state()).mp,width===1280?3:4)
 await click('#go');await click('[data-act="skipBattle"]')
 await p.waitForTimeout(850)
 console.log(width,(await state()).phase,errors)
 assert.equal((await state()).phase,'result')
 const load=async data=>{
  await p.evaluate(({key,data})=>localStorage.setItem(key,JSON.stringify({s:data,opt:{fx:false,sound:false}})),{key,data})
  await p.reload()
 }
 const full=Object.assign(R.fresh(606,null,0,'normal'),{diceMode:true,mp:5,gold:10,artifacts:['pair','mercy','echo','split','reverse']})
 D.receive(full,'fate');await load(full);await p.reload()
 await click('[data-act="swapRelic:0"]')
 assert.equal((await state()).artifacts[0],'fate')
 await click('.gate');await click('[data-act="chooseFate"]')
 await click('[data-act="fateIndex:0"]');await click('[data-act="setFate:0:3"]')
 await p.waitForTimeout(200)
 assert.equal((await state()).fateStage,1)
 await load(full);await click('[data-act="swapRelic:-1"]')
 assert.equal((await state()).gold,22)
 const result=structuredClone(full);delete result.incoming
 const battle=R.start(result,false);R.settle(result,battle)
 result.r=20
 Object.assign(result.history.at(-1),{r:20,win:true,draft:D.bossChoices(result)})
 await load(result);await click('[data-act="next"]')
 const ix=result.history.at(-1).draft.findIndex(x=>!result.artifacts.includes(x))
 await click('[data-act="relicPick:'+ix+'"]')
 await click('[data-act="swapRelic:2"]')
 assert.equal((await state()).artifacts[2],result.history.at(-1).draft[ix])
 console.log(width,'swap, fate, sell and region draft',errors)
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await br.close()}
