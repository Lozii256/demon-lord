import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import * as D from './dice.mjs'
import {SAVE_KEY as key} from './save-store.mjs'
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version
const html=readFileSync(new URL('../dist/Demon-Lord-v'+version+'.html',import.meta.url),'utf8')
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
p.setDefaultTimeout(60000)
await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
await p.goto('http://localhost:3150/')
const click=q=>p.locator(q).first().click(), act=a=>click('[data-act="'+a+'"]')
const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).s,key)
async function shot(id){if(process.env.SHOTS){await p.waitForTimeout(600);await p.screenshot({path:process.env.SHOTS+'/'+id+'.png'})}}
async function load(r,custom){
 const s=Object.assign(R.fresh(1),{diceMode:true,hand:100,mp:5,gold:5,r:r-1,phase:'result'})
 R.next(s)
 await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({s,opt:{fx:true,sound:true,speed:1}})),[key,custom||s])
 await p.reload()
}
async function go(r,skip=true){
 await load(r)
 await click('#go')
 if(r%5===0&&skip)return p.evaluate(()=>{document.querySelector('[data-act="skipTalk"]').click();document.querySelector('[data-act="skipBattle"]').click()})
 if(r%5===0)await act('skipTalk')
 if(skip)await act('skipBattle')
}
const wait=()=>p.waitForSelector('#handDialog[open]')
await go(5)
assert.equal((await read()).history.at(-1).win,true)
assert.equal((await read()).hand,100)
console.log('winning boss skip')
await go(6)
await wait()
const before=await p.innerText('#handDialog')
assert.match(before,/방어력/);assert.match(before,/귀환/)
assert.equal(await p.locator('.handResume').count(),0)
const waiting=await read()
await shot('hand6')
await p.reload();await wait()
const notice=await p.innerText('#handDialog .handResume')
assert.equal(notice,'전투를 불러왔어요. 마왕의 손을 선택해 주세요.')
assert.equal((await p.innerText('#handDialog')).replace(notice+'\n',''),before)
assert.doesNotMatch(await p.innerText('#toast'),/결과를 확정/)
assert.deepEqual(await read(),waiting)
await click('[data-power=hold]')
let result=await read()
assert.equal(result.phase,'result');assert.equal(result.hand,100);assert.equal(result.history.at(-1).win,false)
console.log('reload + hold')
await go(6);await wait();await click('[data-power=raise]')
assert.equal((await read()).hand,0)
await act('skipBattle')
result=await read()
assert.ok(result.history.at(-1).win);assert.equal(result.army.length,4)
console.log('revive reversed loss')
await p.setViewportSize({width:1600,height:900})
await go(10,false);await wait()
assert.match(await p.innerText('#handDialog'),/시전 차단/);assert.match(await p.innerText('#handDialog'),/수호/)
await shot('hand10')
await click('[data-power=break]')
assert.equal((await read()).handDecision.key,'break')
await p.reload()
assert.equal(await p.locator('#handDialog').count(),0)
assert.match(await p.innerText('#toast'),/결과를 확정/)
result=await read();assert.equal(result.hand,0);assert.equal(result.history.length,1)
assert.equal(result.history[0].openingReport.damage,0)
console.log('boss interrupted, reload committed')
await go(10);await wait();await click('[data-power=guard]');await act('skipBattle')
assert.equal((await read()).hand,0)
console.log('guard + reskip')
await go(5,false);await wait();await click('[data-power=hold]')
await act('skipBattle');assert.equal((await read()).hand,100)
assert.ok((await read()).history[0].win)
await go(6);await wait();await click('[data-power=rage]');await act('skipBattle')
assert.equal((await read()).hand,0)
console.log('live hold and rage')
const s=Object.assign(R.fresh(1),{diceMode:true,hand:0,mp:5,gold:5})
for(let seed=1;seed<=50000;seed++){
 const x=structuredClone(s);x.seed=seed
 let ok=true
 for(let n=0;n<4;n++){
  if(!D.begin(x)||D.evaluate(x).grade>=0||!D.settleDice(x,-1)){ok=false;break}
 }
 if(ok){s.seed=seed;break}
}
assert.ok(s.seed>1)
await load(1,s)
await shot('dice110')
for(let n=1;n<=4;n++){
 await click('.gate')
 await p.keyboard.press('Space')
 await p.waitForFunction(([k,n])=>JSON.parse(localStorage.getItem(k)).s.hand===5*n,[key,n])
 await p.waitForFunction(n=>document.querySelector("#gateCost .rollBonus b").innerText==='+'+10*n+'%',n)
 assert.equal(D.summonChance(await read()),40+10*n)
}
console.log('misses',s.seed,(await read()).hand,errors)
assert.deepEqual(errors,[])
}finally{await b.close()}
